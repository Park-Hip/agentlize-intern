import { performance } from 'node:perf_hooks';
import { badRequest, refuse, TraceUnavailableError } from '../call.js';
import {
  applyDeclarationToRules,
  extractDeclarationFromRules,
  formatDeclarationReadback,
  formatSummaryLine,
  getDeclarationInputSchema,
  proposeDeclarationInputSchema,
  runDeclarationPreview,
  validateDeclarationInput,
  type DeclarationStore,
} from '../declarations/index.js';
import { loadRules, RULE_IDS } from '../policy/index.js';
import { formatMoment, personLabel } from '../proposals/card.js';
import { grantOfSource, newTraceId, type TraceEntry, type TraceStore } from '../trace/index.js';
import { wrapSystemData } from './block.js';
import { clipUntrustedText } from './free-text.js';
import type { RegisteredTool, ToolContext, ToolResult } from './types.js';

export interface DeclarationToolsOptions {
  readonly declarations: DeclarationStore;
  readonly trace: TraceStore;
  readonly rulesPath: string;
}

function entryOfContext(context: ToolContext): TraceEntry {
  return context.actor.identity.authorization.kind === 'oauth' ? 'mcp' : 'http';
}

function invalidDeclaration(reason: string, policyVersion: number | null): ToolResult {
  return {
    ...badRequest(400, reason),
    objectId: null,
    ruleId: 'DECLARATION.INVALID_INPUT',
    policyVersion,
  };
}

export function createDeclarationTools(options: DeclarationToolsOptions): readonly RegisteredTool[] {
  const proposeDeclaration: RegisteredTool = {
    name: 'propose_declaration',
    description:
      'Gửi một lời khai bằng lời thường kèm bảng luật có khuôn cố định cho bồi thường game. Cổng kiểm khuôn, chạy thử trên 20 phiếu xem trước mà không ghi gì, rồi trả mã lời khai, bản đọc lại bằng lời thường và link trang xác nhận cho trưởng ca.',
    kind: 'propose',
    inputSchema: proposeDeclarationInputSchema,
    async run(context, rawArgs): Promise<ToolResult> {
      const { actor, adapters, policy } = context;
      const entry = entryOfContext(context);

      options.declarations.expireDue(entry);

      if (actor.identity.scope === 'read_only') {
        const wait = policy.declarationWait();
        return {
          ...refuse('NOT_PERMITTED', RULE_IDS.scopeReadOnly, 'Khoá chỉ đọc không được đề xuất lời khai mới.'),
          policyVersion: wait.policyVersion,
        };
      }

      for (const type of ['ticket', 'incident', 'player', 'compensation']) {
        const scope = policy.readScope(actor.rolesFor(type), type);
        if (scope.effect !== 'allow') {
          return scope.reasonCode === 'POLICY_UNAVAILABLE'
            ? refuse('POLICY_UNAVAILABLE', scope.ruleId)
            : {
                ...refuse(
                  'NOT_PERMITTED',
                  scope.ruleId,
                  'Bộ luật quyền chưa cho vai của bạn đọc dữ liệu game để chạy thử lời khai.',
                ),
                policyVersion: scope.policyVersion,
              };
        }
      }

      const waitDecision = policy.declarationWait();
      const loaded = loadRules(options.rulesPath);
      if (waitDecision.effect !== 'allow' || !loaded.ok) {
        return refuse('POLICY_UNAVAILABLE', RULE_IDS.unavailable);
      }

      const currentRules = loaded.rules;
      const knownRoles = Object.keys(currentRules.resources['compensation']?.read ?? {});
      const validated = validateDeclarationInput(rawArgs, knownRoles);
      if (!validated.ok) {
        if (validated.kind === 'ceiling') {
          return {
            ...refuse('NOT_PERMITTED', 'DECLARATION.BULK_CEILING', validated.reason),
            objectId: null,
            policyVersion: currentRules.version,
          };
        }
        return invalidDeclaration(validated.reason, currentRules.version);
      }

      const candidateRules = applyDeclarationToRules(
        currentRules,
        validated.value.rules,
        currentRules.version + 1,
      );

      const previewStarted = performance.now();
      const preview = await runDeclarationPreview(adapters, currentRules, candidateRules, actor.role);
      const previewDurationMs = performance.now() - previewStarted;

      const stored = options.declarations.create({
        requester: actor.employeeId,
        caller: actor.identity.caller,
        authorization: actor.identity.authorization,
        plainText: validated.value.plainText,
        readback: validated.value.readback,
        rules: validated.value.rules,
        preview,
        baseVersion: currentRules.version,
        ttlMinutes: waitDecision.minutes,
      });

      try {
        options.trace.append({
          traceId: newTraceId(),
          requester: actor.employeeId,
          caller: actor.identity.caller,
          entry,
          tool: 'declaration_preview',
          objectId: stored.declarationId,
          outcome: 'ok',
          reasonCode: null,
          outOfScope: false,
          ruleId: 'DECLARATION.PREVIEW',
          policyVersion: currentRules.version,
          hostUser: null,
          proposalId: null,
          grantId: grantOfSource(actor.identity.authorization),
          durationMs: previewDurationMs,
        });
      } catch {
        throw new TraceUnavailableError();
      }

      const changedCodes = preview.rows.filter((row) => row.changed).map((row) => row.ticket);
      const changedDetail =
        changedCodes.length === 0 ? '' : ` (${changedCodes.join(', ')})`;
      const confirmationUrl = `${context.publicBaseUrl}/xac-nhan/loi-khai/${stored.declarationId}`;
      const lines =
        context.demoQuickLogin === true
          ? [
              `Đã ghi nhận yêu cầu đặt giới hạn ${stored.declarationId}. Chưa có thay đổi nào được áp dụng.`,
              `Tóm tắt giới hạn: ${stored.readback}`,
              `Lời khai hết hạn lúc ${formatMoment(new Date(stored.expiresAt), context.now())} (${waitDecision.minutes} phút). Trưởng ca mở link để bấm Xác nhận:`,
              'Link xác nhận:',
              confirmationUrl,
            ]
          : [
              `Đã ghi nhận lời khai ${stored.declarationId} trên phiên bản luật ${currentRules.version}. Chưa có luật nào đổi và chưa ghi gì vào hệ thống game.`,
              `Bản đọc lại bằng lời thường: ${stored.readback}`,
              `Chạy thử trên ${preview.total} phiếu xem trước:`,
              `- Luật đang có hiệu lực (phiên bản ${currentRules.version}): ${formatSummaryLine(preview.currentSummary)}.`,
              `- Luật mới đề xuất: ${formatSummaryLine(preview.proposedSummary)}.`,
              `- Số phiếu đổi kết quả: ${preview.changedCount}/${preview.total}${changedDetail}.`,
              `Lời khai hết hạn lúc ${formatMoment(new Date(stored.expiresAt), context.now())} (${waitDecision.minutes} phút). Người có vai trưởng ca (shift_lead) mở link để xem bảng so sánh 20 phiếu và bấm xác nhận.`,
              'Link xác nhận:',
              confirmationUrl,
            ];

      return {
        status: 200,
        text: lines.join('\n'),
        reasonCode: null,
        outcome: 'ok',
        objectId: stored.declarationId,
        ruleId: 'DECLARATION.PROPOSE',
        policyVersion: currentRules.version,
      };
    },
  };

  const getDeclaration: RegisteredTool = {
    name: 'get_declaration',
    description:
      'Đọc lời khai bồi thường game đang có hiệu lực: câu lời thường gốc, bản đọc lại bằng lời thường, bảng luật có cấu trúc, phiên bản luật, người xác nhận và giờ xác nhận.',
    kind: 'read',
    inputSchema: getDeclarationInputSchema,
    async run(context): Promise<ToolResult> {
      const { actor, adapters, policy } = context;
      const entry = entryOfContext(context);

      options.declarations.expireDue(entry);

      const read = policy.readScope(actor.rolesFor('compensation'), 'compensation');
      if (read.effect !== 'allow') {
        return read.reasonCode === 'POLICY_UNAVAILABLE'
          ? refuse('POLICY_UNAVAILABLE', read.ruleId)
          : {
              ...refuse(
                'NOT_PERMITTED',
                read.ruleId,
                'Bộ luật quyền chưa cho vai của bạn đọc lời khai bồi thường game.',
              ),
              policyVersion: read.policyVersion,
            };
      }

      const loaded = loadRules(options.rulesPath);
      if (!loaded.ok) {
        return refuse('POLICY_UNAVAILABLE', RULE_IDS.unavailable);
      }
      const currentRules = loaded.rules;
      const active = options.declarations.activeForVersion(currentRules.version, entry);

      if (active !== undefined) {
        const confirmerLabel =
          active.confirmedBy === null ? 'chưa rõ' : await personLabel(adapters, active.confirmedBy);
        const clipped = clipUntrustedText(active.plainText);
        const block = wrapSystemData(
          [
            `Mã lời khai: ${active.declarationId}`,
            `Phiên bản luật: ${currentRules.version}`,
            `Người xác nhận: ${confirmerLabel}`,
            `Giờ xác nhận: ${active.confirmedAt ?? ''}`,
            `Câu lời thường gốc: ${clipped.text}`,
            `Bản đọc lại bằng lời thường: ${active.readback}`,
            `Bảng luật: ${JSON.stringify(active.rules)}`,
          ].join('\n'),
        );
        return {
          status: 200,
          text: `Lời khai đang có hiệu lực là ${active.declarationId} (phiên bản luật ${currentRules.version}).\n${block}`,
          reasonCode: null,
          outcome: 'ok',
          objectId: active.declarationId,
          ruleId: 'DECLARATION.GET',
          policyVersion: currentRules.version,
          untrustedContent: true,
          truncated: clipped.truncated,
        };
      }

      const extracted = extractDeclarationFromRules(currentRules);
      if (extracted === undefined) {
        return refuse('POLICY_UNAVAILABLE', 'compensation.amount_limit.undeclared');
      }
      const readback = formatDeclarationReadback(extracted);
      const block = wrapSystemData(
        [
          'Mã lời khai: (mặc định từ file luật)',
          `Phiên bản luật: ${currentRules.version}`,
          'Người xác nhận: (chưa có lời khai qua trang xác nhận)',
          'Giờ xác nhận: (chưa có)',
          'Câu lời thường gốc: (chưa có)',
          `Bản đọc lại bằng lời thường: ${readback}`,
          `Bảng luật: ${JSON.stringify(extracted)}`,
        ].join('\n'),
      );
      return {
        status: 200,
        text: `Đang áp dụng bộ luật phiên bản ${currentRules.version} từ file luật.\n${block}`,
        reasonCode: null,
        outcome: 'ok',
        objectId: null,
        ruleId: 'DECLARATION.GET',
        policyVersion: currentRules.version,
        untrustedContent: false,
        truncated: false,
      };
    },
  };

  return [proposeDeclaration, getDeclaration];
}
