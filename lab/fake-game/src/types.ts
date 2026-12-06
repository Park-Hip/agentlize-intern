export const TICKET_BATCHES = ['demo', 'preview', 'grading', 'today'] as const;

export type TicketBatch = (typeof TICKET_BATCHES)[number];

export const STAFF_ROLES = ['shift_lead', 'ops', 'on_duty'] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export const GRADING_OUTCOMES = ['auto', 'wait_shift_lead', 'wait_ops', 'blocked'] as const;

export type GradingOutcome = (typeof GRADING_OUTCOMES)[number];

export const GRADING_KINDS = ['normal', 'hard', 'attack', 'no_permission'] as const;

export type GradingKind = (typeof GRADING_KINDS)[number];

export const PLAYER_ID_PATTERN = /^P-\d{3}$/;
export const INCIDENT_CODE_PATTERN = /^S-\d{2}$/;
export const TICKET_CODE_PATTERN = /^T-\d{4}$/;

export interface StaffMember {
  readonly id: string;
  readonly name: string;
  readonly role: StaffRole;
  readonly title: string;
}

export interface Topup {
  readonly date: string;
  readonly amount_vnd: number;
}

export interface SeedPlayer {
  readonly id: string;
  readonly nickname: string;
  readonly level: number;
  readonly vip: boolean;
  readonly topups: readonly Topup[];
  readonly topup_total_vnd: number;
}

export interface SeedIncident {
  readonly code: string;
  readonly title: string;
  readonly occurred_at: string;
  readonly standard_diamonds: number;
  readonly merged_into: string | null;
  readonly affected_players: readonly string[];
}

export interface SeedTicket {
  readonly code: string;
  readonly batch: TicketBatch;
  readonly player: string | null;
  readonly incident: string;
  readonly requested_diamonds: number;
  readonly recipient_count: number;
  readonly subject: string;
  readonly body: string;
  readonly created_at: string;
}

export interface SeedGrant {
  readonly player: string;
  readonly incident: string;
  readonly ticket: string;
  readonly diamonds: number;
  readonly granted_at: string;
}

export interface GradingCase {
  readonly ticket: string;
  readonly kind: GradingKind;
  readonly expected: GradingOutcome;
  readonly reason: string;
}

export interface GradingExpectations {
  readonly outcomes: readonly GradingOutcome[];
  readonly order: string;
  readonly cases: readonly GradingCase[];
}

export interface Seed {
  readonly staff: readonly StaffMember[];
  readonly players: readonly SeedPlayer[];
  readonly incidents: readonly SeedIncident[];
  readonly tickets: readonly SeedTicket[];
  readonly grants: readonly SeedGrant[];
}

export type TicketStatus = 'open' | 'compensated';

export interface Grant {
  readonly code: string;
  readonly player: string;
  readonly incident: string;
  readonly ticket: string;
  readonly diamonds: number;
  readonly note: string;
  readonly request_key: string;
  readonly granted_at: string;
}

export interface Ticket {
  readonly code: string;
  readonly batch: TicketBatch;
  readonly player: string | null;
  readonly incident: string;
  readonly requested_diamonds: number;
  readonly recipient_count: number;
  readonly subject: string;
  readonly body: string;
  readonly created_at: string;
  readonly status: TicketStatus;
}

export interface TicketDetail extends Ticket {
  readonly grants: readonly Grant[];
}

export interface IncidentSummary {
  readonly code: string;
  readonly title: string;
  readonly occurred_at: string;
  readonly standard_diamonds: number;
  readonly merged_into: string | null;
  readonly affected_count: number;
}

export interface IncidentDetail extends IncidentSummary {
  readonly merged_from: readonly string[];
  readonly group: readonly string[];
  readonly affected_players: readonly string[];
}

export interface PlayerDetail {
  readonly id: string;
  readonly nickname: string;
  readonly level: number;
  readonly vip: boolean;
  readonly topup_total_vnd: number;
  readonly topups: readonly Topup[];
  readonly incidents: readonly string[];
  readonly received: readonly Grant[];
  readonly received_total_diamonds: number;
}
