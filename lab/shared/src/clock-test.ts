import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileClock, realClock } from './clock.js';

test('clock: the real clock is the default and the file clock shares time across instances', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'lab-clock-'));
  t.after(async () => rm(directory, { recursive: true, force: true }));
  const path = join(directory, 'time');
  const first = fileClock(path, Date.parse('2026-11-01T00:00:00.000Z'));
  const restarted = fileClock(path);
  let fired = false;
  restarted.setTimeout(() => {
    fired = true;
  }, 5_000);

  assert.equal(typeof realClock().sleep, 'function');
  assert.equal(first.now().toISOString(), '2026-11-01T00:00:00.000Z');
  await first.sleep(5_000);
  await new Promise<void>((resolve) => setTimeout(resolve, 5));
  assert.equal(restarted.now().toISOString(), '2026-11-01T00:00:05.000Z');
  assert.equal(fired, true);
});
