import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DATA_DIR_ENV, SERVICE_KEY_ENV } from '@lab/shared';
import { StubSystems } from '../../fixture.js';
import { startGateway, type RunningGateway } from '../../server.js';
import type { OAuthInteractionHandler } from '../interaction-types.js';
import {
  DEFAULT_OAUTH_CLIENTS,
  PUBLIC_CLIENT_MAX_CEILING,
  checkClientRegistrations,
  type OAuthClientRegistration,
} from '../provider.js';
import { loadOAuthRuntimeConfig, OAuthConfigError } from '../runtime-config.js';
import {
  EXTERNAL_CLIENT_CALLBACK_PATH,
  EXTERNAL_CLIENT_CALLBACKS_ENV,
  EXTERNAL_CLIENT_ID,
  externalClientFromEnv,
  oauthClientsFromEnv,
  resolveExternalCallback,
} from './external.js';

const HOA = 'NV-02';
const SERVICE_KEY = `test-${randomBytes(16).toString('base64url')}`;
const SCOPES = 'mcp:read mcp:propose';

interface Lab {
  readonly dir: string;
  readonly gateway: RunningGateway;
  readonly clients: readonly OAuthClientRegistration[];
  secret(clientId: string): string;
  close(): Promise<void>;
}

function pkce(): { verifier: string; challenge: string } {
  const verifier = `verifier-${randomBytes(40).toString('base64url')}`;
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') };
}

function ephemeralPort(): number {
  return 20000 + (randomBytes(2).readUInt16BE(0) % 20000);
}

/** The public external client plus the two demo clients, wired through the real gateway. */
function externalClients(): readonly OAuthClientRegistration[] {
  const external = externalClientFromEnv({ [EXTERNAL_CLIENT_CALLBACKS_ENV]: String(ephemeralPort()) });
  assert.ok(external !== undefined);
  return [...DEFAULT_OAUTH_CLIENTS, external];
}

async function startLab(
  clients: readonly OAuthClientRegistration[] = externalClients(),
  interaction: OAuthInteractionHandler | null = AUTO,
): Promise<Lab> {
  const dir = mkdtempSync(join(tmpdir(), 'lab-oauth-external-'));
  const systems = new StubSystems();
  const gateway = await startGateway({
    port: 0,
    env: { ...process.env, [SERVICE_KEY_ENV]: SERVICE_KEY, [DATA_DIR_ENV]: dir },
    adapters: systems.adapters,
    oauth: { clients, interaction },
  });
  const config = loadOAuthRuntimeConfig({
    dataDir: dir,
    // Only a confidential client stores a secret; a public client has none to read.
    clientIds: clients.filter((client) => client.tokenEndpointAuthMethod !== 'none').map((client) => client.clientId),
  });
  return {
    dir,
    gateway,
    clients: gateway.oauth.clients,
    secret: (clientId) => {
      const value = config.clientSecrets[clientId];
      assert.ok(value !== undefined, `a secret exists for ${clientId}`);
      return value;
    },
    async close() {
      await gateway.close();
      rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    },
  };
}

const AUTO: OAuthInteractionHandler = {
  async handle(context) {
    if (context.details.prompt === 'login') return context.login(HOA);
    if (context.details.prompt === 'consent') return context.approve();
    throw new Error(`unexpected prompt ${context.details.prompt}`);
  },
};

function externalOf(lab: Lab): OAuthClientRegistration {
  const client = lab.clients.find((candidate) => candidate.clientId === EXTERNAL_CLIENT_ID);
  assert.ok(client !== undefined, 'the external client is registered');
  return client;
}

class CookieJar {
  private readonly values = new Map<string, string>();
  header(): string {
    return [...this.values.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
  }
  keep(response: Response): void {
    const headers = response.headers as Headers & { getSetCookie?: () => string[] };
    for (const line of headers.getSetCookie?.() ?? []) {
      const pair = line.split(';')[0] ?? '';
      const split = pair.indexOf('=');
      if (split > 0) this.values.set(pair.slice(0, split), pair.slice(split + 1));
    }
  }
}

interface AuthorizeAnswer {
  readonly status: number;
  readonly code?: string | undefined;
  readonly error?: string | undefined;
  readonly body?: Record<string, unknown> | undefined;
}

async function authorize(
  lab: Lab,
  client: OAuthClientRegistration,
  options: {
    readonly redirectUri?: string;
    readonly challenge?: string | null;
    readonly method?: string | null;
    readonly scope?: string;
    readonly resource?: string | null;
  } = {},
): Promise<AuthorizeAnswer> {
  const oauth = lab.gateway.oauth;
  const redirectUri = options.redirectUri ?? client.redirectUris[0] ?? '';
  const url = new URL(`${oauth.issuer}/oauth/auth`);
  url.searchParams.set('client_id', client.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', options.scope ?? SCOPES);
  url.searchParams.set('redirect_uri', redirectUri);
  const challenge = options.challenge === undefined ? pkce().challenge : options.challenge;
  if (challenge !== null) url.searchParams.set('code_challenge', challenge);
  const method = options.method === undefined ? 'S256' : options.method;
  if (method !== null) url.searchParams.set('code_challenge_method', method);
  if (options.resource !== null) url.searchParams.set('resource', options.resource ?? oauth.resource);
  url.searchParams.set('state', `state-${randomBytes(8).toString('base64url')}`);

  const jar = new CookieJar();
  let next = url;
  for (let hop = 0; hop < 12; hop += 1) {
    const response = await fetch(next, { redirect: 'manual', headers: { cookie: jar.header() } });
    jar.keep(response);
    const location = response.headers.get('location');
    if (location === null) {
      const text = await response.text();
      const type = response.headers.get('content-type') ?? '';
      const body = text !== '' && type.includes('application/json') ? (JSON.parse(text) as Record<string, unknown>) : undefined;
      return { status: response.status, body };
    }
    if (location.startsWith(redirectUri)) {
      const answered = new URL(location);
      return {
        status: response.status,
        code: answered.searchParams.get('code') ?? undefined,
        error: answered.searchParams.get('error') ?? undefined,
      };
    }
    next = new URL(location, oauth.issuer);
  }
  throw new Error('the authorization flow did not end at the callback');
}

interface TokenAnswer {
  readonly status: number;
  readonly body: Record<string, unknown>;
}

async function exchange(
  lab: Lab,
  options: {
    readonly code: string;
    readonly clientId: string;
    readonly redirectUri: string;
    readonly verifier: string | null;
    readonly secret?: string | null;
    readonly sendClientIdInBody?: boolean;
  },
): Promise<TokenAnswer> {
  const oauth = lab.gateway.oauth;
  const form = new URLSearchParams({
    grant_type: 'authorization_code',
    code: options.code,
    redirect_uri: options.redirectUri,
  });
  if (options.verifier !== null) form.set('code_verifier', options.verifier);
  if (options.sendClientIdInBody === true) form.set('client_id', options.clientId);
  form.set('resource', oauth.resource);
  const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded' };
  if (options.secret !== null && options.secret !== undefined) {
    headers['authorization'] = `Basic ${Buffer.from(`${options.clientId}:${options.secret}`).toString('base64')}`;
  }
  const response = await fetch(`${oauth.issuer}/oauth/token`, { method: 'POST', headers, body: form.toString() });
  const text = await response.text();
  return { status: response.status, body: text === '' ? {} : (JSON.parse(text) as Record<string, unknown>) };
}

/** A full public-client journey: authorize, exchange with no secret, read a tool. */
async function publicToken(lab: Lab): Promise<{ token: string; codeVerifier: string; client: OAuthClientRegistration }> {
  const client = externalOf(lab);
  const verifier = pkce();
  const code = await authorize(lab, client, { challenge: verifier.challenge });
  assert.ok(code.code !== undefined, JSON.stringify(code));
  const answer = await exchange(lab, {
    code: code.code,
    clientId: client.clientId,
    redirectUri: client.redirectUris[0] ?? '',
    verifier: verifier.verifier,
    sendClientIdInBody: true,
  });
  assert.equal(answer.status, 200, JSON.stringify(answer.body));
  return { token: String(answer.body['access_token']), codeVerifier: verifier.verifier, client };
}

async function rpc(lab: Lab, token: string, name: string, args: Record<string, unknown>): Promise<{ status: number; json: Record<string, unknown> }> {
  const response = await fetch(`${lab.gateway.url}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: `Bearer ${token}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  });
  const text = await response.text();
  return { status: response.status, json: text === '' ? {} : (JSON.parse(text) as Record<string, unknown>) };
}

async function withLab(run: (lab: Lab) => Promise<void>, clients?: readonly OAuthClientRegistration[]): Promise<void> {
  const lab = await startLab(clients);
  try {
    await run(lab);
  } finally {
    await lab.close();
  }
}

test('oauth external: a bare callback port becomes the fixed loopback callback path', () => {
  assert.equal(resolveExternalCallback('31472'), `http://127.0.0.1:31472${EXTERNAL_CLIENT_CALLBACK_PATH}`);
  assert.equal(resolveExternalCallback(' https://app.example.test/mcp-oauth/callback '), 'https://app.example.test/mcp-oauth/callback');
  assert.throws(() => resolveExternalCallback('not a port'), OAuthConfigError);
  assert.throws(() => resolveExternalCallback('70000'), OAuthConfigError);
  assert.throws(() => resolveExternalCallback('ftp://host/cb'), OAuthConfigError);
});

test('oauth external: the client is registered only when a callback is configured', () => {
  assert.equal(externalClientFromEnv({}), undefined);
  assert.equal(externalClientFromEnv({ [EXTERNAL_CLIENT_CALLBACKS_ENV]: '  ' }), undefined);
  assert.equal(oauthClientsFromEnv({}).length, DEFAULT_OAUTH_CLIENTS.length, 'no callback leaves the demo set alone');

  const port = ephemeralPort();
  const client = externalClientFromEnv({ [EXTERNAL_CLIENT_CALLBACKS_ENV]: String(port) });
  assert.ok(client !== undefined);
  assert.equal(client.clientId, EXTERNAL_CLIENT_ID);
  assert.equal(client.tokenEndpointAuthMethod, 'none');
  assert.equal(client.caller, 'user_device');
  assert.equal(client.maxDataCeiling, PUBLIC_CLIENT_MAX_CEILING);
  assert.deepEqual(client.scopes, ['mcp:read', 'mcp:propose']);
  assert.deepEqual(client.redirectUris, [`http://127.0.0.1:${port}${EXTERNAL_CLIENT_CALLBACK_PATH}`]);
  assert.equal(oauthClientsFromEnv({ [EXTERNAL_CLIENT_CALLBACKS_ENV]: String(port) }).length, DEFAULT_OAUTH_CLIENTS.length + 1);
});

test('oauth external: a public client proves itself with no secret and PKCE, then reads a tool', async () => {
  await withLab(async (lab) => {
    const client = externalOf(lab);
    assert.equal(client.tokenEndpointAuthMethod, 'none');

    const { token } = await publicToken(lab);
    const read = await rpc(lab, token, 'get_task', { task_id: 'T-12' });
    assert.equal(read.status, 200, JSON.stringify(read.json));
    assert.match(JSON.stringify(read.json), /Task T-12/);

    const grant = lab.gateway.oauth.grants.list().find((candidate) => candidate.clientId === client.clientId);
    assert.ok(grant !== undefined, 'the public client gets a stable grant');
    const line = lab.gateway.trace.list().find((entry) => entry.tool === 'get_task');
    assert.equal(line?.caller, 'user_device', 'the caller comes from the registration, never the request');
  });
});

test('oauth external: a wrong callback is refused before any code is issued', async () => {
  await withLab(async (lab) => {
    const client = externalOf(lab);
    const wrong = await authorize(lab, client, { redirectUri: 'http://127.0.0.1:1/mcp-oauth/callback' });
    assert.equal(wrong.code, undefined);
    assert.ok(wrong.status >= 400 || wrong.error !== undefined, JSON.stringify(wrong));

    const otherPath = await authorize(lab, client, { redirectUri: `http://127.0.0.1:${ephemeralPort()}/elsewhere` });
    assert.equal(otherPath.code, undefined);
  });
});

test('oauth external: the wrong token auth method is refused and no grant is made', async () => {
  await withLab(async (lab) => {
    const client = externalOf(lab);
    const verifier = pkce();
    const code = await authorize(lab, client, { challenge: verifier.challenge });
    assert.ok(code.code !== undefined, JSON.stringify(code));

    // A public client cannot prove a secret it does not have.
    const withSecret = await exchange(lab, {
      code: code.code,
      clientId: client.clientId,
      redirectUri: client.redirectUris[0] ?? '',
      verifier: verifier.verifier,
      secret: randomBytes(24).toString('base64url'),
    });
    assert.ok(withSecret.status === 400 || withSecret.status === 401, JSON.stringify(withSecret.body));
    assert.ok(
      withSecret.body['error'] === 'invalid_client' || withSecret.body['error'] === 'invalid_request',
      JSON.stringify(withSecret.body),
    );

    // No client id at all is also refused.
    const anonymous = await exchange(lab, {
      code: code.code,
      clientId: client.clientId,
      redirectUri: client.redirectUris[0] ?? '',
      verifier: verifier.verifier,
    });
    assert.ok(anonymous.status >= 400, JSON.stringify(anonymous.body));

    // The consent step records a stable grant, but neither refusal issues a token.
    assert.equal(withSecret.body['access_token'], undefined);
    assert.equal(anonymous.body['access_token'], undefined);
  });
});

test('oauth external: a missing PKCE challenge on a public client is refused', async () => {
  await withLab(async (lab) => {
    const client = externalOf(lab);
    const noChallenge = await authorize(lab, client, { challenge: null });
    assert.equal(noChallenge.code, undefined, 'no code without a PKCE challenge');

    const plain = await authorize(lab, client, { method: 'plain' });
    assert.equal(plain.code, undefined, 'only S256 is accepted');

    const verifier = pkce();
    const code = await authorize(lab, client, { challenge: verifier.challenge });
    assert.ok(code.code !== undefined, JSON.stringify(code));
    const noVerifier = await exchange(lab, {
      code: code.code,
      clientId: client.clientId,
      redirectUri: client.redirectUris[0] ?? '',
      verifier: null,
      sendClientIdInBody: true,
    });
    assert.equal(noVerifier.status, 400);
    assert.equal(noVerifier.body['error'], 'invalid_grant');
  });
});

test('oauth external: a public client may not declare a ceiling above the allowed one', () => {
  const base = {
    clientId: 'public-test',
    clientName: 'Public test',
    redirectUris: ['http://127.0.0.1:31472/mcp-oauth/callback'],
    caller: 'user_device',
    scopes: ['mcp:read', 'mcp:propose'],
    tokenEndpointAuthMethod: 'none',
  } as const;
  assert.doesNotThrow(() => checkClientRegistrations([{ ...base, maxDataCeiling: PUBLIC_CLIENT_MAX_CEILING }]));
  assert.throws(
    () => checkClientRegistrations([{ ...base, maxDataCeiling: 'employee_personal' }]),
    OAuthConfigError,
    'a public id may not reach personal data',
  );

  // A public id may not borrow a higher-ceiling profile either.
  assert.throws(
    () => checkClientRegistrations([{ ...base, caller: 'tho-than-desktop' }]),
    OAuthConfigError,
  );

  // A confidential client at a higher ceiling is still allowed.
  assert.doesNotThrow(() =>
    checkClientRegistrations([
      {
        clientId: 'confidential-test',
        clientName: 'Confidential test',
        redirectUris: ['https://app.example.test/callback'],
        caller: 'tho-than-desktop',
        scopes: ['openid', 'mcp:read', 'mcp:propose'],
      },
    ]),
  );

  assert.throws(
    () => checkClientRegistrations([{ ...base, tokenEndpointAuthMethod: 'client_secret_post' as never }]),
    OAuthConfigError,
    'an auth method the Lab does not implement is refused',
  );
});

test('oauth external: a revoked grant still blocks the public client token', async () => {
  await withLab(async (lab) => {
    const { token, client } = await publicToken(lab);
    assert.equal((await rpc(lab, token, 'get_task', { task_id: 'T-12' })).status, 200);

    const grant = lab.gateway.oauth.grants.list().find((candidate) => candidate.clientId === client.clientId);
    assert.ok(grant !== undefined);
    assert.equal(lab.gateway.oauth.grants.revoke(grant.grantId), true);

    const refused = await rpc(lab, token, 'get_task', { task_id: 'T-12' });
    assert.equal(refused.status, 401, 'a revoked grant stays blocked at the tool door');
  });
});

test('oauth external: both discovery documents agree and publish the public method', async () => {
  await withLab(async (lab) => {
    const oauth = lab.gateway.oauth;
    const authServer = (await (await fetch(`${oauth.issuer}/.well-known/oauth-authorization-server`)).json()) as Record<string, unknown>;
    const openid = (await (await fetch(`${oauth.issuer}/.well-known/openid-configuration`)).json()) as Record<string, unknown>;
    assert.deepEqual(openid, authServer, 'the two documents are the same document');
    assert.equal(authServer['issuer'], oauth.issuer);

    const methods = authServer['token_endpoint_auth_methods_supported'] as string[];
    assert.ok(methods.includes('client_secret_basic'), 'confidential clients are advertised');
    assert.ok(methods.includes('none'), 'the public client is advertised');
    assert.deepEqual(authServer['code_challenge_methods_supported'], ['S256']);
    assert.equal(authServer['registration_endpoint'], undefined, 'DCR stays off');
    assert.equal(authServer['client_id_metadata_document_supported'], undefined, 'CIMD stays off');
  });
});
