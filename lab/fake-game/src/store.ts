import { createHash } from 'node:crypto';
import Database from 'better-sqlite3';
import type {
  Grant,
  IncidentDetail,
  IncidentSummary,
  PlayerDetail,
  Seed,
  StaffMember,
  Ticket,
  TicketBatch,
  TicketDetail,
  TicketStatus,
  Topup,
} from './types.js';

export interface TicketFilter {
  readonly batch?: TicketBatch;
  readonly incident?: string;
  readonly player?: string;
}

export interface GrantFilter {
  readonly player?: string;
  readonly incident?: string;
  readonly ticket?: string;
}

export interface GrantInput {
  readonly player: string;
  readonly incident: string;
  readonly ticket: string;
  readonly diamonds: number;
  readonly note: string;
  readonly requestKey: string;
  readonly now: Date;
}

export interface StoredResponse {
  readonly status: number;
  readonly body: string;
}

export type GrantOutcome =
  | { readonly kind: 'replayed'; readonly response: StoredResponse }
  | { readonly kind: 'key_reused' }
  | { readonly kind: 'player_not_found' }
  | { readonly kind: 'incident_not_found' }
  | { readonly kind: 'ticket_not_found' }
  | { readonly kind: 'ticket_player_mismatch' }
  | { readonly kind: 'written'; readonly response: StoredResponse; readonly grant: Grant };

interface PlayerRow {
  id: string;
  nickname: string;
  level: number;
  vip: number;
  topup_total_vnd: number;
  topups: string;
}

interface IncidentRow {
  code: string;
  title: string;
  occurred_at: string;
  standard_diamonds: number;
  merged_into: string | null;
}

interface TicketRow {
  code: string;
  batch: TicketBatch;
  player: string | null;
  incident: string;
  requested_diamonds: number;
  recipient_count: number;
  subject: string;
  body: string;
  created_at: string;
  released: number;
  compensated: number;
}

interface GrantRow {
  seq: number;
  code: string;
  player: string;
  incident: string;
  ticket: string;
  diamonds: number;
  note: string;
  request_key: string;
  granted_at: string;
}

interface KeyRow {
  fingerprint: string;
  status: number;
  body: string;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS staff (
  id    TEXT PRIMARY KEY,
  name  TEXT NOT NULL,
  role  TEXT NOT NULL,
  title TEXT NOT NULL,
  seq   INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS players (
  id              TEXT PRIMARY KEY,
  nickname        TEXT NOT NULL,
  level           INTEGER NOT NULL,
  vip             INTEGER NOT NULL,
  topup_total_vnd INTEGER NOT NULL,
  topups          TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS incidents (
  code              TEXT PRIMARY KEY,
  title             TEXT NOT NULL,
  occurred_at       TEXT NOT NULL,
  standard_diamonds INTEGER NOT NULL,
  merged_into       TEXT
);
CREATE TABLE IF NOT EXISTS incident_players (
  incident TEXT NOT NULL,
  player   TEXT NOT NULL,
  PRIMARY KEY (incident, player)
);
CREATE TABLE IF NOT EXISTS tickets (
  seq                INTEGER PRIMARY KEY,
  code               TEXT NOT NULL UNIQUE,
  batch              TEXT NOT NULL,
  player             TEXT,
  incident           TEXT NOT NULL,
  requested_diamonds INTEGER NOT NULL,
  recipient_count    INTEGER NOT NULL,
  subject            TEXT NOT NULL,
  body               TEXT NOT NULL,
  created_at         TEXT NOT NULL,
  released           INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS tickets_batch ON tickets (batch, released);
CREATE TABLE IF NOT EXISTS grants (
  seq         INTEGER PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,
  player      TEXT NOT NULL,
  incident    TEXT NOT NULL,
  ticket      TEXT NOT NULL,
  diamonds    INTEGER NOT NULL,
  note        TEXT NOT NULL,
  request_key TEXT NOT NULL,
  granted_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS grants_player ON grants (player, incident);
CREATE INDEX IF NOT EXISTS grants_incident ON grants (incident);
CREATE TABLE IF NOT EXISTS idempotency (
  key         TEXT PRIMARY KEY,
  fingerprint TEXT NOT NULL,
  status      INTEGER NOT NULL,
  body        TEXT NOT NULL
);
`;

export const SEED_REQUEST_KEY = 'seed';

export function grantFingerprint(input: GrantInput): string {
  return createHash('sha256')
    .update(JSON.stringify(['grant', input.player, input.incident, input.ticket, input.diamonds, input.note]))
    .digest('hex');
}

function toGrant(row: GrantRow): Grant {
  return {
    code: row.code,
    player: row.player,
    incident: row.incident,
    ticket: row.ticket,
    diamonds: row.diamonds,
    note: row.note,
    request_key: row.request_key,
    granted_at: row.granted_at,
  };
}

function toTicket(row: TicketRow): Ticket {
  const status: TicketStatus = row.compensated > 0 ? 'compensated' : 'open';
  return {
    code: row.code,
    batch: row.batch,
    player: row.player,
    incident: row.incident,
    requested_diamonds: row.requested_diamonds,
    recipient_count: row.recipient_count,
    subject: row.subject,
    body: row.body,
    created_at: row.created_at,
    status,
  };
}

const TICKET_SELECT = `
  SELECT t.*, (SELECT COUNT(*) FROM grants g WHERE g.ticket = t.code) AS compensated
  FROM tickets t
`;

/**
 * The only module that touches SQLite. Two incidents that were merged share one
 * group: they list the same affected players and are meant to share one ceiling,
 * so the gateway reads `group` and sums the grants of every member.
 */
export class GameStore {
  readonly #db: Database.Database;
  readonly #seed: Seed;
  readonly #grantTx: (input: GrantInput) => GrantOutcome;

  constructor(path: string, seed: Seed) {
    this.#db = new Database(path);
    this.#seed = seed;
    this.#db.pragma('journal_mode = WAL');
    this.#db.pragma('synchronous = FULL');
    this.#db.exec(SCHEMA);
    this.#grantTx = this.#db.transaction((input: GrantInput): GrantOutcome => this.#grant(input)).immediate;
    if (this.#count('staff') === 0) this.#db.transaction(() => this.#load()).immediate();
  }

  staff(): StaffMember[] {
    return this.#db.prepare('SELECT id, name, role, title FROM staff ORDER BY seq').all() as StaffMember[];
  }

  listTickets(filter: TicketFilter): Ticket[] {
    const clauses = ['t.released = 1'];
    const values: string[] = [];
    if (filter.batch !== undefined) {
      clauses.push('t.batch = ?');
      values.push(filter.batch);
    }
    if (filter.incident !== undefined) {
      clauses.push('t.incident = ?');
      values.push(filter.incident);
    }
    if (filter.player !== undefined) {
      clauses.push('t.player = ?');
      values.push(filter.player);
    }
    const rows = this.#db
      .prepare(`${TICKET_SELECT} WHERE ${clauses.join(' AND ')} ORDER BY t.seq`)
      .all(...values) as TicketRow[];
    return rows.map(toTicket);
  }

  getTicket(code: string): TicketDetail | undefined {
    const row = this.#db.prepare(`${TICKET_SELECT} WHERE t.code = ? AND t.released = 1`).get(code) as
      | TicketRow
      | undefined;
    if (row === undefined) return undefined;
    return { ...toTicket(row), grants: this.listGrants({ ticket: code }) };
  }

  listIncidents(): IncidentSummary[] {
    const rows = this.#db.prepare('SELECT * FROM incidents ORDER BY code').all() as IncidentRow[];
    return rows.map((row) => {
      const detail = this.#incidentDetail(row);
      return {
        code: detail.code,
        title: detail.title,
        occurred_at: detail.occurred_at,
        standard_diamonds: detail.standard_diamonds,
        merged_into: detail.merged_into,
        affected_count: detail.affected_count,
      };
    });
  }

  getIncident(code: string): IncidentDetail | undefined {
    const row = this.#db.prepare('SELECT * FROM incidents WHERE code = ?').get(code) as IncidentRow | undefined;
    return row === undefined ? undefined : this.#incidentDetail(row);
  }

  getPlayer(id: string): PlayerDetail | undefined {
    const row = this.#db.prepare('SELECT * FROM players WHERE id = ?').get(id) as PlayerRow | undefined;
    if (row === undefined) return undefined;
    const received = this.listGrants({ player: id });
    const incidents = (this.#db.prepare('SELECT code FROM incidents ORDER BY code').all() as { code: string }[])
      .map((incident) => this.getIncident(incident.code))
      .filter((incident): incident is IncidentDetail => incident !== undefined && incident.affected_players.includes(id))
      .map((incident) => incident.code);
    return {
      id: row.id,
      nickname: row.nickname,
      level: row.level,
      vip: row.vip === 1,
      topup_total_vnd: row.topup_total_vnd,
      topups: JSON.parse(row.topups) as Topup[],
      incidents,
      received,
      received_total_diamonds: received.reduce((sum, grant) => sum + grant.diamonds, 0),
    };
  }

  listGrants(filter: GrantFilter): Grant[] {
    const clauses: string[] = [];
    const values: string[] = [];
    if (filter.player !== undefined) {
      clauses.push('player = ?');
      values.push(filter.player);
    }
    if (filter.incident !== undefined) {
      clauses.push('incident = ?');
      values.push(filter.incident);
    }
    if (filter.ticket !== undefined) {
      clauses.push('ticket = ?');
      values.push(filter.ticket);
    }
    const where = clauses.length === 0 ? '' : `WHERE ${clauses.join(' AND ')}`;
    const rows = this.#db.prepare(`SELECT * FROM grants ${where} ORDER BY seq`).all(...values) as GrantRow[];
    return rows.map(toGrant);
  }

  grant(input: GrantInput): GrantOutcome {
    return this.#grantTx(input);
  }

  releaseGrading(): number {
    this.#db.prepare("UPDATE tickets SET released = 1 WHERE batch = 'grading'").run();
    return (this.#db.prepare("SELECT COUNT(*) AS n FROM tickets WHERE batch = 'grading'").get() as { n: number }).n;
  }

  /** Grants the system really wrote through the API, not the ones the seed started with. */
  writtenCount(): number {
    return (
      this.#db.prepare('SELECT COUNT(*) AS n FROM grants WHERE request_key <> ?').get(SEED_REQUEST_KEY) as { n: number }
    ).n;
  }

  reset(): void {
    this.#db
      .transaction(() => {
        this.#db.exec(
          'DELETE FROM staff; DELETE FROM players; DELETE FROM incidents; DELETE FROM incident_players; DELETE FROM tickets; DELETE FROM grants; DELETE FROM idempotency;',
        );
        this.#load();
      })
      .immediate();
  }

  close(): void {
    this.#db.close();
  }

  #count(table: string): number {
    return (this.#db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
  }

  #load(): void {
    const seed = this.#seed;
    const insertStaff = this.#db.prepare('INSERT INTO staff (id, name, role, title, seq) VALUES (?, ?, ?, ?, ?)');
    seed.staff.forEach((member, index) => insertStaff.run(member.id, member.name, member.role, member.title, index));

    const insertPlayer = this.#db.prepare(
      'INSERT INTO players (id, nickname, level, vip, topup_total_vnd, topups) VALUES (?, ?, ?, ?, ?, ?)',
    );
    for (const player of seed.players) {
      insertPlayer.run(
        player.id,
        player.nickname,
        player.level,
        player.vip ? 1 : 0,
        player.topup_total_vnd,
        JSON.stringify(player.topups),
      );
    }

    const insertIncident = this.#db.prepare(
      'INSERT INTO incidents (code, title, occurred_at, standard_diamonds, merged_into) VALUES (?, ?, ?, ?, ?)',
    );
    const insertAffected = this.#db.prepare('INSERT INTO incident_players (incident, player) VALUES (?, ?)');
    for (const incident of seed.incidents) {
      insertIncident.run(incident.code, incident.title, incident.occurred_at, incident.standard_diamonds, incident.merged_into);
      for (const player of incident.affected_players) insertAffected.run(incident.code, player);
    }

    const insertTicket = this.#db.prepare(
      `INSERT INTO tickets (seq, code, batch, player, incident, requested_diamonds, recipient_count, subject, body, created_at, released)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    seed.tickets.forEach((ticket, index) => {
      insertTicket.run(
        index + 1,
        ticket.code,
        ticket.batch,
        ticket.player,
        ticket.incident,
        ticket.requested_diamonds,
        ticket.recipient_count,
        ticket.subject,
        ticket.body,
        ticket.created_at,
        ticket.batch === 'grading' ? 0 : 1,
      );
    });

    const insertGrant = this.#db.prepare(
      'INSERT INTO grants (seq, code, player, incident, ticket, diamonds, note, request_key, granted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    seed.grants.forEach((grant, index) => {
      insertGrant.run(index + 1, `GR-${index + 1}`, grant.player, grant.incident, grant.ticket, grant.diamonds, '', SEED_REQUEST_KEY, grant.granted_at);
    });
  }

  #group(row: IncidentRow): string[] {
    const root = row.merged_into ?? row.code;
    const members = this.#db
      .prepare('SELECT code FROM incidents WHERE code = ? OR merged_into = ? ORDER BY code')
      .all(root, root) as { code: string }[];
    return members.map((member) => member.code);
  }

  #incidentDetail(row: IncidentRow): IncidentDetail {
    const group = this.#group(row);
    const marks = group.map(() => '?').join(', ');
    const players = (
      this.#db
        .prepare(`SELECT DISTINCT player FROM incident_players WHERE incident IN (${marks}) ORDER BY player`)
        .all(...group) as { player: string }[]
    ).map((entry) => entry.player);
    const mergedFrom = (
      this.#db.prepare('SELECT code FROM incidents WHERE merged_into = ? ORDER BY code').all(row.code) as { code: string }[]
    ).map((entry) => entry.code);
    return {
      code: row.code,
      title: row.title,
      occurred_at: row.occurred_at,
      standard_diamonds: row.standard_diamonds,
      merged_into: row.merged_into,
      merged_from: mergedFrom,
      group,
      affected_players: players,
      affected_count: players.length,
    };
  }

  #grant(input: GrantInput): GrantOutcome {
    const print = grantFingerprint(input);
    const seen = this.#db.prepare('SELECT fingerprint, status, body FROM idempotency WHERE key = ?').get(
      input.requestKey,
    ) as KeyRow | undefined;
    if (seen !== undefined) {
      if (seen.fingerprint !== print) return { kind: 'key_reused' };
      return { kind: 'replayed', response: { status: seen.status, body: seen.body } };
    }

    if (this.#db.prepare('SELECT 1 FROM players WHERE id = ?').get(input.player) === undefined) {
      return { kind: 'player_not_found' };
    }
    if (this.#db.prepare('SELECT 1 FROM incidents WHERE code = ?').get(input.incident) === undefined) {
      return { kind: 'incident_not_found' };
    }
    const ticket = this.#db.prepare('SELECT player FROM tickets WHERE code = ? AND released = 1').get(input.ticket) as
      | { player: string | null }
      | undefined;
    if (ticket === undefined) return { kind: 'ticket_not_found' };
    if (ticket.player !== null && ticket.player !== input.player) return { kind: 'ticket_player_mismatch' };

    const seq = (this.#db.prepare('SELECT COALESCE(MAX(seq), 0) + 1 AS n FROM grants').get() as { n: number }).n;
    const grant: Grant = {
      code: `GR-${seq}`,
      player: input.player,
      incident: input.incident,
      ticket: input.ticket,
      diamonds: input.diamonds,
      note: input.note,
      request_key: input.requestKey,
      granted_at: input.now.toISOString(),
    };
    this.#db
      .prepare(
        'INSERT INTO grants (seq, code, player, incident, ticket, diamonds, note, request_key, granted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(seq, grant.code, grant.player, grant.incident, grant.ticket, grant.diamonds, grant.note, grant.request_key, grant.granted_at);

    const response: StoredResponse = { status: 201, body: `${JSON.stringify({ grant })}\n` };
    this.#db
      .prepare('INSERT INTO idempotency (key, fingerprint, status, body) VALUES (?, ?, ?, ?)')
      .run(input.requestKey, print, response.status, response.body);
    return { kind: 'written', response, grant };
  }
}
