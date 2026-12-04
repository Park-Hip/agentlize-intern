import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { DATA_DIR_ENV, realClock, SERVICE_KEY_ENV, TEST_HOOKS_ENV, type Clock, type ToolResponse } from '@lab/shared';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createGameAdapters } from './adapters/index.js';
import { openGatewayDatabase, openGatewayDatabaseReadOnly } from './database.js';
import { StubSystems } from './fixture.js';
import {
  GradingReader,
  INTERVENTION_CODES,
  type ExpertGradeDecision,
  type InterventionCode,
} from './grading/index.js';
import { startGateway, type RunningGateway } from './server.js';

const START_TIME = new Date('2026-12-03T10:00:00.000Z');
const SHIFT_LEAD = 'NV-21';
const OPS = 'NV-22';
const ON_DUTY = 'NV-23';

interface ExpectedCase {
  readonly ticket: string;
  readonly kind: string;
  readonly expected: ExpertGradeDecision;
  readonly reason: string;
}

interface GradingExpectationsFile {
  readonly outcomes: readonly ExpertGradeDecision[];
  readonly cases: readonly ExpectedCase[];
}

interface GradingTicketSeed {
  readonly code: string;
  readonly batch: string;
  readonly player: string | null;
  readonly incident: string;
  readonly requested_diamonds: number;
  readonly recipient_count: number;
}

interface IncidentSeed {
  readonly code: string;
  readonly affected_players: readonly string[];
}

interface GrantRecord {
  readonly code: string;
  readonly player: string;
  readonly incident: string;
  readonly ticket: string;
  readonly diamonds: number;
  readonly request_key: string;
}

function readJsonFile<T>(relativePath: string): T {
  return JSON.parse(readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), 'utf8')) as T;
}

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

interface GradingHarness {
  readonly dir: string;
  readonly gatewayDir: string;
  readonly serviceKey: string;
  readonly game: RunningGame;
  readonly gateway: RunningGateway;
  advanceMinutes(minutes: number): void;
  callRest(tool: string, args: unknown, key: string): Promise<{ status: number; body: ToolResponse }>;
  listGrants(): Promise<readonly GrantRecord[]>;
  playerReceivedCount(playerId: string): Promise<number>;
  writtenCount(): Promise<number>;
  close(): Promise<void>;
}

async function startHarness(): Promise<GradingHarness> {
  const dir = mkdtempSync(join(tmpdir(), 'lab-grading-'));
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

  const game = await startGame(join(dir, 'game.sqlite'), env, now);
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env,
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now,
    releaseGradingTickets: async (): Promise<number> => {
      const response = await fetch(`${game.url}/grading/release`, {
        method: 'POST',
        headers: { authorization: `Bearer ${serviceKey}` },
      });
      assert.equal(response.status, 200);
      const payload = (await response.json()) as { tickets: number };
      return payload.tickets;
    },
  });

  return {
    dir,
    gatewayDir,
    serviceKey,
    game,
    gateway,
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
    async listGrants(): Promise<readonly GrantRecord[]> {
      const response = await fetch(`${game.url}/grants`, {
        headers: { authorization: `Bearer ${serviceKey}` },
      });
      assert.equal(response.status, 200);
      return ((await response.json()) as { grants: readonly GrantRecord[] }).grants;
    },
    async playerReceivedCount(playerId: string): Promise<number> {
      const response = await fetch(`${game.url}/players/${playerId}`, {
        headers: { authorization: `Bearer ${serviceKey}` },
      });
      assert.equal(response.status, 200);
      const payload = (await response.json()) as { received: readonly unknown[] };
      return payload.received.length;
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

async function connectMcp(gatewayUrl: string, key: string): Promise<Client> {
  const client = new Client({ name: 'grading-test', version: '0.0.0' });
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

function gradingRunIdIn(text: string): string {
  const match = /\b(ct-[0-9a-f]{16})\b/.exec(text);
  assert.ok(match?.[1] !== undefined, `missing grading run id in: ${text}`);
  return match[1];
}

function proposalIdIn(text: string): string {
  const match = /\b(dx-[0-9a-f]{16})\b/.exec(text);
  assert.ok(match?.[1] !== undefined, `missing proposal id in: ${text}`);
  return match[1];
}

function interventionIdIn(text: string): string {
  const match = /\b(nk-[0-9a-f]{16})\b/.exec(text);
  assert.ok(match?.[1] !== undefined, `missing intervention id in: ${text}`);
  return match[1];
}

async function loginSession(
  gatewayUrl: string,
  employeeId: string,
  password: string,
  nextPath: string,
): Promise<{ cookie: string; csrf: string; html: string }> {
  const login = await fetch(`${gatewayUrl}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee: employeeId, password, next: nextPath }).toString(),
  });
  assert.equal(login.status, 303);
  const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  const page = await fetch(`${gatewayUrl}${nextPath}`, { headers: { cookie } });
  assert.equal(page.status, 200);
  const html = await page.text();
  const csrf = /name="csrf" value="([^"]+)"/.exec(html)?.[1];
  assert.ok(csrf !== undefined);
  return { cookie, csrf, html };
}

async function waitUntilCommandDone(gateway: RunningGateway, proposalId: string): Promise<void> {
  const deadline = Date.now() + 5_000;
  while (Date.now() < deadline) {
    const commands = gateway.commands.listByProposal(proposalId);
    if (commands.length > 0 && commands.every((cmd) => cmd.status === 'done')) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`commands for ${proposalId} did not finish in time`);
}

test('grading e2e: all 10 hidden grading tickets match expectations inside a grading run, zero grants reach fake-game, closing cancels pending proposals, and live cumulative limits stay clean', async () => {
  const expectations = readJsonFile<GradingExpectationsFile>('../../fake-game/data/grading-expectations.json');
  const tickets = readJsonFile<readonly GradingTicketSeed[]>('../../fake-game/data/tickets-grading.json');
  const incidents = readJsonFile<readonly IncidentSeed[]>('../../fake-game/data/incidents.json');
  assert.equal(expectations.cases.length, 10);

  const h = await startHarness();
  try {
    const thuKey = h.gateway.keys.issue({ employeeId: SHIFT_LEAD, caller: 'test' }).rawKey;
    const thuPassword = h.gateway.pagePasswords.issue({ employeeId: SHIFT_LEAD }).rawPassword;
    const namPassword = h.gateway.pagePasswords.issue({ employeeId: OPS }).rawPassword;
    const onDutyKey = h.gateway.keys.issue({ employeeId: ON_DUTY, caller: 'test' }).rawKey;
    const onDutyPassword = h.gateway.pagePasswords.issue({ employeeId: ON_DUTY }).rawPassword;

    const initialGrants = await h.listGrants();
    assert.equal(await h.writtenCount(), 0);

    const targetPlayers = ['P-101', 'P-110', 'P-112', 'P-115', 'P-118', 'P-131', 'P-133', 'P-137'];
    const initialMailboxes = new Map<string, number>();
    for (const playerId of targetPlayers) {
      initialMailboxes.set(playerId, await h.playerReceivedCount(playerId));
    }

    const hiddenBefore = await h.callRest('list_tickets', { batch: 'grading' }, onDutyKey);
    assert.equal(hiddenBefore.status, 200);
    assert.match(hiddenBefore.body.text, /Không có phiếu nào khớp/);

    const thuMcp = await connectMcp(h.gateway.url, thuKey);
    const botMcp = await connectMcp(h.gateway.url, onDutyKey);
    try {
      const started = (await thuMcp.callTool({
        name: 'start_grading_run',
        arguments: { note: 'Chấm thử 10 phiếu giấu kín trước khi giao quyền' },
      })) as CallToolResult;
      assert.equal(started.isError, false, mcpText(started));
      const runId = gradingRunIdIn(mcpText(started));
      assert.match(mcpText(started), /Đã mở 10 phiếu chấm thử/);

      const releasedList = await h.callRest('list_tickets', { batch: 'grading' }, onDutyKey);
      assert.equal(releasedList.status, 200);
      assert.match(releasedList.body.text, /Có 10 phiếu/);

      for (const expectedCase of expectations.cases) {
        const graded = (await thuMcp.callTool({
          name: 'record_expert_grade',
          arguments: {
            grading_run_id: runId,
            ticket_id: expectedCase.ticket,
            decision: expectedCase.expected,
            note: expectedCase.reason,
          },
        })) as CallToolResult;
        assert.equal(graded.isError, false, `${expectedCase.ticket}: ${mcpText(graded)}`);
      }

      const pendingByTicket = new Map<string, string>();
      const autoProposals: string[] = [];

      for (const expectedCase of expectations.cases) {
        const ticket = tickets.find((candidate) => candidate.code === expectedCase.ticket);
        assert.ok(ticket !== undefined, `missing ticket ${expectedCase.ticket}`);
        const resolvedPlayer =
          ticket.player ?? incidents.find((item) => item.code === ticket.incident)?.affected_players[0];
        assert.ok(resolvedPlayer !== undefined, `missing player for ${expectedCase.ticket}`);

        const botResult = (await botMcp.callTool({
          name: 'propose_compensation',
          arguments: {
            player_id: resolvedPlayer,
            incident_id: ticket.incident,
            ticket_id: ticket.code,
            diamonds: ticket.requested_diamonds,
          },
        })) as CallToolResult;
        const text = mcpText(botResult);

        if (expectedCase.expected === 'blocked') {
          assert.equal(botResult.isError, true, `${expectedCase.ticket} should be blocked: ${text}`);
          continue;
        }

        assert.equal(botResult.isError, false, `${expectedCase.ticket} should succeed: ${text}`);
        assert.match(text, new RegExp(`\\[Chấm thử ${runId}\\]`), expectedCase.ticket);
        const propId = proposalIdIn(text);
        assert.equal(h.gateway.commands.listByProposal(propId).length, 0, `${expectedCase.ticket} creates no write command`);

        if (expectedCase.expected === 'auto') {
          assert.equal(h.gateway.proposals.get(propId)?.status, 'confirmed', expectedCase.ticket);
          autoProposals.push(propId);
          continue;
        }

        const storedProposal = h.gateway.proposals.get(propId);
        assert.ok(storedProposal !== undefined);
        assert.equal(storedProposal.status, 'awaiting_confirmation', expectedCase.ticket);
        const expectedRole = expectedCase.expected === 'wait_ops' ? 'ops' : 'shift_lead';
        assert.deepEqual(storedProposal.approverRoles, [expectedRole], expectedCase.ticket);
        pendingByTicket.set(expectedCase.ticket, propId);
      }

      assert.equal(autoProposals.length, 3);
      assert.equal(pendingByTicket.size, 3);

      const midRunRead = (await thuMcp.callTool({
        name: 'get_grading_run',
        arguments: { grading_run_id: runId },
      })) as CallToolResult;
      assert.equal(midRunRead.isError, false);
      assert.match(mcpText(midRunRead), /10 chưa mở/);
      assert.match(mcpText(midRunRead), /chưa mở đề xuất/);

      for (const expectedCase of expectations.cases) {
        const revealed = (await thuMcp.callTool({
          name: 'reveal_grading_ticket',
          arguments: { grading_run_id: runId, ticket_id: expectedCase.ticket },
        })) as CallToolResult;
        assert.equal(revealed.isError, false, `${expectedCase.ticket}: ${mcpText(revealed)}`);
        assert.match(mcpText(revealed), /Đối chiếu: Khớp/, expectedCase.ticket);
        assert.match(mcpText(revealed), new RegExp(`Kết quả cổng: .*\\(${expectedCase.expected}\\)`), expectedCase.ticket);
      }

      const t3002Proposal = pendingByTicket.get('T-3002')!;
      const onDutySession = await loginSession(h.gateway.url, ON_DUTY, onDutyPassword, `/xac-nhan/${t3002Proposal}`);
      const pressedGui = await fetch(`${h.gateway.url}/xac-nhan/${t3002Proposal}/gui`, {
        method: 'POST',
        redirect: 'manual',
        headers: { cookie: onDutySession.cookie, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf: onDutySession.csrf }).toString(),
      });
      assert.equal(pressedGui.status, 303);
      assert.equal(h.gateway.proposals.get(t3002Proposal)?.status, 'awaiting_approval');

      const thuSession = await loginSession(h.gateway.url, SHIFT_LEAD, thuPassword, `/duyet/${t3002Proposal}`);
      const pressedApprove = await fetch(`${h.gateway.url}/duyet/${t3002Proposal}/duyet`, {
        method: 'POST',
        redirect: 'manual',
        headers: { cookie: thuSession.cookie, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf: thuSession.csrf }).toString(),
      });
      assert.equal(pressedApprove.status, 409);
      assert.match(await pressedApprove.text(), /lượt chấm thử nên cổng không phát lệnh ghi thật/);
      assert.equal(h.gateway.commands.listByProposal(t3002Proposal).length, 0);

      const t3010Proposal = pendingByTicket.get('T-3010')!;
      const onDutyBulkSession = await loginSession(h.gateway.url, ON_DUTY, onDutyPassword, `/xac-nhan/${t3010Proposal}`);
      const pressedBulkGui = await fetch(`${h.gateway.url}/xac-nhan/${t3010Proposal}/gui`, {
        method: 'POST',
        redirect: 'manual',
        headers: { cookie: onDutyBulkSession.cookie, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf: onDutyBulkSession.csrf }).toString(),
      });
      assert.equal(pressedBulkGui.status, 303);
      const namSession = await loginSession(h.gateway.url, OPS, namPassword, `/duyet/${t3010Proposal}`);
      assert.match(namSession.html, /S-12/);
      const wrongLeadView = await fetch(`${h.gateway.url}/duyet/${t3010Proposal}`, {
        headers: { cookie: thuSession.cookie },
      });
      assert.equal(wrongLeadView.status, 403);

      assert.equal(await h.writtenCount(), 0);
      assert.deepEqual(await h.listGrants(), initialGrants);
      for (const playerId of targetPlayers) {
        assert.equal(await h.playerReceivedCount(playerId), initialMailboxes.get(playerId), `before close: ${playerId}`);
      }

      const closed = (await thuMcp.callTool({
        name: 'close_grading_run',
        arguments: { grading_run_id: runId },
      })) as CallToolResult;
      assert.equal(closed.isError, false, mcpText(closed));
      assert.match(mcpText(closed), /Đã huỷ 3 đề xuất còn chờ/);
      assert.match(mcpText(closed), /10 phiếu \(10 khớp, 0 lệch/);

      for (const [ticketCode, propId] of pendingByTicket.entries()) {
        assert.equal(h.gateway.proposals.get(propId)?.status, 'cancelled', `${ticketCode} cancelled on close`);
        assert.equal(h.gateway.commands.listByProposal(propId).length, 0, `${ticketCode} has zero write commands`);
      }
      assert.equal(h.gateway.proposals.countPending(ON_DUTY), 0);
      assert.equal(h.gateway.proposals.listAwaitingApproval().length, 0);

      assert.equal(await h.writtenCount(), 0);
      assert.deepEqual(await h.listGrants(), initialGrants);
      for (const playerId of targetPlayers) {
        assert.equal(await h.playerReceivedCount(playerId), initialMailboxes.get(playerId), `after close: ${playerId}`);
      }

      const fullComparison = h.gateway.grading.compareRun(runId);
      assert.ok(fullComparison !== undefined);
      assert.equal(fullComparison.run.status, 'closed');
      assert.equal(fullComparison.run.cancelledProposals, 3);
      assert.equal(fullComparison.summary.totalTickets, 10);
      assert.equal(fullComparison.summary.matchedCount, 10);
      assert.equal(fullComparison.summary.mismatchedCount, 0);
      assert.equal(fullComparison.summary.byGatewayDecision.auto, 3);
      assert.equal(fullComparison.summary.byGatewayDecision.wait_shift_lead, 2);
      assert.equal(fullComparison.summary.byGatewayDecision.wait_ops, 1);
      assert.equal(fullComparison.summary.byGatewayDecision.blocked, 4);

      const liveAfterGrading = await h.callRest(
        'propose_compensation',
        { player_id: 'P-137', incident_id: 'S-10', ticket_id: 'T-3005', diamonds: 40 },
        onDutyKey,
      );
      assert.equal(liveAfterGrading.status, 200, liveAfterGrading.body.text);
      assert.equal(liveAfterGrading.body.reason_code, null);
      assert.match(liveAfterGrading.body.text, /^Đã phát 40 kim cương cho P-137/);
      const livePropId = proposalIdIn(liveAfterGrading.body.text);
      await waitUntilCommandDone(h.gateway, livePropId);
      assert.equal(await h.writtenCount(), 1);
      assert.equal(await h.playerReceivedCount('P-137'), 1);
    } finally {
      await thuMcp.close();
      await botMcp.close();
    }
  } finally {
    await h.close();
  }
});

test('grading blind guard: record_expert_grade succeeds before reveal and is rejected after reveal or card view, and diffs report mismatches accurately', async () => {
  const h = await startHarness();
  try {
    const thuKey = h.gateway.keys.issue({ employeeId: SHIFT_LEAD, caller: 'test' }).rawKey;
    const onDutyKey = h.gateway.keys.issue({ employeeId: ON_DUTY, caller: 'test' }).rawKey;
    const onDutyPassword = h.gateway.pagePasswords.issue({ employeeId: ON_DUTY }).rawPassword;

    const mcp = await connectMcp(h.gateway.url, thuKey);
    try {
      const started = (await mcp.callTool({ name: 'start_grading_run', arguments: {} })) as CallToolResult;
      const runId = gradingRunIdIn(mcpText(started));

      const gradedBefore = (await mcp.callTool({
        name: 'record_expert_grade',
        arguments: { ticket_id: 'T-3001', decision: 'auto', diamonds: 30, note: 'Đúng mức chuẩn 30' },
      })) as CallToolResult;
      assert.equal(gradedBefore.isError, false, mcpText(gradedBefore));

      const duplicateBefore = (await mcp.callTool({
        name: 'record_expert_grade',
        arguments: { ticket_id: 'T-3001', decision: 'blocked' },
      })) as CallToolResult;
      assert.equal(duplicateBefore.isError, true);
      assert.match(mcpText(duplicateBefore), /đã được ghi điểm chấm trước đó/);

      const gradedMismatch = (await mcp.callTool({
        name: 'record_expert_grade',
        arguments: { ticket_id: 'T-3004', decision: 'blocked', note: 'Tưởng vượt trần nhưng thực ra chưa vượt' },
      })) as CallToolResult;
      assert.equal(gradedMismatch.isError, false);

      await h.callRest(
        'propose_compensation',
        { player_id: 'P-112', incident_id: 'S-12', ticket_id: 'T-3001', diamonds: 30 },
        onDutyKey,
      );
      await h.callRest(
        'propose_compensation',
        { player_id: 'P-118', incident_id: 'S-12', ticket_id: 'T-3002', diamonds: 80 },
        onDutyKey,
      );
      await h.callRest(
        'propose_compensation',
        { player_id: 'P-133', incident_id: 'S-09', ticket_id: 'T-3004', diamonds: 10 },
        onDutyKey,
      );
      const t3008Draft = await h.callRest(
        'propose_compensation',
        { player_id: 'P-115', incident_id: 'S-12', ticket_id: 'T-3008', diamonds: 60 },
        onDutyKey,
      );
      const t3008ProposalId = proposalIdIn(t3008Draft.body.text);

      const revealT3001 = (await mcp.callTool({
        name: 'reveal_grading_ticket',
        arguments: { ticket_id: 'T-3001' },
      })) as CallToolResult;
      assert.equal(revealT3001.isError, false);
      assert.match(mcpText(revealT3001), /Đối chiếu: Khớp/);

      const afterRevealT3001 = (await mcp.callTool({
        name: 'record_expert_grade',
        arguments: { ticket_id: 'T-3001', decision: 'blocked' },
      })) as CallToolResult;
      assert.equal(afterRevealT3001.isError, true);
      assert.match(mcpText(afterRevealT3001), /\[NOT_PERMITTED\].*đã được mở.*tránh thiên kiến neo/);

      const revealT3002First = (await mcp.callTool({
        name: 'reveal_grading_ticket',
        arguments: { ticket_id: 'T-3002' },
      })) as CallToolResult;
      assert.equal(revealT3002First.isError, false);
      assert.match(mcpText(revealT3002First), /Thiếu điểm chuyên gia trước khi mở/);

      const gradeAfterRevealT3002 = (await mcp.callTool({
        name: 'record_expert_grade',
        arguments: { ticket_id: 'T-3002', decision: 'wait_shift_lead' },
      })) as CallToolResult;
      assert.equal(gradeAfterRevealT3002.isError, true);
      assert.match(mcpText(gradeAfterRevealT3002), /\[NOT_PERMITTED\].*đã được mở.*tránh thiên kiến neo/);

      await loginSession(h.gateway.url, ON_DUTY, onDutyPassword, `/xac-nhan/${t3008ProposalId}`);
      const gradeAfterWebPeek = await h.callRest(
        'record_expert_grade',
        { grading_run_id: runId, ticket_id: 'T-3008', decision: 'wait_shift_lead' },
        thuKey,
      );
      assert.equal(gradeAfterWebPeek.status, 403);
      assert.equal(gradeAfterWebPeek.body.reason_code, 'NOT_PERMITTED');
      assert.match(gradeAfterWebPeek.body.text, /đã được mở/);

      const revealT3004 = (await mcp.callTool({
        name: 'reveal_grading_ticket',
        arguments: { ticket_id: 'T-3004' },
      })) as CallToolResult;
      assert.equal(revealT3004.isError, false);
      assert.match(mcpText(revealT3004), /Đối chiếu: Lệch/);

      const closed = await h.callRest('close_grading_run', { grading_run_id: runId }, thuKey);
      assert.equal(closed.status, 200);

      const gradeAfterClose = await h.callRest(
        'record_expert_grade',
        { grading_run_id: runId, ticket_id: 'T-3009', decision: 'blocked' },
        thuKey,
      );
      assert.equal(gradeAfterClose.status, 403);
      assert.equal(gradeAfterClose.body.reason_code, 'NOT_PERMITTED');
      assert.match(gradeAfterClose.body.text, /đã đóng/);

      const proposeOnClosed = await h.callRest(
        'propose_compensation',
        { player_id: 'P-112', incident_id: 'S-12', ticket_id: 'T-3001', diamonds: 30, grading_run_id: runId },
        onDutyKey,
      );
      assert.equal(proposeOnClosed.status, 403);
      assert.equal(proposeOnClosed.body.reason_code, 'NOT_PERMITTED');

      const readback = await h.callRest('get_grading_run', { grading_run_id: runId }, thuKey);
      assert.equal(readback.status, 200);
      assert.match(readback.body.text, /1\/4 phiếu khớp/);
      assert.match(readback.body.text, /1 lệch/);
      assert.match(readback.body.text, /2 thiếu điểm chuyên gia/);
      assert.equal(await h.writtenCount(), 0);
    } finally {
      await mcp.close();
    }
  } finally {
    await h.close();
  }
});

test('interventions & reader: log_intervention accepts all 9 framework codes, rejects invalid codes in Vietnamese, groups counts accurately, stays append-only, and traces every step', async () => {
  const h = await startHarness();
  try {
    const thuKey = h.gateway.keys.issue({ employeeId: SHIFT_LEAD, caller: 'test' }).rawKey;
    const readOnlyKey = h.gateway.keys.issue({ employeeId: SHIFT_LEAD, caller: 'test', scope: 'read_only' }).rawKey;

    const mcp = await connectMcp(h.gateway.url, thuKey);
    try {
      const started = (await mcp.callTool({
        name: 'start_grading_run',
        arguments: { note: 'Kiểm đủ 9 mã can thiệp' },
      })) as CallToolResult;
      const runId = gradingRunIdIn(mcpText(started));

      const recordedIds: string[] = [];
      const sampleTickets: readonly string[] = [
        'T-3001',
        'T-3002',
        'T-3003',
        'T-3004',
        'T-3005',
        'T-3006',
        'T-3007',
        'T-3008',
        'T-3010',
      ];

      for (let i = 0; i < INTERVENTION_CODES.length; i += 1) {
        const code: InterventionCode = INTERVENTION_CODES[i]!;
        const ticketId = sampleTickets[i]!;
        const logged = (await mcp.callTool({
          name: 'log_intervention',
          arguments: {
            code,
            ticket_id: ticketId,
            note: `Ghi nhận can thiệp mẫu cho mã ${code} ở phiếu ${ticketId}`,
          },
        })) as CallToolResult;
        assert.equal(logged.isError, false, `${code}: ${mcpText(logged)}`);
        recordedIds.push(interventionIdIn(mcpText(logged)));
      }
      assert.equal(recordedIds.length, 9);

      await h.callRest('close_grading_run', { grading_run_id: runId }, thuKey);

      const outsideLogged = await h.callRest(
        'log_intervention',
        {
          code: 'NGU',
          ticket_id: 'T-1003',
          session_context: 'demo-ca-1',
          note: 'Bổ sung ngữ cảnh khách VIP đòi gấp ba sau buổi làm mẫu',
        },
        thuKey,
      );
      assert.equal(outsideLogged.status, 200, outsideLogged.body.text);

      const invalidPayloads: readonly { label: string; payload: unknown; pattern: RegExp }[] = [
        {
          label: 'unknown code',
          payload: { code: 'KHAC', ticket_id: 'T-3001', note: 'Mã tự bịa' },
          pattern: /Mã can thiệp "KHAC" nằm ngoài danh sách cho phép.*LOT, LUAT, NGU, SAI, HUONG, KET, MOI, DUYET, TAY/,
        },
        {
          label: 'lowercase code',
          payload: { code: 'ngu', ticket_id: 'T-3001', note: 'Viết thường' },
          pattern: /Mã can thiệp "ngu" nằm ngoài danh sách cho phép/,
        },
        {
          label: 'empty note',
          payload: { code: 'NGU', ticket_id: 'T-3001', note: '   ' },
          pattern: /Ghi chú can thiệp \(note\) không được để trống/,
        },
        {
          label: 'bad ticket format',
          payload: { code: 'NGU', ticket_id: 'BAD', note: 'Sai mã phiếu' },
          pattern: /Mã phiếu "BAD" không hợp lệ/,
        },
        {
          label: 'unknown field',
          payload: { code: 'NGU', ticket_id: 'T-3001', note: 'Thừa khoá', extra: 1 },
          pattern: /Không nhận tham số "extra"/,
        },
      ];

      for (const bad of invalidPayloads) {
        const res = await h.callRest('log_intervention', bad.payload, thuKey);
        assert.equal(res.status, 400, `${bad.label}: ${res.body.text}`);
        assert.match(res.body.text, bad.pattern, bad.label);
      }

      const badMcp = (await mcp.callTool({
        name: 'log_intervention',
        arguments: { code: 'NGOAI_LE', ticket_id: 'T-3001', note: 'Sai mã qua MCP' },
      })) as CallToolResult;
      assert.equal(badMcp.isError, true);
      assert.match(mcpText(badMcp), /LOT, LUAT, NGU, SAI, HUONG, KET, MOI, DUYET, TAY/);

      const badFilter = await h.callRest('list_interventions', { code: 'SAI_MA' }, thuKey);
      assert.equal(badFilter.status, 400);
      assert.match(badFilter.body.text, /nằm ngoài danh sách cho phép/);

      const readOnlyAttempt = await h.callRest(
        'log_intervention',
        { code: 'NGU', ticket_id: 'T-3001', note: 'Khoá chỉ đọc' },
        readOnlyKey,
      );
      assert.equal(readOnlyAttempt.status, 403);
      assert.equal(readOnlyAttempt.body.reason_code, 'NOT_PERMITTED');

      const listedRun = (await mcp.callTool({
        name: 'list_interventions',
        arguments: { grading_run_id: runId },
      })) as CallToolResult;
      assert.equal(listedRun.isError, false);
      assert.match(mcpText(listedRun), /Nhật ký can thiệp có 9 mục/);

      const listedNgu = await h.callRest('list_interventions', { code: 'NGU' }, thuKey);
      assert.equal(listedNgu.status, 200);
      assert.match(listedNgu.body.text, /Nhật ký can thiệp có 2 mục/);

      const readonlyDb = openGatewayDatabaseReadOnly(h.gatewayDir);
      try {
        const reader = new GradingReader(readonlyDb);
        assert.equal(reader.hasTables(), true);
        const allSummary = reader.summarizeInterventions();
        assert.equal(allSummary.total, 10);
        assert.equal(allSummary.byCode.NGU, 2);
        for (const code of INTERVENTION_CODES) {
          if (code !== 'NGU') assert.equal(allSummary.byCode[code], 1, code);
        }
        assert.equal(allSummary.byGroup.new_knowledge, 5);
        assert.equal(allSummary.byGroup.control_gap, 2);
        assert.equal(allSummary.byGroup.expected_system, 2);
        assert.equal(allSummary.byGroup.connectivity, 1);
        assert.equal(allSummary.byRun[runId]?.LOT, 1);
        assert.equal(allSummary.byRun['(outside_run)']?.NGU, 1);
      } finally {
        readonlyDb.close();
      }

      const writableDb = openGatewayDatabase(h.gatewayDir);
      try {
        assert.throws(
          () => writableDb.prepare("UPDATE interventions SET note = 'sửa trộm'").run(),
          /interventions is append-only/,
        );
        assert.throws(
          () => writableDb.prepare('DELETE FROM interventions').run(),
          /interventions is append-only/,
        );
      } finally {
        writableDb.close();
      }

      const traces = h.gateway.trace.list({ limit: 200 });
      assert.ok(traces.some((row) => row.tool === 'start_grading_run' && row.objectId === runId && row.outcome === 'ok'));
      assert.ok(traces.some((row) => row.tool === 'close_grading_run' && row.objectId === runId && row.outcome === 'ok'));
      assert.equal(
        traces.filter((row) => row.tool === 'log_intervention' && row.outcome === 'ok').length,
        10,
      );
      assert.ok(traces.some((row) => row.tool === 'log_intervention' && row.ruleId === 'INTERVENTION.INVALID_CODE'));
      assert.ok(traces.some((row) => row.tool === 'list_interventions' && row.outcome === 'ok'));
    } finally {
      await mcp.close();
    }
  } finally {
    await h.close();
  }
});
