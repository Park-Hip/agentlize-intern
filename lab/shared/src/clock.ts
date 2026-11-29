import { performance } from 'node:perf_hooks';
import { setInterval as realSetInterval, setTimeout as realSetTimeout } from 'node:timers';
import { setTimeout as realSleep } from 'node:timers/promises';

export const CLOCK_EPOCH_ENV = 'LAB_MEASURE_CLOCK_EPOCH';
export const CLOCK_FACTOR_ENV = 'LAB_MEASURE_CLOCK_FACTOR';
export const MAX_CLOCK_FACTOR = 50;

export interface Clock {
  readonly isFake: boolean;
  now(): Date;
  setTimeout(callback: () => void, delayMs: number): NodeJS.Timeout;
  setInterval(callback: () => void, delayMs: number): NodeJS.Timeout;
  clearTimeout(timer: NodeJS.Timeout): void;
  clearInterval(timer: NodeJS.Timeout): void;
  sleep(delayMs: number): Promise<void>;
}

export interface DilatedClockOptions {
  readonly realNow?: () => number;
}

export interface DilatedClockConfig {
  readonly epoch: number;
  readonly factor: number;
}

const realElapsedNow = (): number => performance.timeOrigin + performance.now();

export function realClock(): Clock {
  return {
    isFake: false,
    now: () => new Date(),
    setTimeout: (callback, delayMs) => realSetTimeout(callback, delayMs),
    setInterval: (callback, delayMs) => realSetInterval(callback, delayMs),
    clearTimeout: (timer) => clearTimeout(timer),
    clearInterval: (timer) => clearInterval(timer),
    sleep: async (delayMs) => realSleep(delayMs),
  };
}

export function dilatedClock(epoch: number, factor: number, options: DilatedClockOptions = {}): Clock {
  if (!Number.isFinite(epoch)) throw new Error('clock epoch must be a finite number');
  if (!Number.isFinite(factor) || factor < 1) throw new Error('clock factor must be a finite number of at least 1');
  if (factor > MAX_CLOCK_FACTOR) {
    throw new Error(`clock timer timed out: factor ${factor} exceeds the safe maximum ${MAX_CLOCK_FACTOR}`);
  }
  const readRealNow = options.realNow ?? realElapsedNow;
  const now = (): number => epoch + (readRealNow() - epoch) * factor;
  const realDelay = (delayMs: number): number => Math.max(1, delayMs / factor);
  return {
    isFake: true,
    now: () => new Date(now()),
    setTimeout: (callback, delayMs) => realSetTimeout(callback, realDelay(delayMs)),
    setInterval: (callback, delayMs) => realSetInterval(callback, realDelay(delayMs)),
    clearTimeout: (timer) => clearTimeout(timer),
    clearInterval: (timer) => clearInterval(timer),
    sleep: async (delayMs) => realSleep(realDelay(delayMs)),
  };
}

export function clockFromEnv(env: NodeJS.ProcessEnv = process.env, options: DilatedClockOptions = {}): Clock {
  const epoch = env[CLOCK_EPOCH_ENV];
  const factor = env[CLOCK_FACTOR_ENV];
  if (epoch === undefined && factor === undefined) return realClock();
  if (epoch === undefined || factor === undefined) throw new Error('dilated clock requires both epoch and factor environment variables');
  const parsedEpoch = Number(epoch);
  const parsedFactor = Number(factor);
  return dilatedClock(parsedEpoch, parsedFactor, options);
}
