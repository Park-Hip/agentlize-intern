import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { LOOPBACK_HOST, readServiceKey } from '@lab/shared';
import { startGateway, type RunningGateway } from '@lab/gateway';
import { DEMO_CLIENTS, demoEndpoints, type DemoClientKey, type DemoEndpoints } from './config.js';
import { createDemoCertificate, type DemoCertificate } from './https/cert.js';
import { startHttpsFront, type HttpsFront } from './https/front.js';
import { readClientSecrets, seedPagePasswords } from './provision.js';
import { startDemoApp, type RunningDemoApp } from './app.js';
import { startFakeSystems, type FakeSystems } from './fake-systems.js';

export interface DemoPorts {
  readonly gateway: number;
  readonly appA: number;
  readonly appB: number;
}

export const DEMO_PORTS: DemoPorts = { gateway: 8790, appA: 8795, appB: 8796 };

export interface RunningDemo {
  readonly endpoints: DemoEndpoints;
  readonly certificate: DemoCertificate;
  readonly front: HttpsFront;
  readonly app: RunningDemoApp;
  readonly gateway: RunningGateway;
  readonly gatewayUrl: string;
  readonly pagePasswords: Readonly<Record<string, string>>;
  readonly dataDir: string;
  stop(): Promise<void>;
}

export interface StartDemoOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly dataDir: string;
  readonly ports?: DemoPorts;
  readonly log?: (line: string) => void;
}

async function freePort(): Promise<number> {
  return new Promise((resolvePort, rejectPort) => {
    const server = createServer();
    server.once('error', rejectPort);
    server.listen(0, LOOPBACK_HOST, () => {
      const address = server.address();
      const port = typeof address === 'object' && address !== null ? address.port : 0;
      server.close((error) => (error === undefined ? resolvePort(port) : rejectPort(error)));
    });
  });
}

async function portIsFree(port: number): Promise<boolean> {
  return new Promise((resolveCheck) => {
    const server = createServer();
    server.once('error', () => resolveCheck(false));
    server.listen(port, LOOPBACK_HOST, () => server.close(() => resolveCheck(true)));
  });
}

function trustFrontProxy(gateway: RunningGateway): void {
  const provider = gateway.oauth.provider as unknown as { proxy?: boolean };
  provider.proxy = true;
}

function serviceKeyOf(env: NodeJS.ProcessEnv): string {
  try {
    return readServiceKey(env);
  } catch {
    return randomBytes(32).toString('base64url');
  }
}

export async function startDemo(options: StartDemoOptions): Promise<RunningDemo> {
  const env = options.env ?? process.env;
  const log = options.log ?? ((line: string) => console.log(line));
  const ports = options.ports ?? DEMO_PORTS;
  const { dataDir } = options;
  mkdirSync(dataDir, { recursive: true });

  const endpoints = demoEndpoints({
    gatewayPort: ports.gateway,
    appPortA: ports.appA,
    appPortB: ports.appB,
  });

  for (const [name, port] of [
    ['cổng Lab', endpoints.gatewayPort],
    ['ứng dụng A', endpoints.appPortA],
    ['ứng dụng B', endpoints.appPortB],
  ] as const) {
    if (!(await portIsFree(port))) {
      throw new Error(`${name} cần cổng ${port} nhưng cổng đang bận; hãy dừng dịch vụ đang giữ cổng đó`);
    }
  }

  const serviceKey = serviceKeyOf(env);
  const certificate = createDemoCertificate(new Date());
  const [directoryPort, tasksPort, leavePort] = await Promise.all([freePort(), freePort(), freePort()]);
  const baseEnv: NodeJS.ProcessEnv = {
    ...env,
    LAB_SERVICE_KEY: serviceKey,
    LAB_DATA_DIR: dataDir,
    LAB_PUBLIC_BASE_URL: endpoints.issuer,
    LAB_OAUTH_ISSUER: endpoints.issuer,
  };

  let systems: FakeSystems | undefined;
  let gateway: RunningGateway | undefined;
  let front: HttpsFront | undefined;
  let app: RunningDemoApp | undefined;
  try {
    systems = await startFakeSystems({
      env: baseEnv,
      dataDir,
      ports: { directory: directoryPort, tasks: tasksPort, leave: leavePort },
    });

    const gatewayInternal = await freePort();
    gateway = await startGateway({
      port: gatewayInternal,
      env: {
        ...baseEnv,
        LAB_DIRECTORY_PORT: String(directoryPort),
        LAB_TASKS_PORT: String(tasksPort),
        LAB_LEAVE_PORT: String(leavePort),
      },
    });
    trustFrontProxy(gateway);
    log(`[oauth-demo] gateway listening on ${gateway.url}`);

    front = await startHttpsFront({
      cert: certificate.cert,
      key: certificate.key,
      upstream: gateway.url,
      publicHost: new URL(endpoints.issuer).host,
      port: endpoints.gatewayPort,
    });

    const settled = seedPagePasswords(dataDir);
    const clientSecrets = readClientSecrets(join(dataDir, 'oauth-keys', 'keys.json'));

    app = await startDemoApp({
      endpoints,
      ca: certificate.ca,
      cert: certificate.cert,
      key: certificate.key,
      clientSecrets,
      grants: gateway.oauth.grants,
    });

    const runningGateway = gateway;
    const runningFront = front;
    const runningApp = app;
    const runningSystems = systems;
    return {
      endpoints,
      certificate,
      front: runningFront,
      app: runningApp,
      gateway: runningGateway,
      gatewayUrl: runningGateway.url,
      pagePasswords: settled.byEmployee,
      dataDir,
      async stop() {
        await runningApp.close();
        await runningFront.close();
        await runningGateway.close();
        await runningSystems.stop();
      },
    };
  } catch (error) {
    await app?.close().catch(() => undefined);
    await front?.close().catch(() => undefined);
    await gateway?.close().catch(() => undefined);
    await systems?.stop().catch(() => undefined);
    throw error;
  }
}

export type { DemoClientKey };
export { DEMO_CLIENTS };
