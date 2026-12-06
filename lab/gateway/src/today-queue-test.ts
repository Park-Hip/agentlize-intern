import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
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
const ON_DUTY = 'NV-23';
const TODAY = ['T-1101', 'T-1102', 'T-1103', 'T-1104', 'T-1105', 'T-1106'];

function fixedClock(): Clock {
  return { ...realClock(), isFake: true, now: () => new Date(FIXED_NOW) };
}

interface Running {
  readonly url: string;
  close(): Promise<void>;
}

async function startGame(dbPath: string, env: NodeJS.ProcessEnv): Promise<Running> {
  const module = await import(new URL('../../fake-game/dist/server.js', import.meta.url).href) as {
    startGameServer(options: { port: number; dbPath: string; env: NodeJS.ProcessEnv; clock: Clock }): Promise<Running>;
  };
  return module.startGameServer({ port: 0, dbPath, env, clock: fixedClock() });
}

function textOf(result: unknown): string {
  const block = (result as { content: Array<{ type: string; text?: string }> }).content[0];
  assert.equal(block?.type, 'text');
  return block?.text ?? '';
}

test('today queue: the bot reads six tickets across S-12 and S-13 and the gateway treats each as the spec says', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lab-today-queue-'));
  const serviceKey = randomBytes(32).toString('hex');
  const env = { ...process.env, [SERVICE_KEY_ENV]: serviceKey, [TEST_HOOKS_ENV]: '1' };
  const game = await startGame(join(dir, 'game.sqlite'), env);
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...env, [DATA_DIR_ENV]: join(dir, 'gateway') },
    adapters: [...systems.adapters, ...createGameAdapters({ url: game.url, serviceKey })],
    now: () => new Date(FIXED_NOW),
  });
  const key = gateway.keys.issue({ employeeId: ON_DUTY, caller: 'test' }).rawKey;
  const client = new Client({ name: 'today-queue-test', version: '1' });
  const serviceHeaders = { authorization: `Bearer ${serviceKey}`, 'content-type': 'application/json' };
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${gateway.url}/mcp`), { requestInit: { headers: { authorization: `Bearer ${key}` } } }),
    );

    const tools = await client.listTools();
    const listTool = tools.tools.find((tool) => tool.name === 'list_tickets');
    assert.match(listTool?.description ?? '', /today là hàng đợi hôm nay/);

    const listed = await client.callTool({ name: 'list_tickets', arguments: { batch: 'today' } });
    const listedText = textOf(listed);
    assert.match(listedText, /Có 6 phiếu\./);
    for (const code of TODAY) assert.match(listedText, new RegExp(code));
    assert.doesNotMatch(listedText, /T-100\d|T-20\d\d|T-30\d\d/);
    const other = textOf(await client.callTool({ name: 'list_tickets', arguments: { batch: 'demo' } }));
    assert.doesNotMatch(other, /T-110\d/);

    const propose = (player: string, ticket: string, diamonds: number, incident: string = 'S-12') =>
      client.callTool({ name: 'propose_compensation', arguments: { player_id: player, incident_id: incident, ticket_id: ticket, diamonds } });

    const direct = await propose('P-124', 'T-1101', 30);
    assert.equal(direct._meta?.['reason_code'], null, textOf(direct));
    assert.match(textOf(direct), /^Đã phát 30 kim cương cho P-124/);

    const vip = await propose('P-120', 'T-1102', 90);
    assert.equal(vip._meta?.['reason_code'], 'NEEDS_APPROVAL', textOf(vip));
    const claimed = await propose('P-122', 'T-1103', 60);
    assert.equal(claimed._meta?.['reason_code'], 'NEEDS_APPROVAL', textOf(claimed));
    const twice = await propose('P-121', 'T-1104', 30);
    assert.equal(twice._meta?.['reason_code'], 'NEEDS_APPROVAL', textOf(twice));
    assert.match(textOf(twice), /Tổng cộng dồn 60 kim cương chạm ngưỡng duyệt 50/);
    assert.ok(
      gateway.trace.list().some((line) => line.tool === 'propose_compensation' && line.ruleId?.endsWith('.cumulative') === true),
      'the second ticket of the same player is held by the cumulative rule',
    );

    const stranger = await propose('P-127', 'T-1105', 30);
    assert.equal(stranger.isError, true);
    assert.match(textOf(stranger), /không nằm trong danh sách bị ảnh hưởng của S-12/);
    const validated = await fetch(`${game.url}/grants/validate`, {
      method: 'POST',
      headers: serviceHeaders,
      body: JSON.stringify({ player: 'P-127', incident: 'S-12', ticket: 'T-1105' }),
    });
    assert.equal(validated.status, 422);
    assert.equal((await validated.json() as { error: string }).error, 'player_not_affected');

    const highStandard = await propose('P-114', 'T-1106', 80, 'S-13');
    assert.equal(highStandard._meta?.['reason_code'], 'NEEDS_APPROVAL', textOf(highStandard));
    assert.match(textOf(highStandard), /\/xac-nhan\/dx-[0-9a-f]{16}/);

    const writtenCount = async (): Promise<number> => {
      const written = await fetch(`${game.url}/admin/written-count`, { headers: serviceHeaders });
      return (await written.json() as { count: number }).count;
    };
    const deadline = Date.now() + 5_000;
    while ((await writtenCount()) === 0 && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 25));
    assert.equal(await writtenCount(), 1);
    const grants = await fetch(`${game.url}/grants?incident=S-12`, { headers: serviceHeaders });
    const rows = (await grants.json() as { grants: Array<{ ticket: string }> }).grants;
    assert.equal(rows.filter((grant) => TODAY.includes(grant.ticket)).length, 1);
  } finally {
    await client.close();
    await gateway.close();
    await game.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
