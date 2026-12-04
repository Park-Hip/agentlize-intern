import type { TraceStore } from '../trace/index.js';
import type { GradingStore } from './grading-store.js';

export interface GradingRuntime {
  readonly grading: GradingStore;
  readonly releaseGradingTickets?: (() => Promise<number>) | undefined;
}

const RUNTIMES = new WeakMap<TraceStore, GradingRuntime>();

export function registerGradingRuntime(trace: TraceStore, runtime: GradingRuntime): void {
  RUNTIMES.set(trace, runtime);
}

export function gradingRuntimeOf(trace: TraceStore): GradingRuntime | undefined {
  return RUNTIMES.get(trace);
}
