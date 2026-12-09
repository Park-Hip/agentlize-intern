import { createPublicKey, verify as verifySignature } from 'node:crypto';

export interface IdTokenClaims {
  readonly iss: string;
  readonly sub: string;
  readonly aud: string | readonly string[];
  readonly exp: number;
  readonly iat?: number;
}

export interface VerifyInput {
  readonly idToken: string;
  readonly expectedIssuer: string;
  readonly clientId: string;
  readonly jwksUri: string;
  readonly now?: Date;
  readonly fetchImpl?: typeof fetch;
}

export type VerifyResult =
  | { readonly ok: true; readonly claims: IdTokenClaims }
  | { readonly ok: false; readonly error: string };

interface Jwk {
  readonly kty?: string;
  readonly kid?: string;
  readonly alg?: string;
  readonly n?: string;
  readonly e?: string;
}

function decodeSegment(segment: string): unknown {
  try {
    return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as unknown;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function keysFrom(jwksUri: string, fetchImpl: typeof fetch): Promise<readonly Jwk[]> {
  const response = await fetchImpl(jwksUri, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`JWKS trả HTTP ${response.status}`);
  const body = (await response.json()) as unknown;
  if (!isRecord(body) || !Array.isArray(body['keys'])) throw new Error('JWKS không có keys');
  return body['keys'].filter(isRecord) as unknown as readonly Jwk[];
}

export async function verifyIdToken(input: VerifyInput): Promise<VerifyResult> {
  const parts = input.idToken.split('.');
  if (parts.length !== 3) return { ok: false, error: 'id_token không đúng ba phần' };
  const [headerPart, payloadPart, signaturePart] = parts;
  if (headerPart === undefined || payloadPart === undefined || signaturePart === undefined) {
    return { ok: false, error: 'id_token thiếu phần' };
  }

  const header = decodeSegment(headerPart);
  const payload = decodeSegment(payloadPart);
  if (!isRecord(header) || !isRecord(payload)) return { ok: false, error: 'id_token không đọc được' };
  if (header['alg'] !== 'RS256') return { ok: false, error: `id_token dùng alg ${String(header['alg'])}, cần RS256` };

  const fetchImpl = input.fetchImpl ?? fetch;
  let keys: readonly Jwk[];
  try {
    keys = await keysFrom(input.jwksUri, fetchImpl);
  } catch (cause) {
    return { ok: false, error: `Không đọc được JWKS: ${cause instanceof Error ? cause.message : String(cause)}` };
  }

  const kid = typeof header['kid'] === 'string' ? header['kid'] : undefined;
  const candidate = kid === undefined ? keys[0] : keys.find((key) => key.kid === kid);
  if (candidate === undefined || candidate.n === undefined || candidate.e === undefined) {
    return { ok: false, error: 'JWKS không có khoá ký khớp id_token' };
  }

  let verified = false;
  try {
    const key = createPublicKey({ key: { kty: 'RSA', n: candidate.n, e: candidate.e }, format: 'jwk' });
    verified = verifySignature(
      'RSA-SHA256',
      Buffer.from(`${headerPart}.${payloadPart}`, 'ascii'),
      key,
      Buffer.from(signaturePart, 'base64url'),
    );
  } catch (cause) {
    return { ok: false, error: `Không kiểm được chữ ký id_token: ${cause instanceof Error ? cause.message : String(cause)}` };
  }
  if (!verified) return { ok: false, error: 'Chữ ký id_token không khớp JWKS' };

  const iss = payload['iss'];
  const sub = payload['sub'];
  const aud = payload['aud'];
  const exp = payload['exp'];
  if (typeof iss !== 'string' || typeof sub !== 'string' || typeof exp !== 'number') {
    return { ok: false, error: 'id_token thiếu iss, sub hoặc exp' };
  }
  if (iss !== input.expectedIssuer) return { ok: false, error: `id_token khai iss ${iss}, không phải ${input.expectedIssuer}` };
  const audiences = typeof aud === 'string' ? [aud] : Array.isArray(aud) ? aud.filter((a): a is string => typeof a === 'string') : [];
  if (!audiences.includes(input.clientId)) return { ok: false, error: 'id_token không dành cho ứng dụng này' };
  const nowSeconds = Math.floor((input.now ?? new Date()).getTime() / 1000);
  if (exp <= nowSeconds) return { ok: false, error: 'id_token đã hết hạn' };

  return {
    ok: true,
    claims: {
      iss,
      sub,
      aud: typeof aud === 'string' ? aud : audiences,
      exp,
      ...(typeof payload['iat'] === 'number' ? { iat: payload['iat'] } : {}),
    },
  };
}
