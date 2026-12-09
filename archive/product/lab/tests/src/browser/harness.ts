import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';
import { PERSONAS } from '@lab/shared';
import {
  DEMO_CLIENTS,
  callToolWithToken,
  scopedCaFetch,
  type DemoClientKey,
  type McpReply,
  type RunningDemo,
} from '@lab/oauth-demo';

const INTERACTION_PREFIX = '/interaction/';

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

export function chromeExecutable(): string {
  const configured = process.env['LAB_CHROME_PATH'];
  if (configured !== undefined && configured !== '') return configured;
  for (const candidate of CHROME_CANDIDATES) {
    if (existsSync(candidate)) return candidate;
  }
  return chromium.executablePath();
}

export async function startBrowser(demo: RunningDemo): Promise<Browser> {
  const hosts = [
    new URL(demo.endpoints.issuer).hostname,
    new URL(demo.endpoints.appAOrigin).hostname,
    new URL(demo.endpoints.appBOrigin).hostname,
  ];
  const rules = hosts.map((host) => `MAP ${host} 127.0.0.1`).join(', ');
  return chromium.launch({
    executablePath: chromeExecutable(),
    headless: true,
    args: [
      `--ignore-certificate-errors-spki-list=${demo.certificate.spkiSha256}`,
      `--host-resolver-rules=${rules}`,
      '--no-sandbox',
      '--disable-dev-shm-usage',
    ],
  });
}

export interface BrowserSession {
  readonly page: Page;
  close(): Promise<void>;
}

export async function openSession(browser: Browser): Promise<BrowserSession> {
  const context = await browser.newContext();
  const page = await context.newPage();
  return { page, close: () => context.close() };
}

function personaName(employeeId: string): string {
  const persona = Object.values(PERSONAS).find((candidate) => candidate.employeeId === employeeId);
  if (persona === undefined) throw new Error(`unknown employee ${employeeId}`);
  return persona.fullName;
}

export function pagePassword(demo: RunningDemo, employeeId: string): string {
  const password = demo.pagePasswords[employeeId];
  if (password === undefined) throw new Error(`no page password for ${employeeId}`);
  return password;
}

function appOrigin(demo: RunningDemo, client: DemoClientKey): string {
  return client === 'a' ? demo.endpoints.appAOrigin : demo.endpoints.appBOrigin;
}

async function submitLogin(page: Page, employeeId: string, password: string): Promise<void> {
  await page.locator('#employee').selectOption(employeeId);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: /Đăng nhập giả lập/ }).click();
}

export async function connectFromApp(
  page: Page,
  demo: RunningDemo,
  client: DemoClientKey,
  employeeId: string,
): Promise<void> {
  await page.goto(`${appOrigin(demo, client)}/`);
  await page.getByRole('link', { name: new RegExp(`Kết nối ${personaName(employeeId)}`) }).click();
  await page.waitForSelector('text=Đăng nhập giả lập', { timeout: 20_000 });
  await submitLogin(page, employeeId, pagePassword(demo, employeeId));
  await page.waitForSelector('text=Cho phép kết nối', { timeout: 20_000 });
  await page.getByRole('button', { name: /^Cho phép$/ }).click();
  await page.waitForSelector('text=đã kết nối', { timeout: 20_000 });
}

export async function ensureConnected(
  page: Page,
  demo: RunningDemo,
  client: DemoClientKey,
  employeeId: string,
): Promise<void> {
  if (demo.app.store.connectionFor(DEMO_CLIENTS[client].clientId, employeeId) !== undefined) return;
  await connectFromApp(page, demo, client, employeeId);
}

export async function denyConsent(
  page: Page,
  demo: RunningDemo,
  client: DemoClientKey,
  employeeId: string,
): Promise<void> {
  await page.goto(`${appOrigin(demo, client)}/`);
  await page.getByRole('link', { name: new RegExp(`Kết nối ${personaName(employeeId)}`) }).click();
  await page.waitForSelector('text=Đăng nhập giả lập', { timeout: 20_000 });
  await submitLogin(page, employeeId, pagePassword(demo, employeeId));
  await page.waitForSelector('text=Cho phép kết nối', { timeout: 20_000 });
  await page.getByRole('button', { name: /^Từ chối$/ }).click();
  await page.waitForSelector('text=access_denied', { timeout: 20_000 });
}

export async function askJob(page: Page, label: RegExp): Promise<string> {
  await page.getByRole('button', { name: label }).first().click();
  await page.waitForSelector('text=Kết quả kịch bản cố định', { timeout: 20_000 });
  return page.locator('pre').innerText();
}

export async function gatewayLogin(
  page: Page,
  demo: RunningDemo,
  employeeId: string,
  next: string,
): Promise<void> {
  await page.goto(`${demo.endpoints.issuer}/dang-nhap?next=${encodeURIComponent(next)}`);
  await submitLogin(page, employeeId, pagePassword(demo, employeeId));
  await page.waitForURL((url) => url.pathname === next, { timeout: 20_000 });
}

export function appToken(demo: RunningDemo, client: DemoClientKey, employeeId: string): string {
  const connection = demo.app.store.connectionFor(DEMO_CLIENTS[client].clientId, employeeId);
  if (connection === undefined) throw new Error(`no connection for ${employeeId} on client ${client}`);
  return connection.token.accessToken;
}

export async function proposeWithToken(
  demo: RunningDemo,
  client: DemoClientKey,
  employeeId: string,
  args: Readonly<Record<string, unknown>>,
): Promise<{ reply: McpReply; proposalId: string | null }> {
  const reply = await callToolWithToken({
    resource: demo.endpoints.resource,
    accessToken: appToken(demo, client, employeeId),
    tool: 'propose_task_change',
    args,
    ca: demo.certificate.ca,
  });
  const proposalId = /\/xac-nhan\/(dx-[0-9a-f]{16})/.exec(reply.text)?.[1] ?? null;
  return { reply, proposalId };
}

export async function readTaskWithToken(
  demo: RunningDemo,
  client: DemoClientKey,
  employeeId: string,
  taskId: string,
): Promise<McpReply> {
  return callToolWithToken({
    resource: demo.endpoints.resource,
    accessToken: appToken(demo, client, employeeId),
    tool: 'get_task',
    args: { task_id: taskId },
    ca: demo.certificate.ca,
  });
}

export async function callWithRawToken(
  demo: RunningDemo,
  token: string,
  tool: string,
  args: Readonly<Record<string, unknown>>,
): Promise<McpReply> {
  try {
    return await callToolWithToken({
      resource: demo.endpoints.resource,
      accessToken: token,
      tool,
      args,
      ca: demo.certificate.ca,
    });
  } catch (cause) {
    const text = cause instanceof Error ? cause.message : String(cause);
    const refused = /NOT_PERMITTED|insufficient_scope|401|403/.test(text);
    return {
      status: refused ? 403 : 500,
      text,
      reasonCode: refused ? 'NOT_PERMITTED' : null,
      traceId: null,
      isError: true,
      refused,
    };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

export async function waitTaskAssignee(
  demo: RunningDemo,
  client: DemoClientKey,
  employeeId: string,
  taskId: string,
  assignee: string,
  timeoutMs = 30_000,
): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  let last = '';
  while (Date.now() < deadline) {
    const reply = await readTaskWithToken(demo, client, employeeId, taskId);
    last = reply.text;
    if (last.includes(`Người phụ trách: ${assignee}`)) return last;
    await sleep(250);
  }
  throw new Error(`task ${taskId} did not become ${assignee}: ${last.slice(0, 240)}`);
}

export async function waitCommandsDone(
  demo: RunningDemo,
  proposalId: string,
  expected: number,
  timeoutMs = 45_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const commands = demo.gateway.commands.listByProposal(proposalId);
    if (commands.length === expected && commands.every((command) => command.status === 'done')) return;
    await sleep(250);
  }
  throw new Error(`the ${expected} commands of ${proposalId} did not all finish in time`);
}

function pkce(): { verifier: string; challenge: string } {
  const verifier = `verifier-${randomBytes(40).toString('base64url')}`;
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') };
}

function keepCookies(jar: Map<string, string>, response: Response): void {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  for (const line of headers.getSetCookie?.() ?? []) {
    const pair = line.split(';')[0] ?? '';
    const at = pair.indexOf('=');
    if (at > 0) jar.set(pair.slice(0, at), pair.slice(at + 1));
  }
}

function cookieHeader(jar: Map<string, string>): string {
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
}

async function follow(
  scoped: ReturnType<typeof scopedCaFetch>,
  jar: Map<string, string>,
  start: string,
  base: string,
  stopAtInteraction: boolean,
): Promise<{ html: string; url: string }> {
  let next = new URL(start, base).toString();
  for (let hop = 0; hop < 12; hop += 1) {
    const response = await scoped.fetch(next, { redirect: 'manual', headers: { cookie: cookieHeader(jar) } });
    keepCookies(jar, response);
    const location = response.headers.get('location');
    if (location === null) return { html: await response.text(), url: next };
    next = new URL(location, next).toString();
    if (stopAtInteraction && next.includes(INTERACTION_PREFIX)) {
      const page = await scoped.fetch(next, { redirect: 'manual', headers: { cookie: cookieHeader(jar) } });
      keepCookies(jar, page);
      return { html: await page.text(), url: next };
    }
  }
  throw new Error(`the flow did not stop within 12 hops at ${next}`);
}

export interface ScopeToken {
  readonly token: string;
  readonly scope: string;
  readonly grantId: string;
}

export async function tokenWithScope(demo: RunningDemo, employeeId: string, scope: string): Promise<ScopeToken> {
  const client = DEMO_CLIENTS.a;
  const redirectUri = client.redirectUri;
  const keys = JSON.parse(await readFile(join(demo.dataDir, 'oauth-keys', 'keys.json'), 'utf8')) as {
    clientSecrets: Record<string, string>;
  };
  const secret = keys.clientSecrets[client.clientId] ?? '';
  const pair = pkce();
  const state = `state-${randomBytes(12).toString('base64url')}`;

  const scoped = scopedCaFetch(demo.certificate.ca);
  const jar = new Map<string, string>();
  try {
    const authorize = new URL(`${demo.endpoints.issuer}/oauth/auth`);
    authorize.searchParams.set('client_id', client.clientId);
    authorize.searchParams.set('response_type', 'code');
    authorize.searchParams.set('redirect_uri', redirectUri);
    authorize.searchParams.set('scope', scope);
    authorize.searchParams.set('code_challenge', pair.challenge);
    authorize.searchParams.set('code_challenge_method', 'S256');
    authorize.searchParams.set('resource', demo.endpoints.resource);
    authorize.searchParams.set('state', state);

    const login = await follow(scoped, jar, authorize.toString(), demo.endpoints.issuer, true);
    const csrf = /name="csrf" value="([^"]+)"/.exec(login.html)?.[1] ?? '';
    const loginPost = await scoped.fetch(login.url, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: cookieHeader(jar) },
      body: new URLSearchParams({ csrf, employee: employeeId, password: pagePassword(demo, employeeId) }).toString(),
    });
    keepCookies(jar, loginPost);
    const consent = await follow(scoped, jar, loginPost.headers.get('location') ?? '', login.url, false);
    const consentCsrf = /name="csrf" value="([^"]+)"/.exec(consent.html)?.[1] ?? '';
    const consentPost = await scoped.fetch(consent.url, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'content-type': 'application/x-www-form-urlencoded', cookie: cookieHeader(jar) },
      body: new URLSearchParams({ csrf: consentCsrf, decision: 'allow' }).toString(),
    });
    keepCookies(jar, consentPost);
    const callback = await follow(scoped, jar, consentPost.headers.get('location') ?? '', consent.url, false);
    const code = new URL(callback.url).searchParams.get('code') ?? '';
    if (code === '') throw new Error('the authorization returned no code');

    const tokenResponse = await scoped.fetch(`${demo.endpoints.issuer}/oauth/token`, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        authorization: `Basic ${Buffer.from(`${client.clientId}:${secret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: pair.verifier,
        resource: demo.endpoints.resource,
      }).toString(),
    });
    const body = (await tokenResponse.json()) as Record<string, unknown>;
    const token = typeof body['access_token'] === 'string' ? body['access_token'] : '';
    if (token === '') throw new Error(`the exchange failed: ${JSON.stringify(body)}`);
    const grant = demo.gateway.oauth.grants
      .list()
      .find((candidate) => candidate.employeeId === employeeId && candidate.scope === scope);
    return { token, scope, grantId: grant?.grantId ?? '' };
  } finally {
    await scoped.close();
  }
}
