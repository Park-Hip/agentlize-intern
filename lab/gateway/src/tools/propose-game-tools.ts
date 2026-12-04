import { z } from 'zod';
import { actionOfField, adapterOf, GAME_PLAYER_ID_PATTERN, GAME_INCIDENT_ID_PATTERN, GAME_TICKET_ID_PATTERN } from '../adapters/index.js';
import { badRequest, refuse } from '../call.js';
import { RULE_IDS } from '../policy/index.js';
import { formatMoment, itemRows } from '../proposals/card.js';
import { approvalRoster, approverDepartmentText, approverSentence, waitText } from '../proposals/index.js';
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
});

async function rosterFor(context: ToolContext): Promise<Awaited<ReturnType<typeof approvalRoster>>> {
  return approvalRoster(context.adapters, context.policy, {
    employeeId: context.actor.employeeId,
    department: context.actor.department,
    recordType: 'compensation',
    ownerDepartments: [context.actor.department],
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

const proposeCompensation = defineTool(
  PROPOSE_TOOL,
  'Soạn đề xuất phát một khoản kim cương cho một người chơi. Bắt buộc có mã người chơi, mã sự cố và mã phiếu hỗ trợ cùng sự cố đó. Tool chỉ soạn đề xuất; người yêu cầu bấm Gửi trên trang xác nhận và trưởng nhóm bấm Duyệt nếu luật hiện có yêu cầu. Chưa có kim cương nào được phát khi tool trả lời.',
  'propose',
  proposeInput,
  async (context, args) => {
    const { actor, adapters, policy, proposals } = context;
    const compensation = adapterOf(adapters, 'compensation');
    const ticketAdapter = adapterOf(adapters, 'ticket');
    const incidentAdapter = adapterOf(adapters, 'incident');
    const playerAdapter = adapterOf(adapters, 'player');

    for (const type of ['ticket', 'incident', 'player']) {
      const read = policy.readScope(actor.role, type);
      if (read.effect !== 'allow') {
        return read.reasonCode === 'POLICY_UNAVAILABLE'
          ? refuse('POLICY_UNAVAILABLE', read.ruleId)
          : refuse('NOT_PERMITTED', read.ruleId, 'Bộ luật quyền chưa khai việc đọc dữ liệu game cần thiết để soạn khoản bồi thường.');
      }
    }

    const incident = await incidentAdapter.get(args.incident_id);
    if (incident === undefined) return invalidSource(`Không tìm thấy sự cố ${args.incident_id}; chưa soạn đề xuất.`);
    const player = await playerAdapter.get(args.player_id);
    if (player === undefined) return invalidSource(`Không tìm thấy người chơi ${args.player_id}; chưa soạn đề xuất.`);
    const ticket = await ticketAdapter.get(args.ticket_id);
    if (ticket === undefined) return invalidSource(`Không tìm thấy phiếu ${args.ticket_id}; chưa soạn đề xuất.`);
    if (String(ticket['incident']) !== args.incident_id) {
      return invalidSource(`Phiếu ${args.ticket_id} không thuộc sự cố ${args.incident_id}; chưa soạn đề xuất.`);
    }
    if (String(ticket['player']) !== args.player_id) {
      return invalidSource(`Phiếu ${args.ticket_id} không thuộc người chơi ${args.player_id}; chưa soạn đề xuất.`);
    }
    if (!affectedPlayers(incident).includes(args.player_id)) {
      return invalidSource(`Người chơi ${args.player_id} không nằm trong danh sách bị ảnh hưởng của ${args.incident_id}; chưa soạn đề xuất.`);
    }

    const action = actionOfField(compensation.actions, 'diamonds');
    if (action === undefined) return refuse('POLICY_UNAVAILABLE', RULE_IDS.unavailable);
    const decision = policy.decide({
      actor: { id: actor.employeeId, role: actor.role, department: actor.department },
      action,
      object: { kind: compensation.type, department: actor.department, taskCount: 1, carriedItems: 0 },
      context: { scope: actor.identity.scope === 'read_only' ? 'read_only' : 'read_write', caller: actor.identity.caller },
    });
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

    const requiresApproval = decision.effect === 'needs_approval';
    const changes: Record<string, string> = {
      player: args.player_id,
      incident: args.incident_id,
      ticket: args.ticket_id,
      diamonds: String(args.diamonds),
      ...(args.note === undefined || args.note === '' ? {} : { note: args.note }),
    };
    const pendingLimit = policy.pendingLimit();
    if (pendingLimit.effect !== 'allow') return refuse('POLICY_UNAVAILABLE', pendingLimit.ruleId);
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

    const rows = (await itemRows(item, adapters)).map((row) => `${row.label}: ${row.after}`);
    const lines = [
      `Đã soạn đề xuất ${proposal.proposalId} phát ${args.diamonds} kim cương cho ${args.player_id} theo phiếu ${args.ticket_id}, sự cố ${args.incident_id}. Chưa có gì được ghi vào hệ thống game.`,
    ];
    if (requiresApproval) {
      const roster = await rosterFor(context);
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

export const GAME_PROPOSE_TOOLS: readonly RegisteredTool[] = [proposeCompensation];
