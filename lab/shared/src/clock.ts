import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { setInterval as realSetInterval, setTimeout as realSetTimeout } from 'node:timers';
import { setTimeout as realSleep } from 'node:timers/promises';

export const CLOCK_FILE_ENV = 'LAB_MEASURE_CLOCK_FILE';

export interface Clock {
  now(): Date;
  setTimeout(callback: () => void, delayMs: number): NodeJS.Timeout;
  setInterval(callback: () => void, delayMs: number): NodeJS.Timeout;
  clearTimeout(timer: NodeJS.Timeout): void;
  clearInterval(timer: NodeJS.Timeout): void;
  sleep(delayMs: number): Promise<void>;
}

export function realClock(): Clock {
  return {
    now: () => new Date(),
    setTimeout: (callback, delayMs) => realSetTimeout(callback, delayMs),
    setInterval: (callback, delayMs) => realSetInterval(callback, delayMs),
    clearTimeout: (timer) => clearTimeout(timer),
    clearInterval: (timer) => clearInterval(timer),
    sleep: async (delayMs) => realSleep(delayMs),
  };
}

export function fileClock(path: string, initialAt?: number): Clock & { advanceBy(delayMs: number): void } {
  if (!existsSync(path)) {
    if (initialAt === undefined) throw new Error(`fake clock file does not exist: ${path}`);
    writeFileSync(path, `${initialAt}\n`, 'utf8');
  }
  const read = (): number => {
    const contents = readFileSync(path, 'utf8');
    const complete = contents.endsWith('\n') ? contents : contents.slice(0, contents.lastIndexOf('\n'));
    const lines = complete.trim().split('\n');
    let value = Number.NaN;
    for (const line of lines) {
      const next = Number(line);
      if (Number.isFinite(next)) value = next;
    }
    if (!Number.isFinite(value)) throw new Error('fake clock file must contain a finite timestamp');
    return value;
  };
  const advanceBy = (delayMs: number): void => {
    if (!Number.isFinite(delayMs) || delayMs < 0) throw new Error(`clock advance must be non-negative, got ${delayMs}`);
    appendFileSync(path, `${read() + delayMs}\n`, 'utf8');
  };
  const schedule = (callback: () => void, delayMs: number, repeat: boolean): NodeJS.Timeout => {
    if (!Number.isFinite(delayMs) || delayMs < 0) throw new Error(`clock delay must be non-negative, got ${delayMs}`);
    let dueAt = read() + delayMs;
    let timer: NodeJS.Timeout;
    const check = (): void => {
      if (read() < dueAt) return;
      if (!repeat) clearInterval(timer);
      callback();
      if (repeat) dueAt = read() + Math.max(1, delayMs);
    };
    timer = realSetInterval(check, 1);
    return timer;
  };
  return {
    now: () => new Date(read()),
    setTimeout: (callback, delayMs) => schedule(callback, delayMs, false),
    setInterval: (callback, delayMs) => schedule(callback, delayMs, true),
    clearTimeout: (timer) => clearInterval(timer),
    clearInterval: (timer) => clearInterval(timer),
    sleep: async (delayMs) => {
      advanceBy(delayMs);
      await realSleep(2);
    },
    advanceBy,
  };
}

export function clockFromEnv(env: NodeJS.ProcessEnv = process.env): Clock {
  const path = env[CLOCK_FILE_ENV];
  return path === undefined ? realClock() : fileClock(path);
}
