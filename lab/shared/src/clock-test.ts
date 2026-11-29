import assert from 'node:assert/strict';
import test from 'node:test';
import { CLOCK_EPOCH_ENV, CLOCK_FACTOR_ENV, clockFromEnv, dilatedClock, realClock } from './clock.js';

test('shared clock defaults to real time and timers', async () => {
  const clock = realClock();
  assert.equal(clock.isFake, false);
  assert.equal(typeof clock.setTimeout, 'function');
});

test('dilated clock scales time and timer delays from an injected fixed source', async () => {
  let elapsed = 0;
  const clock = dilatedClock(1_000, 20, { realNow: () => 1_000 + elapsed });
  assert.equal(clock.now().getTime(), 1_000);
  elapsed = 25;
  assert.equal(clock.now().getTime(), 1_500);
  const env = { [CLOCK_EPOCH_ENV]: '1000', [CLOCK_FACTOR_ENV]: '20' };
  const first = clockFromEnv(env, { realNow: () => 1_000 + elapsed });
  assert.equal(first.isFake, true);
  const restarted = clockFromEnv(env, { realNow: () => 1_000 + elapsed });
  assert.equal(restarted.now().getTime(), first.now().getTime());
  assert.equal(clockFromEnv({}).isFake, false);
  assert.throws(() => clockFromEnv({ [CLOCK_EPOCH_ENV]: '1000' }), /requires both epoch and factor/);
  assert.throws(() => dilatedClock(1_000, 1_000_000), /clock timer timed out/);
});

test('dilated timers handle many scheduled advances quickly', async () => {
  const clock = dilatedClock(1_000, 50, { realNow: () => 1_000 });
  const startedAt = performance.now();
  let fired = 0;
  await Promise.all(Array.from({ length: 200 }, () => new Promise<void>((resolve) => {
    clock.setTimeout(() => {
      fired += 1;
      resolve();
    }, 20);
  })));
  assert.equal(fired, 200);
  assert.ok(performance.now() - startedAt < 2_000);
});
