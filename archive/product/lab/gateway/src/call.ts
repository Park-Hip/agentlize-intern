import { performance } from 'node:perf_hooks';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { BodyError, maskKey, refusalMessage, type ReasonCode, type ToolKind } from '@lab/shared';
import { z } from 'zod';
import { adapterOf, SystemUnavailableError, type ResourceAdapter } from './adapters/index.js';
import type { AuthorizationRegistry } from './authorization/index.js';
import type {
  Identity,
  IdentityHeaders,
  IdentityProvider,
  IdentityResult,
  KeyStore,
  PagePasswordStore,
  UserRoleStore,
} from './identity/index.js';
import {
  denyReasonFor,
  employeeCompanyOf,
  employeeDepartmentsOf,
  employeeLeaderOf,
  employeeStatusOf,
  employeeTypeOf,
  isEmployeeActive,
  namespaceOfResource,
  RULE_IDS,
  type PolicyEngine,
} from './policy/index.js';
import type { ProposalExecutor, ProposalStore } from './proposals/index.js';
import type { CommandStore } from './writes/index.js';
import type { Actor, RegisteredTool, ToolResult } from './tools/types.js';
import type { SessionStore } from './web/session-store.js';
import { newTraceId, grantOfSource, readTurnId, type TraceEntry, type TraceStore } from './trace/index.js';
import type { LabGrant } from './oauth/grants/index.js';

/** The part of a tool call that does not depend on the door it came through.
 * `POST /v1/tools/<name>` and `/mcp` both end here, so they share the catalog,
 * the permission checks, the answers and the trace line (SR8).
 */

export const UNKNOWN_TOOL = '(unknown)';

/** The header a host such as Thổ Thần attaches. Only ever written to the trace, masked. */
export const HOST_USER_HEADER = 'x-user-id';

/**
 * The OAuth surface, once the gateway knows the address it listens on. It is a
 * getter because the issuer and every published endpoint are fixed at that
 * moment, and a test gateway binds port 0.
 */
export interface OAuthRequestHandler {
  /** The RFC 9728 document a `/mcp` 401 points a client at. */
  readonly resourceMetadataUrl: string;
  /** The clients this gateway registered, so a page can name one without a second list. */
  readonly clients?: readonly { readonly clientId: string; readonly clientName: string }[] | undefined;
  /**
   * The connection page reads and revokes the grants of one signed-in person.
   * It is the narrow slice of the OAuth surface the page needs, so `call.ts`
   * never imports the OAuth module at run time.
   */
  readonly connections?: OAuthConnectionSource | undefined;
  handle(req: IncomingMessage, res: ServerResponse, path: string): Promise<boolean>;
}

/** The three calls the connection page makes on the grant store; the store itself satisfies this. */
export interface OAuthConnectionSource {
  listByEmployee(employeeId: string): readonly LabGrant[];
  revoke(grantId: string): boolean;
  isClientDisabled(clientId: string): boolean;
}

export interface GatewayDeps {
  readonly identity: IdentityProvider;
  /** The one place a proposal's source of authority is resolved, shared by the pages and the outbox. */
  readonly authorization: AuthorizationRegistry;
  /** Present when this gateway publishes OAuth discovery and issues tokens. */
  readonly oauth?: (() => OAuthRequestHandler | undefined) | undefined;
  readonly policy: PolicyEngine;
  /** The registered system adapters: one per record type, the only way a call reaches a system. */
  readonly adapters: readonly ResourceAdapter[];
  readonly trace: TraceStore;
  readonly tools: readonly RegisteredTool[];
  readonly keys: KeyStore;
  readonly pagePasswords: PagePasswordStore;
  readonly userRoles?: UserRoleStore | undefined;
  readonly proposals: ProposalStore;
  readonly sessions: SessionStore;
  /** The write commands a confirmed proposal turns into. Read by `get_request_status` and the page. */
  readonly commands: CommandStore;
  /** Takes a proposal once its owner has pressed Gửi. */
  readonly executor: ProposalExecutor;
  /** The address people open the links on; asked at the moment of use because the port may be known only after listening. */
  readonly publicBaseUrl: () => string;
  readonly demoQuickLogin?: boolean | undefined;
  readonly now: () => Date;
}

/** What the trace line needs besides the tool's own result. Filled in as the call learns it, so a failure midway keeps what is known. */
export interface Trail {
  tool: string;
  requester: string | null;
  caller: string | null;
  /** The host's `X-Lab-Turn` for this call, or null when it sent none; it groups a turn's cost. */
  turnId: string | null;
  /** The durable grant the call acted under, or null when it used a legacy key. */
  grantId: string | null;
}

export function newTrail(): Trail {
  return { tool: UNKNOWN_TOOL, requester: null, caller: null, turnId: null, grantId: null };
}

const REFUSAL_STATUS: Readonly<Partial<Record<ReasonCode, number>>> = {
  KEY_INVALID: 401,
  KEY_REVOKED: 401,
  NOT_PERMITTED: 403,
  POLICY_UNAVAILABLE: 503,
  GATEWAY_UNAVAILABLE: 502,
};

const REFUSAL_SENTENCE: Readonly<Partial<Record<ReasonCode, string>>> = {
  KEY_INVALID: 'Khoá không hợp lệ, hoặc chủ khoá không có trong danh bạ. Hãy hỏi người đã cấp khoá cho bạn.',
  KEY_REVOKED: 'Khoá này đã bị thu hồi. Hãy xin người quản lý Lab cấp khoá mới.',
  NOT_PERMITTED: 'Vai của bạn chưa được khai trong bộ luật quyền nên cổng không trả gì. Hãy hỏi người quản lý bộ luật quyền.',
  POLICY_UNAVAILABLE: 'Cổng không đọc được bộ luật quyền nên chặn mọi yêu cầu. Hãy báo người vận hành Lab.',
  GATEWAY_UNAVAILABLE: 'Cổng không nối được với danh bạ hoặc danh sách task. Hãy thử lại sau, hoặc báo người vận hành Lab.',
};

/** `sentence` replaces the default one when the caller can say more, such as who to ask. */
export function refuse(code: ReasonCode, ruleId: string, sentence?: string): ToolResult {
  return {
    status: REFUSAL_STATUS[code] ?? 403,
    text: refusalMessage(code, sentence ?? REFUSAL_SENTENCE[code] ?? 'Cổng từ chối yêu cầu này.'),
    reasonCode: code,
    outcome: 'refused',
    ruleId,
    denyReason: denyReasonFor(code, ruleId),
  };
}

/** A bad request is not a refusal of policy: no reason code, and the sentence says what to fix. */
export function badRequest(status: number, sentence: string): ToolResult {
  return { status, text: sentence, reasonCode: null, outcome: 'error', denyReason: null };
}

/**
 * Attach the gateway name to a tool answer that carries a reason code but did
 * not build the name itself, such as a write status read. A tool that already
 * decided its `denyReason` keeps it.
 */
function withDenyReason(result: ToolResult): ToolResult {
  if (result.denyReason !== undefined) return result;
  if (result.outcome === 'not_found' && result.outOfScope === true) {
    return { ...result, denyReason: denyReasonFor('NOT_PERMITTED', null) };
  }
  return { ...result, denyReason: denyReasonFor(result.reasonCode, result.ruleId ?? null) };
}

function describeInputProblem(error: z.ZodError): string {
  const parts = error.issues.map((issue) => {
    if (issue.code === 'unrecognized_keys') return `tham số không có trong tool: ${issue.keys.join(', ')}`;
    return issue.path.length > 0 ? `tham số ${issue.path.join('.')} sai` : issue.message;
  });
  return `Tham số không hợp lệ: ${parts.join('; ')}.`;
}

/**
 * Check one call and run it. `readArgs` supplies the arguments only after the
 * key and the tool name have passed, so a refused call never reads a body.
 */
async function resolveActor(
  deps: GatewayDeps,
  identity: Identity,
): Promise<{ readonly ok: true; readonly actor: Actor } | { readonly ok: false; readonly result: ToolResult }> {
  const directory = adapterOf(deps.adapters, 'employee');
  const employee = await directory.get(identity.employeeId);
  if (employee === undefined) {
    return { ok: false, result: refuse('KEY_INVALID', 'IDENTITY.NOT_IN_DIRECTORY') };
  }
  if (!isEmployeeActive(employee)) {
    return {
      ok: false,
      result: refuse(
        'NOT_PERMITTED',
        RULE_IDS.actorInactive,
        'Tài khoản nhân sự này đang bị tạm khóa hoặc đã nghỉ việc nên cổng chặn mọi yêu cầu.',
      ),
    };
  }
  const role = employee['role'];
  const department = employee['department'];
  if (typeof role !== 'string' || typeof department !== 'string') {
    return { ok: false, result: refuse('NOT_PERMITTED', RULE_IDS.roleUnknown) };
  }
  const departments = employeeDepartmentsOf(employee);
  const company = employeeCompanyOf(employee);
  const leaderId = employeeLeaderOf(employee);
  const status = employeeStatusOf(employee);
  const employeeType = employeeTypeOf(employee);
  const allRoles = [
    ...new Set([role, ...(deps.userRoles?.activeRolesFor(identity.employeeId) ?? [])]),
  ];
  const rolesFor = (type: string, target?: { readonly company?: string; readonly department?: string }): readonly string[] => {
    const extra =
      deps.userRoles?.activeRolesFor(identity.employeeId, {
        namespace: namespaceOfResource(type),
        ...(target?.company === undefined ? (company === undefined ? {} : { company }) : { company: target.company }),
        ...(target?.department === undefined ? {} : { department: target.department }),
      }) ?? [];
    return [...new Set([role, ...extra])];
  };

  const roleDecision = deps.policy.knownRole(allRoles);
  if (roleDecision.effect !== 'allow') {
    const code = roleDecision.reasonCode === 'POLICY_UNAVAILABLE' ? 'POLICY_UNAVAILABLE' : 'NOT_PERMITTED';
    return { ok: false, result: { ...refuse(code, roleDecision.ruleId), policyVersion: roleDecision.policyVersion } };
  }

  return {
    ok: true,
    actor: {
      identity,
      employeeId: identity.employeeId,
      role,
      roles: allRoles,
      department,
      departments: departments.length > 0 ? departments : [department],
      company,
      leaderId,
      status,
      employeeType,
      rolesFor,
    },
  };
}

export async function visibleToolsForIdentity(
  deps: GatewayDeps,
  identity: Identity,
): Promise<readonly RegisteredTool[]> {
  let resolved: Awaited<ReturnType<typeof resolveActor>>;
  try {
    resolved = await resolveActor(deps, identity);
  } catch (error) {
    if (error instanceof SystemUnavailableError) return [];
    throw error;
  }
  if (!resolved.ok) return [];
  const { actor } = resolved;
  const canPropose =
    identity.scope !== 'read_only' &&
    (identity.oauthScopes === undefined || identity.oauthScopes.includes('mcp:propose'));

  return deps.tools.filter((tool) => {
    if (tool.kind === 'propose' && !canPropose) return false;
    const visibility = tool.visibility;
    if (visibility === undefined) return true;
    const roles = visibility.resource === undefined ? actor.roles : actor.rolesFor(visibility.resource);
    if (visibility.resource !== undefined) {
      const read = deps.policy.readScope(roles, visibility.resource);
      if (read.effect !== 'allow') return false;
    }
    if (visibility.requiredRoles !== undefined) {
      if (!visibility.requiredRoles.some((needed) => roles.includes(needed))) return false;
    }
    return true;
  });
}

async function answerCall(
  deps: GatewayDeps,
  authenticated: IdentityResult,
  toolName: string,
  readArgs: () => Promise<unknown>,
  trail: Trail,
): Promise<ToolResult> {
  if (!authenticated.ok) return refuse(authenticated.reason, `IDENTITY.${authenticated.reason}`);
  const { identity } = authenticated;
  trail.requester = identity.employeeId;
  trail.caller = identity.caller;
  trail.grantId = grantOfSource(identity.authorization);

  const tool = deps.tools.find((candidate) => candidate.name === toolName);
  if (tool === undefined) {
    return badRequest(404, `Không có tool tên "${toolName}".`);
  }
  trail.tool = tool.name;

  let args: unknown;
  try {
    args = await readArgs();
  } catch (error) {
    if (error instanceof BodyError) {
      const sentence = error.code === 'body_too_large' ? 'Nội dung gửi lên quá lớn.' : 'Nội dung gửi lên phải là JSON.';
      return badRequest(error.status, sentence);
    }
    throw error;
  }

  const parsed = tool.inputSchema.safeParse(args);
  if (!parsed.success) {
    return badRequest(400, describeInputProblem(parsed.error));
  }

  const resolved = await resolveActor(deps, identity);
  if (!resolved.ok) return resolved.result;
  const { actor } = resolved;
  const rules = deps.policy.allowedFields(actor.rolesFor('employee'), 'employee', identity.caller);

  return tool.run(
    {
      actor,
      adapters: deps.adapters,
      policy: deps.policy,
      proposals: deps.proposals,
      commands: deps.commands,
      userRoles: deps.userRoles,
      publicBaseUrl: deps.publicBaseUrl(),
      demoQuickLogin: deps.demoQuickLogin,
      now: deps.now,
      rules,
    },
    parsed.data,
  );
}

async function answerSafely(
  deps: GatewayDeps,
  authenticated: IdentityResult,
  toolName: string,
  readArgs: () => Promise<unknown>,
  trail: Trail,
): Promise<ToolResult> {
  try {
    return withDenyReason(await answerCall(deps, authenticated, toolName, readArgs, trail));
  } catch (error) {
    if (error instanceof SystemUnavailableError) return refuse('GATEWAY_UNAVAILABLE', `SYSTEM.${error.system}`);
    console.error(`[gateway] tool call failed: ${error instanceof Error ? error.message : String(error)}`);
    return badRequest(500, 'Cổng gặp lỗi nội bộ. Hãy báo người vận hành Lab kèm mã vết.');
  }
}

/** The `x-user-id` of a request, masked like a key; null when the host sent none. */
export function maskedHostUser(headers: IdentityHeaders): string | null {
  const header = headers[HOST_USER_HEADER];
  const value = (Array.isArray(header) ? header[0] : header)?.trim();
  return value === undefined || value === '' ? null : maskKey(value);
}

export interface CallOutcome {
  readonly result: ToolResult;
  readonly traceId: string;
}

/** Thrown when the trace line cannot be written: the answer is then not returned (SR7). */
export class TraceUnavailableError extends Error {
  constructor() {
    super('trace_unavailable');
  }
}

/** Append the trace line for one call. Every door writes it before the answer leaves. */
export function writeTrace(
  deps: GatewayDeps,
  entry: TraceEntry,
  trail: Trail,
  result: ToolResult,
  hostUser: string | null,
  startedAt: number,
): string {
  const traceId = newTraceId();
  try {
    deps.trace.append({
      traceId,
      requester: trail.requester,
      caller: trail.caller,
      entry,
      tool: trail.tool,
      objectId: result.objectId ?? null,
      outcome: result.outcome,
      reasonCode: result.traceReasonCode !== undefined ? result.traceReasonCode : result.reasonCode,
      outOfScope: result.outOfScope ?? false,
      ruleId: result.ruleId ?? null,
      policyVersion: result.policyVersion ?? null,
      hostUser,
      turnId: trail.turnId,
      proposalId: result.proposalId ?? null,
      grantId: trail.grantId,
      droppedFields: result.droppedFields ?? 0,
      durationMs: performance.now() - startedAt,
    });
  } catch (error) {
    console.error(`[gateway] trace write failed: ${error instanceof Error ? error.message : String(error)}`);
    throw new TraceUnavailableError();
  }
  return traceId;
}

/**
 * One whole call for a door: check, run, trace. `authenticated` is the result
 * of the key lookup the door already made for this request.
 * Throws `TraceUnavailableError` when the line cannot be written.
 */
export async function performCall(
  deps: GatewayDeps,
  entry: TraceEntry,
  headers: IdentityHeaders,
  authenticated: IdentityResult,
  toolName: string,
  readArgs: () => Promise<unknown>,
): Promise<CallOutcome> {
  const started = performance.now();
  const trail = newTrail();
  // The header belongs to the turn, not to one door: both `/v1/tools` and `/mcp` pass their raw headers here.
  trail.turnId = readTurnId(headers);
  if (!authenticated.ok && authenticated.trace !== undefined) {
    trail.requester = authenticated.trace.employeeId;
    trail.caller = authenticated.trace.caller;
    trail.grantId = authenticated.trace.grantId;
  }
  const result = await answerSafely(deps, authenticated, toolName, readArgs, trail);
  const traceId = writeTrace(deps, entry, trail, result, maskedHostUser(headers), started);
  return { result, traceId };
}

/** One catalog entry as the gateway publishes it. `/v1/tools` shows it as is; `/mcp` renames `input_schema`. */
export interface CatalogEntry {
  readonly name: string;
  readonly description: string;
  readonly kind: ToolKind;
  readonly input_schema: Record<string, unknown>;
}

export function catalogEntries(tools: readonly RegisteredTool[]): readonly CatalogEntry[] {
  return tools.map((tool) => {
    const { $schema: _ignored, ...schema } = z.toJSONSchema(tool.inputSchema) as Record<string, unknown>;
    return { name: tool.name, description: tool.description, kind: tool.kind, input_schema: schema };
  });
}
