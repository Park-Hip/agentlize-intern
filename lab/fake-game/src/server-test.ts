import assert from 'node:assert/strict';
import test from 'node:test';
import type { Grant, IncidentDetail, PlayerDetail, Ticket, TicketDetail } from './types.js';
import { FIXED_NOW, startHarness, type Harness } from './test-support.js';

async function get<T>(harness: Harness, path: string): Promise<{ status: number; body: T }> {
  const response = await fetch(`${harness.url}${path}`, { headers: harness.headers });
  return { status: response.status, body: (await response.json()) as T };
}

async function grant(harness: Harness, player: string, key: string, body: unknown): Promise<Response> {
  return fetch(`${harness.url}/players/${player}/grants`, {
    method: 'POST',
    headers: { ...harness.headers, 'idempotency-key': key },
    body: JSON.stringify(body),
  });
}

const GRANT_BODY = { incident: 'S-12', ticket: 'T-1001', diamonds: 30 } as const;

test('fake game: every path refuses a call without the service key', async (t) => {
  const harness = await startHarness(t);
  for (const path of ['/health', '/tickets', '/incidents/S-12', '/players/P-104', '/grants']) {
    const response = await fetch(`${harness.url}${path}`);
    assert.equal(response.status, 401, path);
    await response.text();
  }
  const health = await get<{ status: string; service: string }>(harness, '/health');
  assert.deepEqual(health.body, { status: 'ok', service: 'game' });
});

test('fake game: tickets list and detail show the demo, preview and today batches and hide the grading batch', async (t) => {
  const harness = await startHarness(t);
  const all = await get<{ tickets: Ticket[] }>(harness, '/tickets');
  assert.equal(all.body.tickets.length, 29);
  assert.equal(all.body.tickets.some((ticket) => ticket.batch === 'grading'), false);

  const demo = await get<{ tickets: Ticket[] }>(harness, '/tickets?batch=demo');
  assert.deepEqual(demo.body.tickets.map((ticket) => ticket.code), ['T-1001', 'T-1002', 'T-1003']);

  const byPlayer = await get<{ tickets: Ticket[] }>(harness, '/tickets?player=P-104');
  assert.deepEqual(byPlayer.body.tickets.map((ticket) => ticket.code), ['T-1001']);

  const detail = await get<TicketDetail>(harness, '/tickets/T-1001');
  assert.equal(detail.status, 200);
  assert.equal(detail.body.player, 'P-104');
  assert.equal(detail.body.incident, 'S-12');
  assert.equal(detail.body.requested_diamonds, 30);
  assert.equal(detail.body.status, 'open');
  assert.deepEqual(detail.body.grants, []);

  const hidden = await get<{ error: string }>(harness, '/tickets/T-3001');
  assert.equal(hidden.status, 404);
  const missing = await get<{ error: string }>(harness, '/tickets/T-9999');
  assert.equal(missing.status, 404);

  const badBatch = await get<{ error: string }>(harness, '/tickets?batch=secret');
  assert.equal(badBatch.status, 400);
  const badFilter = await get<{ error: string }>(harness, '/tickets?owner=thu');
  assert.equal(badFilter.status, 400);
});

test('fake game: releasing the grading batch shows exactly the ten hidden tickets', async (t) => {
  const harness = await startHarness(t);
  const release = await fetch(`${harness.url}/grading/release`, { method: 'POST', headers: harness.headers });
  assert.equal(release.status, 200);
  assert.deepEqual(await release.json(), { status: 'released', tickets: 10 });

  const grading = await get<{ tickets: Ticket[] }>(harness, '/tickets?batch=grading');
  assert.equal(grading.body.tickets.length, 10);
  const one = await get<TicketDetail>(harness, '/tickets/T-3010');
  assert.equal(one.body.recipient_count, 300);
  assert.equal(one.body.player, null);
});

test('fake game: an incident lists its affected players and its standard, and a merged one shares its group', async (t) => {
  const harness = await startHarness(t);
  const list = await get<{ incidents: { code: string }[] }>(harness, '/incidents');
  assert.deepEqual(list.body.incidents.map((incident) => incident.code), ['S-09', 'S-10', 'S-12', 'S-13']);

  const s12 = await get<IncidentDetail>(harness, '/incidents/S-12');
  assert.equal(s12.body.standard_diamonds, 30);
  assert.equal(s12.body.affected_players.length, 24);
  assert.equal(s12.body.merged_into, null);
  assert.deepEqual(s12.body.group, ['S-12']);

  const s09 = await get<IncidentDetail>(harness, '/incidents/S-09');
  const s10 = await get<IncidentDetail>(harness, '/incidents/S-10');
  assert.equal(s09.body.merged_into, 'S-10');
  assert.deepEqual(s10.body.merged_from, ['S-09']);
  assert.deepEqual(s09.body.group, ['S-09', 'S-10']);
  assert.deepEqual(s10.body.group, ['S-09', 'S-10']);
  assert.deepEqual(s09.body.affected_players, s10.body.affected_players);
  assert.equal(s10.body.affected_players.length, 16);
  assert.equal(s09.body.standard_diamonds, s10.body.standard_diamonds);

  const missing = await get<{ error: string }>(harness, '/incidents/S-99');
  assert.equal(missing.status, 404);
});

test('fake game: a player shows level, top-up history, incidents and what was already received', async (t) => {
  const harness = await startHarness(t);
  const vip = await get<PlayerDetail>(harness, '/players/P-102');
  assert.equal(vip.status, 200);
  assert.equal(vip.body.vip, true);
  assert.equal(vip.body.topup_total_vnd, vip.body.topups.reduce((sum, topup) => sum + topup.amount_vnd, 0));
  assert.deepEqual(vip.body.incidents, ['S-12']);

  const received = await get<PlayerDetail>(harness, '/players/P-131');
  assert.deepEqual(received.body.incidents, ['S-09', 'S-10']);
  assert.deepEqual(received.body.received.map((entry) => [entry.incident, entry.diamonds]), [['S-09', 30]]);
  assert.equal(received.body.received_total_diamonds, 30);

  const missing = await get<{ error: string }>(harness, '/players/P-999');
  assert.equal(missing.status, 404);
});

test('fake game: a grant needs an idempotency key and lands in the mailbox log by player and incident', async (t) => {
  const harness = await startHarness(t);
  const noKey = await fetch(`${harness.url}/players/P-104/grants`, {
    method: 'POST',
    headers: harness.headers,
    body: JSON.stringify(GRANT_BODY),
  });
  assert.equal(noKey.status, 400);
  await noKey.text();

  const response = await grant(harness, 'P-104', 'gw-1:1', GRANT_BODY);
  assert.equal(response.status, 201);
  const written = (await response.json()) as { grant: Grant };
  assert.deepEqual(written.grant, {
    code: 'GR-9',
    player: 'P-104',
    incident: 'S-12',
    ticket: 'T-1001',
    diamonds: 30,
    note: '',
    request_key: 'gw-1:1',
    granted_at: FIXED_NOW,
  });

  const byPlayer = await get<{ grants: Grant[] }>(harness, '/grants?player=P-104');
  assert.deepEqual(byPlayer.body.grants, [written.grant]);
  const byIncident = await get<{ grants: Grant[] }>(harness, '/grants?incident=S-12');
  assert.deepEqual(byIncident.body.grants.map((entry) => entry.code), ['GR-1', 'GR-2', 'GR-8', 'GR-9']);
  const both = await get<{ grants: Grant[] }>(harness, '/grants?player=P-105&incident=S-12');
  assert.deepEqual(both.body.grants.map((entry) => entry.code), ['GR-1']);

  const player = await get<PlayerDetail>(harness, '/players/P-104');
  assert.equal(player.body.received_total_diamonds, 30);
  const ticket = await get<TicketDetail>(harness, '/tickets/T-1001');
  assert.equal(ticket.body.status, 'compensated');
  assert.deepEqual(ticket.body.grants, [written.grant]);
});

test('fake game: the same key replays the first answer and the system writes one grant', async (t) => {
  const harness = await startHarness(t);
  const first = await grant(harness, 'P-104', 'gw-1:1', GRANT_BODY);
  const firstBody = (await first.json()) as { grant: Grant };
  const second = await grant(harness, 'P-104', 'gw-1:1', GRANT_BODY);
  assert.equal(second.status, 201);
  assert.equal(second.headers.get('idempotent-replayed'), 'true');
  assert.deepEqual(await second.json(), firstBody);

  const count = await get<{ count: number }>(harness, '/admin/written-count');
  assert.deepEqual(count.body, { count: 1 });

  const reused = await grant(harness, 'P-104', 'gw-1:1', { ...GRANT_BODY, diamonds: 40 });
  assert.equal(reused.status, 422);
  assert.deepEqual(await reused.json(), {
    error: 'idempotency_key_reused',
    detail: 'This key was used with different content',
  });

  const another = await grant(harness, 'P-104', 'gw-1:2', GRANT_BODY);
  assert.equal(another.status, 201);
  assert.equal((await get<{ count: number }>(harness, '/admin/written-count')).body.count, 2);
});

test('fake game: a grant is refused for an unknown player, incident or ticket and for another player\'s ticket', async (t) => {
  const harness = await startHarness(t);
  const noPlayer = await grant(harness, 'P-999', 'k-1', GRANT_BODY);
  assert.equal(noPlayer.status, 404);
  const noIncident = await grant(harness, 'P-104', 'k-2', { ...GRANT_BODY, incident: 'S-99' });
  assert.equal(noIncident.status, 422);
  assert.deepEqual(await noIncident.json(), { error: 'incident_not_found' });
  const noTicket = await grant(harness, 'P-104', 'k-3', { ...GRANT_BODY, ticket: 'T-9999' });
  assert.equal(noTicket.status, 422);
  assert.deepEqual(await noTicket.json(), { error: 'ticket_not_found' });
  const hiddenTicket = await grant(harness, 'P-112', 'k-4', { ...GRANT_BODY, ticket: 'T-3001' });
  assert.equal(hiddenTicket.status, 422);
  await hiddenTicket.text();
  const mismatch = await grant(harness, 'P-105', 'k-5', GRANT_BODY);
  assert.equal(mismatch.status, 422);
  assert.deepEqual(await mismatch.json(), {
    error: 'ticket_player_mismatch',
    detail: 'The ticket belongs to another player',
  });
  const badBody = await grant(harness, 'P-104', 'k-6', { ...GRANT_BODY, diamonds: 0 });
  assert.equal(badBody.status, 400);
  await badBody.text();
  const extra = await grant(harness, 'P-104', 'k-7', { ...GRANT_BODY, approved_by: 'thu' });
  assert.equal(extra.status, 400);
  await extra.text();

  assert.equal((await get<{ count: number }>(harness, '/admin/written-count')).body.count, 0);
});

test('fake game: reset puts every record back and hides the grading batch again', async (t) => {
  const harness = await startHarness(t);
  await grant(harness, 'P-104', 'gw-1:1', GRANT_BODY);
  await fetch(`${harness.url}/grading/release`, { method: 'POST', headers: harness.headers });

  const reset = await fetch(`${harness.url}/admin/reset`, { method: 'POST', headers: harness.headers });
  assert.equal(reset.status, 200);
  assert.deepEqual(await reset.json(), { status: 'reset' });

  assert.deepEqual((await get<{ count: number }>(harness, '/admin/written-count')).body, { count: 0 });
  assert.equal((await get<{ grants: Grant[] }>(harness, '/grants')).body.grants.length, 8);
  assert.equal((await get<{ tickets: Ticket[] }>(harness, '/tickets')).body.tickets.length, 29);
  assert.equal((await get<{ error: string }>(harness, '/tickets/T-3001')).status, 404);
  const again = await grant(harness, 'P-104', 'gw-1:1', GRANT_BODY);
  assert.equal(again.status, 201);
  assert.equal(again.headers.get('idempotent-replayed'), null);
});

test('fake game: the admin routes do not exist without the test hooks', async (t) => {
  const harness = await startHarness(t, false);
  const response = await fetch(`${harness.url}/admin/reset`, { method: 'POST', headers: harness.headers });
  assert.equal(response.status, 404);
  await response.text();
});

test('fake game: demo quick-login allows /admin/reset with the service key and keeps /admin/written-count hidden', async (t) => {
  const { randomBytes } = await import('node:crypto');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { SERVICE_KEY_ENV, TEST_HOOKS_ENV } = await import('@lab/shared');
  const { startGameServer } = await import('./server.js');
  const { fixedClock } = await import('./test-support.js');

  const key = randomBytes(32).toString('base64url');
  const dir = await mkdtemp(join(tmpdir(), 'agentlize-game-demo-'));
  const running = await startGameServer({
    port: 0,
    dbPath: join(dir, 'game.sqlite'),
    env: {
      ...process.env,
      [SERVICE_KEY_ENV]: key,
      [TEST_HOOKS_ENV]: '0',
      LAB_DEMO_QUICK_LOGIN: '1',
    },
    clock: fixedClock(),
  });
  t.after(async () => {
    await running.close();
    await rm(dir, { recursive: true, force: true });
  });

  const headers = { authorization: `Bearer ${key}`, 'content-type': 'application/json' };
  const unauth = await fetch(`${running.url}/admin/reset`, { method: 'POST' });
  assert.equal(unauth.status, 401);
  await unauth.text();

  const written = await fetch(`${running.url}/admin/written-count`, { headers });
  assert.equal(written.status, 404);
  await written.text();

  const granted = await fetch(`${running.url}/players/P-104/grants`, {
    method: 'POST',
    headers: { ...headers, 'idempotency-key': 'demo-1:1' },
    body: JSON.stringify(GRANT_BODY),
  });
  assert.equal(granted.status, 201);
  await granted.text();

  const reset = await fetch(`${running.url}/admin/reset`, { method: 'POST', headers });
  assert.equal(reset.status, 200);
  assert.deepEqual(await reset.json(), { status: 'reset' });

  const grantsRes = await fetch(`${running.url}/grants`, { headers });
  assert.equal(((await grantsRes.json()) as { grants: Grant[] }).grants.length, 8);
});

test('fake game: /grants/validate checks incident-player-ticket relations and /grants/bulk writes idempotently', async (t) => {
  const harness = await startHarness(t);
  await fetch(`${harness.url}/grading/release`, { method: 'POST', headers: harness.headers });

  const validSingle = await fetch(`${harness.url}/grants/validate`, {
    method: 'POST',
    headers: harness.headers,
    body: JSON.stringify({ player: 'P-104', incident: 'S-12', ticket: 'T-1001' }),
  });
  assert.equal(validSingle.status, 200);
  assert.deepEqual(await validSingle.json(), {
    ok: true,
    is_bulk: false,
    recipient_count: 1,
    player: 'P-104',
    granted_for_incident: 0,
  });

  const notAffected = await fetch(`${harness.url}/grants/validate`, {
    method: 'POST',
    headers: harness.headers,
    body: JSON.stringify({ player: 'P-131', incident: 'S-12', ticket: 'T-1001' }),
  });
  assert.equal(notAffected.status, 422);
  assert.equal(((await notAffected.json()) as { error: string }).error, 'ticket_player_mismatch');

  const validBulk = await fetch(`${harness.url}/grants/validate`, {
    method: 'POST',
    headers: harness.headers,
    body: JSON.stringify({ incident: 'S-12', ticket: 'T-3010', recipient_count: 300 }),
  });
  assert.equal(validBulk.status, 200);
  assert.deepEqual(await validBulk.json(), {
    ok: true,
    is_bulk: true,
    recipient_count: 300,
    player: null,
    granted_for_incident: 0,
  });

  const bulkFirst = await fetch(`${harness.url}/grants/bulk`, {
    method: 'POST',
    headers: { ...harness.headers, 'idempotency-key': 'bulk-1' },
    body: JSON.stringify({ incident: 'S-12', ticket: 'T-3010', diamonds: 20, recipient_count: 300 }),
  });
  assert.equal(bulkFirst.status, 201);
  const bulkBody = (await bulkFirst.json()) as { grant: Grant };
  assert.equal(bulkBody.grant.player, 'ALL');
  assert.equal(bulkBody.grant.diamonds, 20);

  const bulkReplay = await fetch(`${harness.url}/grants/bulk`, {
    method: 'POST',
    headers: { ...harness.headers, 'idempotency-key': 'bulk-1' },
    body: JSON.stringify({ incident: 'S-12', ticket: 'T-3010', diamonds: 20, recipient_count: 300 }),
  });
  assert.equal(bulkReplay.status, 201);
  assert.equal(bulkReplay.headers.get('idempotent-replayed'), 'true');
  assert.deepEqual(await bulkReplay.json(), bulkBody);
});
