import { spawn, type ChildProcess } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readServiceKey } from '@lab/shared';

export interface FakeSystemPorts {
  readonly directory: number;
  readonly tasks: number;
  readonly leave: number;
}

export interface FakeSystems {
  stop(): Promise<void>;
}

export interface StartFakeSystemsOptions {
  readonly env: NodeJS.ProcessEnv;
  readonly dataDir: string;
  readonly ports: FakeSystemPorts;
}

const HEALTH_TIMEOUT_MS = 15_000;
const STOP_TIMEOUT_MS = 3_000;

const PACKAGE_DIR = {
  directory: 'fake-directory',
  tasks: 'fake-tasks',
  leave: 'fake-leave',
} as const;

const PORT_ENV: Readonly<Record<keyof FakeSystemPorts, string>> = {
  directory: 'LAB_DIRECTORY_PORT',
  tasks: 'LAB_TASKS_PORT',
  leave: 'LAB_LEAVE_PORT',
};

const labRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function waitForHealth(name: string, port: number, child: ChildProcess, serviceKey: string): Promise<void> {
  const url = `http://127.0.0.1:${port}/health`;
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  let last = 'no answer yet';
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) throw new Error(`${name} exited before answering ${url}`);
    try {
      const response = await fetch(url, {
        headers: { authorization: `Bearer ${serviceKey}` },
        signal: AbortSignal.timeout(1_000),
      });
      await response.text();
      if (response.ok) return;
      last = `HTTP ${response.status}`;
    } catch (cause) {
      last = cause instanceof Error ? cause.message : String(cause);
    }
    await sleep(150);
  }
  throw new Error(`${name} did not answer ${url} within ${HEALTH_TIMEOUT_MS} ms (${last})`);
}

async function stopChild(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  await new Promise<void>((done) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      done();
    }, STOP_TIMEOUT_MS);
    timer.unref();
    child.once('exit', () => {
      clearTimeout(timer);
      done();
    });
    if (!child.kill('SIGTERM')) {
      clearTimeout(timer);
      done();
    }
  });
}

export async function startFakeSystems(options: StartFakeSystemsOptions): Promise<FakeSystems> {
  const serviceKey = readServiceKey(options.env);
  const children: ChildProcess[] = [];
  const order = ['directory', 'tasks', 'leave'] as const;
  try {
    for (const name of order) {
      const entry = join(labRoot, PACKAGE_DIR[name], 'dist', 'index.js');
      const child = spawn(process.execPath, [entry], {
        cwd: labRoot,
        env: { ...options.env, LAB_DATA_DIR: options.dataDir, [PORT_ENV[name]]: String(options.ports[name]) },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      child.stdout?.resume();
      child.stderr?.resume();
      children.push(child);
      await waitForHealth(name, options.ports[name], child, serviceKey);
    }
  } catch (error) {
    await Promise.all(children.map((child) => stopChild(child)));
    throw error;
  }
  return {
    async stop() {
      await Promise.all([...children].reverse().map((child) => stopChild(child)));
    },
  };
}
