import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import type { Browser } from 'playwright-core';
import { PERSONAS } from '@lab/shared';
import { DEMO_CLIENTS, startDemo, type RunningDemo } from '@lab/oauth-demo';
import {
  appToken,
  askJob,
  callWithRawToken,
  connectFromApp,
  denyConsent,
  ensureConnected,
  gatewayLogin,
  openSession,
  pagePassword,
  proposeWithToken,
  readTaskWithToken,
  startBrowser,
  tokenWithScope,
  waitCommandsDone,
  waitTaskAssignee,
  type BrowserSession,
} from './harness.js';

const HOA = PERSONAS.hoa.employeeId;
const NAM = PERSONAS.nam.employeeId;
const QUANG = PERSONAS.quang.employeeId;

interface Shared {
  readonly demo: RunningDemo;
  readonly browser: Browser;
  readonly dataDir: string;
  close(): Promise<void>;
}

let shared: Shared | undefined;
let starting: Promise<Shared> | undefined;

async function theDemo(): Promise<Shared> {
  if (shared !== undefined) return shared;
  starting ??= (async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'lab-oauth-browser-'));
    const demo = await startDemo({ dataDir, log: () => undefined });
    const browser = await startBrowser(demo);
    const built: Shared = {
      demo,
      browser,
      dataDir,
      async close() {
        await browser.close();
        await demo.stop();
        rmSync(dataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
      },
    };
    shared = built;
    return built;
  })();
  return starting;
}

test.after(async () => {
  await shared?.close();
  shared = undefined;
  starting = undefined;
});

async function withPage(run: (shared: Shared, session: BrowserSession) => Promise<void>): Promise<void> {
  const s = await theDemo();
  s.demo.app.store.clear();
  const session = await openSession(s.browser);
  try {
    await run(s, session);
  } finally {
    await session.close();
  }
}

test('oauth browser: Hoa connects in Chrome over HTTPS, reads, drafts T-12 and sends it herself', async () => {
  await withPage(async ({ demo }, { page }) => {
    await connectFromApp(page, demo, 'a', HOA);
    assert.equal(typeof appToken(demo, 'a', HOA), 'string', 'the app holds Hoa token on the server');
    assert.ok(!(await page.content()).includes(appToken(demo, 'a', HOA)), 'the page never carries the token');

    const minh = await askJob(page, /Tra danh bạ/);
    assert.match(minh, /Tìm thấy 1 nhân viên/, 'Hoa reads the directory as her own role');

    const drafted = await proposeWithToken(demo, 'a', HOA, {
      task_ids: ['T-12'],
      changes: { description: 'Gọi lại khách hàng X trước 17 giờ' },
    });
    assert.ok(drafted.proposalId !== null, `the draft carries a confirmation link: ${drafted.reply.text}`);
    assert.equal(drafted.reply.reasonCode, null, 'one item stays under the lead threshold');
    assert.equal(demo.gateway.commands.listByProposal(drafted.proposalId).length, 0, 'a draft writes nothing');
    const proposalId = drafted.proposalId;

    await gatewayLogin(page, demo, HOA, `/xac-nhan/${proposalId}`);
    await page.getByRole('button', { name: /^Gửi$/ }).click();
    await page.waitForURL((url) => url.pathname === `/xac-nhan/${proposalId}` && url.search === '', { timeout: 20_000 });

    await waitCommandsDone(demo, proposalId, 1);
    const task = await waitTaskAssignee(demo, 'a', HOA, 'T-12', PERSONAS.lan.employeeId);
    assert.match(task, /Gọi lại khách hàng X trước 17 giờ/, 'the new description landed through one write');
    assert.equal(demo.gateway.commands.listByProposal(proposalId)[0]?.attempts, 1, 'one send, not a retry');
  });
});

test('oauth browser: thirty tasks of chị Lan wait for Quang, and only his approval writes them', async () => {
  await withPage(async ({ demo }, { page }) => {
    await connectFromApp(page, demo, 'a', HOA);
    const ids = Array.from({ length: 30 }, (_, index) => `T-${index + 5}`);
    const drafted = await proposeWithToken(demo, 'a', HOA, {
      task_ids: ids,
      changes: { assignee: NAM },
    });
    assert.ok(drafted.proposalId !== null, drafted.reply.text);
    assert.equal(drafted.reply.reasonCode, 'NEEDS_APPROVAL', 'a thirty-item batch hits the lead threshold');
    const proposal = demo.gateway.proposals.get(drafted.proposalId);
    assert.ok(proposal !== undefined);
    const items = proposal.items.length;
    assert.ok(items > 0 && items <= 30, `only the tasks already at another assignee are drafted, got ${items}`);

    await gatewayLogin(page, demo, HOA, `/xac-nhan/${drafted.proposalId}`);
    await page.getByRole('button', { name: /^Gửi$/ }).click();
    await page.waitForSelector('text=chờ', { timeout: 20_000 });
    assert.equal(demo.gateway.commands.listByProposal(drafted.proposalId).length, 0, 'a waiting batch writes nothing yet');
    assert.equal(demo.gateway.proposals.get(drafted.proposalId)?.status, 'awaiting_approval');

    await gatewayLogin(page, demo, QUANG, `/duyet/${drafted.proposalId}`);
    await page.getByRole('button', { name: /^Duyệt$/ }).click();
    await page.waitForURL((url) => url.pathname === `/duyet/${drafted.proposalId}`, { timeout: 20_000 });
    await page.waitForSelector('text=đã duyệt', { timeout: 20_000 });

    await waitCommandsDone(demo, drafted.proposalId, items);
    const last = await waitTaskAssignee(demo, 'a', HOA, 'T-34', NAM);
    assert.match(last, /Người phụ trách: NV-05/);
    assert.equal(demo.gateway.commands.listByProposal(drafted.proposalId).every((command) => command.attempts === 1), true);
  });
});

test('oauth browser: Nam connects in the same client yet cannot move T-12', async () => {
  await withPage(async ({ demo, browser }, { page }) => {
    await connectFromApp(page, demo, 'a', HOA);
    const second = await openSession(browser);
    try {
      await ensureConnected(second.page, demo, 'a', NAM);
    } finally {
      await second.close();
    }
    assert.deepEqual(
      demo.app.store.connectionsOf(DEMO_CLIENTS.a.clientId).map((connection) => connection.employeeId).sort(),
      [HOA, NAM].sort(),
      'one client holds both people, each with their own token',
    );

    const before = await readTaskWithToken(demo, 'a', HOA, 'T-12');
    const current = /Người phụ trách: (NV-\d{2})/.exec(before.text)?.[1] ?? '';
    assert.notEqual(current, '', 'the card names the current assignee');
    const target = current === PERSONAS.minh.employeeId ? PERSONAS.hoa.employeeId : PERSONAS.minh.employeeId;

    const refused = await proposeWithToken(demo, 'a', NAM, {
      task_ids: ['T-12'],
      changes: { assignee: target },
    });
    assert.equal(refused.proposalId, null, 'Nam gets no confirmation link');
    assert.match(refused.reply.text, /\[NOT_PERMITTED\]/, 'an intern may not change a task assignee');

    await page.goto(`${demo.endpoints.appAOrigin}/`);
    const task = await askJob(page, /^Xem task T-12$/);
    assert.match(task, new RegExp(`Người phụ trách: ${current}`), 'T-12 still belongs to the same person');
  });
});

test('oauth browser: a read-only scope cannot draft, though the same person can with propose', async () => {
  await withPage(async ({ demo }, { page }) => {
    await connectFromApp(page, demo, 'a', HOA);
    const readOnly = await tokenWithScope(demo, HOA, 'openid mcp:read');
    const read = await callWithRawToken(demo, readOnly.token, 'get_task', { task_id: 'T-13' });
    assert.equal(read.status, 200, 'a read-only token still reads');

    const refused = await callWithRawToken(demo, readOnly.token, 'propose_task_change', {
      task_ids: ['T-13'],
      changes: { description: 'thử bằng thẻ chỉ đọc' },
    });
    assert.equal(refused.status, 403, 'the tool door refuses a scope the token does not carry');
    assert.equal(refused.refused, true);

    const full = await tokenWithScope(demo, HOA, 'openid mcp:read mcp:propose');
    const drafted = await callWithRawToken(demo, full.token, 'propose_task_change', {
      task_ids: ['T-13'],
      changes: { description: 'thử bằng thẻ đủ phạm vi' },
    });
    assert.equal(drafted.status, 200);
    assert.match(drafted.text, /dx-[0-9a-f]{16}/, 'the same person may draft once the propose scope is granted');
  });
});

test('oauth browser: a forged callback with a foreign iss is refused in Chrome and no token is stored', async () => {
  await withPage(async ({ demo }, { page }) => {
    await connectFromApp(page, demo, 'a', HOA);
    const before = appToken(demo, 'a', HOA);
    await page.goto(`${demo.endpoints.appAOrigin}/callback?state=forged&code=x&iss=https%3A%2F%2Fevil.example`);
    await page.waitForSelector('text=Callback không khớp', { timeout: 20_000 });
    assert.equal(appToken(demo, 'a', HOA), before, 'the fake callback never replaces the real token');
  });
});

test('oauth browser: refusing consent returns access_denied and leaves no connection', async () => {
  await withPage(async ({ demo }, { page }) => {
    await denyConsent(page, demo, 'a', NAM);
    assert.equal(demo.app.store.connectionFor(DEMO_CLIENTS.a.clientId, NAM), undefined, 'a refusal stores no token');
  });
});

test('oauth browser: the app page and its cookies never carry a token, key or page password', async () => {
  await withPage(async ({ demo }, { page }) => {
    await connectFromApp(page, demo, 'a', HOA);
    const token = appToken(demo, 'a', HOA);
    const html = await page.content();
    assert.ok(!html.includes(token), 'the access token is not in the page');
    assert.ok(!html.includes(pagePassword(demo, HOA)), 'the page password is not in the page');
    const cookies = await page.context().cookies();
    for (const cookie of cookies) {
      assert.ok(!cookie.value.includes(token), 'no cookie is the token');
      assert.ok(!cookie.value.startsWith('lab_') && !cookie.value.startsWith('trang_'), 'no cookie is a key or password');
    }
  });
});
