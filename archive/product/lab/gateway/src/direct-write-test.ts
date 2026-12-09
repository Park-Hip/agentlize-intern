import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import test from 'node:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DATA_DIR_ENV, realClock, SERVICE_KEY_ENV, TEST_HOOKS_ENV, type Clock } from '@lab/shared';
import { createGameAdapters } from './adapters/index.js';
import { StubSystems } from './fixture.js';
import { startGateway } from './server.js';

const AT = new Date('2026-12-03T09:00:00.000Z');

test('direct write: a below-threshold grant writes without confirmation and keeps one idempotent command trace', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-direct-write-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const clock: Clock = { ...realClock(), isFake: true, now: () => new Date(AT) };
  const module = await import(new URL('../../fake-game/dist/server.js', import.meta.url).href) as {
    startGameServer(options: { port: number; dbPath: string; env: NodeJS.ProcessEnv; clock: Clock }): Promise<{ url: string; close(): Promise<void> }>;
  };
  const game = await module.startGameServer({ port: 0, dbPath: join(dir, 'game.sqlite'), env, clock });
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(AT),
  });
  const key = gateway.keys.issue({ employeeId: 'NV-23', caller: 'test' }).rawKey;
  try {
    const response = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ player_id: 'P-104', incident_id: 'S-12', ticket_id: 'T-1001', diamonds: 30 }),
    });
    const result = await response.json() as { text: string; reason_code: string | null };
    assert.equal(response.status, 200, result.text);
    assert.equal(result.reason_code, null);
    assert.doesNotMatch(result.text, /xac-nhan/);
    const proposalId = /dx-[0-9a-f]{16}/.exec(result.text)?.[0];
    assert.ok(proposalId, result.text);
    const proposal = gateway.proposals.get(proposalId);
    assert.equal(proposal?.status, 'confirmed');
    const commands = gateway.commands.listByProposal(proposalId);
    assert.equal(commands.length, 1);
    assert.ok(commands[0]?.idempotencyKey);
    assert.equal(gateway.trace.list().filter((line) => line.proposalId === proposalId && line.tool === 'propose_compensation').length, 1);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('direct write: a role configured with allow drafts a confirmation card instead of failing direct write', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-allow-card-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const clock: Clock = { ...realClock(), isFake: true, now: () => new Date(AT) };
  const module = (await import(new URL('../../fake-game/dist/server.js', import.meta.url).href)) as {
    startGameServer(options: {
      port: number;
      dbPath: string;
      env: NodeJS.ProcessEnv;
      clock: Clock;
    }): Promise<{ url: string; close(): Promise<void> }>;
  };
  const game = await module.startGameServer({ port: 0, dbPath: join(dir, 'game.sqlite'), env, clock });
  const systems = new StubSystems();
  const gwDir = join(dir, 'gateway');
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: gwDir },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(AT),
  });
  const rulesPath = join(gwDir, 'rules.json');
  const rules = JSON.parse(readFileSync(rulesPath, 'utf8')) as {
    resources: { compensation: { actions: { propose_compensation: { shift_lead: { effect: string } } } } };
  };
  rules.resources.compensation.actions.propose_compensation.shift_lead.effect = 'allow';
  writeFileSync(rulesPath, `${JSON.stringify(rules, null, 2)}\n`, 'utf8');

  const key = gateway.keys.issue({ employeeId: 'NV-21', caller: 'test' }).rawKey;
  try {
    const response = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ player_id: 'P-104', incident_id: 'S-12', ticket_id: 'T-1001', diamonds: 30 }),
    });
    const result = (await response.json()) as { text: string; reason_code: string | null };
    assert.equal(response.status, 200, result.text);
    assert.equal(result.reason_code, null);
    assert.match(result.text, /\/xac-nhan\/dx-[0-9a-f]{16}/);
    const proposalId = /dx-[0-9a-f]{16}/.exec(result.text)?.[0];
    assert.ok(proposalId, result.text);
    assert.equal(gateway.proposals.get(proposalId)?.status, 'awaiting_confirmation');
    assert.equal(gateway.commands.listByProposal(proposalId).length, 0);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
