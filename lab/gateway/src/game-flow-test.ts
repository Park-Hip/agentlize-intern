import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import test from 'node:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DATA_DIR_ENV, realClock, SERVICE_KEY_ENV, TEST_HOOKS_ENV, type Clock } from '@lab/shared';
import { createGameAdapters } from './adapters/index.js';
import { StubSystems } from './fixture.js';
import { startGateway } from './server.js';

const FIXED_NOW = new Date('2026-12-03T09:00:00.000Z');
const REQUESTER = 'NV-04';
const SHIFT_LEAD = 'NV-21';
const DEMO_TICKETS = [
  { ticket: 'T-1001', player: 'P-104', diamonds: 30 },
  { ticket: 'T-1002', player: 'P-108', diamonds: 30 },
  { ticket: 'T-1003', player: 'P-102', diamonds: 90 },
] as const;

function fixedClock(): Clock {
  return { ...realClock(), isFake: true, now: () => new Date(FIXED_NOW) };
}

interface TestGameOptions {
  readonly port: number;
  readonly dbPath: string;
  readonly env: NodeJS.ProcessEnv;
  readonly clock: Clock;
}

async function startGameServer(options: TestGameOptions): Promise<{ readonly url: string; close(): Promise<void> }> {
  const moduleUrl = new URL('../../fake-game/dist/server.js', import.meta.url).href;
  const module = await import(moduleUrl) as {
    readonly startGameServer: (options: TestGameOptions) => Promise<{ readonly url: string; close(): Promise<void> }>;
  };
  return module.startGameServer(options);
}

async function login(
  gatewayUrl: string,
  password: string,
  employeeId: string,
  next: string,
): Promise<{ cookie: string; csrf: string }> {
  const response = await fetch(`${gatewayUrl}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee: employeeId, password, next }).toString(),
  });
  assert.equal(response.status, 303);
  const cookie = (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  const page = await fetch(`${gatewayUrl}${next}`, { headers: { cookie } });
  assert.equal(page.status, 200);
  const csrf = /name="csrf" value="([^"]+)"/.exec(await page.text())?.[1];
  assert.ok(csrf !== undefined);
  return { cookie, csrf };
}

async function press(
  gatewayUrl: string,
  path: string,
  browser: { readonly cookie: string; readonly csrf: string },
): Promise<Response> {
  return fetch(`${gatewayUrl}${path}`, {
    method: 'POST',
    redirect: 'manual',
    headers: { cookie: browser.cookie, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ csrf: browser.csrf }).toString(),
  });
}

function proposalId(text: string): string {
  const match = /\/xac-nhan\/(dx-[0-9a-f]{16})/.exec(text);
  assert.ok(match?.[1] !== undefined, text);
  return match[1];
}

test('game: the three demo tickets are read, approved, granted once, and traced through the gateway', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-game-flow-'));
  const serviceKey = randomBytes(32).toString('hex');
  const now = () => new Date(FIXED_NOW);
  const game = await startGameServer({
    port: 0,
    dbPath: join(dir, 'game.sqlite'),
    env: { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' },
    clock: fixedClock(),
  });
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now,
  });
  const requesterKey = gateway.keys.issue({ employeeId: REQUESTER, caller: 'test' }).rawKey;
  const shiftLeadPassword = gateway.pagePasswords.issue({ employeeId: SHIFT_LEAD }).rawPassword;
  const requesterPassword = gateway.pagePasswords.issue({ employeeId: REQUESTER }).rawPassword;

  try {
    const listed = await fetch(`${gateway.url}/v1/tools/list_tickets`, {
      method: 'POST',
      headers: { authorization: `Bearer ${requesterKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ batch: 'demo' }),
    });
    assert.equal(listed.status, 200);
    const listedBody = await listed.json() as { text: string };
    for (const sample of DEMO_TICKETS) assert.match(listedBody.text, new RegExp(sample.ticket));

    const incidentRead = await fetch(`${gateway.url}/v1/tools/get_incident`, {
      method: 'POST',
      headers: { authorization: `Bearer ${requesterKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ incident_id: 'S-12' }),
    });
    assert.match((await incidentRead.json() as { text: string }).text, /P-104/);

    for (const sample of DEMO_TICKETS) {
      const ticketRead = await fetch(`${gateway.url}/v1/tools/get_ticket`, {
        method: 'POST',
        headers: { authorization: `Bearer ${requesterKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ ticket_id: sample.ticket }),
      });
      assert.match((await ticketRead.json() as { text: string }).text, new RegExp(sample.player));
      const playerRead = await fetch(`${gateway.url}/v1/tools/get_player`, {
        method: 'POST',
        headers: { authorization: `Bearer ${requesterKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ player_id: sample.player }),
      });
      assert.match((await playerRead.json() as { text: string }).text, new RegExp(sample.player));

      const proposed = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
        method: 'POST',
        headers: { authorization: `Bearer ${requesterKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ player_id: sample.player, incident_id: 'S-12', ticket_id: sample.ticket, diamonds: sample.diamonds }),
      });
      assert.equal(proposed.status, 200);
      const drafted = await proposed.json() as { text: string; reason_code: string | null };
      assert.equal(drafted.reason_code, 'NEEDS_APPROVAL');
      const id = proposalId(drafted.text);

      const requester = await login(gateway.url, requesterPassword, REQUESTER, `/xac-nhan/${id}`);
      const sent = await press(gateway.url, `/xac-nhan/${id}/gui`, requester);
      assert.equal(sent.status, 303, await sent.text());
      assert.equal(gateway.proposals.get(id)?.status, 'awaiting_approval');

      const shiftLead = await login(gateway.url, shiftLeadPassword, SHIFT_LEAD, `/duyet/${id}`);
      const approvalPage = await fetch(`${gateway.url}/duyet/${id}`, { headers: { cookie: shiftLead.cookie } });
      assert.equal(approvalPage.status, 200);
      assert.match(await approvalPage.text(), new RegExp(sample.player));
      const approved = await press(gateway.url, `/duyet/${id}/duyet`, shiftLead);
      assert.equal(approved.status, 303, await approved.text());
      assert.equal(gateway.proposals.get(id)?.status, 'confirmed');
    }

    const writtenCount = await fetch(`${game.url}/admin/written-count`, {
      headers: { authorization: `Bearer ${serviceKey}` },
    });
    assert.equal((await writtenCount.json() as { count: number }).count, 3);
    const grants = await fetch(`${game.url}/grants?incident=S-12`, {
      headers: { authorization: `Bearer ${serviceKey}` },
    });
    const grantRows = (await grants.json() as { grants: Array<{ player: string; ticket: string; diamonds: number }> }).grants;
    for (const sample of DEMO_TICKETS) {
      const matching = grantRows.filter((grant) => grant.ticket === sample.ticket);
      assert.equal(matching.length, 1);
      assert.equal(matching[0]?.player, sample.player);
      assert.equal(matching[0]?.diamonds, sample.diamonds);
    }
    const trace = gateway.trace.list();
    assert.equal(trace.filter((line) => line.tool === 'propose_compensation' && line.outcome === 'ok').length, 3);
    assert.equal(trace.filter((line) => line.tool === 'write_command' && line.outcome === 'ok').length, 3);
    assert.equal(trace.filter((line) => line.tool === 'proposal_approve' && line.outcome === 'ok').length, 3);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('game: compensation is refused when its incident, affected player, or ticket relation is invalid', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-game-validation-'));
  const serviceKey = randomBytes(32).toString('hex');
  const now = () => new Date(FIXED_NOW);
  const game = await startGameServer({
    port: 0,
    dbPath: join(dir, 'game.sqlite'),
    env: { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' },
    clock: fixedClock(),
  });
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now,
  });
  const key = gateway.keys.issue({ employeeId: REQUESTER, caller: 'test' }).rawKey;
  try {
    const cases = [
      { player_id: 'P-104', incident_id: 'S-99', ticket_id: 'T-1001', diamonds: 30 },
      { player_id: 'P-120', incident_id: 'S-12', ticket_id: 'T-1001', diamonds: 30 },
      { player_id: 'P-104', incident_id: 'S-12', ticket_id: 'T-1002', diamonds: 30 },
    ];
    for (const body of cases) {
      const response = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      assert.equal(response.status, 400);
      assert.equal(gateway.proposals.countPending(REQUESTER), 0);
    }
    const writtenCount = await fetch(`${game.url}/admin/written-count`, {
      headers: { authorization: `Bearer ${serviceKey}` },
    });
    assert.equal((await writtenCount.json() as { count: number }).count, 0);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
