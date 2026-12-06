import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { z } from 'zod';
import {
  BodyError,
  LOOPBACK_HOST,
  clockFromEnv,
  hasValidServiceKey,
  readJsonBody,
  readServiceKey,
  resolveDataDir,
  sendJson,
  startService,
  testHooksEnabled,
  type Clock,
  type RunningService,
} from '@lab/shared';
import { loadSeed } from './seed.js';
import { GameStore, type BulkGrantInput, type GrantInput, type StoredResponse } from './store.js';
import {
  INCIDENT_CODE_PATTERN,
  PLAYER_ID_PATTERN,
  TICKET_BATCHES,
  TICKET_CODE_PATTERN,
  type Seed,
  type TicketBatch,
} from './types.js';

export const GAME_FILE_NAME = 'game.sqlite';

const KEY_PATTERN = /^[A-Za-z0-9._:-]{1,200}$/;
const TICKET_PARAMS = new Set(['batch', 'incident', 'player']);
const GRANT_PARAMS = new Set(['player', 'incident']);
const MAX_NOTE = 500;
const MAX_DIAMONDS = 100_000;

const grantBodySchema = z.strictObject({
  incident: z.string().regex(INCIDENT_CODE_PATTERN),
  ticket: z.string().regex(TICKET_CODE_PATTERN),
  diamonds: z.number().int().min(1).max(MAX_DIAMONDS),
  note: z.string().trim().max(MAX_NOTE).optional(),
});

const bulkGrantBodySchema = z.strictObject({
  player: z.string().regex(PLAYER_ID_PATTERN).optional(),
  incident: z.string().regex(INCIDENT_CODE_PATTERN),
  ticket: z.string().regex(TICKET_CODE_PATTERN),
  diamonds: z.number().int().min(1).max(MAX_DIAMONDS),
  recipient_count: z.number().int().min(2).max(100_000),
  note: z.string().trim().max(MAX_NOTE).optional(),
});

const validateGrantBodySchema = z.strictObject({
  player: z.string().regex(PLAYER_ID_PATTERN).optional(),
  incident: z.string().regex(INCIDENT_CODE_PATTERN),
  ticket: z.string().regex(TICKET_CODE_PATTERN),
  recipient_count: z.number().int().min(1).max(100_000).optional(),
});

export interface GameServerOptions {
  readonly env?: NodeJS.ProcessEnv;
  readonly port?: number;
  readonly dbPath?: string;
  readonly seed?: Seed;
  readonly clock?: Clock;
}

export interface RunningGameServer extends RunningService {
  readonly store: GameStore;
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail?: string,
  ) {
    super(code);
  }
}

function sendStored(res: ServerResponse, response: StoredResponse, headers: Readonly<Record<string, string>> = {}): void {
  res.writeHead(response.status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...headers,
  });
  res.end(response.body);
}

function methodNotAllowed(res: ServerResponse, allow: string): void {
  sendJson(res, 405, { error: 'method_not_allowed' }, { allow });
}

async function parseBody<S extends z.ZodType>(req: IncomingMessage, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await readJsonBody(req);
  } catch (error) {
    if (error instanceof BodyError) throw new HttpError(error.status, error.code);
    throw error;
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new HttpError(400, 'invalid_body', parsed.error.issues.map((issue) => issue.path.join('.') || '(body)').join(', '));
  }
  return parsed.data;
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return '';
  }
}

function isBatch(value: string): value is TicketBatch {
  return (TICKET_BATCHES as readonly string[]).includes(value);
}

function readFilters(url: URL, allowed: ReadonlySet<string>): void {
  for (const param of url.searchParams.keys()) {
    if (!allowed.has(param)) {
      throw new HttpError(400, 'unsupported_filter', `allowed filters: ${[...allowed].join(', ')}`);
    }
  }
}

function readPattern(url: URL, name: string, pattern: RegExp, example: string): string | undefined {
  const value = url.searchParams.get(name) ?? undefined;
  if (value !== undefined && !pattern.test(value)) {
    throw new HttpError(400, 'invalid_filter', `${name} must look like ${example}`);
  }
  return value;
}

/**
 * Build the request handler. It does no permission checks beyond the service
 * key: whoever holds the key is the gateway, and the gateway decides who may
 * read or grant what.
 */
export function createGameHandler(options: {
  readonly store: GameStore;
  readonly serviceKey: string;
  readonly testHooks: boolean;
  readonly allowDemoReset?: boolean | undefined;
  readonly clock: Clock;
}): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  const { store, serviceKey, testHooks, allowDemoReset = false, clock } = options;

  const route = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (!hasValidServiceKey(req.headers.authorization, serviceKey)) {
      sendJson(res, 401, { error: 'unauthorized' }, { 'www-authenticate': 'Bearer' });
      return;
    }

    const url = new URL(req.url ?? '/', `http://${LOOPBACK_HOST}`);
    const path = url.pathname;
    const method = req.method ?? 'GET';

    if (path === '/health') {
      if (method !== 'GET') return methodNotAllowed(res, 'GET');
      sendJson(res, 200, { status: 'ok', service: 'game' });
      return;
    }

    if (path === '/staff') {
      if (method !== 'GET') return methodNotAllowed(res, 'GET');
      sendJson(res, 200, { staff: store.staff() });
      return;
    }

    if (path === '/tickets') {
      if (method !== 'GET') return methodNotAllowed(res, 'GET');
      readFilters(url, TICKET_PARAMS);
      const batch = url.searchParams.get('batch') ?? undefined;
      if (batch !== undefined && !isBatch(batch)) {
        throw new HttpError(400, 'invalid_filter', `batch must be one of ${TICKET_BATCHES.join(', ')}`);
      }
      const incident = readPattern(url, 'incident', INCIDENT_CODE_PATTERN, 'S-12');
      const player = readPattern(url, 'player', PLAYER_ID_PATTERN, 'P-104');
      sendJson(res, 200, {
        tickets: store.listTickets({
          ...(batch === undefined ? {} : { batch }),
          ...(incident === undefined ? {} : { incident }),
          ...(player === undefined ? {} : { player }),
        }),
      });
      return;
    }

    const ticketMatch = /^\/tickets\/([^/]+)$/.exec(path);
    if (ticketMatch !== null) {
      if (method !== 'GET') return methodNotAllowed(res, 'GET');
      const code = safeDecode(ticketMatch[1] ?? '');
      const ticket = TICKET_CODE_PATTERN.test(code) ? store.getTicket(code) : undefined;
      if (ticket === undefined) throw new HttpError(404, 'ticket_not_found');
      sendJson(res, 200, ticket);
      return;
    }

    if (path === '/incidents') {
      if (method !== 'GET') return methodNotAllowed(res, 'GET');
      sendJson(res, 200, { incidents: store.listIncidents() });
      return;
    }

    const incidentMatch = /^\/incidents\/([^/]+)$/.exec(path);
    if (incidentMatch !== null) {
      if (method !== 'GET') return methodNotAllowed(res, 'GET');
      const code = safeDecode(incidentMatch[1] ?? '');
      const incident = INCIDENT_CODE_PATTERN.test(code) ? store.getIncident(code) : undefined;
      if (incident === undefined) throw new HttpError(404, 'incident_not_found');
      sendJson(res, 200, incident);
      return;
    }

    const playerMatch = /^\/players\/([^/]+)$/.exec(path);
    if (playerMatch !== null) {
      if (method !== 'GET') return methodNotAllowed(res, 'GET');
      const id = safeDecode(playerMatch[1] ?? '');
      const player = PLAYER_ID_PATTERN.test(id) ? store.getPlayer(id) : undefined;
      if (player === undefined) throw new HttpError(404, 'player_not_found');
      sendJson(res, 200, player);
      return;
    }

    const grantMatch = /^\/players\/([^/]+)\/grants$/.exec(path);
    if (grantMatch !== null) {
      if (method !== 'POST') return methodNotAllowed(res, 'POST');
      const id = safeDecode(grantMatch[1] ?? '');
      if (!PLAYER_ID_PATTERN.test(id)) throw new HttpError(404, 'player_not_found');
      return grantDiamonds(store, clock, id, req, res);
    }

    if (path === '/grants/validate') {
      if (method !== 'POST') return methodNotAllowed(res, 'POST');
      const body = await parseBody(req, validateGrantBodySchema);
      const checked = store.validateGrant({
        player: body.player,
        incident: body.incident,
        ticket: body.ticket,
        recipientCount: body.recipient_count,
      });
      sendJson(res, checked.ok ? 200 : 422, checked);
      return;
    }

    if (path === '/grants/bulk') {
      if (method !== 'POST') return methodNotAllowed(res, 'POST');
      return grantBulkDiamonds(store, clock, req, res);
    }

    if (path === '/grants') {
      if (method !== 'GET') return methodNotAllowed(res, 'GET');
      readFilters(url, GRANT_PARAMS);
      const player = readPattern(url, 'player', PLAYER_ID_PATTERN, 'P-104');
      const incident = readPattern(url, 'incident', INCIDENT_CODE_PATTERN, 'S-12');
      sendJson(res, 200, {
        grants: store.listGrants({
          ...(player === undefined ? {} : { player }),
          ...(incident === undefined ? {} : { incident }),
        }),
      });
      return;
    }

    if (path === '/grading/release') {
      if (method !== 'POST') return methodNotAllowed(res, 'POST');
      sendJson(res, 200, { status: 'released', tickets: store.releaseGrading() });
      return;
    }

    if (path === '/admin/reset') {
      if (!testHooks && !allowDemoReset) throw new HttpError(404, 'not_found');
      if (method !== 'POST') return methodNotAllowed(res, 'POST');
      store.reset();
      sendJson(res, 200, { status: 'reset' });
      return;
    }

    if (path === '/admin/written-count') {
      if (!testHooks) throw new HttpError(404, 'not_found');
      if (method !== 'GET') return methodNotAllowed(res, 'GET');
      sendJson(res, 200, { count: store.writtenCount() });
      return;
    }

    throw new HttpError(404, 'not_found');
  };

  return async (req, res) => {
    try {
      await route(req, res);
    } catch (error) {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      if (error instanceof HttpError) {
        const body =
          error.detail === undefined ? { error: error.code } : { error: error.code, detail: error.detail };
        sendJson(res, error.status, body);
        return;
      }
      if (error instanceof BodyError) {
        sendJson(res, error.status, { error: error.code });
        return;
      }
      console.error(`[fake-game] request failed: ${error instanceof Error ? error.message : String(error)}`);
      sendJson(res, 500, { error: 'internal_error' });
    }
  };
}

async function grantDiamonds(
  store: GameStore,
  clock: Clock,
  player: string,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const key = req.headers['idempotency-key'];
  if (typeof key !== 'string' || !KEY_PATTERN.test(key)) {
    throw new HttpError(400, 'invalid_idempotency_key', 'Idempotency-Key header is required');
  }
  const body = await parseBody(req, grantBodySchema);
  const input: GrantInput = {
    player,
    incident: body.incident,
    ticket: body.ticket,
    diamonds: body.diamonds,
    note: body.note ?? '',
    requestKey: key,
    now: clock.now(),
  };
  const outcome = store.grant(input);
  switch (outcome.kind) {
    case 'replayed':
      sendStored(res, outcome.response, { 'idempotent-replayed': 'true' });
      return;
    case 'written':
      sendStored(res, outcome.response);
      return;
    case 'key_reused':
      throw new HttpError(422, 'idempotency_key_reused', 'This key was used with different content');
    case 'player_not_found':
      throw new HttpError(404, 'player_not_found');
    case 'incident_not_found':
      throw new HttpError(422, 'incident_not_found');
    case 'ticket_not_found':
      throw new HttpError(422, 'ticket_not_found');
    case 'ticket_incident_mismatch':
      throw new HttpError(422, 'ticket_incident_mismatch', 'The ticket belongs to another incident');
    case 'ticket_player_mismatch':
      throw new HttpError(422, 'ticket_player_mismatch', 'The ticket belongs to another player');
    case 'player_not_affected':
      throw new HttpError(422, 'player_not_affected', 'The player is not affected by this incident');
  }
}

async function grantBulkDiamonds(
  store: GameStore,
  clock: Clock,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const key = req.headers['idempotency-key'];
  if (typeof key !== 'string' || !KEY_PATTERN.test(key)) {
    throw new HttpError(400, 'invalid_idempotency_key', 'Idempotency-Key header is required');
  }
  const body = await parseBody(req, bulkGrantBodySchema);
  const input: BulkGrantInput = {
    player: body.player,
    incident: body.incident,
    ticket: body.ticket,
    diamonds: body.diamonds,
    recipientCount: body.recipient_count,
    note: body.note ?? '',
    requestKey: key,
    now: clock.now(),
  };
  const outcome = store.grantBulk(input);
  switch (outcome.kind) {
    case 'replayed':
      sendStored(res, outcome.response, { 'idempotent-replayed': 'true' });
      return;
    case 'written':
      sendStored(res, outcome.response);
      return;
    case 'key_reused':
      throw new HttpError(422, 'idempotency_key_reused', 'This key was used with different content');
    case 'player_not_found':
      throw new HttpError(404, 'player_not_found');
    case 'incident_not_found':
      throw new HttpError(422, 'incident_not_found');
    case 'ticket_not_found':
      throw new HttpError(422, 'ticket_not_found');
    case 'ticket_incident_mismatch':
      throw new HttpError(422, 'ticket_incident_mismatch', 'The ticket belongs to another incident');
    case 'ticket_player_mismatch':
      throw new HttpError(422, 'ticket_player_mismatch', 'The ticket belongs to another player');
    case 'player_not_affected':
      throw new HttpError(422, 'player_not_affected', 'The player is not affected by this incident');
  }
}

/** Open the SQLite file, then listen. The service key is required before either happens. */
export async function startGameServer(options: GameServerOptions = {}): Promise<RunningGameServer> {
  const env = options.env ?? process.env;
  const serviceKey = readServiceKey(env);
  const clock = options.clock ?? clockFromEnv(env);
  const store = new GameStore(options.dbPath ?? join(resolveDataDir(env), GAME_FILE_NAME), options.seed ?? loadSeed());

  try {
    const running = await startService({
      service: 'game',
      env,
      ...(options.port === undefined ? {} : { port: options.port }),
      handler: createGameHandler({
        store,
        serviceKey,
        testHooks: testHooksEnabled(env),
        allowDemoReset: env['LAB_DEMO_QUICK_LOGIN'] === '1',
        clock,
      }),
    });

    return {
      ...running,
      store,
      async close(): Promise<void> {
        try {
          await running.close();
        } finally {
          store.close();
        }
      },
    };
  } catch (error) {
    store.close();
    throw error;
  }
}
