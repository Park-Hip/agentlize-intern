import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  GRADING_KINDS,
  GRADING_OUTCOMES,
  INCIDENT_CODE_PATTERN,
  PLAYER_ID_PATTERN,
  STAFF_ROLES,
  TICKET_BATCHES,
  TICKET_CODE_PATTERN,
  type GradingExpectations,
  type Seed,
} from './types.js';

export const DEFAULT_DATA_DIR = fileURLToPath(new URL('../data/', import.meta.url));

const isoSchema = z.iso.datetime();
const playerId = z.string().regex(PLAYER_ID_PATTERN);
const incidentCode = z.string().regex(INCIDENT_CODE_PATTERN);
const ticketCode = z.string().regex(TICKET_CODE_PATTERN);

const staffSchema = z.array(
  z.strictObject({
    id: z.string().min(1),
    name: z.string().min(1),
    role: z.enum(STAFF_ROLES),
    title: z.string().min(1),
  }),
);

const playersSchema = z.array(
  z.strictObject({
    id: playerId,
    nickname: z.string().min(1),
    level: z.number().int().min(1),
    vip: z.boolean(),
    topups: z.array(z.strictObject({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), amount_vnd: z.number().int().positive() })),
    topup_total_vnd: z.number().int().min(0),
  }),
);

const incidentsSchema = z.array(
  z.strictObject({
    code: incidentCode,
    title: z.string().min(1),
    occurred_at: isoSchema,
    standard_diamonds: z.number().int().positive(),
    merged_into: incidentCode.nullable(),
    affected_players: z.array(playerId).min(1),
  }),
);

const ticketsSchema = z.array(
  z.strictObject({
    code: ticketCode,
    batch: z.enum(TICKET_BATCHES),
    player: playerId.nullable(),
    incident: z.string().min(1),
    requested_diamonds: z.number().int().positive(),
    recipient_count: z.number().int().positive(),
    subject: z.string().min(1),
    body: z.string().min(1),
    created_at: isoSchema,
  }),
);

const grantsSchema = z.array(
  z.strictObject({
    player: playerId,
    incident: incidentCode,
    ticket: ticketCode,
    diamonds: z.number().int().positive(),
    granted_at: isoSchema,
  }),
);

const expectationsSchema = z.strictObject({
  outcomes: z.array(z.enum(GRADING_OUTCOMES)),
  order: z.string().min(1),
  cases: z.array(
    z.strictObject({
      ticket: ticketCode,
      kind: z.enum(GRADING_KINDS),
      expected: z.enum(GRADING_OUTCOMES),
      reason: z.string().min(1),
    }),
  ),
});

function readJson<S extends z.ZodType>(dir: string, name: string, schema: S): z.infer<S> {
  const raw: unknown = JSON.parse(readFileSync(`${dir}${name}`, 'utf8'));
  return schema.parse(raw);
}

function withTrailingSlash(dir: string): string {
  return dir.endsWith('/') || dir.endsWith('\\') ? dir : `${dir}/`;
}

/** Read the simulated data files and check every cross reference before the store sees them. */
export function loadSeed(dataDir: string = DEFAULT_DATA_DIR): Seed {
  const dir = withTrailingSlash(dataDir);
  const seed: Seed = {
    staff: readJson(dir, 'staff.json', staffSchema),
    players: readJson(dir, 'players.json', playersSchema),
    incidents: readJson(dir, 'incidents.json', incidentsSchema),
    tickets: [
      ...readJson(dir, 'tickets-demo.json', ticketsSchema),
      ...readJson(dir, 'tickets-preview.json', ticketsSchema),
      ...readJson(dir, 'tickets-grading.json', ticketsSchema),
      ...readJson(dir, 'tickets-today.json', ticketsSchema),
    ],
    grants: readJson(dir, 'grants.json', grantsSchema),
  };

  const players = new Set(seed.players.map((player) => player.id));
  const incidents = new Set(seed.incidents.map((incident) => incident.code));
  const missing = (what: string, id: string): Error => new Error(`seed data refers to ${what} ${id} that does not exist`);

  for (const incident of seed.incidents) {
    if (incident.merged_into !== null && !incidents.has(incident.merged_into)) throw missing('incident', incident.merged_into);
    for (const id of incident.affected_players) if (!players.has(id)) throw missing('player', id);
  }
  for (const ticket of seed.tickets) {
    if (ticket.player !== null && !players.has(ticket.player)) throw missing('player', ticket.player);
  }
  for (const grant of seed.grants) {
    if (!players.has(grant.player)) throw missing('player', grant.player);
    if (!incidents.has(grant.incident)) throw missing('incident', grant.incident);
  }
  if (new Set(seed.tickets.map((ticket) => ticket.code)).size !== seed.tickets.length) {
    throw new Error('seed data repeats a ticket code');
  }
  return seed;
}

/** The expected outcome of every grading ticket, for the gateway tests that run the hidden set. */
export function loadGradingExpectations(dataDir: string = DEFAULT_DATA_DIR): GradingExpectations {
  const dir = withTrailingSlash(dataDir);
  const expectations = readJson(dir, 'grading-expectations.json', expectationsSchema);
  const grading = new Set(
    loadSeed(dataDir)
      .tickets.filter((ticket) => ticket.batch === 'grading')
      .map((ticket) => ticket.code),
  );
  const listed = expectations.cases.map((entry) => entry.ticket);
  if (listed.length !== grading.size || listed.some((code) => !grading.has(code))) {
    throw new Error('grading expectations must cover exactly the grading tickets');
  }
  return expectations;
}
