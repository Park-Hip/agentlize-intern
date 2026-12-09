import { z } from 'zod';
import {
  actionOfField,
  adapterOf,
  GameAdapter,
  GAME_PLAYER_ID_PATTERN,
  GAME_INCIDENT_ID_PATTERN,
  GAME_TICKET_ID_PATTERN,
} from '../adapters/index.js';
import { badRequest, refuse } from '../call.js';
import { ROLE_VIETNAMESE_LABELS } from '../declarations/index.js';
import { RULE_IDS } from '../policy/index.js';
import { formatMoment, itemRows } from '../proposals/card.js';
import { approvalRoster, approverSentence, waitText } from '../proposals/index.js';
import { wrapSystemData } from './block.js';
import { draftWithinPendingLimit } from './pending-limit.js';
import { defineTool } from './read-tools.js';
import type { RegisteredTool, ToolContext, ToolResult } from './types.js';

const PROPOSE_TOOL = 'propose_compensation';

const proposeInput = z.strictObject({
  player_id: z.string().trim().regex(GAME_PLAYER_ID_PATTERN).optional(),
  incident_id: z.string().trim().regex(GAME_INCIDENT_ID_PATTERN),
  ticket_id: z.string().trim().regex(GAME_TICKET_ID_PATTERN),
  diamonds: z.number().int().min(1).max(100_000),
  recipient_count: z.number().int().min(1).max(100_000).optional(),
  note: z.string().trim().max(500).optional(),
});

async function rosterFor(context: ToolContext, approverRoles: readonly string[]): Promise<Awaited<ReturnType<typeof approvalRoster>>> {
  return approvalRoster(context.adapters, context.policy, {
    employeeId: context.actor.employeeId,
    department: context.actor.department,
    departments: context.actor.departments,
    company: context.actor.company,
    leaderId: context.actor.leaderId,
    recordType: 'compensation',
    ownerDepartments: [context.actor.department],
    approverRoles,
    allowSelfApproval: context.demoQuickLogin === true,
    userRoles: context.userRoles,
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

const proposeCompensation = defineTool(
  PROPOSE_TOOL,
  'Soạn đề xuất phát kim cương theo sự cố và phiếu hỗ trợ. Với khoản đơn, truyền mã người chơi (player_id); với phiếu phát hàng loạt nhiều người chơi, truyền số người nhận (recipient_count > 1) mà không cần điền player_id. Cổng kiểm quyền, hạn mức cộng dồn và trần hàng loạt trước khi cho tự phát hoặc giữ chờ duyệt.',
  'propose',
  proposeInput,
  async (context, args) => {
    const { actor, adapters, policy, proposals, commands } = context;
    const compensation = adapterOf(adapters, 'compensation');

    for (const type of ['ticket', 'incident', 'player']) {
      const read = policy.readScope(actor.rolesFor(type), type);
      if (read.effect !== 'allow') {
        return read.reasonCode === 'POLICY_UNAVAILABLE'
          ? refuse('POLICY_UNAVAILABLE', read.ruleId)
          : refuse('NOT_PERMITTED', read.ruleId, 'Bộ luật quyền chưa khai việc đọc dữ liệu game cần thiết để soạn khoản bồi thường.');
      }
    }

    if (!(compensation instanceof GameAdapter)) {
      return refuse('POLICY_UNAVAILABLE', RULE_IDS.unavailable);
    }
    const validated = await compensation.validateCompensation({
      player: args.player_id,
      incident: args.incident_id,
      ticket: args.ticket_id,
      recipientCount: args.recipient_count,
    });
    if (!validated.ok) return invalidSource(validated.detail);

    const isBulk = validated.is_bulk;
    const recipientCount = validated.recipient_count;
    const targetPlayer = validated.player;
    const targetLabel = isBulk ? `hàng loạt ${recipientCount} người chơi` : (targetPlayer ?? 'người chơi');

    const action = actionOfField(compensation.actions, 'diamonds');
    if (action === undefined) return refuse('POLICY_UNAVAILABLE', RULE_IDS.unavailable);
    const amountLimit = policy.amountLimit('compensation');
    if (amountLimit.effect !== 'allow') return refuse('POLICY_UNAVAILABLE', amountLimit.ruleId);

    const alreadyProposed =
      !isBulk && targetPlayer !== null ? proposals.gameAmount(targetPlayer, args.incident_id, false) : 0;
    const existing = validated.granted_for_incident + alreadyProposed;
    if (!isBulk && targetPlayer !== null && amountLimit.limit > amountLimit.approvalThreshold && existing > 0 && existing + args.diamonds >= amountLimit.limit) {
      return refuse('NOT_PERMITTED', 'compensation.amount_limit_diamonds', `Tổng đề xuất và khoản đã phát cho ${targetPlayer} trong sự cố ${args.incident_id} chạm hạn mức ${amountLimit.limit} kim cương.`);
    }
    const compRoles = actor.rolesFor(compensation.type);
    const actorPayload = {
      id: actor.employeeId,
      role: actor.role,
      roles: [...compRoles],
      department: actor.department,
      departments: [...actor.departments],
      ...(actor.company === undefined ? {} : { company: actor.company }),
      status: actor.status,
      ...(actor.employeeType === undefined ? {} : { employeeType: actor.employeeType }),
    };
    const baseDecision = policy.decide({
      actor: actorPayload,
      action,
      object: {
        kind: compensation.type,
        department: actor.department,
        ...(actor.company === undefined ? {} : { company: actor.company }),
        ownerId: actor.employeeId,
        taskCount: recipientCount,
        carriedItems: 0,
      },
      context: { scope: actor.identity.scope === 'read_only' ? 'read_only' : 'read_write', caller: actor.identity.caller },
    });
    const requiresApproval = isBulk || baseDecision.effect === 'needs_approval' || args.diamonds >= amountLimit.approvalThreshold || existing + args.diamonds >= amountLimit.approvalThreshold;
    const decision = {
      ...baseDecision,
      effect:
        baseDecision.effect === 'deny'
          ? ('deny' as const)
          : requiresApproval
            ? ('needs_approval' as const)
            : baseDecision.effect,
      ruleId: !isBulk && existing > 0 && args.diamonds < amountLimit.approvalThreshold && existing + args.diamonds >= amountLimit.approvalThreshold
        ? `${baseDecision.ruleId}.cumulative`
        : requiresApproval && baseDecision.effect !== 'needs_approval' ? `${baseDecision.ruleId}.amount_threshold` : baseDecision.ruleId,
    };
    if (decision.effect === 'deny') {
      const result = refuse(
        decision.reasonCode === 'POLICY_UNAVAILABLE' ? 'POLICY_UNAVAILABLE' : 'NOT_PERMITTED',
        decision.ruleId,
        decision.reasonCode === 'POLICY_UNAVAILABLE'
          ? undefined
          : 'Bộ luật quyền không cho vai của bạn đề xuất phát kim cương. Hãy hỏi trưởng nhóm.',
      );
      return { ...result, objectId: null, policyVersion: decision.policyVersion };
    }

    const changes: Record<string, string> = {
      player: targetPlayer ?? 'ALL',
      incident: args.incident_id,
      ticket: args.ticket_id,
      diamonds: String(args.diamonds),
      ...(isBulk ? { recipient_count: String(recipientCount) } : {}),
      ...(args.note === undefined || args.note === '' ? {} : { note: args.note }),
    };
    const pendingLimit = policy.pendingLimit();
    if (pendingLimit.effect !== 'allow') return refuse('POLICY_UNAVAILABLE', pendingLimit.ruleId);
    const approverRoles = requiresApproval ? policy.approverRoles(compensation.type, action, compRoles, isBulk) : [];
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
          ? isBulk
            ? 'Phát hàng loạt bị khóa trần, bắt buộc chờ vận hành duyệt trước khi gửi tới hệ thống game.'
            : decision.ruleId.endsWith('.cumulative')
              ? `Tổng ${existing + args.diamonds} kim cương chạm ngưỡng duyệt ${amountLimit.approvalThreshold} kim cương.`
              : 'Bộ luật quyền hiện có yêu cầu trưởng nhóm duyệt khoản bồi thường trước khi gửi tới hệ thống game.'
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

    if (decision.effect === 'allow_direct' && !isBulk && targetPlayer !== null) {
      const sent = proposals.decide(
        proposal.proposalId,
        actor.employeeId,
        'confirm',
        (confirmed) => commands.createForProposal(confirmed),
        () => {
          const current = policy.decide({
            actor: actorPayload,
            action,
            object: {
              kind: compensation.type,
              department: actor.department,
              ...(actor.company === undefined ? {} : { company: actor.company }),
              ownerId: actor.employeeId,
              taskCount: recipientCount,
              carriedItems: 0,
            },
            context: { scope: actor.identity.scope === 'read_only' ? 'read_only' : 'read_write', caller: actor.identity.caller },
          });
          const currentLimit = policy.amountLimit('compensation');
          if (current.effect !== 'allow_direct' || currentLimit.effect !== 'allow') {
            return { kind: 'refuse', reason: current.reasonCode === 'POLICY_UNAVAILABLE' || currentLimit.effect !== 'allow' ? 'POLICY_UNAVAILABLE' : 'NOT_PERMITTED' };
          }
          const committed = proposals.gameAmount(targetPlayer, args.incident_id, false, proposal.proposalId);
          if (committed + validated.granted_for_incident + args.diamonds >= currentLimit.approvalThreshold) {
            return { kind: 'refuse', reason: 'NOT_PERMITTED' };
          }
          return { kind: 'write', ruleId: current.ruleId, policyVersion: current.policyVersion };
        },
      );
      if (!sent.ok) return refuse(sent.reason === 'POLICY_UNAVAILABLE' ? 'POLICY_UNAVAILABLE' : 'NOT_PERMITTED', decision.ruleId);
      return {
        status: 200,
        text: `Đã phát ${args.diamonds} kim cương cho ${targetPlayer} theo phiếu ${args.ticket_id}, sự cố ${args.incident_id}. Mã đề xuất ${proposal.proposalId}.`,
        reasonCode: null,
        outcome: 'ok',
        proposalId: proposal.proposalId,
        objectId: null,
        ruleId: decision.ruleId,
        policyVersion: decision.policyVersion,
      };
    }

    const rows = (await itemRows(item, adapters)).map((row) => `${row.label}: ${row.after}`);
    const lines = [
      `Đã soạn đề xuất ${proposal.proposalId} phát ${args.diamonds} kim cương cho ${targetLabel} theo phiếu ${args.ticket_id}, sự cố ${args.incident_id}. Chưa có gì được ghi vào hệ thống game.`,
    ];
    if (requiresApproval) {
      if (decision.ruleId.endsWith('.cumulative')) lines.push(`Tổng cộng dồn ${existing + args.diamonds} kim cương chạm ngưỡng duyệt ${amountLimit.approvalThreshold} kim cương.`);
      const roster = await rosterFor(context, approverRoles);
      const roleNames = approverRoles.map((role) => ROLE_VIETNAMESE_LABELS[role] ?? role).join(' hoặc ');
      lines.push(
        `Việc này cần vai ${roleNames || 'trưởng nhóm'} duyệt trước khi gửi.`,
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
  { resource: 'compensation' },
);

export const GAME_PROPOSE_TOOLS: readonly RegisteredTool[] = [proposeCompensation];
