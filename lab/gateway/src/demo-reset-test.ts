import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DATA_DIR_ENV, realClock, SERVICE_KEY_ENV, TEST_HOOKS_ENV, type Clock } from '@lab/shared';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createGameAdapters } from './adapters/index.js';
import { StubSystems } from './fixture.js';
import { RULES_HISTORY_DIR } from './policy/index.js';
import { startGateway, type RunningGateway } from './server.js';

const FIXED_NOW = new Date('2026-12-03T09:00:00.000Z');

function fixedClock(): Clock {
  return { ...realClock(), isFake: true, now: () => new Date(FIXED_NOW) };
}

async function startGame(
  dbPath: string,
  env: NodeJS.ProcessEnv,
): Promise<{ url: string; close(): Promise<void> }> {
  const mod = (await import(new URL('../../fake-game/dist/server.js', import.meta.url).href)) as {
    startGameServer(options: {
      port: number;
      dbPath: string;
      env: NodeJS.ProcessEnv;
      clock: Clock;
      seed?: unknown;
    }): Promise<{ url: string; close(): Promise<void> }>;
  };
  const seedMod = (await import(new URL('../../fake-game/dist/seed.js', import.meta.url).href)) as {
    loadSeed(): unknown;
  };
  return mod.startGameServer({ port: 0, dbPath, env, clock: fixedClock(), seed: seedMod.loadSeed() });
}

async function connectMcp(url: string, bearer: string): Promise<Client> {
  const client = new Client({ name: 'demo-reset-test', version: '0.0.0' });
  const transport = new StreamableHTTPClientTransport(new URL(`${url}/mcp`), {
    requestInit: { headers: { authorization: `Bearer ${bearer}` } },
  });
  await client.connect(transport);
  return client;
}

async function quickLoginCookie(baseUrl: string, employee: string): Promise<string> {
  const res = await fetch(`${baseUrl}/dang-nhap`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ employee, quick: '1', next: '/cho-duyet' }).toString(),
  });
  await res.text();
  assert.equal(res.status, 303);
  return (res.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
}

async function startStack(quickLogin: boolean): Promise<{
  dir: string;
  gwDir: string;
  serviceKey: string;
  game: { url: string; close(): Promise<void> };
  gateway: RunningGateway;
  close(): Promise<void>;
}> {
  const dir = mkdtempSync(join(tmpdir(), 'lab-gw-demo-reset-'));
  const gwDir = join(dir, 'gateway');
  const serviceKey = randomBytes(32).toString('hex');
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    [SERVICE_KEY_ENV]: serviceKey,
    [TEST_HOOKS_ENV]: '0',
    LAB_DEMO_QUICK_LOGIN: quickLogin ? '1' : '0',
  };
  const game = await startGame(join(dir, 'game.sqlite'), env);
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: gwDir },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(FIXED_NOW),
  });
  return {
    dir,
    gwDir,
    serviceKey,
    game,
    gateway,
    async close(): Promise<void> {
      await gateway.close();
      await game.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

test('demo reset: reset_demo is absent in normal mode (LAB_DEMO_QUICK_LOGIN=0)', async () => {
  const stack = await startStack(false);
  try {
    const thuKey = stack.gateway.keys.issue({ employeeId: 'NV-21', caller: 'test' }).rawKey;

    const rest = (await (await fetch(`${stack.gateway.url}/v1/tools`)).json()) as {
      tools: { name: string }[];
    };
    assert.equal(rest.tools.some((tool) => tool.name === 'reset_demo'), false);

    const client = await connectMcp(stack.gateway.url, thuKey);
    const listed = await client.listTools();
    await client.close();
    assert.equal(listed.tools.some((tool) => tool.name === 'reset_demo'), false);

    const called = await fetch(`${stack.gateway.url}/v1/tools/reset_demo`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: '{}',
    });
    assert.equal(called.status, 404);
    await called.text();
  } finally {
    await stack.close();
  }
});

test('demo reset: visibility and role checks restrict reset_demo to shift_lead with write scope', async () => {
  const stack = await startStack(true);
  try {
    const thuKey = stack.gateway.keys.issue({ employeeId: 'NV-21', caller: 'test' }).rawKey;
    const thuReadOnly = stack.gateway.keys.issue({
      employeeId: 'NV-21',
      caller: 'test',
      scope: 'read_only',
    }).rawKey;
    const onDutyKey = stack.gateway.keys.issue({ employeeId: 'NV-23', caller: 'test' }).rawKey;

    const thuClient = await connectMcp(stack.gateway.url, thuKey);
    const thuTools = (await thuClient.listTools()).tools.map((tool) => tool.name);
    await thuClient.close();
    assert.equal(thuTools.includes('reset_demo'), true);

    const roClient = await connectMcp(stack.gateway.url, thuReadOnly);
    const roTools = (await roClient.listTools()).tools.map((tool) => tool.name);
    await roClient.close();
    assert.equal(roTools.includes('reset_demo'), false);

    const onDutyClient = await connectMcp(stack.gateway.url, onDutyKey);
    const onDutyTools = (await onDutyClient.listTools()).tools.map((tool) => tool.name);
    await onDutyClient.close();
    assert.equal(onDutyTools.includes('reset_demo'), false);

    const refused = await fetch(`${stack.gateway.url}/v1/tools/reset_demo`, {
      method: 'POST',
      headers: { authorization: `Bearer ${onDutyKey}`, 'content-type': 'application/json' },
      body: '{}',
    });
    assert.equal(refused.status, 403);
    const refusedBody = (await refused.json()) as { reason_code: string };
    assert.equal(refusedBody.reason_code, 'NOT_PERMITTED');
  } finally {
    await stack.close();
  }
});

test('demo reset: soft reset clears game grants, declarations, rules and proposals while preserving auth, oauth grants and append-only trace', async () => {
  const stack = await startStack(true);
  try {
    const thuKey = stack.gateway.keys.issue({ employeeId: 'NV-21', caller: 'test' }).rawKey;
    const thuCookie = await quickLoginCookie(stack.gateway.url, 'NV-21');
    const oauthGrant = stack.gateway.oauth.grants.create({
      grantId: 'grant-thu-demo',
      clientId: 'mausbot-desktop',
      employeeId: 'NV-21',
      scope: ['mcp:read', 'mcp:propose'],
    });

    const declRes = await fetch(`${stack.gateway.url}/v1/tools/propose_declaration`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        plain_text: 'Dưới 40 kim cương tự phát, từ 40 trở lên hỏi tôi.',
        rules: {
          amount_limit_diamonds: 40,
          approval_threshold_diamonds: 40,
          approver_role: 'shift_lead',
          bulk_effect: 'needs_approval',
          bulk_approver_role: 'ops',
          role_effects: { on_duty: 'allow_direct', shift_lead: 'allow_direct' },
        },
      }),
    });
    assert.equal(declRes.status, 200);
    const declText = ((await declRes.json()) as { text: string }).text;
    const declId = /lk-[0-9a-f]{16}/.exec(declText)?.[0];
    assert.ok(declId !== undefined);

    const declPage = await (
      await fetch(`${stack.gateway.url}/xac-nhan/loi-khai/${declId}`, { headers: { cookie: thuCookie } })
    ).text();
    const csrf = /name="csrf" value="([^"]+)"/.exec(declPage)?.[1] ?? '';
    assert.notEqual(csrf, '');

    const confirmRes = await fetch(`${stack.gateway.url}/xac-nhan/loi-khai/${declId}/xac-nhan`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        cookie: thuCookie,
        'content-type': 'application/x-www-form-urlencoded',
        origin: stack.gateway.url,
      },
      body: new URLSearchParams({ csrf }).toString(),
    });
    await confirmRes.text();
    assert.equal(confirmRes.status, 303);
    assert.equal(existsSync(join(stack.gwDir, RULES_HISTORY_DIR)), true);

    const direct1 = await fetch(`${stack.gateway.url}/v1/tools/propose_compensation`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ player_id: 'P-124', incident_id: 'S-12', ticket_id: 'T-1101', diamonds: 30 }),
    });
    assert.equal(direct1.status, 200);
    assert.match(((await direct1.json()) as { text: string }).text, /Đã phát 30 kim cương/);

    const pending1 = await fetch(`${stack.gateway.url}/v1/tools/propose_compensation`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ player_id: 'P-120', incident_id: 'S-12', ticket_id: 'T-1102', diamonds: 90 }),
    });
    assert.equal(pending1.status, 200);
    const pendingText = ((await pending1.json()) as { text: string }).text;
    assert.match(pendingText, /dx-[0-9a-f]{16}/);

    const traceBeforeReset = stack.gateway.trace.count();

    const mcpClient = await connectMcp(stack.gateway.url, thuKey);
    const resetAnswer = await mcpClient.callTool({ name: 'reset_demo', arguments: {} });
    await mcpClient.close();
    assert.equal(resetAnswer.isError, false);

    const afterDecl = await fetch(`${stack.gateway.url}/v1/tools/get_declaration`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: '{}',
    });
    assert.equal(afterDecl.status, 200);
    const afterDeclText = ((await afterDecl.json()) as { text: string }).text;
    assert.match(afterDeclText, /"amount_limit_diamonds":50/);
    assert.match(afterDeclText, /mặc định từ file luật/);
    assert.equal(existsSync(join(stack.gwDir, RULES_HISTORY_DIR)), false);

    const ticketAfter = await fetch(`${stack.gateway.url}/v1/tools/get_ticket`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ ticket_id: 'T-1101' }),
    });
    assert.equal(ticketAfter.status, 200);
    assert.match(((await ticketAfter.json()) as { text: string }).text, /Trạng thái: open/);

    const player124After = await fetch(`${stack.gateway.url}/v1/tools/get_player`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ player_id: 'P-124' }),
    });
    assert.equal(player124After.status, 200);
    assert.match(((await player124After.json()) as { text: string }).text, /Tổng kim cương đã nhận: 0/);

    const player121After = await fetch(`${stack.gateway.url}/v1/tools/get_player`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ player_id: 'P-121' }),
    });
    assert.equal(player121After.status, 200);
    assert.match(((await player121After.json()) as { text: string }).text, /T-0903/);

    const inboxAfter = await fetch(`${stack.gateway.url}/cho-duyet`, { headers: { cookie: thuCookie } });
    assert.equal(inboxAfter.status, 200);
    assert.doesNotMatch(await inboxAfter.text(), /dx-[0-9a-f]{16}/);

    const grantStillActive = stack.gateway.oauth.grants.find(oauthGrant.grantId);
    assert.ok(grantStillActive !== undefined);
    assert.equal(grantStillActive.revokedAt, null);

    const traceAfter = stack.gateway.trace.list({ limit: 50 });
    assert.ok(traceAfter.length > traceBeforeReset);
    assert.ok(traceAfter.some((row) => row.tool === 'reset_demo' && row.ruleId === 'DEMO.RESET' && row.outcome === 'ok'));

    const direct2 = await fetch(`${stack.gateway.url}/v1/tools/propose_compensation`, {
      method: 'POST',
      headers: { authorization: `Bearer ${thuKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ player_id: 'P-124', incident_id: 'S-12', ticket_id: 'T-1101', diamonds: 30 }),
    });
    assert.equal(direct2.status, 200);
    assert.match(((await direct2.json()) as { text: string }).text, /Đã phát 30 kim cương/);
  } finally {
    await stack.close();
  }
});
