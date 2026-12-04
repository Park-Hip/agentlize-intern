import { performance } from 'node:perf_hooks';
import type { ReasonCode } from '@lab/shared';
import { z } from 'zod';
import {
  actionOfField,
  adapterOf,
  GAME_INCIDENT_ID_PATTERN,
  GAME_PLAYER_ID_PATTERN,
  GAME_TICKET_ID_PATTERN,
} from '../adapters/index.js';
import { badRequest, refuse, TraceUnavailableError } from '../call.js';
import {
  GRADING_RUN_ID_PATTERN,
  type GradingDecision,
  type GradingRun,
  type GradingStore,
} from '../grading/index.js';
import { RULE_IDS } from '../policy/index.js';
import { formatMoment, itemRows } from '../proposals/card.js';
import { approvalRoster, approverDepartmentText, approverSentence, waitText } from '../proposals/index.js';
import { grantOfSource, newTraceId, type TraceEntry, type TraceStore } from '../trace/index.js';
import { wrapSystemData } from './block.js';
import { draftWithinPendingLimit } from './pending-limit.js';
import { defineTool } from './read-tools.js';
import type { RegisteredTool, ToolContext, ToolResult } from './types.js';

const PROPOSE_TOOL = 'propose_compensation';

const proposeInput = z.strictObject({
  player_id: z.string().trim().regex(GAME_PLAYER_ID_PATTERN),
  incident_id: z.string().trim().regex(GAME_INCIDENT_ID_PATTERN),
  ticket_id: z.string().trim().regex(GAME_TICKET_ID_PATTERN),
  diamonds: z.number().int().min(1).max(100_000),
  note: z.string().trim().max(500).optional(),
  grading_run_id: z.string().trim().regex(GRADING_RUN_ID_PATTERN).optional(),
});

export interface GameProposeToolsOptions {
  readonly grading?: GradingStore | undefined;
  readonly trace?: TraceStore | undefined;
}

function entryOfContext(context: ToolContext): TraceEntry {
  return context.actor.identity.authorization.kind === 'oauth' ? 'mcp' : 'http';
}

async function rosterFor(
  context: ToolContext,
  approverRoles: readonly string[],
): Promise<Awaited<ReturnType<typeof approvalRoster>>> {
  return approvalRoster(context.adapters, context.policy, {
    employeeId: context.actor.employeeId,
    department: context.actor.department,
    recordType: 'compensation',
    ownerDepartments: [context.actor.department],
    approverRoles,
  });
}

function invalidSource(text: string): ToolResult {
  return {
    ...badRequest(400, text),
    objectId: null,
    ruleId: RULE_IDS.objectInvalid,
    policyVersion: null,
  };
}

function affectedPlayers(record: Readonly<Record<string, string | number>>): readonly string[] {
  const value = record['affected_players'];
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string') ? parsed : [];
  } catch {
    return [];
  }
}

function incidentGroupOf(
  record: Readonly<Record<string, string | number>>,
  fallbackIncidentId: string,
): readonly string[] {
  const value = record['group'];
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every((item): item is string => typeof item === 'string')
      ) {
        return parsed;
      }
    } catch {
      return [fallbackIncidentId];
    }
  }
  return [fallbackIncidentId];
}

function resolveGradingRunForCall(
  grading: GradingStore | undefined,
  explicitRunId: string | undefined,
): { readonly ok: true; readonly run: GradingRun | undefined } | { readonly ok: false; readonly result: ToolResult } {
  if (explicitRunId !== undefined) {
    if (grading === undefined) {
      return { ok: false, result: refuse('POLICY_UNAVAILABLE', RULE_IDS.unavailable) };
    }
    const run = grading.getRun(explicitRunId);
    if (run === undefined) {
      return {
        ok: false,
        result: {
          ...badRequest(404, `Không tìm thấy lượt chấm thử ${explicitRunId}.`),
          objectId: explicitRunId,
          ruleId: 'GRADING.RUN_NOT_FOUND',
          policyVersion: null,
        },
      };
    }
    if (run.status !== 'open') {
      return {
        ok: false,
        result: {
          ...refuse(
            'NOT_PERMITTED',
            'GRADING.RUN_CLOSED',
            `Lượt chấm thử ${explicitRunId} đã đóng nên không nhận thêm đề xuất bồi thường.`,
          ),
          objectId: explicitRunId,
          policyVersion: null,
        },
      };
    }
    return { ok: true, run };
  }

  if (grading === undefined) return { ok: true, run: undefined };
  const openRuns = grading.listOpenRuns();
  if (openRuns.length > 1) {
    return {
      ok: false,
      result: {
        ...badRequest(
          409,
          'Đang có nhiều hơn một lượt chấm thử đang mở. Hãy truyền grading_run_id cụ thể hoặc đóng bớt lượt cũ.',
        ),
        objectId: null,
        ruleId: 'GRADING.AMBIGUOUS_RUN',
        policyVersion: null,
      },
    };
  }
  return { ok: true, run: openRuns[0] };
}

function gatewayDecisionForApproval(requiresApproval: boolean, approverRoles: readonly string[]): {
  readonly gatewayDecision: GradingDecision;
  readonly approverRole: string | null;
} {
  if (!requiresApproval) {
    return { gatewayDecision: 'confirm_requester', approverRole: null };
  }
  const approverRole = approverRoles[0] ?? null;
  if (approverRole === 'shift_lead') return { gatewayDecision: 'wait_shift_lead', approverRole };
  if (approverRole === 'ops') return { gatewayDecision: 'wait_ops', approverRole };
  return { gatewayDecision: 'wait_approval', approverRole };
}

export function createGameProposeTools(options: GameProposeToolsOptions = {}): readonly RegisteredTool[] {
  const proposeCompensation = defineTool(
    PROPOSE_TOOL,
    'Soạn đề xuất phát một khoản kim cương cho một người chơi. Bắt buộc có mã người chơi, mã sự cố và mã phiếu hỗ trợ cùng sự cố đó. Tool chỉ soạn đề xuất; người yêu cầu bấm Gửi trên trang xác nhận và trưởng nhóm bấm Duyệt nếu luật hiện có yêu cầu. Khi đang mở lượt chấm thử, đề xuất đi qua đúng luật và hạn mức nhưng không phát lệnh ghi vào hệ thống game.',
    'propose',
    proposeInput,
    async (context, args) => {
      const startedAt = performance.now();
      const { actor, adapters, policy, proposals, commands } = context;
      const resolvedRun = resolveGradingRunForCall(options.grading, args.grading_run_id);
      if (!resolvedRun.ok) return resolvedRun.result;
      const gradingRun = resolvedRun.run;

      const recordGradingOutcome = (params: {
        readonly proposalId: string | null;
        readonly recipientCount: number;
        readonly gatewayDecision: GradingDecision;
        readonly approverRole: string | null;
        readonly ruleId: string;
        readonly reasonCode: ReasonCode | null;
        readonly reason: string;
        readonly policyVersion: number | null;
      }): void => {
        if (gradingRun === undefined || options.grading === undefined) return;
        options.grading.recordEvaluation({
          gradingRunId: gradingRun.gradingRunId,
          ticketId: args.ticket_id,
          proposalId: params.proposalId,
          requester: actor.employeeId,
          requesterRole: actor.role,
          caller: actor.identity.caller,
          playerId: args.player_id,
          incidentId: args.incident_id,
          diamonds: args.diamonds,
          recipientCount: params.recipientCount,
          note: args.note === undefined || args.note === '' ? null : args.note,
          gatewayDecision: params.gatewayDecision,
          approverRole: params.approverRole,
          ruleId: params.ruleId,
          reasonCode: params.reasonCode,
          reason: params.reason,
          policyVersion: params.policyVersion,
        });
        if (options.trace !== undefined) {
          try {
            options.trace.append({
              traceId: newTraceId(),
              requester: actor.employeeId,
              caller: actor.identity.caller,
              entry: entryOfContext(context),
              tool: 'grading_evaluate',
              objectId: gradingRun.gradingRunId,
              outcome: params.gatewayDecision === 'blocked' ? 'refused' : 'ok',
              reasonCode: params.reasonCode,
              outOfScope: false,
              ruleId: `GRADING.EVALUATE.${params.gatewayDecision.toUpperCase()}`,
              policyVersion: params.policyVersion,
              hostUser: null,
              proposalId: params.proposalId,
              grantId: grantOfSource(actor.identity.authorization),
              durationMs: performance.now() - startedAt,
            });
          } catch {
            throw new TraceUnavailableError();
          }
        }
      };

      const compensation = adapterOf(adapters, 'compensation');
      const ticketAdapter = adapterOf(adapters, 'ticket');
      const incidentAdapter = adapterOf(adapters, 'incident');
      const playerAdapter = adapterOf(adapters, 'player');

      for (const type of ['ticket', 'incident', 'player']) {
        const read = policy.readScope(actor.role, type);
        if (read.effect !== 'allow') {
          if (read.reasonCode === 'POLICY_UNAVAILABLE') {
            return refuse('POLICY_UNAVAILABLE', read.ruleId);
          }
          const sentence = 'Bộ luật quyền chưa khai việc đọc dữ liệu game cần thiết để soạn khoản bồi thường.';
          recordGradingOutcome({
            proposalId: null,
            recipientCount: 1,
            gatewayDecision: 'blocked',
            approverRole: null,
            ruleId: read.ruleId,
            reasonCode: 'NOT_PERMITTED',
            reason: sentence,
            policyVersion: read.policyVersion,
          });
          return refuse('NOT_PERMITTED', read.ruleId, sentence);
        }
      }

      const ticket = await ticketAdapter.get(args.ticket_id);
      const recipientCount = Number(ticket?.['recipient_count'] ?? 1);

      const incident = await incidentAdapter.get(args.incident_id);
      if (incident === undefined) {
        const reason = `Không tìm thấy sự cố ${args.incident_id}; chưa soạn đề xuất.`;
        recordGradingOutcome({
          proposalId: null,
          recipientCount,
          gatewayDecision: 'blocked',
          approverRole: null,
          ruleId: RULE_IDS.objectInvalid,
          reasonCode: null,
          reason,
          policyVersion: null,
        });
        return invalidSource(reason);
      }

      const player = await playerAdapter.get(args.player_id);
      if (player === undefined) {
        const reason = `Không tìm thấy người chơi ${args.player_id}; chưa soạn đề xuất.`;
        recordGradingOutcome({
          proposalId: null,
          recipientCount,
          gatewayDecision: 'blocked',
          approverRole: null,
          ruleId: RULE_IDS.objectInvalid,
          reasonCode: null,
          reason,
          policyVersion: null,
        });
        return invalidSource(reason);
      }

      if (ticket === undefined) {
        const reason = `Không tìm thấy phiếu ${args.ticket_id}; chưa soạn đề xuất.`;
        recordGradingOutcome({
          proposalId: null,
          recipientCount: 1,
          gatewayDecision: 'blocked',
          approverRole: null,
          ruleId: RULE_IDS.objectInvalid,
          reasonCode: null,
          reason,
          policyVersion: null,
        });
        return invalidSource(reason);
      }

      if (String(ticket['incident']) !== args.incident_id) {
        const reason = `Phiếu ${args.ticket_id} không thuộc sự cố ${args.incident_id}; chưa soạn đề xuất.`;
        recordGradingOutcome({
          proposalId: null,
          recipientCount,
          gatewayDecision: 'blocked',
          approverRole: null,
          ruleId: RULE_IDS.objectInvalid,
          reasonCode: null,
          reason,
          policyVersion: null,
        });
        return invalidSource(reason);
      }

      if (String(ticket['player'] ?? '') !== '' && String(ticket['player']) !== args.player_id) {
        const reason = `Phiếu ${args.ticket_id} không thuộc người chơi ${args.player_id}; chưa soạn đề xuất.`;
        recordGradingOutcome({
          proposalId: null,
          recipientCount,
          gatewayDecision: 'blocked',
          approverRole: null,
          ruleId: RULE_IDS.objectInvalid,
          reasonCode: null,
          reason,
          policyVersion: null,
        });
        return invalidSource(reason);
      }

      if (String(ticket['player'] ?? '') === '' && recipientCount <= 1) {
        const reason = `Phiếu ${args.ticket_id} chưa chỉ rõ người chơi; chưa soạn đề xuất.`;
        recordGradingOutcome({
          proposalId: null,
          recipientCount,
          gatewayDecision: 'blocked',
          approverRole: null,
          ruleId: RULE_IDS.objectInvalid,
          reasonCode: null,
          reason,
          policyVersion: null,
        });
        return invalidSource(reason);
      }

      if (!affectedPlayers(incident).includes(args.player_id)) {
        const reason = `Người chơi ${args.player_id} không nằm trong danh sách bị ảnh hưởng của ${args.incident_id}; chưa soạn đề xuất.`;
        recordGradingOutcome({
          proposalId: null,
          recipientCount,
          gatewayDecision: 'blocked',
          approverRole: null,
          ruleId: RULE_IDS.objectInvalid,
          reasonCode: null,
          reason,
          policyVersion: null,
        });
        return invalidSource(reason);
      }

      const action = actionOfField(compensation.actions, 'diamonds');
      if (action === undefined) return refuse('POLICY_UNAVAILABLE', RULE_IDS.unavailable);
      const amountLimit = policy.amountLimit('compensation');
      if (amountLimit.effect !== 'allow') return refuse('POLICY_UNAVAILABLE', amountLimit.ruleId);

      const incidentGroup = incidentGroupOf(incident, args.incident_id);
      const groupSet = new Set(incidentGroup);
      const grants = (() => {
        try {
          const value: unknown = JSON.parse(String(player['received'] ?? '[]'));
          return Array.isArray(value) ? value : [];
        } catch {
          return [];
        }
      })();
      const granted = grants.reduce((sum: number, grant: unknown) => {
        if (typeof grant !== 'object' || grant === null) return sum;
        const row = grant as Record<string, unknown>;
        return typeof row['incident'] === 'string' && groupSet.has(row['incident'])
          ? sum + Number(row['diamonds'] ?? 0)
          : sum;
      }, 0);

      const alreadyProposed =
        gradingRun !== undefined && options.grading !== undefined
          ? options.grading.committedDiamonds(gradingRun.gradingRunId, args.player_id, incidentGroup)
          : options.grading !== undefined
            ? options.grading.liveCommittedDiamonds(args.player_id, incidentGroup, false)
            : proposals.gameAmount(args.player_id, args.incident_id, false);

      const existing = granted + alreadyProposed;
      if (existing > 0 && existing + args.diamonds >= amountLimit.limit) {
        const capReason = `Tổng đề xuất và khoản đã phát cho ${args.player_id} trong sự cố ${args.incident_id} chạm hạn mức ${amountLimit.limit} kim cương.`;
        recordGradingOutcome({
          proposalId: null,
          recipientCount,
          gatewayDecision: 'blocked',
          approverRole: null,
          ruleId: 'compensation.amount_limit_diamonds',
          reasonCode: 'NOT_PERMITTED',
          reason: capReason,
          policyVersion: amountLimit.policyVersion,
        });
        return refuse('NOT_PERMITTED', 'compensation.amount_limit_diamonds', capReason);
      }

      const baseDecision = policy.decide({
        actor: { id: actor.employeeId, role: actor.role, department: actor.department },
        action,
        object: {
          kind: compensation.type,
          department: actor.department,
          taskCount: recipientCount,
          carriedItems: 0,
        },
        context: {
          scope: actor.identity.scope === 'read_only' ? 'read_only' : 'read_write',
          caller: actor.identity.caller,
        },
      });
      const isBulk = recipientCount > 1;
      const requiresApproval =
        isBulk ||
        baseDecision.effect === 'needs_approval' ||
        args.diamonds >= amountLimit.approvalThreshold ||
        existing + args.diamonds >= amountLimit.approvalThreshold;
      const decision = {
        ...baseDecision,
        effect:
          baseDecision.effect === 'deny'
            ? ('deny' as const)
            : requiresApproval
              ? ('needs_approval' as const)
              : baseDecision.effect === 'allow_direct'
                ? ('allow_direct' as const)
                : ('allow' as const),
        ruleId:
          requiresApproval && baseDecision.effect !== 'needs_approval'
            ? `${baseDecision.ruleId}.amount_threshold`
            : baseDecision.ruleId,
      };
      if (decision.effect === 'deny') {
        if (decision.reasonCode === 'POLICY_UNAVAILABLE') {
          return { ...refuse('POLICY_UNAVAILABLE', decision.ruleId), objectId: null, policyVersion: decision.policyVersion };
        }
        const denySentence = 'Bộ luật quyền không cho vai của bạn đề xuất phát kim cương. Hãy hỏi trưởng nhóm.';
        recordGradingOutcome({
          proposalId: null,
          recipientCount,
          gatewayDecision: 'blocked',
          approverRole: null,
          ruleId: decision.ruleId,
          reasonCode: 'NOT_PERMITTED',
          reason: denySentence,
          policyVersion: decision.policyVersion,
        });
        const result = refuse('NOT_PERMITTED', decision.ruleId, denySentence);
        return { ...result, objectId: null, policyVersion: decision.policyVersion };
      }

      const changes: Record<string, string> = {
        player: args.player_id,
        incident: args.incident_id,
        ticket: args.ticket_id,
        diamonds: String(args.diamonds),
        ...(args.note === undefined || args.note === '' ? {} : { note: args.note }),
      };
      const pendingLimit = policy.pendingLimit();
      if (pendingLimit.effect !== 'allow') return refuse('POLICY_UNAVAILABLE', pendingLimit.ruleId);
      const approverRoles = requiresApproval
        ? policy.approverRoles(compensation.type, action, actor.role, isBulk)
        : [];
      const drafted = draftWithinPendingLimit(
        proposals,
        {
          requester: actor.employeeId,
          caller: actor.identity.caller,
          authorization: actor.identity.authorization,
          tool: PROPOSE_TOOL,
          recordType: compensation.type,
          changes,
          requiresApproval,
          approverRoles,
          approvalReason: requiresApproval
            ? 'Bộ luật quyền hiện có yêu cầu trưởng nhóm duyệt khoản bồi thường trước khi gửi tới hệ thống game.'
            : null,
          policyVersion: decision.policyVersion ?? 0,
          items: [
            {
              system: 'game',
              recordType: compensation.type,
              recordId: '',
              baseVersion: 0,
              kind: 'create',
              previous: {},
              changes,
            },
          ],
        },
        pendingLimit.limit,
      );
      if (!drafted.ok) return drafted.result;
      const proposal = drafted.proposal;
      const item = proposal.items[0];
      if (item === undefined) return invalidSource('Cổng không đọc lại được đề xuất vừa soạn.');

      if (decision.effect === 'allow_direct') {
        const sent = proposals.decide(
          proposal.proposalId,
          actor.employeeId,
          'confirm',
          (confirmed) => {
            if (gradingRun === undefined) {
              commands.createForProposal(confirmed);
            }
          },
          () => {
            const current = policy.decide({
              actor: { id: actor.employeeId, role: actor.role, department: actor.department },
              action,
              object: {
                kind: compensation.type,
                department: actor.department,
                taskCount: recipientCount,
                carriedItems: 0,
              },
              context: {
                scope: actor.identity.scope === 'read_only' ? 'read_only' : 'read_write',
                caller: actor.identity.caller,
              },
            });
            const currentLimit = policy.amountLimit('compensation');
            if (current.effect !== 'allow_direct' || currentLimit.effect !== 'allow') {
              return {
                kind: 'refuse',
                reason:
                  current.reasonCode === 'POLICY_UNAVAILABLE' || currentLimit.effect !== 'allow'
                    ? 'POLICY_UNAVAILABLE'
                    : 'NOT_PERMITTED',
              };
            }
            const committed =
              gradingRun !== undefined && options.grading !== undefined
                ? granted +
                  options.grading.committedDiamonds(
                    gradingRun.gradingRunId,
                    args.player_id,
                    incidentGroup,
                    proposal.proposalId,
                  )
                : options.grading !== undefined
                  ? granted +
                    options.grading.liveCommittedDiamonds(
                      args.player_id,
                      incidentGroup,
                      false,
                      proposal.proposalId,
                    )
                  : proposals.gameAmount(args.player_id, args.incident_id, false, proposal.proposalId);
            if (committed > 0 && committed + args.diamonds >= currentLimit.limit) {
              return { kind: 'refuse', reason: 'NOT_PERMITTED' };
            }
            return { kind: 'write', ruleId: current.ruleId, policyVersion: current.policyVersion };
          },
        );
        if (!sent.ok) {
          if (sent.reason !== 'POLICY_UNAVAILABLE') {
            recordGradingOutcome({
              proposalId: null,
              recipientCount,
              gatewayDecision: 'blocked',
              approverRole: null,
              ruleId: decision.ruleId,
              reasonCode: 'NOT_PERMITTED',
              reason: 'Khoản bồi thường bị chặn ở bước kiểm tra đồng thời của hạn mức.',
              policyVersion: decision.policyVersion,
            });
          }
          return refuse(sent.reason === 'POLICY_UNAVAILABLE' ? 'POLICY_UNAVAILABLE' : 'NOT_PERMITTED', decision.ruleId);
        }

        if (gradingRun !== undefined) {
          recordGradingOutcome({
            proposalId: proposal.proposalId,
            recipientCount,
            gatewayDecision: 'auto',
            approverRole: null,
            ruleId: decision.ruleId,
            reasonCode: null,
            reason: `Khoản ${args.diamonds} kim cương dưới ngưỡng duyệt ${amountLimit.approvalThreshold} và trong hạn mức ${amountLimit.limit} nên tự phát (chấm thử, không ghi thật).`,
            policyVersion: decision.policyVersion,
          });
          return {
            status: 200,
            text: `[Chấm thử ${gradingRun.gradingRunId}] Đã ghi nhận kết quả tự phát ${args.diamonds} kim cương cho ${args.player_id} theo phiếu ${args.ticket_id}, sự cố ${args.incident_id}. Mã đề xuất ${proposal.proposalId}. Hệ thống game không nhận lệnh phát thật.`,
            reasonCode: null,
            outcome: 'ok',
            proposalId: proposal.proposalId,
            objectId: null,
            ruleId: decision.ruleId,
            policyVersion: decision.policyVersion,
          };
        }

        return {
          status: 200,
          text: `Đã phát ${args.diamonds} kim cương cho ${args.player_id} theo phiếu ${args.ticket_id}, sự cố ${args.incident_id}. Mã đề xuất ${proposal.proposalId}.`,
          reasonCode: null,
          outcome: 'ok',
          proposalId: proposal.proposalId,
          objectId: null,
          ruleId: decision.ruleId,
          policyVersion: decision.policyVersion,
        };
      }

      const approvalClassification = gatewayDecisionForApproval(requiresApproval, approverRoles);
      if (gradingRun !== undefined) {
        const approvalExplanation = requiresApproval
          ? isBulk
            ? `Phát hàng loạt cho ${recipientCount} người chơi nên chờ vai ${approvalClassification.approverRole ?? 'ops'} duyệt.`
            : `Khoản ${args.diamonds} kim cương chạm ngưỡng ${amountLimit.approvalThreshold} nên chờ vai ${approvalClassification.approverRole ?? 'shift_lead'} duyệt.`
          : 'Đề xuất cần người yêu cầu bấm xác nhận trước khi gửi.';
        recordGradingOutcome({
          proposalId: proposal.proposalId,
          recipientCount,
          gatewayDecision: approvalClassification.gatewayDecision,
          approverRole: approvalClassification.approverRole,
          ruleId: decision.ruleId,
          reasonCode: requiresApproval ? 'NEEDS_APPROVAL' : null,
          reason: approvalExplanation,
          policyVersion: decision.policyVersion,
        });
      }

      const rows = (await itemRows(item, adapters)).map((row) => `${row.label}: ${row.after}`);
      const headLine =
        gradingRun === undefined
          ? `Đã soạn đề xuất ${proposal.proposalId} phát ${args.diamonds} kim cương cho ${args.player_id} theo phiếu ${args.ticket_id}, sự cố ${args.incident_id}. Chưa có gì được ghi vào hệ thống game.`
          : `[Chấm thử ${gradingRun.gradingRunId}] Đã soạn đề xuất ${proposal.proposalId} phát ${args.diamonds} kim cương cho ${args.player_id} theo phiếu ${args.ticket_id}, sự cố ${args.incident_id}. Hệ thống game không nhận lệnh phát thật.`;
      const lines = [headLine];
      if (requiresApproval) {
        const roster = await rosterFor(context, approverRoles);
        lines.push(
          `Việc này cần trưởng nhóm ${approverDepartmentText(roster)} duyệt trước khi gửi.`,
          `${approverSentence(roster)} Sau khi bạn bấm Gửi, đề xuất chờ duyệt tối đa ${waitText(roster.waitMinutes)}.`,
        );
      }
      lines.push(
        `Đề xuất hết hạn lúc ${formatMoment(new Date(proposal.expiresAt), context.now())} (30 phút). Người yêu cầu mở link, đăng nhập giả lập, kiểm tra thẻ rồi bấm Gửi.`,
        wrapSystemData(rows.join('\n')),
        'Link xác nhận:',
        `${context.publicBaseUrl}/xac-nhan/${proposal.proposalId}`,
      );
      return {
        status: 200,
        text: lines.join('\n'),
        reasonCode: requiresApproval ? 'NEEDS_APPROVAL' : null,
        outcome: 'ok',
        proposalId: proposal.proposalId,
        objectId: null,
        ruleId: decision.ruleId,
        policyVersion: decision.policyVersion,
      };
    },
  );

  return [proposeCompensation];
}

export const GAME_PROPOSE_TOOLS: readonly RegisteredTool[] = createGameProposeTools();
