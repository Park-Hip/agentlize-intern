import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DATA_DIR_ENV, SERVICE_KEY_ENV } from '@lab/shared';
import { StubSystems } from '../fixture.js';
import { startGateway } from '../server.js';

async function withGateway(
  quick: boolean,
  run: (gateway: Awaited<ReturnType<typeof startGateway>>) => Promise<void>,
): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), 'lab-session-check-'));
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    [SERVICE_KEY_ENV]: 'test-service-key-0123456789abcdef',
    [DATA_DIR_ENV]: dir,
    LAB_DEMO_QUICK_LOGIN: quick ? '1' : '0',
  };
  const gateway = await startGateway({ port: 0, env, adapters: new StubSystems().adapters });
  try {
    await run(gateway);
  } finally {
    await gateway.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

function form(body: Record<string, string>): RequestInit {
  return {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body).toString(),
  };
}

test('session check: only a quick-login session passes, and only while quick login is on', async () => {
  await withGateway(true, async (gateway) => {
    const check = (cookie?: string): Promise<Response> =>
      fetch(`${gateway.url}/noi-bo/phien`, { headers: cookie === undefined ? {} : { cookie } });

    const anonymous = await check();
    assert.equal(anonymous.status, 401);
    assert.deepEqual(await anonymous.json(), { ok: false });

    const forged = await check('lab_session=not-a-real-session');
    assert.equal(forged.status, 401);
    await forged.text();

    const quick = await fetch(`${gateway.url}/dang-nhap`, form({ employee: 'NV-21', quick: '1', next: '/trace' }));
    assert.equal(quick.status, 303);
    assert.equal(quick.headers.get('location'), '/trace');
    const quickCookie = (quick.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
    const accepted = await check(quickCookie);
    assert.equal(accepted.status, 200);
    assert.deepEqual(await accepted.json(), { ok: true });

    const password = gateway.pagePasswords.issue({ employeeId: 'NV-21' }).rawPassword;
    const passwordLogin = await fetch(`${gateway.url}/dang-nhap`, form({ employee: 'NV-21', password }));
    const passwordCookie = (passwordLogin.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
    assert.match(passwordCookie, /^lab_session=/);
    const refused = await check(passwordCookie);
    assert.equal(refused.status, 401);
    await refused.text();

    const post = await fetch(`${gateway.url}/noi-bo/phien`, { method: 'POST', headers: { cookie: quickCookie } });
    assert.equal(post.status, 405);
    await post.text();
  });

  await withGateway(false, async (gateway) => {
    const answer = await fetch(`${gateway.url}/noi-bo/phien`);
    assert.equal(answer.status, 404);
    await answer.text();
  });
});

test('login accepts the history page as next, and the approval pages link to it only in quick-login mode', async () => {
  await withGateway(true, async (gateway) => {
    const page = await fetch(`${gateway.url}/dang-nhap?next=%2Ftrace`);
    const html = await page.text();
    assert.match(html, /name="next" value="\/trace"/);
    assert.match(html, /sổ lịch sử/);

    const quick = await fetch(`${gateway.url}/dang-nhap`, form({ employee: 'NV-21', quick: '1' }));
    const cookie = (quick.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
    const inbox = await fetch(`${gateway.url}/cho-duyet`, { headers: { cookie } });
    assert.equal(inbox.status, 200);
    assert.match(await inbox.text(), /href="\/trace"[^>]*>Sổ lịch sử</);
  });

  await withGateway(false, async (gateway) => {
    const password = gateway.pagePasswords.issue({ employeeId: 'NV-21' }).rawPassword;
    const login = await fetch(`${gateway.url}/dang-nhap`, form({ employee: 'NV-21', password }));
    const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
    const inbox = await fetch(`${gateway.url}/cho-duyet`, { headers: { cookie } });
    assert.equal(inbox.status, 200);
    assert.doesNotMatch(await inbox.text(), /Sổ lịch sử/);
    const trace = await fetch(`${gateway.url}/dang-nhap?next=%2Ftrace`);
    assert.match(await trace.text(), /name="next" value="\/trace"/);
  });
});
