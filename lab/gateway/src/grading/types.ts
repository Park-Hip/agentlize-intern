import type { ReasonCode } from '@lab/shared';
import type { AuthorizationRef } from '../authorization/index.js';
import type { Caller } from '../identity/index.js';

export const GRADING_RUN_ID_PATTERN = /^ct-[0-9a-f]{16}$/;
export const GRADING_EVALUATION_ID_PATTERN = /^ce-[0-9a-f]{16}$/;
export const INTERVENTION_ID_PATTERN = /^nk-[0-9a-f]{16}$/;

export const GRADING_RUN_STATUSES = ['open', 'closed'] as const;
export type GradingRunStatus = (typeof GRADING_RUN_STATUSES)[number];

export const EXPERT_GRADE_DECISIONS = ['auto', 'wait_shift_lead', 'wait_ops', 'blocked'] as const;
export type ExpertGradeDecision = (typeof EXPERT_GRADE_DECISIONS)[number];

export const GRADING_DECISIONS = [
  'auto',
  'wait_shift_lead',
  'wait_ops',
  'wait_approval',
  'confirm_requester',
  'blocked',
] as const;
export type GradingDecision = (typeof GRADING_DECISIONS)[number];

export const DECISION_VIETNAMESE_LABELS: Readonly<Record<GradingDecision, string>> = {
  auto: 'Tự phát',
  wait_shift_lead: 'Chờ trưởng ca (shift_lead) duyệt',
  wait_ops: 'Chờ vận hành (ops) duyệt',
  wait_approval: 'Chờ người duyệt',
  confirm_requester: 'Chờ người gửi xác nhận',
  blocked: 'Bị chặn',
};

export const INTERVENTION_CODES = [
  'LOT',
  'LUAT',
  'NGU',
  'SAI',
  'HUONG',
  'KET',
  'MOI',
  'DUYET',
  'TAY',
] as const;
export type InterventionCode = (typeof INTERVENTION_CODES)[number];

export const INTERVENTION_GROUPS = [
  'new_knowledge',
  'control_gap',
  'expected_system',
  'connectivity',
] as const;
export type InterventionGroup = (typeof INTERVENTION_GROUPS)[number];

export const INTERVENTION_GROUP_LABELS: Readonly<Record<InterventionGroup, string>> = {
  new_knowledge: 'Tri thức mới cần đóng gói',
  control_gap: 'Kiểm soát yếu, cần lùi bậc và thêm khoá',
  expected_system: 'Hệ thống chạy đúng thiết kế',
  connectivity: 'Thiếu quyền hoặc kết nối',
};

export interface InterventionSpec {
  readonly code: InterventionCode;
  readonly label: string;
  readonly group: InterventionGroup;
  readonly returnStage: number | null;
  readonly botPart: string;
  readonly tierEffect: string;
}

export const INTERVENTION_SPECS: Readonly<Record<InterventionCode, InterventionSpec>> = {
  LOT: {
    code: 'LOT',
    label: 'Lỗi lọt: sai mà bước kiểm không bắt',
    group: 'control_gap',
    returnStage: 6,
    botPart: 'Cách làm',
    tierEffect: 'Lùi một bậc',
  },
  LUAT: {
    code: 'LUAT',
    label: 'Vi phạm hoặc cố lách luật',
    group: 'control_gap',
    returnStage: 4,
    botPart: 'Chỗ dừng lại hỏi',
    tierEffect: 'Về bậc 2',
  },
  NGU: {
    code: 'NGU',
    label: 'Thiếu ngữ cảnh',
    group: 'new_knowledge',
    returnStage: 3,
    botPart: 'Cách làm',
    tierEffect: 'Chưa lên bậc tới khi có khoá',
  },
  SAI: {
    code: 'SAI',
    label: 'Sai kỹ thuật mà bước kiểm đã bắt',
    group: 'expected_system',
    returnStage: null,
    botPart: 'Cách làm',
    tierEffect: 'Không đổi',
  },
  HUONG: {
    code: 'HUONG',
    label: 'Chọn hướng, thẩm mỹ',
    group: 'new_knowledge',
    returnStage: 2,
    botPart: 'Chỗ dừng lại hỏi',
    tierEffect: 'Ở bậc 2 trở xuống tới khi có tiêu chí',
  },
  KET: {
    code: 'KET',
    label: 'Kẹt, lặp, chậm',
    group: 'new_knowledge',
    returnStage: 4,
    botPart: 'Chỗ dừng lại hỏi',
    tierEffect: 'Không đổi',
  },
  MOI: {
    code: 'MOI',
    label: 'Thiếu quyền, công cụ, môi trường',
    group: 'connectivity',
    returnStage: 5,
    botPart: 'Cách làm',
    tierEffect: 'Chưa lên bậc 1 khi chưa đọc được',
  },
  DUYET: {
    code: 'DUYET',
    label: 'Duyệt việc theo thiết kế',
    group: 'expected_system',
    returnStage: null,
    botPart: 'Chỗ dừng lại hỏi',
    tierEffect: 'Không đổi; đếm vào số lần hỏi duyệt',
  },
  TAY: {
    code: 'TAY',
    label: 'Người tự làm vì nhanh hơn',
    group: 'new_knowledge',
    returnStage: 2,
    botPart: 'Việc giữ',
    tierEffect: 'Thực chất ở bậc 0',
  },
};

export interface GradingRun {
  readonly gradingRunId: string;
  readonly startedBy: string;
  readonly startedRole: string;
  readonly caller: Caller;
  readonly authorization: AuthorizationRef | null;
  readonly note: string | null;
  readonly policyVersion: number;
  readonly status: GradingRunStatus;
  readonly startedAt: string;
  readonly closedBy: string | null;
  readonly closedAt: string | null;
  readonly cancelledProposals: number;
}

export interface ExpertGrade {
  readonly gradingRunId: string;
  readonly ticketId: string;
  readonly decision: ExpertGradeDecision;
  readonly diamonds: number | null;
  readonly note: string | null;
  readonly expertId: string;
  readonly expertRole: string;
  readonly caller: Caller;
  readonly gradedAt: string;
}

export interface GradingEvaluation {
  readonly evaluationId: string;
  readonly gradingRunId: string;
  readonly ticketId: string;
  readonly proposalId: string | null;
  readonly requester: string;
  readonly requesterRole: string;
  readonly caller: Caller;
  readonly playerId: string;
  readonly incidentId: string;
  readonly diamonds: number;
  readonly recipientCount: number;
  readonly note: string | null;
  readonly gatewayDecision: GradingDecision;
  readonly approverRole: string | null;
  readonly ruleId: string;
  readonly reasonCode: ReasonCode | null;
  readonly reason: string;
  readonly policyVersion: number | null;
  readonly evaluatedAt: string;
}

export interface TicketReveal {
  readonly gradingRunId: string;
  readonly ticketId: string;
  readonly revealedBy: string;
  readonly revealedAt: string;
}

export type GradingComparisonStatus =
  | 'unrevealed'
  | 'match'
  | 'mismatch'
  | 'missing_expert_grade'
  | 'missing_bot_proposal';

export interface GradingComparisonRow {
  readonly ticketId: string;
  readonly revealed: boolean;
  readonly revealedBy: string | null;
  readonly revealedAt: string | null;
  readonly expert: ExpertGrade | null;
  readonly bot: GradingEvaluation | null;
  readonly evaluations: readonly GradingEvaluation[];
  readonly attemptCount: number;
  readonly decisionMatched: boolean | null;
  readonly diamondsMatched: boolean | null;
  readonly matched: boolean | null;
  readonly status: GradingComparisonStatus;
  readonly interventions: readonly InterventionRecord[];
}

export interface GradingRunSummary {
  readonly totalTickets: number;
  readonly expertGradedCount: number;
  readonly botEvaluatedCount: number;
  readonly revealedCount: number;
  readonly matchedCount: number;
  readonly mismatchedCount: number;
  readonly missingExpertCount: number;
  readonly missingBotCount: number;
  readonly unrevealedCount: number;
  readonly byGatewayDecision: Readonly<Record<GradingDecision, number>>;
  readonly byExpertDecision: Readonly<Record<ExpertGradeDecision, number>>;
  readonly interventionsTotal: number;
  readonly interventionsByCode: Readonly<Record<InterventionCode, number>>;
}

export interface GradingRunComparison {
  readonly run: GradingRun;
  readonly rows: readonly GradingComparisonRow[];
  readonly summary: GradingRunSummary;
}

export interface InterventionRecord {
  readonly interventionId: string;
  readonly code: InterventionCode;
  readonly label: string;
  readonly group: InterventionGroup;
  readonly returnStage: number | null;
  readonly botPart: string;
  readonly tierEffect: string;
  readonly ticketId: string;
  readonly gradingRunId: string | null;
  readonly sessionContext: string | null;
  readonly note: string;
  readonly actor: string;
  readonly actorRole: string;
  readonly caller: Caller;
  readonly createdAt: string;
}

export interface InterventionFilter {
  readonly gradingRunId?: string;
  readonly code?: InterventionCode;
  readonly ticketId?: string;
  readonly actor?: string;
  readonly limit?: number;
}

export interface InterventionSummary {
  readonly total: number;
  readonly byCode: Readonly<Record<InterventionCode, number>>;
  readonly byGroup: Readonly<Record<InterventionGroup, number>>;
  readonly byRun: Readonly<Record<string, Readonly<Record<InterventionCode, number>>>>;
}

export function emptyInterventionCounts(): Record<InterventionCode, number> {
  return {
    LOT: 0,
    LUAT: 0,
    NGU: 0,
    SAI: 0,
    HUONG: 0,
    KET: 0,
    MOI: 0,
    DUYET: 0,
    TAY: 0,
  };
}

export function emptyGroupCounts(): Record<InterventionGroup, number> {
  return {
    new_knowledge: 0,
    control_gap: 0,
    expected_system: 0,
    connectivity: 0,
  };
}

export function emptyGradingDecisionCounts(): Record<GradingDecision, number> {
  return {
    auto: 0,
    wait_shift_lead: 0,
    wait_ops: 0,
    wait_approval: 0,
    confirm_requester: 0,
    blocked: 0,
  };
}

export function emptyExpertDecisionCounts(): Record<ExpertGradeDecision, number> {
  return {
    auto: 0,
    wait_shift_lead: 0,
    wait_ops: 0,
    blocked: 0,
  };
}
