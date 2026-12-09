import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const labRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const composeFile = join(labRoot, 'oauth-demo', 'docker', 'compose.yaml');

function compose(args: readonly string[]): Promise<number> {
  return new Promise((resolveCode) => {
    const child = spawn('docker', ['compose', '-f', composeFile, ...args], {
      cwd: labRoot,
      stdio: 'inherit',
      shell: false,
    });
    child.once('error', () => resolveCode(1));
    child.once('exit', (code, signal) => resolveCode(signal === null ? (code ?? 1) : 1));
  });
}

let stopping = false;

async function shutdown(exitCode: number): Promise<void> {
  if (stopping) return;
  stopping = true;
  await compose(['down', '--volumes', '--remove-orphans']);
  process.exit(exitCode);
}

process.once('SIGINT', () => void shutdown(130));
process.once('SIGTERM', () => void shutdown(143));

async function main(): Promise<void> {
  await compose(['down', '--volumes', '--remove-orphans']);
  let clientCode = 1;
  try {
    clientCode = await compose(['up', '--build', '--abort-on-container-exit', '--exit-code-from', 'client']);
  } finally {
    await compose(['down', '--volumes', '--remove-orphans']);
  }
  process.exit(clientCode);
}

await main();
