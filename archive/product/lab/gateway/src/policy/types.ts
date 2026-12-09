import type { DenyReason, EmployeeStatus } from '@lab/shared';
import type { ClientClass, DataClass } from './data-classes.js';

export type PolicyEffect = 'allow' | 'allow_direct' | 'deny' | 'needs_approval';

export type PolicyReason = 'ALLOWED' | 'NOT_PERMITTED' | 'NEEDS_APPROVAL' | 'POLICY_UNAVAILABLE';

export interface PolicyDecision {
  readonly effect: PolicyEffect;
  readonly reasonCode: PolicyReason;
  readonly ruleId: string;
  readonly policyVersion: number | null;
  readonly denyReason: DenyReason | null;
}

export interface FieldsDecision extends PolicyDecision {
  readonly fields: readonly string[];
  readonly droppedByClient: readonly string[];
  readonly droppedUnclassified: readonly string[];
  readonly client: string;
  readonly clientClass: ClientClass | null;
  readonly ceiling: DataClass | null;
  readonly clientDeclared: boolean;
}

export interface ReadDecision extends PolicyDecision {
  readonly scope: 'self' | 'own_department' | 'own_company' | 'any' | null;
}

export interface WindowDecision extends PolicyDecision {
  readonly minutes: number;
}

export interface PendingLimitDecision extends PolicyDecision {
  readonly limit: number;
}

export interface AmountLimitDecision extends PolicyDecision {
  readonly limit: number;
  readonly approvalThreshold: number;
}

export interface PersonRef {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly roles?: readonly string[];
  readonly department: string;
  readonly departments?: readonly string[];
  readonly company?: string;
  readonly leaderId?: string | null;
  readonly status?: EmployeeStatus;
}

export type ApproverMode = 'requester_lead' | 'owner_lead' | 'direct_manager';

export interface ApproversDecision extends PolicyDecision {
  readonly approverRoles: readonly string[];
  readonly sameDepartment: boolean;
  readonly waitMinutes: number;
  readonly approverMode: ApproverMode;
  readonly department: string;
  readonly approvers: readonly PersonRef[];
}
