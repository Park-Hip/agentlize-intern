import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const deployDir = dirname(fileURLToPath(import.meta.url));
const composeFile = join(deployDir, 'compose.yaml');
const envFile = join(deployDir, '.env');

const APP_SERVICES = ['console', 'gateway', 'fake-game', 'fake-leave', 'fake-tasks', 'fake-directory'];
const APP_VOLUMES = ['gateway-data', 'game-data', 'leave-data', 'tasks-data', 'directory-data'];

function run(cmd, args, options = {}) {
  return new Promise((resolveRun) => {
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
      resolveRun({ code: 1, stdout, stderr: `${stderr}\n${err.message}`.trim() });
    });
    child.once('exit', (code, signal) => {
      if (timer !== undefined) clearTimeout(timer);
      resolveRun({ code: signal === null ? (code ?? 1) : 1, stdout, stderr });
    });
  });
}

export async function checkDockerDaemon() {
  const info = await run('docker', ['info', '--format', '{{.ServerVersion}}'], { timeoutMs: 5_000 });
  return { ok: info.code === 0, detail: info.code === 0 ? info.stdout.trim() : info.stderr.trim() };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const allVolumes = args.has('--all-volumes');

  if (!existsSync(envFile)) {
    process.stderr.write(`Chưa có tệp ${envFile}. Hãy chạy "node setup-env.mjs" trước.\n`);
    process.exit(1);
  }

  const daemon = await checkDockerDaemon();
  if (!daemon.ok) {
    process.stderr.write(`Docker daemon chưa chạy nên chưa đặt lại dữ liệu container (${daemon.detail || 'không nối được Docker'}).\n`);
    process.exit(2);
  }

  const projectName = (process.env['COMPOSE_PROJECT_NAME'] ?? 'prototype-deploy').trim() || 'prototype-deploy';
  const baseArgs = ['compose', '-p', projectName, '-f', composeFile, '--env-file', envFile];

  if (allVolumes) {
    const down = await run('docker', [...baseArgs, 'down', '--volumes', '--remove-orphans'], { inherit: true });
    if (down.code !== 0) process.exit(down.code);
  } else {
    await run('docker', [...baseArgs, 'stop', ...APP_SERVICES], { inherit: true });
    await run('docker', [...baseArgs, 'rm', '-f', ...APP_SERVICES], { inherit: true });
    const volumeNames = APP_VOLUMES.map((vol) => `${projectName}_${vol}`);
    await run('docker', ['volume', 'rm', '-f', ...volumeNames]);
  }

  const up = await run('docker', [...baseArgs, 'up', '-d', '--wait'], { inherit: true });
  if (up.code !== 0) process.exit(up.code);

  process.stdout.write('\nĐã đặt lại toàn bộ dữ liệu demo về trạng thái đầu. Cấp lại mật khẩu trang cho các nhân vật:\n');
  const seeded = await run(
    'docker',
    [...baseArgs, 'exec', '-T', 'gateway', 'node', 'gateway/dist/cli/seed-keys-main.js', '--rotate'],
    { inherit: true },
  );
  process.exit(seeded.code);
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await main();
}
