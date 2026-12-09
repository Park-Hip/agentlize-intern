import type { TraceStore } from '../trace/index.js';
import type { DeclarationStore } from './declaration-store.js';

export interface DeclarationRuntime {
  readonly declarations: DeclarationStore;
  readonly rulesPath: string;
}

const RUNTIMES = new WeakMap<TraceStore, DeclarationRuntime>();

export function registerDeclarationRuntime(trace: TraceStore, runtime: DeclarationRuntime): void {
  RUNTIMES.set(trace, runtime);
}

export function declarationRuntimeOf(trace: TraceStore): DeclarationRuntime | undefined {
  return RUNTIMES.get(trace);
}
