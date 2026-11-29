import { dirname, join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { labRoot } from '@lab/tests/process';
import { discoverScenarios, findScenario } from './discovery.js';
import { measureScenario } from './runner.js';
import { DEFAULT_TARGET, TARGET_NAMES, parseTargetName } from './targets/index.js';

const DEFAULT_RUNS = 100;
const MAX_RUNS = 100_000;
export const MAX_CLOCK_FACTOR = 40;
const KEBAB_OK = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface ParsedArguments {
  readonly scenario: string | null;
  /** The raw `--target` value; undefined means the user did not pass it. */
  readonly target: string | undefined;
  /** The raw `--variant` value; undefined means the user did not pass it. */
  readonly variant: string | undefined;
  readonly clock: 'real' | 'dilated';
  readonly clockFactor: number;
  readonly allowUnsafeClockFactor: boolean;
  readonly cellTimeoutMs: number | null;
  readonly seed: string | undefined;
  readonly runs: number;
  readonly out: string | undefined;
  readonly force: boolean;
  readonly help: boolean;
}

function readValue(argv: readonly string[], index: number, option: string): string {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith('--')) {
    throw new Error(`${option} needs a value`);
  }
  return value;
}

export function parseArguments(argv: readonly string[]): ParsedArguments {
  let scenario: string | null = null;
  let target: string | undefined;
  let variant: string | undefined;
  let clock: 'real' | 'dilated' = 'real';
  let clockFactor = 20;
  let allowUnsafeClockFactor = false;
  let cellTimeoutMs: number | null = null;
  let seed: string | undefined;
  let runs = DEFAULT_RUNS;
  let out: string | undefined;
  let force = false;
  let help = false;

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    if (argument === '--help' || argument === '-h') {
      help = true;
      continue;
    }

    const [option, inline] = argument.startsWith('--') ? argument.split('=', 2) : [argument, undefined];
    if (option === '--target') {
      target = inline ?? readValue(argv, index, '--target');
      if (inline === undefined) index += 1;
      if (target.trim() === '') throw new Error('--target must not be empty');
      continue;
    }
    if (option === '--variant') {
      variant = inline ?? readValue(argv, index, '--variant');
      if (inline === undefined) index += 1;
      if (variant.trim() === '') throw new Error('--variant must not be empty');
      if (!KEBAB_OK.test(variant)) {
        throw new Error(
          `--variant must be a short kebab-case name (lowercase letters, digits and hyphens), got "${variant}"`,
        );
      }
      continue;
    }
    if (option === '--clock') {
      const value = inline ?? readValue(argv, index, '--clock');
      if (inline === undefined) index += 1;
      if (value !== 'real' && value !== 'dilated') throw new Error(`--clock must be real or dilated, got "${value}"`);
      clock = value;
      continue;
    }
    if (option === '--clock-factor') {
      const value = inline ?? readValue(argv, index, '--clock-factor');
      if (inline === undefined) index += 1;
      const parsed = Number(value);
      if (!Number.isFinite(parsed) || parsed < 1) throw new Error('--clock-factor must be a finite number of at least 1');
      clockFactor = parsed;
      continue;
    }
    if (option === '--allow-unsafe-clock-factor') {
      if (inline !== undefined) throw new Error('--allow-unsafe-clock-factor takes no value');
      allowUnsafeClockFactor = true;
      continue;
    }
    if (option === '--cell-timeout-ms') {
      const value = inline ?? readValue(argv, index, '--cell-timeout-ms');
      if (inline === undefined) index += 1;
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 120_000) {
        throw new Error('--cell-timeout-ms must be a whole number from 1 to 120000');
      }
      cellTimeoutMs = parsed;
      continue;
    }
    if (option === '--seed') {
      seed = inline ?? readValue(argv, index, '--seed');
      if (inline === undefined) index += 1;
      if (seed.trim() === '') throw new Error('--seed must not be empty');
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(seed)) throw new Error('--seed must use 1 to 128 letters, digits, hyphens or underscores');
      continue;
    }
    if (option === '--force') {
      if (inline !== undefined) throw new Error('--force takes no value');
      force = true;
      continue;
    }
    if (option === '--runs') {
      const value = inline ?? readValue(argv, index, '--runs');
      if (inline === undefined) index += 1;
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_RUNS) {
        throw new Error(`--runs must be a whole number from 1 to ${MAX_RUNS}, got "${value}"`);
      }
      runs = parsed;
      continue;
    }
    if (option === '--out') {
      out = inline ?? readValue(argv, index, '--out');
      if (inline === undefined) index += 1;
      if (out.trim() === '') throw new Error('--out must not be empty');
      continue;
    }
    if (option.startsWith('-')) throw new Error(`unknown option "${argument}"`);
    if (scenario !== null) throw new Error(`only one scenario name is allowed, got "${scenario}" and "${argument}"`);
    scenario = argument;
  }

  if (allowUnsafeClockFactor && clock !== 'dilated') {
    throw new Error('--allow-unsafe-clock-factor requires --clock dilated');
  }
  if (clock === 'dilated' && clockFactor > MAX_CLOCK_FACTOR && !allowUnsafeClockFactor) {
    throw new Error(`--clock-factor ${clockFactor} exceeds measured safe maximum ${MAX_CLOCK_FACTOR}; use a lower factor`);
  }
  return { scenario, target, variant, clock, clockFactor, allowUnsafeClockFactor, cellTimeoutMs, seed, runs, out, force, help };
}

function shellArgument(value: string): string {
  return /\s/.test(value) ? `"${value.replaceAll('"', '\\"')}"` : value;
}

async function usage(): Promise<string> {
  const scenarios = await discoverScenarios();
  const lines = [
    'Usage: npm run measure -- <scenario> [--target <target>] [--variant <name>] [--clock real|dilated] [--clock-factor N] [--cell-timeout-ms N] [--seed <value>] [--runs N] [--out <folder>] [--force]',
    '',
    'Runs one measurement. --target picks the write target for a scenario that uses one;',
    'the default is gateway. Only a scenario that declares the shared stack builds it.',
    '--runs defaults to 100; --out defaults to rd/evaluation/results/.',
    '--clock defaults to real; dilated scales timers for faster measurements.',
    '--clock-factor defaults to 20 and is used by the dilated clock.',
    `--clock-factor above ${MAX_CLOCK_FACTOR} is refused unless --allow-unsafe-clock-factor is passed to test factor behavior.`,
    '--cell-timeout-ms sets an optional wall-clock deadline for each Q1 cell.',
    '--variant names a run with its own configuration; it lands in the result file',
    'name after the target and in the summary. A target may read it: temporal takes',
    '--variant server-crash to stop the dev server in the crash step, not just the worker.',
    'An existing result file stops the run; --force is the explicit way to write over it.',
    '',
    `Targets: ${TARGET_NAMES.join(', ')}`,
    '',
    'Scenarios:',
    ...(scenarios.length === 0 ? ['  (none)'] : scenarios.map((scenario) => `  ${scenario.name}  ${scenario.description}`)),
  ];
  return lines.join('\n');
}

export async function main(argv: readonly string[]): Promise<number> {
  const args = parseArguments(argv);
  if (args.help || args.scenario === null) {
    console.log(await usage());
    return args.help ? 0 : 1;
  }

  // Check the target name before a scenario is loaded and before any process starts.
  const explicitTarget = args.target === undefined ? undefined : parseTargetName(args.target);
  const scenario = await findScenario(args.scenario);
  if (args.clock === 'dilated' && (scenario.name !== 'q1-outbox' || explicitTarget === 'temporal')) {
    throw new Error('--clock dilated currently requires q1-outbox with the gateway target');
  }
  if (!scenario.needs.target && explicitTarget !== undefined) {
    throw new Error(
      `${scenario.name} does not run against a write target, so --target ${explicitTarget} is not allowed`,
    );
  }
  const target = scenario.needs.target ? (explicitTarget ?? DEFAULT_TARGET) : null;
  const seed = args.seed ?? randomUUID();
  const repoRoot = dirname(labRoot);
  const outDir = args.out === undefined ? join(repoRoot, 'rd', 'evaluation', 'results') : resolve(args.out);
  const command = [
    'npm run measure --',
    scenario.name,
    ...(args.target === undefined ? [] : ['--target', shellArgument(args.target)]),
    ...(args.variant === undefined ? [] : ['--variant', shellArgument(args.variant)]),
    ...(args.clock === 'real' ? [] : ['--clock', args.clock]),
    ...(args.clock === 'dilated' ? ['--clock-factor', String(args.clockFactor)] : []),
    ...(args.allowUnsafeClockFactor ? ['--allow-unsafe-clock-factor'] : []),
    ...(args.cellTimeoutMs === null ? [] : ['--cell-timeout-ms', String(args.cellTimeoutMs)]),
    '--seed',
    shellArgument(seed),
    '--runs',
    String(args.runs),
    ...(args.out === undefined ? [] : ['--out', shellArgument(args.out)]),
    ...(args.force ? ['--force'] : []),
  ].join(' ');

  const outcome = await measureScenario(scenario, {
    runs: args.runs,
    target,
    variant: args.variant ?? null,
    force: args.force,
    outDir,
    repoRoot,
    command,
    clockKind: args.clock,
    clockFactor: args.clockFactor,
    clockSeed: seed,
    cellTimeoutMs: args.cellTimeoutMs,
  });

  return outcome.failedCounters.length === 0 && outcome.failedTargets.length === 0 ? 0 : 1;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  const message = error instanceof Error ? (error.stack ?? error.message) : String(error);
  console.error(`[measure] failed: ${message}`);
  process.exitCode = 1;
}
