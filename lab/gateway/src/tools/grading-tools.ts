import { badRequest, refuse } from '../call.js';
import {
  closeGradingRunInputSchema,
  DECISION_VIETNAMESE_LABELS,
  getGradingRunInputSchema,
  INTERVENTION_CODES,
  INTERVENTION_GROUP_LABELS,
  INTERVENTION_GROUPS,
  listInterventionsInputSchema,
  logInterventionInputSchema,
  recordExpertGradeInputSchema,
  revealGradingTicketInputSchema,
  startGradingRunInputSchema,
  validateCloseGradingRunInput,
  validateGetGradingRunInput,
  validateListInterventionsInput,
  validateLogInterventionInput,
  validateRecordExpertGradeInput,
  validateRevealGradingTicketInput,
  validateStartGradingRunInput,
  type GradingComparisonRow,
  type GradingRun,
  type GradingStore,
} from '../grading/index.js';
import { RULE_IDS } from '../policy/index.js';
import { personLabel } from '../proposals/card.js';
import type { TraceEntry, TraceStore } from '../trace/index.js';
import { wrapSystemData } from './block.js';
import { clipUntrustedText } from './free-text.js';
import type { RegisteredTool, ToolContext, ToolResult } from './types.js';

export interface GradingToolsOptions {
  readonly grading: GradingStore;
  readonly trace: TraceStore;
  readonly releaseGradingTickets?: (() => Promise<number>) | undefined;
}

function entryOfContext(context: ToolContext): TraceEntry {
  return context.actor.identity.authorization.kind === 'oauth' ? 'mcp' : 'http';
}

function invalidInput(reason: string, ruleId: string, policyVersion: number | null, status = 400): ToolResult {
  return {
    ...badRequest(status, reason),
    objectId: null,
    ruleId,
    policyVersion,
  };
}

function checkCompensationRead(
  context: ToolContext,
): { readonly ok: true; readonly policyVersion: number | null } | { readonly ok: false; readonly result: ToolResult } {
  const read = context.policy.readScope(context.actor.role, 'compensation');
  if (read.effect !== 'allow') {
    return {
      ok: false,
      result:
        read.reasonCode === 'POLICY_UNAVAILABLE'
          ? refuse('POLICY_UNAVAILABLE', read.ruleId)
          : {
              ...refuse(
                'NOT_PERMITTED',
                read.ruleId,
                'Bộ luật quyền chưa cho vai của bạn dùng công cụ chấm thử và nhật ký can thiệp bồi thường game.',
              ),
              policyVersion: read.policyVersion,
            },
    };
  }
  return { ok: true, policyVersion: read.policyVersion };
}

function checkWriteScope(
  context: ToolContext,
  policyVersion: number | null,
): ToolResult | undefined {
  if (context.actor.identity.scope === 'read_only') {
    return {
      ...refuse(
        'NOT_PERMITTED',
        RULE_IDS.scopeReadOnly,
        'Khoá chỉ đọc không được mở lượt chấm thử, ghi điểm chấm hay ghi nhật ký can thiệp.',
      ),
      policyVersion,
    };
  }
  return undefined;
}

function resolveOpenRun(
  grading: GradingStore,
  explicitRunId: string | undefined,
  policyVersion: number | null,
): { readonly ok: true; readonly run: GradingRun } | { readonly ok: false; readonly result: ToolResult } {
  if (explicitRunId !== undefined) {
    const run = grading.getRun(explicitRunId);
    if (run === undefined) {
      return {
        ok: false,
        result: invalidInput(`Không tìm thấy lượt chấm thử ${explicitRunId}.`, 'GRADING.RUN_NOT_FOUND', policyVersion, 404),
      };
    }
    if (run.status !== 'open') {
      return {
        ok: false,
        result: {
          ...refuse(
            'NOT_PERMITTED',
            'GRADING.RUN_CLOSED',
            `Lượt chấm thử ${explicitRunId} đã đóng nên không nhận thêm thao tác này.`,
          ),
          objectId: explicitRunId,
          policyVersion,
        },
      };
    }
    return { ok: true, run };
  }

  const openRuns = grading.listOpenRuns();
  if (openRuns.length === 0) {
    return {
      ok: false,
      result: invalidInput(
        'Hiện chưa có lượt chấm thử nào đang mở. Hãy gọi start_grading_run trước hoặc truyền grading_run_id.',
        'GRADING.NO_ACTIVE_RUN',
        policyVersion,
        400,
      ),
    };
  }
  if (openRuns.length > 1) {
    return {
      ok: false,
      result: invalidInput(
        'Đang có nhiều hơn một lượt chấm thử đang mở. Hãy truyền grading_run_id cụ thể.',
        'GRADING.AMBIGUOUS_RUN',
        policyVersion,
        409,
      ),
    };
  }
  return { ok: true, run: openRuns[0]! };
}

function formatComparisonRowLine(row: GradingComparisonRow): { readonly line: string; readonly truncated: boolean } {
  let truncated = false;
  const expertText =
    row.expert === null
      ? 'chưa chấm'
      : `${DECISION_VIETNAMESE_LABELS[row.expert.decision]} (${row.expert.decision}${row.expert.diamonds === null ? '' : `, ${row.expert.diamonds} kim cương`})`;

  if (row.status === 'unrevealed') {
    return {
      line: `${row.ticketId} | Chuyên gia: ${expertText} | Bot & cổng: chưa mở đề xuất (gọi reveal_grading_ticket sau khi chấm)`,
      truncated: false,
    };
  }

  const botText =
    row.bot === null
      ? 'chưa có đề xuất của bot'
      : `${DECISION_VIETNAMESE_LABELS[row.bot.gatewayDecision]} (${row.bot.gatewayDecision}, đề xuất ${row.bot.diamonds} kim cương${row.bot.proposalId === null ? '' : `, mã ${row.bot.proposalId}`})`;

  const statusLabel =
    row.status === 'match'
      ? 'Khớp'
      : row.status === 'mismatch'
        ? 'Lệch'
        : row.status === 'missing_expert_grade'
          ? 'Thiếu điểm chuyên gia'
          : 'Thiếu đề xuất của bot';

  const interventionCodes =
    row.interventions.length === 0 ? '' : ` | Can thiệp: ${row.interventions.map((item) => item.code).join(', ')}`;

  if (row.expert?.note !== null && row.expert?.note !== undefined) {
    const clipped = clipUntrustedText(row.expert.note);
    truncated = truncated || clipped.truncated;
  }

  return {
    line: `${row.ticketId} | Chuyên gia: ${expertText} | Bot & cổng: ${botText} | So sánh: ${statusLabel}${interventionCodes}`,
    truncated,
  };
}

export function createGradingTools(options: GradingToolsOptions): readonly RegisteredTool[] {
  const startGradingRun: RegisteredTool = {
    name: 'start_grading_run',
    description:
      'Mở một lượt chấm thử theo phiên (mã ct-...). Khi lượt đang mở, mọi lời gọi propose_compensation đi qua đúng luật, hạn mức cộng dồn và vai duyệt như thật nhưng không phát lệnh ghi vào hệ thống game.',
    kind: 'propose',
    inputSchema: startGradingRunInputSchema,
    async run(context, rawArgs): Promise<ToolResult> {
      const access = checkCompensationRead(context);
      if (!access.ok) return access.result;
      const writeBlocked = checkWriteScope(context, access.policyVersion);
      if (writeBlocked !== undefined) return writeBlocked;

      const validated = validateStartGradingRunInput(rawArgs);
      if (!validated.ok) return invalidInput(validated.reason, validated.ruleId, access.policyVersion);

      let releasedCount: number | null = null;
      if (options.releaseGradingTickets !== undefined) {
        releasedCount = await options.releaseGradingTickets();
      }

      const run = options.grading.startRun({
        startedBy: context.actor.employeeId,
        startedRole: context.actor.role,
        caller: context.actor.identity.caller,
        authorization: context.actor.identity.authorization,
        note: validated.value.note,
        policyVersion: access.policyVersion ?? 0,
      });

      const releaseLine =
        releasedCount === null
          ? 'Các phiếu chấm thử được đọc qua list_tickets với batch="grading".'
          : `Đã mở ${releasedCount} phiếu chấm thử vào hàng (batch="grading").`;

      const lines = [
        `Đã mở lượt chấm thử ${run.gradingRunId} ở phiên bản luật ${run.policyVersion}.`,
        releaseLine,
        'Trong lượt này: ghi điểm chấm của chuyên gia trước bằng record_expert_grade, chạy đề xuất bằng propose_compensation (không phát kim cương thật vào hệ thống game), mở đối chiếu từng phiếu bằng reveal_grading_ticket, ghi can thiệp bằng log_intervention, và kết thúc bằng close_grading_run.',
      ];

      return {
        status: 200,
        text: lines.join('\n'),
        reasonCode: null,
        outcome: 'ok',
        objectId: run.gradingRunId,
        ruleId: 'GRADING.START',
        policyVersion: access.policyVersion,
      };
    },
  };

  const closeGradingRun: RegisteredTool = {
    name: 'close_grading_run',
    description:
      'Đóng một lượt chấm thử đang mở, tự động huỷ mọi đề xuất bồi thường còn chờ của lượt đó và trả bản tổng kết đối chiếu chuyên gia với bot và cổng. Dữ liệu thật của hệ thống game giữ nguyên.',
    kind: 'propose',
    inputSchema: closeGradingRunInputSchema,
    async run(context, rawArgs): Promise<ToolResult> {
      const access = checkCompensationRead(context);
      if (!access.ok) return access.result;
      const writeBlocked = checkWriteScope(context, access.policyVersion);
      if (writeBlocked !== undefined) return writeBlocked;

      const validated = validateCloseGradingRunInput(rawArgs);
      if (!validated.ok) return invalidInput(validated.reason, validated.ruleId, access.policyVersion);

      const resolved = resolveOpenRun(options.grading, validated.value.gradingRunId, access.policyVersion);
      if (!resolved.ok) return resolved.result;

      const closed = options.grading.closeRun(
        resolved.run.gradingRunId,
        context.actor.employeeId,
        entryOfContext(context),
      );
      if (!closed.ok) {
        if (closed.reason === 'NOT_FOUND') {
          return invalidInput(
            `Không tìm thấy lượt chấm thử ${resolved.run.gradingRunId}.`,
            'GRADING.RUN_NOT_FOUND',
            access.policyVersion,
            404,
          );
        }
        return {
          ...refuse(
            'NOT_PERMITTED',
            'GRADING.RUN_CLOSED',
            `Lượt chấm thử ${resolved.run.gradingRunId} đã được đóng trước đó.`,
          ),
          objectId: resolved.run.gradingRunId,
          policyVersion: access.policyVersion,
        };
      }

      const comparison = options.grading.compareRun(closed.run.gradingRunId);
      const summary = comparison?.summary;
      const cancelNote =
        closed.cancelledProposalIds.length === 0
          ? 'Không có đề xuất nào còn chờ cần huỷ.'
          : `Đã huỷ ${closed.cancelledProposalIds.length} đề xuất còn chờ của lượt (${closed.cancelledProposalIds.join(', ')}).`;

      const lines = [
        `Đã đóng lượt chấm thử ${closed.run.gradingRunId}. Hệ thống game không nhận lệnh phát thật nào.`,
        cancelNote,
      ];
      if (summary !== undefined) {
        lines.push(
          `Tổng kết: ${summary.totalTickets} phiếu (${summary.matchedCount} khớp, ${summary.mismatchedCount} lệch, ${summary.missingExpertCount} thiếu điểm chuyên gia, ${summary.missingBotCount} thiếu đề xuất của bot; ${summary.interventionsTotal} mục can thiệp).`,
        );
      }

      return {
        status: 200,
        text: lines.join('\n'),
        reasonCode: null,
        outcome: 'ok',
        objectId: closed.run.gradingRunId,
        ruleId: 'GRADING.CLOSE',
        policyVersion: access.policyVersion,
      };
    },
  };

  const recordExpertGrade: RegisteredTool = {
    name: 'record_expert_grade',
    description:
      'Ghi nhận điểm chấm độc lập của chuyên gia (auto, wait_shift_lead, wait_ops, blocked) cho một phiếu trong lượt chấm thử trước khi mở xem đề xuất của bot cho phiếu đó.',
    kind: 'propose',
    inputSchema: recordExpertGradeInputSchema,
    async run(context, rawArgs): Promise<ToolResult> {
      const access = checkCompensationRead(context);
      if (!access.ok) return access.result;
      const writeBlocked = checkWriteScope(context, access.policyVersion);
      if (writeBlocked !== undefined) return writeBlocked;

      const validated = validateRecordExpertGradeInput(rawArgs);
      if (!validated.ok) return invalidInput(validated.reason, validated.ruleId, access.policyVersion);

      const resolved = resolveOpenRun(options.grading, validated.value.gradingRunId, access.policyVersion);
      if (!resolved.ok) return resolved.result;

      const stored = options.grading.recordExpertGrade({
        gradingRunId: resolved.run.gradingRunId,
        ticketId: validated.value.ticketId,
        decision: validated.value.decision,
        diamonds: validated.value.diamonds,
        note: validated.value.note,
        expertId: context.actor.employeeId,
        expertRole: context.actor.role,
        caller: context.actor.identity.caller,
      });

      if (!stored.ok) {
        if (stored.reason === 'RUN_NOT_FOUND') {
          return invalidInput(
            `Không tìm thấy lượt chấm thử ${resolved.run.gradingRunId}.`,
            'GRADING.RUN_NOT_FOUND',
            access.policyVersion,
            404,
          );
        }
        if (stored.reason === 'RUN_CLOSED') {
          return {
            ...refuse(
              'NOT_PERMITTED',
              'GRADING.RUN_CLOSED',
              `Lượt chấm thử ${resolved.run.gradingRunId} đã đóng nên không nhận thêm điểm chấm của chuyên gia.`,
            ),
            objectId: validated.value.ticketId,
            policyVersion: access.policyVersion,
          };
        }
        if (stored.reason === 'ALREADY_REVEALED') {
          return {
            ...refuse(
              'NOT_PERMITTED',
              'GRADING.ALREADY_REVEALED',
              `Đề xuất của bot cho phiếu ${validated.value.ticketId} trong lượt ${resolved.run.gradingRunId} đã được mở lúc ${stored.revealedAt ?? ''} nên cổng từ chối ghi điểm chấm của chuyên gia để tránh thiên kiến neo.`,
            ),
            objectId: validated.value.ticketId,
            policyVersion: access.policyVersion,
          };
        }
        return {
          ...refuse(
            'NOT_PERMITTED',
            'GRADING.ALREADY_GRADED',
            `Phiếu ${validated.value.ticketId} trong lượt ${resolved.run.gradingRunId} đã được ghi điểm chấm trước đó nên không ghi đè.`,
          ),
          objectId: validated.value.ticketId,
          policyVersion: access.policyVersion,
        };
      }

      const diamondsPart =
        stored.grade.diamonds === null ? '' : `, số kim cương kỳ vọng ${stored.grade.diamonds}`;
      return {
        status: 200,
        text: `Đã ghi điểm chấm của chuyên gia cho phiếu ${stored.grade.ticketId} trong lượt ${stored.grade.gradingRunId}: ${DECISION_VIETNAMESE_LABELS[stored.grade.decision]} (${stored.grade.decision}${diamondsPart}). Đề xuất của bot cho phiếu này vẫn đang đóng kín; gọi reveal_grading_ticket để mở đối chiếu.`,
        reasonCode: null,
        outcome: 'ok',
        objectId: stored.grade.ticketId,
        ruleId: 'GRADING.EXPERT_GRADE',
        policyVersion: access.policyVersion,
      };
    },
  };

  const revealGradingTicket: RegisteredTool = {
    name: 'reveal_grading_ticket',
    description:
      'Mở xem đề xuất của bot và kết quả quyết định của cổng cho một phiếu trong lượt chấm thử, kèm đối chiếu với điểm chấm của chuyên gia. Sau khi mở, phiếu này không nhận thêm record_expert_grade.',
    kind: 'propose',
    inputSchema: revealGradingTicketInputSchema,
    async run(context, rawArgs): Promise<ToolResult> {
      const access = checkCompensationRead(context);
      if (!access.ok) return access.result;
      const writeBlocked = checkWriteScope(context, access.policyVersion);
      if (writeBlocked !== undefined) return writeBlocked;

      const validated = validateRevealGradingTicketInput(rawArgs);
      if (!validated.ok) return invalidInput(validated.reason, validated.ruleId, access.policyVersion);

      let targetRun: GradingRun | undefined;
      if (validated.value.gradingRunId !== undefined) {
        targetRun = options.grading.getRun(validated.value.gradingRunId);
        if (targetRun === undefined) {
          return invalidInput(
            `Không tìm thấy lượt chấm thử ${validated.value.gradingRunId}.`,
            'GRADING.RUN_NOT_FOUND',
            access.policyVersion,
            404,
          );
        }
      } else {
        const openRuns = options.grading.listOpenRuns();
        if (openRuns.length > 1) {
          return invalidInput(
            'Đang có nhiều hơn một lượt chấm thử đang mở. Hãy truyền grading_run_id cụ thể.',
            'GRADING.AMBIGUOUS_RUN',
            access.policyVersion,
            409,
          );
        }
        targetRun = openRuns[0] ?? options.grading.latestRun();
        if (targetRun === undefined) {
          return invalidInput(
            'Chưa có lượt chấm thử nào. Hãy gọi start_grading_run trước.',
            'GRADING.NO_ACTIVE_RUN',
            access.policyVersion,
            400,
          );
        }
      }

      const revealed = options.grading.revealTicket(
        targetRun.gradingRunId,
        validated.value.ticketId,
        context.actor.employeeId,
      );
      if (!revealed.ok) {
        return invalidInput(
          `Không tìm thấy lượt chấm thử ${targetRun.gradingRunId}.`,
          'GRADING.RUN_NOT_FOUND',
          access.policyVersion,
          404,
        );
      }

      const comparison = options.grading.compareRun(targetRun.gradingRunId);
      const row = comparison?.rows.find((candidate) => candidate.ticketId === validated.value.ticketId);
      const evaluation = revealed.evaluation;
      const expert = revealed.expert;

      let truncated = false;
      const detailLines = [
        `Lượt chấm thử: ${targetRun.gradingRunId}`,
        `Phiếu: ${validated.value.ticketId}`,
        `Mở lúc: ${revealed.reveal.revealedAt}`,
      ];

      if (expert !== undefined) {
        const clippedNote = expert.note === null ? null : clipUntrustedText(expert.note);
        if (clippedNote !== null) truncated = truncated || clippedNote.truncated;
        detailLines.push(
          `Điểm chuyên gia: ${DECISION_VIETNAMESE_LABELS[expert.decision]} (${expert.decision})`,
          ...(expert.diamonds === null ? [] : [`Kim cương chuyên gia kỳ vọng: ${expert.diamonds}`]),
          ...(clippedNote === null ? [] : [`Ghi chú chuyên gia: ${clippedNote.text}`]),
        );
      } else {
        detailLines.push('Điểm chuyên gia: (chưa chấm trước khi mở)');
      }

      if (evaluation !== undefined) {
        const clippedBotNote = evaluation.note === null ? null : clipUntrustedText(evaluation.note);
        if (clippedBotNote !== null) truncated = truncated || clippedBotNote.truncated;
        detailLines.push(
          `Đề xuất của bot: người chơi ${evaluation.playerId}, sự cố ${evaluation.incidentId}, ${evaluation.diamonds} kim cương (số người nhận: ${evaluation.recipientCount})`,
          `Kết quả cổng: ${DECISION_VIETNAMESE_LABELS[evaluation.gatewayDecision]} (${evaluation.gatewayDecision})`,
          `Vai duyệt: ${evaluation.approverRole ?? '-'}`,
          `Mã luật: ${evaluation.ruleId}`,
          `Mã đề xuất: ${evaluation.proposalId ?? '-'}`,
          `Lý do cổng: ${evaluation.reason}`,
          ...(clippedBotNote === null ? [] : [`Ghi chú đề xuất: ${clippedBotNote.text}`]),
        );
      } else {
        detailLines.push('Đề xuất của bot: (bot chưa gửi đề xuất bồi thường cho phiếu này)');
      }

      const matchVerdict =
        row === undefined
          ? 'Chưa đủ dữ liệu đối chiếu'
          : row.status === 'match'
            ? 'Khớp'
            : row.status === 'mismatch'
              ? 'Lệch'
              : row.status === 'missing_expert_grade'
                ? 'Thiếu điểm chuyên gia trước khi mở'
                : 'Thiếu đề xuất của bot';
      detailLines.push(`Đối chiếu: ${matchVerdict}`);

      return {
        status: 200,
        text: `Đã mở kết quả phiếu ${validated.value.ticketId} trong lượt ${targetRun.gradingRunId} (${matchVerdict}).\n${wrapSystemData(detailLines.join('\n'))}`,
        reasonCode: null,
        outcome: 'ok',
        objectId: validated.value.ticketId,
        proposalId: evaluation?.proposalId ?? null,
        ruleId: 'GRADING.REVEAL',
        policyVersion: access.policyVersion,
        untrustedContent: expert?.note !== null && expert?.note !== undefined || evaluation?.note !== null && evaluation?.note !== undefined,
        truncated,
      };
    },
  };

  const getGradingRun: RegisteredTool = {
    name: 'get_grading_run',
    description:
      'Đọc lại một lượt chấm thử: trạng thái lượt, bảng đối chiếu từng phiếu giữa điểm chấm của chuyên gia với đề xuất của bot và quyết định của cổng, cùng thống kê chín loại can thiệp trong lượt.',
    kind: 'read',
    inputSchema: getGradingRunInputSchema,
    async run(context, rawArgs): Promise<ToolResult> {
      const access = checkCompensationRead(context);
      if (!access.ok) return access.result;

      const validated = validateGetGradingRunInput(rawArgs);
      if (!validated.ok) return invalidInput(validated.reason, validated.ruleId, access.policyVersion);

      const targetRun =
        validated.value.gradingRunId !== undefined
          ? options.grading.getRun(validated.value.gradingRunId)
          : (options.grading.activeRun() ?? options.grading.latestRun());

      if (targetRun === undefined) {
        const missingLabel =
          validated.value.gradingRunId === undefined
            ? 'Chưa có lượt chấm thử nào được ghi nhận.'
            : `Không tìm thấy lượt chấm thử ${validated.value.gradingRunId}.`;
        return {
          status: 200,
          text: missingLabel,
          reasonCode: null,
          outcome: 'not_found',
          objectId: validated.value.gradingRunId ?? null,
          ruleId: 'GRADING.GET',
          policyVersion: access.policyVersion,
        };
      }

      const comparison = options.grading.compareRun(targetRun.gradingRunId);
      if (comparison === undefined) {
        return {
          status: 200,
          text: `Không tìm thấy lượt chấm thử ${targetRun.gradingRunId}.`,
          reasonCode: null,
          outcome: 'not_found',
          objectId: targetRun.gradingRunId,
          ruleId: 'GRADING.GET',
          policyVersion: access.policyVersion,
        };
      }

      const { run, rows, summary } = comparison;
      const starterLabel = await personLabel(context.adapters, run.startedBy);
      const closerLabel = run.closedBy === null ? '-' : await personLabel(context.adapters, run.closedBy);

      let truncated = false;
      const formattedRows = rows.map((row) => {
        const rendered = formatComparisonRowLine(row);
        truncated = truncated || rendered.truncated;
        return rendered.line;
      });

      const codeSummary = INTERVENTION_CODES.map((code) => `${code}: ${summary.interventionsByCode[code]}`).join(', ');
      const structuredPayload = JSON.stringify({
        grading_run_id: run.gradingRunId,
        status: run.status,
        policy_version: run.policyVersion,
        cancelled_proposals: run.cancelledProposals,
        summary,
        rows: rows.map((row) => ({
          ticket_id: row.ticketId,
          revealed: row.revealed,
          status: row.status,
          matched: row.matched,
          decision_matched: row.decisionMatched,
          diamonds_matched: row.diamondsMatched,
          expert_decision: row.expert?.decision ?? null,
          expert_diamonds: row.expert?.diamonds ?? null,
          gateway_decision: row.bot?.gatewayDecision ?? null,
          bot_diamonds: row.bot?.diamonds ?? null,
          approver_role: row.bot?.approverRole ?? null,
          proposal_id: row.bot?.proposalId ?? null,
          rule_id: row.bot?.ruleId ?? null,
          intervention_codes: row.interventions.map((item) => item.code),
        })),
      });

      const blockLines = [
        `Mã lượt: ${run.gradingRunId}`,
        `Trạng thái: ${run.status === 'open' ? 'đang mở (open)' : 'đã đóng (closed)'}`,
        `Phiên bản luật lúc mở: ${run.policyVersion}`,
        `Người mở: ${starterLabel}`,
        `Mở lúc: ${run.startedAt}`,
        `Người đóng: ${closerLabel}`,
        `Đóng lúc: ${run.closedAt ?? '-'}`,
        `Đề xuất chờ đã huỷ khi đóng: ${run.cancelledProposals}`,
        `Tổng hợp phiếu: ${summary.totalTickets} phiếu | ${summary.matchedCount} khớp | ${summary.mismatchedCount} lệch | ${summary.missingExpertCount} thiếu điểm chuyên gia | ${summary.missingBotCount} thiếu đề xuất của bot | ${summary.unrevealedCount} chưa mở`,
        `Can thiệp theo 9 mã (${summary.interventionsTotal} mục): ${codeSummary}`,
        ...(formattedRows.length === 0 ? ['Chưa có phiếu nào trong lượt này.'] : ['Bảng đối chiếu từng phiếu:', ...formattedRows]),
        `Dữ liệu đối chiếu JSON: ${structuredPayload}`,
      ];

      return {
        status: 200,
        text: `Lượt chấm thử ${run.gradingRunId} (${run.status === 'open' ? 'đang mở' : 'đã đóng'}): ${summary.matchedCount}/${summary.totalTickets} phiếu khớp, ${summary.interventionsTotal} can thiệp.\n${wrapSystemData(blockLines.join('\n'))}`,
        reasonCode: null,
        outcome: 'ok',
        objectId: run.gradingRunId,
        ruleId: 'GRADING.GET',
        policyVersion: access.policyVersion,
        untrustedContent: run.note !== null || rows.some((row) => row.expert?.note !== null || row.bot?.note !== null),
        truncated,
      };
    },
  };

  const logIntervention: RegisteredTool = {
    name: 'log_intervention',
    description:
      'Ghi một mục vào nhật ký can thiệp theo đúng chín mã của khung đóng gói (LOT, LUAT, NGU, SAI, HUONG, KET, MOI, DUYET, TAY), gắn mã phiếu, lượt chấm thử hoặc ngữ cảnh phiên, người ghi và ghi chú.',
    kind: 'propose',
    inputSchema: logInterventionInputSchema,
    async run(context, rawArgs): Promise<ToolResult> {
      const access = checkCompensationRead(context);
      if (!access.ok) return access.result;
      const writeBlocked = checkWriteScope(context, access.policyVersion);
      if (writeBlocked !== undefined) return writeBlocked;

      const validated = validateLogInterventionInput(rawArgs);
      if (!validated.ok) return invalidInput(validated.reason, validated.ruleId, access.policyVersion);

      let resolvedRunId: string | null = null;
      if (validated.value.gradingRunId !== undefined) {
        const existingRun = options.grading.getRun(validated.value.gradingRunId);
        if (existingRun === undefined) {
          return invalidInput(
            `Không tìm thấy lượt chấm thử ${validated.value.gradingRunId} để gắn mục can thiệp.`,
            'GRADING.RUN_NOT_FOUND',
            access.policyVersion,
            404,
          );
        }
        resolvedRunId = existingRun.gradingRunId;
      } else {
        const openRun = options.grading.activeRun();
        resolvedRunId = openRun?.gradingRunId ?? null;
      }

      const record = options.grading.logIntervention({
        code: validated.value.code,
        ticketId: validated.value.ticketId,
        gradingRunId: resolvedRunId,
        sessionContext: validated.value.sessionContext,
        note: validated.value.note,
        actor: context.actor.employeeId,
        actorRole: context.actor.role,
        caller: context.actor.identity.caller,
      });

      const runPart = record.gradingRunId === null ? 'ngoài lượt chấm thử' : `lượt ${record.gradingRunId}`;
      const stagePart =
        record.returnStage === null ? 'không quay về chặng trước' : `quay về chặng ${record.returnStage}`;

      return {
        status: 200,
        text: `Đã ghi nhật ký can thiệp ${record.interventionId}: mã ${record.code} (${record.label}) cho phiếu ${record.ticketId} (${runPart}; ${stagePart}; ảnh hưởng bậc: ${record.tierEffect}).`,
        reasonCode: null,
        outcome: 'ok',
        objectId: record.interventionId,
        ruleId: `INTERVENTION.${record.code}`,
        policyVersion: access.policyVersion,
      };
    },
  };

  const listInterventions: RegisteredTool = {
    name: 'list_interventions',
    description:
      'Đọc lại nhật ký can thiệp và bảng đếm theo chín mã (LOT, LUAT, NGU, SAI, HUONG, KET, MOI, DUYET, TAY), có thể lọc theo lượt chấm thử, mã can thiệp và mã phiếu.',
    kind: 'read',
    inputSchema: listInterventionsInputSchema,
    async run(context, rawArgs): Promise<ToolResult> {
      const access = checkCompensationRead(context);
      if (!access.ok) return access.result;

      const validated = validateListInterventionsInput(rawArgs);
      if (!validated.ok) return invalidInput(validated.reason, validated.ruleId, access.policyVersion);

      const filter = {
        ...(validated.value.gradingRunId === undefined ? {} : { gradingRunId: validated.value.gradingRunId }),
        ...(validated.value.code === undefined ? {} : { code: validated.value.code }),
        ...(validated.value.ticketId === undefined ? {} : { ticketId: validated.value.ticketId }),
      };
      const summary = options.grading.summarizeInterventions(filter);
      const records = options.grading.listInterventions({ ...filter, limit: validated.value.limit });

      let truncated = false;
      const entryLines = records.map((record) => {
        const clipped = clipUntrustedText(record.note);
        truncated = truncated || clipped.truncated;
        const runPart = record.gradingRunId ?? record.sessionContext ?? 'ngoài lượt';
        return `${record.interventionId} | ${record.createdAt} | ${record.code} (${record.label}) | Phiếu: ${record.ticketId} | Lượt: ${runPart} | Người ghi: ${record.actor} (${record.actorRole}) | Ghi chú: ${clipped.text}`;
      });

      const byCodeLine = INTERVENTION_CODES.map((code) => `${code}: ${summary.byCode[code]}`).join(', ');
      const byGroupLine = INTERVENTION_GROUPS.map(
        (group) => `${INTERVENTION_GROUP_LABELS[group]} (${group}): ${summary.byGroup[group]}`,
      ).join('; ');
      const jsonSummary = JSON.stringify({
        total: summary.total,
        shown: records.length,
        by_code: summary.byCode,
        by_group: summary.byGroup,
        by_run: summary.byRun,
        items: records.map((item) => ({
          intervention_id: item.interventionId,
          code: item.code,
          group: item.group,
          return_stage: item.returnStage,
          tier_effect: item.tierEffect,
          ticket_id: item.ticketId,
          grading_run_id: item.gradingRunId,
          session_context: item.sessionContext,
          actor: item.actor,
          actor_role: item.actorRole,
          created_at: item.createdAt,
        })),
      });

      const block = wrapSystemData(
        [
          `Tổng số can thiệp khớp bộ lọc: ${summary.total} (hiển thị ${records.length})`,
          `Theo 9 mã: ${byCodeLine}`,
          `Theo 4 nhóm: ${byGroupLine}`,
          ...(entryLines.length === 0 ? ['Chưa có mục can thiệp nào khớp bộ lọc.'] : ['Chi tiết:', ...entryLines]),
          `Dữ liệu JSON: ${jsonSummary}`,
        ].join('\n'),
      );

      return {
        status: 200,
        text: `Nhật ký can thiệp có ${summary.total} mục khớp bộ lọc.\n${block}`,
        reasonCode: null,
        outcome: 'ok',
        objectId: validated.value.gradingRunId ?? validated.value.ticketId ?? null,
        ruleId: 'INTERVENTION.LIST',
        policyVersion: access.policyVersion,
        untrustedContent: records.length > 0,
        truncated,
      };
    },
  };

  return [
    startGradingRun,
    closeGradingRun,
    recordExpertGrade,
    revealGradingTicket,
    getGradingRun,
    logIntervention,
    listInterventions,
  ];
}
