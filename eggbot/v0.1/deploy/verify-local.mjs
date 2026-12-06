import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSecret } from './setup-env.mjs';

const deployDir = dirname(fileURLToPath(import.meta.url));
const composeMain = join(deployDir, 'compose.yaml');
const composeVerify = join(deployDir, 'compose-verify.yaml');
const VERIFY_PROJECT = 'prototype-deploy-verify';

export function buildVerifyEnvContent() {
  return [
    'PUBLIC_BASE_URL=https://lab-gateway:8443',
    'CADDY_SITES=https://lab-gateway:8443, https://lab-gateway-alt:8443',
    'CADDY_TLS=internal',
    'HOST_BIND_IP=127.0.0.1',
    'HOST_HTTPS_PORT=8443',
    'CADDY_LISTEN_PORT=8443',
    'HOST_HTTP_PORT=8080',
    'LAB_OAUTH_EXTERNAL_CLIENT_ID=mausbot-desktop',
    'LAB_OAUTH_EXTERNAL_CALLBACKS=35582',
    'CONSOLE_USER=mentor',
    `CONSOLE_PASSWORD=${generateSecret()}`,
    `LAB_SERVICE_KEY=${generateSecret()}`,
    '',
  ].join('\n');
}

function execCmd(cmd, args, options = {}) {
  return new Promise((resolveCmd) => {
    let stdout = '';
    let stderr = '';
    const inherit = options.inherit === true;
    const child = spawn(cmd, args, {
      cwd: deployDir,
      stdio: inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'],
      shell: false,
    });
    if (!inherit) {
      child.stdout?.on('data', (chunk) => {
        stdout += String(chunk);
      });
      child.stderr?.on('data', (chunk) => {
        stderr += String(chunk);
      });
    }
    const timer =
      options.timeoutMs === undefined
        ? undefined
        : setTimeout(() => {
            child.kill('SIGTERM');
          }, options.timeoutMs);
    child.once('error', (err) => {
      if (timer !== undefined) clearTimeout(timer);
      resolveCmd({ code: 1, stdout, stderr: `${stderr}\n${err.message}`.trim() });
    });
    child.once('exit', (code, signal) => {
      if (timer !== undefined) clearTimeout(timer);
      resolveCmd({ code: signal === null ? (code ?? 1) : 1, stdout, stderr });
    });
  });
}

export async function validateComposeConfig(envFilePath) {
  const prod = await execCmd('docker', [
    'compose',
    '-p',
    'prototype-deploy',
    '-f',
    composeMain,
    '--env-file',
    envFilePath,
    'config',
    '--format',
    'json',
  ]);
  if (prod.code !== 0) {
    return { ok: false, stage: 'compose.yaml', detail: prod.stderr || prod.stdout };
  }
  const verify = await execCmd('docker', [
    'compose',
    '-p',
    VERIFY_PROJECT,
    '-f',
    composeMain,
    '-f',
    composeVerify,
    '--env-file',
    envFilePath,
    'config',
    '--format',
    'json',
  ]);
  if (verify.code !== 0) {
    return { ok: false, stage: 'compose-verify.yaml', detail: verify.stderr || verify.stdout };
  }
  return {
    ok: true,
    prodConfig: JSON.parse(prod.stdout),
    verifyConfig: JSON.parse(verify.stdout),
  };
}

export async function checkDockerRunning() {
  const info = await execCmd('docker', ['info', '--format', '{{.ServerVersion}}'], { timeoutMs: 5_000 });
  return { ok: info.code === 0, detail: info.code === 0 ? info.stdout.trim() : info.stderr.trim() };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const configOnly = args.has('--config-only');

  const tempDir = mkdtempSync(join(tmpdir(), `deploy-verify-${randomBytes(4).toString('hex')}-`));
  const tempEnv = join(tempDir, '.env');
  writeFileSync(tempEnv, buildVerifyEnvContent(), { encoding: 'utf8', mode: 0o600 });

  const composeArgs = (subArgs) => [
    'compose',
    '-p',
    VERIFY_PROJECT,
    '-f',
    composeMain,
    '-f',
    composeVerify,
    '--env-file',
    tempEnv,
    ...subArgs,
  ];

  let stopping = false;
  const cleanup = async (exitCode) => {
    if (stopping) return;
    stopping = true;
    await execCmd('docker', composeArgs(['down', '--volumes', '--remove-orphans']), { inherit: true });
    rmSync(tempDir, { recursive: true, force: true });
    process.exit(exitCode);
  };

  try {
    const validated = await validateComposeConfig(tempEnv);
    if (!validated.ok) {
      process.stderr.write(`[verify-local] Cấu hình Compose lỗi ở ${validated.stage}: ${validated.detail}\n`);
      rmSync(tempDir, { recursive: true, force: true });
      process.exit(1);
    }
    process.stdout.write('[verify-local] Cấu hình compose.yaml và compose-verify.yaml hợp lệ.\n');

    if (configOnly) {
      rmSync(tempDir, { recursive: true, force: true });
      process.exit(0);
    }

    const daemon = await checkDockerRunning();
    if (!daemon.ok) {
      process.stderr.write(
        `[verify-local] Docker daemon chưa bật trên máy này nên chưa chạy được container (${daemon.detail || 'không nối được Docker Desktop'}). Hãy mở Docker Desktop rồi chạy lại "node verify-local.mjs".\n`,
      );
      rmSync(tempDir, { recursive: true, force: true });
      process.exit(2);
    }

    process.once('SIGINT', () => void cleanup(130));
    process.once('SIGTERM', () => void cleanup(143));

    await execCmd('docker', composeArgs(['down', '--volumes', '--remove-orphans']), { inherit: true });
    let clientCode = 1;
    try {
      const up = await execCmd(
        'docker',
        composeArgs(['up', '--build', '--abort-on-container-exit', '--exit-code-from', 'client']),
        { inherit: true },
      );
      clientCode = up.code;
    } finally {
      await execCmd('docker', composeArgs(['down', '--volumes', '--remove-orphans']), { inherit: true });
    }
    rmSync(tempDir, { recursive: true, force: true });
    process.exit(clientCode);
  } catch (error) {
    rmSync(tempDir, { recursive: true, force: true });
    process.stderr.write(`[verify-local] Lỗi: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await main();
}
