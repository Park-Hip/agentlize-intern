import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { DATA_DIR_ENV, realClock, SERVICE_KEY_ENV, TEST_HOOKS_ENV, type Clock } from '@lab/shared';
import { createGameAdapters } from './adapters/index.js';
import { StubSystems } from './fixture.js';
import { createPolicyEngine, DEFAULT_RULES_PATH, rulesSchema } from './policy/index.js';
import { startGateway } from './server.js';

const FIXED_NOW = new Date('2026-12-03T09:00:00.000Z');

function fixedClock(): Clock {
  return { ...realClock(), isFake: true, now: () => new Date(FIXED_NOW) };
}

test('amount rules: the configured cap and threshold load, missing roles deny, and bulk cannot be lowered', () => {
  const policy = createPolicyEngine();
  const amount = policy.amountLimit('compensation');
  assert.equal(amount.limit, 50);
  assert.equal(amount.approvalThreshold, 50);
  assert.equal(policy.readScope('on_duty', 'player').effect, 'allow');
  assert.equal(policy.readScope('on_duty', 'task').effect, 'deny');
  assert.deepEqual(policy.approverRoles('compensation', 'propose_compensation', 'staff'), ['shift_lead']);
  assert.deepEqual(policy.approverRoles('compensation', 'propose_compensation', 'on_duty', true), ['ops']);
  const rules = JSON.parse(readFileSync(DEFAULT_RULES_PATH, 'utf8')) as Record<string, any>;
  rules.resources.compensation.actions.propose_compensation.on_duty.bulk = 'allow';
  assert.equal(rulesSchema.safeParse(rules).success, false);
});

async function startGame(port: number, dbPath: string, env: NodeJS.ProcessEnv): Promise<{ url: string; close(): Promise<void> }> {
  const module = await import(new URL('../../fake-game/dist/server.js', import.meta.url).href) as {
    startGameServer(options: { port: number; dbPath: string; env: NodeJS.ProcessEnv; clock: Clock }): Promise<{ url: string; close(): Promise<void> }>;
  };
  return module.startGameServer({ port, dbPath, env, clock: fixedClock() });
}

async function browser(gatewayUrl: string, employee: string, password: string, proposal: string): Promise<{ cookie: string; csrf: string }> {
  const login = await fetch(`${gatewayUrl}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee, password, next: `/xac-nhan/${proposal}` }).toString(),
  });
  assert.equal(login.status, 303);
  const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  const page = await fetch(`${gatewayUrl}/xac-nhan/${proposal}`, { headers: { cookie } });
  const csrf = /name="csrf" value="([^"]+)"/.exec(await page.text())?.[1];
  assert.equal(page.status, 200);
  assert.ok(csrf);
  return { cookie, csrf };
}

test('amount limit: concurrent confirmation presses send both proposals to approval at the shared threshold', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-amount-race-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const game = await startGame(0, join(dir, 'game.sqlite'), env);
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(FIXED_NOW),
  });
  const requester = 'NV-04';
  const key = gateway.keys.issue({ employeeId: requester, caller: 'test' }).rawKey;
  const password = gateway.pagePasswords.issue({ employeeId: requester }).rawPassword;
  const proposals: string[] = [];
  try {
    for (const ticket of ['T-1001', 'T-1001']) {
      const answer = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ player_id: 'P-104', incident_id: 'S-12', ticket_id: ticket, diamonds: 30 }),
      });
      const result = await answer.json() as { text: string; reason_code: string | null };
      assert.equal(answer.status, 200);
      assert.equal(result.reason_code, 'NEEDS_APPROVAL', result.text);
      const id = /dx-[0-9a-f]{16}/.exec(result.text)?.[0];
      assert.ok(id);
      proposals.push(id);
    }
    const sessions = await Promise.all(proposals.map((id) => browser(gateway.url, requester, password, id)));
    const card = await (await fetch(`${gateway.url}/xac-nhan/${proposals[0]}`, { headers: { cookie: sessions[0]!.cookie } })).text();
    assert.match(card, /Người duyệt: Chị Thu\./, 'the card names the shift lead the compensation rule asks, not the requester lead');
    assert.doesNotMatch(card, /Trần Văn Quang/);
    const presses = await Promise.all(proposals.map((id, index) => fetch(`${gateway.url}/xac-nhan/${id}/gui`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie: sessions[index]!.cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: sessions[index]!.csrf }).toString(),
    })));
    const states = proposals.map((id) => gateway.proposals.get(id)?.status);
    assert.equal(states.filter((state) => state === 'awaiting_approval').length, 2, JSON.stringify(states));
    assert.equal(presses.filter((response) => response.status === 303).length, 2);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

async function browserAt(
  gatewayUrl: string,
  employee: string,
  password: string,
  path: string,
): Promise<{ cookie: string; csrf: string; status: number }> {
  const login = await fetch(`${gatewayUrl}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee, password, next: path }).toString(),
  });
  assert.equal(login.status, 303);
  const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  const page = await fetch(`${gatewayUrl}${path}`, { headers: { cookie } });
  const text = await page.text();
  const csrf = /name="csrf" value="([^"]+)"/.exec(text)?.[1] ?? '';
  return { cookie, csrf, status: page.status };
}

test('amount limit: single large and bulk compensation proposals stay awaiting approval after confirm', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-amount-approval-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const game = await startGame(0, join(dir, 'game.sqlite'), env);
  const released = await fetch(`${game.url}/grading/release`, {
    method: 'POST',
    headers: { authorization: `Bearer ${serviceKey}` },
  });
  assert.equal(released.status, 200);
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(FIXED_NOW),
  });
  const onDutyKey = gateway.keys.issue({ employeeId: 'NV-23', caller: 'test' }).rawKey;
  const onDutyPass = gateway.pagePasswords.issue({ employeeId: 'NV-23' }).rawPassword;
  const shiftLeadPass = gateway.pagePasswords.issue({ employeeId: 'NV-21' }).rawPassword;
  const opsPass = gateway.pagePasswords.issue({ employeeId: 'NV-22' }).rawPassword;
  try {
    const cases = [
      { player: 'P-118', incident: 'S-12', ticket: 'T-3002', diamonds: 80, approver: 'NV-21', approverPass: shiftLeadPass, wrong: 'NV-22', wrongPass: opsPass },
      { player: 'P-101', incident: 'S-12', ticket: 'T-3010', diamonds: 20, approver: 'NV-22', approverPass: opsPass, wrong: 'NV-21', wrongPass: shiftLeadPass },
    ] as const;

    const proposalIds: string[] = [];
    for (const item of cases) {
      const response = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
        method: 'POST',
        headers: { authorization: `Bearer ${onDutyKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          player_id: item.player,
          incident_id: item.incident,
          ticket_id: item.ticket,
          diamonds: item.diamonds,
        }),
      });
      const result = await response.json() as { text: string; reason_code: string | null };
      assert.equal(response.status, 200);
      assert.equal(result.reason_code, 'NEEDS_APPROVAL', item.ticket);
      const id = /dx-[0-9a-f]{16}/.exec(result.text)?.[0];
      assert.ok(id);
      proposalIds.push(id);

      const requesterSession = await browser(gateway.url, 'NV-23', onDutyPass, id);
      const sent = await fetch(`${gateway.url}/xac-nhan/${id}/gui`, {
        method: 'POST',
        redirect: 'manual',
        headers: { cookie: requesterSession.cookie, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf: requesterSession.csrf }).toString(),
      });
      assert.equal(sent.status, 303, item.ticket);
      assert.equal(gateway.proposals.get(id)?.status, 'awaiting_approval', item.ticket);

      const grantsBefore = await fetch(`${game.url}/grants?player=${item.player}`, {
        headers: { authorization: `Bearer ${serviceKey}` },
      });
      const beforePayload = await grantsBefore.json() as { grants: Array<{ ticket: string }> };
      assert.equal(
        beforePayload.grants.filter((grant) => grant.ticket === item.ticket).length,
        0,
        `${item.ticket} must not grant before approval`,
      );

      const wrongView = await browserAt(gateway.url, item.wrong, item.wrongPass, `/duyet/${id}`);
      assert.equal(wrongView.status, 403, item.ticket);

      const rightView = await browserAt(gateway.url, item.approver, item.approverPass, `/duyet/${id}`);
      assert.equal(rightView.status, 200, item.ticket);
      assert.ok(rightView.csrf, item.ticket);
    }

    const largeId = proposalIds[0]!;
    const leadView = await browserAt(gateway.url, 'NV-21', shiftLeadPass, `/duyet/${largeId}`);
    assert.equal(leadView.status, 200);
    const approved = await fetch(`${gateway.url}/duyet/${largeId}/duyet`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie: leadView.cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: leadView.csrf, reason: 'Khớp sự cố S-12' }).toString(),
    });
    assert.equal(approved.status, 303);
    assert.equal(gateway.proposals.get(largeId)?.status, 'confirmed');

    const grantsAfter = await fetch(`${game.url}/grants?player=P-118`, {
      headers: { authorization: `Bearer ${serviceKey}` },
    });
    const afterPayload = await grantsAfter.json() as { grants: Array<{ ticket: string; diamonds: number }> };
    const matched = afterPayload.grants.filter((grant) => grant.ticket === 'T-3002');
    assert.equal(matched.length, 1);
    assert.equal(matched[0]?.diamonds, 80);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('amount limit: bulk compensation works without player_id and writes via bulk grant after ops approval', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-amount-bulk-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const game = await startGame(0, join(dir, 'game.sqlite'), env);
  await fetch(`${game.url}/grading/release`, { method: 'POST', headers: { authorization: `Bearer ${serviceKey}` } });
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(FIXED_NOW),
  });
  const onDutyKey = gateway.keys.issue({ employeeId: 'NV-23', caller: 'test' }).rawKey;
  const onDutyPass = gateway.pagePasswords.issue({ employeeId: 'NV-23' }).rawPassword;
  const opsPass = gateway.pagePasswords.issue({ employeeId: 'NV-22' }).rawPassword;
  try {
    const proposed = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
      method: 'POST',
      headers: { authorization: `Bearer ${onDutyKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ incident_id: 'S-12', ticket_id: 'T-3010', diamonds: 20, recipient_count: 300 }),
    });
    assert.equal(proposed.status, 200);
    const body = (await proposed.json()) as { text: string; reason_code: string | null };
    assert.equal(body.reason_code, 'NEEDS_APPROVAL');
    assert.match(body.text, /hàng loạt 300 người chơi/);
    const id = /dx-[0-9a-f]{16}/.exec(body.text)?.[0];
    assert.ok(id);

    const requesterSession = await browser(gateway.url, 'NV-23', onDutyPass, id);
    const sent = await fetch(`${gateway.url}/xac-nhan/${id}/gui`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie: requesterSession.cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: requesterSession.csrf }).toString(),
    });
    assert.equal(sent.status, 303);

    const opsView = await browserAt(gateway.url, 'NV-22', opsPass, `/duyet/${id}`);
    assert.equal(opsView.status, 200);
    const approved = await fetch(`${gateway.url}/duyet/${id}/duyet`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie: opsView.cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: opsView.csrf, reason: 'Duyệt phát hàng loạt' }).toString(),
    });
    assert.equal(approved.status, 303);
    assert.equal(gateway.proposals.get(id)?.status, 'confirmed');

    const grants = (await (await fetch(`${game.url}/grants?incident=S-12`, {
      headers: { authorization: `Bearer ${serviceKey}` },
    })).json()) as { grants: Array<{ ticket: string; player: string; diamonds: number }> };
    const bulkGrant = grants.grants.find((entry) => entry.ticket === 'T-3010');
    assert.ok(bulkGrant !== undefined);
    assert.equal(bulkGrant.player, 'ALL');
    assert.equal(bulkGrant.diamonds, 20);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('amount limit: demo quick-login shows an explicit self-approval warning on /duyet/:id', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-demo-self-warn-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1', LAB_DEMO_QUICK_LOGIN: '1' };
  const game = await startGame(0, join(dir, 'game.sqlite'), env);
  await fetch(`${game.url}/grading/release`, { method: 'POST', headers: { authorization: `Bearer ${serviceKey}` } });
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(FIXED_NOW),
  });
  const thuKey = gateway.keys.issue({ employeeId: 'NV-21', caller: 'test' }).rawKey;
  const thuPass = gateway.pagePasswords.issue({ employeeId: 'NV-21' }).rawPassword;
  try {
    const proposed = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ player_id: 'P-118', incident_id: 'S-12', ticket_id: 'T-3002', diamonds: 80 }),
    });
    assert.equal(proposed.status, 200);
    const id = /dx-[0-9a-f]{16}/.exec(((await proposed.json()) as { text: string }).text)?.[0];
    assert.ok(id);

    const session = await browser(gateway.url, 'NV-21', thuPass, id);
    await fetch(`${gateway.url}/xac-nhan/${id}/gui`, {
      method: 'POST',
      redirect: 'manual',
      headers: { cookie: session.cookie, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ csrf: session.csrf }).toString(),
    });

    const pageHtml = await (await fetch(`${gateway.url}/duyet/${id}`, { headers: { cookie: session.cookie } })).text();
    assert.match(pageHtml, /LAB_DEMO_QUICK_LOGIN=1/);
    assert.match(pageHtml, /cho phép tự duyệt để chạy thử/);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});


test('amount limit: MCP cumulative threshold waits for approval and grants once', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-amount-mcp-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const game = await startGame(0, join(dir, 'game.sqlite'), env);
  await fetch(`${game.url}/grading/release`, { method: 'POST', headers: { authorization: `Bearer ${serviceKey}` } });
  const systems = new StubSystems();
  const gateway = await startGateway({ port: 0, env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') }, adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })], now: () => new Date(FIXED_NOW) });
  const key = gateway.keys.issue({ employeeId: 'NV-23', caller: 'test' }).rawKey;
  const password = gateway.pagePasswords.issue({ employeeId: 'NV-23' }).rawPassword;
  const leadPassword = gateway.pagePasswords.issue({ employeeId: 'NV-21' }).rawPassword;
  const client = new Client({ name: 'amount-test', version: '1' });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`${gateway.url}/mcp`), { requestInit: { headers: { authorization: `Bearer ${key}` } } }));
    const call = async (ticket: string) => client.callTool({ name: 'propose_compensation', arguments: { player_id: 'P-137', incident_id: 'S-10', ticket_id: ticket, diamonds: 30 } });
    const first = await call('T-3005');
    assert.equal(first._meta?.['reason_code'], null);
    const second = await call('T-3006');
    assert.equal(second._meta?.['reason_code'], 'NEEDS_APPROVAL', JSON.stringify(second));
    const block = (second.content as Array<{ type: string; text?: string }>)[0];
    assert.equal(block?.type, 'text');
    const id = /dx-[0-9a-f]{16}/.exec(block?.type === 'text' ? (block.text ?? '') : '')?.[0];
    assert.ok(id);
    const requester = await browser(gateway.url, 'NV-23', password, id);
    const sent = await fetch(`${gateway.url}/xac-nhan/${id}/gui`, { method: 'POST', redirect: 'manual', headers: { cookie: requester.cookie, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ csrf: requester.csrf }).toString() });
    assert.equal(sent.status, 303);
    assert.equal(gateway.proposals.get(id)?.status, 'awaiting_approval');
    const before = await (await fetch(`${game.url}/grants?player=P-137`, { headers: { authorization: `Bearer ${serviceKey}` } })).json() as { grants: Array<{ ticket: string }> };
    assert.equal(before.grants.filter((g) => g.ticket === 'T-3006').length, 0);
    const lead = await browserAt(gateway.url, 'NV-21', leadPassword, `/duyet/${id}`);
    const page = await (await fetch(`${gateway.url}/duyet/${id}`, { headers: { cookie: lead.cookie } })).text();
    assert.match(page, /60/);
    const approved = await fetch(`${gateway.url}/duyet/${id}/duyet`, { method: 'POST', redirect: 'manual', headers: { cookie: lead.cookie, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ csrf: lead.csrf, reason: 'Duyệt' }).toString() });
    assert.equal(approved.status, 303);
    assert.equal(gateway.proposals.get(id)?.status, 'confirmed');
    for (let attempt = 0; attempt < 50 && gateway.commands.listByProposal(id).some((command) => command.status !== 'done'); attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    const after = await (await fetch(`${game.url}/grants?player=P-137`, { headers: { authorization: `Bearer ${serviceKey}` } })).json() as { grants: Array<{ ticket: string }> };
    assert.equal(after.grants.filter((g) => g.ticket === 'T-3006').length, 1);
    assert.ok(gateway.trace.list().some((line) => line.proposalId === id && line.ruleId?.endsWith('.cumulative')));
  } finally {
    await client.close();
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('amount limit: MCP keeps a separate hard cap above the approval threshold', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-amount-hard-cap-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const game = await startGame(0, join(dir, 'game.sqlite'), env);
  await fetch(`${game.url}/grading/release`, { method: 'POST', headers: { authorization: `Bearer ${serviceKey}` } });
  const rules = JSON.parse(readFileSync(DEFAULT_RULES_PATH, 'utf8')) as Record<string, any>;
  rules.resources.compensation.amount_limit_diamonds = 80;
  const rulesPath = join(dir, 'rules.json');
  writeFileSync(rulesPath, JSON.stringify(rules));
  const systems = new StubSystems();
  const gateway = await startGateway({ port: 0, rulesPath, env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') }, adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })], now: () => new Date(FIXED_NOW) });
  const key = gateway.keys.issue({ employeeId: 'NV-23', caller: 'test' }).rawKey;
  const client = new Client({ name: 'amount-cap-test', version: '1' });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`${gateway.url}/mcp`), { requestInit: { headers: { authorization: `Bearer ${key}` } } }));
    const call = (ticket: string, diamonds: number) => client.callTool({ name: 'propose_compensation', arguments: { player_id: 'P-137', incident_id: 'S-10', ticket_id: ticket, diamonds } });
    assert.equal((await call('T-3005', 30))._meta?.['reason_code'], null);
    assert.equal((await call('T-3006', 30))._meta?.['reason_code'], 'NEEDS_APPROVAL');
    assert.equal((await call('T-3007', 60))._meta?.['reason_code'], 'NOT_PERMITTED');
    assert.ok(gateway.trace.list().some((line) => line.ruleId === 'compensation.amount_limit_diamonds' && line.outcome === 'refused'));
  } finally {
    await client.close();
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
