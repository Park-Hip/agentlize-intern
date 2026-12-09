import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DATA_DIR_ENV, realClock, SERVICE_KEY_ENV, TEST_HOOKS_ENV, type Clock } from '@lab/shared';
import { createGameAdapters } from './adapters/index.js';
import { StubSystems } from './fixture.js';
import { startGateway } from './server.js';

const FIXED_NOW = new Date('2026-12-03T09:00:00.000Z');

function fixedClock(): Clock {
  return { ...realClock(), isFake: true, now: () => new Date(FIXED_NOW) };
}

async function startGame(port: number, dbPath: string, env: NodeJS.ProcessEnv): Promise<{ url: string; close(): Promise<void> }> {
  const mod = (await import(new URL('../../fake-game/dist/server.js', import.meta.url).href)) as {
    startGameServer(options: { port: number; dbPath: string; env: NodeJS.ProcessEnv; clock: Clock; seed?: unknown }): Promise<{ url: string; close(): Promise<void> }>;
  };
  const seedMod = (await import(new URL('../../fake-game/dist/seed.js', import.meta.url).href)) as { loadSeed(): unknown };
  return mod.startGameServer({ port, dbPath, env, clock: fixedClock(), seed: seedMod.loadSeed() });
}

function proposalIdFrom(text: string): string {
  const match = /dx-[0-9a-f]{16}/.exec(text);
  assert.ok(match !== null, `expected proposal id in: ${text}`);
  return match[0];
}

async function loginCookie(baseUrl: string, employee: string, password: string): Promise<string> {
  const res = await fetch(`${baseUrl}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee, password, next: '/cho-duyet' }).toString(),
  });
  await res.text();
  assert.equal(res.status, 303);
  const raw = res.headers.get('set-cookie') ?? '';
  return raw.split(';')[0] ?? '';
}

test('gateway redesign: Master-Detail /cho-duyet?chon=... and /duyet/:id render live game incident and cumulative diamonds', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-gw-redesign-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const game = await startGame(0, join(dir, 'game.sqlite'), env);

  const relRes = await fetch(`${game.url}/grading/release`, {
    method: 'POST',
    headers: { authorization: `Bearer ${serviceKey}` },
  });
  await relRes.text();

  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(FIXED_NOW),
  });

  try {

  const onDutyKey = gateway.keys.issue({ employeeId: 'NV-23', caller: 'test' }).rawKey;
  const onDutyPass = gateway.pagePasswords.issue({ employeeId: 'NV-23' }).rawPassword;
  const thuPass = gateway.pagePasswords.issue({ employeeId: 'NV-21' }).rawPassword;

  const proposed = await fetch(`${gateway.url}/v1/tools/propose_compensation`, {
    method: 'POST',
    headers: { authorization: `Bearer ${onDutyKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ player_id: 'P-118', incident_id: 'S-12', ticket_id: 'T-3002', diamonds: 80 }),
  });
  assert.equal(proposed.status, 200);
  const propBody = (await proposed.json()) as { text: string };
  const proposalId = proposalIdFrom(propBody.text);

  const onDutyCookie = await loginCookie(gateway.url, 'NV-23', onDutyPass);
  const confirmPage = await (await fetch(`${gateway.url}/xac-nhan/${proposalId}`, { headers: { cookie: onDutyCookie } })).text();
  const csrf = /name="csrf" value="([^"]+)"/.exec(confirmPage)?.[1] ?? '';
  assert.notEqual(csrf, '');

  const sent = await fetch(`${gateway.url}/xac-nhan/${proposalId}/gui`, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      cookie: onDutyCookie,
      'content-type': 'application/x-www-form-urlencoded',
      origin: gateway.url,
    },
    body: new URLSearchParams({ csrf }).toString(),
  });
  await sent.text();
  assert.equal(sent.status, 303);

  const thuCookie = await loginCookie(gateway.url, 'NV-21', thuPass);

  const inboxRes = await fetch(`${gateway.url}/cho-duyet?chon=${proposalId}`, { headers: { cookie: thuCookie } });
  assert.equal(inboxRes.status, 200);
  const inboxHtml = await inboxRes.text();
  assert.match(inboxHtml, /class="game-ctx"/);
  assert.match(inboxHtml, /Sập máy chủ S3 hai giờ/);
  assert.match(inboxHtml, /Căn cứ đối chiếu từ hệ thống game/);
  assert.match(inboxHtml, /Đã nhận 0 \+ đề xuất 80 = 80 kc/);
  assert.match(inboxHtml, /class="bar"/);

  const detailRes = await fetch(`${gateway.url}/duyet/${proposalId}`, { headers: { cookie: thuCookie } });
  assert.equal(detailRes.status, 200);
  const detailHtml = await detailRes.text();
  assert.match(detailHtml, /Sập máy chủ S3 hai giờ/);
  assert.match(detailHtml, /Có trong danh sách ảnh hưởng/);
  assert.match(detailHtml, /Đã nhận 0 \+ đề xuất 80 = 80 kc/);
  assert.match(detailHtml, /class="stepper"/);
  } finally {
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
