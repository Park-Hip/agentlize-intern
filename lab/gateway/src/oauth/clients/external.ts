import { OAUTH_SCOPE_PROPOSE, OAUTH_SCOPE_READ } from '../discovery.js';
import {
  DEFAULT_OAUTH_CLIENTS,
  PUBLIC_CLIENT_MAX_CEILING,
  type OAuthClientRegistration,
} from '../provider.js';
import { OAuthConfigError } from '../runtime-config.js';

/** The fixed client id the external desktop client uses; a copy of a survey default, not a secret. */
export const EXTERNAL_CLIENT_ID = 'mausbot-desktop';

/** What the external client is called on the consent page. */
export const EXTERNAL_CLIENT_NAME = 'MausBot desktop';

/** Points the external client id somewhere other than `EXTERNAL_CLIENT_ID`, for an operator who must rename it. */
export const EXTERNAL_CLIENT_ID_ENV = 'LAB_OAUTH_EXTERNAL_CLIENT_ID';

/**
 * The callbacks the external client may return to, as a comma-separated list.
 * An entry is either an absolute `http(s)` address or a bare loopback port, in
 * which case the fixed desktop path `/mcp-oauth/callback` is added. Empty or
 * absent means the gateway does not register the external client at all.
 */
export const EXTERNAL_CLIENT_CALLBACKS_ENV = 'LAB_OAUTH_EXTERNAL_CALLBACKS';

/** The path a desktop client listens on for the authorization code (survey section 3). */
export const EXTERNAL_CLIENT_CALLBACK_PATH = '/mcp-oauth/callback';

/** The scopes the external client may ask for: read and propose, never a direct write. */
export const EXTERNAL_CLIENT_SCOPES = [OAUTH_SCOPE_READ, OAUTH_SCOPE_PROPOSE] as const;

function parsePort(text: string): number {
  const port = Number(text);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new OAuthConfigError(`OAuth external client callback port ${text} is not a port between 1 and 65535`);
  }
  return port;
}

/**
 * Turn one configured callback entry into an exact redirect URI. A bare port
 * becomes the loopback callback the desktop client opens; an absolute address
 * is kept as written so an operator can register a different host or path.
 */
export function resolveExternalCallback(entry: string): string {
  const trimmed = entry.trim();
  if (trimmed === '') throw new OAuthConfigError('OAuth external client callback must not be empty');
  if (/^\d+$/.test(trimmed)) {
    return `http://127.0.0.1:${parsePort(trimmed)}${EXTERNAL_CLIENT_CALLBACK_PATH}`;
  }
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new OAuthConfigError(`OAuth external client callback ${trimmed} is not a port or an address`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new OAuthConfigError(`OAuth external client callback ${trimmed} is not http or https`);
  }
  return url.toString();
}

/** Split a configured list, tolerate empty segments, and keep order. */
function callbackEntries(value: string): string[] {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');
}

/**
 * Build the external pre-registered client from the environment, or undefined
 * when no callback is configured. It is a public client: no secret, PKCE only,
 * and the lowest ceiling that still carries a record. The secret file never
 * holds a value for it.
 */
export function externalClientFromEnv(env: NodeJS.ProcessEnv): OAuthClientRegistration | undefined {
  const configured = env[EXTERNAL_CLIENT_CALLBACKS_ENV];
  if (configured === undefined || configured.trim() === '') return undefined;
  const redirectUris = callbackEntries(configured).map((entry) => resolveExternalCallback(entry));
  if (redirectUris.length === 0) return undefined;
  const clientId = env[EXTERNAL_CLIENT_ID_ENV]?.trim() || EXTERNAL_CLIENT_ID;
  return {
    clientId,
    clientName: EXTERNAL_CLIENT_NAME,
    redirectUris,
    caller: 'user_device',
    scopes: [...EXTERNAL_CLIENT_SCOPES],
    tokenEndpointAuthMethod: 'none',
    maxDataCeiling: PUBLIC_CLIENT_MAX_CEILING,
  };
}

/**
 * The full client set a gateway registers: the two demo clients plus the
 * external client when it is configured. A test that passes its own clients
 * never reaches this function, so it cannot change a test's set by accident.
 */
export function oauthClientsFromEnv(env: NodeJS.ProcessEnv): readonly OAuthClientRegistration[] {
  const external = externalClientFromEnv(env);
  if (external === undefined) return DEFAULT_OAUTH_CLIENTS;
  const clash = DEFAULT_OAUTH_CLIENTS.some((client) => client.clientId === external.clientId);
  if (clash) {
    throw new OAuthConfigError(`OAuth external client ${external.clientId} clashes with a demo client id`);
  }
  return [...DEFAULT_OAUTH_CLIENTS, external];
}
