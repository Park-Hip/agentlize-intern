import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startConsoleGate } from './console-gate.mjs';
import { startBridges, startTcpBridge } from './net-bridge.mjs';

const serviceName = process.argv[2] ?? process.env['DEPLOY_SERVICE'] ?? '';
const labRoot = resolve(process.env['LAB_ROOT'] ?? process.cwd());

function labModuleUrl(...segments) {
  return pathToFileURL(join(labRoot, ...segments)).href;
}

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (value === undefined || value === '') {
    throw new Error(`${name} must be set`);
  }
  return value;
}

const closers = [];
let stopping = false;

async function shutdown(code) {
  if (stopping) return;
  stopping = true;
  for (const close of [...closers].reverse()) {
    await close().catch(() => undefined);
  }
  process.exit(code);
}

process.once('SIGINT', () => void shutdown(0));
process.once('SIGTERM', () => void shutdown(0));

async function runFakeSystem(label, modulePath, exportName, localPort, netPort) {
  const mod = await import(modulePath);
  const startFn = mod[exportName];
  const running = await startFn({ port: localPort, env: process.env });
  closers.push(() => running.close());
  const inbound = await startTcpBridge({
    listenHost: '0.0.0.0',
    listenPort: netPort,
    targetHost: '127.0.0.1',
    targetPort: localPort,
  });
  closers.push(() => inbound.close());
  process.stdout.write(`[${label}] loopback 127.0.0.1:${localPort}, internal 0.0.0.0:${netPort}\n`);
}

async function runGateway() {
  const publicBaseUrl = requireEnv('PUBLIC_BASE_URL').replace(/\/+$/, '');
  const verifyDir = process.env['DEPLOY_VERIFY_DIR']?.trim() ?? '';
  if (verifyDir !== '') {
    mkdirSync(verifyDir, { recursive: true });
    rmSync(join(verifyDir, 'fixture.json'), { force: true });
  }

  const outbound = await startBridges([
    { listenHost: '127.0.0.1', listenPort: 8791, targetHost: 'fake-directory', targetPort: 18791 },
    { listenHost: '127.0.0.1', listenPort: 8792, targetHost: 'fake-tasks', targetPort: 18792 },
    { listenHost: '127.0.0.1', listenPort: 8794, targetHost: 'fake-leave', targetPort: 18794 },
    { listenHost: '127.0.0.1', listenPort: 8795, targetHost: 'fake-game', targetPort: 18795 },
  ]);
  closers.push(() => outbound.close());

  const gatewayEnv = {
    ...process.env,
    LAB_PUBLIC_BASE_URL: publicBaseUrl,
    LAB_OAUTH_ISSUER: process.env['LAB_OAUTH_ISSUER']?.trim() || publicBaseUrl,
    LAB_DIRECTORY_PORT: '8791',
    LAB_TASKS_PORT: '8792',
    LAB_LEAVE_PORT: '8794',
    LAB_GAME_PORT: '8795',
    LAB_TEST_HOOKS: '0',
  };

  const { SEED_IDENTITIES, startGateway } = await import(labModuleUrl('gateway', 'dist', 'lib.js'));
  const gateway = await startGateway({ port: 8790, env: gatewayEnv });
  gateway.oauth.provider.proxy = true;
  closers.push(() => gateway.close());

  const inbound = await startTcpBridge({
    listenHost: '0.0.0.0',
    listenPort: 18790,
    targetHost: '127.0.0.1',
    targetPort: 8790,
  });
  closers.push(() => inbound.close());

  if (verifyDir !== '') {
    const pages = {};
    for (const identity of SEED_IDENTITIES) {
      gateway.pagePasswords.revokeActiveForEmployee(identity.employeeId);
      const issued = gateway.pagePasswords.issue({ employeeId: identity.employeeId });
      pages[identity.employeeId] = issued.rawPassword;
    }
    const callbackRaw = (gatewayEnv['LAB_OAUTH_EXTERNAL_CALLBACKS'] ?? '35582').split(',')[0]?.trim() ?? '35582';
    const issuerAlt = process.env['DEPLOY_VERIFY_ISSUER_ALT']?.trim() || 'https://lab-gateway-alt:8443';
    const fixture = {
      issuer: gateway.oauth.issuer,
      issuerAlt,
      resource: gateway.oauth.resource,
      clientId: (gatewayEnv['LAB_OAUTH_EXTERNAL_CLIENT_ID'] ?? 'mausbot-desktop').trim() || 'mausbot-desktop',
      callbackPort: Number(callbackRaw),
      pages,
    };
    writeFileSync(join(verifyDir, 'fixture.json'), `${JSON.stringify(fixture, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o644,
    });
  }

  process.stdout.write(`[gateway] issuer ${gateway.oauth.issuer}, internal 0.0.0.0:18790\n`);
}

async function runConsole() {
  const publicBaseUrl = requireEnv('PUBLIC_BASE_URL').replace(/\/+$/, '');
  const consolePassword = requireEnv('CONSOLE_PASSWORD');
  const consoleUser = process.env['CONSOLE_USER']?.trim() || 'mentor';

  const outbound = await startBridges([
    { listenHost: '127.0.0.1', listenPort: 8790, targetHost: 'gateway', targetPort: 18790 },
    { listenHost: '127.0.0.1', listenPort: 8791, targetHost: 'fake-directory', targetPort: 18791 },
    { listenHost: '127.0.0.1', listenPort: 8792, targetHost: 'fake-tasks', targetPort: 18792 },
    { listenHost: '127.0.0.1', listenPort: 8794, targetHost: 'fake-leave', targetPort: 18794 },
    { listenHost: '127.0.0.1', listenPort: 8795, targetHost: 'fake-game', targetPort: 18795 },
  ]);
  closers.push(() => outbound.close());

  const consoleEnv = {
    ...process.env,
    LAB_GATEWAY_PORT: '8790',
    LAB_DIRECTORY_PORT: '8791',
    LAB_TASKS_PORT: '8792',
    LAB_LEAVE_PORT: '8794',
    LAB_GAME_PORT: '8795',
    LAB_TEST_HOOKS: '0',
  };

  const { startConsole } = await import(labModuleUrl('console', 'dist', 'server.js'));
  const consoleService = await startConsole({ port: 8793, env: consoleEnv });
  closers.push(() => consoleService.close());

  const gate = await startConsoleGate({
    listenHost: '0.0.0.0',
    listenPort: 18793,
    upstreamHost: '127.0.0.1',
    upstreamPort: 8793,
    publicBaseUrl,
    consoleUser,
    consolePassword,
  });
  closers.push(() => gate.close());

  process.stdout.write(`[console] loopback 127.0.0.1:8793, auth gate 0.0.0.0:18793\n`);
}

try {
  switch (serviceName) {
    case 'fake-directory':
      await runFakeSystem('fake-directory', labModuleUrl('fake-directory', 'dist', 'server.js'), 'startDirectory', 8791, 18791);
      break;
    case 'fake-tasks':
      await runFakeSystem('fake-tasks', labModuleUrl('fake-tasks', 'dist', 'server.js'), 'startTasksServer', 8792, 18792);
      break;
    case 'fake-leave':
      await runFakeSystem('fake-leave', labModuleUrl('fake-leave', 'dist', 'server.js'), 'startLeaveServer', 8794, 18794);
      break;
    case 'fake-game':
      await runFakeSystem('fake-game', labModuleUrl('fake-game', 'dist', 'server.js'), 'startGameServer', 8795, 18795);
      break;
    case 'gateway':
      await runGateway();
      break;
    case 'console':
      await runConsole();
      break;
    default:
      throw new Error(`unknown DEPLOY_SERVICE "${serviceName}"`);
  }
} catch (error) {
  process.stderr.write(`[deploy:${serviceName || 'unknown'}] failed: ${error instanceof Error ? error.message : String(error)}\n`);
  await shutdown(1);
}
