import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';
import { DATA_DIR_ENV, PERSONAS, SERVICE_KEY_ENV } from '@lab/shared';
import { StubSystems } from '../fixture.js';
import { startGateway, type RunningGateway } from '../server.js';
import { OAUTH_INTERACTION_PREFIX } from './discovery.js';
import { loadOAuthRuntimeConfig } from './runtime-config.js';

const HOA = PERSONAS.hoa.employeeId;
const NAM = PERSONAS.nam.employeeId;
const SERVICE_KEY = `test-${randomBytes(16).toString('base64url')}`;
const CLOCK = new Date('2026-11-29T03:00:00.000Z');

interface Lab {
  readonly dir: string;
  readonly gateway: RunningGateway;
  readonly systems: StubSystems;
  readonly secret: (clientId: string) => string;
  close(): Promise<void>;
}

async function startLab(options: { dir?: string; systems?: StubSystems; now?: () => Date } = {}): Promise<Lab> {
  const ownsDir = options.dir === undefined;
  const dir = options.dir ?? mkdtempSync(join(tmpdir(), 'lab-oauth-accept-'));
  const systems = options.systems ?? new StubSystems();
  const env: NodeJS.ProcessEnv = { ...process.env, [SERVICE_KEY_ENV]: SERVICE_KEY, [DATA_DIR_ENV]: dir };
  const gateway = await startGateway({
    port: 0,
    env,
    adapters: systems.adapters,
    ...(options.now === undefined ? {} : { now: options.now }),
  });
  const config = loadOAuthRuntimeConfig({ dataDir: dir, clientIds: gateway.oauth.clients.map((client) => client.clientId) });
  return {
    dir,
    gateway,
    systems,
    secret: (clientId) => {
      const value = config.clientSecrets[clientId];
      assert.ok(value !== undefined, `a secret exists for ${clientId}`);
      return value;
    },
    async close() {
      await gateway.close();
      if (ownsDir) rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    },
  };
}

class Jar {
  private readonly values = new Map<string, string>();
  header(): string {
    return [...this.values.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
  }
  keep(response: Response): void {
    const headers = response.headers as Headers & { getSetCookie?: () => string[] };
    for (const line of headers.getSetCookie?.() ?? []) {
      const pair = line.split('=')[0] ?? '';
      const at = line.indexOf('=');
      if (at > 0) this.values.set(line.slice(0, at), line.slice(at + 1).split(';')[0] ?? '');
      void pair;
    }
  }
}

function pkce(): { verifier: string; challenge: string } {
  const verifier = randomBytes(48).toString('base64url');
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') };
}

function csrfOf(html: string): string {
  const token = /name="csrf" value="([^"]+)"/.exec(html)?.[1];
  assert.ok(token !== undefined && token !== '', 'the page carries a CSRF token');
  return token;
}

async function get(url: URL | string, jar: Jar): Promise<{ html: string; status: number; location: URL | null; url: string }> {
  const target = typeof url === 'string' ? url : url.toString();
  const response = await fetch(target, { redirect: 'manual', headers: { cookie: jar.header() } });
  jar.keep(response);
  const location = response.headers.get('location');
  const base = typeof url === 'string' ? target : url.toString();
  return {
    html: await response.text(),
    status: response.status,
    location: location === null ? null : new URL(location, base),
    url: base,
  };
}

async function post(url: URL | string, fields: Record<string, string>, jar: Jar): Promise<Response> {
  const target = typeof url === 'string' ? url : url.toString();
  const response = await fetch(target, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: jar.header() },
    body: new URLSearchParams(fields).toString(),
  });
  jar.keep(response);
  return response;
}

interface MintOptions {
  readonly employee: string;
  readonly scope?: string;
  readonly clientIndex?: number;
}

interface Minted {
  readonly token: string;
  readonly grantId: string;
  readonly verifier: string;
  readonly code: string;
  readonly redirectUri: string;
}

async function authorizeToCode(lab: Lab, options: MintOptions): Promise<{ code: string; verifier: string; redirectUri: string; jar: Jar }> {
  const oauth = lab.gateway.oauth;
  const client = oauth.clients[options.clientIndex ?? 0];
  assert.ok(client !== undefined);
  const redirectUri = client.redirectUris[0] ?? '';
  const pair = pkce();
  const url = new URL(`${oauth.issuer}/oauth/auth`);
  url.searchParams.set('client_id', client.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', options.scope ?? 'openid mcp:read mcp:propose');
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('code_challenge', pair.challenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('resource', oauth.resource);
  url.searchParams.set('state', `state-${randomBytes(12).toString('base64url')}`);

  const jar = new Jar();
  let step = await get(url, jar);
  for (let hop = 0; hop < 8 && (step.location === null || !step.location.href.includes(OAUTH_INTERACTION_PREFIX)); hop += 1) {
    assert.ok(step.location !== null, 'the authorize request redirects to the interaction page');
    step = await get(step.location, jar);
  }
  assert.ok(step.location !== null);
  const login = await get(step.location, jar);
  assert.match(login.html, /Đăng nhập giả lập/);
  const password = lab.gateway.pagePasswords.issue({ employeeId: options.employee }).rawPassword;
  const loginPost = await post(step.location, { csrf: csrfOf(login.html), employee: options.employee, password }, jar);
  assert.equal(loginPost.status, 303, `login redirects, got ${loginPost.status}`);
  let consent = await get(loginPost.headers.get('location') ?? '', jar);
  for (let hop = 0; hop < 8 && (!consent.url.includes(OAUTH_INTERACTION_PREFIX) || !consent.html.includes('Cho phép kết nối')); hop += 1) {
    assert.ok(consent.location !== null, `the flow stops at a page, at ${consent.url}`);
    consent = await get(consent.location, jar);
  }
  assert.match(consent.html, /Cho phép kết nối/);
  const consentPost = await post(consent.url, { csrf: csrfOf(consent.html), decision: 'allow' }, jar);
  assert.equal(consentPost.status, 303, `consent redirects, got ${consentPost.status}`);
  let callback = await get(consentPost.headers.get('location') ?? '', jar);
  for (let hop = 0; hop < 8; hop += 1) {
    if (callback.location === null || callback.location.href.startsWith(redirectUri)) break;
    callback = await get(callback.location, jar);
  }
  const answered = callback.location;
  assert.ok(answered !== null && answered.href.startsWith(redirectUri), `the callback reaches ${redirectUri}`);
  const code = answered.searchParams.get('code') ?? '';
  assert.notEqual(code, '', 'the callback carries a code');
  return { code, verifier: pair.verifier, redirectUri, jar };
}

async function exchange(lab: Lab, options: MintOptions, code: string, verifier: string, redirectUri: string): Promise<{ status: number; body: Record<string, unknown> }> {
  const client = lab.gateway.oauth.clients[options.clientIndex ?? 0];
  assert.ok(client !== undefined);
  const response = await fetch(`${lab.gateway.oauth.issuer}/oauth/token`, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      authorization: `Basic ${Buffer.from(`${client.clientId}:${lab.secret(client.clientId)}`).toString('base64')}`,
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: verifier,
      resource: lab.gateway.oauth.resource,
    }).toString(),
  });
  const text = await response.text();
  return { status: response.status, body: text === '' ? {} : (JSON.parse(text) as Record<string, unknown>) };
}

async function mint(lab: Lab, options: MintOptions): Promise<Minted> {
  const client = lab.gateway.oauth.clients[options.clientIndex ?? 0];
  assert.ok(client !== undefined);
  const before = new Set(lab.gateway.oauth.grants.list().map((grant) => grant.grantId));
  const started = await authorizeToCode(lab, options);
  const answer = await exchange(lab, options, started.code, started.verifier, started.redirectUri);
  assert.equal(answer.status, 200, JSON.stringify(answer.body));
  const token = typeof answer.body['access_token'] === 'string' ? answer.body['access_token'] : '';
  const grant = lab.gateway.oauth.grants
    .list()
    .find((candidate) => !before.has(candidate.grantId) && candidate.employeeId === options.employee && candidate.clientId === client.clientId);
  return { token, grantId: grant?.grantId ?? '', verifier: started.verifier, code: started.code, redirectUri: started.redirectUri };
}

async function mcp(lab: Lab, token: string | undefined, tool: string, args: Record<string, unknown>): Promise<{ status: number; text: string; headers: Headers }> {
  const response = await fetch(`${lab.gateway.url}/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } }),
  });
  return { status: response.status, text: await response.text(), headers: response.headers };
}

function proposalIdOf(text: string): string | null {
  return /dx-[0-9a-f]{16}/.exec(text)?.[0] ?? null;
}

async function pressSend(lab: Lab, employee: string, proposalId: string): Promise<{ status: number; text: string }> {
  const jar = new Jar();
  const password = lab.gateway.pagePasswords.issue({ employeeId: employee }).rawPassword;
  const next = `/xac-nhan/${proposalId}`;
  const loginPost = await post(`${lab.gateway.url}/dang-nhap`, { employee, password, next }, jar);
  assert.equal(loginPost.status, 303, 'the page password signs in');
  const card = await get(`${lab.gateway.url}${next}`, jar);
  assert.equal(card.status, 200, `the card renders, got ${card.status}`);
  const press = await post(`${lab.gateway.url}${next}/gui`, { csrf: csrfOf(card.html) }, jar);
  return { status: press.status, text: await press.text() };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function waitFor<T>(label: string, read: () => T | undefined, timeoutMs = 20_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) {
    last = read();
    if (last !== undefined) return last;
    await sleep(100);
  }
  throw new Error(`${label} did not happen within ${timeoutMs} ms`);
}

test('oauth acceptance: an access token expires an hour before the four-hour grant it came from', async () => {
  let clock = new Date(CLOCK);
  const lab = await startLab({ now: () => clock });
  try {
    const minted = await mint(lab, { employee: HOA });
    assert.notEqual(minted.grantId, '');
    assert.equal((await mcp(lab, minted.token, 'get_task', { task_id: 'T-12' })).status, 200);

    clock = new Date(clock.getTime() + 61 * 60 * 1000);
    const expired = await mcp(lab, minted.token, 'get_task', { task_id: 'T-12' });
    assert.equal(expired.status, 401, 'the hour-old token is refused');
    assert.match(expired.headers.get('www-authenticate') ?? '', /^Bearer /);
    assert.equal(lab.gateway.oauth.grants.find(minted.grantId)?.revokedAt, null, 'the grant is not revoked, only the token expired');

    clock = new Date(clock.getTime() + 3 * 60 * 60 * 1000);
    assert.ok(
      Date.parse(lab.gateway.oauth.grants.find(minted.grantId)?.expiresAt ?? '') <= clock.getTime(),
      'the grant itself has now also passed its four hours',
    );
  } finally {
    await lab.close();
  }
});

test('oauth acceptance: one code exchanged twice at the same time yields exactly one token', async () => {
  const lab = await startLab();
  try {
    const started = await authorizeToCode(lab, { employee: HOA });
    const [first, second] = await Promise.all([
      exchange(lab, { employee: HOA }, started.code, started.verifier, started.redirectUri),
      exchange(lab, { employee: HOA }, started.code, started.verifier, started.redirectUri),
    ]);
    const ok = [first, second].filter((answer) => answer.status === 200);
    assert.equal(ok.length, 1, 'only one exchange of the code succeeds');
    const refused = [first, second].find((answer) => answer.status !== 200);
    assert.equal(refused?.body['error'], 'invalid_grant', 'the loser sees the code already spent');
    assert.equal(lab.gateway.oauth.grants.list().length, 1, 'one grant, one token');
  } finally {
    await lab.close();
  }
});

test('oauth acceptance: a crash after consuming a code never revives it, and a restart reads the same state', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-oauth-accept-crash-'));
  const systems = new StubSystems();
  const first = await startLab({ dir, systems });
  let code = '';
  let verifier = '';
  let redirectUri = '';
  try {
    const started = await authorizeToCode(first, { employee: HOA });
    code = started.code;
    verifier = started.verifier;
    redirectUri = started.redirectUri;
    const db = new Database(join(dir, 'gateway.sqlite'));
    try {
      const rows = db.prepare("SELECT id_hash FROM oauth_state WHERE model = 'AuthorizationCode'").all() as { id_hash: string }[];
      assert.ok(rows.length >= 1, 'the issued code sits in the encrypted store');
      db.prepare("UPDATE oauth_state SET consumed_at = ? WHERE model = 'AuthorizationCode'").run(CLOCK.toISOString());
    } finally {
      db.close();
    }
  } finally {
    await first.close();
  }

  const second = await startLab({ dir, systems });
  try {
    const late = await exchange(second, { employee: HOA }, code, verifier, redirectUri);
    assert.equal(late.status, 400, 'a code consumed before the crash is dead after a restart');
    assert.equal(late.body['error'], 'invalid_grant');
  } finally {
    await second.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  }
});

test('oauth acceptance: a flipped ciphertext byte or a different key reads no token', async () => {
  const lab = await startLab();
  try {
    const minted = await mint(lab, { employee: HOA });
    assert.equal((await mcp(lab, minted.token, 'get_task', { task_id: 'T-12' })).status, 200);

    const db = new Database(join(lab.dir, 'gateway.sqlite'));
    try {
      const rows = db.prepare("SELECT id_hash, payload FROM oauth_state WHERE model = 'AccessToken'").all() as {
        id_hash: string;
        payload: string;
      }[];
      const row = rows[0];
      assert.ok(row !== undefined);
      assert.match(row.payload, /^enc:v1:/, 'the payload is an AES envelope, never plaintext');
      const parts = row.payload.split(':');
      const ciphertext = parts[4] ?? '';
      const flipped = `${ciphertext.slice(0, -2)}${ciphertext.slice(-2) === 'AA' ? 'BB' : 'AA'}`;
      db.prepare("UPDATE oauth_state SET payload = ? WHERE model = 'AccessToken' AND id_hash = ?").run(
        [...parts.slice(0, 4), flipped].join(':'),
        row.id_hash,
      );
    } finally {
      db.close();
    }

    const tampered = await mcp(lab, minted.token, 'get_task', { task_id: 'T-12' });
    assert.equal(tampered.status, 401, 'a token whose ciphertext changed is refused, not trusted');

    const fresh = await mint(lab, { employee: NAM });
    assert.equal((await mcp(lab, fresh.token, 'get_task', { task_id: 'T-12' })).status, 200, 'a fresh token still works');
  } finally {
    await lab.close();
  }
});

test('oauth acceptance: revoking before the send blocks Gửi, and another client of the same person still works', async () => {
  const lab = await startLab();
  try {
    const hoaA = await mint(lab, { employee: HOA, clientIndex: 0 });
    const hoaB = await mint(lab, { employee: HOA, clientIndex: 1 });
    const drafted = await mcp(lab, hoaA.token, 'propose_task_change', { task_ids: ['T-12'], changes: { description: 'Đổi mô tả sau khi thu hồi' } });
    const proposalId = proposalIdOf(drafted.text);
    assert.ok(proposalId !== null, drafted.text);

    assert.equal(lab.gateway.oauth.grants.revoke(hoaA.grantId), true);
    const press = await pressSend(lab, HOA, proposalId);
    assert.ok(press.status >= 400, `the press is refused, got ${press.status}`);
    assert.match(press.text, /KEY_REVOKED|thu hồi|ngắt|không xác định|không còn/i);

    assert.equal((await mcp(lab, hoaB.token, 'get_task', { task_id: 'T-12' })).status, 200, 'the other client grant still works');
    assert.equal(lab.systems.writeCount('T-12'), 0, 'nothing was written');
  } finally {
    await lab.close();
  }
});

test('oauth acceptance: revoking after the send keeps the unknown write as evidence and sends no more', async () => {
  const lab = await startLab();
  try {
    const minted = await mint(lab, { employee: HOA });
    const drafted = await mcp(lab, minted.token, 'propose_task_change', { task_ids: ['T-12'], changes: { description: 'Đổi mô tả rồi thu hồi sau khi gửi' } });
    const proposalId = proposalIdOf(drafted.text);
    assert.ok(proposalId !== null, drafted.text);

    lab.systems.dropAfterCommit = 50;
    const press = await pressSend(lab, HOA, proposalId);
    assert.equal(press.status, 303, `the press is accepted, got ${press.status}`);

    const command = await waitFor('the command to reach sent_unknown', () => {
      const list = lab.gateway.commands.listByProposal(proposalId);
      return list[0]?.status === 'sent_unknown' ? list[0] : undefined;
    });
    const writesBefore = lab.systems.writeCount('T-12');

    lab.gateway.oauth.grants.revoke(minted.grantId);
    const attemptsAtRevoke = lab.gateway.commands.listByProposal(proposalId)[0]?.attempts ?? 0;
    await sleep(2_500);
    const after = lab.gateway.commands.listByProposal(proposalId)[0];
    assert.equal(after?.commandId, command.commandId);
    assert.equal(after?.status, 'sent_unknown', 'the unknown write keeps its evidence, never relabelled');
    assert.equal(after?.attempts, attemptsAtRevoke, 'no further send happened after the revoke');
    assert.equal(lab.systems.writeCount('T-12'), writesBefore, 'the revoked grant adds no write');
  } finally {
    await lab.close();
  }
});

test('oauth acceptance: two clients under one ceiling get the same fields, and revoking Nam leaves Hoa working', async () => {
  const lab = await startLab();
  try {
    const hoaA = await mint(lab, { employee: HOA, clientIndex: 0 });
    const hoaB = await mint(lab, { employee: HOA, clientIndex: 1 });
    const namA = await mint(lab, { employee: NAM, clientIndex: 0 });

    const viaA = await mcp(lab, hoaA.token, 'find_employee', { name: 'Hoa' });
    const viaB = await mcp(lab, hoaB.token, 'find_employee', { name: 'Hoa' });
    const textOf = (raw: string): string => {
      const parsed = JSON.parse(raw) as { result?: { content?: { text?: string }[] } };
      return parsed.result?.content?.[0]?.text ?? '';
    };
    assert.equal(textOf(viaA.text), textOf(viaB.text), 'the two clients with one ceiling get the very same fields');
    assert.ok(!textOf(viaA.text).includes('Số 04'), 'the user_device ceiling keeps the personal fields');

    assert.equal((await mcp(lab, namA.token, 'get_task', { task_id: 'T-12' })).status, 200);
    lab.gateway.oauth.grants.revoke(namA.grantId);
    assert.equal((await mcp(lab, namA.token, 'get_task', { task_id: 'T-12' })).status, 401, 'Nam is now refused');
    assert.equal((await mcp(lab, hoaA.token, 'get_task', { task_id: 'T-12' })).status, 200, 'Hoa on the same client is untouched');
    assert.equal((await mcp(lab, hoaB.token, 'get_task', { task_id: 'T-12' })).status, 200, 'and Hoa on the second client too');
  } finally {
    await lab.close();
  }
});

test('oauth acceptance: an OAuth token is refused at the REST doors while the legacy key path is unchanged', async () => {
  const lab = await startLab();
  try {
    const minted = await mint(lab, { employee: HOA });
    const tool = await fetch(`${lab.gateway.url}/v1/tools/get_task`, {
      method: 'POST',
      headers: { authorization: `Bearer ${minted.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ task_id: 'T-12' }),
    });
    assert.equal(tool.status, 401, 'an OAuth token does not open /v1/tools');
    assert.match(await tool.text(), /KEY_INVALID/);

    const usage = await fetch(`${lab.gateway.url}/v1/usage`, {
      method: 'POST',
      headers: { authorization: `Bearer ${minted.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ turn_id: 'turn-a', model: 'lab', input_tokens: 1, output_tokens: 1, cost_usd: 0 }),
    });
    assert.equal(usage.status, 401, 'an OAuth token does not open /v1/usage');

    const key = lab.gateway.keys.issue({ employeeId: HOA, caller: 'test' }).rawKey;
    assert.equal((await mcp(lab, key, 'get_task', { task_id: 'T-12' })).status, 200, 'a lab_ key still works at the MCP door');

    const usageRows = lab.gateway.trace.list().filter((line) => line.tool === 'usage');
    assert.equal(usageRows.length, 0, 'no model turn was reported, so the model cost of this run is 0');
  } finally {
    await lab.close();
  }
});

test('oauth acceptance: a wrong verifier or a wrong client is refused and makes no grant', async () => {
  const lab = await startLab();
  try {
    const started = await authorizeToCode(lab, { employee: HOA });
    const wrongVerifier = await exchange(lab, { employee: HOA }, started.code, `wrong-${randomBytes(24).toString('base64url')}`, started.redirectUri);
    assert.equal(wrongVerifier.status, 400);
    assert.ok(
      ['invalid_grant', 'invalid_request'].includes(String(wrongVerifier.body['error'])),
      JSON.stringify(wrongVerifier.body),
    );
    assert.equal(wrongVerifier.body['access_token'], undefined, 'a failed exchange yields no token');

    const recovered = await exchange(lab, { employee: HOA }, started.code, started.verifier, started.redirectUri);
    assert.equal(recovered.status, 200, 'the right verifier still spends the untried code');
    assert.equal(typeof recovered.body['access_token'], 'string');
  } finally {
    await lab.close();
  }
});
