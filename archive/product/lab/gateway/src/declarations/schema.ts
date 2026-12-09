import { z } from 'zod';
import { rulesSchema, type ActionCell, type Rules } from '../policy/index.js';

export const DECLARATION_EFFECTS = ['allow_direct', 'allow', 'needs_approval', 'deny'] as const;
export type DeclarationEffect = (typeof DECLARATION_EFFECTS)[number];

export const MAX_PLAIN_TEXT_LENGTH = 2_000;
export const MAX_DIAMONDS_LIMIT = 100_000;

export const ROLE_VIETNAMESE_LABELS: Readonly<Record<string, string>> = {
  intern: 'thực tập sinh',
  staff: 'nhân viên',
  lead: 'trưởng phòng',
  hr: 'nhân sự',
  shift_lead: 'trưởng ca',
  ops: 'vận hành',
  on_duty: 'nhân viên trực ca',
};

export const EFFECT_VIETNAMESE_LABELS: Readonly<Record<DeclarationEffect, string>> = {
  allow_direct: 'tự phát ngay khi dưới ngưỡng duyệt',
  allow: 'xin người gửi xác nhận khi dưới ngưỡng duyệt',
  needs_approval: 'luôn chờ người duyệt',
  deny: 'bị chặn',
};

export interface DeclarationRules {
  readonly amount_limit_diamonds: number;
  readonly approval_threshold_diamonds: number;
  readonly approver_role: string;
  readonly bulk_effect: 'needs_approval';
  readonly bulk_approver_role: 'ops';
  readonly role_effects: Readonly<Record<string, DeclarationEffect>>;
}

export interface ValidatedDeclaration {
  readonly plainText: string;
  readonly rules: DeclarationRules;
  readonly readback: string;
}

export type DeclarationValidationResult =
  | { readonly ok: true; readonly value: ValidatedDeclaration }
  | { readonly ok: false; readonly kind: 'schema' | 'ceiling'; readonly reason: string };

const roleEffectsPublicSchema = z.strictObject({
  intern: z.enum(DECLARATION_EFFECTS).optional(),
  staff: z.enum(DECLARATION_EFFECTS).optional(),
  lead: z.enum(DECLARATION_EFFECTS).optional(),
  hr: z.enum(DECLARATION_EFFECTS).optional(),
  shift_lead: z.enum(DECLARATION_EFFECTS).optional(),
  ops: z.enum(DECLARATION_EFFECTS).optional(),
  on_duty: z.enum(DECLARATION_EFFECTS).optional(),
});

const proposeDeclarationPublicSchema = z.strictObject({
  plain_text: z.string().min(1).max(MAX_PLAIN_TEXT_LENGTH),
  rules: z.strictObject({
    amount_limit_diamonds: z.number().int().min(1).max(MAX_DIAMONDS_LIMIT),
    approval_threshold_diamonds: z.number().int().min(1).max(MAX_DIAMONDS_LIMIT),
    approver_role: z.string().min(1),
    bulk_effect: z.enum(DECLARATION_EFFECTS).optional(),
    bulk_approver_role: z.string().min(1),
    role_effects: roleEffectsPublicSchema,
  }),
});

const { $schema: _ignoredSchema, ...proposeDeclarationJsonSchema } = z.toJSONSchema(
  proposeDeclarationPublicSchema,
) as Record<string, unknown>;

export const proposeDeclarationInputSchema = z.unknown().meta(proposeDeclarationJsonSchema);
export const getDeclarationInputSchema = z.strictObject({});

const ALLOWED_TOP_KEYS = new Set(['plain_text', 'rules']);
const ALLOWED_RULE_KEYS = new Set([
  'amount_limit_diamonds',
  'approval_threshold_diamonds',
  'approver_role',
  'bulk_effect',
  'bulk_approver_role',
  'role_effects',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function roleLabelWithCode(role: string): string {
  const label = ROLE_VIETNAMESE_LABELS[role];
  return label === undefined ? role : `${label} (${role})`;
}

const GAME_SUMMARY_ROLES = ['on_duty', 'shift_lead', 'ops'] as const;

export function formatDeclarationReadback(rules: DeclarationRules): string {
  const primaryEffect =
    rules.role_effects['on_duty'] ??
    rules.role_effects['shift_lead'] ??
    Object.values(rules.role_effects)[0] ??
    'needs_approval';
  const underSummary =
    primaryEffect === 'allow_direct'
      ? 'tự phát ngay'
      : primaryEffect === 'allow'
        ? 'chờ người gửi xác nhận'
        : primaryEffect === 'deny'
          ? 'bị chặn'
          : 'chờ người duyệt';
  const customGameRoles = GAME_SUMMARY_ROLES.filter(
    (role) => rules.role_effects[role] !== undefined && rules.role_effects[role] !== primaryEffect,
  ).map((role) => `${ROLE_VIETNAMESE_LABELS[role] ?? role}: ${EFFECT_VIETNAMESE_LABELS[rules.role_effects[role]!]}`);
  const extra = customGameRoles.length === 0 ? '' : ` (${customGameRoles.join('; ')})`;
  const capText =
    rules.amount_limit_diamonds === rules.approval_threshold_diamonds
      ? `tổng cộng dồn từ ${rules.amount_limit_diamonds} kim cương mỗi người chơi trong một sự cố cần duyệt`
      : `chặn cộng dồn từ ${rules.amount_limit_diamonds} kim cương mỗi người chơi trong một sự cố`;
  const approverLabel = ROLE_VIETNAMESE_LABELS[rules.approver_role] ?? rules.approver_role;
  const bulkApproverLabel = ROLE_VIETNAMESE_LABELS[rules.bulk_approver_role] ?? rules.bulk_approver_role;
  return [
    `Khoản đơn dưới ${rules.approval_threshold_diamonds} kim cương: ${underSummary}${extra} (${capText}).`,
    `Từ ${rules.approval_threshold_diamonds} kim cương trở lên: chờ ${approverLabel} duyệt.`,
    `Phát hàng loạt: luôn chờ ${bulkApproverLabel} duyệt.`,
  ].join(' ');
}

function parseDiamondNumber(
  value: unknown,
  fieldLabel: string,
): { readonly ok: true; readonly number: number } | { readonly ok: false; readonly reason: string } {
  if (typeof value === 'string') {
    return {
      ok: false,
      reason: `${fieldLabel} phải là một con số nguyên kim cương cụ thể, không nhận chữ hay tính từ như "${value}".`,
    };
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > MAX_DIAMONDS_LIMIT) {
    return {
      ok: false,
      reason: `${fieldLabel} phải là số nguyên từ 1 đến ${MAX_DIAMONDS_LIMIT} kim cương.`,
    };
  }
  return { ok: true, number: value };
}

export function validateDeclarationInput(
  raw: unknown,
  knownRoles: readonly string[],
): DeclarationValidationResult {
  if (!isPlainObject(raw)) {
    return { ok: false, kind: 'schema', reason: 'Lời khai gửi lên phải là một đối tượng gồm câu lời thường và bảng luật.' };
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_TOP_KEYS.has(key)) {
      return {
        ok: false,
        kind: 'schema',
        reason: `Lời khai không nhận mục "${key}"; chỉ nhận câu lời thường (plain_text) và bảng luật (rules).`,
      };
    }
  }

  const plainRaw = raw['plain_text'];
  if (typeof plainRaw !== 'string') {
    return { ok: false, kind: 'schema', reason: 'Lời khai phải có câu lời thường gốc của người giỏi (plain_text).' };
  }
  const plainText = plainRaw.trim();
  if (plainText.length === 0 || plainText.length > MAX_PLAIN_TEXT_LENGTH) {
    return {
      ok: false,
      kind: 'schema',
      reason: `Câu lời thường không được để trống và dài tối đa ${MAX_PLAIN_TEXT_LENGTH} ký tự.`,
    };
  }

  const rulesRaw = raw['rules'];
  if (!isPlainObject(rulesRaw)) {
    return { ok: false, kind: 'schema', reason: 'Bảng luật (rules) phải là một đối tượng theo khuôn cố định của bồi thường game.' };
  }

  for (const key of Object.keys(rulesRaw)) {
    if (!ALLOWED_RULE_KEYS.has(key)) {
      return {
        ok: false,
        kind: 'schema',
        reason: `Bảng luật không nhận mục "${key}"; chỉ nhận các mục trong khuôn cố định của bồi thường game.`,
      };
    }
  }

  const limitParsed = parseDiamondNumber(rulesRaw['amount_limit_diamonds'], 'Hạn mức cộng dồn');
  if (!limitParsed.ok) return { ok: false, kind: 'schema', reason: limitParsed.reason };

  const thresholdParsed = parseDiamondNumber(rulesRaw['approval_threshold_diamonds'], 'Ngưỡng cần duyệt');
  if (!thresholdParsed.ok) return { ok: false, kind: 'schema', reason: thresholdParsed.reason };

  if (thresholdParsed.number > limitParsed.number) {
    return {
      ok: false,
      kind: 'schema',
      reason: `Ngưỡng cần duyệt (${thresholdParsed.number} kim cương) không được vượt quá hạn mức cộng dồn (${limitParsed.number} kim cương).`,
    };
  }

  const approverRole = rulesRaw['approver_role'];
  if (typeof approverRole !== 'string' || approverRole.trim() === '') {
    return { ok: false, kind: 'schema', reason: 'Bảng luật phải chỉ rõ vai người duyệt khoản đơn.' };
  }
  if (!knownRoles.includes(approverRole)) {
    return {
      ok: false,
      kind: 'schema',
      reason: `Vai duyệt khoản đơn "${approverRole}" không có thật trong hệ thống.`,
    };
  }

  const bulkApproverRole = rulesRaw['bulk_approver_role'];
  if (typeof bulkApproverRole !== 'string' || bulkApproverRole.trim() === '') {
    return { ok: false, kind: 'schema', reason: 'Bảng luật phải chỉ rõ vai người duyệt phát hàng loạt.' };
  }
  if (!knownRoles.includes(bulkApproverRole)) {
    return {
      ok: false,
      kind: 'schema',
      reason: `Vai duyệt phát hàng loạt "${bulkApproverRole}" không có thật trong hệ thống.`,
    };
  }

  const roleEffectsRaw = rulesRaw['role_effects'];
  if (!isPlainObject(roleEffectsRaw) || Object.keys(roleEffectsRaw).length === 0) {
    return {
      ok: false,
      kind: 'schema',
      reason: 'Bảng luật phải khai kết quả theo vai (role_effects) cho ít nhất một vai có thật.',
    };
  }

  const roleEffects: Record<string, DeclarationEffect> = {};
  for (const [role, effectRaw] of Object.entries(roleEffectsRaw)) {
    if (!knownRoles.includes(role)) {
      return {
        ok: false,
        kind: 'schema',
        reason: `Vai "${role}" trong bảng kết quả theo vai không có thật trong hệ thống.`,
      };
    }
    if (typeof effectRaw !== 'string' || !(DECLARATION_EFFECTS as readonly string[]).includes(effectRaw)) {
      return {
        ok: false,
        kind: 'schema',
        reason: `Kết quả "${String(effectRaw)}" của vai "${role}" nằm ngoài khuôn; chỉ nhận tự phát (allow_direct), xin người gửi xác nhận (allow), chờ người duyệt (needs_approval) hoặc chặn (deny).`,
      };
    }
    roleEffects[role] = effectRaw as DeclarationEffect;
  }

  const bulkEffectRaw = rulesRaw['bulk_effect'];
  if (bulkEffectRaw !== undefined) {
    if (typeof bulkEffectRaw !== 'string' || !(DECLARATION_EFFECTS as readonly string[]).includes(bulkEffectRaw)) {
      return {
        ok: false,
        kind: 'schema',
        reason: `Hiệu lực phát hàng loạt "${String(bulkEffectRaw)}" nằm ngoài khuôn; phát hàng loạt chỉ nhận chờ người duyệt (needs_approval).`,
      };
    }
    if (bulkEffectRaw !== 'needs_approval') {
      return {
        ok: false,
        kind: 'ceiling',
        reason: 'Phát hàng loạt luôn giữ ở bậc 3 (chờ người duyệt) và bắt buộc hỏi vận hành (ops); lời khai không được hạ mức trần này.',
      };
    }
  }

  if (bulkApproverRole !== 'ops') {
    return {
      ok: false,
      kind: 'ceiling',
      reason: `Phát hàng loạt luôn giữ ở bậc 3 và bắt buộc do vận hành (ops) duyệt; lời khai không được đổi người duyệt hàng loạt sang "${bulkApproverRole}".`,
    };
  }

  const rules: DeclarationRules = {
    amount_limit_diamonds: limitParsed.number,
    approval_threshold_diamonds: thresholdParsed.number,
    approver_role: approverRole,
    bulk_effect: 'needs_approval',
    bulk_approver_role: 'ops',
    role_effects: roleEffects,
  };

  return {
    ok: true,
    value: {
      plainText,
      rules,
      readback: formatDeclarationReadback(rules),
    },
  };
}

export function applyDeclarationToRules(
  current: Rules,
  declaration: DeclarationRules,
  nextVersion: number,
): Rules {
  const compensation = current.resources['compensation'];
  if (compensation === undefined) {
    throw new Error('compensation resource is not declared in rules.json');
  }
  const existingCells = compensation.actions['propose_compensation'] ?? {};
  const nextCells: Record<string, ActionCell> = {};
  for (const role of Object.keys(compensation.read)) {
    const previous = existingCells[role];
    const effect: DeclarationEffect = declaration.role_effects[role] ?? previous?.effect ?? 'needs_approval';
    nextCells[role] = {
      effect,
      scope: previous?.scope ?? 'any',
      bulk: 'needs_approval',
      approver_roles: [declaration.approver_role],
      bulk_approver_roles: [declaration.bulk_approver_role],
    };
  }

  return rulesSchema.parse({
    ...current,
    version: nextVersion,
    resources: {
      ...current.resources,
      compensation: {
        ...compensation,
        amount_limit_diamonds: declaration.amount_limit_diamonds,
        approval_threshold_diamonds: declaration.approval_threshold_diamonds,
        actions: {
          ...compensation.actions,
          propose_compensation: nextCells,
        },
      },
    },
  });
}

export function extractDeclarationFromRules(current: Rules): DeclarationRules | undefined {
  const compensation = current.resources['compensation'];
  if (
    compensation === undefined ||
    compensation.amount_limit_diamonds === undefined ||
    compensation.approval_threshold_diamonds === undefined
  ) {
    return undefined;
  }
  const cells = compensation.actions['propose_compensation'] ?? {};
  const roleEffects: Record<string, DeclarationEffect> = {};
  for (const role of Object.keys(compensation.read)) {
    const cell = cells[role];
    if (cell !== undefined) roleEffects[role] = cell.effect;
  }
  const sampleCell = cells['on_duty'] ?? Object.values(cells)[0];
  const approverRole = sampleCell?.approver_roles?.[0] ?? current.approval.approver_roles[0] ?? 'shift_lead';
  return {
    amount_limit_diamonds: compensation.amount_limit_diamonds,
    approval_threshold_diamonds: compensation.approval_threshold_diamonds,
    approver_role: approverRole,
    bulk_effect: 'needs_approval',
    bulk_approver_role: 'ops',
    role_effects: roleEffects,
  };
}
