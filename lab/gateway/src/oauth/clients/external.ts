import { OAUTH_SCOPE_PROPOSE, OAUTH_SCOPE_READ } from '../discovery.js';
import {
  DEFAULT_OAUTH_CLIENTS,
  PUBLIC_CLIENT_MAX_CEILING,
  type OAuthClientRegistration,
} from '../provider.js';
import { OAuthConfigError } from '../runtime-config.js';

export const EXTERNAL_CLIENT_ID = 'mausbot-desktop';

export const EXTERNAL_CLIENT_NAME = 'MausBot desktop';

export const EXTERNAL_CLIENT_ID_ENV = 'LAB_OAUTH_EXTERNAL_CLIENT_ID';

export const EXTERNAL_CLIENT_CALLBACKS_ENV = 'LAB_OAUTH_EXTERNAL_CALLBACKS';

export const EXTERNAL_CLIENT_CALLBACK_PATH = '/mcp-oauth/callback';

export const EXTERNAL_CLIENT_SCOPES = [OAUTH_SCOPE_READ, OAUTH_SCOPE_PROPOSE] as const;

function parsePort(text: string): number {
  const port = Number(text);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new OAuthConfigError(`OAuth external client callback port ${text} is not a port between 1 and 65535`);
  }
  return port;
}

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

function callbackEntries(value: string): string[] {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');
}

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

export function oauthClientsFromEnv(env: NodeJS.ProcessEnv): readonly OAuthClientRegistration[] {
  const external = externalClientFromEnv(env);
  if (external === undefined) return DEFAULT_OAUTH_CLIENTS;
  const clash = DEFAULT_OAUTH_CLIENTS.some((client) => client.clientId === external.clientId);
  if (clash) {
    throw new OAuthConfigError(`OAuth external client ${external.clientId} clashes with a demo client id`);
  }
  return [...DEFAULT_OAUTH_CLIENTS, external];
}
