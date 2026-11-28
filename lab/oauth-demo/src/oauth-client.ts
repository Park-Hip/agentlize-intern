import { randomBytes } from 'node:crypto';

export interface AuthServerMetadata {
  readonly issuer: string;
  readonly authorization_endpoint: string;
  readonly token_endpoint: string;
  readonly revocation_endpoint?: string;
  readonly jwks_uri?: string;
}

export interface DiscoveryResult {
  readonly metadata: AuthServerMetadata;
  readonly documentsAgree: boolean;
}

export type Discovered = ({ readonly ok: true } & DiscoveryResult) | { readonly ok: false; readonly error: string };

function sameOriginWith(value: string, expected: string): boolean {
  try {
    return new URL(value).origin === new URL(expected).origin;
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function metadataOf(value: unknown): AuthServerMetadata | undefined {
  if (!isRecord(value)) return undefined;
  const issuer = value['issuer'];
  const authorization = value['authorization_endpoint'];
  const token = value['token_endpoint'];
  if (typeof issuer !== 'string' || typeof authorization !== 'string' || typeof token !== 'string') return undefined;
  return {
    issuer,
    authorization_endpoint: authorization,
    token_endpoint: token,
    ...(typeof value['revocation_endpoint'] === 'string' ? { revocation_endpoint: value['revocation_endpoint'] } : {}),
    ...(typeof value['jwks_uri'] === 'string' ? { jwks_uri: value['jwks_uri'] } : {}),
  };
}

export async function discover(issuer: string, fetchImpl: typeof fetch = fetch): Promise<Discovered> {
  const urls = [`${issuer}/.well-known/oauth-authorization-server`, `${issuer}/.well-known/openid-configuration`];
  const documents: AuthServerMetadata[] = [];
  for (const url of urls) {
    let response: Response;
    try {
      response = await fetchImpl(url, { headers: { accept: 'application/json' } });
    } catch (cause) {
      return { ok: false, error: `Không mở được tài liệu discovery ${url}: ${messageOf(cause)}` };
    }
    if (!response.ok) return { ok: false, error: `Tài liệu discovery ${url} trả HTTP ${response.status}` };
    const body = (await response.json().catch(() => undefined)) as unknown;
    const metadata = metadataOf(body);
    if (metadata === undefined) return { ok: false, error: `Tài liệu discovery ${url} thiếu trường bắt buộc` };
    if (metadata.issuer !== issuer) {
      return { ok: false, error: `Tài liệu discovery ${url} khai issuer ${metadata.issuer}, không phải ${issuer}` };
    }
    if (!sameOriginWith(metadata.authorization_endpoint, issuer) || !sameOriginWith(metadata.token_endpoint, issuer)) {
      return { ok: false, error: `Tài liệu discovery ${url} trỏ endpoint ra ngoài ${issuer}` };
    }
    documents.push(metadata);
  }
  const [first, second] = documents;
  if (first === undefined || second === undefined) return { ok: false, error: 'Thiếu tài liệu discovery' };
  return {
    ok: true,
    metadata: first,
    documentsAgree:
      first.issuer === second.issuer &&
      first.authorization_endpoint === second.authorization_endpoint &&
      first.token_endpoint === second.token_endpoint,
  };
}

export interface AuthorizeUrlInput {
  readonly metadata: AuthServerMetadata;
  readonly clientId: string;
  readonly redirectUri: string;
  readonly scope: string;
  readonly resource: string;
  readonly state: string;
  readonly codeChallenge: string;
}

export function authorizeUrl(input: AuthorizeUrlInput): string {
  const url = new URL(input.metadata.authorization_endpoint);
  url.searchParams.set('client_id', input.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('redirect_uri', input.redirectUri);
  url.searchParams.set('scope', input.scope);
  url.searchParams.set('state', input.state);
  url.searchParams.set('code_challenge', input.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('resource', input.resource);
  return url.toString();
}

export interface TokenResponse {
  readonly access_token: string;
  readonly token_type: string;
  readonly scope?: string;
  readonly expires_in?: number;
  readonly id_token?: string;
}

export type ExchangeResult =
  | { readonly ok: true; readonly token: TokenResponse; readonly responseIssuer: string | null }
  | { readonly ok: false; readonly error: string };

export async function exchangeCode(input: {
  readonly metadata: AuthServerMetadata;
  readonly expectedIssuer: string;
  readonly resource: string;
  readonly clientId: string;
  readonly clientSecret: string;
  readonly code: string;
  readonly redirectUri: string;
  readonly codeVerifier: string;
  readonly fetchImpl?: typeof fetch;
}): Promise<ExchangeResult> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: input.code,
    redirect_uri: input.redirectUri,
    code_verifier: input.codeVerifier,
    resource: input.resource,
  });
  let response: Response;
  try {
    response = await fetchImpl(input.metadata.token_endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        authorization: `Basic ${Buffer.from(`${input.clientId}:${input.clientSecret}`).toString('base64')}`,
      },
      body: body.toString(),
    });
  } catch (cause) {
    return { ok: false, error: `Không gọi được máy đổi mã: ${messageOf(cause)}` };
  }
  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  if (text !== '') {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      return { ok: false, error: 'Máy đổi mã trả lời không phải JSON' };
    }
  }
  if (!response.ok) {
    const error = typeof parsed['error'] === 'string' ? parsed['error'] : `HTTP ${response.status}`;
    const description = typeof parsed['error_description'] === 'string' ? ` (${parsed['error_description']})` : '';
    return { ok: false, error: `Đổi mã thất bại: ${error}${description}` };
  }
  const token = tokenOf(parsed);
  if (token === undefined) return { ok: false, error: 'Máy đổi mã không trả access_token' };
  const responseIssuer = typeof parsed['iss'] === 'string' ? parsed['iss'] : null;
  if (responseIssuer !== null && responseIssuer !== input.expectedIssuer) {
    return { ok: false, error: `Máy đổi mã trả iss ${responseIssuer}, không phải ${input.expectedIssuer}` };
  }
  return { ok: true, token, responseIssuer };
}

function tokenOf(value: Record<string, unknown>): TokenResponse | undefined {
  const accessToken = value['access_token'];
  const tokenType = value['token_type'];
  if (typeof accessToken !== 'string' || accessToken === '' || typeof tokenType !== 'string') return undefined;
  return {
    access_token: accessToken,
    token_type: tokenType,
    ...(typeof value['scope'] === 'string' ? { scope: value['scope'] } : {}),
    ...(typeof value['expires_in'] === 'number' ? { expires_in: value['expires_in'] } : {}),
    ...(typeof value['id_token'] === 'string' ? { id_token: value['id_token'] } : {}),
  };
}

export function newState(): string {
  return randomBytes(32).toString('base64url');
}

export function checkCallbackIssuer(expected: string, got: string | null): boolean {
  return got !== null && got === expected;
}

function messageOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}
