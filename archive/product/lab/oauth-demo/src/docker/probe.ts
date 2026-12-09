import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { scopedCaFetch } from '../ca-fetch.js';
import { createDemoCertificate } from '../https/cert.js';

interface Check {
  readonly name: string;
  readonly ok: boolean;
  readonly detail?: string;
}

const RUN_DIR = process.env['LAB_DOCKER_RUN_DIR'] ?? '/run/lab';
const FIXTURE = JSON.parse(readFileSync(join(RUN_DIR, 'fixture.json'), 'utf8')) as {
  issuer: string;
  issuerAlt: string;
  resource: string;
  callbackPort: number;
};

const ISSUER = FIXTURE.issuer;
const ISSUER_ALT = FIXTURE.issuerAlt;
const RESOURCE = FIXTURE.resource;
const CALLBACK_PORT = FIXTURE.callbackPort;
const CLIENT_ID = 'mausbot-desktop';
const REDIRECT_URI = `http://127.0.0.1:${CALLBACK_PORT}/mcp-oauth/callback`;
const SCOPE = 'mcp:read mcp:propose';
const HOA = 'NV-02';
const NAM = 'NV-05';
const PASSWORD_OF = JSON.parse(readFileSync(join(RUN_DIR, 'pages.json'), 'utf8')) as Record<string, string>;

const checks: Check[] = [];
const secrets = new Set<string>();
let fetch: typeof globalThis.fetch = globalThis.fetch;

function add(name: string, ok: boolean, detail?: string): void {
  checks.push(detail === undefined ? { name, ok } : { name, ok, detail });
}

function secret(value: string | undefined): void {
  if (value !== undefined && value !== '') secrets.add(value);
}

function redact(text: string): string {
  let out = text;
  for (const value of secrets) out = out.split(value).join('***');
  return out;
}

function safe(url: string): string {
  const parsed = new URL(url);
  return `${parsed.origin}${parsed.pathname}`;
}

function jarOf(map: Map<string, string>): string {
  return [...map.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

function keepCookies(map: Map<string, string>, response: Response): void {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  for (const line of headers.getSetCookie?.() ?? []) {
    const pair = line.split(';')[0] ?? '';
    const at = pair.indexOf('=');
    if (at > 0) map.set(pair.slice(0, at), pair.slice(at + 1));
  }
}

function csrfOf(html: string): string {
  const token = /name="csrf" value="([^"]+)"/.exec(html)?.[1];
  if (token === undefined) throw new Error('no CSRF token on the page');
  return token;
}

function pkce(): { verifier: string; challenge: string } {
  const verifier = randomBytes(48).toString('base64url');
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') };
}

function callbackListener(): { ready: Promise<void>; close: () => Promise<void> } {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${CALLBACK_PORT}`);
    if (url.pathname !== '/mcp-oauth/callback') {
      res.writeHead(404).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': 'text/plain' }).end('da nhan callback');
  });
  return {
    ready: new Promise<void>((resolve) => server.listen(CALLBACK_PORT, '127.0.0.1', () => resolve())),
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

interface TokenAnswer {
  readonly status: number;
  readonly body: Record<string, unknown>;
}

async function authorize(person: Map<string, string>, employeeId: string): Promise<{ code: string; state: string; iss: string | null; verifier: string }> {
  const password = PASSWORD_OF[employeeId];
  if (password === undefined) throw new Error(`no page password for ${employeeId}`);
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
      await fetch(next).catch(() => undefined);
      const params = new URL(next).searchParams;
      const code = params.get('code') ?? '';
      secret(code);
      return { code, state: params.get('state') ?? '', iss: params.get('iss'), verifier: pkcePair.verifier };
    }
    const response = await fetch(next, { redirect: 'manual', headers: { cookie: jarOf(person) } });
    keepCookies(person, response);
    const location = response.headers.get('location');
    if (location !== null) {
      next = new URL(location, next).toString();
      continue;
    }
    const html = await response.text();
    if (html.includes('Đăng nhập giả lập')) {
      const body = new URLSearchParams({ csrf: csrfOf(html), employee: employeeId, password });
      const posted = await fetch(next, {
        method: 'POST',
        redirect: 'manual',
        headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: jarOf(person) },
        body: body.toString(),
      });
      keepCookies(person, posted);
      const target = posted.headers.get('location');
      if (target === null) throw new Error(`login answered ${posted.status} without a redirect`);
      next = new URL(target, next).toString();
      continue;
    }
    if (html.includes('Cho phép kết nối')) {
      const body = new URLSearchParams({ csrf: csrfOf(html), decision: 'allow' });
      const posted = await fetch(next, {
        method: 'POST',
        redirect: 'manual',
        headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: jarOf(person) },
        body: body.toString(),
      });
      keepCookies(person, posted);
      const target = posted.headers.get('location');
      if (target === null) throw new Error(`consent answered ${posted.status} without a redirect`);
      next = new URL(target, next).toString();
      continue;
    }
    throw new Error(`unexpected page at ${safe(next)} (HTTP ${response.status})`);
  }
  throw new Error(`authorize did not settle at ${safe(next)}`);
}

async function exchange(code: string, verifier: string, resource: string): Promise<TokenAnswer> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: verifier,
    resource,
    client_id: CLIENT_ID,
  });
  const response = await fetch(`${ISSUER}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text === '' ? {} : (JSON.parse(text) as Record<string, unknown>);
  } catch {
    parsed = { raw: text };
  }
  const token = typeof parsed['access_token'] === 'string' ? parsed['access_token'] : undefined;
  secret(token);
  return { status: response.status, body: parsed };
}

interface McpReply {
  readonly status: number;
  readonly text: string;
  readonly reasonCode: string | null;
  readonly error: boolean;
}

async function mcp(token: string, tool: string, args: Record<string, unknown>): Promise<McpReply> {
  const response = await fetch(RESOURCE, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } }),
  });
  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text === '' ? {} : (JSON.parse(text) as Record<string, unknown>);
  } catch {
    parsed = {};
  }
  const result = parsed['result'] as { content?: { text?: string }[]; _meta?: Record<string, unknown>; isError?: boolean } | undefined;
  const content = result?.content?.[0]?.text ?? '';
  const reason = typeof result?._meta?.['reason_code'] === 'string' ? (result._meta['reason_code'] as string) : null;
  return { status: response.status, text: content, reasonCode: reason, error: result?.isError === true };
}

async function discover(base: string): Promise<{ ok: boolean; error?: string; docs: Record<string, unknown>[] }> {
  const docs: Record<string, unknown>[] = [];
  for (const path of ['/.well-known/oauth-authorization-server', '/.well-known/openid-configuration']) {
    const response = await fetch(`${base}${path}`, { headers: { accept: 'application/json' } });
    if (!response.ok) return { ok: false, error: `${path} HTTP ${response.status}`, docs };
    const body = (await response.json()) as Record<string, unknown>;
    if (body['issuer'] !== base) return { ok: false, error: `${path} names issuer ${String(body['issuer'])}`, docs };
    docs.push(body);
  }
  return { ok: true, docs };
}

async function pageSession(employeeId: string): Promise<{ cookie: string }> {
  const password = PASSWORD_OF[employeeId];
  if (password === undefined) throw new Error(`no page password for ${employeeId}`);
  const response = await fetch(`${ISSUER}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee: employeeId, password }).toString(),
  });
  const cookie = (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  if (cookie === '') throw new Error('the login page set no session cookie');
  return { cookie };
}

async function disconnect(employeeId: string): Promise<void> {
  const session = await pageSession(employeeId);
  const page = await fetch(`${ISSUER}/ket-noi`, { headers: { cookie: session.cookie } });
  const html = await page.text();
  const action = /action="([^"]*\/ngat)"/.exec(html)?.[1];
  if (action === undefined) throw new Error('the connection page lists no disconnect form');
  const csrf = csrfOf(html);
  const posted = await fetch(new URL(action.replace(/&amp;/g, '&'), ISSUER).toString(), {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: session.cookie },
    body: new URLSearchParams({ csrf }).toString(),
  });
  if (posted.status !== 303) throw new Error(`disconnect answered ${posted.status}`);
}

function traceRows(): Record<string, unknown>[] {
  const db = new Database(join(RUN_DIR, 'data', 'gateway.sqlite'), { readonly: true, fileMustExist: true });
  try {
    return db.prepare('SELECT requester, caller, tool, object_id, grant_id, outcome, out_of_scope FROM trace ORDER BY seq').all() as Record<string, unknown>[];
  } finally {
    db.close();
  }
}

async function main(): Promise<void> {
  const ca = readFileSync(join(RUN_DIR, 'ca.crt'), 'utf8');
  const scoped = scopedCaFetch(ca);
  fetch = scoped.fetch;

  const listener = callbackListener();
  await listener.ready;
  const hoa = new Map<string, string>();
  const nam = new Map<string, string>();
  let hoaToken = '';
  let namToken = '';

  try {
    const both = await discover(ISSUER);
    add('two discovery documents agree on the issuer', both.ok, both.error);
    if (both.docs.length === 2) {
      const [first, second] = both.docs;
      add('both documents carry the same endpoints', first?.['authorization_endpoint'] === second?.['authorization_endpoint'] && first?.['token_endpoint'] === second?.['token_endpoint']);
      add('no registration endpoint is published', first?.['registration_endpoint'] === undefined);
      add('no client id metadata document support is published', first?.['client_id_metadata_document_supported'] !== true);
      add('both token auth methods are listed', Array.isArray(first?.['token_endpoint_auth_methods_supported']) && (first?.['token_endpoint_auth_methods_supported'] as string[]).includes('none'));
      add('PKCE S256 is offered', Array.isArray(first?.['code_challenge_methods_supported']) && (first?.['code_challenge_methods_supported'] as string[]).includes('S256'));
    }

    const resource = await fetch(`${ISSUER}/.well-known/oauth-protected-resource/mcp`, { headers: { accept: 'application/json' } });
    const resourceBody = (await resource.json()) as Record<string, unknown>;
    add('protected resource metadata names the /mcp resource', resourceBody['resource'] === RESOURCE);
    add('protected resource metadata names this issuer', Array.isArray(resourceBody['authorization_servers']) && (resourceBody['authorization_servers'] as string[])[0] === ISSUER);

    const alt = await discover(ISSUER_ALT);
    add('a client configured for another host refuses the wrong issuer', !alt.ok, alt.error);

    const wrongAuthority = createDemoCertificate(new Date(), 30, { hostnames: [ISSUER_ALT], ipAddresses: [] });
    const wrongScoped = scopedCaFetch(wrongAuthority.ca);
    let wrongRefused = false;
    try {
      await wrongScoped.fetch(`${ISSUER}/.well-known/oauth-authorization-server`, { headers: { accept: 'application/json' } });
    } catch {
      wrongRefused = true;
    } finally {
      await wrongScoped.close();
    }
    add('a client trusting the wrong certificate is refused', wrongRefused);

    const wrongResourceAuth = await fetch(
      `${ISSUER}/oauth/auth?client_id=${CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&scope=${encodeURIComponent(SCOPE)}&code_challenge=x&code_challenge_method=S256&state=s&resource=${encodeURIComponent(`${ISSUER}/other`)}`,
      { redirect: 'manual' },
    );
    const wrongResourceAuthBody = (await wrongResourceAuth.json().catch(() => ({}))) as Record<string, unknown>;
    add('authorize refuses a wrong resource', wrongResourceAuth.status === 400 && wrongResourceAuthBody['error'] === 'invalid_target');

    const wrongResourceToken = await exchange('not-a-code', 'not-a-verifier', `${ISSUER}/other`);
    add('the token endpoint refuses a wrong resource', wrongResourceToken.status === 400 && wrongResourceToken.body['error'] === 'invalid_target');

    const hoaAuth = await authorize(hoa, HOA);
    add('Hoa completes consent and the loopback callback carries a code', hoaAuth.code !== '' && hoaAuth.state !== '');
    add('the callback carries the expected issuer', hoaAuth.iss === ISSUER, hoaAuth.iss === null ? 'no iss' : undefined);
    const hoaExchange = await exchange(hoaAuth.code, hoaAuth.verifier, RESOURCE);
    add('Hoa exchanges the code at the token endpoint', hoaExchange.status === 200 && typeof hoaExchange.body['access_token'] === 'string', `HTTP ${hoaExchange.status}`);
    add('no refresh token is issued', hoaExchange.body['refresh_token'] === undefined);
    hoaToken = typeof hoaExchange.body['access_token'] === 'string' ? (hoaExchange.body['access_token'] as string) : '';

    const namAuth = await authorize(nam, NAM);
    const namExchange = await exchange(namAuth.code, namAuth.verifier, RESOURCE);
    namToken = typeof namExchange.body['access_token'] === 'string' ? (namExchange.body['access_token'] as string) : '';
    add('Nam connects on the same client with a second grant', namExchange.status === 200 && namToken !== '' && namToken !== hoaToken);

    const hoaFirst = await mcp(hoaToken, 'get_task', { task_id: 'T-12' });
    add('Hoa reads a task over MCP', hoaFirst.status === 200 && !hoaFirst.error, `HTTP ${hoaFirst.status}`);
    const namFirst = await mcp(namToken, 'get_task', { task_id: 'T-12' });
    add('Nam reads a task over MCP', namFirst.status === 200 && !namFirst.error, `HTTP ${namFirst.status}`);
    const hoaAgain = await mcp(hoaToken, 'get_task', { task_id: 'T-13' });
    add('Hoa still reads after Nam connected (interleaved)', hoaAgain.status === 200 && !hoaAgain.error);

    const namHidden = await mcp(namToken, 'get_task', { task_id: 'T-61' });
    add('Nam is refused a task outside his department', namHidden.status === 200 && namHidden.text.includes('Không tìm thấy'), `HTTP ${namHidden.status}`);

    await disconnect(NAM);
    const namAfter = await mcp(namToken, 'get_task', { task_id: 'T-12' });
    add('Nam is blocked at the next turn after revoke', namAfter.status === 401, `HTTP ${namAfter.status}`);
    const hoaAfter = await mcp(hoaToken, 'get_task', { task_id: 'T-12' });
    add('Hoa still reads after Nam is revoked', hoaAfter.status === 200 && !hoaAfter.error, `HTTP ${hoaAfter.status}`);

    const rows = traceRows();
    const getTask = rows.filter((row) => row['tool'] === 'get_task');
    const hoaRows = getTask.filter((row) => row['requester'] === HOA);
    const namRows = getTask.filter((row) => row['requester'] === NAM);
    add('the trace names Hoa on her own calls', hoaRows.length >= 1 && hoaRows.every((row) => row['caller'] === 'user_device'));
    add('the trace names Nam on his own calls', namRows.length >= 1 && namRows.every((row) => row['caller'] === 'user_device'));
    const grants = new Set(getTask.map((row) => row['grant_id']).filter((value): value is string => typeof value === 'string' && value !== ''));
    add('the trace carries a distinct grant per person', grants.size >= 2);
    const stored = JSON.stringify(rows);
    add('no raw token is written to the trace', !stored.includes(hoaToken) && !stored.includes(namToken));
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
