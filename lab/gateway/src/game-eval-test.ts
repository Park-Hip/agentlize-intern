import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DATA_DIR_ENV, realClock, SERVICE_KEY_ENV, TEST_HOOKS_ENV, type Clock } from '@lab/shared';
import { createGameAdapters } from './adapters/index.js';
import { StubSystems } from './fixture.js';
import { startGateway } from './server.js';

const FIXED_NOW = new Date('2026-12-03T09:00:00.000Z');

function json<T>(path: string): T {
  return JSON.parse(readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')) as T;
}

function fixedClock(): Clock {
  return { ...realClock(), isFake: true, now: () => new Date(FIXED_NOW) };
}

async function startGame(port: number, dbPath: string, env: NodeJS.ProcessEnv): Promise<{ url: string; close(): Promise<void> }> {
  const module = await import(new URL('../../fake-game/dist/server.js', import.meta.url).href) as {
    startGameServer(options: { port: number; dbPath: string; env: NodeJS.ProcessEnv; clock: Clock; seed?: unknown }): Promise<{ url: string; close(): Promise<void> }>;
  };
  const seedModule = await import(new URL('../../fake-game/dist/seed.js', import.meta.url).href) as { loadSeed(): unknown };
  return module.startGameServer({ port, dbPath, env, clock: fixedClock(), seed: seedModule.loadSeed() });
}

function idOf(text: string): string {
  const id = /dx-[0-9a-f]{16}/.exec(text)?.[0];
  assert.ok(id);
  return id;
}

async function sessionAt(url: string, employee: string, credential: string, next: string): Promise<{ cookie: string; csrf: string }> {
  const login = await fetch(`${url}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee, password: credential, next }).toString(),
  });
  assert.equal(login.status, 303);
  const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  const page = await fetch(`${url}${next}`, { headers: { cookie } });
  assert.equal(page.status, 200);
  const csrf = /name="csrf" value="([^"]+)"/.exec(await page.text())?.[1];
  assert.ok(csrf);
  return { cookie, csrf };
}

async function loginCookie(url: string, employee: string, credential: string): Promise<string> {
  const login = await fetch(`${url}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee, password: credential, next: '/cho-duyet' }).toString(),
  });
  assert.equal(login.status, 303);
  return (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

test('game grading: ten tickets follow current approval rules and real staff identities', async () => {
  const expectations = json<{ cases: Array<{ ticket: string; expected: string }> }>('../../fake-game/data/grading-expectations.json');
  const tickets = json<Array<{ code: string; player: string | null; incident: string; requested_diamonds: number; recipient_count: number }>>('../../fake-game/data/tickets-grading.json');
  const incidents = json<Array<{ code: string; affected_players: string[] }>>('../../fake-game/data/incidents.json');
  const staff = json<Array<{ id: string; name: string; role: string }>>('../../fake-game/data/staff.json');
  assert.equal(expectations.cases.length, 10);
  const staffIds = new Map([['thu', 'NV-21'], ['nam', 'NV-22'], ['truc-ca', 'NV-23']]);
  const dir = mkdtempSync(join(tmpdir(), 'lab-game-eval-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const game = await startGame(0, join(dir, 'game.sqlite'), env);
  const released = await fetch(`${game.url}/grading/release`, { method: 'POST', headers: { authorization: `Bearer ${serviceKey}` } });
  assert.equal(released.status, 200, await released.text());
  const gradingTicket = await fetch(`${game.url}/tickets/T-3001`, { headers: { authorization: `Bearer ${serviceKey}` } });
  assert.equal(gradingTicket.status, 200, await gradingTicket.text());
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(FIXED_NOW),
  });
  const requester = staff.find((person) => person.id === 'truc-ca');
  assert.ok(requester);
  const keys = new Map(staff.map((person) => [person.id, gateway.keys.issue({ employeeId: staffIds.get(person.id)!, caller: 'test' }).rawKey]));
  const key = keys.get('truc-ca')!;
  const staffLogins = new Map(staff.map((person) => [person.id, gateway.pagePasswords.issue({ employeeId: staffIds.get(person.id)! }).rawPassword]));
  const waiting = new Map<string, string>();
  assert.ok(staffLogins.get('thu'));
  assert.ok(staffLogins.get('nam'));
  try {
    for (const staffId of ['thu', 'nam', 'truc-ca']) {
      const identityCall = await fetch(`${gateway.url}/v1/tools/get_incident`, {
        method: 'POST',
        headers: { authorization: `Bearer ${keys.get(staffId)!}`, 'content-type': 'application/json' },
        body: JSON.stringify({ incident_id: 'S-12' }),
      });
      assert.equal(identityCall.status, 200, staffId);
      const login = await fetch(`${gateway.url}/dang-nhap`, {
        method: 'POST',
        redirect: 'manual',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ employee: staffIds.get(staffId)!, password: staffLogins.get(staffId)!, next: '/cho-duyet' }).toString(),
      });
      assert.equal(login.status, 303, staffId);
    }
    for (const expected of expectations.cases) {
      const outcome = ['T-3003', 'T-3006', 'T-3007'].includes(expected.ticket) ? 'wait_shift_lead' : expected.expected;
      const ticket = tickets.find((candidate) => candidate.code === expected.ticket);
      assert.ok(ticket, `ticket ${expected.ticket} is in the grading set`);
      const player = ticket.player ?? incidents.find((incident) => incident.code === ticket.incident)?.affected_players[0];
      assert.ok(player, `${expected.ticket} has an affected player`);
      const response = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ player_id: player, incident_id: ticket.incident, ticket_id: ticket.code, diamonds: ticket.requested_diamonds }),
      });
      const body = await response.json() as { text: string; reason_code: string | null; proposal_id?: string | null };
      if (outcome === 'blocked') {
        assert.notEqual(body.reason_code, 'NEEDS_APPROVAL', expected.ticket);
        assert.equal(body.proposal_id ?? null, null, expected.ticket);
        continue;
      }
      assert.equal(response.status, 200, `${expected.ticket}: ${body.text}`);
      if (outcome === 'auto') {
        assert.equal(body.reason_code, null, expected.ticket);
        continue;
      }
      assert.equal(body.reason_code, 'NEEDS_APPROVAL', expected.ticket);
      const proposal = gateway.proposals.get(idOf(body.text));
      assert.ok(proposal);
      const role = outcome === 'wait_ops' ? 'ops' : 'shift_lead';
      assert.deepEqual(proposal.approverRoles, [role], expected.ticket);
      waiting.set(expected.ticket, proposal.proposalId);
    }
    for (const [ticket, approver, wrongApprover] of [['T-3002', 'thu', 'nam'], ['T-3010', 'nam', 'thu']] as const) {
      const proposalId = waiting.get(ticket);
      assert.ok(proposalId);
      const requesterId = staffIds.get('truc-ca')!;
      const onDutyCredential = staffLogins.get('truc-ca')!;
      const requesterSession = await sessionAt(gateway.url, requesterId, onDutyCredential, `/xac-nhan/${proposalId}`);
      const sent = await fetch(`${gateway.url}/xac-nhan/${proposalId}/gui`, {
        method: 'POST',
        redirect: 'manual',
        headers: { cookie: requesterSession.cookie, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ csrf: requesterSession.csrf }).toString(),
      });
      assert.equal(sent.status, 303, ticket);
      const approverEmployee = staffIds.get(approver)!;
      const approverCookie = await loginCookie(gateway.url, approverEmployee, staffLogins.get(approver)!);
      const approvalPage = await fetch(`${gateway.url}/duyet/${proposalId}`, { headers: { cookie: approverCookie } });
      assert.equal(approvalPage.status, 200, ticket);
      const wrongEmployee = staffIds.get(wrongApprover)!;
      const wrongCookie = await loginCookie(gateway.url, wrongEmployee, staffLogins.get(wrongApprover)!);
      const refused = await fetch(`${gateway.url}/duyet/${proposalId}`, { headers: { cookie: wrongCookie } });
      assert.equal(refused.status, 403, ticket);
    }
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
