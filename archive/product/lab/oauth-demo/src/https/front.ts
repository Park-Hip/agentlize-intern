import { request as httpRequest, type IncomingMessage, type ServerResponse } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import type { AddressInfo } from 'node:net';

export interface HttpsFront {
  readonly url: string;
  readonly port: number;
  close(): Promise<void>;
}

export interface HttpsFrontOptions {
  readonly cert: string;
  readonly key: string;
  readonly upstream: string;
  readonly publicHost: string;
  readonly port: number;
  readonly bindHost?: string | undefined;
}

function forward(req: IncomingMessage, res: ServerResponse, options: HttpsFrontOptions): void {
  const upstream = new URL(options.upstream);
  const headers: Record<string, string | string[]> = {};
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    headers[name] = value;
  }
  headers['host'] = options.publicHost;
  headers['x-forwarded-proto'] = 'https';
  headers['x-forwarded-host'] = options.publicHost;
  headers['x-forwarded-for'] = req.socket.remoteAddress ?? '127.0.0.1';

  const proxied = httpRequest(
    {
      protocol: upstream.protocol,
      hostname: upstream.hostname,
      port: upstream.port,
      method: req.method,
      path: req.url,
      headers,
    },
    (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    },
  );
  proxied.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(502, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: 'gateway_unavailable' }));
    } else {
      res.destroy();
    }
  });
  req.pipe(proxied);
}

export async function startHttpsFront(options: HttpsFrontOptions): Promise<HttpsFront> {
  const server = createHttpsServer({ cert: options.cert, key: options.key }, (req, res) => {
    forward(req, res, options);
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(options.port, options.bindHost ?? '127.0.0.1', () => resolve());
  });
  const address = server.address() as AddressInfo | null;
  const port = address?.port ?? options.port;
  const hostname = new URL(`https://${options.publicHost}`).hostname;
  return {
    url: `https://${hostname}:${port}`,
    port,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeIdleConnections();
        server.close((error) => (error === undefined ? resolve() : reject(error)));
      }),
  };
}
