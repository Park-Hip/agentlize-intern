import { randomBytes } from 'node:crypto';
import type { ActionSpec } from '../adapters/types.js';
import { isAuthorizationKind, type AuthorizationRef } from '../authorization/index.js';
import type { GatewayDatabase } from '../database.js';
import type { Caller } from '../identity/index.js';
import { compareRecordIds, fingerprintOf, NEW_RECORD_ID, type Changes, type ItemKind } from './fingerprint.js';

/** A proposal lives this long before its requester has pressed Gửi. After it the page and the status tool say it has expired. */
export const PROPOSAL_TTL_MS = 30 * 60 * 1000;

/** Thrown by `create` when a person already has the allowed number of waiting proposals. */
export class PendingLimitError extends Error {
  constructor(readonly limit: number) {
    super(`a person may have at most ${limit} proposals waiting`);
    this.name = 'PendingLimitError';
  }
}

/** A lead's note on a decision keeps at most this much of their sentence (ADR-0008 section 3.2). */
export const MAX_APPROVAL_REASON = 500;

export const PROPOSAL_STATUSES = [
  'awaiting_confirmation',
  'awaiting_approval',
  'confirmed',
  'cancelled',
  'rejected',
  'expired',
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const PROPOSAL_ID_PATTERN = /^dx-[0-9a-f]{16}$/;

/** The gateway refuses to start on a database from before change sets or before the approval step (ADR-0007 section 4). */
export const OLD_DATABASE_MESSAGE =
  'gateway.sqlite được tạo bởi một bản cũ, chưa có bảng mục của đề xuất hoặc chưa có bước duyệt. ' +
  'Hãy xoá thư mục dữ liệu (lab/.data, hoặc thư mục trong LAB_DATA_DIR) rồi khởi động lại; dữ liệu của Lab là giả lập.';

/** One record a proposal would change, with the values read when the proposal was drafted. */
export interface ProposalItem {
  /** 1 to N, in record-code order; also the position in the idempotency key. */
  readonly position: number;
  /** The registered adapter that owns the record, for example `task`. */
  readonly system: string;
  readonly recordType: string;
  readonly recordId: string;
  /** The record version read when the proposal was drafted; 0 for a create. */
  readonly baseVersion: number;
  /** `create` asks the target to make a new record; absent means `update`. */
  readonly kind: ItemKind;
  readonly previous: Changes;
  readonly changes: Changes;
}

/** One person's answer on the approval step: approve or reject, with the print it was given for. */
export interface Approval {
  readonly proposalId: string;
  readonly actor: string;
  readonly decision: 'approve' | 'reject';
  readonly fingerprint: string;
  /** The lead's sentence: a note on an approval, the reason for a rejection; null when there was none. */
  readonly reason: string | null;
  readonly at: string;
}

export interface Proposal {
  readonly proposalId: string;
  readonly requester: string;
  readonly caller: Caller;
  /**
   * The durable source that drafted this proposal: a key today, a Lab grant
   * once OAuth exists. Checked again at Gửi, at approval and at the outbox
   * boundary, so revoking it blocks the write. Null means the row predates the
   * migration and no one can say which source proved the requester, so every
   * step refuses it.
   */
  readonly authorization: AuthorizationRef | null;
  readonly tool: string;
  /** Every item of a proposal is of this one record type (ADR-0007 section 3.3). */
  readonly recordType: string;
  /** The change group the agent asked for, with only the fields at least one item changes. */
  readonly changes: Changes;
  /** True when the rule file says the item count needs a lead's approval before the write. */
  readonly requiresApproval: boolean;
  readonly approverRoles: readonly string[];
  /** Why the rule file requires approval, in words a person reads. Null when no approval is needed. */
  readonly approvalReason: string | null;
  /** When the lead's approval window ends. Null until the requester presses Gửi. */
  readonly approvalExpiresAt: string | null;
  /** The approval or rejection that settled this proposal, at most one. */
  readonly approval: Approval | null;
  readonly items: readonly ProposalItem[];
  readonly fingerprint: string;
  readonly risk: 'normal';
  readonly policyVersion: number;
  readonly status: ProposalStatus;
  readonly createdAt: string;
  readonly expiresAt: string;
}

export interface NewProposalItem {
  readonly system: string;
  readonly recordType: string;
  /** Ignored for a create; the store gives it a placeholder. */
  readonly recordId: string;
  /** 0 for a create. */
  readonly baseVersion: number;
  /** Absent means `update`, so a caller from before create needs no edit. */
  readonly kind?: ItemKind;
  readonly previous: Changes;
  readonly changes: Changes;
}

export interface NewProposal {
  readonly requester: string;
  readonly caller: Caller;
  readonly authorization: AuthorizationRef;
  readonly tool: string;
  readonly recordType: string;
  readonly changes: Changes;
  readonly requiresApproval: boolean;
  readonly approverRoles?: readonly string[];
  /** The sentence the approval page shows when it explains why this needs a lead. */
  readonly approvalReason?: string | null;
  readonly policyVersion: number;
  readonly items: readonly NewProposalItem[];
}

export type Decision = 'confirm' | 'cancel';

export type DecideFailure =
  | 'NOT_FOUND'
  | 'NOT_REQUESTER'
  | 'NOT_PERMITTED'
  | 'POLICY_UNAVAILABLE'
  | 'SELF_APPROVAL'
  | 'APPROVAL_EXPIRED'
  | 'APPROVAL_USED'
  | 'CONTENT_CHANGED';

/**
 * What a press of Gửi does, decided inside the transaction that moves the
 * proposal. A wait is not a refusal: the proposal goes to the lead's inbox
 * (ADR-0007 section 3.4).
 */
export type ConfirmRoute =
  | { readonly kind: 'write'; readonly ruleId: string; readonly policyVersion: number | null }
  | {
      readonly kind: 'wait';
      readonly approvalExpiresAt: Date;
      readonly approvalReason: string;
      readonly ruleId: string;
      readonly policyVersion: number | null;
    }
  | { readonly kind: 'refuse'; readonly reason: 'NOT_PERMITTED' | 'POLICY_UNAVAILABLE' };

/** What the cumulative count looks for: one person, one record type, one set of actions, one window. */
export interface BulkCountQuery {
  readonly requester: string;
  readonly recordType: string;
  /** Action name to the fields that carry it, as `actionFields` returns them. */
  readonly actions: Readonly<Record<string, readonly string[]>>;
  /** Start of the window; a proposal drafted before it does not count. */
  readonly since: Date;
  /**
   * Count proposals still waiting for their own press. The draft counts them,
   * so its answer warns early. The press does not: those items have not
   * committed to a write yet, and counting them would make two presses that
   * race both wait instead of one, so the second press counts the first.
   */
  readonly includeAwaitingPress: boolean;
  /** The proposal being pressed now, which must not count itself. */
  readonly excludeProposalId?: string;
}

export type DecideResult =
  | { readonly ok: true; readonly proposal: Proposal }
  | { readonly ok: false; readonly reason: DecideFailure; readonly proposal?: Proposal };

interface Row {
  proposal_id: string;
  requester: string;
  caller: Caller;
  authorization_kind: string | null;
  authorization_id: string | null;
  tool: string;
  record_type: string;
  changes: string;
  requires_approval: number;
  approver_roles: string;
  approval_reason: string | null;
  approval_expires_at: string | null;
  fingerprint: string;
  risk: 'normal';
  policy_version: number;
  status: ProposalStatus;
  created_at: string;
  expires_at: string;
}

interface ItemRow {
  proposal_id: string;
  position: number;
  system: string;
  record_type: string;
  record_id: string;
  base_version: number;
  kind: ItemKind;
  previous: string;
  changes: string;
}

interface ApprovalRow {
  proposal_id: string;
  actor: string;
  decision: 'approve' | 'reject';
  fingerprint: string;
  reason: string | null;
  at: string;
}

const quoted = (values: readonly string[]): string => values.map((value) => `'${value}'`).join(', ');

/**
 * Keep every string field and drop everything else, so an adapter may declare
 * a field this file never heard of and a changed column can still never carry
 * a value of another type.
 */
function parseChanges(json: string): Changes {
  const raw = JSON.parse(json) as Record<string, unknown>;
  const kept: Record<string, string> = {};
  for (const [field, value] of Object.entries(raw)) {
    if (typeof value === 'string') kept[field] = value;
  }
  return kept;
}

function toItem(row: ItemRow): ProposalItem {
  return {
    position: row.position,
    system: row.system,
    recordType: row.record_type,
    recordId: row.record_id,
    baseVersion: row.base_version,
    kind: row.kind,
    previous: parseChanges(row.previous),
    changes: parseChanges(row.changes),
  };
}

function toApproval(row: ApprovalRow | undefined): Approval | null {
  if (row === undefined) return null;
  return {
    proposalId: row.proposal_id,
    actor: row.actor,
    decision: row.decision,
    fingerprint: row.fingerprint,
    reason: row.reason,
    at: row.at,
  };
}

/** A row whose kind is missing or not one the code knows has no usable source, so it is blocked rather than guessed. */
function authorizationOf(row: Row): AuthorizationRef | null {
  const kind = row.authorization_kind;
  const id = row.authorization_id;
  if (kind === null || id === null || !isAuthorizationKind(kind)) return null;
  return { kind, id };
}

function toProposal(row: Row, items: readonly ProposalItem[], approval: Approval | null = null): Proposal {
  return {
    proposalId: row.proposal_id,
    requester: row.requester,
    caller: row.caller,
    authorization: authorizationOf(row),
    tool: row.tool,
    recordType: row.record_type,
    changes: parseChanges(row.changes),
    requiresApproval: row.requires_approval === 1,
    approverRoles: JSON.parse(row.approver_roles || '[]') as string[],
    approvalReason: row.approval_reason,
    approvalExpiresAt: row.approval_expires_at,
    approval,
    items,
    fingerprint: row.fingerprint,
    risk: row.risk,
    policyVersion: row.policy_version,
    status: row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

/** What a person should be told right now: a waiting proposal past its time is expired even if no one has looked since. */
export function effectiveStatus(proposal: Proposal, now: Date): ProposalStatus {
  if (proposal.status === 'awaiting_confirmation' && now.getTime() >= Date.parse(proposal.expiresAt)) return 'expired';
  if (
    proposal.status === 'awaiting_approval' &&
    proposal.approvalExpiresAt !== null &&
    now.getTime() >= Date.parse(proposal.approvalExpiresAt)
  ) {
    return 'expired';
  }
  return proposal.status;
}

/**
 * For each action a change group asks for, every field of the adapter that
 * carries that action. The group names only the fields at least one item
 * changes, while the count must also recognise an earlier proposal that
 * changed a sibling field of the same action, for example `due` for an
 * assignee change (ADR-0007 section 3.4).
 */
export function actionFields(
  changes: Changes,
  actions: readonly ActionSpec[],
): Record<string, readonly string[]> {
  const groups: Record<string, readonly string[]> = {};
  for (const action of actions) {
    if (action.fields.some((field) => changes[field] !== undefined)) groups[action.name] = [...action.fields];
  }
  return groups;
}

/**
 * Owns the `proposals`, `proposal_items`, `confirmations` and `approvals`
 * tables (spec section 6, ADR-0007 section 3.3, ADR-0008 section 3.2). A
 * proposal is never edited: it is confirmed, sent for approval, approved,
 * rejected, cancelled or left to expire, and each of those happens at most
 * once.
 */
export class ProposalStore {
  constructor(
    private readonly db: GatewayDatabase,
    private readonly now: () => Date = () => new Date(),
  ) {
    // A table from before change sets or before the approval step cannot be
    // migrated in place. The lab data is simulated, so the operator deletes the
    // folder and starts again.
    const existing = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'proposals'")
      .get() as { name: string } | undefined;
    if (existing !== undefined) {
      const columns = db.prepare("PRAGMA table_info('proposals')").all() as { name: string }[];
      const names = new Set(columns.map((column) => column.name));
      if (!names.has('record_type') || !names.has('approval_expires_at')) {
        throw new Error(OLD_DATABASE_MESSAGE);
      }
      if (!names.has('approver_roles')) db.exec("ALTER TABLE proposals ADD COLUMN approver_roles TEXT NOT NULL DEFAULT '[]'");
      // Move the source of authority from the old single key id to a kind and
      // an id. The transaction keeps every old proposal whole: requester,
      // status, content, fingerprint, deadlines and idempotency keys are not
      // touched. A row that never stored a key stays null, which every step
      // refuses instead of guessing a source.
      if (!names.has('authorization_kind')) {
        db.transaction(() => {
          db.exec('ALTER TABLE proposals ADD COLUMN authorization_kind TEXT');
          db.exec('ALTER TABLE proposals ADD COLUMN authorization_id TEXT');
          if (names.has('drafted_by_key_id')) {
            db.exec(
              "UPDATE proposals SET authorization_kind = 'key', authorization_id = drafted_by_key_id WHERE drafted_by_key_id IS NOT NULL",
            );
          }
        })();
      }
    }

    db.exec(`
      CREATE TABLE IF NOT EXISTS proposals (
        proposal_id        TEXT PRIMARY KEY,
        requester          TEXT NOT NULL,
        caller             TEXT NOT NULL,
        authorization_kind TEXT,
        authorization_id   TEXT,
        tool               TEXT NOT NULL,
        record_type        TEXT NOT NULL,
        changes            TEXT NOT NULL,
        requires_approval  INTEGER NOT NULL CHECK (requires_approval IN (0, 1)),
        approver_roles    TEXT NOT NULL DEFAULT '[]',
        approval_reason    TEXT,
        approval_expires_at TEXT,
        fingerprint        TEXT NOT NULL,
        risk               TEXT NOT NULL CHECK (risk IN ('normal')),
        policy_version     INTEGER NOT NULL,
        status             TEXT NOT NULL CHECK (status IN (${quoted(PROPOSAL_STATUSES)})),
        created_at         TEXT NOT NULL,
        expires_at         TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS proposals_requester ON proposals (requester);
      CREATE INDEX IF NOT EXISTS proposals_status ON proposals (status);
      CREATE TABLE IF NOT EXISTS proposal_items (
        proposal_id TEXT NOT NULL REFERENCES proposals (proposal_id),
        position    INTEGER NOT NULL,
        system      TEXT NOT NULL,
        record_type TEXT NOT NULL,
        record_id   TEXT NOT NULL,
        base_version INTEGER NOT NULL,
        kind        TEXT NOT NULL DEFAULT 'update',
        previous    TEXT NOT NULL,
        changes     TEXT NOT NULL,
        PRIMARY KEY (proposal_id, position),
        UNIQUE (proposal_id, record_id)
      );
      CREATE TABLE IF NOT EXISTS confirmations (
        seq         INTEGER PRIMARY KEY AUTOINCREMENT,
        proposal_id TEXT NOT NULL REFERENCES proposals (proposal_id),
        actor       TEXT NOT NULL,
        decision    TEXT NOT NULL CHECK (decision IN ('confirm', 'cancel', 'approve', 'reject')),
        fingerprint TEXT NOT NULL,
        reason      TEXT,
        at          TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS confirmations_proposal ON confirmations (proposal_id);
    `);
    // A database from before the create contract keeps its rows; the new column
    // defaults to `update`, so every earlier item reads exactly as it did.
    const itemColumns = db.prepare("PRAGMA table_info('proposal_items')").all() as { name: string }[];
    if (!itemColumns.some((column) => column.name === 'kind')) {
      db.exec("ALTER TABLE proposal_items ADD COLUMN kind TEXT NOT NULL DEFAULT 'update'");
    }
  }

  /**
   * One proposal and all its items, in one transaction. Items are ordered by
   * record code and numbered from 1, so the same set always gets the same
   * positions and the same fingerprint.
   * The pending count and the insert share the transaction, so two drafts that
   * race cannot both pass the last free slot.
   * `pendingLimit` is required: the caller reads it from the rule file through
   * the policy engine, so the store never falls back to a number of its own.
   */
  create(input: NewProposal, pendingLimit: number): Proposal {
    const createdAt = this.now();
    const orderedItems = [...input.items].sort((left, right) => compareRecordIds(left.recordId, right.recordId));
    const items: ProposalItem[] = orderedItems.map((item, index) => {
      const kind = item.kind ?? 'update';
      return {
        position: index + 1,
        system: item.system,
        recordType: item.recordType,
        // A create has no code yet. The placeholder is unique per item and
        // keeps the row key and the fingerprint stable until the target answers.
        recordId: kind === 'create' ? `${NEW_RECORD_ID}:${index + 1}` : item.recordId,
        baseVersion: kind === 'create' ? 0 : item.baseVersion,
        kind,
        previous: item.previous,
        changes: item.changes,
      };
    });

    const row: Row = {
      proposal_id: `dx-${randomBytes(8).toString('hex')}`,
      requester: input.requester,
      caller: input.caller,
      authorization_kind: input.authorization.kind,
      authorization_id: input.authorization.id,
      tool: input.tool,
      record_type: input.recordType,
      changes: JSON.stringify(input.changes),
      requires_approval: input.requiresApproval ? 1 : 0,
      approver_roles: JSON.stringify(input.approverRoles ?? []),
      approval_reason: input.approvalReason ?? null,
      approval_expires_at: null,
      fingerprint: fingerprintOf(items),
      risk: 'normal',
      policy_version: input.policyVersion,
      status: 'awaiting_confirmation',
      created_at: createdAt.toISOString(),
      expires_at: new Date(createdAt.getTime() + PROPOSAL_TTL_MS).toISOString(),
    };

    this.db
      .transaction(() => {
        if (this.countPending(input.requester) >= pendingLimit) throw new PendingLimitError(pendingLimit);
        this.db
          .prepare(
            `INSERT INTO proposals (proposal_id, requester, caller, authorization_kind, authorization_id, tool, record_type, changes,
                                    requires_approval, approver_roles, approval_reason, approval_expires_at, fingerprint, risk,
                                    policy_version, status, created_at, expires_at)
             VALUES (@proposal_id, @requester, @caller, @authorization_kind, @authorization_id, @tool, @record_type, @changes,
                     @requires_approval, @approver_roles, @approval_reason, @approval_expires_at, @fingerprint, @risk,
                     @policy_version, @status, @created_at, @expires_at)`,
          )
          .run(row);
        const insertItem = this.db.prepare(
          `INSERT INTO proposal_items (proposal_id, position, system, record_type, record_id, base_version, kind, previous, changes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        );
        for (const item of items) {
          insertItem.run(
            row.proposal_id,
            item.position,
            item.system,
            item.recordType,
            item.recordId,
            item.baseVersion,
            item.kind,
            JSON.stringify(item.previous),
            JSON.stringify(item.changes),
          );
        }
      })
      .immediate();

    return toProposal(row, items);
  }

  get(proposalId: string): Proposal | undefined {
    const row = this.db.prepare('SELECT * FROM proposals WHERE proposal_id = ?').get(proposalId) as Row | undefined;
    if (row === undefined) return undefined;
    const items = this.db
      .prepare('SELECT * FROM proposal_items WHERE proposal_id = ? ORDER BY position')
      .all(proposalId) as ItemRow[];
    const approval = this.db
      .prepare(
        "SELECT * FROM confirmations WHERE proposal_id = ? AND decision IN ('approve', 'reject') ORDER BY seq DESC LIMIT 1",
      )
      .get(proposalId) as ApprovalRow | undefined;
    return toProposal(row, items.map(toItem), toApproval(approval));
  }

  /**
   * The proposals this person still has to act on: waiting for their own press
   * and waiting for a lead, without the ones past the deadline of their stage.
   * A proposal that has been sent or settled is no longer waiting.
   */
  countPending(requester: string): number {
    const row = this.db
      .prepare(
        `SELECT COUNT(*) AS waiting
         FROM proposals
         WHERE requester = @requester
           AND (
             (status = 'awaiting_confirmation' AND expires_at > @now)
             OR (
               status = 'awaiting_approval'
               AND (approval_expires_at IS NULL OR approval_expires_at > @now)
             )
           )`,
      )
      .get({ requester, now: this.now().toISOString() }) as { waiting: number };
    return row.waiting;
  }

  gameAmount(player: string, incident: string, includeAwaitingConfirmation = true, excludeProposalId = ''): number {
    const rows = this.db
      .prepare(`SELECT p.changes AS changes
                FROM proposals p
                WHERE p.record_type = 'compensation'
                  AND p.proposal_id <> ?
                  AND (
                    p.status = 'awaiting_approval'
                    OR (? = 1 AND p.status = 'awaiting_confirmation')
                    OR (p.status = 'confirmed' AND EXISTS (
                      SELECT 1 FROM write_commands c
                      WHERE c.proposal_id = p.proposal_id AND c.status IN ('not_sent', 'sent_unknown')
                    ))
                  )`)
      .all(excludeProposalId, includeAwaitingConfirmation ? 1 : 0) as { changes: string }[];
    return rows.reduce((total, row) => {
      const changes = parseChanges(row.changes);
      return changes['player'] === player && changes['incident'] === incident
        ? total + Number(changes['diamonds'] ?? 0)
        : total;
    }, 0);
  }

  /** Proposals a lead still has to answer, oldest deadline first; the pages filter by who may approve them. */
  listAwaitingApproval(): Proposal[] {
    const rows = this.db
      .prepare("SELECT proposal_id FROM proposals WHERE status = 'awaiting_approval' ORDER BY approval_expires_at, created_at")
      .all() as { proposal_id: string }[];
    return rows.flatMap((row) => {
      const proposal = this.get(row.proposal_id);
      return proposal === undefined ? [] : [proposal];
    });
  }

  /**
   * The items this person already has in flight for the same actions: proposals
   * drafted inside the window that wait for a lead or were confirmed without a
   * lead's approval, plus, when `includeAwaitingPress` is set, proposals still
   * waiting for their own press. Items a lead approved are never counted again,
   * and a proposal past the deadline of its stage no longer counts
   * (ADR-0007 section 3.4).
   */
  countTowardBulk(query: BulkCountQuery): Record<string, number> {
    const rows = this.db
      .prepare(
        `SELECT p.changes AS changes,
                (SELECT COUNT(*) FROM proposal_items i WHERE i.proposal_id = p.proposal_id) AS item_count
         FROM proposals p
         WHERE p.requester = @requester
           AND p.record_type = @recordType
           AND p.created_at >= @since
           AND (
             p.status = 'confirmed'
             OR (p.status = 'awaiting_approval' AND p.approval_expires_at IS NOT NULL AND p.approval_expires_at > @now)
             OR (@includeAwaitingPress = 1 AND p.status = 'awaiting_confirmation' AND p.expires_at > @now)
           )
           AND (@excludeProposalId = '' OR p.proposal_id <> @excludeProposalId)
           AND NOT EXISTS (
             SELECT 1 FROM confirmations c
             WHERE c.proposal_id = p.proposal_id AND c.decision = 'approve'
           )`,
      )
      .all({
        requester: query.requester,
        recordType: query.recordType,
        since: query.since.toISOString(),
        now: this.now().toISOString(),
        includeAwaitingPress: query.includeAwaitingPress ? 1 : 0,
        excludeProposalId: query.excludeProposalId ?? '',
      }) as { changes: string; item_count: number }[];

    const totals: Record<string, number> = {};
    for (const action of Object.keys(query.actions)) totals[action] = 0;
    for (const row of rows) {
      const changes = parseChanges(row.changes);
      for (const [action, fields] of Object.entries(query.actions)) {
        if (fields.some((field) => changes[field] !== undefined)) {
          totals[action] = (totals[action] ?? 0) + row.item_count;
        }
      }
    }
    return totals;
  }

  /**
   * A lead approves a proposal that waits for approval, with an optional
   * sentence of at most 500 characters. The checks the approval decided on are
   * done again here, in one transaction: the person may not be the requester,
   * the proposal still waits, its deadline has not passed, its print still
   * matches, and `allowed` says the rule file and directory still permit this
   * lead and this request. On success the proposal becomes `confirmed`; the
   * caller creates the write commands in `record`, inside the same transaction.
   */
  approve(
    proposalId: string,
    actor: string,
    reason: string | null,
    allowed: () => boolean,
    record: (proposal: Proposal) => void,
    allowSelfApproval = false,
  ): DecideResult {
    const text = reason === null ? null : reason.trim().slice(0, MAX_APPROVAL_REASON);
    return this.db
      .transaction((): DecideResult => {
        const row = this.db.prepare('SELECT * FROM proposals WHERE proposal_id = ?').get(proposalId) as Row | undefined;
        if (row === undefined) return { ok: false, reason: 'NOT_FOUND' };
        const proposal = toProposal(row, this.itemsOf(proposalId));
        if (!allowSelfApproval && proposal.requester === actor) return { ok: false, reason: 'SELF_APPROVAL', proposal };

        const waiting = this.usableApproval(proposal);
        if (!waiting.ok) return waiting;
        if (!allowed()) return { ok: false, reason: 'NOT_PERMITTED', proposal };

        const changed = this.db
          .prepare("UPDATE proposals SET status = 'confirmed' WHERE proposal_id = ? AND status = 'awaiting_approval'")
          .run(proposalId);
        if (changed.changes !== 1) return { ok: false, reason: 'APPROVAL_USED', proposal };
        const now = this.now();
        this.recordApproval(proposalId, actor, 'approve', proposal.fingerprint, text, now);
        const decided = {
          ...proposal,
          status: 'confirmed' as const,
          approval: {
            proposalId,
            actor,
            decision: 'approve' as const,
            fingerprint: proposal.fingerprint,
            reason: text,
            at: now.toISOString(),
          },
        };
        record(decided);
        return { ok: true, proposal: decided };
      })
      .immediate();
  }

  /**
   * A lead rejects a proposal that waits for approval, with an optional
   * sentence of at most 500 characters. The same checks as `approve` apply,
   * but no write command is made.
   */
  reject(
    proposalId: string,
    actor: string,
    reason: string | null,
    allowed: () => boolean,
    record: (proposal: Proposal) => void,
    allowSelfApproval = false,
  ): DecideResult {
    const text = reason === null ? null : reason.trim().slice(0, MAX_APPROVAL_REASON);
    return this.db
      .transaction((): DecideResult => {
        const row = this.db.prepare('SELECT * FROM proposals WHERE proposal_id = ?').get(proposalId) as Row | undefined;
        if (row === undefined) return { ok: false, reason: 'NOT_FOUND' };
        const proposal = toProposal(row, this.itemsOf(proposalId));
        if (!allowSelfApproval && proposal.requester === actor) return { ok: false, reason: 'SELF_APPROVAL', proposal };

        const waiting = this.usableApproval(proposal);
        if (!waiting.ok) return waiting;
        if (!allowed()) return { ok: false, reason: 'NOT_PERMITTED', proposal };

        const changed = this.db
          .prepare("UPDATE proposals SET status = 'rejected' WHERE proposal_id = ? AND status = 'awaiting_approval'")
          .run(proposalId);
        if (changed.changes !== 1) return { ok: false, reason: 'APPROVAL_USED', proposal };
        const now = this.now();
        this.recordApproval(proposalId, actor, 'reject', proposal.fingerprint, text, now);
        const decided = {
          ...proposal,
          status: 'rejected' as const,
          approval: {
            proposalId,
            actor,
            decision: 'reject' as const,
            fingerprint: proposal.fingerprint,
            reason: text,
            at: now.toISOString(),
          },
        };
        record(decided);
        return { ok: true, proposal: decided };
      })
      .immediate();
  }

  /**
   * One person confirms or cancels one proposal. It either happens whole or
   * not at all, and only from `awaiting_confirmation`, so a second press, a
   * press after the time, and a press by someone else all leave the proposal
   * as it was. The print is worked out again from the stored items: a row
   * changed by hand no longer matches and is refused.
   * `route` runs inside the same transaction, so the cumulative count it reads
   * and the status it decides cannot be split by a second press: of two
   * presses that race, the first changes the rows the second would count.
   * `record` runs inside the same transaction once the change is made: if it
   * throws, the change is rolled back, so no step happens without its trace line.
   */
  decide(
    proposalId: string,
    actor: string,
    decision: Decision,
    record: (proposal: Proposal) => void,
    route?: (proposal: Proposal) => ConfirmRoute,
  ): DecideResult {
    return this.db
      .transaction((): DecideResult => {
        const row = this.db.prepare('SELECT * FROM proposals WHERE proposal_id = ?').get(proposalId) as Row | undefined;
        if (row === undefined) return { ok: false, reason: 'NOT_FOUND' };
        const proposal = toProposal(row, this.itemsOf(proposalId));
        if (proposal.requester !== actor) return { ok: false, reason: 'NOT_REQUESTER' };

        const now = this.now();
        if (proposal.status !== 'awaiting_confirmation') {
          if (proposal.status === 'expired') return { ok: false, reason: 'APPROVAL_EXPIRED', proposal };
          return { ok: false, reason: 'APPROVAL_USED', proposal };
        }
        if (now.getTime() >= Date.parse(proposal.expiresAt)) {
          this.db.prepare("UPDATE proposals SET status = 'expired' WHERE proposal_id = ?").run(proposalId);
          return { ok: false, reason: 'APPROVAL_EXPIRED', proposal: { ...proposal, status: 'expired' } };
        }

        const print = fingerprintOf(proposal.items);
        if (print !== proposal.fingerprint) return { ok: false, reason: 'CONTENT_CHANGED', proposal };

        const plan = decision === 'confirm' ? route?.(proposal) : undefined;
        if (plan?.kind === 'refuse') return { ok: false, reason: plan.reason, proposal };

        const status: ProposalStatus =
          decision === 'cancel' ? 'cancelled' : plan?.kind === 'wait' ? 'awaiting_approval' : 'confirmed';
        const approvalExpiresAt = plan?.kind === 'wait' ? plan.approvalExpiresAt.toISOString() : null;
        const approvalReason = plan?.kind === 'wait' ? plan.approvalReason : proposal.approvalReason;
        // Conditional on the status: a second press (or a press racing the first) changes no row and loses.
        const changed = this.db
          .prepare(
            "UPDATE proposals SET status = ?, approval_expires_at = ?, approval_reason = ? WHERE proposal_id = ? AND status = 'awaiting_confirmation'",
          )
          .run(status, approvalExpiresAt, approvalReason, proposalId);
        if (changed.changes !== 1) return { ok: false, reason: 'APPROVAL_USED', proposal };
        this.recordConfirmation(proposalId, actor, decision, print, now);
        const decided = { ...proposal, status, approvalExpiresAt, approvalReason };
        record(decided);
        return { ok: true, proposal: decided };
      })
      .immediate();
  }

  /** The lines of one proposal, read inside a transaction or on their own. */
  private itemsOf(proposalId: string): ProposalItem[] {
    const rows = this.db
      .prepare('SELECT * FROM proposal_items WHERE proposal_id = ? ORDER BY position')
      .all(proposalId) as ItemRow[];
    return rows.map(toItem);
  }

  /**
   * The two conditions an approval can no longer meet: the proposal is past
   * its approval window or it has already been answered. Reading the status
   * here keeps `approve` and `reject` on the same rule.
   */
  private usableApproval(proposal: Proposal): DecideResult {
    const now = this.now();
    if (proposal.status !== 'awaiting_approval') {
      return { ok: false, reason: proposal.status === 'expired' ? 'APPROVAL_EXPIRED' : 'APPROVAL_USED', proposal };
    }
    if (proposal.approvalExpiresAt === null || now.getTime() >= Date.parse(proposal.approvalExpiresAt)) {
      this.db.prepare("UPDATE proposals SET status = 'expired' WHERE proposal_id = ?").run(proposal.proposalId);
      return { ok: false, reason: 'APPROVAL_EXPIRED', proposal: { ...proposal, status: 'expired' } };
    }
    const print = fingerprintOf(proposal.items);
    if (print !== proposal.fingerprint) return { ok: false, reason: 'CONTENT_CHANGED', proposal };
    return { ok: true, proposal };
  }

  private recordConfirmation(
    proposalId: string,
    actor: string,
    decision: Decision,
    print: string,
    at: Date,
  ): void {
    this.db
      .prepare('INSERT INTO confirmations (proposal_id, actor, decision, fingerprint, reason, at) VALUES (?, ?, ?, ?, NULL, ?)')
      .run(proposalId, actor, decision, print, at.toISOString());
  }

  private recordApproval(
    proposalId: string,
    actor: string,
    decision: 'approve' | 'reject',
    print: string,
    reason: string | null,
    at: Date,
  ): void {
    this.db
      .prepare('INSERT INTO confirmations (proposal_id, actor, decision, fingerprint, reason, at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(proposalId, actor, decision, print, reason, at.toISOString());
  }
}
