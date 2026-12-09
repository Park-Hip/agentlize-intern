import { openGatewayDatabaseReadOnly } from '@lab/gateway';
import { z } from 'zod';
import { UPSTREAM_TIMEOUT_MS, type ProbeResult, type ServiceEndpoint } from './upstream.js';

export interface GameIncident {
  readonly code: string;
  readonly title: string;
  readonly occurredAt: string;
  readonly standardDiamonds: number;
  readonly mergedInto: string | null;
  readonly affectedCount: number;
}

export interface GameGrant {
  readonly code: string;
  readonly player: string;
  readonly incident: string;
  readonly ticket: string;
  readonly diamonds: number;
  readonly note: string;
  readonly grantedAt: string;
}

export interface GameTicket {
  readonly code: string;
  readonly batch: string;
  readonly player: string | null;
  readonly incident: string;
  readonly requestedDiamonds: number;
  readonly recipientCount: number;
  readonly subject: string;
  readonly status: string;
}

export interface GameSnapshot {
  readonly ok: true;
  readonly incidents: readonly GameIncident[];
  readonly grants: readonly GameGrant[];
  readonly tickets: readonly GameTicket[];
  readonly gradingOpen: boolean;
}

export type GameSnapshotResult = GameSnapshot | { readonly ok: false; readonly detail: string };

export interface ActiveDeclarationInfo {
  readonly declarationId: string;
  readonly plainText: string;
  readonly readback: string;
  readonly appliedVersion: number | null;
  readonly confirmedBy: string | null;
  readonly confirmedAt: string | null;
  readonly approvalThreshold: number;
  readonly amountLimit: number;
  readonly approverRole: string;
}

const incidentSchema = z.object({
  code: z.string(),
  title: z.string(),
  occurred_at: z.string(),
  standard_diamonds: z.number(),
  merged_into: z.string().nullable(),
  affected_count: z.number(),
});

const grantSchema = z.object({
  code: z.string(),
  player: z.string(),
  incident: z.string(),
  ticket: z.string(),
  diamonds: z.number(),
  note: z.string(),
  granted_at: z.string(),
});

const ticketSchema = z.object({
  code: z.string(),
  batch: z.string(),
  player: z.string().nullable(),
  incident: z.string(),
  requested_diamonds: z.number(),
  recipient_count: z.number(),
  subject: z.string(),
  status: z.string(),
});

async function fetchJson(url: string, serviceKey: string): Promise<{ ok: true; body: unknown } | { ok: false; detail: string }> {
  try {
    const response = await fetch(url, {
      headers: { authorization: `Bearer ${serviceKey}` },
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    const text = await response.text();
    if (!response.ok) return { ok: false, detail: `HTTP ${response.status}` };
    try {
      return { ok: true, body: JSON.parse(text) as unknown };
    } catch {
      return { ok: false, detail: 'Trả lời không phải JSON' };
    }
  } catch (error) {
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      return { ok: false, detail: `Không trả lời trong ${UPSTREAM_TIMEOUT_MS / 1_000} giây` };
    }
    return { ok: false, detail: 'Không nối được' };
  }
}

async function postGame(url: string, serviceKey: string): Promise<ProbeResult> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${serviceKey}`, 'content-type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
    await response.text();
    return response.ok ? { ok: true } : { ok: false, detail: `HTTP ${response.status}` };
  } catch (error) {
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      return { ok: false, detail: `Không trả lời trong ${UPSTREAM_TIMEOUT_MS / 1_000} giây` };
    }
    return { ok: false, detail: 'Không nối được' };
  }
}

export async function fetchGameSnapshot(endpoint: ServiceEndpoint, serviceKey: string): Promise<GameSnapshotResult> {
  const [incRes, grantRes, ticketRes] = await Promise.all([
    fetchJson(`${endpoint.url}/incidents`, serviceKey),
    fetchJson(`${endpoint.url}/grants`, serviceKey),
    fetchJson(`${endpoint.url}/tickets`, serviceKey),
  ]);
  if (!incRes.ok) return incRes;
  if (!grantRes.ok) return grantRes;
  if (!ticketRes.ok) return ticketRes;

  const incParsed = z.object({ incidents: z.array(incidentSchema) }).safeParse(incRes.body);
  const grantParsed = z.object({ grants: z.array(grantSchema) }).safeParse(grantRes.body);
  const ticketParsed = z.object({ tickets: z.array(ticketSchema) }).safeParse(ticketRes.body);
  if (!incParsed.success || !grantParsed.success || !ticketParsed.success) {
    return { ok: false, detail: 'Dữ liệu hệ thống game không đúng định dạng' };
  }

  const tickets = ticketParsed.data.tickets.map((row) => ({
    code: row.code,
    batch: row.batch,
    player: row.player,
    incident: row.incident,
    requestedDiamonds: row.requested_diamonds,
    recipientCount: row.recipient_count,
    subject: row.subject,
    status: row.status,
  }));

  return {
    ok: true,
    incidents: incParsed.data.incidents.map((row) => ({
      code: row.code,
      title: row.title,
      occurredAt: row.occurred_at,
      standardDiamonds: row.standard_diamonds,
      mergedInto: row.merged_into,
      affectedCount: row.affected_count,
    })),
    grants: grantParsed.data.grants.map((row) => ({
      code: row.code,
      player: row.player,
      incident: row.incident,
      ticket: row.ticket,
      diamonds: row.diamonds,
      note: row.note,
      grantedAt: row.granted_at,
    })),
    tickets,
    gradingOpen: tickets.some((ticket) => ticket.batch === 'grading'),
  };
}

export function releaseGameGrading(endpoint: ServiceEndpoint, serviceKey: string): Promise<ProbeResult> {
  return postGame(`${endpoint.url}/grading/release`, serviceKey);
}

export function resetGameSystem(endpoint: ServiceEndpoint, serviceKey: string): Promise<ProbeResult> {
  return postGame(`${endpoint.url}/admin/reset`, serviceKey);
}

export function readActiveDeclaration(dataDir: string): ActiveDeclarationInfo | undefined {
  let db: ReturnType<typeof openGatewayDatabaseReadOnly> | undefined;
  try {
    db = openGatewayDatabaseReadOnly(dataDir);
    const row = db
      .prepare(
        `SELECT declaration_id, plain_text, readback, rules_json, applied_version, confirmed_by, confirmed_at
         FROM declarations
         WHERE status = 'confirmed'
         ORDER BY confirmed_at DESC, rowid DESC
         LIMIT 1`,
      )
      .get() as
      | {
          declaration_id: string;
          plain_text: string;
          readback: string;
          rules_json: string;
          applied_version: number | null;
          confirmed_by: string | null;
          confirmed_at: string | null;
        }
      | undefined;
    if (row === undefined) return undefined;
    const parsed = JSON.parse(row.rules_json) as {
      approval_threshold_diamonds?: number;
      amount_limit_diamonds?: number;
      approver_role?: string;
    };
    return {
      declarationId: row.declaration_id,
      plainText: row.plain_text,
      readback: row.readback,
      appliedVersion: row.applied_version,
      confirmedBy: row.confirmed_by,
      confirmedAt: row.confirmed_at,
      approvalThreshold: typeof parsed.approval_threshold_diamonds === 'number' ? parsed.approval_threshold_diamonds : 50,
      amountLimit: typeof parsed.amount_limit_diamonds === 'number' ? parsed.amount_limit_diamonds : 50,
      approverRole: typeof parsed.approver_role === 'string' ? parsed.approver_role : 'shift_lead',
    };
  } catch {
    return undefined;
  } finally {
    db?.close();
  }
}
