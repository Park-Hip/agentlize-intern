import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { basename, join, relative } from 'node:path';
import { performance } from 'node:perf_hooks';
import { gzipSync } from 'node:zlib';
import {
  KeyStore,
  openGatewayDatabase,
  openGatewayDatabaseReadOnly,
  TraceReader,
} from '@lab/gateway';
import { dilatedClock, realClock, type Clock, type DilatedClockConfig } from '@lab/shared';
import { readEnvironment } from './environment.js';
import { allApplicableZero, assertSafetyCounters } from './safety.js';
import { buildSummary, roundMs } from './stats.js';
import { startMeasureStack, type MeasureStack } from './stack.js';
import type { TargetName } from './targets/index.js';
import {
  MEASUREMENT_SCHEMA,
  type GroupSummary,
  type LabObservation,
  type MeasureContext,
  type MeasurementResult,
  type MeasurementTarget,
  type Scenario,
  type ScenarioResult,
  type TargetRequest,
  type TargetScope,
} from './types.js';
import { setMeasurementVariant } from './variant.js';

export interface MeasureOptions {
  readonly runs: number;
  /** The target chosen with `--target`, or null when the scenario does not use one. */
  readonly target: TargetName | null;
  /** The variant chosen with `--variant`, or null when the run has none. */
  readonly variant: string | null;
  /** Write over an existing result file; without this an existing file stops the run. */
  readonly force: boolean;
  readonly outDir: string;
  readonly repoRoot: string;
  readonly command: string;
  readonly clockKind: 'real' | 'dilated';
  readonly clockFactor: number;
  readonly clockSeed: string;
  readonly cellTimeoutMs?: number | null;
  /**
   * The stack builder. Tests replace it to prove that a scenario without
   * `needs.stack` starts no process and opens no port.
   */
  readonly startStack?: () => Promise<MeasureStack>;
  readonly log?: (line: string) => void;
}

export interface MeasureOutcome {
  /** The small summary, the file a report cites. */
  readonly file: string;
  /** The gzipped NDJSON samples next to the summary. */
  readonly samplesFile: string;
  readonly result: MeasurementResult;
  /** Applicable counters that came back above zero. Empty means every checked counter is zero. */
  readonly failedCounters: readonly string[];
  /** Targets with `enforced: true` that missed their threshold. Empty means no enforced target failed. */
  readonly failedTargets: readonly string[];
}

function localDate(now: Date = new Date()): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * `<date>-<scenario>-<target>-<variant>-<commit>`, where the target segment
 * exists only for a scenario that uses one and the variant only when the run
 * has one. Two runs of one scenario can therefore never share a file name
 * just because they landed on the same day and commit.
 */
function resultPrefix(options: {
  readonly date: string;
  readonly scenario: string;
  readonly target: TargetName | null;
  readonly variant: string | null;
  readonly commitShort: string;
}): string {
  return [
    options.date,
    options.scenario,
    ...(options.target === null ? [] : [options.target]),
    ...(options.variant === null ? [] : [options.variant]),
    options.commitShort,
  ].join('-');
}

/** Stop before anything starts when the run would write over an existing result. */
function assertWritable(input: {
  readonly file: string;
  readonly samplesFile: string;
  readonly shownFile: string;
  readonly shownSamplesFile: string;
  readonly force: boolean;
}): void {
  if (input.force || (!existsSync(input.file) && !existsSync(input.samplesFile))) return;
  const existing: string[] = [];
  if (existsSync(input.file)) existing.push(input.shownFile);
  if (existsSync(input.samplesFile)) existing.push(input.shownSamplesFile);
  throw new Error(
    `the result file ${existing.join(' and ')} already exists; pass --force to write over it, `
      + 'or give this run its own --variant or --out folder',
  );
}

function createContext(
  stack: MeasureStack | null,
  target: TargetName | null,
  runs: number,
  log: (line: string) => void,
  clock: Clock,
  clockConfig: DilatedClockConfig | null,
  clockSeed: string,
  cellTimeoutMs: number | null,
): MeasureContext {
  const stackOrThrow = (): MeasureStack => {
    if (stack === null) {
      throw new Error(
        'this scenario did not declare that it needs the shared stack, so services, dataDir, serviceKey, issueKey and observe are not available',
      );
    }
    return stack;
  };

  return {
    runs,
    target,
    clock,
    clockConfig,
    clockSeed,
    cellTimeoutMs,
    random: randomFromSeed(clockSeed),
    get services() {
      return stackOrThrow().services;
    },
    get dataDir() {
      return stackOrThrow().dataDir;
    },
    get serviceKey() {
      return stackOrThrow().serviceKey;
    },
    issueKey(input) {
      const present = stackOrThrow();
      const db = openGatewayDatabase(present.dataDir);
      try {
        const issued = new KeyStore(db).issue({
          employeeId: input.employeeId,
          caller: input.caller ?? 'tho-than-desktop',
          scope: input.scope,
        });
        return issued.rawKey;
      } finally {
        db.close();
      }
    },
    observe(): LabObservation {
      const present = stackOrThrow();
      const db = openGatewayDatabaseReadOnly(present.dataDir);
      try {
        const trace = new TraceReader(db).list({ limit: 1_000_000 });
        const table = db
          .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'write_commands'")
          .get() as { name: string } | undefined;
        const row =
          table === undefined
            ? ({ total: 0 } as const)
            : (db.prepare('SELECT COUNT(*) AS total FROM write_commands').get() as { total: number });
        return { trace, writeCommands: row.total };
      } finally {
        db.close();
      }
    },
    log,
  };
}

function assertSamples(result: ScenarioResult): void {
  if (result.samples.length === 0) throw new Error('the scenario returned no samples');
  const seen = new Set<string>();

  for (const sample of result.samples) {
    if (sample.door.trim() === '' || sample.tool.trim() === '') {
      throw new Error('every sample needs a door and a tool');
    }
    if (!Number.isInteger(sample.run) || sample.run < 1) {
      throw new Error(`sample ${sample.door}/${sample.tool} has an invalid run number ${sample.run}`);
    }
    if (sample.client_ms !== null && (!Number.isFinite(sample.client_ms) || sample.client_ms < 0)) {
      throw new Error(`sample ${sample.door}/${sample.tool}#${sample.run} has an invalid client time`);
    }
    const key = `${sample.door}\u0000${sample.tool}\u0000${sample.run}`;
    if (seen.has(key)) throw new Error(`sample ${sample.door}/${sample.tool}#${sample.run} appears twice`);
    seen.add(key);
  }
}

function groupForScope(
  summary: MeasurementResult['summary'],
  scope: TargetScope,
): GroupSummary | null {
  switch (scope.kind) {
    case 'overall':
      return summary.overall;
    case 'door':
      return summary.by_door[scope.door] ?? null;
    case 'tool':
      return summary.by_tool[scope.tool] ?? null;
    case 'door_tool': {
      const group = summary.by_door_tool.find(
        (candidate) => candidate.door === scope.door && candidate.tool === scope.tool,
      );
      return group ?? null;
    }
  }
}

function resolveTargets(
  targets: readonly TargetRequest[],
  summary: MeasurementResult['summary'],
): MeasurementTarget[] {
  return targets.map((target) => {
    const group = groupForScope(summary, target.scope);
    if (group === null) {
      throw new Error(`target ${target.id} points at a scope that has no samples`);
    }
    const observed = group[target.metric]?.p95_ms ?? null;
    return {
      id: target.id,
      description: target.description,
      metric: target.metric,
      threshold_ms: target.threshold_ms,
      scope: target.scope,
      observed_ms: observed,
      met: observed !== null && observed <= target.threshold_ms,
      enforced: target.enforced,
    };
  });
}

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? (cause.stack ?? cause.message) : String(cause);
}

export function randomFromSeed(seed: string): () => number {
  let state = 2_166_136_261;
  for (const character of seed) state = Math.imul(state ^ character.charCodeAt(0), 16_777_619) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * Build the private stack, run one scenario, stop everything and write one
 * result file. The runner owns provenance, statistics and the file; a scenario
 * only knows how to make calls and check its own safety counters.
 */
export async function measureScenario(scenario: Scenario, options: MeasureOptions): Promise<MeasureOutcome> {
  const log = options.log ?? ((line: string) => console.log(line));
  const environment = readEnvironment(options.repoRoot, options.outDir);
  setMeasurementVariant(options.variant);
  const clockSeed = options.clockSeed;
  const prefix = resultPrefix({
    date: localDate(),
    scenario: scenario.name,
    target: options.target,
    variant: options.variant,
    commitShort: environment.commit_short,
  });
  const file = join(options.outDir, `${prefix}.json`);
  const samplesFile = join(options.outDir, `${prefix}.samples.ndjson.gz`);
  const shownFile = relative(options.repoRoot, file) || file;
  const shownSamplesFile = relative(options.repoRoot, samplesFile) || samplesFile;
  // The check runs before the stack is built, so a collision costs no run at all.
  assertWritable({ file, samplesFile, shownFile, shownSamplesFile, force: options.force });
  const clockConfig = options.clockKind === 'dilated'
    ? { epoch: Date.now(), factor: options.clockFactor }
    : null;
  const clock = clockConfig === null
    ? realClock()
    : dilatedClock(clockConfig.epoch, clockConfig.factor);
  const startedAt = performance.now();
  const buildStack = options.startStack ?? (() => startMeasureStack(clockConfig));
  let stack: MeasureStack | null = null;
  let outcome: ScenarioResult;

  try {
    stack = scenario.needs.stack ? await buildStack() : null;
    if (stack !== null) {
      log(`[measure] ${scenario.name}: stack on ${stack.services.gateway}, data ${stack.dataDir}`);
    } else {
      const variant = options.variant === null ? '' : `, variant ${options.variant}`;
      log(`[measure] ${scenario.name}: no shared stack, write target ${options.target ?? 'none'}${variant}`);
    }
    outcome = await scenario.run(
      createContext(stack, options.target, options.runs, log, clock, clockConfig, clockSeed, options.cellTimeoutMs ?? null),
    );
  } catch (cause) {
    const logs = stack === null ? '' : stack.output().slice(-4_000);
    throw new Error(`${scenario.name} failed: ${errorMessage(cause)}\n${logs}`, { cause });
  } finally {
    if (stack !== null) await stack.stop();
  }

  assertSamples(outcome);
  assertSafetyCounters(outcome);

  const elapsedSeconds = Math.round((performance.now() - startedAt) / 100) / 10;
  const summary = buildSummary(outcome.samples);
  const targets = resolveTargets(outcome.targets ?? [], summary);
  const appliedCounters = outcome.safety.filter((counter) => counter.applicable);
  const failedCounters = appliedCounters.filter((counter) => counter.value !== 0).map((counter) => counter.id);
  const failedTargets = targets.filter((target) => target.enforced && !target.met).map((target) => target.id);
  const allZero = allApplicableZero(outcome.safety);

  const ndjson = outcome.samples.map((sample) => `${JSON.stringify(sample)}\n`).join('');
  const compressed = gzipSync(Buffer.from(ndjson, 'utf8'));
  const sha256 = createHash('sha256').update(compressed).digest('hex');

  const result: MeasurementResult = {
    schema: MEASUREMENT_SCHEMA,
    scenario: { name: scenario.name, description: scenario.description },
    generated_at: new Date().toISOString(),
    command: options.command,
    runs: options.runs,
    elapsed_seconds: elapsedSeconds,
    clock: { kind: options.clockKind, factor: clockConfig?.factor ?? null, seed: clockSeed },
    write_target: options.target,
    variant: options.variant,
    parameters: outcome.parameters ?? {},
    environment,
    samples_file: {
      name: basename(samplesFile),
      count: outcome.samples.length,
      sha256,
    },
    summary,
    targets,
    safety: { counters: outcome.safety, all_applicable_zero: allZero },
    notes: outcome.notes ?? [],
  };

  await mkdir(options.outDir, { recursive: true });
  await writeFile(samplesFile, compressed);
  await writeFile(file, `${JSON.stringify(result, null, 2)}\n`, 'utf8');

  const gateway = summary.overall.gateway_duration_ms;
  const client = summary.overall.client_ms;
  log(`[measure] ${outcome.samples.length} samples, ${elapsedSeconds} s`);
  if (gateway !== null) {
    log(
      `[measure] gateway p50 ${gateway.p50_ms} ms, p95 ${gateway.p95_ms} ms, max ${gateway.max_ms} ms`,
    );
  }
  if (client !== null) {
    log(`[measure] client p50 ${roundMs(client.p50_ms)} ms, p95 ${client.p95_ms} ms, max ${client.max_ms} ms`);
  }
  for (const target of targets) {
    const state = target.met ? 'met' : 'missed';
    log(
      `[measure] target ${target.id}: ${state} (${String(target.observed_ms)} ms vs ${target.threshold_ms} ms, report only)`,
    );
  }
  if (failedCounters.length > 0) {
    log(`[measure] safety counters above zero: ${failedCounters.join(', ')}`);
  }
  if (failedTargets.length > 0) {
    log(`[measure] enforced targets missed: ${failedTargets.join(', ')}`);
  }
  log(`[measure] wrote ${shownFile} and ${shownSamplesFile}${environment.dirty ? ' (worktree dirty at measurement time)' : ''}`);

  return { file, samplesFile, result, failedCounters, failedTargets };
}
