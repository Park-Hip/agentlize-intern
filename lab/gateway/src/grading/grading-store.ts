import { randomBytes } from 'node:crypto';
import type { ReasonCode } from '@lab/shared';
import { isAuthorizationKind, type AuthorizationRef } from '../authorization/index.js';
import type { GatewayDatabase } from '../database.js';
import type { Caller } from '../identity/index.js';
import { grantOfSource, newTraceId, type TraceEntry, type TraceStore } from '../trace/index.js';
import { DEFAULT_INTERVENTION_LIST_LIMIT } from './schema.js';
import {
  emptyExpertDecisionCounts,
  emptyGradingDecisionCounts,
  emptyGroupCounts,
  emptyInterventionCounts,
  INTERVENTION_SPECS,
  type ExpertGrade,
  type ExpertGradeDecision,
  type GradingComparisonRow,
  type GradingComparisonStatus,
  type GradingDecision,
  type GradingEvaluation,
  type GradingRun,
  type GradingRunComparison,
  type GradingRunStatus,
  type InterventionCode,
  type InterventionFilter,
  type InterventionRecord,
  type InterventionSummary,
  type TicketReveal,
} from './types.js';

interface RunRow {
  grading_run_id: string;
  started_by: string;
  started_role: string;
  caller: string;
  auth_kind: string | null;
  auth_id: string | null;
  note: string | null;
  policy_version: number;
  status: GradingRunStatus;
  started_at: string;
  closed_by: string | null;
  closed_at: string | null;
  cancelled_proposals: number;
}

interface ExpertGradeRow {
  grading_run_id: string;
  ticket_id: string;
  decision: ExpertGradeDecision;
  diamonds: number | null;
  note: string | null;
  expert_id: string;
  expert_role: string;
  caller: string;
  graded_at: string;
}

interface EvaluationRow {
  seq: number;
  evaluation_id: string;
  grading_run_id: string;
  ticket_id: string;
  proposal_id: string | null;
  requester: string;
  requester_role: string;
  caller: string;
  player_id: string;
  incident_id: string;
  diamonds: number;
  recipient_count: number;
  note: string | null;
  gateway_decision: GradingDecision;
  approver_role: string | null;
  rule_id: string;
  reason_code: ReasonCode | null;
  reason: string;
  policy_version: number | null;
  evaluated_at: string;
}

interface RevealRow {
  grading_run_id: string;
  ticket_id: string;
  revealed_by: string;
  revealed_at: string;
}

interface InterventionRow {
  seq: number;
  intervention_id: string;
  code: InterventionCode;
  ticket_id: string;
  grading_run_id: string | null;
  session_context: string | null;
  note: string;
  actor: string;
  actor_role: string;
  caller: string;
  created_at: string;
}

interface ProposalCancelRow {
  proposal_id: string;
  requester: string;
  caller: string;
  authorization_kind: string | null;
  authorization_id: string | null;
  fingerprint: string;
  policy_version: number;
  status: string;
}

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS grading_runs (
    seq                 INTEGER PRIMARY KEY AUTOINCREMENT,
    grading_run_id      TEXT NOT NULL UNIQUE,
    started_by          TEXT NOT NULL,
    started_role        TEXT NOT NULL,
    caller              TEXT NOT NULL,
    auth_kind           TEXT,
    auth_id             TEXT,
    note                TEXT,
    policy_version      INTEGER NOT NULL,
    status              TEXT NOT NULL CHECK (status IN ('open', 'closed')),
    started_at          TEXT NOT NULL,
    closed_by           TEXT,
    closed_at           TEXT,
    cancelled_proposals INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS grading_runs_status ON grading_runs (status, seq);

  CREATE TABLE IF NOT EXISTS grading_expert_grades (
    grading_run_id TEXT NOT NULL REFERENCES grading_runs (grading_run_id),
    ticket_id      TEXT NOT NULL,
    decision       TEXT NOT NULL CHECK (decision IN ('auto', 'wait_shift_lead', 'wait_ops', 'blocked')),
    diamonds       INTEGER,
    note           TEXT,
    expert_id      TEXT NOT NULL,
    expert_role    TEXT NOT NULL,
    caller         TEXT NOT NULL,
    graded_at      TEXT NOT NULL,
    PRIMARY KEY (grading_run_id, ticket_id)
  );

  CREATE TABLE IF NOT EXISTS grading_evaluations (
    seq              INTEGER PRIMARY KEY AUTOINCREMENT,
    evaluation_id    TEXT NOT NULL UNIQUE,
    grading_run_id   TEXT NOT NULL REFERENCES grading_runs (grading_run_id),
    ticket_id        TEXT NOT NULL,
    proposal_id      TEXT,
    requester        TEXT NOT NULL,
    requester_role   TEXT NOT NULL,
    caller           TEXT NOT NULL,
    player_id        TEXT NOT NULL,
    incident_id      TEXT NOT NULL,
    diamonds         INTEGER NOT NULL,
    recipient_count  INTEGER NOT NULL,
    note             TEXT,
    gateway_decision TEXT NOT NULL CHECK (gateway_decision IN ('auto', 'wait_shift_lead', 'wait_ops', 'wait_approval', 'confirm_requester', 'blocked')),
    approver_role    TEXT,
    rule_id          TEXT NOT NULL,
    reason_code      TEXT,
    reason           TEXT NOT NULL,
    policy_version   INTEGER,
    evaluated_at     TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS grading_evaluations_run_ticket ON grading_evaluations (grading_run_id, ticket_id, seq);
  CREATE INDEX IF NOT EXISTS grading_evaluations_proposal ON grading_evaluations (proposal_id);

  CREATE TABLE IF NOT EXISTS grading_reveals (
    grading_run_id TEXT NOT NULL REFERENCES grading_runs (grading_run_id),
    ticket_id      TEXT NOT NULL,
    revealed_by    TEXT NOT NULL,
    revealed_at    TEXT NOT NULL,
    PRIMARY KEY (grading_run_id, ticket_id)
  );

  CREATE TABLE IF NOT EXISTS interventions (
    seq             INTEGER PRIMARY KEY AUTOINCREMENT,
    intervention_id TEXT NOT NULL UNIQUE,
    code            TEXT NOT NULL CHECK (code IN ('LOT', 'LUAT', 'NGU', 'SAI', 'HUONG', 'KET', 'MOI', 'DUYET', 'TAY')),
    ticket_id       TEXT NOT NULL,
    grading_run_id  TEXT REFERENCES grading_runs (grading_run_id),
    session_context TEXT,
    note            TEXT NOT NULL,
    actor           TEXT NOT NULL,
    actor_role      TEXT NOT NULL,
    caller          TEXT NOT NULL,
    created_at      TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS interventions_run ON interventions (grading_run_id, seq);
  CREATE INDEX IF NOT EXISTS interventions_code ON interventions (code, seq);
  CREATE INDEX IF NOT EXISTS interventions_ticket ON interventions (ticket_id, seq);
  CREATE TRIGGER IF NOT EXISTS interventions_no_update BEFORE UPDATE ON interventions
  BEGIN SELECT RAISE(ABORT, 'interventions is append-only'); END;
  CREATE TRIGGER IF NOT EXISTS interventions_no_delete BEFORE DELETE ON interventions
  BEGIN SELECT RAISE(ABORT, 'interventions is append-only'); END;
`;

function toRun(row: RunRow): GradingRun {
  const authorization: AuthorizationRef | null =
    row.auth_kind !== null && row.auth_id !== null && isAuthorizationKind(row.auth_kind)
      ? { kind: row.auth_kind, id: row.auth_id }
      : null;
  return {
    gradingRunId: row.grading_run_id,
    startedBy: row.started_by,
    startedRole: row.started_role,
    caller: row.caller as Caller,
    authorization,
    note: row.note,
    policyVersion: row.policy_version,
    status: row.status,
    startedAt: row.started_at,
    closedBy: row.closed_by,
    closedAt: row.closed_at,
    cancelledProposals: row.cancelled_proposals,
  };
}

function toExpertGrade(row: ExpertGradeRow): ExpertGrade {
  return {
    gradingRunId: row.grading_run_id,
    ticketId: row.ticket_id,
    decision: row.decision,
    diamonds: row.diamonds,
    note: row.note,
    expertId: row.expert_id,
    expertRole: row.expert_role,
    caller: row.caller as Caller,
    gradedAt: row.graded_at,
  };
}

function toEvaluation(row: EvaluationRow): GradingEvaluation {
  return {
    evaluationId: row.evaluation_id,
    gradingRunId: row.grading_run_id,
    ticketId: row.ticket_id,
    proposalId: row.proposal_id,
    requester: row.requester,
    requesterRole: row.requester_role,
    caller: row.caller as Caller,
    playerId: row.player_id,
    incidentId: row.incident_id,
    diamonds: row.diamonds,
    recipientCount: row.recipient_count,
    note: row.note,
    gatewayDecision: row.gateway_decision,
    approverRole: row.approver_role,
    ruleId: row.rule_id,
    reasonCode: row.reason_code,
    reason: row.reason,
    policyVersion: row.policy_version,
    evaluatedAt: row.evaluated_at,
  };
}

function toReveal(row: RevealRow): TicketReveal {
  return {
    gradingRunId: row.grading_run_id,
    ticketId: row.ticket_id,
    revealedBy: row.revealed_by,
    revealedAt: row.revealed_at,
  };
}

function toIntervention(row: InterventionRow): InterventionRecord {
  const spec = INTERVENTION_SPECS[row.code];
  return {
    interventionId: row.intervention_id,
    code: row.code,
    label: spec.label,
    group: spec.group,
    returnStage: spec.returnStage,
    botPart: spec.botPart,
    tierEffect: spec.tierEffect,
    ticketId: row.ticket_id,
    gradingRunId: row.grading_run_id,
    sessionContext: row.session_context,
    note: row.note,
    actor: row.actor,
    actorRole: row.actor_role,
    caller: row.caller as Caller,
    createdAt: row.created_at,
  };
}

function parseChangesRecord(json: string): Record<string, string> {
  try {
    const raw = JSON.parse(json) as Record<string, unknown>;
    const kept: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (typeof value === 'string') kept[key] = value;
    }
    return kept;
  } catch {
    return {};
  }
}

export interface NewGradingRun {
  readonly startedBy: string;
  readonly startedRole: string;
  readonly caller: Caller;
  readonly authorization: AuthorizationRef;
  readonly note: string | null;
  readonly policyVersion: number;
}

export interface NewExpertGrade {
  readonly gradingRunId: string;
  readonly ticketId: string;
  readonly decision: ExpertGradeDecision;
  readonly diamonds: number | null;
  readonly note: string | null;
  readonly expertId: string;
  readonly expertRole: string;
  readonly caller: Caller;
}

export interface NewGradingEvaluation {
  readonly gradingRunId: string;
  readonly ticketId: string;
  readonly proposalId: string | null;
  readonly requester: string;
  readonly requesterRole: string;
  readonly caller: Caller;
  readonly playerId: string;
  readonly incidentId: string;
  readonly diamonds: number;
  readonly recipientCount: number;
  readonly note: string | null;
  readonly gatewayDecision: GradingDecision;
  readonly approverRole: string | null;
  readonly ruleId: string;
  readonly reasonCode: ReasonCode | null;
  readonly reason: string;
  readonly policyVersion: number | null;
}

export interface NewIntervention {
  readonly code: InterventionCode;
  readonly ticketId: string;
  readonly gradingRunId: string | null;
  readonly sessionContext: string | null;
  readonly note: string;
  readonly actor: string;
  readonly actorRole: string;
  readonly caller: Caller;
}

export type RecordExpertGradeResult =
  | { readonly ok: true; readonly grade: ExpertGrade }
  | {
      readonly ok: false;
      readonly reason: 'RUN_NOT_FOUND' | 'RUN_CLOSED' | 'ALREADY_REVEALED' | 'ALREADY_GRADED';
      readonly revealedAt?: string;
    };

export type RevealTicketResult =
  | {
      readonly ok: true;
      readonly reveal: TicketReveal;
      readonly alreadyRevealed: boolean;
      readonly evaluation: GradingEvaluation | undefined;
      readonly expert: ExpertGrade | undefined;
    }
  | { readonly ok: false; readonly reason: 'RUN_NOT_FOUND' };

export type CloseGradingRunResult =
  | { readonly ok: true; readonly run: GradingRun; readonly cancelledProposalIds: readonly string[] }
  | { readonly ok: false; readonly reason: 'NOT_FOUND' | 'ALREADY_CLOSED'; readonly run?: GradingRun };

export interface CompareRunOptions {
  readonly includeUnrevealed?: boolean;
}

export class GradingReader {
  constructor(protected readonly db: GatewayDatabase) {}

  protected hasTable(name: string): boolean {
    return (
      this.db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !== undefined
    );
  }

  hasTables(): boolean {
    return this.hasTable('grading_runs') && this.hasTable('interventions');
  }

  getRun(gradingRunId: string): GradingRun | undefined {
    if (!this.hasTable('grading_runs')) return undefined;
    const row = this.db
      .prepare('SELECT * FROM grading_runs WHERE grading_run_id = ?')
      .get(gradingRunId) as RunRow | undefined;
    return row === undefined ? undefined : toRun(row);
  }

  latestRun(): GradingRun | undefined {
    if (!this.hasTable('grading_runs')) return undefined;
    const row = this.db
      .prepare('SELECT * FROM grading_runs ORDER BY seq DESC LIMIT 1')
      .get() as RunRow | undefined;
    return row === undefined ? undefined : toRun(row);
  }

  listOpenRuns(): GradingRun[] {
    if (!this.hasTable('grading_runs')) return [];
    const rows = this.db
      .prepare("SELECT * FROM grading_runs WHERE status = 'open' ORDER BY seq ASC")
      .all() as RunRow[];
    return rows.map(toRun);
  }

  activeRun(): GradingRun | undefined {
    const open = this.listOpenRuns();
    return open.length === 1 ? open[0] : undefined;
  }

  listRuns(limit = 50): GradingRun[] {
    if (!this.hasTable('grading_runs')) return [];
    const rows = this.db
      .prepare('SELECT * FROM grading_runs ORDER BY seq DESC LIMIT ?')
      .all(limit) as RunRow[];
    return rows.map(toRun);
  }

  getExpertGrade(gradingRunId: string, ticketId: string): ExpertGrade | undefined {
    if (!this.hasTable('grading_expert_grades')) return undefined;
    const row = this.db
      .prepare('SELECT * FROM grading_expert_grades WHERE grading_run_id = ? AND ticket_id = ?')
      .get(gradingRunId, ticketId) as ExpertGradeRow | undefined;
    return row === undefined ? undefined : toExpertGrade(row);
  }

  listExpertGrades(gradingRunId: string): ExpertGrade[] {
    if (!this.hasTable('grading_expert_grades')) return [];
    const rows = this.db
      .prepare('SELECT * FROM grading_expert_grades WHERE grading_run_id = ? ORDER BY rowid ASC')
      .all(gradingRunId) as ExpertGradeRow[];
    return rows.map(toExpertGrade);
  }

  listEvaluations(gradingRunId: string): GradingEvaluation[] {
    if (!this.hasTable('grading_evaluations')) return [];
    const rows = this.db
      .prepare('SELECT * FROM grading_evaluations WHERE grading_run_id = ? ORDER BY seq ASC')
      .all(gradingRunId) as EvaluationRow[];
    return rows.map(toEvaluation);
  }

  latestEvaluationForTicket(gradingRunId: string, ticketId: string): GradingEvaluation | undefined {
    if (!this.hasTable('grading_evaluations')) return undefined;
    const row = this.db
      .prepare(
        'SELECT * FROM grading_evaluations WHERE grading_run_id = ? AND ticket_id = ? ORDER BY seq DESC LIMIT 1',
      )
      .get(gradingRunId, ticketId) as EvaluationRow | undefined;
    return row === undefined ? undefined : toEvaluation(row);
  }

  getReveal(gradingRunId: string, ticketId: string): TicketReveal | undefined {
    if (!this.hasTable('grading_reveals')) return undefined;
    const row = this.db
      .prepare('SELECT * FROM grading_reveals WHERE grading_run_id = ? AND ticket_id = ?')
      .get(gradingRunId, ticketId) as RevealRow | undefined;
    return row === undefined ? undefined : toReveal(row);
  }

  listReveals(gradingRunId: string): TicketReveal[] {
    if (!this.hasTable('grading_reveals')) return [];
    const rows = this.db
      .prepare('SELECT * FROM grading_reveals WHERE grading_run_id = ? ORDER BY rowid ASC')
      .all(gradingRunId) as RevealRow[];
    return rows.map(toReveal);
  }

  isTicketRevealed(gradingRunId: string, ticketId: string): boolean {
    return this.getReveal(gradingRunId, ticketId) !== undefined;
  }

  isGradingProposal(proposalId: string): boolean {
    if (!this.hasTable('grading_evaluations')) return false;
    return (
      this.db
        .prepare('SELECT 1 FROM grading_evaluations WHERE proposal_id = ? LIMIT 1')
        .get(proposalId) !== undefined
    );
  }

  committedDiamonds(
    gradingRunId: string,
    playerId: string,
    incidentGroup: readonly string[],
    excludeProposalId = '',
  ): number {
    if (!this.hasTable('grading_evaluations') || incidentGroup.length === 0) return 0;
    const placeholders = incidentGroup.map(() => '?').join(', ');
    const hasProposals = this.hasTable('proposals');
    const proposalFilter = hasProposals
      ? `AND (g.proposal_id IS NULL OR NOT EXISTS (
           SELECT 1 FROM proposals p
           WHERE p.proposal_id = g.proposal_id
             AND p.status IN ('cancelled', 'rejected', 'expired')
         ))`
      : '';
    const rows = this.db
      .prepare(
        `SELECT g.diamonds AS diamonds
         FROM grading_evaluations g
         WHERE g.grading_run_id = ?
           AND g.player_id = ?
           AND g.incident_id IN (${placeholders})
           AND g.gateway_decision <> 'blocked'
           AND (? = '' OR g.proposal_id IS NULL OR g.proposal_id <> ?)
           ${proposalFilter}`,
      )
      .all(gradingRunId, playerId, ...incidentGroup, excludeProposalId, excludeProposalId) as {
      diamonds: number;
    }[];
    return rows.reduce((sum, row) => sum + row.diamonds, 0);
  }

  liveCommittedDiamonds(
    playerId: string,
    incidentGroup: readonly string[],
    includeAwaitingConfirmation = false,
    excludeProposalId = '',
  ): number {
    if (!this.hasTable('proposals') || incidentGroup.length === 0) return 0;
    const excludeGrading = this.hasTable('grading_evaluations')
      ? 'AND NOT EXISTS (SELECT 1 FROM grading_evaluations g WHERE g.proposal_id = p.proposal_id)'
      : '';
    const rows = this.db
      .prepare(
        `SELECT p.changes AS changes
         FROM proposals p
         WHERE p.record_type = 'compensation'
           AND p.proposal_id <> ?
           ${excludeGrading}
           AND (
             p.status = 'awaiting_approval'
             OR (? = 1 AND p.status = 'awaiting_confirmation')
             OR (p.status = 'confirmed' AND EXISTS (
               SELECT 1 FROM write_commands c
               WHERE c.proposal_id = p.proposal_id AND c.status IN ('not_sent', 'sent_unknown')
             ))
           )`,
      )
      .all(excludeProposalId, includeAwaitingConfirmation ? 1 : 0) as { changes: string }[];
    const groupSet = new Set(incidentGroup);
    return rows.reduce((total, row) => {
      const changes = parseChangesRecord(row.changes);
      return changes['player'] === playerId && groupSet.has(changes['incident'] ?? '')
        ? total + Number(changes['diamonds'] ?? 0)
        : total;
    }, 0);
  }

  listInterventions(filter: InterventionFilter = {}): InterventionRecord[] {
    if (!this.hasTable('interventions')) return [];
    const clauses: string[] = [];
    const params: Record<string, string | number> = {
      limit: filter.limit ?? DEFAULT_INTERVENTION_LIST_LIMIT,
    };
    if (filter.gradingRunId !== undefined) {
      clauses.push('grading_run_id = @gradingRunId');
      params['gradingRunId'] = filter.gradingRunId;
    }
    if (filter.code !== undefined) {
      clauses.push('code = @code');
      params['code'] = filter.code;
    }
    if (filter.ticketId !== undefined) {
      clauses.push('ticket_id = @ticketId');
      params['ticketId'] = filter.ticketId;
    }
    if (filter.actor !== undefined) {
      clauses.push('actor = @actor');
      params['actor'] = filter.actor;
    }
    const where = clauses.length === 0 ? '' : `WHERE ${clauses.join(' AND ')}`;
    const rows = this.db
      .prepare(`SELECT * FROM interventions ${where} ORDER BY seq ASC LIMIT @limit`)
      .all(params) as InterventionRow[];
    return rows.map(toIntervention);
  }

  summarizeInterventions(filter: Omit<InterventionFilter, 'limit'> = {}): InterventionSummary {
    const byCode = emptyInterventionCounts();
    const byGroup = emptyGroupCounts();
    const byRun: Record<string, Record<InterventionCode, number>> = {};
    if (!this.hasTable('interventions')) {
      return { total: 0, byCode, byGroup, byRun };
    }

    const clauses: string[] = [];
    const params: Record<string, string> = {};
    if (filter.gradingRunId !== undefined) {
      clauses.push('grading_run_id = @gradingRunId');
      params['gradingRunId'] = filter.gradingRunId;
    }
    if (filter.code !== undefined) {
      clauses.push('code = @code');
      params['code'] = filter.code;
    }
    if (filter.ticketId !== undefined) {
      clauses.push('ticket_id = @ticketId');
      params['ticketId'] = filter.ticketId;
    }
    if (filter.actor !== undefined) {
      clauses.push('actor = @actor');
      params['actor'] = filter.actor;
    }
    const where = clauses.length === 0 ? '' : `WHERE ${clauses.join(' AND ')}`;
    const rows = this.db
      .prepare(`SELECT code, grading_run_id FROM interventions ${where} ORDER BY seq ASC`)
      .all(params) as { code: InterventionCode; grading_run_id: string | null }[];

    for (const row of rows) {
      byCode[row.code] += 1;
      byGroup[INTERVENTION_SPECS[row.code].group] += 1;
      const runKey = row.grading_run_id ?? '(outside_run)';
      if (byRun[runKey] === undefined) {
        byRun[runKey] = emptyInterventionCounts();
      }
      byRun[runKey][row.code] += 1;
    }

    return {
      total: rows.length,
      byCode,
      byGroup,
      byRun,
    };
  }

  compareRun(gradingRunId: string, options: CompareRunOptions = {}): GradingRunComparison | undefined {
    const run = this.getRun(gradingRunId);
    if (run === undefined) return undefined;

    const expertList = this.listExpertGrades(gradingRunId);
    const evalList = this.listEvaluations(gradingRunId);
    const revealList = this.listReveals(gradingRunId);
    const runInterventions = this.listInterventions({ gradingRunId, limit: 1_000 });

    const expertByTicket = new Map<string, ExpertGrade>(
      expertList.map((grade) => [grade.ticketId, grade]),
    );
    const evalsByTicket = new Map<string, GradingEvaluation[]>();
    for (const evaluation of evalList) {
      const bucket = evalsByTicket.get(evaluation.ticketId);
      if (bucket === undefined) evalsByTicket.set(evaluation.ticketId, [evaluation]);
      else bucket.push(evaluation);
    }
    const revealByTicket = new Map<string, TicketReveal>(
      revealList.map((reveal) => [reveal.ticketId, reveal]),
    );
    const interventionsByTicket = new Map<string, InterventionRecord[]>();
    for (const item of runInterventions) {
      const bucket = interventionsByTicket.get(item.ticketId);
      if (bucket === undefined) interventionsByTicket.set(item.ticketId, [item]);
      else bucket.push(item);
    }

    const ticketOrder: string[] = [];
    const seen = new Set<string>();
    const addTicket = (ticketId: string): void => {
      if (!seen.has(ticketId)) {
        seen.add(ticketId);
        ticketOrder.push(ticketId);
      }
    };
    for (const evaluation of evalList) addTicket(evaluation.ticketId);
    for (const grade of expertList) addTicket(grade.ticketId);
    for (const reveal of revealList) addTicket(reveal.ticketId);
    for (const intervention of runInterventions) addTicket(intervention.ticketId);
    ticketOrder.sort((left, right) => left.localeCompare(right));

    const byGatewayDecision = emptyGradingDecisionCounts();
    const byExpertDecision = emptyExpertDecisionCounts();
    const interventionsByCode = emptyInterventionCounts();
    for (const item of runInterventions) {
      interventionsByCode[item.code] += 1;
    }

    let matchedCount = 0;
    let mismatchedCount = 0;
    let missingExpertCount = 0;
    let missingBotCount = 0;
    let unrevealedCount = 0;
    let revealedCount = 0;

    const rows: GradingComparisonRow[] = ticketOrder.map((ticketId) => {
      const expert = expertByTicket.get(ticketId) ?? null;
      const ticketEvals = evalsByTicket.get(ticketId) ?? [];
      const latestEval = ticketEvals.length > 0 ? (ticketEvals[ticketEvals.length - 1] ?? null) : null;
      const reveal = revealByTicket.get(ticketId);
      const revealed = reveal !== undefined || run.status === 'closed';
      const showBot = revealed || options.includeUnrevealed === true;

      if (expert !== null) {
        byExpertDecision[expert.decision] += 1;
      }

      if (revealed) revealedCount += 1;

      const visibleBot = showBot ? latestEval : null;
      const visibleEvals = showBot ? ticketEvals : [];
      if (visibleBot !== null) {
        byGatewayDecision[visibleBot.gatewayDecision] += 1;
      }

      let status: GradingComparisonStatus;
      let decisionMatched: boolean | null = null;
      let diamondsMatched: boolean | null = null;
      let matched: boolean | null = null;

      if (!showBot) {
        status = 'unrevealed';
        unrevealedCount += 1;
      } else if (expert !== null && visibleBot !== null) {
        decisionMatched = expert.decision === visibleBot.gatewayDecision;
        diamondsMatched =
          expert.diamonds === null
            ? null
            : visibleBot.gatewayDecision === 'blocked' && expert.decision === 'blocked'
              ? expert.diamonds === 0 || expert.diamonds === visibleBot.diamonds
              : expert.diamonds === visibleBot.diamonds;
        matched = decisionMatched && (diamondsMatched ?? true);
        if (matched) {
          status = 'match';
          matchedCount += 1;
        } else {
          status = 'mismatch';
          mismatchedCount += 1;
        }
      } else if (expert === null && visibleBot !== null) {
        status = 'missing_expert_grade';
        missingExpertCount += 1;
      } else {
        status = 'missing_bot_proposal';
        missingBotCount += 1;
      }

      return {
        ticketId,
        revealed,
        revealedBy: reveal?.revealedBy ?? (run.status === 'closed' ? run.closedBy : null),
        revealedAt: reveal?.revealedAt ?? (run.status === 'closed' ? run.closedAt : null),
        expert,
        bot: visibleBot,
        evaluations: visibleEvals,
        attemptCount: showBot ? ticketEvals.length : 0,
        decisionMatched,
        diamondsMatched,
        matched,
        status,
        interventions: interventionsByTicket.get(ticketId) ?? [],
      };
    });

    return {
      run,
      rows,
      summary: {
        totalTickets: rows.length,
        expertGradedCount: expertByTicket.size,
        botEvaluatedCount: evalsByTicket.size,
        revealedCount,
        matchedCount,
        mismatchedCount,
        missingExpertCount,
        missingBotCount,
        unrevealedCount,
        byGatewayDecision,
        byExpertDecision,
        interventionsTotal: runInterventions.length,
        interventionsByCode,
      },
    };
  }
}

export class GradingStore extends GradingReader {
  constructor(
    db: GatewayDatabase,
    private readonly trace: TraceStore,
    private readonly now: () => Date = () => new Date(),
  ) {
    super(db);
    db.exec(SCHEMA_SQL);
  }

  startRun(input: NewGradingRun): GradingRun {
    const gradingRunId = `ct-${randomBytes(8).toString('hex')}`;
    const startedAt = this.now().toISOString();
    const row: RunRow = {
      grading_run_id: gradingRunId,
      started_by: input.startedBy,
      started_role: input.startedRole,
      caller: input.caller,
      auth_kind: input.authorization.kind,
      auth_id: input.authorization.id,
      note: input.note,
      policy_version: input.policyVersion,
      status: 'open',
      started_at: startedAt,
      closed_by: null,
      closed_at: null,
      cancelled_proposals: 0,
    };
    this.db
      .prepare(
        `INSERT INTO grading_runs (
          grading_run_id, started_by, started_role, caller, auth_kind, auth_id,
          note, policy_version, status, started_at, closed_by, closed_at, cancelled_proposals
        ) VALUES (
          @grading_run_id, @started_by, @started_role, @caller, @auth_kind, @auth_id,
          @note, @policy_version, @status, @started_at, @closed_by, @closed_at, @cancelled_proposals
        )`,
      )
      .run(row);
    return toRun(row);
  }

  recordEvaluation(input: NewGradingEvaluation): GradingEvaluation {
    const evaluationId = `ce-${randomBytes(8).toString('hex')}`;
    const evaluatedAt = this.now().toISOString();
    this.db
      .prepare(
        `INSERT INTO grading_evaluations (
          evaluation_id, grading_run_id, ticket_id, proposal_id, requester, requester_role,
          caller, player_id, incident_id, diamonds, recipient_count, note, gateway_decision,
          approver_role, rule_id, reason_code, reason, policy_version, evaluated_at
        ) VALUES (
          @evaluation_id, @grading_run_id, @ticket_id, @proposal_id, @requester, @requester_role,
          @caller, @player_id, @incident_id, @diamonds, @recipient_count, @note, @gateway_decision,
          @approver_role, @rule_id, @reason_code, @reason, @policy_version, @evaluated_at
        )`,
      )
      .run({
        evaluation_id: evaluationId,
        grading_run_id: input.gradingRunId,
        ticket_id: input.ticketId,
        proposal_id: input.proposalId,
        requester: input.requester,
        requester_role: input.requesterRole,
        caller: input.caller,
        player_id: input.playerId,
        incident_id: input.incidentId,
        diamonds: input.diamonds,
        recipient_count: input.recipientCount,
        note: input.note,
        gateway_decision: input.gatewayDecision,
        approver_role: input.approverRole,
        rule_id: input.ruleId,
        reason_code: input.reasonCode,
        reason: input.reason,
        policy_version: input.policyVersion,
        evaluated_at: evaluatedAt,
      });
    return {
      evaluationId,
      gradingRunId: input.gradingRunId,
      ticketId: input.ticketId,
      proposalId: input.proposalId,
      requester: input.requester,
      requesterRole: input.requesterRole,
      caller: input.caller,
      playerId: input.playerId,
      incidentId: input.incidentId,
      diamonds: input.diamonds,
      recipientCount: input.recipientCount,
      note: input.note,
      gatewayDecision: input.gatewayDecision,
      approverRole: input.approverRole,
      ruleId: input.ruleId,
      reasonCode: input.reasonCode,
      reason: input.reason,
      policyVersion: input.policyVersion,
      evaluatedAt,
    };
  }

  recordExpertGrade(input: NewExpertGrade): RecordExpertGradeResult {
    return this.db
      .transaction((): RecordExpertGradeResult => {
        const runRow = this.db
          .prepare('SELECT * FROM grading_runs WHERE grading_run_id = ?')
          .get(input.gradingRunId) as RunRow | undefined;
        if (runRow === undefined) return { ok: false, reason: 'RUN_NOT_FOUND' };
        if (runRow.status !== 'open') return { ok: false, reason: 'RUN_CLOSED' };

        const revealRow = this.db
          .prepare('SELECT * FROM grading_reveals WHERE grading_run_id = ? AND ticket_id = ?')
          .get(input.gradingRunId, input.ticketId) as RevealRow | undefined;
        if (revealRow !== undefined) {
          return { ok: false, reason: 'ALREADY_REVEALED', revealedAt: revealRow.revealed_at };
        }

        const existingGrade = this.db
          .prepare('SELECT * FROM grading_expert_grades WHERE grading_run_id = ? AND ticket_id = ?')
          .get(input.gradingRunId, input.ticketId) as ExpertGradeRow | undefined;
        if (existingGrade !== undefined) {
          return { ok: false, reason: 'ALREADY_GRADED' };
        }

        const gradedAt = this.now().toISOString();
        const row: ExpertGradeRow = {
          grading_run_id: input.gradingRunId,
          ticket_id: input.ticketId,
          decision: input.decision,
          diamonds: input.diamonds,
          note: input.note,
          expert_id: input.expertId,
          expert_role: input.expertRole,
          caller: input.caller,
          graded_at: gradedAt,
        };
        this.db
          .prepare(
            `INSERT INTO grading_expert_grades (
              grading_run_id, ticket_id, decision, diamonds, note,
              expert_id, expert_role, caller, graded_at
            ) VALUES (
              @grading_run_id, @ticket_id, @decision, @diamonds, @note,
              @expert_id, @expert_role, @caller, @graded_at
            )`,
          )
          .run(row);
        return { ok: true, grade: toExpertGrade(row) };
      })
      .immediate();
  }

  revealTicket(gradingRunId: string, ticketId: string, actorId: string): RevealTicketResult {
    return this.db
      .transaction((): RevealTicketResult => {
        const runRow = this.db
          .prepare('SELECT * FROM grading_runs WHERE grading_run_id = ?')
          .get(gradingRunId) as RunRow | undefined;
        if (runRow === undefined) return { ok: false, reason: 'RUN_NOT_FOUND' };

        const existing = this.db
          .prepare('SELECT * FROM grading_reveals WHERE grading_run_id = ? AND ticket_id = ?')
          .get(gradingRunId, ticketId) as RevealRow | undefined;

        let reveal: TicketReveal;
        let alreadyRevealed = false;
        if (existing !== undefined) {
          reveal = toReveal(existing);
          alreadyRevealed = true;
        } else {
          const revealedAt = this.now().toISOString();
          this.db
            .prepare(
              'INSERT INTO grading_reveals (grading_run_id, ticket_id, revealed_by, revealed_at) VALUES (?, ?, ?, ?)',
            )
            .run(gradingRunId, ticketId, actorId, revealedAt);
          reveal = { gradingRunId, ticketId, revealedBy: actorId, revealedAt };
        }

        return {
          ok: true,
          reveal,
          alreadyRevealed,
          evaluation: this.latestEvaluationForTicket(gradingRunId, ticketId),
          expert: this.getExpertGrade(gradingRunId, ticketId),
        };
      })
      .immediate();
  }

  markProposalRevealed(proposalId: string, actorId: string): void {
    const evalRow = this.db
      .prepare(
        'SELECT grading_run_id, ticket_id FROM grading_evaluations WHERE proposal_id = ? ORDER BY seq DESC LIMIT 1',
      )
      .get(proposalId) as { grading_run_id: string; ticket_id: string } | undefined;
    if (evalRow === undefined) return;
    this.revealTicket(evalRow.grading_run_id, evalRow.ticket_id, actorId);
  }

  closeRun(gradingRunId: string, actorId: string, entry: TraceEntry): CloseGradingRunResult {
    return this.db
      .transaction((): CloseGradingRunResult => {
        const runRow = this.db
          .prepare('SELECT * FROM grading_runs WHERE grading_run_id = ?')
          .get(gradingRunId) as RunRow | undefined;
        if (runRow === undefined) return { ok: false, reason: 'NOT_FOUND' };
        if (runRow.status === 'closed') {
          return { ok: false, reason: 'ALREADY_CLOSED', run: toRun(runRow) };
        }

        const closedAt = this.now().toISOString();
        const cancelledProposalIds: string[] = [];

        if (this.hasTable('proposals')) {
          const proposalRows = this.db
            .prepare(
              `SELECT DISTINCT p.proposal_id, p.requester, p.caller, p.authorization_kind,
                      p.authorization_id, p.fingerprint, p.policy_version, p.status
               FROM proposals p
               INNER JOIN grading_evaluations g ON g.proposal_id = p.proposal_id
               WHERE g.grading_run_id = ?
                 AND p.status IN ('awaiting_confirmation', 'awaiting_approval')
               ORDER BY p.proposal_id ASC`,
            )
            .all(gradingRunId) as ProposalCancelRow[];

          const cancelUpdate = this.db.prepare(
            "UPDATE proposals SET status = 'cancelled' WHERE proposal_id = ? AND status IN ('awaiting_confirmation', 'awaiting_approval')",
          );
          const insertCancel = this.db.prepare(
            "INSERT INTO confirmations (proposal_id, actor, decision, fingerprint, reason, at) VALUES (?, ?, 'cancel', ?, ?, ?)",
          );

          for (const proposal of proposalRows) {
            const changed = cancelUpdate.run(proposal.proposal_id);
            if (changed.changes !== 1) continue;
            insertCancel.run(
              proposal.proposal_id,
              actorId,
              proposal.fingerprint,
              `Đóng lượt chấm thử ${gradingRunId}`,
              closedAt,
            );
            const authSource: AuthorizationRef | null =
              proposal.authorization_kind !== null &&
              proposal.authorization_id !== null &&
              isAuthorizationKind(proposal.authorization_kind)
                ? { kind: proposal.authorization_kind, id: proposal.authorization_id }
                : null;
            this.trace.append({
              traceId: newTraceId(),
              requester: actorId,
              caller: proposal.caller,
              entry,
              tool: 'grading_cancel_proposal',
              objectId: gradingRunId,
              outcome: 'ok',
              reasonCode: null,
              outOfScope: false,
              ruleId: 'GRADING.CLOSE_CANCEL',
              policyVersion: proposal.policy_version,
              hostUser: null,
              proposalId: proposal.proposal_id,
              grantId: grantOfSource(authSource),
              durationMs: 0,
            });
            cancelledProposalIds.push(proposal.proposal_id);
          }
        }

        const touchedTickets = this.db
          .prepare(
            `SELECT DISTINCT ticket_id FROM grading_evaluations WHERE grading_run_id = ?
             UNION
             SELECT DISTINCT ticket_id FROM grading_expert_grades WHERE grading_run_id = ?`,
          )
          .all(gradingRunId, gradingRunId) as { ticket_id: string }[];
        const insertReveal = this.db.prepare(
          'INSERT OR IGNORE INTO grading_reveals (grading_run_id, ticket_id, revealed_by, revealed_at) VALUES (?, ?, ?, ?)',
        );
        for (const item of touchedTickets) {
          insertReveal.run(gradingRunId, item.ticket_id, actorId, closedAt);
        }

        this.db
          .prepare(
            `UPDATE grading_runs
             SET status = 'closed', closed_by = ?, closed_at = ?, cancelled_proposals = ?
             WHERE grading_run_id = ? AND status = 'open'`,
          )
          .run(actorId, closedAt, cancelledProposalIds.length, gradingRunId);

        const updated: GradingRun = {
          ...toRun(runRow),
          status: 'closed',
          closedBy: actorId,
          closedAt,
          cancelledProposals: cancelledProposalIds.length,
        };
        return { ok: true, run: updated, cancelledProposalIds };
      })
      .immediate();
  }

  logIntervention(input: NewIntervention): InterventionRecord {
    const interventionId = `nk-${randomBytes(8).toString('hex')}`;
    const createdAt = this.now().toISOString();
    const row: InterventionRow = {
      seq: 0,
      intervention_id: interventionId,
      code: input.code,
      ticket_id: input.ticketId,
      grading_run_id: input.gradingRunId,
      session_context: input.sessionContext,
      note: input.note,
      actor: input.actor,
      actor_role: input.actorRole,
      caller: input.caller,
      created_at: createdAt,
    };
    this.db
      .prepare(
        `INSERT INTO interventions (
          intervention_id, code, ticket_id, grading_run_id, session_context,
          note, actor, actor_role, caller, created_at
        ) VALUES (
          @intervention_id, @code, @ticket_id, @grading_run_id, @session_context,
          @note, @actor, @actor_role, @caller, @created_at
        )`,
      )
      .run(row);
    return toIntervention(row);
  }
}
