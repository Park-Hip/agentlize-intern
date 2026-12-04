import { randomBytes } from 'node:crypto';
import { isAuthorizationKind, type AuthorizationRef } from '../authorization/index.js';
import type { GatewayDatabase } from '../database.js';
import type { Caller } from '../identity/index.js';
import { grantOfSource, newTraceId, type TraceEntry, type TraceStore } from '../trace/index.js';
import type { DeclarationPreview } from './preview.js';
import type { DeclarationRules } from './schema.js';

export const DECLARATION_ID_PATTERN = /^lk-[0-9a-f]{16}$/;

export const DECLARATION_STATUSES = ['pending', 'confirmed', 'expired'] as const;
export type DeclarationStatus = (typeof DECLARATION_STATUSES)[number];

export interface StoredDeclaration {
  readonly declarationId: string;
  readonly requester: string;
  readonly caller: Caller;
  readonly authorization: AuthorizationRef | null;
  readonly plainText: string;
  readonly readback: string;
  readonly rules: DeclarationRules;
  readonly preview: DeclarationPreview;
  readonly baseVersion: number;
  readonly appliedVersion: number | null;
  readonly status: DeclarationStatus;
  readonly createdAt: string;
  readonly expiresAt: string;
  readonly confirmedBy: string | null;
  readonly confirmedAt: string | null;
}

export interface NewDeclaration {
  readonly requester: string;
  readonly caller: Caller;
  readonly authorization: AuthorizationRef;
  readonly plainText: string;
  readonly readback: string;
  readonly rules: DeclarationRules;
  readonly preview: DeclarationPreview;
  readonly baseVersion: number;
  readonly ttlMinutes: number;
}

export type ConfirmDeclarationResult =
  | { readonly ok: true; readonly declaration: StoredDeclaration }
  | {
      readonly ok: false;
      readonly reason: 'NOT_FOUND' | 'ALREADY_CONFIRMED' | 'EXPIRED';
      readonly declaration?: StoredDeclaration;
    };

interface DeclarationRow {
  declaration_id: string;
  requester: string;
  caller: string;
  auth_kind: string | null;
  auth_id: string | null;
  plain_text: string;
  readback: string;
  rules_json: string;
  preview_json: string;
  base_version: number;
  applied_version: number | null;
  status: DeclarationStatus;
  created_at: string;
  expires_at: string;
  confirmed_by: string | null;
  confirmed_at: string | null;
}

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS declarations (
    declaration_id  TEXT PRIMARY KEY,
    requester       TEXT NOT NULL,
    caller          TEXT NOT NULL,
    auth_kind       TEXT,
    auth_id         TEXT,
    plain_text      TEXT NOT NULL,
    readback        TEXT NOT NULL,
    rules_json      TEXT NOT NULL,
    preview_json    TEXT NOT NULL,
    base_version    INTEGER NOT NULL,
    applied_version INTEGER,
    status          TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'expired')),
    created_at      TEXT NOT NULL,
    expires_at      TEXT NOT NULL,
    confirmed_by    TEXT,
    confirmed_at    TEXT
  );
  CREATE INDEX IF NOT EXISTS declarations_status ON declarations (status, expires_at);
  CREATE INDEX IF NOT EXISTS declarations_applied ON declarations (applied_version);
`;

function toDeclaration(row: DeclarationRow): StoredDeclaration {
  const authorization: AuthorizationRef | null =
    row.auth_kind !== null && row.auth_id !== null && isAuthorizationKind(row.auth_kind)
      ? { kind: row.auth_kind, id: row.auth_id }
      : null;
  return {
    declarationId: row.declaration_id,
    requester: row.requester,
    caller: row.caller as Caller,
    authorization,
    plainText: row.plain_text,
    readback: row.readback,
    rules: JSON.parse(row.rules_json) as DeclarationRules,
    preview: JSON.parse(row.preview_json) as DeclarationPreview,
    baseVersion: row.base_version,
    appliedVersion: row.applied_version,
    status: row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    confirmedBy: row.confirmed_by,
    confirmedAt: row.confirmed_at,
  };
}

export class DeclarationStore {
  constructor(
    private readonly db: GatewayDatabase,
    private readonly trace: TraceStore,
    private readonly now: () => Date = () => new Date(),
  ) {
    db.exec(SCHEMA_SQL);
  }

  create(input: NewDeclaration): StoredDeclaration {
    const declarationId = `lk-${randomBytes(8).toString('hex')}`;
    const createdAt = this.now();
    const expiresAt = new Date(createdAt.getTime() + input.ttlMinutes * 60_000);
    const row: DeclarationRow = {
      declaration_id: declarationId,
      requester: input.requester,
      caller: input.caller,
      auth_kind: input.authorization.kind,
      auth_id: input.authorization.id,
      plain_text: input.plainText,
      readback: input.readback,
      rules_json: JSON.stringify(input.rules),
      preview_json: JSON.stringify(input.preview),
      base_version: input.baseVersion,
      applied_version: null,
      status: 'pending',
      created_at: createdAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      confirmed_by: null,
      confirmed_at: null,
    };
    this.db
      .prepare(
        `INSERT INTO declarations (
          declaration_id, requester, caller, auth_kind, auth_id, plain_text, readback,
          rules_json, preview_json, base_version, applied_version, status, created_at,
          expires_at, confirmed_by, confirmed_at
        ) VALUES (
          @declaration_id, @requester, @caller, @auth_kind, @auth_id, @plain_text, @readback,
          @rules_json, @preview_json, @base_version, @applied_version, @status, @created_at,
          @expires_at, @confirmed_by, @confirmed_at
        )`,
      )
      .run(row);
    return toDeclaration(row);
  }

  expireDue(entry: TraceEntry = 'web'): number {
    return this.db
      .transaction((): number => {
        const nowMs = this.now().getTime();
        const pending = this.db
          .prepare("SELECT * FROM declarations WHERE status = 'pending' ORDER BY rowid")
          .all() as DeclarationRow[];
        let expiredCount = 0;
        for (const row of pending) {
          if (nowMs < Date.parse(row.expires_at)) continue;
          const updated = this.db
            .prepare("UPDATE declarations SET status = 'expired' WHERE declaration_id = ? AND status = 'pending'")
            .run(row.declaration_id);
          if (updated.changes !== 1) continue;
          const parsed = toDeclaration(row);
          this.trace.append({
            traceId: newTraceId(),
            requester: parsed.requester,
            caller: parsed.caller,
            entry,
            tool: 'declaration_expire',
            objectId: parsed.declarationId,
            outcome: 'refused',
            reasonCode: 'APPROVAL_EXPIRED',
            outOfScope: false,
            ruleId: 'DECLARATION.EXPIRED',
            policyVersion: parsed.baseVersion,
            hostUser: null,
            proposalId: null,
            grantId: grantOfSource(parsed.authorization),
            durationMs: 0,
          });
          expiredCount += 1;
        }
        return expiredCount;
      })
      .immediate();
  }

  get(declarationId: string, entry: TraceEntry = 'web'): StoredDeclaration | undefined {
    this.expireDue(entry);
    const row = this.db
      .prepare('SELECT * FROM declarations WHERE declaration_id = ?')
      .get(declarationId) as DeclarationRow | undefined;
    return row === undefined ? undefined : toDeclaration(row);
  }

  activeForVersion(policyVersion: number, entry: TraceEntry = 'http'): StoredDeclaration | undefined {
    this.expireDue(entry);
    const row = this.db
      .prepare(
        "SELECT * FROM declarations WHERE status = 'confirmed' AND applied_version = ? ORDER BY rowid DESC LIMIT 1",
      )
      .get(policyVersion) as DeclarationRow | undefined;
    return row === undefined ? undefined : toDeclaration(row);
  }

  confirm(
    declarationId: string,
    confirmerId: string,
    appliedVersion: number,
    onConfirmed: (confirmed: StoredDeclaration) => void,
  ): ConfirmDeclarationResult {
    return this.db
      .transaction((): ConfirmDeclarationResult => {
        const row = this.db
          .prepare('SELECT * FROM declarations WHERE declaration_id = ?')
          .get(declarationId) as DeclarationRow | undefined;
        if (row === undefined) return { ok: false, reason: 'NOT_FOUND' };
        const current = toDeclaration(row);

        if (current.status === 'confirmed') {
          return { ok: false, reason: 'ALREADY_CONFIRMED', declaration: current };
        }
        const now = this.now();
        if (current.status === 'expired' || now.getTime() >= Date.parse(current.expiresAt)) {
          if (current.status === 'pending') {
            const marked = this.db
              .prepare("UPDATE declarations SET status = 'expired' WHERE declaration_id = ? AND status = 'pending'")
              .run(declarationId);
            if (marked.changes === 1) {
              this.trace.append({
                traceId: newTraceId(),
                requester: current.requester,
                caller: current.caller,
                entry: 'web',
                tool: 'declaration_expire',
                objectId: current.declarationId,
                outcome: 'refused',
                reasonCode: 'APPROVAL_EXPIRED',
                outOfScope: false,
                ruleId: 'DECLARATION.EXPIRED',
                policyVersion: current.baseVersion,
                hostUser: null,
                proposalId: null,
                grantId: grantOfSource(current.authorization),
                durationMs: 0,
              });
            }
          }
          return { ok: false, reason: 'EXPIRED', declaration: { ...current, status: 'expired' } };
        }

        const confirmedAt = now.toISOString();
        const changed = this.db
          .prepare(
            `UPDATE declarations
             SET status = 'confirmed', applied_version = ?, confirmed_by = ?, confirmed_at = ?
             WHERE declaration_id = ? AND status = 'pending'`,
          )
          .run(appliedVersion, confirmerId, confirmedAt, declarationId);
        if (changed.changes !== 1) {
          return { ok: false, reason: 'ALREADY_CONFIRMED', declaration: current };
        }

        const confirmed: StoredDeclaration = {
          ...current,
          status: 'confirmed',
          appliedVersion,
          confirmedBy: confirmerId,
          confirmedAt,
        };
        onConfirmed(confirmed);
        return { ok: true, declaration: confirmed };
      })
      .immediate();
  }
}
