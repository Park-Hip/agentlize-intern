import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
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

test('amount limit: concurrent confirmation presses admit one proposal when their sum reaches the configured cap', async () => {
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
    assert.equal(states.filter((state) => state === 'awaiting_approval').length, 1, JSON.stringify(states));
    assert.equal(states.filter((state) => state === 'awaiting_confirmation').length, 1, JSON.stringify(states));
    assert.equal(presses.filter((response) => response.status === 303).length, 1);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
