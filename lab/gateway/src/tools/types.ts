import type { DenyReason, EmployeeStatus, EmployeeType, GatewayStatus, ReasonCode, ToolDefinition } from '@lab/shared';
import type { ResourceAdapter } from '../adapters/index.js';
import type { FieldsDecision, PolicyEngine } from '../policy/index.js';
import type { ProposalStore } from '../proposals/index.js';
import type { TraceOutcome } from '../trace/index.js';
import type { Identity, UserRoleStore } from '../identity/index.js';
import type { CommandStore } from '../writes/command-store.js';

export interface Actor {
  readonly identity: Identity;
  readonly employeeId: string;
  readonly role: string;
  readonly roles: readonly string[];
  readonly department: string;
  readonly departments: readonly string[];
  readonly company?: string | undefined;
  readonly leaderId?: string | null | undefined;
  readonly status: EmployeeStatus;
  readonly employeeType?: EmployeeType | undefined;
  rolesFor(type: string, target?: { readonly company?: string; readonly department?: string }): readonly string[];
}

export interface ToolContext {
  readonly actor: Actor;
  readonly adapters: readonly ResourceAdapter[];
  readonly policy: PolicyEngine;
  readonly proposals: ProposalStore;
  readonly commands: CommandStore;
  readonly userRoles?: UserRoleStore | undefined;
  readonly publicBaseUrl: string;
  readonly demoQuickLogin?: boolean | undefined;
  readonly now: () => Date;
  readonly rules: FieldsDecision;
}

/** Everything a tool says about one call. The HTTP layer turns it into the response and the trace line. */
export interface ToolResult {
  readonly status: number;
  readonly text: string;
  readonly reasonCode: ReasonCode | null;
  readonly outcome: TraceOutcome;
  readonly objectId?: string | null;
  /** The reason the trace keeps when it differs from the one the caller sees. */
  readonly traceReasonCode?: ReasonCode | null;
  readonly outOfScope?: boolean;
  /** The proposal this call drafted or asked about, so the trace line can be followed from draft to send. */
  readonly proposalId?: string | null;
  readonly ruleId?: string | null;
  readonly policyVersion?: number | null;
  /** The gateway's own name for a refusal or a withheld field (ADR-0010 section 3.5). */
  readonly denyReason?: DenyReason | null;
  /** Distinct field names the client ceiling removed from this answer (ADR-0010 section 3.6). */
  readonly droppedFields?: number;
  /** The status of a proposal in the gateway's vocabulary, from the one mapping in `gateway-status.ts`. */
  readonly gatewayStatus?: GatewayStatus | null;
  /** True when the answer carries free text read from a system, such as a task description. */
  readonly untrustedContent?: boolean;
  /** True when free text in the answer was cut at the length limit. */
  readonly truncated?: boolean;
}

/** A catalog entry plus the code that answers it. The catalog the callers see is `ToolDefinition`. */
export interface RegisteredTool extends ToolDefinition {
  /** Validates `args` against `inputSchema` again, so the handler never sees an unchecked value. */
  run(context: ToolContext, args: unknown): Promise<ToolResult>;
}
