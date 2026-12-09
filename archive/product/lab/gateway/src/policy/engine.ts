import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ADAPTER_DECLARATIONS } from '../adapters/registry.js';
import type { RecordDeclaration } from '../adapters/types.js';
import { DATA_CLASS_RULE_SUFFIX, exceedsCeiling, LOWEST_DATA_CLASS } from './data-classes.js';
import type { ClientClass, DataClass } from './data-classes.js';
import { denyReasonFor } from './deny-reason.js';
import {
  createRulesSchema,
  policyInputSchema,
  READ_EMPLOYEE_FIELD,
} from './schema.js';
import type { PolicyInput, ReadScope, Rules } from './schema.js';
import type {
  ApproverMode,
  ApproversDecision,
  FieldsDecision,
  PendingLimitDecision,
  AmountLimitDecision,
  PersonRef,
  PolicyDecision,
  PolicyEffect,
  ReadDecision,
  WindowDecision,
} from './types.js';

export const DEFAULT_RULES_PATH = fileURLToPath(new URL('../../policy/rules.json', import.meta.url));

export const RULE_IDS = {
  unavailable: 'POLICY_UNAVAILABLE',
  inputInvalid: 'INPUT_INVALID',
  actionUnknown: 'ACTION_UNKNOWN',
  roleUnknown: 'ROLE_UNKNOWN',
  actorInactive: 'ACTOR_INACTIVE',
  scopeReadOnly: 'SCOPE_READ_ONLY',
  objectInvalid: 'OBJECT_INVALID',
} as const;

const STRICTNESS: Record<PolicyEffect, number> = { allow_direct: 0, allow: 1, needs_approval: 2, deny: 3 };
const SCOPE_RANK: Record<ReadScope, number> = { self: 0, own_department: 1, own_company: 2, any: 3 };

interface Candidate {
  readonly effect: PolicyEffect;
  readonly ruleId: string;
}

interface Vocabulary {
  readonly all: ReadonlySet<string>;
  readonly byType: ReadonlyMap<string, ReadonlySet<string>>;
  readonly fieldsByAction: ReadonlyMap<string, ReadonlyMap<string, readonly string[]>>;
}

function vocabularyOf(declarations: readonly RecordDeclaration[]): Vocabulary {
  const byType = new Map<string, ReadonlySet<string>>();
  const fieldsByAction = new Map<string, ReadonlyMap<string, readonly string[]>>();
  const all = new Set<string>([READ_EMPLOYEE_FIELD]);
  for (const declaration of declarations) {
    const actions = new Map<string, readonly string[]>();
    for (const action of declaration.actions) {
      actions.set(action.name, action.fields);
      all.add(action.name);
    }
    byType.set(declaration.type, new Set(actions.keys()));
    fieldsByAction.set(declaration.type, actions);
  }
  return { all, byType, fieldsByAction };
}

export interface PolicyEngineOptions {
  readonly rulesPath?: string;
  readonly declarations?: readonly RecordDeclaration[];
  readonly readFile?: (path: string) => string;
}

export interface Requester {
  readonly id?: string;
  readonly department: string;
  readonly departments?: readonly string[];
  readonly company?: string;
  readonly leaderId?: string | null;
  readonly kind?: string;
  readonly ownerDepartment?: string;
  readonly ownerCompany?: string;
}

export type RoleInput = string | readonly string[];

export interface PolicyEngine {
  knownRole(role: RoleInput): PolicyDecision;
  decide(input: unknown): PolicyDecision;
  readScope(role: RoleInput, type: string): ReadDecision;
  allowedFields(role: RoleInput, type: string, caller: string): FieldsDecision;
  cumulativeWindow(): WindowDecision;
  declarationWait(): WindowDecision;
  pendingLimit(): PendingLimitDecision;
  amountLimit(type: string): AmountLimitDecision;
  approverRoles(type: string, action: string, role: RoleInput, bulk?: boolean): readonly string[];
  allApproverRoles(): readonly string[];
  approversFor(requester: Requester, people: readonly PersonRef[], approverRoles?: readonly string[]): ApproversDecision;
}

export function actionRuleId(type: string, action: string, role: string): string {
  return `${type}.${action}.${role}`;
}

export function readRuleId(type: string, role: string): string {
  return `${type}.read.${role}`;
}

export function fieldsRuleId(type: string, role: string): string {
  return `${type}.fields.${role}`;
}

interface ClientChoice {
  readonly name: string;
  readonly clientClass: ClientClass | null;
  readonly ceiling: DataClass;
  readonly declared: boolean;
}

function normalizeRoleInput(role: RoleInput): readonly string[] {
  if (typeof role === 'string') return [role];
  return [...new Set(role)];
}

function clientChoice(rules: Rules, caller: string): ClientChoice {
  const profile = Object.hasOwn(rules.clients, caller) ? rules.clients[caller] : undefined;
  return profile === undefined
    ? { name: caller, clientClass: null, ceiling: LOWEST_DATA_CLASS, declared: false }
    : { name: caller, clientClass: profile.class, ceiling: profile.ceiling, declared: true };
}

function dataClassOf(resource: Rules['resources'][string] | undefined, field: string): DataClass | null {
  if (resource === undefined || !Object.hasOwn(resource.data_classes, field)) return null;
  return resource.data_classes[field] ?? null;
}

function unavailable(): PolicyDecision {
  return {
    effect: 'deny',
    reasonCode: 'POLICY_UNAVAILABLE',
    ruleId: RULE_IDS.unavailable,
    policyVersion: null,
    denyReason: denyReasonFor('POLICY_UNAVAILABLE', null),
  };
}

function decisionOf(candidate: Candidate, policyVersion: number): PolicyDecision {
  const reasonCode =
    candidate.effect === 'allow' || candidate.effect === 'allow_direct'
      ? 'ALLOWED'
      : candidate.effect === 'needs_approval'
        ? 'NEEDS_APPROVAL'
        : 'NOT_PERMITTED';
  return {
    effect: candidate.effect,
    reasonCode,
    ruleId: candidate.ruleId,
    policyVersion,
    denyReason: denyReasonFor(reasonCode === 'ALLOWED' ? null : reasonCode, candidate.ruleId),
  };
}

function deny(ruleId: string, policyVersion: number): PolicyDecision {
  return decisionOf({ effect: 'deny', ruleId }, policyVersion);
}

function strictest(candidates: readonly Candidate[]): Candidate {
  let winner: Candidate | undefined;
  for (const candidate of candidates) {
    if (winner === undefined || STRICTNESS[candidate.effect] > STRICTNESS[winner.effect]) {
      winner = candidate;
    }
  }
  if (winner === undefined) {
    throw new Error('no rule applies');
  }
  return winner;
}

function mostPermissive(candidates: readonly Candidate[]): Candidate {
  let winner: Candidate | undefined;
  for (const candidate of candidates) {
    if (winner === undefined || STRICTNESS[candidate.effect] < STRICTNESS[winner.effect]) {
      winner = candidate;
    }
  }
  if (winner === undefined) {
    throw new Error('no rule applies');
  }
  return winner;
}

function rolesOf(rules: Rules): readonly string[] {
  return [...new Set(Object.values(rules.resources).flatMap((resource) => Object.keys(resource.read)))];
}

function checkScope(
  scope: ReadScope | undefined,
  actorId: string,
  actorDepartments: readonly string[],
  actorCompany: string | undefined,
  object: PolicyInput['object'],
  baseRule: string,
  version: number,
): PolicyDecision | null {
  if (scope === 'self') {
    if (object.ownerId === undefined) return deny(RULE_IDS.objectInvalid, version);
    if (object.ownerId !== actorId) return deny(`${baseRule}.scope`, version);
    return null;
  }
  if (scope === 'own_department') {
    if (object.department === undefined) return deny(RULE_IDS.objectInvalid, version);
    if (!actorDepartments.includes(object.department)) return deny(`${baseRule}.scope`, version);
    return null;
  }
  if (scope === 'own_company') {
    if (object.company === undefined || actorCompany === undefined) return deny(RULE_IDS.objectInvalid, version);
    if (object.company !== actorCompany) return deny(`${baseRule}.scope`, version);
    return null;
  }
  return null;
}

function evaluateRoleAction(
  rules: Rules,
  role: string,
  input: PolicyInput,
  vocabulary: Vocabulary,
  client: ClientChoice,
  actorDepartments: readonly string[],
): PolicyDecision {
  const version = rules.version;
  const { actor, object } = input;
  const type = object.kind;
  const action = input.action;
  const resource = Object.hasOwn(rules.resources, type) ? rules.resources[type] : undefined;
  const cell = resource?.actions[action]?.[role];
  if (cell === undefined) {
    return deny(`${actionRuleId(type, action, role)}.undeclared`, version);
  }

  const baseRule = actionRuleId(type, action, role);
  const scopeFailure = checkScope(cell.scope, actor.id, actorDepartments, actor.company, object, baseRule, version);
  if (scopeFailure !== null) return scopeFailure;

  if (cell.effect !== 'deny') {
    const actionFields = vocabulary.fieldsByAction.get(type)?.get(action) ?? [];
    for (const field of actionFields) {
      const dataClass = dataClassOf(resource, field);
      if (dataClass === null) {
        return deny(`${baseRule}.data_class_undeclared`, version);
      }
      if (exceedsCeiling(dataClass, client.ceiling)) {
        return deny(`${baseRule}${DATA_CLASS_RULE_SUFFIX}`, version);
      }
    }
  }

  const candidates: Candidate[] = [{ effect: cell.effect, ruleId: baseRule }];
  const bulkThreshold = resource?.bulk_threshold ?? 1;
  const ownItems = object.taskCount ?? 0;
  const carriedItems = object.carriedItems ?? 0;
  if (cell.bulk !== undefined && ownItems > 0 && ownItems + carriedItems >= bulkThreshold) {
    const suffix = ownItems >= bulkThreshold ? 'bulk' : 'cumulative';
    candidates.push({ effect: cell.bulk, ruleId: `${baseRule}.${suffix}` });
  }
  let chosen = strictest(candidates);
  if (type === 'compensation' && actor.employeeType === 'intern' && chosen.effect === 'allow_direct') {
    chosen = { effect: 'needs_approval', ruleId: `${chosen.ruleId}.employee_type` };
  }
  return decisionOf(chosen, version);
}

function evaluate(rules: Rules, input: PolicyInput, vocabulary: Vocabulary): PolicyDecision {
  const version = rules.version;
  const { actor, object, context } = input;
  const client = clientChoice(rules, context.caller);

  if (actor.status !== undefined && actor.status !== 'active') {
    return deny(RULE_IDS.actorInactive, version);
  }

  if (!vocabulary.all.has(input.action)) {
    return deny(RULE_IDS.actionUnknown, version);
  }
  const action = input.action;

  const actorRoles = [...new Set([actor.role, ...(actor.roles ?? [])])];
  const actorDepartments = [...new Set([actor.department, ...(actor.departments ?? [])])];
  const knownRoles = rolesOf(rules);
  const recognizedRoles = actorRoles.filter((role) => knownRoles.includes(role));
  if (recognizedRoles.length === 0) {
    return deny(RULE_IDS.roleUnknown, version);
  }

  if (action === READ_EMPLOYEE_FIELD) {
    if (object.kind !== 'employee' || object.field === undefined) {
      return deny(RULE_IDS.objectInvalid, version);
    }
    const resource = Object.hasOwn(rules.resources, 'employee') ? rules.resources['employee'] : undefined;
    const declaredRoles = recognizedRoles.filter((role) => resource?.fields[role] !== undefined);
    if (declaredRoles.length === 0) {
      return deny(`${fieldsRuleId('employee', actor.role)}.undeclared`, version);
    }
    const matchingRole = declaredRoles.find((role) => resource?.fields[role]?.includes(object.field ?? ''));
    if (matchingRole === undefined) {
      return deny(fieldsRuleId('employee', declaredRoles[0] ?? actor.role), version);
    }
    const dataClass = dataClassOf(resource, object.field);
    if (dataClass === null) {
      return deny(`${fieldsRuleId('employee', matchingRole)}.data_class_undeclared`, version);
    }
    if (exceedsCeiling(dataClass, client.ceiling)) {
      return deny(`${fieldsRuleId('employee', matchingRole)}${DATA_CLASS_RULE_SUFFIX}`, version);
    }
    return decisionOf({ effect: 'allow', ruleId: fieldsRuleId('employee', matchingRole) }, version);
  }

  const type = object.kind;
  const known = vocabulary.byType.get(type);
  if (known === undefined || !known.has(action)) {
    return deny(RULE_IDS.objectInvalid, version);
  }

  if (context.scope === 'read_only') {
    return deny(RULE_IDS.scopeReadOnly, version);
  }

  const resource = Object.hasOwn(rules.resources, type) ? rules.resources[type] : undefined;
  const applicableRoles = recognizedRoles.filter((role) => resource?.actions[action]?.[role] !== undefined);
  if (applicableRoles.length === 0) {
    return deny(`${actionRuleId(type, action, actor.role)}.undeclared`, version);
  }
  if (applicableRoles.length === 1) {
    return evaluateRoleAction(rules, applicableRoles[0]!, input, vocabulary, client, actorDepartments);
  }

  const explicitDenyRole = applicableRoles.find((role) => resource?.actions[action]?.[role]?.effect === 'deny');
  if (explicitDenyRole !== undefined) {
    return evaluateRoleAction(rules, explicitDenyRole, input, vocabulary, client, actorDepartments);
  }

  const perRole = applicableRoles.map((role) =>
    evaluateRoleAction(rules, role, input, vocabulary, client, actorDepartments),
  );
  const chosen = mostPermissive(perRole.map((decision) => ({ effect: decision.effect, ruleId: decision.ruleId })));
  return decisionOf(chosen, version);
}

export function createPolicyEngine(options: PolicyEngineOptions = {}): PolicyEngine {
  const rulesPath = options.rulesPath ?? DEFAULT_RULES_PATH;
  const readFile = options.readFile ?? ((path: string): string => readFileSync(path, 'utf8'));
  const declarations =
    options.declarations === undefined
      ? ADAPTER_DECLARATIONS
      : [
          ...ADAPTER_DECLARATIONS.filter(
            (declaration) => !options.declarations?.some((candidate) => candidate.type === declaration.type),
          ),
          ...options.declarations,
        ];
  const schema = createRulesSchema(declarations);
  const vocabulary = vocabularyOf(declarations);

  function loadRules(): Rules {
    const text = readFile(rulesPath).replace(/^\uFEFF/, '');
    return schema.parse(JSON.parse(text));
  }

  return {
    knownRole(roleInput: RoleInput): PolicyDecision {
      try {
        const rules = loadRules();
        const known = rolesOf(rules);
        const candidates = normalizeRoleInput(roleInput);
        const matched = candidates.find((role) => known.includes(role));
        return matched !== undefined
          ? decisionOf({ effect: 'allow', ruleId: `role.${matched}` }, rules.version)
          : deny(RULE_IDS.roleUnknown, rules.version);
      } catch {
        return unavailable();
      }
    },

    decide(input: unknown): PolicyDecision {
      try {
        const rules = loadRules();
        const parsed = policyInputSchema.safeParse(input);
        if (!parsed.success) {
          return deny(RULE_IDS.inputInvalid, rules.version);
        }
        return evaluate(rules, parsed.data, vocabulary);
      } catch {
        return unavailable();
      }
    },

    readScope(roleInput: RoleInput, type: string): ReadDecision {
      try {
        const rules = loadRules();
        const known = rolesOf(rules);
        const candidates = normalizeRoleInput(roleInput);
        const recognized = candidates.filter((role) => known.includes(role));
        if (recognized.length === 0) {
          return { ...deny(RULE_IDS.roleUnknown, rules.version), scope: null };
        }
        const resource = Object.hasOwn(rules.resources, type) ? rules.resources[type] : undefined;
        let bestRole: string | undefined;
        let bestScope: ReadScope | undefined;
        for (const role of recognized) {
          const scope = resource?.read[role];
          if (scope === undefined) continue;
          if (bestScope === undefined || SCOPE_RANK[scope] > SCOPE_RANK[bestScope]) {
            bestScope = scope;
            bestRole = role;
          }
        }
        if (bestScope === undefined || bestRole === undefined) {
          return { ...deny(`${readRuleId(type, recognized[0]!)}.undeclared`, rules.version), scope: null };
        }
        return {
          ...decisionOf({ effect: 'allow', ruleId: readRuleId(type, bestRole) }, rules.version),
          scope: bestScope,
        };
      } catch {
        return { ...unavailable(), scope: null };
      }
    },

    allowedFields(roleInput: RoleInput, type: string, caller: string): FieldsDecision {
      const client = { name: caller, clientClass: null, ceiling: null, declared: false } as const;
      const empty = {
        fields: [],
        droppedByClient: [],
        droppedUnclassified: [],
        client: client.name,
        clientClass: client.clientClass,
        ceiling: client.ceiling,
        clientDeclared: client.declared,
      } as const;
      try {
        const rules = loadRules();
        const chosen = clientChoice(rules, caller);
        const withClient = {
          client: chosen.name,
          clientClass: chosen.clientClass,
          ceiling: chosen.ceiling,
          clientDeclared: chosen.declared,
        } as const;

        const known = rolesOf(rules);
        const candidates = normalizeRoleInput(roleInput);
        const recognized = candidates.filter((role) => known.includes(role));
        if (recognized.length === 0) {
          return { ...deny(RULE_IDS.roleUnknown, rules.version), ...empty, ...withClient };
        }
        const resource = Object.hasOwn(rules.resources, type) ? rules.resources[type] : undefined;
        const declaredRoles = recognized.filter((role) => resource?.fields[role] !== undefined);
        if (declaredRoles.length === 0) {
          return { ...deny(`${fieldsRuleId(type, recognized[0]!)}.undeclared`, rules.version), ...empty, ...withClient };
        }

        const mergedFields: string[] = [];
        const seen = new Set<string>();
        for (const role of declaredRoles) {
          for (const field of resource?.fields[role] ?? []) {
            if (!seen.has(field)) {
              seen.add(field);
              mergedFields.push(field);
            }
          }
        }

        const visible: string[] = [];
        const droppedByClient: string[] = [];
        const droppedUnclassified: string[] = [];
        for (const field of mergedFields) {
          const dataClass = dataClassOf(resource, field);
          if (dataClass === null) {
            droppedUnclassified.push(field);
          } else if (exceedsCeiling(dataClass, chosen.ceiling)) {
            droppedByClient.push(field);
          } else {
            visible.push(field);
          }
        }

        return {
          ...decisionOf({ effect: 'allow', ruleId: fieldsRuleId(type, declaredRoles[0]!) }, rules.version),
          fields: visible,
          droppedByClient,
          droppedUnclassified,
          ...withClient,
        };
      } catch {
        return { ...unavailable(), ...empty };
      }
    },

    cumulativeWindow(): WindowDecision {
      try {
        const rules = loadRules();
        return {
          ...decisionOf({ effect: 'allow', ruleId: 'cumulative_window_minutes' }, rules.version),
          minutes: rules.cumulative_window_minutes,
        };
      } catch {
        return { ...unavailable(), minutes: 0 };
      }
    },

    declarationWait(): WindowDecision {
      try {
        const rules = loadRules();
        return {
          ...decisionOf({ effect: 'allow', ruleId: 'declaration_wait_minutes' }, rules.version),
          minutes: rules.declaration_wait_minutes,
        };
      } catch {
        return { ...unavailable(), minutes: 0 };
      }
    },

    pendingLimit(): PendingLimitDecision {
      try {
        const rules = loadRules();
        return {
          ...decisionOf({ effect: 'allow', ruleId: 'pending_limit' }, rules.version),
          limit: rules.pending_limit,
        };
      } catch {
        return { ...unavailable(), limit: 0 };
      }
    },

    amountLimit(type: string): AmountLimitDecision {
      try {
        const rules = loadRules();
        const resource = rules.resources[type];
        if (resource?.amount_limit_diamonds === undefined || resource.approval_threshold_diamonds === undefined) {
          return { ...deny(`${type}.amount_limit.undeclared`, rules.version), limit: 0, approvalThreshold: 0 };
        }
        return {
          ...decisionOf({ effect: 'allow', ruleId: `${type}.amount_limit_diamonds` }, rules.version),
          limit: resource.amount_limit_diamonds,
          approvalThreshold: resource.approval_threshold_diamonds,
        };
      } catch {
        return { ...unavailable(), limit: 0, approvalThreshold: 0 };
      }
    },

    approverRoles(type: string, action: string, roleInput: RoleInput, bulk = false): readonly string[] {
      try {
        const rules = loadRules();
        const roles = normalizeRoleInput(roleInput);
        const collected = new Set<string>();
        let foundCell = false;
        for (const role of roles) {
          const cell = rules.resources[type]?.actions[action]?.[role];
          if (cell === undefined) continue;
          foundCell = true;
          const chosen = bulk ? cell.bulk_approver_roles : cell.approver_roles;
          for (const approver of chosen ?? rules.approval.approver_roles) collected.add(approver);
        }
        if (!foundCell) return [...rules.approval.approver_roles];
        return [...collected];
      } catch {
        return [];
      }
    },

    allApproverRoles(): readonly string[] {
      try {
        const rules = loadRules();
        const roles = new Set<string>(rules.approval.approver_roles);
        for (const resource of Object.values(rules.resources)) {
          for (const action of Object.values(resource.actions)) {
            for (const cell of Object.values(action)) {
              for (const role of cell.approver_roles ?? []) roles.add(role);
              for (const role of cell.bulk_approver_roles ?? []) roles.add(role);
            }
          }
        }
        return [...roles];
      } catch {
        return [];
      }
    },

    approversFor(requester: Requester, people: readonly PersonRef[], roleOverride?: readonly string[]): ApproversDecision {
      try {
        const rules = loadRules();
        const {
          approver_roles: configuredRoles,
          same_department: sameDepartment,
          same_company: sameCompany = false,
          wait_minutes: waitMinutes,
        } = rules.approval;
        const approverRoles = roleOverride ?? configuredRoles;
        const resource =
          requester.kind !== undefined && Object.hasOwn(rules.resources, requester.kind)
            ? rules.resources[requester.kind]
            : undefined;
        const approverMode: ApproverMode = resource?.approver ?? 'requester_lead';
        const department =
          approverMode === 'owner_lead' ? (requester.ownerDepartment ?? requester.department) : requester.department;
        const targetCompany =
          approverMode === 'owner_lead' ? (requester.ownerCompany ?? requester.company) : requester.company;
        const activePeople = people.filter((person) => person.status === undefined || person.status === 'active');

        const approvers =
          approverMode === 'direct_manager' && roleOverride === undefined
            ? requester.leaderId !== undefined && requester.leaderId !== null && requester.leaderId !== ''
              ? activePeople.filter((person) => person.id === requester.leaderId)
              : []
            : activePeople.filter((person) => {
                const personRoles = [person.role, ...(person.roles ?? [])];
                const hasRole = personRoles.some((role) => approverRoles.includes(role));
                if (!hasRole) return false;
                const personDepartments = person.departments ?? [person.department];
                if (sameDepartment && !personDepartments.includes(department)) return false;
                if (sameCompany && targetCompany !== undefined && person.company !== targetCompany) return false;
                return true;
              });

        return {
          ...decisionOf({ effect: 'allow', ruleId: 'approval' }, rules.version),
          approverRoles: [...approverRoles],
          sameDepartment,
          waitMinutes,
          approverMode,
          department,
          approvers,
        };
      } catch {
        return {
          ...unavailable(),
          approverRoles: [],
          sameDepartment: true,
          waitMinutes: 0,
          approverMode: 'requester_lead',
          department: '',
          approvers: [],
        };
      }
    },
  };
}
