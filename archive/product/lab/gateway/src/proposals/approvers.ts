import {
  adapterOf,
  recordValue,
  SystemUnavailableError,
  type RecordData,
  type ResourceAdapter,
} from '../adapters/index.js';
import type { RoleScopeFilter, UserRoleStore } from '../identity/index.js';
import {
  employeeCompanyOf,
  employeeDepartmentsOf,
  employeeLeaderOf,
  employeeStatusOf,
  namespaceOfResource,
  type ApproverMode,
  type PersonRef,
  type PolicyEngine,
} from '../policy/index.js';
import type { Proposal } from './proposal-store.js';

/** Who may approve one request, and how long they have, as the rule file answers now. */
export interface ApprovalRoster {
  /** The rule file's answer. The requester is never part of it: nobody approves their own request. */
  readonly approvers: readonly PersonRef[];
  /** `approval.wait_minutes` of the rule file, 120 by default (ADR-0008 section 3.3). */
  readonly waitMinutes: number;
  readonly policyVersion: number | null;
  readonly unavailable: boolean;
  /** Whether this record type asks the requester's lead or the record owner's lead. */
  readonly approverMode: ApproverMode;
  /** The departments whose lead answers; one entry for `requester_lead`, one per owner for `owner_lead`. */
  readonly departments: readonly string[];
}

export interface ApprovalTarget {
  readonly employeeId: string;
  readonly department: string;
  readonly departments?: readonly string[];
  readonly company?: string | undefined;
  readonly leaderId?: string | null | undefined;
  readonly recordType: string;
  readonly ownerDepartments?: readonly string[];
  readonly ownerCompany?: string | undefined;
  readonly approverRoles?: readonly string[];
  readonly allowSelfApproval?: boolean | undefined;
  readonly userRoles?: UserRoleStore | undefined;
}

export function personRefs(
  people: readonly RecordData[],
  directory: ResourceAdapter,
  userRoles?: UserRoleStore,
  scope?: RoleScopeFilter,
): PersonRef[] {
  const refs: PersonRef[] = [];
  for (const person of people) {
    const id = recordValue(person, directory.fields, 'id');
    const name = recordValue(person, directory.fields, 'name');
    if (id === undefined || name === undefined) continue;
    const employeeId = String(id);
    const baseRole = String(person['role'] ?? '');
    const company = employeeCompanyOf(person);
    const departments = employeeDepartmentsOf(person);
    const department = String(person['department'] ?? departments[0] ?? '');
    const extraRoles =
      userRoles === undefined
        ? []
        : userRoles.activeRolesFor(employeeId, {
            ...(scope?.namespace === undefined ? {} : { namespace: scope.namespace }),
            ...(scope?.company === undefined ? (company === undefined ? {} : { company }) : { company: scope.company }),
            ...(scope?.department === undefined ? {} : { department: scope.department }),
          });
    const roles = [...new Set([baseRole, ...extraRoles].filter((role) => role !== ''))];
    refs.push({
      id: employeeId,
      name: String(name),
      role: baseRole,
      roles,
      department,
      departments: departments.length > 0 ? departments : [department],
      ...(company === undefined ? {} : { company }),
      leaderId: employeeLeaderOf(person),
      status: employeeStatusOf(person),
    });
  }
  return refs;
}

function uniqueDepartments(departments: readonly string[], fallback: string): readonly string[] {
  const unique = [...new Set(departments.filter((department) => department !== ''))];
  return unique.length > 0 ? unique : [fallback];
}

/**
 * The people the rule file lets approve this request, from a directory list
 * the caller already holds. The one place that turns a record type, a
 * requester and the owner departments into an approver list: it asks the rule
 * for the mode, reads the owner departments through the adapter, and removes
 * the requester so a lead who sends a request still has someone else approve it.
 */
export function rosterOf(
  policy: PolicyEngine,
  people: readonly PersonRef[],
  target: ApprovalTarget,
): ApprovalRoster {
  const requesterRef = people.find((person) => person.id === target.employeeId);
  const leaderId = target.leaderId !== undefined ? target.leaderId : requesterRef?.leaderId;
  const company = target.company !== undefined ? target.company : requesterRef?.company;
  const settings = policy.approversFor(
    {
      id: target.employeeId,
      department: target.department,
      ...(target.departments === undefined ? {} : { departments: target.departments }),
      ...(company === undefined ? {} : { company }),
      ...(leaderId === undefined ? {} : { leaderId }),
      kind: target.recordType,
    },
    [],
    target.approverRoles,
  );
  if (settings.reasonCode === 'POLICY_UNAVAILABLE') {
    return {
      approvers: [],
      waitMinutes: settings.waitMinutes,
      policyVersion: settings.policyVersion,
      unavailable: true,
      approverMode: settings.approverMode,
      departments: [],
    };
  }

  const departments =
    settings.approverMode === 'owner_lead'
      ? uniqueDepartments(target.ownerDepartments ?? [], target.department)
      : [target.department];

  const byId = new Map<string, PersonRef>();
  for (const department of departments) {
    const decision = policy.approversFor(
      {
        id: target.employeeId,
        department: target.department,
        ...(target.departments === undefined ? {} : { departments: target.departments }),
        ...(company === undefined ? {} : { company }),
        ...(leaderId === undefined ? {} : { leaderId }),
        kind: target.recordType,
        ownerDepartment: department,
        ...(target.ownerCompany === undefined ? {} : { ownerCompany: target.ownerCompany }),
      },
      people,
      target.approverRoles,
    );
    if (decision.reasonCode === 'POLICY_UNAVAILABLE') {
      return {
        approvers: [],
        waitMinutes: decision.waitMinutes,
        policyVersion: decision.policyVersion,
        unavailable: true,
        approverMode: decision.approverMode,
        departments: [],
      };
    }
    for (const person of decision.approvers) {
      if (target.allowSelfApproval === true || person.id !== target.employeeId) byId.set(person.id, person);
    }
  }

  return {
    approvers: [...byId.values()],
    waitMinutes: settings.waitMinutes,
    policyVersion: settings.policyVersion,
    unavailable: false,
    approverMode: settings.approverMode,
    departments,
  };
}

export async function approvalRoster(
  adapters: readonly ResourceAdapter[],
  policy: PolicyEngine,
  target: ApprovalTarget,
): Promise<ApprovalRoster> {
  const directory = adapterOf(adapters, 'employee');
  let people: readonly RecordData[] = [];
  try {
    people = await directory.list({});
  } catch (error) {
    if (!(error instanceof SystemUnavailableError)) throw error;
  }
  const refs = personRefs(people, directory, target.userRoles, {
    namespace: namespaceOfResource(target.recordType),
    ...(target.company === undefined ? {} : { company: target.company }),
  });
  return rosterOf(policy, refs, target);
}

/**
 * The departments that own the records of one proposal. A create has no
 * record yet, so the requester department answers, exactly as the write check
 * does (`writes/authorize.ts`). The field name comes from the adapter's
 * `ownerField`, never from a constant here.
 */
export async function ownerDepartmentsOf(
  adapters: readonly ResourceAdapter[],
  proposal: Pick<Proposal, 'recordType' | 'items'>,
  requesterDepartment: string,
  records: readonly (RecordData | undefined)[] = [],
): Promise<readonly string[]> {
  const adapter = adapterOf(adapters, proposal.recordType);
  const departments: string[] = [];
  for (const [index, item] of proposal.items.entries()) {
    if (item.kind === 'create') {
      departments.push(requesterDepartment);
      continue;
    }
    const record = records[index] ?? (await adapter.get(item.recordId));
    const owner = record === undefined ? undefined : record[adapter.ownerField];
    departments.push(owner === undefined || owner === '' ? requesterDepartment : String(owner));
  }
  return uniqueDepartments(departments, requesterDepartment);
}

export async function proposalRoster(
  adapters: readonly ResourceAdapter[],
  policy: PolicyEngine,
  people: readonly PersonRef[],
  proposal: Pick<Proposal, 'recordType' | 'items' | 'approverRoles'>,
  requester: {
    readonly employeeId: string;
    readonly department: string;
    readonly company?: string | undefined;
    readonly leaderId?: string | null | undefined;
  },
  records: readonly (RecordData | undefined)[] = [],
  allowSelfApproval = false,
): Promise<ApprovalRoster> {
  const roles = proposal.approverRoles.length === 0 ? undefined : proposal.approverRoles;
  const settings = policy.approversFor(
    {
      id: requester.employeeId,
      department: requester.department,
      ...(requester.company === undefined ? {} : { company: requester.company }),
      ...(requester.leaderId === undefined ? {} : { leaderId: requester.leaderId }),
      kind: proposal.recordType,
    },
    [],
    roles,
  );
  const ownerDepartments =
    settings.reasonCode !== 'POLICY_UNAVAILABLE' && settings.approverMode === 'owner_lead'
      ? await ownerDepartmentsOf(adapters, proposal, requester.department, records)
      : [requester.department];
  return rosterOf(policy, people, {
    employeeId: requester.employeeId,
    department: requester.department,
    ...(requester.company === undefined ? {} : { company: requester.company }),
    ...(requester.leaderId === undefined ? {} : { leaderId: requester.leaderId }),
    recordType: proposal.recordType,
    ownerDepartments,
    allowSelfApproval,
    ...(roles === undefined ? {} : { approverRoles: roles }),
  });
}

/** `2 giờ`, `30 phút`, or `1 giờ 30 phút`, for a sentence a person reads. */
export function waitText(minutes: number): string {
  if (minutes <= 0) return 'không giới hạn';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} phút`;
  if (rest === 0) return `${hours} giờ`;
  return `${hours} giờ ${rest} phút`;
}

/** `Vận hành`, or `Vận hành và Kinh doanh` when the items have two owners. */
export function approverDepartmentText(roster: ApprovalRoster): string {
  return roster.departments.length > 0 ? roster.departments.join(' và ') : 'cùng phòng';
}

/** Who to ask, in one sentence, when the roster is known. */
export function approverSentence(roster: ApprovalRoster): string {
  if (!roster.unavailable && roster.approvers.length > 0) {
    return `Người duyệt: ${roster.approvers.map((person) => person.name).join(' hoặc ')}.`;
  }
  return `Người duyệt: trưởng nhóm ${approverDepartmentText(roster)}.`;
}
