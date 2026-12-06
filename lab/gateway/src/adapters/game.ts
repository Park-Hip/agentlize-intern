import { z } from 'zod';
import { HttpSystem, type HttpSystemOptions } from './http.js';
import type {
  ActionSpec,
  AdapterCreate,
  AdapterWrite,
  ApplyResult,
  FieldSpec,
  Filter,
  RecordDeclaration,
  ResourceAdapter,
} from './types.js';

export const GAME_TICKET_ID_PATTERN = /^T-\d{4}$/;
export const GAME_INCIDENT_ID_PATTERN = /^S-\d{2}$/;
export const GAME_PLAYER_ID_PATTERN = /^P-\d{3}$/;
export const GAME_GRANT_ID_PATTERN = /^G-[1-9][0-9]*$/;

export const GAME_TICKET_FIELDS = [
  { name: 'code', label: 'Mã phiếu' },
  { name: 'batch', label: 'Bộ phiếu' },
  { name: 'player', label: 'Mã người chơi' },
  { name: 'incident', label: 'Mã sự cố' },
  { name: 'requested_diamonds', label: 'Kim cương yêu cầu' },
  { name: 'recipient_count', label: 'Số người nhận' },
  { name: 'subject', label: 'Tiêu đề' },
  { name: 'body', label: 'Nội dung' },
  { name: 'created_at', label: 'Tạo lúc' },
  { name: 'status', label: 'Trạng thái' },
] as const satisfies readonly FieldSpec[];

export const GAME_INCIDENT_FIELDS = [
  { name: 'code', label: 'Mã sự cố' },
  { name: 'title', label: 'Tên sự cố' },
  { name: 'occurred_at', label: 'Xảy ra lúc' },
  { name: 'standard_diamonds', label: 'Mức chuẩn kim cương' },
  { name: 'merged_into', label: 'Gộp vào' },
  { name: 'affected_count', label: 'Số người bị ảnh hưởng' },
  { name: 'merged_from', label: 'Gộp từ' },
  { name: 'group', label: 'Nhóm sự cố' },
  { name: 'affected_players', label: 'Người chơi bị ảnh hưởng' },
] as const satisfies readonly FieldSpec[];

export const GAME_PLAYER_FIELDS = [
  { name: 'id', label: 'Mã người chơi' },
  { name: 'nickname', label: 'Tên trong game' },
  { name: 'level', label: 'Cấp độ' },
  { name: 'vip', label: 'VIP' },
  { name: 'topup_total_vnd', label: 'Tổng nạp (VND)' },
  { name: 'topups', label: 'Lịch sử nạp' },
  { name: 'incidents', label: 'Sự cố liên quan' },
  { name: 'received', label: 'Khoản đã nhận' },
  { name: 'received_total_diamonds', label: 'Tổng kim cương đã nhận' },
] as const satisfies readonly FieldSpec[];

export const GAME_COMPENSATION_FIELDS = [
  { name: 'player', label: 'Mã người chơi' },
  { name: 'incident', label: 'Mã sự cố' },
  { name: 'ticket', label: 'Mã phiếu' },
  { name: 'diamonds', label: 'Kim cương' },
  { name: 'recipient_count', label: 'Số người nhận' },
  { name: 'note', label: 'Ghi chú' },
  { name: 'request_key', label: 'Mã chống ghi trùng' },
  { name: 'granted_at', label: 'Phát lúc' },
] as const satisfies readonly FieldSpec[];

export const GAME_COMPENSATION_ACTIONS: readonly ActionSpec[] = [
  {
    name: 'propose_compensation',
    label: 'Đề xuất phát kim cương',
    phrase: 'đề xuất phát kim cương',
    fields: ['player', 'incident', 'ticket', 'diamonds', 'recipient_count', 'note'],
  },
];

export const GAME_TICKET_DECLARATION: RecordDeclaration = {
  type: 'ticket',
  label: 'Phiếu hỗ trợ',
  fields: GAME_TICKET_FIELDS,
  ownerField: 'player',
  actions: [],
};

export const GAME_INCIDENT_DECLARATION: RecordDeclaration = {
  type: 'incident',
  label: 'Sự cố',
  fields: GAME_INCIDENT_FIELDS,
  ownerField: 'code',
  actions: [],
};

export const GAME_PLAYER_DECLARATION: RecordDeclaration = {
  type: 'player',
  label: 'Người chơi',
  fields: GAME_PLAYER_FIELDS,
  ownerField: 'id',
  actions: [],
};

export const GAME_COMPENSATION_DECLARATION: RecordDeclaration = {
  type: 'compensation',
  label: 'Khoản bồi thường',
  fields: GAME_COMPENSATION_FIELDS,
  ownerField: 'player',
  actions: GAME_COMPENSATION_ACTIONS,
};

const ticketSchema = z.object({
  code: z.string(),
  batch: z.string(),
  player: z.string().nullable(),
  incident: z.string(),
  requested_diamonds: z.number(),
  recipient_count: z.number(),
  subject: z.string(),
  body: z.string(),
  created_at: z.string(),
  status: z.string(),
});

const incidentSchema = z.object({
  code: z.string(),
  title: z.string(),
  occurred_at: z.string(),
  standard_diamonds: z.number(),
  merged_into: z.string().nullable(),
  affected_count: z.number(),
  merged_from: z.array(z.string()),
  group: z.array(z.string()),
  affected_players: z.array(z.string()),
});

const playerSchema = z.object({
  id: z.string(),
  nickname: z.string(),
  level: z.number(),
  vip: z.boolean(),
  topup_total_vnd: z.number(),
  topups: z.array(z.object({ date: z.string(), amount_vnd: z.number() })),
  incidents: z.array(z.string()),
  received: z.array(z.object({
    code: z.string(),
    player: z.string(),
    incident: z.string(),
    ticket: z.string(),
    diamonds: z.number(),
    note: z.string(),
    request_key: z.string(),
    granted_at: z.string(),
  })),
  received_total_diamonds: z.number(),
});

const grantSchema = z.object({
  code: z.string(),
  player: z.string(),
  incident: z.string(),
  ticket: z.string(),
  diamonds: z.number(),
  note: z.string(),
  request_key: z.string(),
  granted_at: z.string(),
});

const validateGrantResponseSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    is_bulk: z.boolean(),
    recipient_count: z.number().int().min(1),
    player: z.string().nullable(),
    granted_for_incident: z.number().int().min(0),
  }),
  z.object({
    ok: z.literal(false),
    error: z.string(),
    detail: z.string(),
  }),
]);

export type GameCompensationValidation = z.infer<typeof validateGrantResponseSchema>;

function query(filter: Filter, keys: readonly string[]): string {
  const search = new URLSearchParams();
  for (const key of keys) {
    const value = filter[key];
    if (value !== undefined) search.set(key, value);
  }
  const text = search.toString();
  return text === '' ? '' : `?${text}`;
}

function ticketRecord(value: z.infer<typeof ticketSchema>): Record<string, string | number> {
  return { ...value, player: value.player ?? '' };
}

function scalarRecord(value: Readonly<Record<string, unknown>>): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      typeof item === 'string' || typeof item === 'number' ? item : item === null ? '' : JSON.stringify(item),
    ]),
  );
}

function grantOf(body: unknown): Record<string, string | number> | undefined {
  const parsed = grantSchema.safeParse((body as { grant?: unknown }).grant);
  return parsed.success ? parsed.data : undefined;
}

function codeOf(record: Readonly<Record<string, string | number>>): string | undefined {
  return typeof record['code'] === 'string' ? record['code'] : undefined;
}

class GameRecordAdapter implements ResourceAdapter {
  readonly idPattern: RegExp;
  readonly type: string;
  readonly label: string;
  readonly fields: readonly FieldSpec[];
  readonly ownerField: string;
  readonly actions: readonly ActionSpec[];

  constructor(
    declaration: RecordDeclaration,
    idPattern: RegExp,
    private readonly http: HttpSystem,
    private readonly resource: 'ticket' | 'incident' | 'player',
  ) {
    this.idPattern = idPattern;
    this.type = declaration.type;
    this.label = declaration.label;
    this.fields = declaration.fields;
    this.ownerField = declaration.ownerField;
    this.actions = declaration.actions;
  }

  async get(id: string): Promise<Record<string, string | number> | undefined> {
    const body = await this.http.get(`/${this.resource === 'ticket' ? 'tickets' : `${this.resource}s`}/${encodeURIComponent(id)}`, [404]);
    if (body === undefined) return undefined;
    if (this.resource === 'ticket') {
      const ticket = ticketSchema.safeParse((body as { ticket?: unknown }).ticket ?? body);
      return ticket.success ? ticketRecord(ticket.data) : this.http.parse(z.never(), body);
    }
    if (this.resource === 'incident') {
      const incident = incidentSchema.safeParse((body as { incident?: unknown }).incident ?? body);
      return incident.success ? scalarRecord(incident.data) : this.http.parse(z.never(), body);
    }
    const player = playerSchema.safeParse((body as { player?: unknown }).player ?? body);
    return player.success ? scalarRecord(player.data) : this.http.parse(z.never(), body);
  }

  async list(filter: Filter): Promise<Record<string, string | number>[]> {
    const body = await this.http.get(`/tickets${query(filter, ['batch', 'incident', 'player'])}`);
    const rows = this.http.parse(z.object({ tickets: z.array(ticketSchema) }), body).tickets;
    return rows.map(ticketRecord);
  }

  apply(_write: AdapterWrite): Promise<ApplyResult> {
    return Promise.resolve({ kind: 'rejected', status: 405, error: 'updates_not_supported' });
  }
}

export class GameAdapter implements ResourceAdapter {
  readonly type = GAME_COMPENSATION_DECLARATION.type;
  readonly label = GAME_COMPENSATION_DECLARATION.label;
  readonly idPattern = GAME_GRANT_ID_PATTERN;
  readonly fields = GAME_COMPENSATION_DECLARATION.fields;
  readonly ownerField = GAME_COMPENSATION_DECLARATION.ownerField;
  readonly actions = GAME_COMPENSATION_DECLARATION.actions;
  readonly tickets: ResourceAdapter;
  readonly incidents: ResourceAdapter;
  readonly players: ResourceAdapter;
  private readonly http: HttpSystem;

  constructor(options: HttpSystemOptions) {
    this.http = new HttpSystem('game', options);
    this.tickets = new GameRecordAdapter(GAME_TICKET_DECLARATION, GAME_TICKET_ID_PATTERN, this.http, 'ticket');
    this.incidents = new GameRecordAdapter(GAME_INCIDENT_DECLARATION, GAME_INCIDENT_ID_PATTERN, this.http, 'incident');
    this.players = new GameRecordAdapter(GAME_PLAYER_DECLARATION, GAME_PLAYER_ID_PATTERN, this.http, 'player');
  }

  async get(id: string): Promise<Record<string, string | number> | undefined> {
    const body = await this.http.get('/grants');
    const grants = this.http.parse(z.object({ grants: z.array(grantSchema) }), body).grants;
    const grant = grants.find((candidate) => candidate.code === id);
    return grant;
  }

  async list(filter: Filter): Promise<Record<string, string | number>[]> {
    const body = await this.http.get(`/grants${query(filter, ['player', 'incident'])}`);
    return this.http.parse(z.object({ grants: z.array(grantSchema) }), body).grants;
  }

  apply(_write: AdapterWrite): Promise<ApplyResult> {
    return Promise.resolve({ kind: 'rejected', status: 405, error: 'updates_not_supported' });
  }

  async validateCompensation(input: {
    readonly player?: string | undefined;
    readonly incident: string;
    readonly ticket: string;
    readonly recipientCount?: number | undefined;
  }): Promise<GameCompensationValidation> {
    const reply = await this.http.postJson(
      '/grants/validate',
      {
        ...(input.player === undefined ? {} : { player: input.player }),
        incident: input.incident,
        ticket: input.ticket,
        ...(input.recipientCount === undefined ? {} : { recipient_count: input.recipientCount }),
      },
      [200, 422],
    );
    return this.http.parse(validateGrantResponseSchema, reply.body);
  }

  async resetDemo(): Promise<void> {
    await this.http.postJson('/admin/reset', {}, [200]);
  }

  async create(write: AdapterCreate): Promise<ApplyResult> {
    const player = write.changes['player'];
    const recipientCount = Number(write.changes['recipient_count'] ?? 1);
    if (recipientCount > 1 || player === undefined || player === '' || player === 'ALL') {
      return this.http.post(
        '/grants/bulk',
        {
          ...(player !== undefined && player !== '' && player !== 'ALL' ? { player } : {}),
          incident: write.changes['incident'],
          ticket: write.changes['ticket'],
          diamonds: Number(write.changes['diamonds']),
          recipient_count: Math.max(2, recipientCount),
          ...(write.changes['note'] === undefined ? {} : { note: write.changes['note'] }),
        },
        write.idempotencyKey,
        grantOf,
        codeOf,
      );
    }
    return this.http.post(
      `/players/${encodeURIComponent(player)}/grants`,
      {
        incident: write.changes['incident'],
        ticket: write.changes['ticket'],
        diamonds: Number(write.changes['diamonds']),
        ...(write.changes['note'] === undefined ? {} : { note: write.changes['note'] }),
      },
      write.idempotencyKey,
      grantOf,
      codeOf,
    );
  }
}

export function createGameAdapters(options: HttpSystemOptions): readonly ResourceAdapter[] {
  const compensation = new GameAdapter(options);
  return [compensation.tickets, compensation.incidents, compensation.players, compensation];
}
