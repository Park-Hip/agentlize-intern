import Provider, { errors, type ClientMetadata, type Configuration, type JWK } from 'oidc-provider';
import type { GatewayDatabase } from '../database.js';
import { isCaller, type Caller } from '../identity/types.js';
import { dataClassRank, type DataClass } from '../policy/data-classes.js';
import {
  OAUTH_AUTHORIZATION_PATH,
  OAUTH_JWKS_PATH,
  OAUTH_REVOCATION_PATH,
  OAUTH_SCOPES,
  OAUTH_SCOPE_PROPOSE,
  OAUTH_SCOPE_READ,
  OAUTH_TOKEN_ENDPOINT_AUTH_METHODS,
  OAUTH_TOKEN_PATH,
  OAUTH_INTERACTION_PREFIX,
  oauthEndpoints,
  resolveOAuthIssuer,
  type OAuthEndpoints,
} from './discovery.js';
import { GrantStore } from './grants/index.js';
import { loadOAuthRuntimeConfig, OAuthConfigError, type OAuthRuntimeConfig } from './runtime-config.js';
import { createOAuthAdapterFactory } from './storage/index.js';

/** The authorization code lives five minutes; the access token one hour (oauth-plan section 3). */
export const OAUTH_CODE_TTL_SECONDS = 5 * 60;
export const OAUTH_ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
/** The provider grant lives four hours, like the Lab grant that keeps a proposal's source of authority. */
export const OAUTH_GRANT_TTL_SECONDS = 4 * 60 * 60;
export const OAUTH_SESSION_TTL_SECONDS = 60 * 60;
export const OAUTH_INTERACTION_TTL_SECONDS = 60 * 60;

/**
 * How a client proves itself at the token endpoint. A case decision from the
 * client survey: a confidential client keeps a backend secret and proves it
 * with Basic, while a public client installed on a person's device sends no
 * secret and relies on PKCE (rd/research/oauth-client-compatibility.md).
 */
export type TokenEndpointAuthMethod = 'client_secret_basic' | 'none';

/**
 * The highest data class a public client may reach. An application that runs
 * on a person's device and holds no secret is not trusted with personal data,
 * so it stops at the lowest class that still carries a record (ADR-0010 3.2).
 */
export const PUBLIC_CLIENT_MAX_CEILING: DataClass = 'internal_general';

/**
 * One pre-registered client. The Lab accepts no other client: `caller` is the
 * client profile the rule file gives its data ceiling, and a request can never
 * name or change it (ADR-0010 section 3.4).
 */
export interface OAuthClientRegistration {
  readonly clientId: string;
  readonly clientName: string;
  /** Exact callback addresses; a request must match one of them character for character. */
  readonly redirectUris: readonly string[];
  /** The profile name the rule file uses for this client's data ceiling. */
  readonly caller: Caller;
  /** The scopes this client may ask for, a subset of `OAUTH_SCOPES`. */
  readonly scopes: readonly string[];
  /** Absent means a confidential client that proves a backend secret with Basic. */
  readonly tokenEndpointAuthMethod?: TokenEndpointAuthMethod | undefined;
  /** The highest class the operator allows this client; a public client may not declare more than `PUBLIC_CLIENT_MAX_CEILING`. */
  readonly maxDataCeiling?: DataClass | undefined;
}

/** The auth method of a registration, defaulting to a confidential client. */
export function clientAuthMethod(client: OAuthClientRegistration): TokenEndpointAuthMethod {
  return client.tokenEndpointAuthMethod ?? 'client_secret_basic';
}

/** True when the client holds no secret and relies on PKCE. */
export function isPublicClient(client: OAuthClientRegistration): boolean {
  return clientAuthMethod(client) === 'none';
}

/**
 * The clients the gateway registers. The two demo clients are confidential and
 * both map to `user_device`, so they share one data ceiling and prove that two
 * independent clients reuse the same tools (SR8). The external client is a
 * public client that runs on a person's device: it holds no secret, proves
 * itself with PKCE, and is capped at the lowest class that carries a record.
 * Its callback is registered per machine by the operator, because the desktop
 * client listens on a port computed from the gateway address (survey section 3).
 */
export const DEFAULT_OAUTH_CLIENTS: readonly OAuthClientRegistration[] = [
  {
    clientId: 'lab-demo-a',
    clientName: 'Lab demo client A',
    redirectUris: ['https://app-a.localhost:8795/callback'],
    caller: 'user_device',
    scopes: [...OAUTH_SCOPES],
  },
  {
    clientId: 'lab-demo-b',
    clientName: 'Lab demo client B',
    redirectUris: ['https://app-b.localhost:8796/callback'],
    caller: 'user_device',
    scopes: [...OAUTH_SCOPES],
  },
];

const ALLOWED_SCOPES: ReadonlySet<string> = new Set(OAUTH_SCOPES);

function checkRedirectUri(uri: string, clientId: string): void {
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    throw new OAuthConfigError(`OAuth client ${clientId} has a redirect URI that is not an address`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new OAuthConfigError(`OAuth client ${clientId} has a redirect URI that is not http or https`);
  }
  if (url.hash !== '') {
    throw new OAuthConfigError(`OAuth client ${clientId} has a redirect URI with a fragment`);
  }
}

/**
 * A public client holds no secret, so a public `client_id` must not buy a
 * higher data ceiling. The only profile at the lab's lowest ceiling that still
 * carries a record is `user_device`; a public client must map to it, and a
 * declared ceiling may not sit above `PUBLIC_CLIENT_MAX_CEILING` (issue #186).
 */
function checkPublicClientCeiling(client: OAuthClientRegistration): void {
  if (!isPublicClient(client)) return;
  if (client.caller !== 'user_device') {
    throw new OAuthConfigError(
      `OAuth client ${client.clientId} is public and must use the user_device profile, not ${client.caller}`,
    );
  }
  if (client.maxDataCeiling !== undefined) {
    const rank = dataClassRank(client.maxDataCeiling);
    if (rank === null || rank > (dataClassRank(PUBLIC_CLIENT_MAX_CEILING) ?? Infinity)) {
      throw new OAuthConfigError(
        `OAuth client ${client.clientId} is public and may not declare a ceiling higher than ${PUBLIC_CLIENT_MAX_CEILING}`,
      );
    }
  }
}

/** Reject a registration set the gateway cannot publish honestly, before a request ever arrives. */
export function checkClientRegistrations(clients: readonly OAuthClientRegistration[]): readonly OAuthClientRegistration[] {
  if (clients.length === 0) throw new OAuthConfigError('OAuth needs at least one registered client');
  const seen = new Set<string>();
  for (const client of clients) {
    if (client.clientId.trim() === '') throw new OAuthConfigError('OAuth client id must not be empty');
    if (seen.has(client.clientId)) throw new OAuthConfigError(`OAuth client ${client.clientId} is registered twice`);
    seen.add(client.clientId);
    if (client.redirectUris.length === 0) {
      throw new OAuthConfigError(`OAuth client ${client.clientId} needs at least one redirect URI`);
    }
    for (const uri of client.redirectUris) checkRedirectUri(uri, client.clientId);
    if (!isCaller(client.caller)) {
      throw new OAuthConfigError(`OAuth client ${client.clientId} has an unknown caller profile`);
    }
    if (client.scopes.length === 0) {
      throw new OAuthConfigError(`OAuth client ${client.clientId} needs at least one scope`);
    }
    for (const scope of client.scopes) {
      if (!ALLOWED_SCOPES.has(scope)) {
        throw new OAuthConfigError(`OAuth client ${client.clientId} asks for a scope the Lab does not issue`);
      }
    }
    const method = clientAuthMethod(client);
    if (!(OAUTH_TOKEN_ENDPOINT_AUTH_METHODS as readonly string[]).includes(method)) {
      throw new OAuthConfigError(`OAuth client ${client.clientId} names a token auth method the Lab does not support`);
    }
    if (client.maxDataCeiling !== undefined && dataClassRank(client.maxDataCeiling) === null) {
      throw new OAuthConfigError(`OAuth client ${client.clientId} declares a data ceiling the Lab does not know`);
    }
    checkPublicClientCeiling(client);
  }
  return clients;
}

/**
 * The client metadata `oidc-provider` validates at startup. A confidential
 * client's secret never leaves the runtime key file; a public client declares
 * no secret at all and the provider requires PKCE for it.
 */
function clientMetadata(client: OAuthClientRegistration, config: OAuthRuntimeConfig): ClientMetadata {
  const method = clientAuthMethod(client);
  const base = {
    client_id: client.clientId,
    client_name: client.clientName,
    redirect_uris: [...client.redirectUris],
    grant_types: ['authorization_code'],
    response_types: ['code'],
    token_endpoint_auth_method: method,
    scope: client.scopes.join(' '),
  } satisfies ClientMetadata;
  if (method === 'none') return base;
  const secret = config.clientSecrets[client.clientId];
  if (secret === undefined || secret === '') {
    throw new OAuthConfigError(`OAuth key file has no client secret for ${client.clientId}`);
  }
  return { ...base, client_secret: secret };
}

export interface OAuthProviderOptions {
  readonly issuer: string;
  readonly db: GatewayDatabase;
  readonly config: OAuthRuntimeConfig;
  /** Defaults to the two pre-registered clients; a test or a later issue may pass its own. */
  readonly clients?: readonly OAuthClientRegistration[] | undefined;
  readonly now?: (() => Date) | undefined;
  /** Receives state refusals only, never a token or a secret. */
  readonly log?: ((line: string) => void) | undefined;
}

export interface OAuthProviderResult {
  readonly provider: Provider;
  readonly endpoints: OAuthEndpoints;
  readonly clients: readonly OAuthClientRegistration[];
  readonly grants: GrantStore;
}

/**
 * Build the one authorization server of the Lab. It keeps every protocol
 * decision inside `oidc-provider` and passes the two Lab-specific
 * requirements through configuration: a fresh grant is required for every
 * connection, and no refresh token is ever issued because no client declares
 * the refresh grant and `issueRefreshToken` is left alone (ADR-0011 2).
 */
export function createOAuthProvider(options: OAuthProviderOptions): OAuthProviderResult {
  const endpoints = oauthEndpoints(options.issuer);
  const clients = checkClientRegistrations(options.clients ?? DEFAULT_OAUTH_CLIENTS);
  const now = options.now ?? ((): Date => new Date());
  const grants = new GrantStore(options.db, now);
  const secureCookies = endpoints.issuer.startsWith('https:');

  const configuration: Configuration = {
    adapter: createOAuthAdapterFactory({
      db: options.db,
      config: options.config,
      now,
      ...(options.log === undefined ? {} : { log: options.log }),
    }),
    clients: clients.map((client) => clientMetadata(client, options.config)),
    jwks: { keys: [options.config.signingKey as JWK] },
    cookies: {
      keys: [...options.config.cookieKeys],
      long: { httpOnly: true, sameSite: 'lax', secure: secureCookies, signed: true },
      short: { httpOnly: true, sameSite: 'lax', secure: secureCookies, signed: true },
    },
    routes: {
      authorization: OAUTH_AUTHORIZATION_PATH,
      token: OAUTH_TOKEN_PATH,
      revocation: OAUTH_REVOCATION_PATH,
      jwks: OAUTH_JWKS_PATH,
    },
    responseTypes: ['code'],
    // Publish only the auth methods the registered clients actually use, so
    // discovery never advertises a method the Lab would refuse (issue #186).
    clientAuthMethods: [...new Set(clients.map((client) => clientAuthMethod(client)))],
    pkce: { required: () => true },
    scopes: [...OAUTH_SCOPES],
    ttl: {
      AccessToken: OAUTH_ACCESS_TOKEN_TTL_SECONDS,
      AuthorizationCode: OAUTH_CODE_TTL_SECONDS,
      Grant: OAUTH_GRANT_TTL_SECONDS,
      IdToken: OAUTH_ACCESS_TOKEN_TTL_SECONDS,
      Interaction: OAUTH_INTERACTION_TTL_SECONDS,
      Session: OAUTH_SESSION_TTL_SECONDS,
    },
    formats: { bitsOfOpaqueRandomness: 256 },
    features: {
      devInteractions: { enabled: false },
      registration: { enabled: false },
      clientIdMetadataDocument: { enabled: false },
      userinfo: { enabled: false },
      introspection: { enabled: false },
      revocation: { enabled: true },
      deviceFlow: { enabled: false },
      pushedAuthorizationRequests: { enabled: false },
      ciba: { enabled: false },
      dPoP: { enabled: false },
      clientCredentials: { enabled: false },
      rpInitiatedLogout: { enabled: false },
      resourceIndicators: {
        enabled: true,
        // The Lab never fills a missing resource: a request without one is refused at the router.
        defaultResource: () => {
          throw new errors.InvalidTarget('a resource indicator is required');
        },
        getResourceServerInfo: (_ctx, resourceIndicator) => {
          if (resourceIndicator !== endpoints.resource) {
            throw new errors.InvalidTarget('the resource indicator is not this gateway');
          }
          return {
            audience: endpoints.resource,
            scope: `${OAUTH_SCOPE_READ} ${OAUTH_SCOPE_PROPOSE}`,
            accessTokenTTL: OAUTH_ACCESS_TOKEN_TTL_SECONDS,
          };
        },
        useGrantedResource: () => false,
      },
    },
    interactions: {
      url: (_ctx, interaction) => `${OAUTH_INTERACTION_PREFIX}${interaction.uid}`,
    },
    findAccount: (_ctx, id) => ({
      accountId: id,
      claims: () => ({ sub: id }),
    }),
  };

  return { provider: new Provider(endpoints.issuer, configuration), endpoints, clients, grants };
}

export interface LoadOAuthKeysOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly dataDir: string;
  readonly clients?: readonly OAuthClientRegistration[] | undefined;
  readonly hasStoredState?: (() => boolean) | undefined;
  readonly now?: (() => Date) | undefined;
}

/**
 * Read or create the runtime secrets for exactly these clients. A secret is
 * required only for a client that proves itself with one; a public client has
 * no secret to store, so the key file never carries one for it.
 */
export function loadOAuthKeys(options: LoadOAuthKeysOptions): OAuthRuntimeConfig {
  const clients = options.clients ?? DEFAULT_OAUTH_CLIENTS;
  return loadOAuthRuntimeConfig({
    dataDir: options.dataDir,
    clientIds: clients.filter((client) => !isPublicClient(client)).map((client) => client.clientId),
    ...(options.env === undefined ? {} : { env: options.env }),
    ...(options.hasStoredState === undefined ? {} : { hasStoredState: options.hasStoredState }),
    ...(options.now === undefined ? {} : { now: options.now }),
  });
}

/** Points the issuer somewhere other than the address the gateway listens on, such as a tunnel address. */
export const OAUTH_ISSUER_ENV = 'LAB_OAUTH_ISSUER';

/** The issuer of this gateway: an explicit value, then the public address, then the address it listens on. */
export function configuredIssuer(env: NodeJS.ProcessEnv, fallbackUrl: string): string {
  const explicit = env[OAUTH_ISSUER_ENV]?.trim();
  if (explicit !== undefined && explicit !== '') return resolveOAuthIssuer(explicit, fallbackUrl);
  return resolveOAuthIssuer(env['LAB_PUBLIC_BASE_URL'], fallbackUrl);
}
