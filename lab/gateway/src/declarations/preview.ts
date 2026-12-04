import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { adapterOf, type RecordData, type ResourceAdapter } from '../adapters/index.js';
import type { Rules } from '../policy/index.js';
import { roleLabelWithCode } from './schema.js';

export const DEFAULT_PREVIEW_TICKETS_PATH = fileURLToPath(
  new URL('../../../fake-game/data/tickets-preview.json', import.meta.url),
);

const previewTicketSchema = z.array(
  z.strictObject({
    code: z.string().min(1),
    batch: z.literal('preview'),
    player: z.string().min(1).nullable(),
    incident: z.string().min(1),
    requested_diamonds: z.number().int().positive(),
    recipient_count: z.number().int().positive(),
    subject: z.string(),
    body: z.string(),
    created_at: z.string(),
  }),
);

export type PreviewTicket = z.infer<typeof previewTicketSchema>[number];

export type PreviewOutcomeKind = 'auto' | 'needs_approval' | 'confirm_requester' | 'blocked';

export interface PreviewTicketOutcome {
  readonly kind: PreviewOutcomeKind;
  readonly approverRole: string | null;
  readonly label: string;
}

export interface PreviewRow {
  readonly ticket: string;
  readonly player: string | null;
  readonly resolvedPlayer: string | null;
  readonly incident: string;
  readonly diamonds: number;
  readonly recipientCount: number;
  readonly current: PreviewTicketOutcome;
  readonly proposed: PreviewTicketOutcome;
  readonly changed: boolean;
}

export interface PreviewSummary {
  readonly auto: number;
  readonly needsApproval: number;
  readonly confirmRequester: number;
  readonly blocked: number;
  readonly byApprover: Readonly<Record<string, number>>;
}

export interface DeclarationPreview {
  readonly total: number;
  readonly changedCount: number;
  readonly evalRole: string;
  readonly currentSummary: PreviewSummary;
  readonly proposedSummary: PreviewSummary;
  readonly rows: readonly PreviewRow[];
}

export function loadPreviewTickets(path: string = DEFAULT_PREVIEW_TICKETS_PATH): readonly PreviewTicket[] {
  const raw: unknown = JSON.parse(readFileSync(path, 'utf8'));
  return previewTicketSchema.parse(raw);
}

function parseAffectedPlayers(incident: RecordData): readonly string[] {
  const raw = incident['affected_players'];
  if (typeof raw !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((entry): entry is string => typeof entry === 'string') ? parsed : [];
  } catch {
    return [];
  }
}

function parseGrantedForIncident(player: RecordData, incidentCode: string): number {
  const raw = player['received'];
  if (typeof raw !== 'string') return 0;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return 0;
    return parsed.reduce((sum: number, item: unknown) => {
      if (typeof item !== 'object' || item === null) return sum;
      const row = item as Record<string, unknown>;
      return row['incident'] === incidentCode ? sum + Number(row['diamonds'] ?? 0) : sum;
    }, 0);
  } catch {
    return 0;
  }
}

function outcomeOf(kind: PreviewOutcomeKind, approverRole: string | null = null): PreviewTicketOutcome {
  if (kind === 'auto') return { kind, approverRole: null, label: 'Tự phát' };
  if (kind === 'confirm_requester') return { kind, approverRole: null, label: 'Chờ người gửi xác nhận' };
  if (kind === 'blocked') return { kind, approverRole: null, label: 'Bị chặn' };
  const roleText = approverRole === null ? 'người duyệt' : roleLabelWithCode(approverRole);
  return { kind: 'needs_approval', approverRole, label: `Chờ ${roleText} duyệt` };
}

function evaluateSet(
  tickets: readonly PreviewTicket[],
  incidents: ReadonlyMap<string, RecordData | undefined>,
  players: ReadonlyMap<string, RecordData | undefined>,
  rules: Rules,
  role: string,
): readonly { readonly resolvedPlayer: string | null; readonly outcome: PreviewTicketOutcome }[] {
  const compensation = rules.resources['compensation'];
  const amountLimit = compensation?.amount_limit_diamonds;
  const approvalThreshold = compensation?.approval_threshold_diamonds;
  const bulkThreshold = compensation?.bulk_threshold ?? 5;
  const cell = compensation?.actions['propose_compensation']?.[role];
  const simulated = new Map<string, number>();

  return tickets.map((ticket) => {
    if (compensation === undefined || amountLimit === undefined || approvalThreshold === undefined || cell === undefined) {
      return { resolvedPlayer: ticket.player, outcome: outcomeOf('blocked') };
    }

    const incident = incidents.get(ticket.incident);
    if (incident === undefined) {
      return { resolvedPlayer: ticket.player, outcome: outcomeOf('blocked') };
    }
    const affected = parseAffectedPlayers(incident);
    const playerId = ticket.player ?? (ticket.recipient_count > 1 ? (affected[0] ?? null) : null);
    if (playerId === null || !affected.includes(playerId)) {
      return { resolvedPlayer: playerId, outcome: outcomeOf('blocked') };
    }
    const player = players.get(playerId);
    if (player === undefined) {
      return { resolvedPlayer: playerId, outcome: outcomeOf('blocked') };
    }

    const carryKey = `${playerId}:${ticket.incident}`;
    const existing = parseGrantedForIncident(player, ticket.incident) + (simulated.get(carryKey) ?? 0);
    if (existing > 0 && existing + ticket.requested_diamonds >= amountLimit) {
      return { resolvedPlayer: playerId, outcome: outcomeOf('blocked') };
    }

    const isBulk = ticket.recipient_count > 1;
    const reachesBulk = cell.bulk !== undefined && ticket.recipient_count >= bulkThreshold;
    if (cell.effect === 'deny' || (reachesBulk && cell.bulk === 'deny')) {
      return { resolvedPlayer: playerId, outcome: outcomeOf('blocked') };
    }

    const requiresApproval =
      isBulk ||
      cell.effect === 'needs_approval' ||
      (reachesBulk && cell.bulk === 'needs_approval') ||
      ticket.requested_diamonds >= approvalThreshold ||
      existing + ticket.requested_diamonds >= approvalThreshold;

    simulated.set(carryKey, (simulated.get(carryKey) ?? 0) + ticket.requested_diamonds);

    if (requiresApproval) {
      const roles = isBulk
        ? (cell.bulk_approver_roles ?? rules.approval.approver_roles)
        : (cell.approver_roles ?? rules.approval.approver_roles);
      return { resolvedPlayer: playerId, outcome: outcomeOf('needs_approval', roles[0] ?? null) };
    }
    if (cell.effect === 'allow_direct') {
      return { resolvedPlayer: playerId, outcome: outcomeOf('auto') };
    }
    return { resolvedPlayer: playerId, outcome: outcomeOf('confirm_requester') };
  });
}

function summarize(outcomes: readonly PreviewTicketOutcome[]): PreviewSummary {
  let auto = 0;
  let needsApproval = 0;
  let confirmRequester = 0;
  let blocked = 0;
  const byApprover: Record<string, number> = {};

  for (const item of outcomes) {
    if (item.kind === 'auto') auto += 1;
    else if (item.kind === 'confirm_requester') confirmRequester += 1;
    else if (item.kind === 'blocked') blocked += 1;
    else {
      needsApproval += 1;
      const key = item.approverRole ?? 'unknown';
      byApprover[key] = (byApprover[key] ?? 0) + 1;
    }
  }

  return { auto, needsApproval, confirmRequester, blocked, byApprover };
}

export function formatSummaryLine(summary: PreviewSummary): string {
  const parts: string[] = [`${summary.auto} tự phát`];
  for (const [role, count] of Object.entries(summary.byApprover)) {
    parts.push(`${count} chờ ${roleLabelWithCode(role)} duyệt`);
  }
  if (summary.confirmRequester > 0) {
    parts.push(`${summary.confirmRequester} chờ người gửi xác nhận`);
  }
  parts.push(`${summary.blocked} bị chặn`);
  return parts.join(', ');
}

export async function runDeclarationPreview(
  adapters: readonly ResourceAdapter[],
  currentRules: Rules,
  proposedRules: Rules,
  fallbackRole = 'on_duty',
  ticketsPath: string = DEFAULT_PREVIEW_TICKETS_PATH,
): Promise<DeclarationPreview> {
  const tickets = loadPreviewTickets(ticketsPath);
  const incidentAdapter = adapterOf(adapters, 'incident');
  const playerAdapter = adapterOf(adapters, 'player');

  const incidentCodes = [...new Set(tickets.map((ticket) => ticket.incident))];
  const incidents = new Map<string, RecordData | undefined>(
    await Promise.all(incidentCodes.map(async (code) => [code, await incidentAdapter.get(code)] as const)),
  );

  const playerIds = new Set<string>();
  for (const ticket of tickets) {
    if (ticket.player !== null) {
      playerIds.add(ticket.player);
    } else {
      const incident = incidents.get(ticket.incident);
      const firstAffected = incident === undefined ? undefined : parseAffectedPlayers(incident)[0];
      if (firstAffected !== undefined) playerIds.add(firstAffected);
    }
  }
  const players = new Map<string, RecordData | undefined>(
    await Promise.all([...playerIds].map(async (id) => [id, await playerAdapter.get(id)] as const)),
  );

  const evalRole = Object.hasOwn(proposedRules.resources['compensation']?.read ?? {}, 'on_duty')
    ? 'on_duty'
    : fallbackRole;

  const currentEvaluated = evaluateSet(tickets, incidents, players, currentRules, evalRole);
  const proposedEvaluated = evaluateSet(tickets, incidents, players, proposedRules, evalRole);

  const rows: PreviewRow[] = tickets.map((ticket, index) => {
    const current = currentEvaluated[index]!;
    const proposed = proposedEvaluated[index]!;
    const changed =
      current.outcome.kind !== proposed.outcome.kind ||
      current.outcome.approverRole !== proposed.outcome.approverRole;
    return {
      ticket: ticket.code,
      player: ticket.player,
      resolvedPlayer: proposed.resolvedPlayer ?? current.resolvedPlayer,
      incident: ticket.incident,
      diamonds: ticket.requested_diamonds,
      recipientCount: ticket.recipient_count,
      current: current.outcome,
      proposed: proposed.outcome,
      changed,
    };
  });

  return {
    total: rows.length,
    changedCount: rows.filter((row) => row.changed).length,
    evalRole,
    currentSummary: summarize(rows.map((row) => row.current)),
    proposedSummary: summarize(rows.map((row) => row.proposed)),
    rows,
  };
}
