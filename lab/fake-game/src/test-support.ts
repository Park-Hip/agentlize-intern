import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TestContext } from 'node:test';
import { SERVICE_KEY_ENV, TEST_HOOKS_ENV, realClock, type Clock } from '@lab/shared';
import { startGameServer, type RunningGameServer } from './server.js';

export const FIXED_NOW = '2026-12-03T09:00:00.000Z';

export function fixedClock(iso: string = FIXED_NOW): Clock {
  return { ...realClock(), isFake: true, now: () => new Date(iso) };
}

export interface Harness {
  readonly running: RunningGameServer;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
}

export async function startHarness(t: TestContext, testHooks: boolean = true): Promise<Harness> {
  const key = randomBytes(32).toString('base64url');
  const dir = await mkdtemp(join(tmpdir(), 'agentlize-game-'));
  const running = await startGameServer({
    port: 0,
    dbPath: join(dir, 'game.sqlite'),
    env: { ...process.env, [SERVICE_KEY_ENV]: key, [TEST_HOOKS_ENV]: testHooks ? '1' : '0' },
    clock: fixedClock(),
  });
  t.after(async () => {
    await running.close();
    await rm(dir, { recursive: true, force: true });
  });
  return {
    running,
    url: running.url,
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
  };
}
