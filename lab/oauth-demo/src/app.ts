import { createServer as createHttpsServer } from 'node:https';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { DEMO_CLIENTS, DEMO_SCOPE, type DemoClientKey, type DemoEndpoints, redirectUriOf } from './config.js';
import { scopedCaFetch } from './ca-fetch.js';
import { verifyIdToken } from './id-token.js';
import { callToolWithToken, type McpReply } from './mcp-client.js';
import { authorizeUrl, discover, exchangeCode, newState, type AuthServerMetadata } from './oauth-client.js';
import { PAGE_SECURITY_HEADERS, personaOf, personText } from './pages.js';
import { appErrorPage, homePage, scriptPage, SCRIPT_JOBS, type ScriptJobId } from './render.js';
import { DemoStore, pkcePair, type BrowserSession } from './store.js';

const SESSION_COOKIE = 'lab_demo_session';

const PROPOSAL_LINK = /https?:\/\/[^\s]+\/xac-nhan\/dx-[0-9a-f]{16}/;

export interface GatewayGrantSource {
  listByEmployeeAndClient(
    employeeId: string,
    clientId: string,
  ): readonly {
    readonly grantId: string;
    readonly scope: string;
    readonly expiresAt: string;
    readonly createdAt: string;
    readonly revokedAt: string | null;
  }[];
}

export interface DemoAppOptions {
  readonly endpoints: DemoEndpoints;
  readonly ca: string;
  readonly cert: string;
  readonly key: string;
  readonly clientSecrets: Readonly<Record<string, string>>;
  readonly grants?: GatewayGrantSource;
  readonly store?: DemoStore;
  readonly now?: () => Date;
  readonly onCall?: (event: ScriptEvent) => void;
}

export type ScriptEvent = {
  readonly employeeId: string;
  readonly clientId: string;
  readonly job: ScriptJobId;
  readonly tool: string;
  readonly reply: McpReply;
};

export interface RunningDemoApp {
  readonly endpoints: DemoEndpoints;
  readonly store: DemoStore;
  readonly handle: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
  readonly urls: Readonly<Record<DemoClientKey, string>>;
  close(): Promise<void>;
}

export function clientOfHost(hostHeader: string | undefined, endpoints: DemoEndpoints): DemoClientKey | undefined {
  if (hostHeader === undefined) return undefined;
  const host = hostHeader.split(':')[0] ?? '';
  if (host === new URL(endpoints.appAOrigin).hostname) return 'a';
  if (host === new URL(endpoints.appBOrigin).hostname) return 'b';
  return undefined;
}

function readCookie(req: IncomingMessage, name: string): string | undefined {
  const header = req.headers.cookie;
  if (header === undefined) return undefined;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return undefined;
}

function sendHtml(res: ServerResponse, status: number, html: string, headers: Readonly<Record<string, string>> = {}): void {
  res.writeHead(status, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    ...PAGE_SECURITY_HEADERS,
    ...headers,
  });
  res.end(html);
}

function redirect(res: ServerResponse, location: string, headers: Readonly<Record<string, string>> = {}): void {
  res.writeHead(303, { location, 'cache-control': 'no-store', ...headers });
  res.end();
}

function cookieHeader(value: string): string {
  return `${SESSION_COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/; Secure`;
}

async function readForm(req: IncomingMessage): Promise<URLSearchParams | undefined> {
  const type = req.headers['content-type'] ?? '';
  if (!type.toLowerCase().startsWith('application/x-www-form-urlencoded')) return undefined;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer);
    size += buffer.length;
    if (size > 16 * 1024) return undefined;
    chunks.push(buffer);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

function sessionFor(store: DemoStore, req: IncomingMessage): { session: BrowserSession; rawToken: string | undefined } {
  const raw = readCookie(req, SESSION_COOKIE);
  const existing = raw === undefined ? undefined : store.findSession(raw);
  if (existing !== undefined) return { session: existing, rawToken: undefined };
  const created = store.createSession();
  return { session: created.session, rawToken: created.rawToken };
}

export async function startDemoApp(options: DemoAppOptions): Promise<RunningDemoApp> {
  const { endpoints, ca, clientSecrets, cert, key } = options;
  const now = options.now ?? (() => new Date());
  const store = options.store ?? new DemoStore(now);
  const gatewayGrants = options.grants;

  const probe = scopedCaFetch(ca);
  let metadata: AuthServerMetadata;
  try {
    const discovered = await discover(endpoints.issuer, probe.fetch);
    if (!discovered.ok) throw new Error(`demo app could not read discovery: ${discovered.error}`);
    if (!discovered.documentsAgree) throw new Error('the two discovery documents do not agree');
    metadata = discovered.metadata;
  } finally {
    await probe.close();
  }

  const home = (
    res: ServerResponse,
    client: DemoClientKey,
    rawToken: string | undefined,
    text?: string,
    tone?: 'info' | 'ok' | 'bad',
  ): void => {
    sendHtml(
      res,
      200,
      homePage({
        client,
        endpoints,
        connections: store.connectionsOf(DEMO_CLIENTS[client].clientId),
        notice: text === undefined ? null : { text, tone: tone ?? 'info' },
      }),
      rawToken === undefined ? {} : { 'set-cookie': cookieHeader(rawToken) },
    );
  };

  const handle = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const url = new URL(req.url ?? '/', 'https://app.invalid');
    const client = clientOfHost(req.headers.host, endpoints);
    if (client === undefined) {
      sendHtml(res, 421, appErrorPage('a', 'Sai tên máy', 'Địa chỉ này không phải một ứng dụng thử của Lab.'));
      return;
    }
    const clientId = DEMO_CLIENTS[client].clientId;
    const redirectUri = redirectUriOf(endpoints, client);

    if (url.pathname === '/health') {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify({ status: 'ok', service: 'oauth-demo', client: clientId }));
      return;
    }

    if (url.pathname === '/') {
      const { rawToken } = sessionFor(store, req);
      home(res, client, rawToken);
      return;
    }

    if (url.pathname === '/connect' && req.method === 'GET') {
      const as = url.searchParams.get('as') ?? '';
      const persona = personaOf(as);
      if (persona === undefined) {
        const { rawToken } = sessionFor(store, req);
        home(res, client, rawToken, 'Chọn một nhân vật để kết nối.', 'bad');
        return;
      }
      const { session, rawToken } = sessionFor(store, req);
      const pkce = pkcePair();
      const state = newState();
      store.startLink({
        state,
        codeVerifier: pkce.verifier,
        expectedIssuer: metadata.issuer,
        clientId,
        redirectUri,
        sessionToken: session.token,
        employeeId: persona.employeeId,
        createdAt: now().getTime(),
        used: false,
      });
      const target = authorizeUrl({
        metadata,
        clientId,
        redirectUri,
        scope: DEMO_SCOPE,
        resource: endpoints.resource,
        state,
        codeChallenge: pkce.challenge,
      });
      redirect(res, target, rawToken === undefined ? {} : { 'set-cookie': cookieHeader(rawToken) });
      return;
    }

    if (url.pathname === '/callback' && (req.method === 'GET' || req.method === 'POST')) {
      const params = req.method === 'POST' ? ((await readForm(req)) ?? new URLSearchParams()) : url.searchParams;
      const state = params.get('state') ?? '';
      const link = store.consumeLink(state);
      if (link === undefined) {
        const { rawToken } = sessionFor(store, req);
        home(
          res,
          client,
          rawToken,
          'Callback không khớp một lượt kết nối đang chờ: state sai, đã dùng, hoặc đã hết hạn.',
          'bad',
        );
        return;
      }
      if (store.findSessionByKey(link.sessionToken) === undefined) {
        const fresh = store.createSession();
        home(res, client, fresh.rawToken, 'Phiên trình duyệt đã hết hạn nên không nhận callback này. Hãy bấm Kết nối lại.', 'bad');
        return;
      }
      const iss = params.get('iss');
      if (iss !== metadata.issuer) {
        home(res, client, undefined, 'Phản hồi callback thiếu hoặc sai iss nên ứng dụng không tin.', 'bad');
        return;
      }
      const error = params.get('error');
      if (error !== null) {
        home(res, client, undefined, `Cổng trả lỗi "${error}". Không có thẻ truy cập nào được cấp.`, 'bad');
        return;
      }
      const code = params.get('code') ?? '';
      const secret = clientSecrets[clientId];
      if (secret === undefined || secret === '') {
        home(res, client, undefined, 'Ứng dụng thiếu bí mật của client nên không đổi mã được.', 'bad');
        return;
      }
      const exchangeFetch = scopedCaFetch(ca);
      let exchanged;
      try {
        exchanged = await exchangeCode({
          metadata,
          expectedIssuer: link.expectedIssuer,
          resource: endpoints.resource,
          clientId,
          clientSecret: secret,
          code,
          redirectUri: link.redirectUri,
          codeVerifier: link.codeVerifier,
          fetchImpl: exchangeFetch.fetch,
        });
      } finally {
        await exchangeFetch.close();
      }
      if (!exchanged.ok) {
        home(res, client, undefined, `Đổi mã thất bại: ${exchanged.error}`, 'bad');
        return;
      }
      const idToken = exchanged.token.id_token;
      if (idToken === undefined || metadata.jwks_uri === undefined) {
        home(res, client, undefined, 'Cổng không trả id_token hoặc thiếu jwks_uri nên ứng dụng không biết là ai.', 'bad');
        return;
      }
      const verifyFetch = scopedCaFetch(ca);
      let verified;
      try {
        verified = await verifyIdToken({
          idToken,
          expectedIssuer: metadata.issuer,
          clientId,
          jwksUri: metadata.jwks_uri,
          now: now(),
          fetchImpl: verifyFetch.fetch,
        });
      } finally {
        await verifyFetch.close();
      }
      if (!verified.ok) {
        home(res, client, undefined, `id_token không hợp lệ: ${verified.error}`, 'bad');
        return;
      }
      const employeeId = verified.claims.sub;
      if (personaOf(employeeId) === undefined) {
        home(res, client, undefined, `id_token khai "${employeeId}", không phải một nhân vật của Lab.`, 'bad');
        return;
      }
      if (employeeId !== link.employeeId) {
        home(
          res,
          client,
          undefined,
          `Cổng đăng nhập nhân vật ${personText(employeeId)}, không phải ${personText(link.employeeId)} mà bạn chọn. Hãy ngắt phiên cổng trong trình duyệt rồi kết nối lại đúng nhân vật.`,
          'bad',
        );
        return;
      }
      const grant = gatewayGrants
        ?.listByEmployeeAndClient(employeeId, clientId)
        .find((candidate) => candidate.revokedAt === null);
      store.connect({
        employeeId,
        clientId,
        scopes: (grant?.scope ?? exchanged.token.scope ?? DEMO_SCOPE)
          .split(/\s+/)
          .filter((scope) => scope !== '' && scope !== 'openid'),
        grantId: grant?.grantId ?? '',
        token: {
          accessToken: exchanged.token.access_token,
          tokenType: exchanged.token.token_type,
          scope: exchanged.token.scope ?? DEMO_SCOPE,
          grantExpiresAt: grant?.expiresAt ?? new Date(now().getTime() + 4 * 60 * 60 * 1000).toISOString(),
        },
        connectedAt: grant?.createdAt ?? now().toISOString(),
      });
      home(res, client, undefined, `${personText(link.employeeId)} đã kết nối. Thẻ của người này nằm ở máy chủ ứng dụng.`, 'ok');
      return;
    }

    if (url.pathname === '/ask' && req.method === 'POST') {
      const form = await readForm(req);
      if (form === undefined) {
        sendHtml(res, 400, appErrorPage(client, 'Yêu cầu sai', 'Nội dung gửi lên không đọc được.'));
        return;
      }
      const { rawToken } = sessionFor(store, req);
      const employeeId = form.get('employee') ?? '';
      const jobId = form.get('job') ?? '';
      const job = SCRIPT_JOBS.find((candidate) => candidate.id === jobId);
      const connection = store.connectionFor(clientId, employeeId);
      if (job === undefined || connection === undefined) {
        home(res, client, rawToken, 'Người này chưa kết nối trên ứng dụng, hoặc kịch bản không hợp lệ.', 'bad');
        return;
      }
      const reply = await callToolWithToken({
        resource: endpoints.resource,
        accessToken: connection.token.accessToken,
        tool: job.tool,
        args: job.args,
        ca,
      });
      options.onCall?.({ employeeId, clientId, job: job.id, tool: job.tool, reply });
      sendHtml(
        res,
        200,
        scriptPage({
          client,
          employeeId,
          jobLabel: job.label,
          tool: job.tool,
          replyText: reply.text,
          reasonCode: reply.reasonCode,
          traceId: reply.traceId,
          isError: reply.isError || reply.refused,
          proposalLink: PROPOSAL_LINK.exec(reply.text)?.[0] ?? null,
        }),
        rawToken === undefined ? {} : { 'set-cookie': cookieHeader(rawToken) },
      );
      return;
    }

    if (url.pathname === '/disconnect' && req.method === 'POST') {
      const form = await readForm(req);
      const employeeId = form?.get('employee') ?? '';
      const { rawToken } = sessionFor(store, req);
      const removed = store.disconnect(clientId, employeeId);
      home(
        res,
        client,
        rawToken,
        removed
          ? `${personText(employeeId)} đã ngắt trên ứng dụng này. Thẻ của người đó đã bị xoá khỏi bộ nhớ ứng dụng.`
          : 'Không tìm thấy kết nối của người này trên ứng dụng.',
        removed ? 'ok' : 'bad',
      );
      return;
    }

    sendHtml(res, 404, appErrorPage(client, 'Không tìm thấy', 'Trang không tồn tại.'));
  };

  const servers: { client: DemoClientKey; url: string; close(): Promise<void> }[] = [];
  for (const client of ['a', 'b'] as const) {
    const port = client === 'a' ? endpoints.appPortA : endpoints.appPortB;
    const server = createHttpsServer({ key, cert }, (req, res) => {
      void handle(req, res).catch((error: unknown) => {
        if (!res.headersSent) {
          sendHtml(res, 500, appErrorPage(client, 'Lỗi ứng dụng', error instanceof Error ? error.message : String(error)));
        } else {
          res.destroy();
        }
      });
    });
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, '127.0.0.1', () => resolve());
    });
    const address = server.address() as AddressInfo | null;
    servers.push({
      client,
      url: `https://127.0.0.1:${address?.port ?? port}`,
      close: () =>
        new Promise<void>((resolve, reject) => {
          server.closeIdleConnections();
          server.close((error) => (error === undefined ? resolve() : reject(error)));
        }),
    });
  }

  return {
    endpoints,
    store,
    handle,
    urls: {
      a: servers[0]?.url ?? '',
      b: servers[1]?.url ?? '',
    },
    async close() {
      for (const server of servers) await server.close();
    },
  };
}
