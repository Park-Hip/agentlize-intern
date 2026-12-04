import { z } from 'zod';
import { GAME_TICKET_ID_PATTERN } from '../adapters/index.js';
import {
  EXPERT_GRADE_DECISIONS,
  GRADING_RUN_ID_PATTERN,
  INTERVENTION_CODES,
  type ExpertGradeDecision,
  type InterventionCode,
} from './types.js';

export const MAX_GRADING_NOTE_LENGTH = 500;
export const MAX_INTERVENTION_NOTE_LENGTH = 1_000;
export const MAX_SESSION_CONTEXT_LENGTH = 120;
export const MAX_INTERVENTION_LIST_LIMIT = 200;
export const DEFAULT_INTERVENTION_LIST_LIMIT = 100;

function jsonSchemaOf(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _ignored, ...rest } = z.toJSONSchema(schema) as Record<string, unknown>;
  return rest;
}

const startGradingRunPublicSchema = z.strictObject({
  note: z.string().trim().max(MAX_GRADING_NOTE_LENGTH).optional(),
});

const closeGradingRunPublicSchema = z.strictObject({
  grading_run_id: z.string().trim().regex(GRADING_RUN_ID_PATTERN).optional(),
});

const recordExpertGradePublicSchema = z.strictObject({
  grading_run_id: z.string().trim().regex(GRADING_RUN_ID_PATTERN).optional(),
  ticket_id: z.string().trim().regex(GAME_TICKET_ID_PATTERN),
  decision: z.enum(EXPERT_GRADE_DECISIONS),
  diamonds: z.number().int().min(0).max(100_000).optional(),
  note: z.string().trim().max(MAX_GRADING_NOTE_LENGTH).optional(),
});

const revealGradingTicketPublicSchema = z.strictObject({
  grading_run_id: z.string().trim().regex(GRADING_RUN_ID_PATTERN).optional(),
  ticket_id: z.string().trim().regex(GAME_TICKET_ID_PATTERN),
});

const getGradingRunPublicSchema = z.strictObject({
  grading_run_id: z.string().trim().regex(GRADING_RUN_ID_PATTERN).optional(),
});

const logInterventionPublicSchema = z.strictObject({
  code: z.enum(INTERVENTION_CODES),
  ticket_id: z.string().trim().regex(GAME_TICKET_ID_PATTERN),
  grading_run_id: z.string().trim().regex(GRADING_RUN_ID_PATTERN).optional(),
  session_context: z.string().trim().min(1).max(MAX_SESSION_CONTEXT_LENGTH).optional(),
  note: z.string().trim().min(1).max(MAX_INTERVENTION_NOTE_LENGTH),
});

const listInterventionsPublicSchema = z.strictObject({
  grading_run_id: z.string().trim().regex(GRADING_RUN_ID_PATTERN).optional(),
  code: z.enum(INTERVENTION_CODES).optional(),
  ticket_id: z.string().trim().regex(GAME_TICKET_ID_PATTERN).optional(),
  limit: z.number().int().min(1).max(MAX_INTERVENTION_LIST_LIMIT).optional(),
});

export const startGradingRunInputSchema = z.unknown().meta(jsonSchemaOf(startGradingRunPublicSchema));
export const closeGradingRunInputSchema = z.unknown().meta(jsonSchemaOf(closeGradingRunPublicSchema));
export const recordExpertGradeInputSchema = z.unknown().meta(jsonSchemaOf(recordExpertGradePublicSchema));
export const revealGradingTicketInputSchema = z.unknown().meta(jsonSchemaOf(revealGradingTicketPublicSchema));
export const getGradingRunInputSchema = z.unknown().meta(jsonSchemaOf(getGradingRunPublicSchema));
export const logInterventionInputSchema = z.unknown().meta(jsonSchemaOf(logInterventionPublicSchema));
export const listInterventionsInputSchema = z.unknown().meta(jsonSchemaOf(listInterventionsPublicSchema));

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unknownKeyReason(raw: Record<string, unknown>, allowed: ReadonlySet<string>): string | null {
  for (const key of Object.keys(raw)) {
    if (!allowed.has(key)) {
      return `Không nhận tham số "${key}"; chỉ nhận: ${[...allowed].join(', ')}.`;
    }
  }
  return null;
}

function parseOptionalRunId(
  value: unknown,
): { readonly ok: true; readonly gradingRunId: string | undefined } | { readonly ok: false; readonly reason: string } {
  if (value === undefined) return { ok: true, gradingRunId: undefined };
  if (typeof value !== 'string') {
    return { ok: false, reason: 'Mã lượt chấm thử (grading_run_id) phải là chuỗi dạng ct-<16 ký tự hex>.' };
  }
  const trimmed = value.trim();
  if (!GRADING_RUN_ID_PATTERN.test(trimmed)) {
    return {
      ok: false,
      reason: `Mã lượt chấm thử "${trimmed}" sai định dạng; phải có dạng ct-<16 ký tự hex>.`,
    };
  }
  return { ok: true, gradingRunId: trimmed };
}

function parseTicketId(
  value: unknown,
): { readonly ok: true; readonly ticketId: string } | { readonly ok: false; readonly reason: string } {
  if (typeof value !== 'string') {
    return { ok: false, reason: 'Mã phiếu (ticket_id) là bắt buộc và phải có dạng T-xxxx (ví dụ T-3001).' };
  }
  const trimmed = value.trim();
  if (!GAME_TICKET_ID_PATTERN.test(trimmed)) {
    return {
      ok: false,
      reason: `Mã phiếu "${trimmed}" không hợp lệ; phải có dạng T-xxxx (ví dụ T-3001).`,
    };
  }
  return { ok: true, ticketId: trimmed };
}

export function isInterventionCode(value: string): value is InterventionCode {
  return (INTERVENTION_CODES as readonly string[]).includes(value);
}

export function isExpertGradeDecision(value: string): value is ExpertGradeDecision {
  return (EXPERT_GRADE_DECISIONS as readonly string[]).includes(value);
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: string; readonly ruleId: string };

export function validateStartGradingRunInput(
  raw: unknown,
): ValidationResult<{ readonly note: string | null }> {
  if (!isPlainObject(raw)) {
    return { ok: false, reason: 'Tham số mở lượt chấm thử phải là một đối tượng JSON.', ruleId: 'GRADING.INVALID_INPUT' };
  }
  const extra = unknownKeyReason(raw, new Set(['note']));
  if (extra !== null) return { ok: false, reason: extra, ruleId: 'GRADING.INVALID_INPUT' };
  const noteRaw = raw['note'];
  if (noteRaw === undefined) return { ok: true, value: { note: null } };
  if (typeof noteRaw !== 'string') {
    return { ok: false, reason: 'Ghi chú lượt chấm thử (note) phải là chuỗi văn bản.', ruleId: 'GRADING.INVALID_INPUT' };
  }
  const trimmed = noteRaw.trim();
  if (trimmed.length > MAX_GRADING_NOTE_LENGTH) {
    return {
      ok: false,
      reason: `Ghi chú lượt chấm thử dài tối đa ${MAX_GRADING_NOTE_LENGTH} ký tự.`,
      ruleId: 'GRADING.INVALID_INPUT',
    };
  }
  return { ok: true, value: { note: trimmed === '' ? null : trimmed } };
}

export function validateCloseGradingRunInput(
  raw: unknown,
): ValidationResult<{ readonly gradingRunId: string | undefined }> {
  if (!isPlainObject(raw)) {
    return { ok: false, reason: 'Tham số đóng lượt chấm thử phải là một đối tượng JSON.', ruleId: 'GRADING.INVALID_INPUT' };
  }
  const extra = unknownKeyReason(raw, new Set(['grading_run_id']));
  if (extra !== null) return { ok: false, reason: extra, ruleId: 'GRADING.INVALID_INPUT' };
  const parsed = parseOptionalRunId(raw['grading_run_id']);
  if (!parsed.ok) return { ok: false, reason: parsed.reason, ruleId: 'GRADING.INVALID_INPUT' };
  return { ok: true, value: { gradingRunId: parsed.gradingRunId } };
}

export function validateGetGradingRunInput(
  raw: unknown,
): ValidationResult<{ readonly gradingRunId: string | undefined }> {
  if (!isPlainObject(raw)) {
    return { ok: false, reason: 'Tham số đọc lượt chấm thử phải là một đối tượng JSON.', ruleId: 'GRADING.INVALID_INPUT' };
  }
  const extra = unknownKeyReason(raw, new Set(['grading_run_id']));
  if (extra !== null) return { ok: false, reason: extra, ruleId: 'GRADING.INVALID_INPUT' };
  const parsed = parseOptionalRunId(raw['grading_run_id']);
  if (!parsed.ok) return { ok: false, reason: parsed.reason, ruleId: 'GRADING.INVALID_INPUT' };
  return { ok: true, value: { gradingRunId: parsed.gradingRunId } };
}

export function validateRevealGradingTicketInput(
  raw: unknown,
): ValidationResult<{ readonly gradingRunId: string | undefined; readonly ticketId: string }> {
  if (!isPlainObject(raw)) {
    return { ok: false, reason: 'Tham số mở đề xuất phiếu chấm thử phải là một đối tượng JSON.', ruleId: 'GRADING.INVALID_INPUT' };
  }
  const extra = unknownKeyReason(raw, new Set(['grading_run_id', 'ticket_id']));
  if (extra !== null) return { ok: false, reason: extra, ruleId: 'GRADING.INVALID_INPUT' };
  const runParsed = parseOptionalRunId(raw['grading_run_id']);
  if (!runParsed.ok) return { ok: false, reason: runParsed.reason, ruleId: 'GRADING.INVALID_INPUT' };
  const ticketParsed = parseTicketId(raw['ticket_id']);
  if (!ticketParsed.ok) return { ok: false, reason: ticketParsed.reason, ruleId: 'GRADING.INVALID_INPUT' };
  return { ok: true, value: { gradingRunId: runParsed.gradingRunId, ticketId: ticketParsed.ticketId } };
}

export function validateRecordExpertGradeInput(
  raw: unknown,
): ValidationResult<{
  readonly gradingRunId: string | undefined;
  readonly ticketId: string;
  readonly decision: ExpertGradeDecision;
  readonly diamonds: number | null;
  readonly note: string | null;
}> {
  if (!isPlainObject(raw)) {
    return { ok: false, reason: 'Tham số chấm điểm của chuyên gia phải là một đối tượng JSON.', ruleId: 'GRADING.INVALID_INPUT' };
  }
  const extra = unknownKeyReason(raw, new Set(['grading_run_id', 'ticket_id', 'decision', 'diamonds', 'note']));
  if (extra !== null) return { ok: false, reason: extra, ruleId: 'GRADING.INVALID_INPUT' };

  const runParsed = parseOptionalRunId(raw['grading_run_id']);
  if (!runParsed.ok) return { ok: false, reason: runParsed.reason, ruleId: 'GRADING.INVALID_INPUT' };

  const ticketParsed = parseTicketId(raw['ticket_id']);
  if (!ticketParsed.ok) return { ok: false, reason: ticketParsed.reason, ruleId: 'GRADING.INVALID_INPUT' };

  const decisionRaw = raw['decision'];
  if (typeof decisionRaw !== 'string' || !isExpertGradeDecision(decisionRaw.trim())) {
    const shown = typeof decisionRaw === 'string' ? decisionRaw : String(decisionRaw ?? '');
    return {
      ok: false,
      reason: `Kết quả chấm "${shown}" không hợp lệ. Chỉ nhận một trong bốn mức: ${EXPERT_GRADE_DECISIONS.join(', ')}.`,
      ruleId: 'GRADING.INVALID_DECISION',
    };
  }
  const decision = decisionRaw.trim() as ExpertGradeDecision;

  let diamonds: number | null = null;
  if (raw['diamonds'] !== undefined) {
    const diamondsRaw = raw['diamonds'];
    if (typeof diamondsRaw !== 'number' || !Number.isInteger(diamondsRaw) || diamondsRaw < 0 || diamondsRaw > 100_000) {
      return {
        ok: false,
        reason: 'Số kim cương chấm mẫu (diamonds) phải là số nguyên từ 0 đến 100000.',
        ruleId: 'GRADING.INVALID_INPUT',
      };
    }
    diamonds = diamondsRaw;
  }

  let note: string | null = null;
  if (raw['note'] !== undefined) {
    const noteRaw = raw['note'];
    if (typeof noteRaw !== 'string') {
      return { ok: false, reason: 'Ghi chú của chuyên gia (note) phải là chuỗi văn bản.', ruleId: 'GRADING.INVALID_INPUT' };
    }
    const trimmed = noteRaw.trim();
    if (trimmed.length > MAX_GRADING_NOTE_LENGTH) {
      return {
        ok: false,
        reason: `Ghi chú của chuyên gia dài tối đa ${MAX_GRADING_NOTE_LENGTH} ký tự.`,
        ruleId: 'GRADING.INVALID_INPUT',
      };
    }
    note = trimmed === '' ? null : trimmed;
  }

  return {
    ok: true,
    value: {
      gradingRunId: runParsed.gradingRunId,
      ticketId: ticketParsed.ticketId,
      decision,
      diamonds,
      note,
    },
  };
}

export function validateLogInterventionInput(
  raw: unknown,
): ValidationResult<{
  readonly code: InterventionCode;
  readonly ticketId: string;
  readonly gradingRunId: string | undefined;
  readonly sessionContext: string | null;
  readonly note: string;
}> {
  if (!isPlainObject(raw)) {
    return { ok: false, reason: 'Tham số ghi nhật ký can thiệp phải là một đối tượng JSON.', ruleId: 'INTERVENTION.INVALID_INPUT' };
  }
  const extra = unknownKeyReason(raw, new Set(['code', 'ticket_id', 'grading_run_id', 'session_context', 'note']));
  if (extra !== null) return { ok: false, reason: extra, ruleId: 'INTERVENTION.INVALID_INPUT' };

  const codeRaw = raw['code'];
  if (typeof codeRaw !== 'string' || !isInterventionCode(codeRaw.trim())) {
    const shown = typeof codeRaw === 'string' ? codeRaw : String(codeRaw ?? '');
    return {
      ok: false,
      reason: `Mã can thiệp "${shown}" nằm ngoài danh sách cho phép. Chỉ nhận đúng một trong chín mã của khung đóng gói: ${INTERVENTION_CODES.join(', ')}.`,
      ruleId: 'INTERVENTION.INVALID_CODE',
    };
  }
  const code = codeRaw.trim() as InterventionCode;

  const ticketParsed = parseTicketId(raw['ticket_id']);
  if (!ticketParsed.ok) return { ok: false, reason: ticketParsed.reason, ruleId: 'INTERVENTION.INVALID_INPUT' };

  const runParsed = parseOptionalRunId(raw['grading_run_id']);
  if (!runParsed.ok) return { ok: false, reason: runParsed.reason, ruleId: 'INTERVENTION.INVALID_INPUT' };

  let sessionContext: string | null = null;
  if (raw['session_context'] !== undefined) {
    const ctxRaw = raw['session_context'];
    if (typeof ctxRaw !== 'string') {
      return {
        ok: false,
        reason: 'Ngữ cảnh phiên (session_context) phải là chuỗi văn bản.',
        ruleId: 'INTERVENTION.INVALID_INPUT',
      };
    }
    const trimmed = ctxRaw.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_SESSION_CONTEXT_LENGTH) {
      return {
        ok: false,
        reason: `Ngữ cảnh phiên (session_context) không được để trống và dài tối đa ${MAX_SESSION_CONTEXT_LENGTH} ký tự.`,
        ruleId: 'INTERVENTION.INVALID_INPUT',
      };
    }
    sessionContext = trimmed;
  }

  const noteRaw = raw['note'];
  if (typeof noteRaw !== 'string') {
    return { ok: false, reason: 'Ghi chú can thiệp (note) là bắt buộc để ghi lại nguyên nhân.', ruleId: 'INTERVENTION.INVALID_INPUT' };
  }
  const note = noteRaw.trim();
  if (note.length === 0 || note.length > MAX_INTERVENTION_NOTE_LENGTH) {
    return {
      ok: false,
      reason: `Ghi chú can thiệp (note) không được để trống và dài tối đa ${MAX_INTERVENTION_NOTE_LENGTH} ký tự.`,
      ruleId: 'INTERVENTION.INVALID_INPUT',
    };
  }

  return {
    ok: true,
    value: {
      code,
      ticketId: ticketParsed.ticketId,
      gradingRunId: runParsed.gradingRunId,
      sessionContext,
      note,
    },
  };
}

export function validateListInterventionsInput(
  raw: unknown,
): ValidationResult<{
  readonly gradingRunId: string | undefined;
  readonly code: InterventionCode | undefined;
  readonly ticketId: string | undefined;
  readonly limit: number;
}> {
  if (!isPlainObject(raw)) {
    return { ok: false, reason: 'Tham số đọc nhật ký can thiệp phải là một đối tượng JSON.', ruleId: 'INTERVENTION.INVALID_INPUT' };
  }
  const extra = unknownKeyReason(raw, new Set(['grading_run_id', 'code', 'ticket_id', 'limit']));
  if (extra !== null) return { ok: false, reason: extra, ruleId: 'INTERVENTION.INVALID_INPUT' };

  const runParsed = parseOptionalRunId(raw['grading_run_id']);
  if (!runParsed.ok) return { ok: false, reason: runParsed.reason, ruleId: 'INTERVENTION.INVALID_INPUT' };

  let code: InterventionCode | undefined;
  if (raw['code'] !== undefined) {
    const codeRaw = raw['code'];
    if (typeof codeRaw !== 'string' || !isInterventionCode(codeRaw.trim())) {
      const shown = typeof codeRaw === 'string' ? codeRaw : String(codeRaw ?? '');
      return {
        ok: false,
        reason: `Mã lọc can thiệp "${shown}" nằm ngoài danh sách cho phép. Chỉ nhận một trong chín mã: ${INTERVENTION_CODES.join(', ')}.`,
        ruleId: 'INTERVENTION.INVALID_CODE',
      };
    }
    code = codeRaw.trim() as InterventionCode;
  }

  let ticketId: string | undefined;
  if (raw['ticket_id'] !== undefined) {
    const ticketParsed = parseTicketId(raw['ticket_id']);
    if (!ticketParsed.ok) return { ok: false, reason: ticketParsed.reason, ruleId: 'INTERVENTION.INVALID_INPUT' };
    ticketId = ticketParsed.ticketId;
  }

  let limit = DEFAULT_INTERVENTION_LIST_LIMIT;
  if (raw['limit'] !== undefined) {
    const limitRaw = raw['limit'];
    if (
      typeof limitRaw !== 'number' ||
      !Number.isInteger(limitRaw) ||
      limitRaw < 1 ||
      limitRaw > MAX_INTERVENTION_LIST_LIMIT
    ) {
      return {
        ok: false,
        reason: `Giới hạn dòng đọc (limit) phải là số nguyên từ 1 đến ${MAX_INTERVENTION_LIST_LIMIT}.`,
        ruleId: 'INTERVENTION.INVALID_INPUT',
      };
    }
    limit = limitRaw;
  }

  return { ok: true, value: { gradingRunId: runParsed.gradingRunId, code, ticketId, limit } };
}
