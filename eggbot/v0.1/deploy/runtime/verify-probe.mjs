import { createHash, randomBytes } from 'node:crypto';
import { Resolver } from 'node:dns/promises';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { connect, isIP } from 'node:net';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const labRoot = resolve(process.env['LAB_ROOT'] ?? process.cwd());
const { scopedCaFetch } = await import(pathToFileURL(join(labRoot, 'oauth-demo', 'dist', 'ca-fetch.js')).href);
const { createDemoCertificate } = await import(
  pathToFileURL(join(labRoot, 'oauth-demo', 'dist', 'https', 'cert.js')).href
);

const VERIFY_DIR = process.env['DEPLOY_VERIFY_DIR'] ?? '/run/verify';
const CONSOLE_PASSWORD = process.env['CONSOLE_PASSWORD'] ?? '';
const FIXTURE = JSON.parse(readFileSync(join(VERIFY_DIR, 'fixture.json'), 'utf8'));

const ISSUER = FIXTURE.issuer;
const ISSUER_ALT = FIXTURE.issuerAlt;
const RESOURCE = FIXTURE.resource;
const CLIENT_ID = FIXTURE.clientId;
const CALLBACK_PORT = FIXTURE.callbackPort;
const REDIRECT_URI = `http://127.0.0.1:${CALLBACK_PORT}/mcp-oauth/callback`;
const SCOPE = 'mcp:read mcp:propose';
const THU = 'NV-21';
const QUANG = 'NV-01';
const ON_DUTY = 'NV-23';
const HOA = 'NV-02';
const PASSWORD_OF = FIXTURE.pages;

const checks = [];
const secrets = new Set();
let tlsFetch = globalThis.fetch;

for (const pw of Object.values(PASSWORD_OF)) {
  if (typeof pw === 'string' && pw !== '') secrets.add(pw);
}
if (CONSOLE_PASSWORD !== '') secrets.add(CONSOLE_PASSWORD);

function add(name, ok, detail) {
  checks.push(detail === undefined ? { name, ok } : { name, ok, detail });
}

function secret(value) {
  if (typeof value === 'string' && value !== '') secrets.add(value);
}

function redact(text) {
  let out = String(text);
  for (const value of secrets) out = out.split(value).join('***');
  return out;
}

function safeUrl(url) {
  const parsed = new URL(url);
  return `${parsed.origin}${parsed.pathname}`;
}

function jarOf(map) {
  return [...map.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

function keepCookies(map, response) {
  const lines = response.headers.getSetCookie?.() ?? [];
  for (const line of lines) {
    const pair = line.split(';')[0] ?? '';
    const at = pair.indexOf('=');
    if (at > 0) map.set(pair.slice(0, at), pair.slice(at + 1));
  }
}

function csrfOf(html) {
  const token = /name="csrf" value="([^"]+)"/.exec(html)?.[1];
  if (token === undefined) throw new Error('no CSRF token on page');
  return token;
}

function pkce() {
  const verifier = randomBytes(48).toString('base64url');
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') };
}

function callbackListener() {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${CALLBACK_PORT}`);
    if (url.pathname !== '/mcp-oauth/callback') {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': 'text/plain' }).end('da nhan callback');
  });
  return {
    ready: new Promise((resolve) => server.listen(CALLBACK_PORT, '127.0.0.1', () => resolve())),
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

const UNREACHABLE_TIMEOUT_MS = 1_500;

async function addressOf(hostname) {
  if (isIP(hostname) !== 0) return hostname;
  const resolver = new Resolver({ timeout: UNREACHABLE_TIMEOUT_MS, tries: 1 });
  try {
    const [address] = await resolver.resolve4(hostname);
    return address;
  } catch {
    return undefined;
  }
}

function tcpConnects(host, port) {
  return new Promise((resolvePromise) => {
    const socket = connect({ host, port });
    const finish = (connected) => {
      socket.destroy();
      resolvePromise(connected);
    };
    socket.setTimeout(UNREACHABLE_TIMEOUT_MS, () => finish(false));
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
  });
}

async function isUnreachable(url) {
  const target = new URL(url);
  const address = await addressOf(target.hostname);
  if (address === undefined) return true;
  const port = Number(target.port || (target.protocol === 'https:' ? 443 : 80));
  return !(await tcpConnects(address, port));
}

async function discover(base) {
  const docs = [];
  for (const path of ['/.well-known/oauth-authorization-server', '/.well-known/openid-configuration']) {
    const response = await tlsFetch(`${base}${path}`, { headers: { accept: 'application/json' } });
    if (!response.ok) return { ok: false, error: `${path} HTTP ${response.status}`, docs };
    const body = await response.json();
    if (body['issuer'] !== base) return { ok: false, error: `${path} names issuer ${String(body['issuer'])}`, docs };
    docs.push(body);
  }
  return { ok: true, docs };
}

async function authorize(personJar, employeeId) {
  const password = PASSWORD_OF[employeeId];
  if (typeof password !== 'string' || password === '') throw new Error(`no page password for ${employeeId}`);
  const pkcePair = pkce();
  const state = randomBytes(24).toString('base64url');
  const authorizeUrl = new URL(`${ISSUER}/oauth/auth`);
  authorizeUrl.searchParams.set('client_id', CLIENT_ID);
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  authorizeUrl.searchParams.set('scope', SCOPE);
  authorizeUrl.searchParams.set('state', state);
  authorizeUrl.searchParams.set('code_challenge', pkcePair.challenge);
  authorizeUrl.searchParams.set('code_challenge_method', 'S256');
  authorizeUrl.searchParams.set('resource', RESOURCE);

  let next = authorizeUrl.toString();
  for (let hop = 0; hop < 16; hop += 1) {
    if (next.startsWith(REDIRECT_URI)) {
      await globalThis.fetch(next).catch(() => undefined);
      const params = new URL(next).searchParams;
      const code = params.get('code') ?? '';
      secret(code);
      return { code, state: params.get('state') ?? '', iss: params.get('iss'), verifier: pkcePair.verifier };
    }
    const response = await tlsFetch(next, { redirect: 'manual', headers: { cookie: jarOf(personJar) } });
    keepCookies(personJar, response);
    const location = response.headers.get('location');
    if (location !== null) {
      next = new URL(location, next).toString();
      continue;
    }
    const html = await response.text();
    if (html.includes('Đăng nhập giả lập')) {
      const body = new URLSearchParams({ csrf: csrfOf(html), employee: employeeId, password });
      const posted = await tlsFetch(next, {
        method: 'POST',
        redirect: 'manual',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          cookie: jarOf(personJar),
          origin: ISSUER,
        },
        body: body.toString(),
      });
      keepCookies(personJar, posted);
      await posted.text();
      const target = posted.headers.get('location');
      if (target === null) throw new Error(`login answered ${posted.status} without redirect`);
      next = new URL(target, next).toString();
      continue;
    }
    if (html.includes('Cho phép kết nối')) {
      const body = new URLSearchParams({ csrf: csrfOf(html), decision: 'allow' });
      const posted = await tlsFetch(next, {
        method: 'POST',
        redirect: 'manual',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          cookie: jarOf(personJar),
          origin: ISSUER,
        },
        body: body.toString(),
      });
      keepCookies(personJar, posted);
      await posted.text();
      const target = posted.headers.get('location');
      if (target === null) throw new Error(`consent answered ${posted.status} without redirect`);
      next = new URL(target, next).toString();
      continue;
    }
    throw new Error(`unexpected page at ${safeUrl(next)} (HTTP ${response.status})`);
  }
  throw new Error(`authorize did not settle at ${safeUrl(next)}`);
}

async function exchange(code, verifier, resource) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: verifier,
    resource,
    client_id: CLIENT_ID,
  });
  const response = await tlsFetch(`${ISSUER}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const text = await response.text();
  let parsed = {};
  try {
    parsed = text === '' ? {} : JSON.parse(text);
  } catch {
    parsed = { raw: text };
  }
  const token = typeof parsed['access_token'] === 'string' ? parsed['access_token'] : undefined;
  secret(token);
  return { status: response.status, body: parsed };
}

async function mcpCall(token, tool, args) {
  const response = await tlsFetch(RESOURCE, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } }),
  });
  const text = await response.text();
  let parsed = {};
  try {
    parsed = text === '' ? {} : JSON.parse(text);
  } catch {
    parsed = {};
  }
  const result = parsed['result'];
  const content = result?.content?.[0]?.text ?? '';
  const reason = typeof result?._meta?.['reason_code'] === 'string' ? result._meta['reason_code'] : null;
  return { status: response.status, text: content, reasonCode: reason, error: result?.isError === true };
}

async function gatewayPageSession(employeeId) {
  const password = PASSWORD_OF[employeeId];
  if (typeof password !== 'string' || password === '') throw new Error(`no page password for ${employeeId}`);
  const response = await tlsFetch(`${ISSUER}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      origin: ISSUER,
    },
    body: new URLSearchParams({ employee: employeeId, password }).toString(),
  });
  const cookie = (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  await response.text();
  if (cookie === '') throw new Error(`gateway login set no cookie (HTTP ${response.status})`);
  secret(cookie);
  return cookie;
}

async function disconnectOnPage(employeeId) {
  const cookie = await gatewayPageSession(employeeId);
  const page = await tlsFetch(`${ISSUER}/ket-noi`, { headers: { cookie } });
  const html = await page.text();
  const action = /action="([^"]*\/ngat)"/.exec(html)?.[1];
  if (action === undefined) throw new Error('connection page lists no disconnect form');
  const csrf = csrfOf(html);
  const posted = await tlsFetch(new URL(action.replace(/&amp;/g, '&'), ISSUER).toString(), {
    method: 'POST',
    redirect: 'manual',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      cookie,
      origin: ISSUER,
    },
    body: new URLSearchParams({ csrf }).toString(),
  });
  await posted.text();
  return posted.status === 303;
}

async function mcpCallUntil(token, name, args, done) {
  const deadline = Date.now() + 10_000;
  let answer = await mcpCall(token, name, args);
  while (!done(answer) && Date.now() < deadline) {
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 250));
    answer = await mcpCall(token, name, args);
  }
  return answer;
}

async function main() {
  const ca = readFileSync(join(VERIFY_DIR, 'ca.crt'), 'utf8');
  const scoped = scopedCaFetch(ca);
  tlsFetch = scoped.fetch;

  const listener = callbackListener();
  await listener.ready;

  try {
    const defaultInternalTargets = [
      'http://gateway:18790/health',
      'http://fake-game:18795/health',
      'http://fake-directory:18791/health',
      'http://fake-tasks:18792/health',
      'http://fake-leave:18794/health',
      'http://console:18793/health',
      'http://lab-gateway:8790/health',
      'http://lab-gateway:18790/health',
    ];
    const internalTargets = Array.isArray(FIXTURE.internalTargets) ? FIXTURE.internalTargets : defaultInternalTargets;
    const unreachableResults = await Promise.all(internalTargets.map((target) => isUnreachable(target)));
    add(
      'internal services are not reachable outside the private Compose network',
      unreachableResults.every(Boolean),
    );

    const blockedPaths = [
      '/health',
      '/v1/tools',
      '/v1/usage',
      '/admin/reset',
      '/tickets',
      '/incidents',
      '/employees',
      '/data/directory/reset',
    ];
    let allBlocked404 = true;
    for (const path of blockedPaths) {
      const resp = await tlsFetch(`${ISSUER}${path}`, { redirect: 'manual' });
      await resp.text();
      if (resp.status !== 404) allBlocked404 = false;
    }
    add('Caddy blocks internal health, v1, admin and fake-system paths with 404', allBlocked404);

    const unauthConsoleRoot = await tlsFetch(`${ISSUER}/`, {
      redirect: 'manual',
      headers: { accept: 'text/html' },
    });
    const unauthConsoleHtml = await unauthConsoleRoot.text();
    add(
      'console root requires login and answers 401 when unauthenticated',
      unauthConsoleRoot.status === 401 && unauthConsoleHtml.includes('Đăng nhập trang điều khiển'),
      `HTTP ${unauthConsoleRoot.status}`,
    );

    const unauthTiers = await tlsFetch(`${ISSUER}/bang-bac`, { redirect: 'manual' });
    await unauthTiers.text();
    const unauthPerms = await tlsFetch(`${ISSUER}/permissions`, { redirect: 'manual' });
    await unauthPerms.text();
    add(
      'console tiers and permissions paths refuse unauthenticated requests with 401',
      unauthTiers.status === 401 && unauthPerms.status === 401,
    );

    const loginPageResp = await tlsFetch(`${ISSUER}/console/dang-nhap`);
    const loginHtml = await loginPageResp.text();
    const wrongConsoleSecret = `${randomBytes(18).toString('base64url')}x`;
    const badConsoleLogin = await tlsFetch(`${ISSUER}/console/dang-nhap`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ISSUER },
      body: new URLSearchParams({ csrf: csrfOf(loginHtml), password: wrongConsoleSecret }).toString(),
    });
    const badConsoleHtml = await badConsoleLogin.text();
    add('console login refuses a wrong password with 401', badConsoleLogin.status === 401);

    const goodConsoleLogin = await tlsFetch(`${ISSUER}/console/dang-nhap`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ISSUER },
      body: new URLSearchParams({ csrf: csrfOf(badConsoleHtml), next: '/tools', password: CONSOLE_PASSWORD }).toString(),
    });
    const consoleJar = new Map();
    keepCookies(consoleJar, goodConsoleLogin);
    await goodConsoleLogin.text();
    const authedTools = await tlsFetch(`${ISSUER}/tools`, { headers: { cookie: jarOf(consoleJar) } });
    const authedToolsHtml = await authedTools.text();
    add(
      'console opens after login and lists game tools',
      goodConsoleLogin.status === 303 && authedTools.status === 200 && authedToolsHtml.includes('list_tickets'),
      `login ${goodConsoleLogin.status}, tools ${authedTools.status}`,
    );

    const unauthMcp = await tlsFetch(RESOURCE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
    });
    const wwwAuth = unauthMcp.headers.get('www-authenticate') ?? '';
    await unauthMcp.text();
    add(
      'unauthenticated /mcp answers 401 with protected resource metadata header',
      unauthMcp.status === 401 && wwwAuth.includes(`${ISSUER}/.well-known/oauth-protected-resource/mcp`),
      `HTTP ${unauthMcp.status}`,
    );

    const both = await discover(ISSUER);
    add('two OAuth discovery documents agree on the HTTPS issuer', both.ok, both.error);
    if (both.docs.length === 2) {
      const [first, second] = both.docs;
      add(
        'both discovery documents publish identical endpoints',
        first?.['authorization_endpoint'] === second?.['authorization_endpoint'] &&
          first?.['token_endpoint'] === second?.['token_endpoint'],
      );
      add(
        'PKCE S256 and public client auth method none are offered',
        Array.isArray(first?.['code_challenge_methods_supported']) &&
          first['code_challenge_methods_supported'].includes('S256') &&
          Array.isArray(first?.['token_endpoint_auth_methods_supported']) &&
          first['token_endpoint_auth_methods_supported'].includes('none'),
      );
    }

    const resourceMetaResp = await tlsFetch(`${ISSUER}/.well-known/oauth-protected-resource/mcp`, {
      headers: { accept: 'application/json' },
    });
    const resourceMeta = await resourceMetaResp.json();
    add(
      'protected resource metadata names /mcp and this HTTPS issuer',
      resourceMeta['resource'] === RESOURCE &&
        Array.isArray(resourceMeta['authorization_servers']) &&
        resourceMeta['authorization_servers'][0] === ISSUER,
    );

    const alt = await discover(ISSUER_ALT);
    add('client configured for another host refuses the wrong issuer', !alt.ok, alt.error);

    const wrongCa = createDemoCertificate(new Date(), 30, { hostnames: [new URL(ISSUER).hostname], ipAddresses: [] });
    const wrongScoped = scopedCaFetch(wrongCa.ca);
    let wrongRefused = false;
    try {
      await wrongScoped.fetch(`${ISSUER}/.well-known/oauth-authorization-server`);
    } catch {
      wrongRefused = true;
    } finally {
      await wrongScoped.close();
    }
    add('client trusting a wrong CA certificate is refused by TLS', wrongRefused);

    const wrongResourceAuth = await tlsFetch(
      `${ISSUER}/oauth/auth?client_id=${CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=${encodeURIComponent(SCOPE)}&code_challenge=x&code_challenge_method=S256&state=s&resource=${encodeURIComponent(`${ISSUER}/other`)}`,
      { redirect: 'manual' },
    );
    const wrongResourceAuthBody = await wrongResourceAuth.json().catch(() => ({}));
    add(
      'authorize refuses a wrong resource parameter',
      wrongResourceAuth.status === 400 && wrongResourceAuthBody['error'] === 'invalid_target',
    );

    const wrongResourceToken = await exchange('not-a-code', 'not-a-verifier', `${ISSUER}/other`);
    add(
      'token endpoint refuses a wrong resource parameter',
      wrongResourceToken.status === 400 && wrongResourceToken.body['error'] === 'invalid_target',
    );

    const onDutyJar = new Map();
    const onDutyAuth = await authorize(onDutyJar, ON_DUTY);
    add(
      'on-duty operator completes OAuth login and consent over Caddy HTTPS',
      onDutyAuth.code !== '' && onDutyAuth.iss === ISSUER,
    );

    const onDutyExchange = await exchange(onDutyAuth.code, onDutyAuth.verifier, RESOURCE);
    const onDutyToken = typeof onDutyExchange.body['access_token'] === 'string' ? onDutyExchange.body['access_token'] : '';
    add(
      'token endpoint issues an access token with no refresh token',
      onDutyExchange.status === 200 && onDutyToken !== '' && onDutyExchange.body['refresh_token'] === undefined,
      `HTTP ${onDutyExchange.status}`,
    );

    const demoTickets = await mcpCall(onDutyToken, 'list_tickets', { batch: 'demo' });
    add(
      'MCP list_tickets reads demo game tickets from fake-game',
      demoTickets.status === 200 && !demoTickets.error && demoTickets.text.includes('T-1001'),
      `HTTP ${demoTickets.status}`,
    );

    const incidentS12 = await mcpCall(onDutyToken, 'get_incident', { incident_id: 'S-12' });
    add(
      'MCP get_incident reads incident S-12 over HTTPS',
      incidentS12.status === 200 && !incidentS12.error && incidentS12.text.includes('S-12'),
      `HTTP ${incidentS12.status}`,
    );

    const directGrant = await mcpCall(onDutyToken, 'propose_compensation', {
      player_id: 'P-104',
      incident_id: 'S-12',
      ticket_id: 'T-1001',
      diamonds: 30,
    });
    add(
      'MCP propose_compensation under threshold grants 30 diamonds directly',
      directGrant.status === 200 && !directGrant.error && directGrant.text.includes('Đã phát 30 kim cương'),
      `HTTP ${directGrant.status}`,
    );

    const hoaJar = new Map();
    const hoaAuth = await authorize(hoaJar, HOA);
    const hoaExchange = await exchange(hoaAuth.code, hoaAuth.verifier, RESOURCE);
    const hoaToken = typeof hoaExchange.body['access_token'] === 'string' ? hoaExchange.body['access_token'] : '';

    const overThreshold = await mcpCall(hoaToken, 'propose_compensation', {
      player_id: 'P-102',
      incident_id: 'S-12',
      ticket_id: 'T-1003',
      diamonds: 90,
    });
    const confirmPathMatch = /\/xac-nhan\/(dx-[0-9a-f]{16})/.exec(overThreshold.text);
    const proposalId = confirmPathMatch?.[1] ?? '';
    add(
      'MCP propose_compensation at 90 diamonds requires shift_lead approval and returns HTTPS confirmation link',
      overThreshold.status === 200 &&
        overThreshold.reasonCode === 'NEEDS_APPROVAL' &&
        overThreshold.text.includes(`${ISSUER}/xac-nhan/`) &&
        proposalId !== '',
    );

    if (proposalId !== '') {
      const hoaPageCookie = await gatewayPageSession(HOA);
      const cardResp = await tlsFetch(`${ISSUER}/xac-nhan/${proposalId}`, { headers: { cookie: hoaPageCookie } });
      const cardHtml = await cardResp.text();
      const sendPress = await tlsFetch(`${ISSUER}/xac-nhan/${proposalId}/gui`, {
        method: 'POST',
        redirect: 'manual',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          cookie: hoaPageCookie,
          origin: ISSUER,
        },
        body: new URLSearchParams({ csrf: csrfOf(cardHtml) }).toString(),
      });
      await sendPress.text();

      const quangPageCookie = await gatewayPageSession(QUANG);
      const inboxResp = await tlsFetch(`${ISSUER}/cho-duyet`, { headers: { cookie: quangPageCookie } });
      await inboxResp.text();

      const thuPageCookie = await gatewayPageSession(THU);
      const approvalResp = await tlsFetch(`${ISSUER}/duyet/${proposalId}`, { headers: { cookie: thuPageCookie } });
      const approvalHtml = await approvalResp.text();
      const approvePress = await tlsFetch(`${ISSUER}/duyet/${proposalId}/duyet`, {
        method: 'POST',
        redirect: 'manual',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          cookie: thuPageCookie,
          origin: ISSUER,
        },
        body: new URLSearchParams({ csrf: csrfOf(approvalHtml), reason: 'Đồng ý bồi thường sự cố S-12' }).toString(),
      });
      await approvePress.text();

      const playerAfterApproval = await mcpCallUntil(
        onDutyToken,
        'get_player',
        { player_id: 'P-102' },
        (answer) => answer.text.includes('Tổng kim cương đã nhận: 90'),
      );
      add(
        'confirmation page, approval inbox and shift_lead approval page complete over Caddy HTTPS and grant 90 diamonds',
        cardResp.status === 200 &&
          sendPress.status === 303 &&
          inboxResp.status === 200 &&
          approvalResp.status === 200 &&
          approvePress.status === 303 &&
          playerAfterApproval.status === 200 &&
          !playerAfterApproval.error &&
          playerAfterApproval.text.includes('Tổng kim cương đã nhận: 90'),
        `card ${cardResp.status}, send ${sendPress.status}, inbox ${inboxResp.status}, approval ${approvalResp.status}, approve ${approvePress.status}, player ${playerAfterApproval.status}`,
      );
    }

    const revokeResp = await tlsFetch(`${ISSUER}/oauth/token/revocation`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token: onDutyToken, client_id: CLIENT_ID }).toString(),
    });
    await revokeResp.text();
    const onDutyAfterRevoke = await mcpCall(onDutyToken, 'get_incident', { incident_id: 'S-12' });
    add(
      'revoking an access token at /oauth/token/revocation blocks the next MCP call with 401',
      revokeResp.status === 200 && onDutyAfterRevoke.status === 401,
      `revoke ${revokeResp.status}, mcp ${onDutyAfterRevoke.status}`,
    );

    const hoaStillWorks = await mcpCall(hoaToken, 'get_incident', { incident_id: 'S-12' });
    const disconnected = await disconnectOnPage(HOA);
    const hoaAfterDisconnect = await mcpCall(hoaToken, 'get_incident', { incident_id: 'S-12' });
    add(
      'disconnecting a grant on /ket-noi blocks that user while isolating other grants',
      hoaStillWorks.status === 200 && !hoaStillWorks.error && disconnected && hoaAfterDisconnect.status === 401,
    );
  } finally {
    await listener.close();
    await scoped.close();
  }

  for (const check of checks) {
    const detail = check.detail === undefined ? '' : ` (${redact(check.detail)})`;
    process.stdout.write(`${check.ok ? 'PASS' : 'FAIL'} ${check.name}${detail}\n`);
  }
  const failed = checks.filter((check) => !check.ok);
  process.stdout.write(`\n${checks.length - failed.length}/${checks.length} checks passed\n`);
  if (failed.length > 0) process.exitCode = 1;
}

await main();
