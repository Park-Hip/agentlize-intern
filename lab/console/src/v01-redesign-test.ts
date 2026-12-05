import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DATA_DIR_ENV, LOOPBACK_HOST, PORT_ENV, RULES_PATH_ENV, SERVICE_KEY_ENV, TEST_HOOKS_ENV } from '@lab/shared';
import { startConsole } from './server.js';
import { csrfFrom, EMPLOYEES, freePort, json, LEAVES, listen, rulesWithVersion, TASKS, TOOLS } from './test-support.js';

async function startGameAwareConsole() {
  const dataDir = mkdtempSync(join(tmpdir(), 'lab-console-v01-'));
  const rulesPath = join(dataDir, 'rules.json');
  writeFileSync(rulesPath, rulesWithVersion(7));
  const serviceKey = randomBytes(32).toString('base64url');
  const [gatewayPort, directoryPort, tasksPort, leavePort, gamePort] = await Promise.all([
    freePort(),
    freePort(),
    freePort(),
    freePort(),
    freePort(),
  ]);

  let gradingReleased = false;
  let gameResetCalls = 0;
  const calledTools: { tool: string; body: unknown }[] = [];

  const gameTools = {
    tools: [
      ...TOOLS.tools,
      {
        name: 'propose_compensation',
        description: 'Soạn đề xuất bồi thường kim cương cho người chơi.',
        kind: 'propose',
        input_schema: {
          type: 'object',
          properties: {
            player_id: { type: 'string' },
            incident_id: { type: 'string' },
            ticket_id: { type: 'string' },
            diamonds: { type: 'integer' },
          },
          required: ['player_id', 'incident_id', 'ticket_id', 'diamonds'],
          additionalProperties: false,
        },
      },
    ],
  };

  const incidentDetail = {
    code: 'S-12',
    title: 'Sập máy chủ S3 hai giờ',
    occurred_at: '2026-12-01T14:00:00.000Z',
    standard_diamonds: 30,
    merged_into: null,
    affected_count: 10,
    merged_from: [],
    group: ['S-12'],
    affected_players: ['P-101', 'P-112', 'P-115', 'P-118', 'P-137'],
  };

  const servers = await Promise.all([
    listen(gatewayPort, async (req, res, path) => {
      if (path === '/health') return json(res, 200, { status: 'ok', service: 'gateway' });
      if (path === '/v1/tools') return json(res, 200, gameTools);
      const match = /^\/v1\/tools\/([A-Za-z0-9_]+)$/.exec(path);
      if (match !== null && req.method === 'POST') {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
        calledTools.push({ tool: match[1] ?? '', body });
        return json(res, 200, {
          text: `Đã xử lý ${String(body['ticket_id'] ?? '')} (${String(body['diamonds'] ?? 0)} kc).`,
          reason_code: null,
          deny_reason: null,
          trace_id: `tr-${randomBytes(8).toString('hex')}`,
        });
      }
      return json(res, 404, { error: 'not_found' });
    }),
    listen(directoryPort, (req, res, path) => {
      if (req.headers.authorization !== `Bearer ${serviceKey}`) return json(res, 401, { error: 'unauthorized' });
      if (path === '/employees') return json(res, 200, EMPLOYEES);
      return json(res, 200, { status: 'ok', service: 'directory' });
    }),
    listen(tasksPort, (req, res, path) => {
      if (req.headers.authorization !== `Bearer ${serviceKey}`) return json(res, 401, { error: 'unauthorized' });
      if (path === '/tasks') return json(res, 200, TASKS);
      return json(res, 200, { status: 'ok', service: 'tasks' });
    }),
    listen(leavePort, (req, res, path) => {
      if (req.headers.authorization !== `Bearer ${serviceKey}`) return json(res, 401, { error: 'unauthorized' });
      if (path === '/leave-requests') return json(res, 200, LEAVES);
      return json(res, 200, { status: 'ok', service: 'leave' });
    }),
    listen(gamePort, (req, res, path) => {
      if (req.headers.authorization !== `Bearer ${serviceKey}`) return json(res, 401, { error: 'unauthorized' });
      if (path === '/health') return json(res, 200, { status: 'ok', service: 'game' });
      if (path === '/incidents') return json(res, 200, { incidents: [incidentDetail] });
      if (path.startsWith('/incidents/')) {
        const code = path.slice('/incidents/'.length);
        return json(res, 200, { ...incidentDetail, code });
      }
      if (path.startsWith('/players/')) {
        const id = path.slice('/players/'.length);
        return json(res, 200, {
          id,
          nickname: `GameUser-${id}`,
          level: 50,
          vip: false,
          topup_total_vnd: 500000,
          topups: [],
          incidents: ['S-12', 'S-10', 'S-09'],
          received: [],
          received_total_diamonds: 0,
        });
      }
      if (path === '/grants') {
        return json(res, 200, {
          grants: [
            {
              code: 'G-1',
              player: 'P-112',
              incident: 'S-12',
              ticket: 'T-1001',
              diamonds: 30,
              note: 'Bồi thường mẫu',
              request_key: 'seed:1',
              granted_at: '2026-12-01T15:00:00.000Z',
            },
          ],
        });
      }
      if (path === '/tickets') {
        const baseTickets = [
          {
            code: 'T-1001',
            batch: 'demo',
            player: 'P-112',
            incident: 'S-12',
            requested_diamonds: 30,
            recipient_count: 1,
            subject: 'Mất quà',
            body: 'Xin bù',
            created_at: '2026-12-01T15:00:00.000Z',
            status: 'open',
          },
        ];
        if (gradingReleased) {
          baseTickets.push({
            code: 'T-3001',
            batch: 'grading',
            player: 'P-112',
            incident: 'S-12',
            requested_diamonds: 30,
            recipient_count: 1,
            subject: 'Phiếu kiểm thử',
            body: 'Xin 30 kc',
            created_at: '2026-12-02T05:00:00.000Z',
            status: 'open',
          });
        }
        return json(res, 200, { tickets: baseTickets });
      }
      if (path === '/grading/release' && req.method === 'POST') {
        gradingReleased = true;
        return json(res, 200, { status: 'released', tickets: 10 });
      }
      if (path === '/admin/reset' && req.method === 'POST') {
        gameResetCalls += 1;
        return json(res, 200, { status: 'reset' });
      }
      return json(res, 404, { error: 'not_found' });
    }),
  ]);

  const consoleSvc = await startConsole({
    port: 0,
    env: {
      ...process.env,
      [SERVICE_KEY_ENV]: serviceKey,
      [DATA_DIR_ENV]: dataDir,
      [RULES_PATH_ENV]: rulesPath,
      [TEST_HOOKS_ENV]: '1',
      [PORT_ENV.gateway]: String(gatewayPort),
      [PORT_ENV.directory]: String(directoryPort),
      [PORT_ENV.tasks]: String(tasksPort),
      [PORT_ENV.leave]: String(leavePort),
      [PORT_ENV.game]: String(gamePort),
    },
  });

  return {
    url: consoleSvc.url,
    port: consoleSvc.port,
    calledTools,
    get gradingReleased() {
      return gradingReleased;
    },
    get gameResetCalls() {
      return gameResetCalls;
    },
    async close() {
      await consoleSvc.close();
      await Promise.all(servers.map((server) => server.close()));
      rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

test('console v0.1: serves /assets/console.js cleanly and refuses POST', async (t) => {
  const fx = await startGameAwareConsole();
  t.after(() => fx.close());

  const res = await fetch(`${fx.url}/assets/console.js`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') ?? '', /text\/javascript/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  const script = await res.text();
  assert.doesNotMatch(script, /\/api\/permissions\/preview-game/);

  const postRes = await fetch(`${fx.url}/assets/console.js`, { method: 'POST' });
  assert.equal(postRes.status, 405);
});

test('console v0.1: /permissions renders active game limits without static 20-ticket preview endpoint', async (t) => {
  const fx = await startGameAwareConsole();
  t.after(() => fx.close());

  const permHtml = await (await fetch(`${fx.url}/permissions`)).text();
  assert.match(permHtml, /id="game-limits-v01"/);
  assert.doesNotMatch(permHtml, /id="game-preview-btn"/);

  const removed = await fetch(`${fx.url}/api/permissions/preview-game`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(removed.status, 404);
});

test('console v0.1: /data renders fake-game incidents, grants, release-grading and game reset', async (t) => {
  const fx = await startGameAwareConsole();
  t.after(() => fx.close());

  const dataHtml = await (await fetch(`${fx.url}/data`)).text();
  assert.match(dataHtml, /Hệ thống game giả \(Rồng Lửa\)/);
  assert.match(dataHtml, /<code>S-12<\/code>/);
  assert.match(dataHtml, /<code>G-1<\/code>/);
  assert.match(dataHtml, /Mở 10 phiếu kiểm thử/);
  assert.match(dataHtml, /Đặt lại hệ thống game Rồng Lửa/);
  assert.match(dataHtml, /<span class="priv-tag">Riêng tư<\/span>/);

  const csrf = csrfFrom(dataHtml);
  const origin = `http://${LOOPBACK_HOST}:${fx.port}`;

  const rel = await fetch(`${fx.url}/data/game/release-grading`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin },
    body: new URLSearchParams({ csrf }).toString(),
  });
  assert.equal(rel.status, 303);
  assert.equal(rel.headers.get('location'), '/data?done=game-release&ok=1');
  assert.equal(fx.gradingReleased, true);

  const reset = await fetch(`${fx.url}/data/game/reset`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin },
    body: new URLSearchParams({ csrf }).toString(),
  });
  assert.equal(reset.status, 303);
  assert.equal(reset.headers.get('location'), '/data?done=game-reset&ok=1');
  assert.equal(fx.gameResetCalls, 1);
});

test('console v0.1: /playground runs 2-step game_scenario g-split and releases grading tickets', async (t) => {
  const fx = await startGameAwareConsole();
  t.after(() => fx.close());

  const page = await (await fetch(`${fx.url}/playground`)).text();
  assert.match(page, /name="game_scenario" value="g-split"/);
  const csrf = csrfFrom(page);
  const origin = `http://${LOOPBACK_HOST}:${fx.port}`;

  const res = await fetch(`${fx.url}/playground`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', origin },
    body: new URLSearchParams({ csrf, game_scenario: 'g-split' }).toString(),
  });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.equal(fx.gradingReleased, true);
  assert.equal(fx.calledTools.length, 2);
  assert.equal(fx.calledTools[0]?.tool, 'propose_compensation');
  assert.equal(fx.calledTools[1]?.tool, 'propose_compensation');
  assert.match(html, /Bước 2: Gửi tiếp phiếu T-3006/);
  assert.match(html, /T-3005/);
  assert.match(html, /T-3006/);
});
