import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer, request as httpRequest } from 'node:http';

const SESSION_COOKIE = 'lab_console_session';
const GATEWAY_SESSION_COOKIE = 'lab_session';
const GATEWAY_LOGIN_PATH = '/dang-nhap';
const GATEWAY_SESSION_CHECK_PATH = '/noi-bo/phien';
const SESSION_CHECK_TIMEOUT_MS = 3000;
const HISTORY_PATHS = new Set(['/trace', '/trace/', '/trace/rows', '/assets/console.js']);
const HISTORY_PAGE_PATH = '/trace';
const GATEWAY_LOOPBACK = { host: '127.0.0.1', port: 8790 };

export function quickLoginFromEnv(env) {
  return env['LAB_DEMO_QUICK_LOGIN'] === '1' ? { ...GATEWAY_LOOPBACK } : undefined;
}
const LOGIN_PATH = '/console/dang-nhap';
const LOGOUT_PATH = '/console/dang-xuat';
const MAX_FORM_BYTES = 16 * 1024;
const DEFAULT_SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const CSRF_TTL_MS = 30 * 60 * 1000;
const MAX_SESSIONS = 200;
const MAX_CSRF = 200;
const MIN_PASSWORD_LENGTH = 16;

const ALLOWED_EXACT_PATHS = new Set([
  '/',
  '/console',
  '/console/',
  '/assets/console.js',
  '/tiers',
  '/tiers/',
  '/tiers/rows',
  '/bang-bac',
  '/bang-bac/',
  '/bang-bac/rows',
  '/bac',
  '/bac/',
  '/bac/rows',
  '/tools',
  '/permissions',
  '/playground',
  '/data',
  '/data/game/release-grading',
  '/trace',
  '/trace/',
  '/trace/rows',
]);

const SECURITY_HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'same-origin',
  'cache-control': 'no-store',
};

const LOGIN_STYLE = `
:root{color-scheme:light dark;--bg:#f7f7f8;--panel:#fff;--text:#111315;--muted:#525866;--line:#e4e6ea;--line-strong:#8b92a1;--accent:#111827;--accent-text:#fff;--bad-bg:#fef2f2;--bad-line:#c82828}
@media (prefers-color-scheme:dark){:root{--bg:#0b0d0f;--panel:#141619;--text:#f3f4f6;--muted:#a3aab8;--line:#262a30;--line-strong:#7e8694;--accent:#f3f4f6;--accent-text:#0b0d0f;--bad-bg:#2c1215;--bad-line:#f87171}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:30rem;margin:0 auto;padding:2.5rem 1rem 3rem}
h1{font-size:1.5rem;line-height:1.25;letter-spacing:-.02em;margin:0 0 .35rem}
.sub{color:var(--muted);margin:0 0 1.25rem}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:.75rem;padding:1.25rem;margin:0 0 1rem}
.banner{border:1px solid var(--bad-line);background:var(--bad-bg);border-radius:.625rem;padding:.7rem .95rem;margin:0 0 1rem;font-size:.95rem}
label{display:block;font-weight:600;margin:0 0 .35rem}
input[type=password]{width:100%;min-height:2.75rem;font:inherit;padding:.55rem .75rem;border:1px solid var(--line-strong);border-radius:.5rem;background:var(--panel);color:var(--text);margin:0 0 1rem}
button{font:inherit;font-weight:600;min-height:2.75rem;padding:.6rem 1.2rem;border-radius:.5rem;border:1px solid var(--accent);background:var(--accent);color:var(--accent-text);cursor:pointer}
.meta{color:var(--muted);font-size:.875rem;margin:.75rem 0 0}
`;

function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sha256Equal(left, right) {
  const leftDigest = createHash('sha256').update(String(left), 'utf8').digest();
  const rightDigest = createHash('sha256').update(String(right), 'utf8').digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

function safeNextPath(raw) {
  if (typeof raw !== 'string' || raw === '' || !raw.startsWith('/') || raw.startsWith('//')) return '/';
  try {
    const parsed = new URL(raw, 'http://console.local');
    if (parsed.origin !== 'http://console.local') return '/';
    if (!ALLOWED_EXACT_PATHS.has(parsed.pathname)) return '/';
    if (parsed.pathname === '/console' || parsed.pathname === '/console/') return '/';
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return '/';
  }
}

function readCookies(header) {
  const out = new Map();
  if (typeof header !== 'string' || header === '') return out;
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    const index = trimmed.indexOf('=');
    if (index > 0) out.set(trimmed.slice(0, index), trimmed.slice(index + 1));
  }
  return out;
}

function stripSessionCookie(header) {
  if (typeof header !== 'string' || header === '') return undefined;
  const kept = [];
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    const index = trimmed.indexOf('=');
    const name = index > 0 ? trimmed.slice(0, index) : trimmed;
    if (name !== SESSION_COOKIE && name !== GATEWAY_SESSION_COOKIE && trimmed !== '') kept.push(trimmed);
  }
  return kept.length === 0 ? undefined : kept.join('; ');
}

async function readFormBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
    total += buf.length;
    if (total > MAX_FORM_BYTES) return null;
    chunks.push(buf);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

function renderLoginPage(csrfToken, nextPath, errorText) {
  const alert = errorText === undefined ? '' : `<div class="banner" role="alert">${esc(errorText)}</div>\n`;
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Đăng nhập trang điều khiển - Lab kết nối</title>
<style>${LOGIN_STYLE}</style>
</head>
<body>
<main>
<h1>Đăng nhập trang điều khiển</h1>
<p class="sub">Nhập mật khẩu trang điều khiển để xem trang bảng bậc, bảng vết và cấu hình quyền của bản mẫu.</p>
${alert}<form class="panel" method="post" action="${LOGIN_PATH}">
<input type="hidden" name="csrf" value="${esc(csrfToken)}">
<input type="hidden" name="next" value="${esc(nextPath)}">
<label for="password">Mật khẩu trang điều khiển</label>
<input id="password" name="password" type="password" autocomplete="off" required>
<button type="submit">Mở trang điều khiển</button>
</form>
<p class="meta">Mật khẩu này sinh lúc cài đặt trong tệp .env trên máy chủ và không gửi cho AI.</p>
</main>
</body>
</html>
`;
}

function sendHtml(res, status, html, extraHeaders = {}) {
  res.writeHead(status, {
    'content-type': 'text/html; charset=utf-8',
    ...SECURITY_HEADERS,
    ...extraHeaders,
  });
  res.end(html);
}

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extraHeaders,
  });
  res.end(`${JSON.stringify(payload)}\n`);
}

function checkBasicAuth(header, expectedUser, expectedPassword) {
  if (typeof header !== 'string' || !header.startsWith('Basic ')) return false;
  let decoded = '';
  try {
    decoded = Buffer.from(header.slice(6).trim(), 'base64').toString('utf8');
  } catch {
    return false;
  }
  const sep = decoded.indexOf(':');
  if (sep < 0) return false;
  const givenUser = decoded.slice(0, sep);
  const givenPass = decoded.slice(sep + 1);
  const userOk = sha256Equal(givenUser, expectedUser);
  const passOk = sha256Equal(givenPass, expectedPassword);
  return userOk && passOk;
}

export async function startConsoleGate(options) {
  const {
    listenHost = '127.0.0.1',
    listenPort = 18793,
    upstreamHost = '127.0.0.1',
    upstreamPort = 8793,
    publicBaseUrl,
    consoleUser = 'mentor',
    consolePassword,
    sessionTtlMs = DEFAULT_SESSION_TTL_MS,
    quickLogin: quickLoginOption = quickLoginFromEnv(process.env),
  } = options;
  const quickLogin = quickLoginOption || undefined;

  if (typeof consolePassword !== 'string' || consolePassword.trim().length < MIN_PASSWORD_LENGTH) {
    throw new Error(`CONSOLE_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters long`);
  }
  if (typeof publicBaseUrl !== 'string' || publicBaseUrl.trim() === '') {
    throw new Error('PUBLIC_BASE_URL is required for console gate');
  }

  if (
    quickLogin !== undefined &&
    (typeof quickLogin.host !== 'string' || quickLogin.host === '' || !Number.isInteger(quickLogin.port))
  ) {
    throw new Error('quickLogin needs the gateway host and port');
  }

  const publicUrl = new URL(publicBaseUrl);
  const publicOrigin = publicUrl.origin.toLowerCase();
  const secureCookie = publicUrl.protocol === 'https:';

  const sessions = new Map();
  const csrfTokens = new Map();

  const prune = () => {
    const now = Date.now();
    for (const [token, expiresAt] of sessions) {
      if (expiresAt <= now) sessions.delete(token);
    }
    for (const [token, expiresAt] of csrfTokens) {
      if (expiresAt <= now) csrfTokens.delete(token);
    }
  };

  const issueCsrf = () => {
    prune();
    const token = randomBytes(32).toString('base64url');
    csrfTokens.set(token, Date.now() + CSRF_TTL_MS);
    while (csrfTokens.size > MAX_CSRF) {
      const oldest = csrfTokens.keys().next();
      if (oldest.done) break;
      csrfTokens.delete(oldest.value);
    }
    return token;
  };

  const consumeCsrf = (given) => {
    prune();
    if (typeof given !== 'string' || given === '') return false;
    let matchedKey = null;
    for (const candidate of csrfTokens.keys()) {
      if (sha256Equal(given, candidate)) matchedKey = candidate;
    }
    if (matchedKey !== null) {
      csrfTokens.delete(matchedKey);
      return true;
    }
    return false;
  };

  const issueSession = () => {
    prune();
    const token = randomBytes(32).toString('base64url');
    sessions.set(token, Date.now() + sessionTtlMs);
    while (sessions.size > MAX_SESSIONS) {
      const oldest = sessions.keys().next();
      if (oldest.done) break;
      sessions.delete(oldest.value);
    }
    return token;
  };

  const hasValidSession = (cookieToken) => {
    prune();
    if (typeof cookieToken !== 'string' || cookieToken === '') return false;
    let valid = false;
    for (const candidate of sessions.keys()) {
      if (sha256Equal(cookieToken, candidate)) valid = true;
    }
    return valid;
  };

  const cookieHeader = (token, maxAgeSeconds) => {
    const secure = secureCookie ? '; Secure' : '';
    return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSeconds}${secure}`;
  };

  const originAllowed = (req) => {
    const origin = req.headers.origin;
    if (origin === undefined) return true;
    return origin.toLowerCase() === publicOrigin;
  };

  const checkGatewaySession = (cookieHeader) =>
    new Promise((resolve) => {
      const sessionCookie = readCookies(cookieHeader).get(GATEWAY_SESSION_COOKIE);
      if (sessionCookie === undefined || sessionCookie === '') {
        resolve('invalid');
        return;
      }
      const probe = httpRequest(
        {
          hostname: quickLogin.host,
          port: quickLogin.port,
          method: 'GET',
          path: GATEWAY_SESSION_CHECK_PATH,
          headers: { cookie: `${GATEWAY_SESSION_COOKIE}=${sessionCookie}`, host: `${quickLogin.host}:${quickLogin.port}` },
          timeout: SESSION_CHECK_TIMEOUT_MS,
        },
        (probeRes) => {
          probeRes.resume();
          probeRes.once('end', () => {
            if (probeRes.statusCode === 200) resolve('valid');
            else if (probeRes.statusCode === 401) resolve('invalid');
            else resolve('unavailable');
          });
        },
      );
      probe.once('timeout', () => probe.destroy());
      probe.once('error', () => resolve('unavailable'));
      probe.end();
    });

  const forwardToConsole = (req, res, targetPathAndSearch) => {
    const headers = {};
    for (const [name, value] of Object.entries(req.headers)) {
      if (value === undefined) continue;
      const lower = name.toLowerCase();
      if (lower === 'host' || lower === 'origin' || lower === 'cookie' || lower === 'authorization') continue;
      headers[name] = value;
    }
    headers['host'] = `${upstreamHost}:${upstreamPort}`;
    if (req.headers.origin !== undefined) {
      headers['origin'] = `http://${upstreamHost}:${upstreamPort}`;
    }
    const strippedCookie = stripSessionCookie(req.headers.cookie);
    if (strippedCookie !== undefined) {
      headers['cookie'] = strippedCookie;
    }

    const upstreamReq = httpRequest(
      {
        hostname: upstreamHost,
        port: upstreamPort,
        method: req.method ?? 'GET',
        path: targetPathAndSearch,
        headers,
      },
      (upstreamRes) => {
        res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
        upstreamRes.pipe(res);
      },
    );
    upstreamReq.on('error', () => {
      if (!res.headersSent) {
        sendJson(res, 502, { error: 'console_unavailable' });
      } else {
        res.destroy();
      }
    });
    req.pipe(upstreamReq);
  };

  const server = createServer(async (req, res) => {
    try {
      const parsedUrl = new URL(req.url ?? '/', 'http://console.local');
      const pathname = parsedUrl.pathname;
      const method = req.method ?? 'GET';

      if (pathname === LOGIN_PATH) {
        if (method === 'GET') {
          const nextPath = safeNextPath(parsedUrl.searchParams.get('next') ?? '/');
          sendHtml(res, 200, renderLoginPage(issueCsrf(), nextPath));
          return;
        }
        if (method !== 'POST') {
          sendJson(res, 405, { error: 'method_not_allowed' }, { allow: 'GET, POST' });
          return;
        }
        if (!originAllowed(req)) {
          sendJson(res, 403, { error: 'forbidden_origin' });
          return;
        }
        const form = await readFormBody(req);
        if (form === null) {
          sendJson(res, 413, { error: 'body_too_large' });
          return;
        }
        const nextPath = safeNextPath(form.get('next') ?? '/');
        if (!consumeCsrf(form.get('csrf') ?? '')) {
          sendHtml(res, 403, renderLoginPage(issueCsrf(), nextPath, 'Thiếu hoặc sai mã chống giả mạo. Hãy nhập lại mật khẩu.'));
          return;
        }
        const givenPassword = form.get('password') ?? '';
        if (!sha256Equal(givenPassword, consolePassword)) {
          sendHtml(res, 401, renderLoginPage(issueCsrf(), nextPath, 'Mật khẩu trang điều khiển không đúng.'));
          return;
        }
        const sessionToken = issueSession();
        res.writeHead(303, {
          location: nextPath,
          'set-cookie': cookieHeader(sessionToken, Math.floor(sessionTtlMs / 1000)),
          'cache-control': 'no-store',
        });
        res.end();
        return;
      }

      if (pathname === LOGOUT_PATH) {
        if (method !== 'POST') {
          sendJson(res, 405, { error: 'method_not_allowed' }, { allow: 'POST' });
          return;
        }
        if (!originAllowed(req)) {
          sendJson(res, 403, { error: 'forbidden_origin' });
          return;
        }
        const cookies = readCookies(req.headers.cookie);
        const existing = cookies.get(SESSION_COOKIE);
        if (existing !== undefined) {
          for (const candidate of [...sessions.keys()]) {
            if (sha256Equal(existing, candidate)) sessions.delete(candidate);
          }
        }
        res.writeHead(303, {
          location: LOGIN_PATH,
          'set-cookie': cookieHeader('', 0),
          'cache-control': 'no-store',
        });
        res.end();
        return;
      }

      if (!ALLOWED_EXACT_PATHS.has(pathname)) {
        sendJson(res, 404, { error: 'not_found' });
        return;
      }
      if (pathname === '/data' && method !== 'GET') {
        sendJson(res, 405, { error: 'method_not_allowed' }, { allow: 'GET' });
        return;
      }

      const cookies = readCookies(req.headers.cookie);
      const authenticated =
        hasValidSession(cookies.get(SESSION_COOKIE)) ||
        checkBasicAuth(req.headers.authorization, consoleUser, consolePassword);

      if (
        !authenticated &&
        quickLogin !== undefined &&
        HISTORY_PATHS.has(pathname) &&
        (method === 'GET' || method === 'HEAD')
      ) {
        const verdict = await checkGatewaySession(req.headers.cookie);
        if (verdict === 'valid') {
          if (!originAllowed(req)) {
            sendJson(res, 403, { error: 'forbidden_origin' });
            return;
          }
          forwardToConsole(req, res, `${pathname}${parsedUrl.search}`);
          return;
        }
        if (verdict === 'unavailable') {
          sendJson(res, 503, { error: 'session_check_unavailable' });
          return;
        }
        if (String(req.headers.accept ?? '').includes('text/html')) {
          res.writeHead(303, {
            location: `${GATEWAY_LOGIN_PATH}?next=${encodeURIComponent(HISTORY_PAGE_PATH)}`,
            'cache-control': 'no-store',
          });
          res.end();
          return;
        }
        sendJson(res, 401, { error: 'login_required' });
        return;
      }

      if (!authenticated) {
        const acceptsHtml = method === 'GET' && String(req.headers.accept ?? '').includes('text/html');
        if (acceptsHtml) {
          const nextPath = safeNextPath(`${pathname}${parsedUrl.search}`);
          sendHtml(res, 401, renderLoginPage(issueCsrf(), nextPath));
          return;
        }
        sendJson(res, 401, { error: 'console_login_required' });
        return;
      }

      if (!originAllowed(req)) {
        sendJson(res, 403, { error: 'forbidden_origin' });
        return;
      }

      if (pathname === '/console' || pathname === '/console/') {
        res.writeHead(303, { location: '/', 'cache-control': 'no-store' });
        res.end();
        return;
      }

      forwardToConsole(req, res, `${pathname}${parsedUrl.search}`);
    } catch {
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'internal_error' });
      } else {
        res.destroy();
      }
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(listenPort, listenHost, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const address = server.address();
  const actualPort = address !== null && typeof address === 'object' ? address.port : listenPort;
  let closed = false;

  return {
    port: actualPort,
    url: `http://${listenHost}:${actualPort}`,
    async close() {
      if (closed) return;
      closed = true;
      server.closeIdleConnections();
      await new Promise((resolve, reject) => {
        server.close((err) => (err === undefined ? resolve() : reject(err)));
      });
    },
  };
}
