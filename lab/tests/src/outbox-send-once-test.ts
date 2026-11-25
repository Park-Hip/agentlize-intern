import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test, { type TestContext } from 'node:test';
import { openGatewayDatabaseReadOnly } from '@lab/gateway';
import {
  DATA_DIR_ENV,
  PORT_ENV,
  RULES_PATH_ENV,
  SERVICE_KEY_ENV,
  TEST_HOOKS_ENV,
} from '@lab/shared';
import { keyOf, pagePasswordOf, runCli } from './cli.js';
import {
  freePorts,
  killChild,
  labRoot,
  spawnBuiltService,
  stopChild,
  waitForHealth,
  type SpawnedService,
} from './process.js';

const TASK = 'T-5';
const CHANGE = { description: 'Q3 send-once test' } as const;
const DEFAULT_RULES = join(labRoot, 'gateway', 'policy', 'rules.json');

interface Browser {
  readonly cookie: string;
  readonly csrf: string;
}

interface Lab {
  readonly base: string;
  readonly tasksUrl: string;
  readonly serviceHeaders: Readonly<Record<string, string>>;
  readonly env: NodeJS.ProcessEnv;
  readonly dataDir: string;
  readonly gatewayPort: number;
  readonly serviceKey: string;
  readonly quangKey: string;
  readonly quangPagePassword: string;
  readonly sendOnce: boolean;
  readonly gateway: SpawnedService;
  /** A gateway started later is closed by the test cleanup too. */
  track(service: SpawnedService): SpawnedService;
}

interface CommandRow {
  readonly position: number;
  readonly status: string;
  readonly attempts: number;
  readonly result: string | null;
  readonly reason_code: string | null;
}

async function eventually<T>(what: string, read: () => Promise<T | undefined>, timeoutMs = 30_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await read();
    if (value !== undefined) return value;
    await new Promise((resolveSleep) => setTimeout(resolveSleep, 50));
  }
  throw new Error(`timed out waiting for ${what}`);
}

/**
 * The gateway entry for the send-once arm. The option is code only, so the
 * process is started with a small module that builds the usual gateway, then
 * gives it an outbox with `sendOnce` in place of the default one.
 */
function sendOnceScript(): string {
  const server = pathToFileURL(join(labRoot, 'gateway', 'dist', 'server.js')).href;
  const adapters = pathToFileURL(join(labRoot, 'gateway', 'dist', 'adapters', 'index.js')).href;
  const outbox = pathToFileURL(join(labRoot, 'gateway', 'dist', 'writes', 'outbox.js')).href;
  const serviceKey = JSON.stringify(SERVICE_KEY_ENV);
  return `
import { startGateway } from ${JSON.stringify(server)};
import { createHttpAdapters, systemUrl } from ${JSON.stringify(adapters)};
import { Outbox, SEND_ONCE_WAIT_MS } from ${JSON.stringify(outbox)};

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
console.error('[q3-send-once] listening on ' + running.url + ', wait ' + SEND_ONCE_WAIT_MS + ' ms');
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

/** Start two fake systems and a gateway on free ports, with one key and one page password for anh Quang. */
async function startLab(t: TestContext, options: { readonly sendOnce: boolean }): Promise<Lab> {
  const serviceKey = randomBytes(32).toString('base64url');
  const dataDir = await mkdtemp(join(tmpdir(), 'agentlize-lab-send-once-'));
  const rulesDir = await mkdtemp(join(tmpdir(), 'agentlize-lab-send-once-rules-'));
  const rulesPath = join(rulesDir, 'rules.json');
  await copyFile(DEFAULT_RULES, rulesPath);

  const [directoryPort, tasksPort, gatewayPort] = await freePorts(3);
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    [SERVICE_KEY_ENV]: serviceKey,
    [DATA_DIR_ENV]: dataDir,
    [RULES_PATH_ENV]: rulesPath,
    [TEST_HOOKS_ENV]: '1',
    [PORT_ENV.directory]: String(directoryPort),
    [PORT_ENV.tasks]: String(tasksPort),
    [PORT_ENV.gateway]: String(gatewayPort),
  };

  const started: SpawnedService[] = [];
  const track = (service: SpawnedService): SpawnedService => {
    started.push(service);
    return service;
  };

  t.after(async () => {
    for (const service of [...started].reverse()) await stopChild(service.child);
    await rm(dataDir, { recursive: true, force: true });
    await rm(rulesDir, { recursive: true, force: true });
  });

  const directory = track(spawnBuiltService('fake-directory', env));
  const tasks = track(spawnBuiltService('fake-tasks', env));
  await waitForHealth(directory, directoryPort ?? 0, serviceKey);
  await waitForHealth(tasks, tasksPort ?? 0, serviceKey);

  const gateway = track(
    options.sendOnce ? spawnSendOnceGateway(env) : spawnBuiltService('gateway', env),
  );
  await waitForHealth(gateway, gatewayPort ?? 0, serviceKey);

  const keys = runCli('seed-keys-main.js', [], env);

  return {
    base: `http://127.0.0.1:${gatewayPort}`,
    tasksUrl: `http://127.0.0.1:${tasksPort}`,
    serviceHeaders: { authorization: `Bearer ${serviceKey}`, 'content-type': 'application/json' },
    env,
    dataDir,
    gatewayPort: gatewayPort ?? 0,
    serviceKey,
    quangKey: keyOf(keys, 'quang').key,
    quangPagePassword: pagePasswordOf(keys, 'quang').password,
    sendOnce: options.sendOnce,
    gateway,
    track,
  };
}

/** Start the gateway again on the same port and data, the way a person starts it after a crash. */
async function restartGateway(lab: Lab): Promise<SpawnedService> {
  const gateway = lab.track(
    lab.sendOnce ? spawnSendOnceGateway(lab.env) : spawnBuiltService('gateway', lab.env),
  );
  await waitForHealth(gateway, lab.gatewayPort, lab.serviceKey);
  return gateway;
}

async function signIn(base: string, employee: string, password: string, proposalId: string): Promise<Browser> {
  const login = await fetch(`${base}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee, password, next: `/xac-nhan/${proposalId}` }).toString(),
  });
  assert.equal(login.status, 303);
  const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  const card = await fetch(`${base}/xac-nhan/${proposalId}`, { headers: { cookie } });
  assert.equal(card.status, 200);
  const csrf = /name="csrf" value="([^"]+)"/.exec(await card.text())?.[1];
  assert.ok(csrf !== undefined, 'the card carries a CSRF token');
  return { cookie, csrf };
}

function press(base: string, proposalId: string, browser: Browser): Promise<Response> {
  return fetch(`${base}/xac-nhan/${proposalId}/gui`, {
    method: 'POST',
    redirect: 'manual',
    headers: { cookie: browser.cookie, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ csrf: browser.csrf }).toString(),
  });
}

async function draftOne(lab: Lab): Promise<{ id: string; browser: Browser }> {
  const answer = await fetch(`${lab.base}/v1/tools/propose_task_change`, {
    method: 'POST',
    headers: { ...lab.serviceHeaders, authorization: `Bearer ${lab.quangKey}` },
    body: JSON.stringify({ task_ids: [TASK], changes: CHANGE }),
  });
  const body = (await answer.json()) as { text: string; reason_code: string | null };
  assert.equal(answer.status, 200, body.text);
  assert.equal(body.reason_code, null, body.text);
  const link = body.text.split('\n').find((line) => /\/xac-nhan\/dx-[0-9a-f]{16}$/.test(line));
  assert.ok(link !== undefined, `the answer has a confirmation link: ${body.text}`);
  const id = link.slice(link.lastIndexOf('/') + 1);
  return { id, browser: await signIn(lab.base, 'NV-01', lab.quangPagePassword, id) };
}

async function writeCount(lab: Lab, taskId: string): Promise<number> {
  const response = await fetch(`${lab.tasksUrl}/admin/write-count?task=${taskId}`, { headers: lab.serviceHeaders });
  assert.equal(response.status, 200);
  return ((await response.json()) as { count: number }).count;
}

async function armFault(lab: Lab, body: Readonly<Record<string, unknown>>): Promise<void> {
  const response = await fetch(`${lab.tasksUrl}/admin/faults`, {
    method: 'POST',
    headers: lab.serviceHeaders,
    body: JSON.stringify(body),
  });
  assert.equal(response.status, 200, await response.text());
}

function commandsOf(lab: Lab, proposalId: string): readonly CommandRow[] {
  const db = openGatewayDatabaseReadOnly(lab.dataDir);
  try {
    return db
      .prepare('SELECT position, status, attempts, result, reason_code FROM write_commands WHERE proposal_id = ? ORDER BY position')
      .all(proposalId) as CommandRow[];
  } finally {
    db.close();
  }
}

async function waitForCommand(
  lab: Lab,
  proposalId: string,
  wanted: (command: CommandRow) => boolean,
  timeoutMs = 30_000,
): Promise<CommandRow> {
  return eventually(
    `command of ${proposalId} to match`,
    async () => commandsOf(lab, proposalId).find(wanted),
    timeoutMs,
  );
}

test('send-once: a dropped answer fails the item, the target wrote once, and nothing is sent again', async (t) => {
  const lab = await startLab(t, { sendOnce: true });
  await armFault(lab, { mode: 'drop_response_after_commit', count: 1 });

  const { id, browser } = await draftOne(lab);
  const pressed = await press(lab.base, id, browser);
  assert.equal(pressed.status, 303);

  const command = await waitForCommand(lab, id, (candidate) => candidate.status === 'failed');
  assert.equal(command.attempts, 1, 'the command was sent once');
  assert.equal(command.reason_code, 'GATEWAY_UNAVAILABLE');
  assert.match(command.result ?? '', /send_once_unknown/, 'the result says the outcome is unknown');
  assert.match(command.result ?? '', /"limit_ms":20000/, 'the 20 second wait is recorded');
  assert.equal(await writeCount(lab, TASK), 1, 'the target applied the change once');

  // The outbox polls every second; a resend would have happened by now.
  await new Promise((resolveSleep) => setTimeout(resolveSleep, 2_500));
  assert.equal(await writeCount(lab, TASK), 1, 'no second send reached the target');
  const after = await waitForCommand(lab, id, (candidate) => candidate.status === 'failed');
  assert.equal(after.attempts, 1, 'the send count did not grow');
});

test('send-once: a crash after the write fails the item on restart without sending it again', async (t) => {
  const lab = await startLab(t, { sendOnce: true });
  await armFault(lab, { mode: 'hold_item_after_commit', position: 1, delay_ms: 30_000 });

  const { id, browser } = await draftOne(lab);
  const pressed = await press(lab.base, id, browser);
  assert.equal(pressed.status, 303);

  await eventually('the target to commit the item before the crash', async () =>
    (await writeCount(lab, TASK)) === 1 ? true : undefined,
  );

  // A crash: no signal handler, no closing the database.
  await killChild(lab.gateway.child);
  await new Promise((resolveSleep) => setTimeout(resolveSleep, 200));
  await restartGateway(lab);

  const command = await waitForCommand(lab, id, (candidate) => candidate.status === 'failed');
  assert.equal(command.attempts, 1, 'the command kept its single send');
  assert.match(command.result ?? '', /sent before the gateway could record an answer/);
  assert.equal(await writeCount(lab, TASK), 1, 'the target still holds exactly one write');

  await new Promise((resolveSleep) => setTimeout(resolveSleep, 2_500));
  assert.equal(await writeCount(lab, TASK), 1, 'the restart did not send the item again');
});

test('default outbox: a dropped answer is resent with the same key and finishes the item', async (t) => {
  const lab = await startLab(t, { sendOnce: false });
  await armFault(lab, { mode: 'drop_response_after_commit', count: 1 });

  const { id, browser } = await draftOne(lab);
  const pressed = await press(lab.base, id, browser);
  assert.equal(pressed.status, 303);

  const command = await waitForCommand(lab, id, (candidate) => candidate.status === 'done');
  assert.equal(command.attempts, 2, 'the lost answer caused exactly one resend');
  assert.equal(await writeCount(lab, TASK), 1, 'the same key stopped a second write');
});
