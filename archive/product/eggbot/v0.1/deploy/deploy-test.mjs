import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request as httpRequest } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startConsoleGate } from './runtime/console-gate.mjs';
import { startTcpBridge } from './runtime/net-bridge.mjs';
import { generateSecret, parseEnvLines, setupEnvFile } from './setup-env.mjs';
import { buildVerifyEnvContent, validateComposeConfig } from './verify-local.mjs';

const deployDir = dirname(fileURLToPath(import.meta.url));
const runtimeDir = join(deployDir, 'runtime');
const labRoot = resolve(deployDir, '..', '..', '..', 'lab');

test('every deploy script passes node syntax check and contains no code comments', () => {
  const files = [
    ...readdirSync(deployDir)
      .filter((name) => name.endsWith('.mjs'))
      .map((name) => join(deployDir, name)),
    ...readdirSync(runtimeDir)
      .filter((name) => name.endsWith('.mjs'))
      .map((name) => join(runtimeDir, name)),
  ];
  assert.ok(files.length >= 7);
  for (const file of files) {
    const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    assert.equal(res.status, 0, `${file}: ${res.stderr}`);
    const content = readFileSync(file, 'utf8');
    assert.doesNotMatch(content, /^\s*\/\//m, `${file} contains a line comment`);
    assert.doesNotMatch(content, /\/\*/, `${file} contains a block comment`);
  }
});

test('setup-env generates strong secrets, keeps .env.example clean, and respects --rotate and --force', () => {
  const exampleText = readFileSync(join(deployDir, '.env.example'), 'utf8');
  const exampleMap = new Map(parseEnvLines(exampleText).map((entry) => [entry.key, entry.value]));
  assert.equal(exampleMap.get('LAB_SERVICE_KEY'), '');
  assert.equal(exampleMap.get('CONSOLE_PASSWORD'), '');

  for (const yamlName of ['compose.yaml', 'compose-verify.yaml']) {
    const yamlText = readFileSync(join(deployDir, yamlName), 'utf8');
    for (const line of yamlText.split(/\r?\n/)) {
      if (/(?:PASSWORD|SERVICE_KEY):/.test(line)) {
        assert.match(line.trim(), /^(?:CONSOLE_PASSWORD|LAB_SERVICE_KEY):\s*\$\{[A-Z0-9_]+\}$/);
      }
    }
  }

  const temp = mkdtempSync(join(tmpdir(), 'deploy-setup-test-'));
  try {
    copyFileSync(join(deployDir, '.env.example'), join(temp, '.env.example'));
    const first = setupEnvFile({ dir: temp });
    assert.equal(first.created, true);
    const firstMap = new Map(parseEnvLines(readFileSync(first.envPath, 'utf8')).map((entry) => [entry.key, entry.value]));
    const key1 = firstMap.get('LAB_SERVICE_KEY') ?? '';
    const pass1 = firstMap.get('CONSOLE_PASSWORD') ?? '';
    assert.ok(key1.length >= 40);
    assert.ok(pass1.length >= 40);
    assert.notEqual(key1, pass1);

    const skipped = setupEnvFile({ dir: temp });
    assert.equal(skipped.created, false);

    const customText = readFileSync(first.envPath, 'utf8').replace(
      'PUBLIC_BASE_URL=https://localhost:8443',
      'PUBLIC_BASE_URL=https://dong-goi.example.com',
    );
    writeFileSync(first.envPath, customText, 'utf8');

    const rotated = setupEnvFile({ dir: temp, rotate: true });
    assert.equal(rotated.created, true);
    const rotatedMap = new Map(parseEnvLines(readFileSync(rotated.envPath, 'utf8')).map((entry) => [entry.key, entry.value]));
    assert.equal(rotatedMap.get('PUBLIC_BASE_URL'), 'https://dong-goi.example.com');
    assert.notEqual(rotatedMap.get('LAB_SERVICE_KEY'), key1);
    assert.notEqual(rotatedMap.get('CONSOLE_PASSWORD'), pass1);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('compose.yaml and compose-verify.yaml validate and keep internal services off host ports', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'deploy-compose-test-'));
  const envPath = join(temp, '.env');
  writeFileSync(envPath, buildVerifyEnvContent(), 'utf8');
  try {
    const validated = await validateComposeConfig(envPath);
    assert.equal(validated.ok, true, validated.ok ? '' : `${validated.stage}: ${validated.detail}`);

    const prod = validated.prodConfig;
    const internalServices = ['fake-directory', 'fake-tasks', 'fake-leave', 'fake-game', 'gateway', 'console'];
    for (const name of internalServices) {
      const svc = prod.services[name];
      assert.ok(svc !== undefined, `missing service ${name}`);
      assert.equal(svc.ports ?? undefined, undefined, `${name} must not expose host ports`);
      assert.deepEqual(Object.keys(svc.networks ?? {}), ['internal'], `${name} must attach only to internal network`);
    }

    assert.equal(prod.networks.internal.internal, true);
    assert.ok(Array.isArray(prod.services.caddy.ports) && prod.services.caddy.ports.length >= 1);
    assert.deepEqual(Object.keys(prod.services.caddy.networks ?? {}).sort(), ['edge', 'internal']);

    const verify = validated.verifyConfig;
    assert.equal(verify.services.caddy.ports ?? undefined, undefined);
    assert.deepEqual(Object.keys(verify.services.client.networks ?? {}), ['edge']);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('caddy.conf exposes only required gateway and console paths and blocks internal endpoints', () => {
  const caddy = readFileSync(join(deployDir, 'caddy.conf'), 'utf8');
  assert.match(caddy, /tls \{\$CADDY_TLS:internal\}/);
  assert.match(caddy, /path \/mcp/);
  assert.match(caddy, /path \/\.well-known\/oauth-authorization-server/);
  assert.match(caddy, /path \/\.well-known\/oauth-protected-resource\/mcp/);
  assert.match(caddy, /path \/oauth\/auth/);
  assert.match(caddy, /path \/oauth\/token/);
  assert.match(caddy, /path \/oauth\/token\/revocation/);
  assert.match(caddy, /path \/xac-nhan\/\*/);
  assert.match(caddy, /path \/duyet\/\*/);
  assert.match(caddy, /path \/bang-bac/);
  assert.match(caddy, /header_up Host \{http\.request\.hostport\}/);
  assert.match(caddy, /header_up X-Forwarded-Host \{http\.request\.hostport\}/);
  assert.doesNotMatch(caddy, /header_up (?:Host|X-Forwarded-Host) \{http\.request\.host\}/);
  assert.match(caddy, /respond "Not Found" 404/);
  assert.doesNotMatch(caddy, /path \/health/);
  assert.doesNotMatch(caddy, /path \/v1/);
  assert.doesNotMatch(caddy, /path \/admin/);
  assert.doesNotMatch(caddy, /noi-bo/);
});

test('net-bridge forwards TCP traffic cleanly and closes open sockets', async () => {
  const upstream = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ url: req.url, ok: true }));
  });
  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', () => resolve()));
  const upstreamPort = upstream.address().port;

  const bridge = await startTcpBridge({
    listenHost: '127.0.0.1',
    listenPort: 0,
    targetHost: '127.0.0.1',
    targetPort: upstreamPort,
  });

  try {
    const resp = await fetch(`http://127.0.0.1:${bridge.port}/ping`);
    assert.equal(resp.status, 200);
    const body = await resp.json();
    assert.deepEqual(body, { url: '/ping', ok: true });
  } finally {
    await bridge.close();
    await new Promise((resolve) => upstream.close(() => resolve()));
  }
});

test('console-gate enforces login, CSRF, origin checks, header rewriting and path allowlist', async () => {
  await assert.rejects(() =>
    startConsoleGate({
      listenHost: '127.0.0.1',
      listenPort: 0,
      upstreamHost: '127.0.0.1',
      upstreamPort: 8793,
      publicBaseUrl: 'https://dong-goi.example.com',
      consolePassword: 'short',
    }),
  );

  let seenUpstream = null;
  const upstream = createServer((req, res) => {
    seenUpstream = {
      method: req.method,
      url: req.url,
      host: req.headers.host,
      origin: req.headers.origin ?? null,
      cookie: req.headers.cookie ?? null,
    };
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<h1>Console nội bộ</h1>');
  });
  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', () => resolve()));
  const upstreamPort = upstream.address().port;

  const password = generateSecret();
  const publicBaseUrl = 'https://dong-goi.example.com';
  const gate = await startConsoleGate({
    listenHost: '127.0.0.1',
    listenPort: 0,
    upstreamHost: '127.0.0.1',
    upstreamPort,
    publicBaseUrl,
    consoleUser: 'mentor',
    consolePassword: password,
  });

  try {
    const unauthHtml = await fetch(`${gate.url}/bang-bac`, { headers: { accept: 'text/html' } });
    assert.equal(unauthHtml.status, 401);
    const loginMarkup = await unauthHtml.text();
    assert.match(loginMarkup, /Đăng nhập trang điều khiển/);
    assert.equal(seenUpstream, null);

    const unauthJson = await fetch(`${gate.url}/permissions`, { method: 'POST' });
    assert.equal(unauthJson.status, 401);
    await unauthJson.text();

    const csrf = /name="csrf" value="([^"]+)"/.exec(loginMarkup)?.[1] ?? '';
    assert.notEqual(csrf, '');

    const foreignLogin = await fetch(`${gate.url}/console/dang-nhap`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        origin: 'https://evil.example',
      },
      body: new URLSearchParams({ csrf, password }).toString(),
    });
    assert.equal(foreignLogin.status, 403);
    await foreignLogin.text();

    const wrongCandidate = `${generateSecret()}x`;
    const wrongLogin = await fetch(`${gate.url}/console/dang-nhap`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        origin: publicBaseUrl,
      },
      body: new URLSearchParams({ csrf, password: wrongCandidate }).toString(),
    });
    assert.equal(wrongLogin.status, 401);
    const retryMarkup = await wrongLogin.text();
    const retryCsrf = /name="csrf" value="([^"]+)"/.exec(retryMarkup)?.[1] ?? '';

    const okLogin = await fetch(`${gate.url}/console/dang-nhap`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        origin: publicBaseUrl,
      },
      body: new URLSearchParams({ csrf: retryCsrf, next: '/bang-bac', password }).toString(),
    });
    assert.equal(okLogin.status, 303);
    assert.equal(okLogin.headers.get('location'), '/bang-bac');
    const setCookie = okLogin.headers.get('set-cookie') ?? '';
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);
    assert.match(setCookie, /Secure/);
    const sessionPair = setCookie.split(';')[0] ?? '';

    const authedGet = await fetch(`${gate.url}/bang-bac`, {
      headers: { cookie: `${sessionPair}; other=1` },
    });
    assert.equal(authedGet.status, 200);
    await authedGet.text();
    assert.deepEqual(seenUpstream, {
      method: 'GET',
      url: '/bang-bac',
      host: `127.0.0.1:${upstreamPort}`,
      origin: null,
      cookie: 'other=1',
    });

    const foreignPost = await fetch(`${gate.url}/permissions`, {
      method: 'POST',
      headers: {
        cookie: sessionPair,
        origin: 'https://evil.example',
      },
    });
    assert.equal(foreignPost.status, 403);
    await foreignPost.text();

    const authedPost = await fetch(`${gate.url}/permissions`, {
      method: 'POST',
      headers: {
        cookie: sessionPair,
        origin: publicBaseUrl,
      },
    });
    assert.equal(authedPost.status, 200);
    await authedPost.text();
    assert.equal(seenUpstream.origin, `http://127.0.0.1:${upstreamPort}`);

    const blockedHealth = await fetch(`${gate.url}/health`, { headers: { cookie: sessionPair } });
    assert.equal(blockedHealth.status, 404);
    await blockedHealth.text();

    const blockedReset = await fetch(`${gate.url}/data/directory/reset`, {
      method: 'POST',
      headers: { cookie: sessionPair, origin: publicBaseUrl },
    });
    assert.equal(blockedReset.status, 404);
    await blockedReset.text();

    const basicHeader = `Basic ${Buffer.from(`mentor:${password}`).toString('base64')}`;
    const basicResp = await fetch(`${gate.url}/trace`, { headers: { authorization: basicHeader } });
    assert.equal(basicResp.status, 200);
    await basicResp.text();

    const logoutResp = await fetch(`${gate.url}/console/dang-xuat`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie: sessionPair, origin: publicBaseUrl },
    });
    assert.equal(logoutResp.status, 303);

    const afterLogout = await fetch(`${gate.url}/bang-bac`);
    assert.equal(afterLogout.status, 401);
    await afterLogout.text();
  } finally {
    await gate.close();
    await new Promise((resolve) => upstream.close(() => resolve()));
  }
});

async function reserveUnusedPort() {
  const srv = createNetServer();
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve()));
  const port = srv.address().port;
  await new Promise((resolve) => srv.close(() => resolve()));
  return port;
}

function isGatewayEdgePath(pathname) {
  if (
    pathname === '/mcp' ||
    pathname === '/.well-known/oauth-authorization-server' ||
    pathname === '/.well-known/openid-configuration' ||
    pathname === '/.well-known/oauth-protected-resource' ||
    pathname === '/.well-known/oauth-protected-resource/mcp' ||
    pathname === '/oauth/auth' ||
    pathname === '/oauth/token' ||
    pathname === '/oauth/token/revocation' ||
    pathname === '/oauth/jwks' ||
    pathname === '/oauth/reg' ||
    pathname === '/oauth/register' ||
    pathname === '/dang-nhap' ||
    pathname === '/loi-khai' ||
    pathname === '/khai-bao' ||
    pathname === '/cho-duyet' ||
    pathname === '/ket-noi'
  ) {
    return true;
  }
  return (
    pathname.startsWith('/oauth/auth/') ||
    pathname.startsWith('/interaction/') ||
    pathname.startsWith('/xac-nhan/') ||
    pathname.startsWith('/loi-khai/') ||
    pathname.startsWith('/khai-bao/') ||
    pathname.startsWith('/duyet/') ||
    pathname.startsWith('/ket-noi/')
  );
}

function isConsoleEdgePath(pathname) {
  if (
    pathname === '/' ||
    pathname === '/console' ||
    pathname === '/tiers' ||
    pathname === '/bang-bac' ||
    pathname === '/bac' ||
    pathname === '/tools' ||
    pathname === '/permissions' ||
    pathname === '/playground' ||
    pathname === '/data' ||
    pathname === '/data/game/release-grading' ||
    pathname === '/assets/console.js' ||
    pathname === '/trace' ||
    pathname === '/trace/' ||
    pathname === '/trace/rows'
  ) {
    return true;
  }
  return (
    pathname.startsWith('/console/') ||
    pathname.startsWith('/tiers/') ||
    pathname.startsWith('/bang-bac/') ||
    pathname.startsWith('/bac/')
  );
}

async function startHistoryStack(temp, { quick }) {
  const { startGateway } = await import(pathToFileURL(join(labRoot, 'gateway', 'dist', 'lib.js')).href);
  const { startConsole } = await import(pathToFileURL(join(labRoot, 'console', 'dist', 'server.js')).href);
  const closers = [];
  const dataDir = join(temp, quick ? 'quick' : 'normal');
  mkdirSync(dataDir, { recursive: true });
  const deadPort = await reserveUnusedPort();
  const baseEnv = {
    LAB_SERVICE_KEY: generateSecret(),
    LAB_DATA_DIR: dataDir,
    LAB_TEST_HOOKS: '0',
    LAB_DIRECTORY_PORT: String(deadPort),
    LAB_TASKS_PORT: String(deadPort),
    LAB_LEAVE_PORT: String(deadPort),
    LAB_GAME_PORT: String(deadPort),
    LAB_DEMO_QUICK_LOGIN: quick ? '1' : '0',
  };
  const gateway = await startGateway({ port: 0, env: baseEnv });
  closers.push(() => gateway.close());
  const consoleSvc = await startConsole({ port: 0, env: { ...baseEnv, LAB_GATEWAY_PORT: String(gateway.port) } });
  closers.push(() => consoleSvc.close());
  const password = generateSecret();
  const publicBaseUrl = 'https://dong-goi.example.com';
  const gate = await startConsoleGate({
    listenHost: '127.0.0.1',
    listenPort: 0,
    upstreamHost: '127.0.0.1',
    upstreamPort: consoleSvc.port,
    publicBaseUrl,
    consoleUser: 'mentor',
    consolePassword: password,
    quickLogin: quick ? { host: '127.0.0.1', port: gateway.port } : false,
  });
  closers.push(() => gate.close());
  const edge = createServer((req, res) => {
    const parsed = new URL(req.url ?? '/', publicBaseUrl);
    const toGateway = isGatewayEdgePath(parsed.pathname);
    const toConsole = isConsoleEdgePath(parsed.pathname);
    if (!toGateway && !toConsole) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const upstreamReq = httpRequest(
      {
        hostname: '127.0.0.1',
        port: toGateway ? gateway.port : gate.port,
        method: req.method ?? 'GET',
        path: `${parsed.pathname}${parsed.search}`,
        headers: req.headers,
      },
      (upstreamRes) => {
        res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
        upstreamRes.pipe(res);
      },
    );
    req.pipe(upstreamReq);
  });
  await new Promise((resolve) => edge.listen(0, '127.0.0.1', () => resolve()));
  closers.push(
    () =>
      new Promise((resolve) => {
        edge.closeIdleConnections();
        edge.close(() => resolve());
      }),
  );
  return {
    edgeUrl: `http://127.0.0.1:${edge.address().port}`,
    password,
    publicBaseUrl,
    async close() {
      for (const close of [...closers].reverse()) await close().catch(() => undefined);
    },
  };
}

function cookieOf(response) {
  return (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

test(
  'quick-login mode: the history page opens with the gateway quick-login session and nothing else does',
  { skip: !existsSync(join(labRoot, 'console', 'dist', 'server.js')) ? 'lab dist not built' : false },
  async () => {
    const temp = mkdtempSync(join(tmpdir(), 'deploy-history-quick-'));
    const stack = await startHistoryStack(temp, { quick: true });
    try {
      const asBrowser = { accept: 'text/html' };

      const anonymousPage = await fetch(`${stack.edgeUrl}/trace`, { redirect: 'manual', headers: asBrowser });
      assert.equal(anonymousPage.status, 303);
      assert.equal(anonymousPage.headers.get('location'), '/dang-nhap?next=%2Ftrace');
      await anonymousPage.text();

      const anonymousRows = await fetch(`${stack.edgeUrl}/trace/rows`, { redirect: 'manual' });
      assert.equal(anonymousRows.status, 401);
      await anonymousRows.text();

      const forgedPage = await fetch(`${stack.edgeUrl}/trace`, {
        redirect: 'manual',
        headers: { ...asBrowser, cookie: 'lab_session=forged' },
      });
      assert.equal(forgedPage.status, 303);
      await forgedPage.text();

      const loginPage = await fetch(`${stack.edgeUrl}/dang-nhap?next=%2Ftrace`);
      assert.equal(loginPage.status, 200);
      assert.match(await loginPage.text(), /name="next" value="\/trace"/);

      const login = await fetch(`${stack.edgeUrl}/dang-nhap`, {
        method: 'POST',
        redirect: 'manual',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ employee: 'NV-21', quick: '1', next: '/trace' }).toString(),
      });
      assert.equal(login.status, 303);
      assert.equal(login.headers.get('location'), '/trace');
      const cookie = cookieOf(login);
      assert.match(cookie, /^lab_session=/);

      const page = await fetch(`${stack.edgeUrl}/trace`, { redirect: 'manual', headers: { ...asBrowser, cookie } });
      assert.equal(page.status, 200);
      assert.doesNotMatch(await page.text(), /Đăng nhập trang điều khiển/);

      const rows = await fetch(`${stack.edgeUrl}/trace/rows`, { headers: { cookie } });
      assert.equal(rows.status, 200);
      await rows.text();

      const script = await fetch(`${stack.edgeUrl}/assets/console.js`, { headers: { cookie } });
      assert.equal(script.status, 200);
      await script.text();

      for (const path of ['/', '/tools', '/permissions', '/playground', '/data', '/bang-bac']) {
        const blocked = await fetch(`${stack.edgeUrl}${path}`, { redirect: 'manual', headers: { ...asBrowser, cookie } });
        assert.equal(blocked.status, 401, `${path} still needs the console password`);
        assert.match(await blocked.text(), /Đăng nhập trang điều khiển/);
      }

      for (const path of ['/permissions', '/playground', '/trace/rows', '/data/game/release-grading']) {
        const write = await fetch(`${stack.edgeUrl}${path}`, {
          method: 'POST',
          redirect: 'manual',
          headers: { cookie, origin: stack.publicBaseUrl },
        });
        assert.equal(write.status, 401, `POST ${path} is not opened by the quick-login session`);
        await write.text();
      }

      const internal = await fetch(`${stack.edgeUrl}/noi-bo/phien`, { headers: { cookie } });
      assert.equal(internal.status, 404);
      await internal.text();

      const basicHeader = `Basic ${Buffer.from(`mentor:${stack.password}`).toString('base64')}`;
      const full = await fetch(`${stack.edgeUrl}/permissions`, { headers: { authorization: basicHeader } });
      assert.equal(full.status, 200);
      await full.text();
    } finally {
      await stack.close();
      rmSync(temp, { recursive: true, force: true });
    }
  },
);

test(
  'normal mode: the history page still asks for CONSOLE_PASSWORD and ignores a gateway session',
  { skip: !existsSync(join(labRoot, 'console', 'dist', 'server.js')) ? 'lab dist not built' : false },
  async () => {
    const temp = mkdtempSync(join(tmpdir(), 'deploy-history-normal-'));
    const stack = await startHistoryStack(temp, { quick: false });
    try {
      const asBrowser = { accept: 'text/html' };
      const anonymous = await fetch(`${stack.edgeUrl}/trace`, { redirect: 'manual', headers: asBrowser });
      assert.equal(anonymous.status, 401);
      assert.match(await anonymous.text(), /Đăng nhập trang điều khiển/);

      const quickAttempt = await fetch(`${stack.edgeUrl}/dang-nhap`, {
        method: 'POST',
        redirect: 'manual',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ employee: 'NV-21', quick: '1', next: '/trace' }).toString(),
      });
      assert.equal(quickAttempt.headers.get('set-cookie'), null);
      await quickAttempt.text();

      const forged = await fetch(`${stack.edgeUrl}/trace`, {
        redirect: 'manual',
        headers: { ...asBrowser, cookie: 'lab_session=forged' },
      });
      assert.equal(forged.status, 401);
      assert.match(await forged.text(), /Đăng nhập trang điều khiển/);

      const basicHeader = `Basic ${Buffer.from(`mentor:${stack.password}`).toString('base64')}`;
      const withPassword = await fetch(`${stack.edgeUrl}/trace`, { headers: { authorization: basicHeader } });
      assert.equal(withPassword.status, 200);
      await withPassword.text();
    } finally {
      await stack.close();
      rmSync(temp, { recursive: true, force: true });
    }
  },
);

test(
  'verify-probe passes all 24 HTTPS end-to-end checks against gateway, fake-game and console-gate',
  { skip: !existsSync(join(labRoot, 'gateway', 'dist', 'lib.js')) ? 'lab dist not built' : false },
  async () => {
    const temp = mkdtempSync(join(tmpdir(), 'deploy-e2e-'));
    const closers = [];
    try {
      const { createDemoCertificate } = await import(
        pathToFileURL(join(labRoot, 'oauth-demo', 'dist', 'https', 'cert.js')).href
      );
      const { startDirectory } = await import(
        pathToFileURL(join(labRoot, 'fake-directory', 'dist', 'server.js')).href
      );
      const { startTasksServer } = await import(
        pathToFileURL(join(labRoot, 'fake-tasks', 'dist', 'server.js')).href
      );
      const { startLeaveServer } = await import(
        pathToFileURL(join(labRoot, 'fake-leave', 'dist', 'server.js')).href
      );
      const { startGameServer } = await import(
        pathToFileURL(join(labRoot, 'fake-game', 'dist', 'server.js')).href
      );
      const { SEED_IDENTITIES, startGateway } = await import(
        pathToFileURL(join(labRoot, 'gateway', 'dist', 'lib.js')).href
      );
      const { startConsole } = await import(
        pathToFileURL(join(labRoot, 'console', 'dist', 'server.js')).href
      );

      const serviceKey = generateSecret();
      const consolePassword = generateSecret();
      const callbackPort = await reserveUnusedPort();
      const closedPort = await reserveUnusedPort();
      const httpsPort = await reserveUnusedPort();
      const publicBaseUrl = `https://localhost:${httpsPort}`;
      const issuerAlt = `https://127.0.0.1:${httpsPort}`;

      const dirData = join(temp, 'dir');
      const tasksData = join(temp, 'tasks');
      const leaveData = join(temp, 'leave');
      const gameData = join(temp, 'game');
      const gwData = join(temp, 'gw');
      const verifyDir = join(temp, 'verify');
      for (const d of [dirData, tasksData, leaveData, gameData, gwData, verifyDir]) {
        mkdirSync(d, { recursive: true });
      }

      const dirSvc = await startDirectory({
        port: 0,
        env: { LAB_SERVICE_KEY: serviceKey, LAB_DATA_DIR: dirData, LAB_TEST_HOOKS: '0' },
      });
      closers.push(() => dirSvc.close());

      const tasksSvc = await startTasksServer({
        port: 0,
        env: { LAB_SERVICE_KEY: serviceKey, LAB_DATA_DIR: tasksData, LAB_TEST_HOOKS: '0' },
      });
      closers.push(() => tasksSvc.close());

      const leaveSvc = await startLeaveServer({
        port: 0,
        env: { LAB_SERVICE_KEY: serviceKey, LAB_DATA_DIR: leaveData, LAB_TEST_HOOKS: '0' },
      });
      closers.push(() => leaveSvc.close());

      const gameSvc = await startGameServer({
        port: 0,
        env: { LAB_SERVICE_KEY: serviceKey, LAB_DATA_DIR: gameData, LAB_TEST_HOOKS: '0' },
      });
      closers.push(() => gameSvc.close());

      const sharedPortsEnv = {
        LAB_SERVICE_KEY: serviceKey,
        LAB_DATA_DIR: gwData,
        LAB_TEST_HOOKS: '0',
        LAB_PUBLIC_BASE_URL: publicBaseUrl,
        LAB_OAUTH_ISSUER: publicBaseUrl,
        LAB_OAUTH_EXTERNAL_CLIENT_ID: 'mausbot-desktop',
        LAB_OAUTH_EXTERNAL_CALLBACKS: String(callbackPort),
        LAB_DIRECTORY_PORT: String(dirSvc.port),
        LAB_TASKS_PORT: String(tasksSvc.port),
        LAB_LEAVE_PORT: String(leaveSvc.port),
        LAB_GAME_PORT: String(gameSvc.port),
      };

      const gateway = await startGateway({ port: 0, env: sharedPortsEnv });
      gateway.oauth.provider.proxy = true;
      closers.push(() => gateway.close());

      const consoleSvc = await startConsole({
        port: 0,
        env: { ...sharedPortsEnv, LAB_GATEWAY_PORT: String(gateway.port) },
      });
      closers.push(() => consoleSvc.close());

      const gate = await startConsoleGate({
        listenHost: '127.0.0.1',
        listenPort: 0,
        upstreamHost: '127.0.0.1',
        upstreamPort: consoleSvc.port,
        publicBaseUrl,
        consoleUser: 'mentor',
        consolePassword,
      });
      closers.push(() => gate.close());

      const cert = createDemoCertificate(new Date(), 30, {
        hostnames: ['localhost'],
        ipAddresses: ['127.0.0.1'],
      });

      const edgeHttps = createHttpsServer({ cert: cert.cert, key: cert.key }, (req, res) => {
        const parsed = new URL(req.url ?? '/', publicBaseUrl);
        let targetPort = null;
        if (isGatewayEdgePath(parsed.pathname)) targetPort = gateway.port;
        else if (isConsoleEdgePath(parsed.pathname)) targetPort = gate.port;

        if (targetPort === null) {
          res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }

        const forwardedHeaders = {
          ...req.headers,
          host: req.headers.host ?? `localhost:${httpsPort}`,
          'x-forwarded-proto': 'https',
          'x-forwarded-host': req.headers.host ?? `localhost:${httpsPort}`,
        };
        const upstreamReq = httpRequest(
          {
            hostname: '127.0.0.1',
            port: targetPort,
            method: req.method ?? 'GET',
            path: `${parsed.pathname}${parsed.search}`,
            headers: forwardedHeaders,
          },
          (upstreamRes) => {
            res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
            upstreamRes.pipe(res);
          },
        );
        upstreamReq.on('error', () => {
          if (!res.headersSent) res.writeHead(502).end('bad gateway');
          else res.destroy();
        });
        req.pipe(upstreamReq);
      });

      await new Promise((resolve, reject) => {
        edgeHttps.once('error', reject);
        edgeHttps.listen(httpsPort, '127.0.0.1', () => {
          edgeHttps.off('error', reject);
          resolve();
        });
      });
      closers.push(
        () =>
          new Promise((resolve) => {
            edgeHttps.closeIdleConnections();
            edgeHttps.close(() => resolve());
          }),
      );

      const pages = {};
      for (const identity of SEED_IDENTITIES) {
        gateway.pagePasswords.revokeActiveForEmployee(identity.employeeId);
        const issued = gateway.pagePasswords.issue({ employeeId: identity.employeeId });
        pages[identity.employeeId] = issued.rawPassword;
      }

      writeFileSync(join(verifyDir, 'ca.crt'), cert.ca, 'utf8');
      writeFileSync(
        join(verifyDir, 'fixture.json'),
        `${JSON.stringify(
          {
            issuer: gateway.oauth.issuer,
            issuerAlt,
            resource: gateway.oauth.resource,
            clientId: 'mausbot-desktop',
            callbackPort,
            pages,
            internalTargets: [`http://127.0.0.1:${closedPort}/health`],
          },
          null,
          2,
        )}\n`,
        'utf8',
      );

      const probeResult = await new Promise((resolveProbe) => {
        let stdout = '';
        let stderr = '';
        const child = spawn(process.execPath, [join(runtimeDir, 'verify-probe.mjs')], {
          cwd: labRoot,
          env: {
            ...process.env,
            LAB_ROOT: labRoot,
            DEPLOY_VERIFY_DIR: verifyDir,
            NODE_EXTRA_CA_CERTS: join(verifyDir, 'ca.crt'),
            CONSOLE_PASSWORD: consolePassword,
          },
          stdio: ['ignore', 'pipe', 'pipe'],
        });
        child.stdout.on('data', (chunk) => {
          stdout += String(chunk);
        });
        child.stderr.on('data', (chunk) => {
          stderr += String(chunk);
        });
        child.once('exit', (code) => resolveProbe({ code: code ?? 1, stdout, stderr }));
      });

      assert.equal(probeResult.code, 0, `${probeResult.stdout}\n${probeResult.stderr}`);
      assert.match(probeResult.stdout, /24\/24 checks passed/);
    } finally {
      for (const close of [...closers].reverse()) {
        await close().catch(() => undefined);
      }
      rmSync(temp, { recursive: true, force: true });
    }
  },
);
