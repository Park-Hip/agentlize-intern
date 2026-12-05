import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DATA_DIR_ENV, realClock, SERVICE_KEY_ENV, TEST_HOOKS_ENV, type Clock, type ToolResponse } from '@lab/shared';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createGameAdapters } from './adapters/index.js';
import { StubSystems } from './fixture.js';
import { DEFAULT_RULES_PATH, RULES_HISTORY_DIR } from './policy/index.js';
import { startGateway, type RunningGateway } from './server.js';

const START_TIME = new Date('2026-12-03T09:00:00.000Z');
const SHIFT_LEAD = 'NV-21';
const OPS = 'NV-22';
const ON_DUTY = 'NV-23';
const LEAD = 'NV-01';
const STAFF = 'NV-02';

interface RunningGame {
  readonly url: string;
  close(): Promise<void>;
}

async function startGame(dbPath: string, env: NodeJS.ProcessEnv, now: () => Date): Promise<RunningGame> {
  const clock: Clock = { ...realClock(), isFake: true, now };
  const moduleUrl = new URL('../../fake-game/dist/server.js', import.meta.url).href;
  const loaded = (await import(moduleUrl)) as {
    startGameServer(options: { port: number; dbPath: string; env: NodeJS.ProcessEnv; clock: Clock }): Promise<RunningGame>;
  };
  return loaded.startGameServer({ port: 0, dbPath, env, clock });
}

interface DeclarationHarness {
  readonly dir: string;
  readonly gatewayDir: string;
  readonly rulesPath: string;
  readonly serviceKey: string;
  readonly game: RunningGame;
  readonly gateway: RunningGateway;
  setNow(next: Date): void;
  advanceMinutes(minutes: number): void;
  callRest(tool: string, args: unknown, key: string): Promise<{ status: number; body: ToolResponse }>;
  writtenCount(): Promise<number>;
  close(): Promise<void>;
}

async function startHarness(customRules?: (base: Record<string, unknown>) => void): Promise<DeclarationHarness> {
  const dir = mkdtempSync(join(tmpdir(), 'lab-declarations-'));
  const gatewayDir = join(dir, 'gateway');
  const serviceKey = randomBytes(32).toString('hex');
  let currentNow = new Date(START_TIME);
  const now = (): Date => new Date(currentNow);
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    [SERVICE_KEY_ENV]: serviceKey,
    [TEST_HOOKS_ENV]: '1',
    [DATA_DIR_ENV]: gatewayDir,
  };

  let rulesPath = join(gatewayDir, 'rules.json');
  if (customRules !== undefined) {
    const customPath = join(dir, 'custom-rules.json');
    const parsed = JSON.parse(readFileSync(DEFAULT_RULES_PATH, 'utf8')) as Record<string, unknown>;
    customRules(parsed);
    writeFileSync(customPath, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
    rulesPath = customPath;
  }

  const game = await startGame(join(dir, 'game.sqlite'), env, now);
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env,
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now,
    ...(customRules === undefined ? {} : { rulesPath }),
  });

  return {
    dir,
    gatewayDir,
    rulesPath,
    serviceKey,
    game,
    gateway,
    setNow(next: Date): void {
      currentNow = new Date(next);
    },
    advanceMinutes(minutes: number): void {
      currentNow = new Date(currentNow.getTime() + minutes * 60_000);
    },
    async callRest(tool, args, key) {
      const response = await fetch(`${gateway.url}/v1/tools/${tool}`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${key}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify(args),
      });
      return { status: response.status, body: (await response.json()) as ToolResponse };
    },
    async writtenCount(): Promise<number> {
      const response = await fetch(`${game.url}/admin/written-count`, {
        headers: { authorization: `Bearer ${serviceKey}` },
      });
      assert.equal(response.status, 200);
      return ((await response.json()) as { count: number }).count;
    },
    async close(): Promise<void> {
      await gateway.close();
      await game.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

function validDeclarationArgs(threshold = 80, limit = 80): Record<string, unknown> {
  return {
    plain_text: `Dưới ${threshold} kim cương tự phát, từ ${threshold} hỏi tôi, phát hàng loạt hỏi anh Nam.`,
    rules: {
      amount_limit_diamonds: limit,
      approval_threshold_diamonds: threshold,
      approver_role: 'shift_lead',
      bulk_effect: 'needs_approval',
      bulk_approver_role: 'ops',
      role_effects: {
        intern: 'needs_approval',
        staff: 'needs_approval',
        lead: 'allow',
        hr: 'allow',
        shift_lead: 'allow_direct',
        ops: 'allow_direct',
        on_duty: 'allow_direct',
      },
    },
  };
}

function declarationIdIn(text: string): string {
  const match = /\b(lk-[0-9a-f]{16})\b/.exec(text);
  assert.ok(match?.[1] !== undefined, `missing declaration id in: ${text}`);
  return match[1];
}

function proposalIdIn(text: string): string {
  const match = /\b(dx-[0-9a-f]{16})\b/.exec(text);
  assert.ok(match?.[1] !== undefined, `missing proposal id in: ${text}`);
  return match[1];
}

async function loginCookie(gatewayUrl: string, employeeId: string, password: string, next = ''): Promise<string> {
  const response = await fetch(`${gatewayUrl}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee: employeeId, password, next }).toString(),
  });
  assert.ok(response.status === 200 || response.status === 303, `unexpected login status ${response.status}`);
  const cookie = (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  assert.match(cookie, /^lab_session=/);
  return cookie;
}

function sessionCsrf(gateway: RunningGateway, cookie: string): string {
  const token = cookie.slice('lab_session='.length);
  const session = gateway.sessions.find(token);
  assert.ok(session !== undefined, 'session must exist');
  return session.csrfToken;
}

async function csrfFromPage(gatewayUrl: string, path: string, cookie: string): Promise<{ html: string; csrf: string }> {
  const response = await fetch(`${gatewayUrl}${path}`, { headers: { cookie } });
  assert.equal(response.status, 200);
  const html = await response.text();
  const csrf = /name="csrf" value="([^"]+)"/.exec(html)?.[1];
  assert.ok(csrf !== undefined, `no csrf token on ${path}`);
  return { html, csrf };
}

async function connectMcp(gatewayUrl: string, key: string): Promise<Client> {
  const client = new Client({ name: 'declaration-test', version: '0.0.0' });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${gatewayUrl}/mcp`), {
      requestInit: { headers: { authorization: `Bearer ${key}` } },
    }),
  );
  return client;
}

function mcpText(result: CallToolResult): string {
  const block = result.content[0];
  assert.equal(block?.type, 'text');
  return block.type === 'text' ? block.text : '';
}

async function waitUntilDone(gateway: RunningGateway, proposalId: string): Promise<void> {
  const deadline = Date.now() + 5_000;
  while (Date.now() < deadline) {
    const commands = gateway.commands.listByProposal(proposalId);
    if (commands.length > 0 && commands.every((cmd) => cmd.status === 'done')) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`commands for ${proposalId} did not finish in time`);
}

test('declarations: unknown keys, adjectives, out-of-range numbers, unknown roles, and bulk-ceiling lowering are rejected in plain Vietnamese', async () => {
  const h = await startHarness();
  try {
    const thuKey = h.gateway.keys.issue({ employeeId: SHIFT_LEAD, caller: 'test' }).rawKey;
    const baseBytes = readFileSync(h.rulesPath, 'utf8');

    const schemaRejections: readonly { label: string; payload: unknown; expectedPattern: RegExp }[] = [
      {
        label: 'unknown top-level key',
        payload: { ...validDeclarationArgs(), extra_field: true },
        expectedPattern: /không nhận mục "extra_field"/,
      },
      {
        label: 'unknown rule key',
        payload: {
          plain_text: 'Bồi thường VIP gấp ba.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), vip_multiplier: 3 },
        },
        expectedPattern: /không nhận mục "vip_multiplier"/,
      },
      {
        label: 'adjective in amount limit',
        payload: {
          plain_text: 'Mức hợp lý thì tự phát.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), amount_limit_diamonds: 'hợp lý' },
        },
        expectedPattern: /con số nguyên kim cương cụ thể.*hợp lý/,
      },
      {
        label: 'adjective in approval threshold',
        payload: {
          plain_text: 'Khoản nhỏ thì tự phát.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), approval_threshold_diamonds: 'nhỏ' },
        },
        expectedPattern: /con số nguyên kim cương cụ thể.*nhỏ/,
      },
      {
        label: 'zero amount limit',
        payload: {
          plain_text: 'Không phát gì.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), amount_limit_diamonds: 0 },
        },
        expectedPattern: /số nguyên từ 1 đến 100000/,
      },
      {
        label: 'out-of-range amount limit',
        payload: {
          plain_text: 'Tự phát tới 500000.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), amount_limit_diamonds: 500_000 },
        },
        expectedPattern: /số nguyên từ 1 đến 100000/,
      },
      {
        label: 'threshold exceeds cumulative limit',
        payload: {
          plain_text: 'Ngưỡng 90 nhưng hạn mức 60.',
          rules: {
            ...(validDeclarationArgs()['rules'] as Record<string, unknown>),
            amount_limit_diamonds: 60,
            approval_threshold_diamonds: 90,
          },
        },
        expectedPattern: /không được vượt quá hạn mức cộng dồn/,
      },
      {
        label: 'non-existent single approver role',
        payload: {
          plain_text: 'Từ 50 hỏi giám đốc.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), approver_role: 'ceo' },
        },
        expectedPattern: /Vai duyệt khoản đơn "ceo" không có thật/,
      },
      {
        label: 'non-existent bulk approver role',
        payload: {
          plain_text: 'Hàng loạt hỏi ban điều hành.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), bulk_approver_role: 'board' },
        },
        expectedPattern: /Vai duyệt phát hàng loạt "board" không có thật/,
      },
      {
        label: 'non-existent role in role_effects',
        payload: {
          plain_text: 'Cộng tác viên được tự phát.',
          rules: {
            ...(validDeclarationArgs()['rules'] as Record<string, unknown>),
            role_effects: { contractor: 'allow_direct' },
          },
        },
        expectedPattern: /Vai "contractor" trong bảng kết quả theo vai không có thật/,
      },
      {
        label: 'out-of-schema role effect value',
        payload: {
          plain_text: 'Tuỳ tình hình.',
          rules: {
            ...(validDeclarationArgs()['rules'] as Record<string, unknown>),
            role_effects: { on_duty: 'tuy_y' },
          },
        },
        expectedPattern: /nằm ngoài khuôn/,
      },
    ];

    for (const item of schemaRejections) {
      const answer = await h.callRest('propose_declaration', item.payload, thuKey);
      assert.equal(answer.status, 400, `${item.label}: ${answer.body.text}`);
      assert.match(answer.body.text, item.expectedPattern, item.label);
    }

    const ceilingRejections: readonly { label: string; payload: unknown }[] = [
      {
        label: 'bulk lowered to allow_direct',
        payload: {
          plain_text: 'Phát hàng loạt tự chạy luôn.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), bulk_effect: 'allow_direct' },
        },
      },
      {
        label: 'bulk lowered to allow',
        payload: {
          plain_text: 'Phát hàng loạt không cần vận hành.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), bulk_effect: 'allow' },
        },
      },
      {
        label: 'bulk approver changed from ops to shift_lead',
        payload: {
          plain_text: 'Phát hàng loạt hỏi trưởng ca thay cho vận hành.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), bulk_approver_role: 'shift_lead' },
        },
      },
    ];

    for (const item of ceilingRejections) {
      const answer = await h.callRest('propose_declaration', item.payload, thuKey);
      assert.equal(answer.status, 403, `${item.label}: ${answer.body.text}`);
      assert.equal(answer.body.reason_code, 'NOT_PERMITTED', item.label);
      assert.match(answer.body.text, /bậc 3.*ops/, item.label);
    }

    const mcp = await connectMcp(h.gateway.url, thuKey);
    try {
      const viaMcp = (await mcp.callTool({
        name: 'propose_declaration',
        arguments: {
          plain_text: 'Khoản vừa phải tự phát.',
          rules: { ...(validDeclarationArgs()['rules'] as Record<string, unknown>), approval_threshold_diamonds: 'vừa phải' },
        },
      })) as CallToolResult;
      assert.equal(viaMcp.isError, true);
      assert.match(mcpText(viaMcp), /vừa phải/);
    } finally {
      await mcp.close();
    }

    assert.equal(readFileSync(h.rulesPath, 'utf8'), baseBytes);
    assert.equal(await h.writtenCount(), 0);
  } finally {
    await h.close();
  }
});

test('declarations: propose_declaration returns clean readback without static 20-ticket preview and enforces shift_lead visibility', async () => {
  const h = await startHarness();
  try {
    const thuKey = h.gateway.keys.issue({ employeeId: SHIFT_LEAD, caller: 'test' }).rawKey;
    const onDutyKey = h.gateway.keys.issue({ employeeId: ON_DUTY, caller: 'test' }).rawKey;
    const opsKey = h.gateway.keys.issue({ employeeId: OPS, caller: 'test' }).rawKey;
    const thuPassword = h.gateway.pagePasswords.issue({ employeeId: SHIFT_LEAD }).rawPassword;

    const thuMcp = await connectMcp(h.gateway.url, thuKey);
    const onDutyMcp = await connectMcp(h.gateway.url, onDutyKey);
    const opsMcp = await connectMcp(h.gateway.url, opsKey);
    try {
      const thuTools = (await thuMcp.listTools()).tools.map((tool) => tool.name);
      const onDutyTools = (await onDutyMcp.listTools()).tools.map((tool) => tool.name);
      const opsTools = (await opsMcp.listTools()).tools.map((tool) => tool.name);

      assert.ok(thuTools.includes('propose_declaration'));
      assert.ok(thuTools.includes('propose_compensation'));
      assert.ok(!thuTools.includes('find_employee'));
      assert.ok(!thuTools.includes('get_task'));
      assert.ok(!thuTools.includes('propose_leave_request'));

      assert.ok(!onDutyTools.includes('propose_declaration'));
      assert.ok(onDutyTools.includes('propose_compensation'));
      assert.ok(onDutyTools.includes('get_declaration'));
      assert.ok(!onDutyTools.includes('find_employee'));

      assert.ok(!opsTools.includes('propose_declaration'));
      assert.ok(!opsTools.includes('list_tasks'));
    } finally {
      await Promise.all([thuMcp.close(), onDutyMcp.close(), opsMcp.close()]);
    }

    const onDutyRefused = await h.callRest('propose_declaration', validDeclarationArgs(80, 80), onDutyKey);
    assert.equal(onDutyRefused.status, 403);
    assert.equal(onDutyRefused.body.reason_code, 'NOT_PERMITTED');

    const proposed = await h.callRest('propose_declaration', validDeclarationArgs(80, 80), thuKey);
    assert.equal(proposed.status, 200, proposed.body.text);
    const id = declarationIdIn(proposed.body.text);

    assert.match(proposed.body.text, /Bản đọc lại bằng lời thường: Khoản đơn dưới 80 kim cương/);
    assert.doesNotMatch(proposed.body.text, /20 phiếu/);
    assert.match(proposed.body.text, new RegExp(`/xac-nhan/loi-khai/${id}$`, 'm'));

    assert.equal(await h.writtenCount(), 0);
    assert.equal(h.gateway.proposals.listAwaitingApproval().length, 0);
    assert.equal((JSON.parse(readFileSync(h.rulesPath, 'utf8')) as { version: number }).version, 1);

    const pagePath = `/xac-nhan/loi-khai/${id}`;
    const unauth = await fetch(`${h.gateway.url}${pagePath}`, { redirect: 'manual' });
    assert.equal(unauth.status, 303);
    assert.equal(unauth.headers.get('location'), `/dang-nhap?next=${encodeURIComponent(pagePath)}`);

    const loginRes = await fetch(`${h.gateway.url}/dang-nhap`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ employee: SHIFT_LEAD, password: thuPassword, next: pagePath }).toString(),
    });
    assert.equal(loginRes.status, 303);
    assert.equal(loginRes.headers.get('location'), pagePath);
    const cookie = (loginRes.headers.get('set-cookie') ?? '').split(';')[0] ?? '';

    const { html } = await csrfFromPage(h.gateway.url, pagePath, cookie);
    assert.match(html, /Dưới 80 kim cương/);
    assert.match(html, /trưởng ca \(shift_lead\)/);
    assert.match(html, /vận hành \(ops\)/);
    assert.doesNotMatch(html, /20 phiếu mẫu/);
    assert.equal(await h.writtenCount(), 0);
  } finally {
    await h.close();
  }
});

test('declarations: non-shift_lead users are rejected, and expired or stale-version declarations cannot be confirmed', async () => {
  const h = await startHarness((rules) => {
    rules['declaration_wait_minutes'] = 10;
  });
  try {
    const thuKey = h.gateway.keys.issue({ employeeId: SHIFT_LEAD, caller: 'test' }).rawKey;
    const thuPassword = h.gateway.pagePasswords.issue({ employeeId: SHIFT_LEAD }).rawPassword;

    const first = await h.callRest('propose_declaration', validDeclarationArgs(70, 70), thuKey);
    assert.equal(first.status, 200, first.body.text);
    const firstId = declarationIdIn(first.body.text);

    for (const nonShiftLead of [ON_DUTY, OPS, LEAD, STAFF]) {
      const pwd = h.gateway.pagePasswords.issue({ employeeId: nonShiftLead }).rawPassword;
      const cookie = await loginCookie(h.gateway.url, nonShiftLead, pwd);

      const viewRes = await fetch(`${h.gateway.url}/xac-nhan/loi-khai/${firstId}`, { headers: { cookie } });
      assert.equal(viewRes.status, 403, nonShiftLead);
      assert.match(await viewRes.text(), /\[NOT_PERMITTED\]/);

      const csrf = sessionCsrf(h.gateway, cookie);
      const confirmRes = await fetch(`${h.gateway.url}/xac-nhan/loi-khai/${firstId}/xac-nhan`, {
        method: 'POST',
        redirect: 'manual',
        headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf }).toString(),
      });
      assert.equal(confirmRes.status, 403, nonShiftLead);
      assert.match(await confirmRes.text(), /\[NOT_PERMITTED\]/);
    }
    assert.equal((JSON.parse(readFileSync(h.rulesPath, 'utf8')) as { version: number }).version, 1);

    h.advanceMinutes(11);
    const thuCookie = await loginCookie(h.gateway.url, SHIFT_LEAD, thuPassword);
    const thuCsrf = sessionCsrf(h.gateway, thuCookie);
    const expiredPress = await fetch(`${h.gateway.url}/xac-nhan/loi-khai/${firstId}/xac-nhan`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie: thuCookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: thuCsrf }).toString(),
    });
    assert.equal(expiredPress.status, 410);
    assert.match(await expiredPress.text(), /\[APPROVAL_EXPIRED\]/);

    const expireTraces = h.gateway.trace
      .list({ limit: 200 })
      .filter((row) => row.tool === 'declaration_expire' && row.objectId === firstId);
    assert.equal(expireTraces.length, 1);
    assert.equal(expireTraces[0]?.reasonCode, 'APPROVAL_EXPIRED');

    const declA = await h.callRest('propose_declaration', validDeclarationArgs(70, 70), thuKey);
    const declB = await h.callRest('propose_declaration', validDeclarationArgs(85, 90), thuKey);
    const idA = declarationIdIn(declA.body.text);
    const idB = declarationIdIn(declB.body.text);

    const thuCookieFresh = await loginCookie(h.gateway.url, SHIFT_LEAD, thuPassword);
    const { csrf: csrfA } = await csrfFromPage(h.gateway.url, `/xac-nhan/loi-khai/${idA}`, thuCookieFresh);
    const confirmedA = await fetch(`${h.gateway.url}/xac-nhan/loi-khai/${idA}/xac-nhan`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie: thuCookieFresh, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: csrfA }).toString(),
    });
    assert.equal(confirmedA.status, 303);
    assert.equal((JSON.parse(readFileSync(h.rulesPath, 'utf8')) as { version: number }).version, 2);

    const staleView = await fetch(`${h.gateway.url}/xac-nhan/loi-khai/${idB}`, { headers: { cookie: thuCookieFresh } });
    assert.equal(staleView.status, 200);
    assert.match(await staleView.text(), /\[TARGET_CHANGED\]/);

    const stalePress = await fetch(`${h.gateway.url}/xac-nhan/loi-khai/${idB}/xac-nhan`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie: thuCookieFresh, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: csrfA }).toString(),
    });
    assert.equal(stalePress.status, 409);
    assert.match(await stalePress.text(), /\[TARGET_CHANGED\]/);
    assert.equal((JSON.parse(readFileSync(h.rulesPath, 'utf8')) as { version: number }).version, 2);

    const staleTrace = h.gateway.trace
      .list({ limit: 200 })
      .find((row) => row.tool === 'declaration_confirm' && row.objectId === idB);
    assert.equal(staleTrace?.outcome, 'refused');
    assert.equal(staleTrace?.reasonCode, 'TARGET_CHANGED');
    assert.equal(staleTrace?.ruleId, 'DECLARATION.STALE_VERSION');
  } finally {
    await h.close();
  }
});

test('declarations: raising threshold from 50 to 80 via MCP and confirming as shift_lead turns a 60-diamond grant into allow_direct, writes rules-history, answers get_declaration, and traces every step', async () => {
  const h = await startHarness();
  try {
    const thuKey = h.gateway.keys.issue({ employeeId: SHIFT_LEAD, caller: 'test' }).rawKey;
    const thuPassword = h.gateway.pagePasswords.issue({ employeeId: SHIFT_LEAD }).rawPassword;
    const onDutyKey = h.gateway.keys.issue({ employeeId: ON_DUTY, caller: 'test' }).rawKey;
    const onDutyPassword = h.gateway.pagePasswords.issue({ employeeId: ON_DUTY }).rawPassword;

    const mcp = await connectMcp(h.gateway.url, thuKey);
    try {
      const initialGet = (await mcp.callTool({ name: 'get_declaration', arguments: {} })) as CallToolResult;
      assert.equal(initialGet.isError, false);
      assert.match(mcpText(initialGet), /Đang áp dụng bộ luật phiên bản 1/);

      const beforeGrant = await h.callRest(
        'propose_compensation',
        { player_id: 'P-119', incident_id: 'S-12', ticket_id: 'T-2012', diamonds: 60 },
        onDutyKey,
      );
      assert.equal(beforeGrant.status, 200, beforeGrant.body.text);
      assert.equal(beforeGrant.body.reason_code, 'NEEDS_APPROVAL');
      assert.match(beforeGrant.body.text, /\/xac-nhan\/dx-/);
      const waitingProposalId = proposalIdIn(beforeGrant.body.text);
      assert.equal(h.gateway.proposals.get(waitingProposalId)?.status, 'awaiting_confirmation');
      assert.equal(h.gateway.commands.listByProposal(waitingProposalId).length, 0);

      const onDutyCookie = await loginCookie(h.gateway.url, ON_DUTY, onDutyPassword);
      const { csrf: cancelCsrf } = await csrfFromPage(
        h.gateway.url,
        `/xac-nhan/${waitingProposalId}`,
        onDutyCookie,
      );
      const cancelled = await fetch(`${h.gateway.url}/xac-nhan/${waitingProposalId}/huy`, {
        method: 'POST',
        redirect: 'manual',
        headers: { cookie: onDutyCookie, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf: cancelCsrf }).toString(),
      });
      assert.equal(cancelled.status, 303);
      assert.equal(await h.writtenCount(), 0);

      const plainSentence = 'Dưới 80 kim cương tự phát, từ 80 hỏi tôi, phát hàng loạt hỏi anh Nam.';
      const proposedMcp = (await mcp.callTool({
        name: 'propose_declaration',
        arguments: {
          plain_text: plainSentence,
          rules: {
            amount_limit_diamonds: 80,
            approval_threshold_diamonds: 80,
            approver_role: 'shift_lead',
            bulk_approver_role: 'ops',
            role_effects: {
              on_duty: 'allow_direct',
              shift_lead: 'allow_direct',
              ops: 'allow_direct',
            },
          },
        },
      })) as CallToolResult;
      assert.equal(proposedMcp.isError, false, mcpText(proposedMcp));
      const declId = declarationIdIn(mcpText(proposedMcp));

      h.advanceMinutes(5);
      const confirmMoment = '2026-12-03T09:05:00.000Z';
      const thuCookie = await loginCookie(h.gateway.url, SHIFT_LEAD, thuPassword);
      const { csrf: thuCsrf } = await csrfFromPage(
        h.gateway.url,
        `/xac-nhan/loi-khai/${declId}`,
        thuCookie,
      );
      const confirmed = await fetch(`${h.gateway.url}/xac-nhan/loi-khai/${declId}/xac-nhan`, {
        method: 'POST',
        redirect: 'manual',
        headers: { cookie: thuCookie, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf: thuCsrf }).toString(),
      });
      assert.equal(confirmed.status, 303);
      assert.equal(confirmed.headers.get('location'), `/xac-nhan/loi-khai/${declId}`);

      const historyPath = join(h.gatewayDir, RULES_HISTORY_DIR, 'v2.json');
      assert.equal(existsSync(historyPath), true);
      assert.equal(readFileSync(h.rulesPath, 'utf8'), readFileSync(historyPath, 'utf8'));
      const savedRules = JSON.parse(readFileSync(h.rulesPath, 'utf8')) as {
        version: number;
        resources: { compensation: { amount_limit_diamonds: number; approval_threshold_diamonds: number } };
      };
      assert.equal(savedRules.version, 2);
      assert.equal(savedRules.resources.compensation.amount_limit_diamonds, 80);
      assert.equal(savedRules.resources.compensation.approval_threshold_diamonds, 80);

      const afterGrant = await h.callRest(
        'propose_compensation',
        { player_id: 'P-119', incident_id: 'S-12', ticket_id: 'T-2012', diamonds: 60 },
        onDutyKey,
      );
      assert.equal(afterGrant.status, 200, afterGrant.body.text);
      assert.equal(afterGrant.body.reason_code, null);
      assert.doesNotMatch(afterGrant.body.text, /\/xac-nhan\//);
      assert.match(afterGrant.body.text, /^Đã phát 60 kim cương cho P-119/);
      const directProposalId = proposalIdIn(afterGrant.body.text);
      assert.equal(h.gateway.proposals.get(directProposalId)?.status, 'confirmed');
      await waitUntilDone(h.gateway, directProposalId);
      assert.equal(await h.writtenCount(), 1);

      const eightyGrant = await h.callRest(
        'propose_compensation',
        { player_id: 'P-120', incident_id: 'S-12', ticket_id: 'T-2013', diamonds: 80 },
        onDutyKey,
      );
      assert.equal(eightyGrant.status, 200);
      assert.equal(eightyGrant.body.reason_code, 'NEEDS_APPROVAL');

      const activeGet = (await mcp.callTool({ name: 'get_declaration', arguments: {} })) as CallToolResult;
      assert.equal(activeGet.isError, false);
      const activeText = mcpText(activeGet);
      assert.match(activeText, new RegExp(`Mã lời khai: ${declId}`));
      assert.match(activeText, /Phiên bản luật: 2/);
      assert.match(activeText, /Người xác nhận: NV-21 Chị Thu/);
      assert.match(activeText, new RegExp(`Giờ xác nhận: ${confirmMoment}`));
      assert.match(activeText, new RegExp(`Câu lời thường gốc: ${plainSentence}`));
      assert.match(activeText, /"approval_threshold_diamonds":80/);
      assert.match(activeText, /"amount_limit_diamonds":80/);

      const traces = h.gateway.trace.list({ limit: 200 });
      const proposeTrace = traces.find((row) => row.tool === 'propose_declaration' && row.objectId === declId);
      const confirmTrace = traces.find((row) => row.tool === 'declaration_confirm' && row.objectId === declId && row.outcome === 'ok');
      const getTrace = traces.find((row) => row.tool === 'get_declaration' && row.objectId === declId);

      assert.ok(proposeTrace !== undefined);
      assert.equal(proposeTrace.entry, 'mcp');
      assert.equal(proposeTrace.policyVersion, 1);

      assert.ok(confirmTrace !== undefined);
      assert.equal(confirmTrace.entry, 'web');
      assert.equal(confirmTrace.requester, SHIFT_LEAD);
      assert.equal(confirmTrace.policyVersion, 2);

      assert.ok(getTrace !== undefined);
      assert.equal(getTrace.entry, 'mcp');
      assert.equal(getTrace.policyVersion, 2);
    } finally {
      await mcp.close();
    }
  } finally {
    await h.close();
  }
});
