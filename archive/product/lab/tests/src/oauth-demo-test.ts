import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { PERSONAS } from '@lab/shared';
import {
  DEMO_CLIENTS,
  demoEndpoints,
  redirectUriOf,
  startDemo,
  scopedCaFetch,
  createDemoCertificate,
  clientOfHost,
  DemoStore,
  pkcePair,
  authorizeUrl,
  checkCallbackIssuer,
  type DemoClientKey,
  type PendingLink,
  type RunningDemo,
  type AuthServerMetadata,
} from '@lab/oauth-demo';

const HOA = PERSONAS.hoa.employeeId;
const NAM = PERSONAS.nam.employeeId;
const QUANG = PERSONAS.quang.employeeId;

interface Session {
  readonly jar: Map<string, string>;
}

interface LinkOutcome {
  readonly html: string;
  readonly status: number;
  readonly url: string;
}

interface Let {
  readonly demo: RunningDemo;
  readonly link: (person: Session, employee: string, client?: DemoClientKey) => Promise<LinkOutcome>;
  readonly askHtml: (person: Session, employee: string, job: string, client?: DemoClientKey) => Promise<string>;
  readonly home: (person: Session, client?: DemoClientKey) => Promise<string>;
  readonly callback: (client: DemoClientKey, query: string, person: Session) => Promise<{ status: number; body: string }>;
  readonly disconnect: (person: Session, employee: string, client?: DemoClientKey) => Promise<void>;
  readonly authorizeState: (client: DemoClientKey, employee: string, person: Session) => Promise<string>;
  readonly denyConsent: (person: Session, employee: string) => Promise<string>;
}

function cookieHeader(jar: Map<string, string>): string {
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
}

function keepCookies(jar: Map<string, string>, response: Response): void {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  for (const line of headers.getSetCookie?.() ?? []) {
    const pair = line.split(';')[0] ?? '';
    const at = pair.indexOf('=');
    if (at > 0) jar.set(pair.slice(0, at), pair.slice(at + 1));
  }
}

function session(): Session {
  return { jar: new Map() };
}

function bodyText(html: string): string {
  return html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function csrfOf(html: string): string {
  const token = /name="csrf" value="([^"]+)"/.exec(html)?.[1];
  assert.ok(token !== undefined && token !== '', 'the page carries a CSRF token');
  return token;
}

function tokenOf(demo: RunningDemo, client: DemoClientKey, employee: string): string | undefined {
  return demo.app.store.connectionFor(DEMO_CLIENTS[client].clientId, employee)?.token.accessToken;
}

let shared: { demo: RunningDemo; close: () => Promise<void> } | undefined;
let starting: Promise<RunningDemo> | undefined;

async function theDemo(): Promise<RunningDemo> {
  if (shared !== undefined) return shared.demo;
  starting ??= (async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'lab-oauth-demo-test-'));
    const demo = await startDemo({ dataDir, log: () => undefined });
    shared = {
      demo,
      close: async () => {
        await demo.stop();
        rmSync(dataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
      },
    };
    return demo;
  })();
  return starting;
}

test.after(async () => {
  await shared?.close();
  shared = undefined;
  starting = undefined;
});

async function withDemo(run: (let_: Let) => Promise<void>): Promise<void> {
  const demo = await theDemo();
  demo.app.store.clear();
  const fetchImpl = scopedCaFetch(demo.certificate.ca);
  const originOf = (client: DemoClientKey): string =>
    client === 'a' ? demo.endpoints.appAOrigin : demo.endpoints.appBOrigin;

  const follow = async (person: Session, start: string, base: string, maxHops = 12): Promise<LinkOutcome> => {
    let next = new URL(start, base).toString();
    for (let hop = 0; hop < maxHops; hop += 1) {
      const response = await fetchImpl.fetch(next, { redirect: 'manual', headers: { cookie: cookieHeader(person.jar) } });
      keepCookies(person.jar, response);
      const location = response.headers.get('location');
      if (location === null) return { html: await response.text(), status: response.status, url: next };
      next = new URL(location, next).toString();
    }
    throw new Error(`flow did not stop within ${maxHops} hops at ${next}`);
  };

  const postRaw = async (person: Session, url: string, fields: Record<string, string>): Promise<Response> => {
    const response = await fetchImpl.fetch(url, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: cookieHeader(person.jar) },
      body: new URLSearchParams(fields).toString(),
    });
    keepCookies(person.jar, response);
    return response;
  };

  const passwordOf = (employee: string): string => {
    const password = demo.pagePasswords[employee];
    assert.ok(password !== undefined, `a page password exists for ${employee}`);
    return password;
  };

  const signIn = async (person: Session, employee: string, client: DemoClientKey): Promise<LinkOutcome> => {
    const begin = await fetchImpl.fetch(`${originOf(client)}/connect?as=${employee}`, {
      redirect: 'manual',
      headers: { cookie: cookieHeader(person.jar) },
    });
    keepCookies(person.jar, begin);
    const authorizeAt = begin.headers.get('location');
    assert.ok(authorizeAt !== null, 'connect redirects to the authorize endpoint');
    const loginPage = await follow(person, authorizeAt, originOf(client));
    assert.match(loginPage.html, /Đăng nhập giả lập/, 'the gateway shows its simulated login page');
    const loginPost = await postRaw(person, loginPage.url, {
      csrf: csrfOf(loginPage.html),
      employee,
      password: passwordOf(employee),
    });
    assert.equal(loginPost.status, 303, `login answers with a redirect, got ${loginPost.status}`);
    const consent = await follow(person, loginPost.headers.get('location') ?? '', loginPage.url);
    assert.match(consent.html, /Cho phép kết nối/, 'the gateway shows its consent page');
    return consent;
  };

  const link = async (person: Session, employee: string, client: DemoClientKey = 'a'): Promise<LinkOutcome> => {
    const consent = await signIn(person, employee, client);
    const consentPost = await postRaw(person, consent.url, { csrf: csrfOf(consent.html), decision: 'allow' });
    assert.equal(consentPost.status, 303, `consent answers with a redirect, got ${consentPost.status}`);
    return follow(person, consentPost.headers.get('location') ?? '', consent.url);
  };

  const askHtml = async (person: Session, employee: string, job: string, client: DemoClientKey = 'a'): Promise<string> => {
    const response = await postRaw(person, `${originOf(client)}/ask`, { employee, job });
    return response.text();
  };

  const home = async (person: Session, client: DemoClientKey = 'a'): Promise<string> => {
    const response = await fetchImpl.fetch(`${originOf(client)}/`, {
      redirect: 'manual',
      headers: { cookie: cookieHeader(person.jar) },
    });
    keepCookies(person.jar, response);
    return response.text();
  };

  const callback = async (
    client: DemoClientKey,
    query: string,
    person: Session,
  ): Promise<{ status: number; body: string }> => {
    const response = await fetchImpl.fetch(`${originOf(client)}/callback?${query}`, {
      redirect: 'manual',
      headers: { cookie: cookieHeader(person.jar) },
    });
    keepCookies(person.jar, response);
    return { status: response.status, body: await response.text() };
  };

  const disconnect = async (person: Session, employee: string, client: DemoClientKey = 'a'): Promise<void> => {
    const response = await postRaw(person, `${originOf(client)}/disconnect`, { employee });
    await response.text();
  };

  const authorizeState = async (client: DemoClientKey, employee: string, person: Session): Promise<string> => {
    const begin = await fetchImpl.fetch(`${originOf(client)}/connect?as=${employee}`, {
      redirect: 'manual',
      headers: { cookie: cookieHeader(person.jar) },
    });
    keepCookies(person.jar, begin);
    const authorizeAt = new URL(begin.headers.get('location') ?? '', demo.endpoints.issuer);
    const state = authorizeAt.searchParams.get('state');
    assert.ok(state !== null, 'the authorize request carries a state');
    return state;
  };

  const denyConsent = async (person: Session, employee: string): Promise<string> => {
    const consent = await signIn(person, employee, 'a');
    const denied = await postRaw(person, consent.url, { csrf: csrfOf(consent.html), decision: 'deny' });
    assert.equal(denied.status, 303, `a refusal answers with a redirect, got ${denied.status}`);
    return (await follow(person, denied.headers.get('location') ?? '', consent.url)).html;
  };

  try {
    await run({ demo, link, askHtml, home, callback, disconnect, authorizeState, denyConsent });
  } finally {
    await fetchImpl.close();
  }
}

test('demo config: each client has its own hostname and its own registered callback, not only a different port', () => {
  const endpoints = demoEndpoints({});
  assert.equal(new URL(endpoints.appAOrigin).hostname, 'app-a.localhost');
  assert.equal(new URL(endpoints.appBOrigin).hostname, 'app-b.localhost');
  assert.equal(new URL(endpoints.issuer).hostname, 'gateway.localhost');
  assert.notEqual(new URL(endpoints.appAOrigin).hostname, new URL(endpoints.issuer).hostname);
  assert.equal(redirectUriOf(endpoints, 'a'), DEMO_CLIENTS.a.redirectUri);
  assert.equal(redirectUriOf(endpoints, 'b'), DEMO_CLIENTS.b.redirectUri);
  assert.notEqual(DEMO_CLIENTS.a.clientId, DEMO_CLIENTS.b.clientId);
});

test('demo config: the app client id comes from the Host header, and any other host is refused', () => {
  const endpoints = demoEndpoints({});
  assert.equal(clientOfHost('app-a.localhost:8795', endpoints), 'a');
  assert.equal(clientOfHost('app-b.localhost:8796', endpoints), 'b');
  assert.equal(clientOfHost('app-a.localhost', endpoints), 'a');
  assert.equal(clientOfHost('app-c.localhost:8797', endpoints), undefined);
  assert.equal(clientOfHost('gateway.localhost:8790', endpoints), undefined);
  assert.equal(clientOfHost(undefined, endpoints), undefined);
});

test('demo certificate: a fresh self-signed certificate covers every demo hostname and is generated per call', () => {
  const first = createDemoCertificate(new Date('2026-11-28T00:00:00.000Z'));
  const second = createDemoCertificate(new Date('2026-11-28T00:00:00.000Z'));
  assert.match(first.cert, /^-----BEGIN CERTIFICATE-----/);
  assert.match(first.key, /^-----BEGIN PRIVATE KEY-----/);
  assert.notEqual(first.cert, second.cert, 'two calls never share a certificate');
  assert.notEqual(first.spkiSha256, second.spkiSha256, 'two calls never share a key');
  for (const hostname of ['gateway.localhost', 'app-a.localhost', 'app-b.localhost']) {
    assert.ok(first.hostnames.includes(hostname), `covers ${hostname}`);
  }
});

test('demo store: a pending link is single use, expires on the injected clock, and finds only its own session', () => {
  let now = new Date('2026-11-28T09:00:00.000Z');
  const store = new DemoStore(() => now);
  const { session: browser } = store.createSession();
  const link: PendingLink = {
    state: 'state-one',
    codeVerifier: pkcePair().verifier,
    expectedIssuer: 'https://gateway.localhost:8790',
    clientId: 'lab-demo-a',
    redirectUri: 'https://app-a.localhost:8795/callback',
    sessionToken: browser.token,
    employeeId: HOA,
    createdAt: now.getTime(),
    used: false,
  };
  store.startLink(link);
  assert.equal(store.findSessionByKey(browser.token)?.token, browser.token);
  assert.equal(store.consumeLink('state-one')?.employeeId, HOA, 'the first use succeeds');
  assert.equal(store.consumeLink('state-one'), undefined, 'a replay is refused');
  assert.equal(store.consumeLink('state-unknown'), undefined, 'an unknown state is refused');

  store.startLink({ ...link, state: 'state-two' });
  now = new Date(now.getTime() + 11 * 60 * 1000);
  assert.equal(store.consumeLink('state-two'), undefined, 'an expired link is refused');
});

test('demo store: a session expires on the injected clock and two clients keep separate people side by side', () => {
  let now = new Date('2026-11-28T09:00:00.000Z');
  const store = new DemoStore(() => now);
  const created = store.createSession();
  assert.equal(store.findSession(created.rawToken)?.token, created.session.token);
  now = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  assert.equal(store.findSession(created.rawToken), undefined, 'a session older than its ttl is gone');

  const base = {
    scopes: ['mcp:read'],
    grantId: 'grant',
    token: { accessToken: 'token', tokenType: 'Bearer', scope: 'mcp:read', grantExpiresAt: new Date().toISOString() },
    connectedAt: new Date().toISOString(),
  };
  store.connect({ ...base, employeeId: HOA, clientId: DEMO_CLIENTS.a.clientId });
  store.connect({ ...base, employeeId: NAM, clientId: DEMO_CLIENTS.b.clientId });
  assert.deepEqual(store.connectionsOf(DEMO_CLIENTS.a.clientId).map((c) => c.employeeId), [HOA]);
  assert.deepEqual(store.connectionsOf(DEMO_CLIENTS.b.clientId).map((c) => c.employeeId), [NAM]);
  assert.equal(store.connectionFor(DEMO_CLIENTS.b.clientId, HOA), undefined, 'a client never sees another client person');
});

test('oauth client: the authorize URL names the resource and PKCE, and never a client secret or verifier', () => {
  const metadata: AuthServerMetadata = {
    issuer: 'https://gateway.localhost:8790',
    authorization_endpoint: 'https://gateway.localhost:8790/oauth/auth',
    token_endpoint: 'https://gateway.localhost:8790/oauth/token',
  };
  const pkce = pkcePair();
  const url = new URL(
    authorizeUrl({
      metadata,
      clientId: 'lab-demo-a',
      redirectUri: 'https://app-a.localhost:8795/callback',
      scope: 'openid mcp:read',
      resource: 'https://gateway.localhost:8790/mcp',
      state: 'state-value',
      codeChallenge: pkce.challenge,
    }),
  );
  assert.equal(url.searchParams.get('resource'), 'https://gateway.localhost:8790/mcp');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(url.searchParams.get('code_challenge'), pkce.challenge);
  assert.equal(url.searchParams.get('client_secret'), null);
  assert.ok(!url.toString().includes(pkce.verifier), 'the verifier never leaves the server');
});

test('oauth client: a callback iss is accepted only when it matches the expected issuer', () => {
  assert.equal(checkCallbackIssuer('https://gateway.localhost:8790', 'https://gateway.localhost:8790'), true);
  assert.equal(checkCallbackIssuer('https://gateway.localhost:8790', 'https://evil.example'), false);
  assert.equal(checkCallbackIssuer('https://gateway.localhost:8790', null), false);
});

test('demo run: discovery over HTTPS agrees on one issuer, and both documents name the HTTPS endpoints', async () => {
  await withDemo(async (let_) => {
    const { demo } = let_;
    const probe = scopedCaFetch(demo.certificate.ca);
    try {
      for (const path of ['/.well-known/oauth-authorization-server', '/.well-known/openid-configuration']) {
        const response = await probe.fetch(`${demo.endpoints.issuer}${path}`, { headers: { accept: 'application/json' } });
        assert.equal(response.status, 200);
        const body = (await response.json()) as Record<string, unknown>;
        assert.equal(body['issuer'], demo.endpoints.issuer);
        assert.ok(String(body['authorization_endpoint']).startsWith(demo.endpoints.issuer), `${path} names the HTTPS issuer`);
        assert.ok(String(body['token_endpoint']).startsWith(demo.endpoints.issuer), `${path} token endpoint is HTTPS`);
      }
      const resource = await probe.fetch(demo.endpoints.resourceMetadataUrl, { headers: { accept: 'application/json' } });
      const body = (await resource.json()) as Record<string, unknown>;
      assert.equal(body['resource'], demo.endpoints.resource);
      assert.deepEqual(body['authorization_servers'], [demo.endpoints.issuer]);
    } finally {
      await probe.close();
    }
  });
});

test('demo run: one person connects over real HTTPS, and the browser never receives an access token', async () => {
  await withDemo(async (let_) => {
    const person = session();
    const done = await let_.link(person, HOA);
    const text = bodyText(done.html);
    assert.match(text, /Nguyễn Thị Hoa/);
    assert.match(text, /đã kết nối/);

    const token = tokenOf(let_.demo, 'a', HOA);
    assert.equal(typeof token, 'string', 'the app holds the token on the server');
    assert.ok(!done.html.includes(token as string), 'the token is never in the page');
    assert.ok(![...person.jar.values()].some((value) => value.includes(token as string)), 'the cookie is not the token');
    for (const value of [...person.jar.values()]) {
      assert.ok(!value.startsWith('lab_') && !value.includes('trang_'), 'no tool key or page password in a cookie');
    }
  });
});

test('demo run: Hoa connects first, Nam second, and each asks with their own token, never the last linked', async () => {
  await withDemo(async (let_) => {
    const hoa = session();
    const nam = session();
    await let_.link(hoa, HOA);
    await let_.link(nam, NAM);

    const hoaToken = tokenOf(let_.demo, 'a', HOA);
    const namToken = tokenOf(let_.demo, 'a', NAM);
    assert.equal(typeof hoaToken, 'string');
    assert.equal(typeof namToken, 'string');
    assert.notEqual(hoaToken, namToken, 'each person has their own token');

    assert.deepEqual(
      let_.demo.app.store.connectionsOf(DEMO_CLIENTS.a.clientId).map((c) => c.employeeId),
      [HOA, NAM].sort(),
      'one client holds both people at once',
    );

    assert.match(bodyText(await let_.askHtml(nam, NAM, 'find_minh')), /Tìm thấy 1 nhân viên/);
    assert.match(bodyText(await let_.askHtml(hoa, HOA, 'find_minh')), /Tìm thấy 1 nhân viên/);
    assert.equal(tokenOf(let_.demo, 'a', HOA), hoaToken, 'Hoa still holds her own token');
    assert.equal(tokenOf(let_.demo, 'a', NAM), namToken, 'Nam still holds his own token');
  });
});

test('demo run: asking as the other connected person uses that person token, not the page owner', async () => {
  await withDemo(async (let_) => {
    const hoa = session();
    const nam = session();
    await let_.link(hoa, HOA);
    await let_.link(nam, NAM);

    const text = bodyText(await let_.askHtml(nam, HOA, 'find_minh'));
    assert.match(text, /Nguyễn Thị Hoa/, 'the answer names the person whose token was used');
    assert.match(text, /Tìm thấy 1 nhân viên/);
  });
});

test('demo run: asking as a person the client never connected is refused before any tool call', async () => {
  await withDemo(async (let_) => {
    const person = session();
    await let_.link(person, HOA);
    const html = await let_.askHtml(person, QUANG, 'find_minh');
    assert.match(bodyText(html), /chưa kết nối trên ứng dụng/);
    assert.equal(tokenOf(let_.demo, 'a', QUANG), undefined, 'no token was invented for the unconnected person');
  });
});

test('demo run: two clients hold the same tools independently, and one client connection is not the other', async () => {
  await withDemo(async (let_) => {
    const personA = session();
    const personB = session();
    await let_.link(personA, HOA, 'a');
    await let_.link(personB, HOA, 'b');

    assert.deepEqual(let_.demo.app.store.connectionsOf(DEMO_CLIENTS.a.clientId).map((c) => c.employeeId), [HOA]);
    assert.deepEqual(let_.demo.app.store.connectionsOf(DEMO_CLIENTS.b.clientId).map((c) => c.employeeId), [HOA]);
    assert.notEqual(
      let_.demo.app.store.connectionFor(DEMO_CLIENTS.a.clientId, HOA)?.grantId,
      let_.demo.app.store.connectionFor(DEMO_CLIENTS.b.clientId, HOA)?.grantId,
      'each client holds its own grant',
    );

    assert.match(bodyText(await let_.askHtml(personA, HOA, 'find_minh', 'a')), /Tìm thấy 1 nhân viên/);
    assert.match(bodyText(await let_.askHtml(personB, HOA, 'find_minh', 'b')), /Tìm thấy 1 nhân viên/);
  });
});

test('demo run: an unknown state is refused, so a forged callback never gets a token', async () => {
  await withDemo(async (let_) => {
    const person = session();
    const wrong = await let_.callback(
      'a',
      new URLSearchParams({ state: 'not-a-real-state', code: 'abc', iss: let_.demo.endpoints.issuer }).toString(),
      person,
    );
    assert.equal(wrong.status, 200);
    assert.match(bodyText(wrong.body), /state sai, đã dùng, hoặc đã hết hạn/);
    assert.equal(tokenOf(let_.demo, 'a', HOA), undefined);
  });
});

test('demo run: a callback with a foreign iss is refused even when the state is real', async () => {
  await withDemo(async (let_) => {
    const person = session();
    const state = await let_.authorizeState('a', HOA, person);
    const tampered = await let_.callback(
      'a',
      new URLSearchParams({ state, code: 'abc', iss: 'https://evil.example' }).toString(),
      person,
    );
    assert.match(bodyText(tampered.body), /thiếu hoặc sai iss/);
    assert.equal(tokenOf(let_.demo, 'a', HOA), undefined, 'no token follows a foreign iss');
  });
});

test('demo run: a replayed callback never issues a second token for the same state', async () => {
  await withDemo(async (let_) => {
    const person = session();
    const state = await let_.authorizeState('a', HOA, person);
    await let_.callback('a', new URLSearchParams({ state, code: 'first', iss: let_.demo.endpoints.issuer }).toString(), person);
    const second = await let_.callback(
      'a',
      new URLSearchParams({ state, code: 'second', iss: let_.demo.endpoints.issuer }).toString(),
      person,
    );
    assert.match(bodyText(second.body), /state sai, đã dùng, hoặc đã hết hạn/);
  });
});

test('demo run: refusing consent returns to the app with an error, and the app stores no token', async () => {
  await withDemo(async (let_) => {
    const person = session();
    const html = await let_.denyConsent(person, HOA);
    assert.match(bodyText(html), /access_denied/);
    assert.equal(tokenOf(let_.demo, 'a', HOA), undefined, 'a refusal records no token');
  });
});

test('demo run: a revoked grant is refused at the tool door, and the app page never carries a secret', async () => {
  await withDemo(async (let_) => {
    const person = session();
    await let_.link(person, HOA);
    const connection = let_.demo.app.store.connectionFor(DEMO_CLIENTS.a.clientId, HOA);
    assert.ok(connection !== undefined);
    let_.demo.gateway.oauth.grants.revoke(connection.grantId);

    const html = await let_.askHtml(person, HOA, 'find_minh');
    assert.match(bodyText(html), /từ chối thẻ truy cập/);
    assert.ok(!html.includes(connection.token.accessToken), 'the page never echoes the token');
  });
});

test('demo run: the home page names each connected person as Full Name (NV-xx) and offers no token', async () => {
  await withDemo(async (let_) => {
    const person = session();
    await let_.link(person, HOA);
    const html = await let_.home(person);
    assert.match(html, /<span class="nowrap">NV-02<\/span>/);
    assert.match(bodyText(html), /Nguyễn Thị Hoa \( NV-02 \)/);
    assert.match(bodyText(html), /Đang giữ ở máy chủ ứng dụng/);
    assert.ok(!/access_token=|Bearer\s+[A-Za-z0-9_-]{20,}/.test(html), 'no raw token on the page');
  });
});

test('demo run: disconnecting one person leaves the other person on the same client working', async () => {
  await withDemo(async (let_) => {
    const hoa = session();
    const nam = session();
    await let_.link(hoa, HOA);
    await let_.link(nam, NAM);
    await let_.disconnect(nam, NAM);
    assert.equal(tokenOf(let_.demo, 'a', NAM), undefined, 'Nam is gone');
    assert.equal(typeof tokenOf(let_.demo, 'a', HOA), 'string', 'Hoa stays');
  });
});
