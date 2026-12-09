import { createHash, randomBytes } from 'node:crypto';
import { APP_SESSION_TTL_MS, PENDING_LINK_TTL_MS } from './config.js';

export interface TokenSet {
  readonly accessToken: string;
  readonly tokenType: string;
  readonly scope: string;
  readonly grantExpiresAt: string;
}

export interface Connection {
  readonly employeeId: string;
  readonly clientId: string;
  readonly scopes: readonly string[];
  readonly grantId: string;
  readonly token: TokenSet;
  readonly connectedAt: string;
}

export interface BrowserSession {
  readonly token: string;
  readonly createdAt: number;
  lastSeen: number;
}

export interface PendingLink {
  readonly state: string;
  readonly codeVerifier: string;
  readonly expectedIssuer: string;
  readonly clientId: string;
  readonly redirectUri: string;
  readonly sessionToken: string;
  readonly employeeId: string;
  readonly createdAt: number;
  used: boolean;
}

export interface Pkce {
  readonly verifier: string;
  readonly challenge: string;
}

function b64url(bytes: Buffer): string {
  return bytes.toString('base64url');
}

function digest(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

export function newSecret(bytes = 32): string {
  return b64url(randomBytes(bytes));
}

export function pkcePair(): Pkce {
  const verifier = newSecret(48);
  const challenge = b64url(createHash('sha256').update(verifier).digest());
  return { verifier, challenge };
}

export class DemoStore {
  private readonly sessions = new Map<string, BrowserSession>();
  private readonly pending = new Map<string, PendingLink>();
  private readonly connectionsByClient = new Map<string, Map<string, Connection>>();

  constructor(
    private readonly now: () => Date = () => new Date(),
    private readonly sessionTtlMs = APP_SESSION_TTL_MS,
    private readonly pendingTtlMs = PENDING_LINK_TTL_MS,
  ) {}

  createSession(): { session: BrowserSession; rawToken: string } {
    const rawToken = newSecret(32);
    const at = this.now().getTime();
    const session: BrowserSession = { token: digest(rawToken), createdAt: at, lastSeen: at };
    this.sessions.set(session.token, session);
    return { session, rawToken };
  }

  findSession(rawToken: string): BrowserSession | undefined {
    if (rawToken === '') return undefined;
    return this.findSessionByKey(digest(rawToken));
  }

  findSessionByKey(token: string): BrowserSession | undefined {
    if (token === '') return undefined;
    const session = this.sessions.get(token);
    if (session === undefined) return undefined;
    if (this.now().getTime() - session.lastSeen > this.sessionTtlMs) {
      this.sessions.delete(session.token);
      return undefined;
    }
    session.lastSeen = this.now().getTime();
    return session;
  }

  startLink(input: PendingLink): void {
    this.pending.set(input.state, input);
  }

  consumeLink(state: string): PendingLink | undefined {
    const link = this.pending.get(state);
    if (link === undefined) return undefined;
    if (link.used) return undefined;
    if (this.now().getTime() - link.createdAt > this.pendingTtlMs) {
      this.pending.delete(state);
      return undefined;
    }
    link.used = true;
    this.pending.delete(state);
    return link;
  }

  connect(connection: Connection): void {
    let forClient = this.connectionsByClient.get(connection.clientId);
    if (forClient === undefined) {
      forClient = new Map<string, Connection>();
      this.connectionsByClient.set(connection.clientId, forClient);
    }
    forClient.set(connection.employeeId, connection);
  }

  connectionFor(clientId: string, employeeId: string): Connection | undefined {
    return this.connectionsByClient.get(clientId)?.get(employeeId);
  }

  connectionsOf(clientId: string): Connection[] {
    const forClient = this.connectionsByClient.get(clientId);
    if (forClient === undefined) return [];
    return [...forClient.values()].sort((left, right) => left.employeeId.localeCompare(right.employeeId));
  }

  disconnect(clientId: string, employeeId: string): boolean {
    return this.connectionsByClient.get(clientId)?.delete(employeeId) ?? false;
  }

  clear(): void {
    this.sessions.clear();
    this.pending.clear();
    this.connectionsByClient.clear();
  }
}
