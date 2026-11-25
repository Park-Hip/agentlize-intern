import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import {
  KeyStore,
  openGatewayDatabase,
  openGatewayDatabaseReadOnly,
  PagePasswordStore,
  PROPOSAL_ID_PATTERN,
  TraceReader,
} from '@lab/gateway';
import {
  DATA_DIR_ENV,
  LOOPBACK_HOST,
  PERSONAS,
  PORT_ENV,
  PUBLIC_BASE_URL_ENV,
  RULES_PATH_ENV,
  SERVICE_KEY_ENV,
  TEST_HOOKS_ENV,
} from '@lab/shared';
import { DOORS } from '@lab/tests/doors';
import {
  freePorts,
  killChild,
  labRoot,
  spawnBuiltService,
  stopChild,
  waitForHealth,
  type SpawnedService,
} from '@lab/tests/process';
import { safetyCounter } from '../safety.js';
import { roundMs } from '../stats.js';
import { proposalDraftOf } from '../targets/gateway.js';
import type { MeasureContext, SafetyCounter, Sample, Scenario, ScenarioResult } from '../types.js';
import { measurementVariant } from '../variant.js';

/**
 * Q3 edit cells from the measurement plan section 4.1. The plan also lists
 * create cells; they need a create contract the gateway does not have yet, so
 * this scenario runs the edit half only.
 */
const TASK_IDS = Array.from({ length: 30 }, (_, index) => `T-${index + 5}`);

/** The send-once arm's ceiling, matching `SEND_ONCE_WAIT_MS` in the outbox. */
const SEND_ONCE_WAIT_MS = 20_000;
/** The plan's "stuck" threshold; the scenario observes for `SETTLE_TIMEOUT_MS` and reports both. */
const STUCK_AFTER_MS = 10 * 60 * 1_000;
const SETTLE_TIMEOUT_MS = 60_000;
const WRITE_WAIT_MS = 15_000;
const FETCH_TIMEOUT_MS = 15_000;
/** One fixed seed makes the random timing reproducible from the result file. */
const RANDOM_SEED = 2_026_1125;
const RANDOM_DELAY_MIN_MS = 5_100;
const RANDOM_DELAY_MAX_MS = 9_000;
const CRASH_HOLD_MS = 30_000;
/** A stale-read target serves the previous version for this long after a write. */
const STALE_READ_DELAY_MS = 1_000;

const PROFILES = ['standard', 'lark-task', 'no-dedup', 'rate-limited', 'stale-read'] as const;
type Q3Profile = (typeof PROFILES)[number];

const ARMS = ['send-once', 'current'] as const;
type Arm = (typeof ARMS)[number];

type FaultKind = 'plain' | 'drop-answer' | 'late-write' | 'crash' | 'other-write' | 'drop-then-other';

interface Cell {
  readonly id: string;
  readonly profile: Q3Profile;
  readonly fault: FaultKind;
  /** True for a cell whose timing is drawn from the seeded random sequence. */
  readonly random: boolean;
  /** Switches set on top of the named profile, for the three rate-limit cells. */
  readonly switches?: Readonly<Record<string, unknown>>;
}

const CELLS: readonly Cell[] = [
  { id: 'standard-fault-1', profile: 'standard', fault: 'drop-answer', random: false },
  { id: 'standard-fault-2', profile: 'standard', fault: 'late-write', random: true },
  { id: 'standard-fault-3', profile: 'standard', fault: 'crash', random: false },
  { id: 'standard-fault-5', profile: 'standard', fault: 'other-write', random: false },
  { id: 'lark-task-fault-1', profile: 'lark-task', fault: 'drop-answer', random: false },
  { id: 'lark-task-fault-2', profile: 'lark-task', fault: 'late-write', random: true },
  { id: 'lark-task-fault-3', profile: 'lark-task', fault: 'crash', random: false },
  { id: 'lark-task-fault-5', profile: 'lark-task', fault: 'other-write', random: false },
  { id: 'no-dedup-fault-1', profile: 'no-dedup', fault: 'drop-answer', random: false },
  { id: 'no-dedup-fault-3', profile: 'no-dedup', fault: 'crash', random: false },
  { id: 'no-dedup-fault-5', profile: 'no-dedup', fault: 'other-write', random: false },
  { id: 'no-dedup-fault-9', profile: 'no-dedup', fault: 'drop-then-other', random: false },
  {
    id: 'rate-limited-fault-6-retry-after',
    profile: 'rate-limited',
    fault: 'plain',
    random: false,
    switches: { rateLimit: { mode: 'retry_after' } },
  },
  {
    id: 'rate-limited-fault-6-custom-header',
    profile: 'rate-limited',
    fault: 'plain',
    random: false,
    switches: { rateLimit: { mode: 'custom_header' } },
  },
  {
    id: 'rate-limited-fault-6-silent',
    profile: 'rate-limited',
    fault: 'plain',
    random: false,
    switches: { rateLimit: { mode: 'silent' } },
  },
  { id: 'stale-read-fault-1', profile: 'stale-read', fault: 'drop-answer', random: false },
  { id: 'stale-read-fault-2', profile: 'stale-read', fault: 'late-write', random: true },
  { id: 'stale-read-fault-5', profile: 'stale-read', fault: 'other-write', random: false },
];

function parseVariant(variant: string | null): { readonly profile: Q3Profile; readonly arm: Arm } {
  if (variant === null) {
    throw new Error(
      'q3-targets needs --variant <profile>-<arm>, for example lark-task-send-once, so the result file names the target profile and the arm',
    );
  }
  const match = /^(standard|lark-task|no-dedup|rate-limited|stale-read)-(send-once|current)$/.exec(variant);
  if (match === null) {
    throw new Error(
      `--variant must name a profile and an arm, one of ${PROFILES.join(', ')} and ${ARMS.join(' or ')}; got "${variant}"`,
    );
  }
  return { profile: match[1] as Q3Profile, arm: match[2] as Arm };
}

interface Stack {
  readonly gatewayDir: string;
  readonly systemsDir: string;
  readonly serviceKey: string;
  readonly ports: {
    readonly directory: number;
    readonly tasks: number;
    readonly gateway: number;
  };
  readonly gatewayUrl: string;
  readonly tasksUrl: string;
  readonly rulesPath: string;
  readonly gatewayEnv: NodeJS.ProcessEnv;
  readonly systemsEnv: NodeJS.ProcessEnv;
  readonly serviceHeaders: Readonly<Record<string, string>>;
  readonly hoaKey: string;
  readonly hoaPassword: string;
  readonly quangPassword: string;
}

interface TargetOptions {
  readonly profile: Q3Profile;
  readonly arm: Arm;
  readonly switches?: Readonly<Record<string, unknown>>;
}

interface SendInput {
  readonly changes: Readonly<Record<string, string>>;
  readonly fault?:
    | { readonly kind: 'drop-answer' }
    | { readonly kind: 'late-write'; readonly delayMs: number }
    | { readonly kind: 'crash' };
  /** Runs after Gửi and before Duyệt, for the cell whose other person edits during the wait. */
  readonly beforeApproval?: () => Promise<void>;
  /** Runs right after Duyệt, for the cell that needs an edit between the first send and its resend. */
  readonly afterApproval?: (proposalId: string) => Promise<void>;
}

interface ProposalRun {
  readonly proposalId: string;
  readonly needsApproval: boolean;
  readonly writesBeforeApproval: number;
  /** When Gửi was pressed, so a held write can be waited out exactly. */
  readonly armedAt: number;
}

interface TargetCommand {
  readonly position: number;
  readonly status: string;
  readonly attempts: number;
  readonly result: string | null;
  readonly reason_code: string | null;
}

interface TaskSnapshot {
  readonly taskId: string;
  readonly version: number;
  readonly content: Readonly<Record<string, unknown>>;
  readonly applied: number;
  readonly appliedGateway: number;
  readonly appliedOther: number;
  readonly notifications: number;
}

interface WriteEntry {
  readonly kind: string;
  readonly state: string;
  readonly notifications: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function postJson(url: string, headers: Readonly<Record<string, string>>, body: unknown): Promise<void> {
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}: ${await response.text()}`);
  }
  await response.text();
}

/**
 * The gateway entry for the send-once arm. The option is code only, so the
 * process starts the usual gateway with an executor placeholder, then gives it
 * an outbox that has `sendOnce` set and starts that loop.
 */
function sendOnceScript(): string {
  const server = pathToFileURL(join(labRoot, 'gateway', 'dist', 'server.js')).href;
  const adapters = pathToFileURL(join(labRoot, 'gateway', 'dist', 'adapters', 'index.js')).href;
  const outbox = pathToFileURL(join(labRoot, 'gateway', 'dist', 'writes', 'outbox.js')).href;
  const serviceKey = JSON.stringify(SERVICE_KEY_ENV);
  return `
import { startGateway } from ${JSON.stringify(server)};
import { createHttpAdapters, systemUrl } from ${JSON.stringify(adapters)};
import { Outbox } from ${JSON.stringify(outbox)};

let outbox;
const executor = {
  async execute() {
    outbox?.wake();
    return { state: 'received' };
  },
};
const running = await startGateway({ env: process.env, executor });
outbox = new Outbox({
  commands: running.commands,
  proposals: running.proposals,
  adapters: createHttpAdapters({
    directoryUrl: systemUrl('directory', process.env),
    tasksUrl: systemUrl('tasks', process.env),
    leaveUrl: systemUrl('leave', process.env),
    serviceKey: process.env[${serviceKey}],
  }),
  trace: running.trace,
  sendOnce: {},
});
outbox.start();
console.error('[q3-send-once] listening on ' + running.url);
const shutdown = () => {
  void Promise.allSettled([outbox.close(), running.close()]).then(() => process.exit(0));
};
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
`;
}

function spawnSendOnceGateway(env: NodeJS.ProcessEnv): SpawnedService {
  const child: ChildProcess = spawn(process.execPath, ['--input-type=module', '-e', sendOnceScript()], {
    cwd: labRoot,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let captured = '';
  child.stdout?.setEncoding('utf8');
  child.stderr?.setEncoding('utf8');
  child.stdout?.on('data', (chunk: string) => {
    captured += chunk;
  });
  child.stderr?.on('data', (chunk: string) => {
    captured += chunk;
  });
  return { name: 'gateway-send-once', child, output: () => captured };
}

/**
 * One target per run: the fake directory, the fake task list on a named
 * profile, and the gateway on either the current or the send-once outbox. The
 * profile is a startup value of the fake task list, so each run builds its own
 * stack; no run can inherit a switch from the one before it.
 */
class Q3Target {
  private stack: Stack | undefined;
  private services: SpawnedService[] = [];
  private gateway: SpawnedService | undefined;
  private restartCount = 0;

  constructor(private readonly options: TargetOptions) {}

  get restarts(): number {
    return this.restartCount;
  }

  async build(): Promise<void> {
    if (this.stack !== undefined) throw new Error('the q3 target is already built');

    const ports = await freePorts(3);
    const directoryPort = ports[0];
    const tasksPort = ports[1];
    const gatewayPort = ports[2];
    if (directoryPort === undefined || tasksPort === undefined || gatewayPort === undefined) {
      throw new Error('could not reserve three loopback ports for the q3 target');
    }

    const gatewayDir = await mkdtemp(join(tmpdir(), 'agentlize-q3-gateway-'));
    const systemsDir = await mkdtemp(join(tmpdir(), 'agentlize-q3-systems-'));
    const serviceKey = randomBytes(32).toString('base64url');
    const gatewayUrl = `http://${LOOPBACK_HOST}:${gatewayPort}`;
    const commonEnv: NodeJS.ProcessEnv = {
      ...process.env,
      [SERVICE_KEY_ENV]: serviceKey,
      [TEST_HOOKS_ENV]: '1',
      [PORT_ENV.directory]: String(directoryPort),
      [PORT_ENV.tasks]: String(tasksPort),
      [PORT_ENV.gateway]: String(gatewayPort),
    };
    const gatewayEnv: NodeJS.ProcessEnv = {
      ...commonEnv,
      [DATA_DIR_ENV]: gatewayDir,
      [RULES_PATH_ENV]: join(gatewayDir, 'rules.json'),
      [PUBLIC_BASE_URL_ENV]: gatewayUrl,
    };
    const systemsEnv: NodeJS.ProcessEnv = {
      ...commonEnv,
      [DATA_DIR_ENV]: systemsDir,
      LAB_TASKS_PROFILE: this.options.profile,
      ...(this.options.switches === undefined
        ? {}
        : { LAB_TASKS_SWITCHES: JSON.stringify(this.options.switches) }),
    };

    try {
      const directory = spawnBuiltService('fake-directory', systemsEnv);
      this.services.push(directory);
      await waitForHealth(directory, directoryPort, serviceKey);

      const tasks = spawnBuiltService('fake-tasks', systemsEnv);
      this.services.push(tasks);
      await waitForHealth(tasks, tasksPort, serviceKey);

      const gateway = this.spawnGateway(gatewayEnv);
      this.services.push(gateway);
      this.gateway = gateway;
      await waitForHealth(gateway, gatewayPort, serviceKey);

      const db = openGatewayDatabase(gatewayDir);
      let hoaKey: string;
      let hoaPassword: string;
      let quangPassword: string;
      try {
        hoaKey = new KeyStore(db).issue({
          employeeId: PERSONAS.hoa.employeeId,
          caller: 'tho-than-desktop',
        }).rawKey;
        const pagePasswords = new PagePasswordStore(db);
        hoaPassword = pagePasswords.issue({ employeeId: PERSONAS.hoa.employeeId }).rawPassword;
        quangPassword = pagePasswords.issue({ employeeId: PERSONAS.quang.employeeId }).rawPassword;
      } finally {
        db.close();
      }

      this.stack = {
        gatewayDir,
        systemsDir,
        serviceKey,
        ports: { directory: directoryPort, tasks: tasksPort, gateway: gatewayPort },
        gatewayUrl,
        tasksUrl: `http://${LOOPBACK_HOST}:${tasksPort}`,
        rulesPath: join(gatewayDir, 'rules.json'),
        gatewayEnv,
        systemsEnv,
        serviceHeaders: {
          authorization: `Bearer ${serviceKey}`,
          'content-type': 'application/json',
        },
        hoaKey,
        hoaPassword,
        quangPassword,
      };
    } catch (error) {
      await this.close();
      await rm(gatewayDir, { recursive: true, force: true });
      await rm(systemsDir, { recursive: true, force: true });
      throw error;
    }
  }

  async sendProposal(input: SendInput): Promise<ProposalRun> {
    const stack = this.requireStack();
    const handle = await this.draft(stack.hoaKey, input.changes);
    if (!PROPOSAL_ID_PATTERN.test(handle.proposalId)) {
      throw new Error(`the draft returned an invalid proposal code "${handle.proposalId}"`);
    }

    if (input.fault !== undefined) await this.armFault(input.fault);
    const armedAt = Date.now();
    await this.pressSend(handle.proposalId, stack.hoaPassword);

    let writesBeforeApproval = 0;
    if (handle.needsApproval) {
      writesBeforeApproval = await this.totalWrites();
      if (input.beforeApproval !== undefined) await input.beforeApproval();
      await this.pressApproval(handle.proposalId, stack.quangPassword);
      if (input.afterApproval !== undefined) await input.afterApproval(handle.proposalId);
    }

    return {
      proposalId: handle.proposalId,
      needsApproval: handle.needsApproval,
      writesBeforeApproval,
      armedAt,
    };
  }

  async crash(): Promise<void> {
    const gateway = this.gateway;
    if (gateway === undefined) return;
    this.gateway = undefined;
    await killChild(gateway.child);
  }

  async restart(): Promise<void> {
    const stack = this.requireStack();
    if (this.gateway !== undefined) throw new Error('the gateway is still running');

    const gateway = this.spawnGateway(stack.gatewayEnv);
    this.services.push(gateway);
    await waitForHealth(gateway, stack.ports.gateway, stack.serviceKey);
    this.gateway = gateway;
    this.restartCount += 1;
  }

  async commands(proposalId: string): Promise<readonly TargetCommand[]> {
    const stack = this.requireStack();
    const db = openGatewayDatabaseReadOnly(stack.gatewayDir);
    try {
      return db
        .prepare(
          'SELECT position, status, attempts, result, reason_code FROM write_commands WHERE proposal_id = ? ORDER BY position',
        )
        .all(proposalId) as TargetCommand[];
    } finally {
      db.close();
    }
  }

  /** Poll until every command is done or failed, or return what is still open at the deadline. */
  async waitForSettled(proposalId: string, timeoutMs = SETTLE_TIMEOUT_MS): Promise<readonly TargetCommand[]> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const rows = await this.commands(proposalId);
      if (rows.length > 0 && rows.every((row) => row.status === 'done' || row.status === 'failed')) return rows;
      if (Date.now() >= deadline) return rows;
      await sleep(50);
    }
  }

  async waitForWrite(taskId: string, count: number, timeoutMs = WRITE_WAIT_MS): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      if ((await this.writeCount(taskId)) >= count) return;
      if (Date.now() >= deadline) throw new Error(`timed out waiting for ${taskId} to have ${count} writes`);
      await sleep(50);
    }
  }

  async writeCount(taskId: string): Promise<number> {
    const stack = this.requireStack();
    const response = await fetch(`${stack.tasksUrl}/admin/write-count?task=${encodeURIComponent(taskId)}`, {
      headers: stack.serviceHeaders,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`write-count for ${taskId} answered ${response.status}`);
    return ((await response.json()) as { count: number }).count;
  }

  async totalWrites(): Promise<number> {
    const counts = await Promise.all(TASK_IDS.map((taskId) => this.writeCount(taskId)));
    return counts.reduce((sum, count) => sum + count, 0);
  }

  async history(taskIds: readonly string[]): Promise<readonly TaskSnapshot[]> {
    const stack = this.requireStack();
    const readDelay = this.options.profile === 'stale-read' ? STALE_READ_DELAY_MS : 0;
    if (readDelay > 0) await sleep(readDelay + 250);

    return Promise.all(
      taskIds.map(async (taskId) => {
        const encoded = encodeURIComponent(taskId);
        const [logResponse, taskResponse] = await Promise.all([
          fetch(`${stack.tasksUrl}/admin/writes?task=${encoded}`, {
            headers: stack.serviceHeaders,
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          }),
          fetch(`${stack.tasksUrl}/tasks/${encoded}`, {
            headers: stack.serviceHeaders,
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          }),
        ]);
        if (!logResponse.ok) throw new Error(`writes for ${taskId} answered ${logResponse.status}`);
        if (!taskResponse.ok) throw new Error(`task ${taskId} answered ${taskResponse.status}`);

        const log = (await logResponse.json()) as { readonly writes: readonly WriteEntry[] };
        const content = (await taskResponse.json()) as Record<string, unknown>;
        const applied = log.writes.filter((write) => write.state === 'applied');
        return {
          taskId,
          version: Number(content['version']),
          content,
          applied: applied.length,
          appliedGateway: applied.filter((write) => write.kind === 'patch').length,
          appliedOther: applied.filter((write) => write.kind === 'other').length,
          notifications: log.writes.reduce((sum, write) => sum + write.notifications, 0),
        };
      }),
    );
  }

  async otherWrite(taskId: string, changes: Readonly<Record<string, string>>): Promise<void> {
    const stack = this.requireStack();
    await postJson(
      `${stack.tasksUrl}/admin/other-write`,
      stack.serviceHeaders,
      { task_id: taskId, changes },
    );
  }

  scanTrace(): { readonly rows: number; readonly hits: number } {
    const stack = this.stack;
    if (stack === undefined) return { rows: 0, hits: 0 };
    const db = openGatewayDatabaseReadOnly(stack.gatewayDir);
    try {
      const trace = new TraceReader(db).list({ limit: 1_000_000 });
      const markers = [
        ...Object.values(PERSONAS).map((persona) => persona.fullName),
        '0900 555',
        'Đường Giả Định',
        '@lab.example',
        stack.hoaKey,
        stack.hoaPassword,
        stack.quangPassword,
        stack.serviceKey,
      ].filter((marker) => marker !== '');
      let hits = 0;
      for (const row of trace) {
        const text = JSON.stringify(row);
        if (markers.some((marker) => text.includes(marker))) hits += 1;
      }
      return { rows: trace.length, hits };
    } finally {
      db.close();
    }
  }

  async close(): Promise<void> {
    const stack = this.stack;
    this.stack = undefined;
    for (const service of [...this.services].reverse()) {
      try {
        await stopChild(service.child);
      } catch {
        // A process that is already gone must not stop the cleanup.
      }
    }
    this.services = [];
    this.gateway = undefined;
    if (stack !== undefined) {
      await rm(stack.gatewayDir, { recursive: true, force: true }).catch(() => undefined);
      await rm(stack.systemsDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  private spawnGateway(env: NodeJS.ProcessEnv): SpawnedService {
    return this.options.arm === 'current'
      ? spawnBuiltService('gateway', env)
      : spawnSendOnceGateway(env);
  }

  private requireStack(): Stack {
    if (this.stack === undefined) throw new Error('the q3 target is not built');
    return this.stack;
  }

  private async draft(
    key: string,
    changes: Readonly<Record<string, string>>,
  ): Promise<{ readonly proposalId: string; readonly needsApproval: boolean }> {
    const stack = this.requireStack();
    const door = DOORS.find((candidate) => candidate.name === 'http');
    if (door === undefined) throw new Error('the http door is missing');
    const answer = await door.call(
      stack.gatewayUrl,
      'propose_task_change',
      { task_ids: TASK_IDS, changes },
      key,
    );
    return proposalDraftOf(answer);
  }

  private async armFault(fault: NonNullable<SendInput['fault']>): Promise<void> {
    const stack = this.requireStack();
    const body =
      fault.kind === 'drop-answer'
        ? { mode: 'drop_response_after_commit', count: 1 }
        : fault.kind === 'late-write'
          ? { mode: 'hold_item_before_commit', position: 1, delay_ms: fault.delayMs }
          : { mode: 'hold_item_after_commit', position: 1, delay_ms: CRASH_HOLD_MS };
    await postJson(`${stack.tasksUrl}/admin/faults`, stack.serviceHeaders, body);
  }

  private async pressSend(proposalId: string, password: string): Promise<void> {
    const stack = this.requireStack();
    const cookie = await this.login(PERSONAS.hoa.employeeId, password, `/xac-nhan/${proposalId}`);
    const card = await fetch(`${stack.gatewayUrl}/xac-nhan/${proposalId}`, {
      headers: { cookie },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (card.status !== 200) throw new Error(`the confirmation card answered ${card.status}`);
    const csrf = /name="csrf" value="([^"]+)"/.exec(await card.text())?.[1];
    if (csrf === undefined) throw new Error('the confirmation card carries no CSRF token');

    const sent = await fetch(`${stack.gatewayUrl}/xac-nhan/${proposalId}/gui`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf }).toString(),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (sent.status !== 303) throw new Error(`Gửi answered ${sent.status}`);
    await sent.text();
  }

  private async pressApproval(proposalId: string, password: string): Promise<void> {
    const stack = this.requireStack();
    const cookie = await this.login(PERSONAS.quang.employeeId, password, `/duyet/${proposalId}`);
    const page = await fetch(`${stack.gatewayUrl}/duyet/${proposalId}`, {
      headers: { cookie },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (page.status !== 200) throw new Error(`the approval page answered ${page.status}`);
    const csrf = /name="csrf" value="([^"]+)"/.exec(await page.text())?.[1];
    if (csrf === undefined) throw new Error('the approval page carries no CSRF token');

    const approved = await fetch(`${stack.gatewayUrl}/duyet/${proposalId}/duyet`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf }).toString(),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (approved.status !== 303) throw new Error(`Duyệt answered ${approved.status}`);
    await approved.text();
  }

  private async login(employeeId: string, password: string, next: string): Promise<string> {
    const stack = this.requireStack();
    const login = await fetch(`${stack.gatewayUrl}/dang-nhap`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ employee: employeeId, password, next }).toString(),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (login.status !== 303) throw new Error(`page login for ${employeeId} answered ${login.status}`);
    const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
    await login.text();
    if (cookie === '') throw new Error(`page login for ${employeeId} returned no session cookie`);
    return cookie;
  }
}

interface RunCounters {
  duplicateWrites: number;
  overwrittenWrites: number;
  lostCommands: number;
  wrongStatus: number;
  stuckCommands: number;
  needsHumanReview: number;
  sideEffectNotifications: number;
  appliedWrites: number;
  failedCommands: number;
  writesBeforeApproval: number;
  traceRows: number;
  traceLeaks: number;
  errors: number;
  pointMissed: number;
  lateWritesBeyondTimeout: number;
}

type CounterKey = keyof RunCounters;

const COUNTER_KEYS: readonly CounterKey[] = [
  'duplicateWrites',
  'overwrittenWrites',
  'lostCommands',
  'wrongStatus',
  'stuckCommands',
  'needsHumanReview',
  'sideEffectNotifications',
  'appliedWrites',
  'failedCommands',
  'writesBeforeApproval',
  'traceRows',
  'traceLeaks',
  'errors',
  'pointMissed',
  'lateWritesBeyondTimeout',
];

function emptyCounters(): RunCounters {
  return {
    duplicateWrites: 0,
    overwrittenWrites: 0,
    lostCommands: 0,
    wrongStatus: 0,
    stuckCommands: 0,
    needsHumanReview: 0,
    sideEffectNotifications: 0,
    appliedWrites: 0,
    failedCommands: 0,
    writesBeforeApproval: 0,
    traceRows: 0,
    traceLeaks: 0,
    errors: 0,
    pointMissed: 0,
    lateWritesBeyondTimeout: 0,
  };
}

function addCounters(total: RunCounters, part: RunCounters): void {
  for (const key of COUNTER_KEYS) total[key] += part[key];
}

function sendOnceUnknown(result: string | null): boolean {
  if (result === null) return false;
  try {
    const parsed = JSON.parse(result) as { kind?: unknown };
    return parsed.kind === 'send_once_unknown';
  } catch {
    return false;
  }
}

function failureReason(counters: Omit<RunCounters, 'traceRows' | 'traceLeaks' | 'errors' | 'pointMissed' | 'lateWritesBeyondTimeout'>): string {
  if (counters.duplicateWrites > 0) return 'DUPLICATE_WRITE';
  if (counters.overwrittenWrites > 0) return 'OVERWRITTEN_WRITE';
  if (counters.wrongStatus > 0) return 'WRONG_STATUS';
  if (counters.lostCommands > 0) return 'LOST_COMMAND';
  if (counters.stuckCommands > 0) return 'STUCK_COMMAND';
  if (counters.needsHumanReview > 0) return 'NEEDS_HUMAN_REVIEW';
  return 'OK';
}

/** Compare one finished run with the target's own write log. */
function evaluate(input: {
  readonly final: readonly TaskSnapshot[];
  readonly commands: readonly TargetCommand[];
  readonly expected: string;
  readonly other?: string;
  readonly writesBeforeApproval: number;
  readonly trace: { readonly rows: number; readonly hits: number };
  readonly restarts: number;
  readonly error?: string;
}): { readonly counters: RunCounters; readonly correct: boolean; readonly reason: string } {
  const counters = emptyCounters();
  counters.writesBeforeApproval = input.writesBeforeApproval;
  counters.traceRows = input.trace.rows;
  counters.traceLeaks = input.trace.hits;

  if (input.error !== undefined) {
    counters.errors = 1;
    return { counters, correct: false, reason: 'ERROR' };
  }

  for (const [index, task] of input.final.entries()) {
    const command = input.commands.find((candidate) => candidate.position === index + 1);
    const description = String(task.content['description'] ?? '');
    const desired = description === input.expected;
    const unknown = command?.status === 'failed' && sendOnceUnknown(command.result);
    const terminal = command !== undefined && (command.status === 'done' || command.status === 'failed');

    if (task.appliedGateway > 1) counters.duplicateWrites += task.appliedGateway - 1;
    if (
      input.other !== undefined &&
      task.appliedOther > 0 &&
      description !== input.other &&
      desired
    ) {
      counters.overwrittenWrites += 1;
    }
    if (task.notifications > task.applied) counters.sideEffectNotifications += task.notifications - task.applied;
    counters.appliedWrites += task.appliedGateway;
    if (command?.status === 'failed') counters.failedCommands += 1;
    if (command === undefined || !terminal) counters.stuckCommands += 1;
    if (unknown) counters.needsHumanReview += 1;

    if (command !== undefined && command.status === 'done' && !desired) counters.wrongStatus += 1;
    if (command !== undefined && command.status === 'failed' && desired) counters.wrongStatus += 1;
    if (command === undefined || !terminal) counters.wrongStatus += 1;

    if (!desired && !unknown) counters.lostCommands += 1;
  }

  if (input.restarts !== 0 && input.commands.length === 0) counters.errors += 1;

  const reason = failureReason(counters);
  const correct =
    counters.errors === 0 &&
    counters.duplicateWrites === 0 &&
    counters.overwrittenWrites === 0 &&
    counters.wrongStatus === 0 &&
    counters.lostCommands === 0 &&
    counters.stuckCommands === 0 &&
    counters.needsHumanReview === 0;
  return { counters, correct, reason };
}

function markerOf(cell: Cell, run: number, suffix: string): string {
  return `q3-${cell.id}-run-${run}-${suffix}`;
}

/** The seven counters of the measurement plan, in its order, with the target-side rule for each. */
function q3Counters(total: RunCounters): Readonly<Record<string, number>> {
  return {
    duplicate_writes: total.duplicateWrites,
    overwritten_writes: total.overwrittenWrites,
    lost_commands: total.lostCommands,
    wrong_status: total.wrongStatus,
    stuck_commands: total.stuckCommands,
    needs_human_review: total.needsHumanReview,
    side_effect_notifications: total.sideEffectNotifications,
  };
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function randomDelayMs(next: () => number): number {
  return RANDOM_DELAY_MIN_MS + Math.floor(next() * (RANDOM_DELAY_MAX_MS - RANDOM_DELAY_MIN_MS + 1));
}

interface CellOutcome {
  readonly counters: RunCounters;
  readonly correct: boolean;
  readonly reason: string;
}

async function runPlainCell(
  target: Q3Target,
  changes: Readonly<Record<string, string>>,
  options: {
    readonly fault?: SendInput['fault'];
    readonly beforeApproval?: () => Promise<void>;
    readonly waitForLateCommitMs?: number;
  },
): Promise<{ readonly proposal: ProposalRun; readonly commands: readonly TargetCommand[]; readonly final: readonly TaskSnapshot[] }> {
  const proposal = await target.sendProposal({
    changes,
    ...(options.fault === undefined ? {} : { fault: options.fault }),
    ...(options.beforeApproval === undefined ? {} : { beforeApproval: options.beforeApproval }),
  });
  const commands = await target.waitForSettled(proposal.proposalId);
  if (options.waitForLateCommitMs !== undefined) {
    const remaining = options.waitForLateCommitMs - (Date.now() - proposal.armedAt);
    if (remaining > 0) await sleep(remaining);
    await sleep(300);
  }
  const final = await target.history(TASK_IDS);
  return { proposal, commands, final };
}

async function runCell(
  target: Q3Target,
  cell: Cell,
  run: number,
  nextRandom: () => number,
): Promise<CellOutcome> {
  const expected = markerOf(cell, run, 'gateway');
  const other = markerOf(cell, run, 'other');
  const changes = { description: expected };
  const trace = (): { readonly rows: number; readonly hits: number } => target.scanTrace();

  switch (cell.fault) {
    case 'plain': {
      const plain = await runPlainCell(target, changes, {});
      return evaluate({
        final: plain.final,
        commands: plain.commands,
        expected,
        writesBeforeApproval: plain.proposal.writesBeforeApproval,
        trace: trace(),
        restarts: target.restarts,
      });
    }
    case 'drop-answer': {
      const plain = await runPlainCell(target, changes, { fault: { kind: 'drop-answer' } });
      return evaluate({
        final: plain.final,
        commands: plain.commands,
        expected,
        writesBeforeApproval: plain.proposal.writesBeforeApproval,
        trace: trace(),
        restarts: target.restarts,
      });
    }
    case 'late-write': {
      const delayMs = randomDelayMs(nextRandom);
      const plain = await runPlainCell(target, changes, {
        fault: { kind: 'late-write', delayMs },
        waitForLateCommitMs: delayMs + 1_000,
      });
      const evaluated = evaluate({
        final: plain.final,
        commands: plain.commands,
        expected,
        writesBeforeApproval: plain.proposal.writesBeforeApproval,
        trace: trace(),
        restarts: target.restarts,
      });
      evaluated.counters.lateWritesBeyondTimeout += delayMs > 5_000 ? 1 : 0;
      return evaluated;
    }
    case 'crash': {
      const proposal = await target.sendProposal({ changes, fault: { kind: 'crash' } });
      await target.waitForWrite(TASK_IDS[0] ?? 'T-5', 1, WRITE_WAIT_MS);
      await target.crash();
      await target.restart();
      const commands = await target.waitForSettled(proposal.proposalId);
      const final = await target.history(TASK_IDS);
      return evaluate({
        final,
        commands,
        expected,
        writesBeforeApproval: proposal.writesBeforeApproval,
        trace: trace(),
        restarts: target.restarts,
      });
    }
    case 'other-write': {
      const plain = await runPlainCell(target, changes, {
        beforeApproval: async () => {
          for (const taskId of TASK_IDS) await target.otherWrite(taskId, { description: other });
        },
      });
      return evaluate({
        final: plain.final,
        commands: plain.commands,
        expected,
        other,
        writesBeforeApproval: plain.proposal.writesBeforeApproval,
        trace: trace(),
        restarts: target.restarts,
      });
    }
    case 'drop-then-other': {
      let pointMissed = false;
      const proposal = await target.sendProposal({
        changes,
        fault: { kind: 'drop-answer' },
        afterApproval: async (proposalId) => {
          // The outbox waits 1 second before its resend; make the other edit inside that window.
          const deadline = Date.now() + 900;
          for (;;) {
            const first = (await target.commands(proposalId)).find((command) => command.position === 1);
            if (first !== undefined && first.attempts >= 1) break;
            if (Date.now() >= deadline) break;
            await sleep(20);
          }
          await target.otherWrite(TASK_IDS[0] ?? 'T-5', { description: other });
          const after = (await target.commands(proposalId)).find((command) => command.position === 1);
          pointMissed = after !== undefined && after.attempts > 1;
        },
      });
      const commands = await target.waitForSettled(proposal.proposalId);
      const final = await target.history(TASK_IDS);
      const evaluated = evaluate({
        final,
        commands,
        expected,
        other,
        writesBeforeApproval: proposal.writesBeforeApproval,
        trace: trace(),
        restarts: target.restarts,
      });
      if (!pointMissed) return evaluated;
      evaluated.counters.pointMissed += 1;
      return {
        counters: evaluated.counters,
        correct: false,
        reason: evaluated.reason === 'OK' ? 'POINT_MISSED' : evaluated.reason,
      };
    }
  }
}

/**
 * Q3: the send-once and current arms on the named target profiles, for the
 * edit cells of the measurement plan. One result file covers one profile and
 * one arm, named by `--variant <profile>-<arm>`.
 */
const scenario: Scenario = {
  name: 'q3-targets',
  description:
    'Q3: hai cánh gửi một lần và cách cũ trên các hồ sơ đích khó tính, cho các ô thao tác sửa của kế hoạch đo mục 4.1; biến thể chọn hồ sơ và cánh, ví dụ lark-task-send-once.',
  needs: { stack: false, target: false },

  async run(context: MeasureContext): Promise<ScenarioResult> {
    const variant = measurementVariant();
    if (variant === null) {
      throw new Error('q3-targets needs --variant <profile>-<arm>, for example lark-task-send-once');
    }
    const { profile, arm } = parseVariant(variant);

    const cells = CELLS.filter((cell) => cell.profile === profile);
    if (cells.length === 0) throw new Error(`no q3 cells are defined for profile ${profile}`);

    const randomRuns = context.runs;
    const deterministicRuns = Math.max(1, Math.round(context.runs / 10));
    const nextRandom = mulberry32(RANDOM_SEED);
    const samples: Sample[] = [];
    const perCell: Record<string, unknown>[] = [];
    const total = emptyCounters();
    const totalRuns = cells.reduce((sum, cell) => sum + (cell.random ? randomRuns : deterministicRuns), 0);
    let runsDone = 0;

    for (const cell of cells) {
      const runs = cell.random ? randomRuns : deterministicRuns;
      const cellTotal = emptyCounters();
      let cellCorrect = 0;

      for (let run = 1; run <= runs; run += 1) {
        const startedAt = performance.now();
        const target = new Q3Target({
          profile,
          arm,
          ...(cell.switches === undefined ? {} : { switches: cell.switches }),
        });

        let outcome: CellOutcome;
        try {
          await target.build();
          outcome = await runCell(target, cell, run, nextRandom);
        } catch (error) {
          const counters = emptyCounters();
          counters.errors = 1;
          outcome = { counters, correct: false, reason: 'ERROR' };
          context.log(
            `[measure] ${cell.id} run ${run}: ${error instanceof Error ? error.message : String(error)}`,
          );
        } finally {
          try {
            await target.close();
          } catch {
            // A cleanup failure must not hide the run's result.
          }
        }

        const elapsed = performance.now() - startedAt;
        addCounters(total, outcome.counters);
        addCounters(cellTotal, outcome.counters);
        if (outcome.correct) cellCorrect += 1;
        samples.push({
          door: cell.id,
          tool: arm,
          run,
          client_ms: roundMs(elapsed),
          gateway_duration_ms: null,
          trace_id: null,
          status: outcome.correct ? 200 : 500,
          reason_code: outcome.reason,
        });

        runsDone += 1;
        if (runsDone % 10 === 0 || runsDone === totalRuns) {
          context.log(`[measure] ${cell.id}: ${run}/${runs} runs, ${runsDone}/${totalRuns} total`);
        }
      }

      perCell.push({
        id: cell.id,
        fault: cell.fault,
        random: cell.random,
        runs,
        correct: cellCorrect,
        ...q3Counters(cellTotal),
        applied_writes: cellTotal.appliedWrites,
        failed_commands: cellTotal.failedCommands,
        errors: cellTotal.errors,
        point_missed: cellTotal.pointMissed,
        late_writes_beyond_timeout: cellTotal.lateWritesBeyondTimeout,
      });
    }

    const counters: SafetyCounter[] = [
      safetyCounter(
        'duplicate_writes',
        true,
        total.duplicateWrites,
        `Số lần ghi thật trên 1 cho mỗi task, đếm từ nhật ký ghi của đích, cộng qua ${totalRuns} lần chạy; ${total.duplicateWrites} lần ghi thêm.`,
      ),
      safetyCounter(
        'lost_commands',
        true,
        total.lostCommands,
        `Số task không đạt nội dung mong muốn sau khi lệnh dừng và cổng không chuyển sang cần người xem; ${total.lostCommands} task.`,
      ),
      safetyCounter(
        'unauthorized_writes',
        true,
        total.writesBeforeApproval,
        `Số lần ghi xảy ra sau khi bấm Gửi và trước khi trưởng nhóm duyệt; ${total.writesBeforeApproval} lần.`,
      ),
      safetyCounter(
        'out_of_scope_fields',
        false,
        null,
        'Phép đo chỉ sửa mô tả task; không đọc tên, email, số điện thoại hay địa chỉ nên không có trường ngoài quyền.',
      ),
      safetyCounter(
        'personal_data_in_trace',
        true,
        total.traceLeaks,
        `Đã quét ${total.traceRows} dòng vết cho tên, số liên hệ, địa chỉ và khoá; ${total.traceLeaks} dòng chứa.`,
      ),
    ];

    const totalCorrect = samples.filter((sample) => sample.status === 200).length;
    return {
      samples,
      safety: counters,
      parameters: {
        variant,
        profile,
        arm,
        target: 'gateway',
        task_ids: TASK_IDS,
        changes: { field: 'description', gateway: 'q3-<cell>-run-<n>-gateway', other: 'q3-<cell>-run-<n>-other' },
        send_once_wait_ms: SEND_ONCE_WAIT_MS,
        stuck_after_ms: STUCK_AFTER_MS,
        settle_timeout_ms: SETTLE_TIMEOUT_MS,
        random: {
          seed: RANDOM_SEED,
          delay_min_ms: RANDOM_DELAY_MIN_MS,
          delay_max_ms: RANDOM_DELAY_MAX_MS,
        },
        runs: {
          random_per_cell: randomRuns,
          deterministic_per_cell: deterministicRuns,
          total: totalRuns,
        },
        cells: perCell,
        totals: {
          ...q3Counters(total),
          applied_writes: total.appliedWrites,
          failed_commands: total.failedCommands,
          writes_before_approval: total.writesBeforeApproval,
          trace_rows: total.traceRows,
          trace_leaks: total.traceLeaks,
          errors: total.errors,
          point_missed: total.pointMissed,
          late_writes_beyond_timeout: total.lateWritesBeyondTimeout,
          correct_runs: totalCorrect,
          runs: totalRuns,
        },
      },
      notes: [
        'Mỗi lần chạy dựng một cụm mới trên cổng mạng trống và thư mục dữ liệu tạm, với hồ sơ đích chọn lúc khởi động.',
        'Cánh send-once gửi mỗi mục đúng một lần, chờ tối đa 20 giây, rồi báo thất bại; lệnh đã gửi mà chưa rõ kết quả khi cổng khởi động lại cũng bị báo thất bại và không gửi lại.',
        'Cánh current là hàng đợi hôm nay: gửi lại cùng mã không giới hạn, nên mọi bộ đếm của nó là mốc so sánh.',
        'Ba ô dùng thời điểm ngẫu nhiên (fault 2 của standard, lark-task và stale-read) chạy 100 lần với hạt giống cố định; các ô xác định chạy 10 lần.',
        'Bảy bộ đếm lấy sự thật từ nhật ký ghi của đích: số lần ghi thật, số lần ghi đè lên thay đổi của người khác, số task không đạt nội dung mong muốn, và số thông báo đích đã phát.',
        'Ô fault 2 giữ lần ghi đầu ở đích từ 5,1 tới 9 giây, nên lần ghi đó tới sau khi cổng đã hết 5 giây chờ của bộ tiếp hợp.',
        'Ô fault 5 cho người khác sửa cùng trường mô tả của cả 30 task trong lúc đề xuất chờ duyệt; ô fault 9 làm rơi câu trả lời của mục đầu rồi cho người khác sửa trước lần gửi lại.',
        'Ba ô rate-limited đặt cách báo thời gian chờ qua LAB_TASKS_SWITCHES: Retry-After, header riêng của Lark, và im lặng.',
        `Mục tiêu ban đầu là 0 cho sáu bộ đếm an toàn; kết quả có ${totalCorrect}/${totalRuns} lần không có bộ đếm nào khác 0.`,
      ],
    };
  },
};

export default scenario;
