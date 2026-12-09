import { randomBytes } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startGateway, type RunningGateway } from '@lab/gateway';
import { createDemoCertificate } from '../https/cert.js';
import { startHttpsFront, type HttpsFront } from '../https/front.js';
import { seedPagePasswords } from '../provision.js';
import { startFakeSystems, type FakeSystems } from '../fake-systems.js';

function env(name: string, fallback: string): string {
  const value = process.env[name];
  return value === undefined || value.trim() === '' ? fallback : value.trim();
}

const RUN_DIR = env('LAB_DOCKER_RUN_DIR', '/run/lab');
const DATA_DIR = join(RUN_DIR, 'data');
const PUBLIC_HOST = env('LAB_DOCKER_PUBLIC_HOST', 'lab-gateway');
const PUBLIC_HOST_ALT = env('LAB_DOCKER_PUBLIC_HOST_ALT', 'lab-gateway-alt');
const HTTPS_PORT = Number(env('LAB_DOCKER_HTTPS_PORT', '8443'));
const GATEWAY_PORT = Number(env('LAB_DOCKER_GATEWAY_PORT', '8790'));
const CALLBACK_PORT = env('LAB_OAUTH_EXTERNAL_CALLBACKS', '35582');
const MAX_MINUTES = Number(env('LAB_DOCKER_MAX_MINUTES', '15'));

const ISSUER = `https://${PUBLIC_HOST}:${HTTPS_PORT}`;
const ISSUER_ALT = `https://${PUBLIC_HOST_ALT}:${HTTPS_PORT}`;
const RESOURCE = `${ISSUER}/mcp`;

function clearRunDir(): void {
  rmSync(join(RUN_DIR, 'ready'), { force: true });
  rmSync(join(RUN_DIR, 'ca.crt'), { force: true });
  rmSync(join(RUN_DIR, 'pages.json'), { force: true });
  rmSync(join(RUN_DIR, 'fixture.json'), { force: true });
  rmSync(DATA_DIR, { recursive: true, force: true });
}

function log(line: string): void {
  process.stdout.write(`[docker-gateway] ${line}\n`);
}

let systems: FakeSystems | undefined;
let gateway: RunningGateway | undefined;
let front: HttpsFront | undefined;
let timer: NodeJS.Timeout | undefined;
let stopping = false;

async function stop(exitCode: number): Promise<void> {
  if (stopping) return;
  stopping = true;
  if (timer !== undefined) clearTimeout(timer);
  log('stopping');
  await front?.close().catch(() => undefined);
  await gateway?.close().catch(() => undefined);
  await systems?.stop().catch(() => undefined);
  process.exit(exitCode);
}

process.once('SIGTERM', () => void stop(0));
process.once('SIGINT', () => void stop(0));

try {
  mkdirSync(RUN_DIR, { recursive: true });
  clearRunDir();
  mkdirSync(DATA_DIR, { recursive: true });
  const serviceKey = process.env['LAB_SERVICE_KEY'] ?? randomBytes(32).toString('base64url');
  const baseEnv: NodeJS.ProcessEnv = {
    ...process.env,
    LAB_SERVICE_KEY: serviceKey,
    LAB_DATA_DIR: DATA_DIR,
    LAB_PUBLIC_BASE_URL: ISSUER,
    LAB_OAUTH_ISSUER: ISSUER,
    LAB_OAUTH_EXTERNAL_CALLBACKS: CALLBACK_PORT,
    LAB_DIRECTORY_PORT: '8791',
    LAB_TASKS_PORT: '8792',
    LAB_LEAVE_PORT: '8794',
  };

  systems = await startFakeSystems({
    env: baseEnv,
    dataDir: DATA_DIR,
    ports: { directory: 8791, tasks: 8792, leave: 8794 },
  });
  gateway = await startGateway({ port: GATEWAY_PORT, env: baseEnv });
  (gateway.oauth.provider as unknown as { proxy?: boolean }).proxy = true;

  const certificate = createDemoCertificate(new Date(), 30, {
    hostnames: [PUBLIC_HOST, PUBLIC_HOST_ALT],
    ipAddresses: [],
  });
  front = await startHttpsFront({
    cert: certificate.cert,
    key: certificate.key,
    upstream: gateway.url,
    publicHost: `${PUBLIC_HOST}:${HTTPS_PORT}`,
    port: HTTPS_PORT,
    bindHost: '0.0.0.0',
  });

  const pages = seedPagePasswords(DATA_DIR);
  writeFileSync(join(RUN_DIR, 'ca.crt'), certificate.ca, { encoding: 'utf8' });
  writeFileSync(join(RUN_DIR, 'pages.json'), JSON.stringify(pages.byEmployee, null, 2), { encoding: 'utf8' });
  writeFileSync(
    join(RUN_DIR, 'fixture.json'),
    JSON.stringify({ issuer: ISSUER, issuerAlt: ISSUER_ALT, resource: RESOURCE, callbackPort: Number(CALLBACK_PORT) }, null, 2),
    { encoding: 'utf8' },
  );

  log(`issuer ${ISSUER}`);
  log(`resource ${RESOURCE}`);
  log(`https facade on 0.0.0.0:${HTTPS_PORT} -> ${gateway.url}`);
  log(`run artifacts in ${RUN_DIR}`);

  writeFileSync(join(RUN_DIR, 'ready'), `${Date.now()}\n`, { encoding: 'utf8' });
  timer = setTimeout(() => void stop(0), MAX_MINUTES * 60 * 1000);
} catch (error) {
  log(`failed: ${error instanceof Error ? error.message : String(error)}`);
  await stop(1);
}
