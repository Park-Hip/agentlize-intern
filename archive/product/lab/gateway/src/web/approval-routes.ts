import { performance } from 'node:perf_hooks';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ReasonCode } from '@lab/shared';
import {
  adapterOf,
  recordValue,
  recordWordOf,
  SystemUnavailableError,
  type RecordData,
  type ResourceAdapter,
} from '../adapters/index.js';
import { authorizationRefusal, callerOfAuthorization, WEB_DOOR } from '../authorization/index.js';
import type { GatewayDeps } from '../call.js';
import { namespaceOfResource, type PersonRef } from '../policy/index.js';
import { formatMoment, itemLabel, itemRows, personLabel, traceObjectId } from '../proposals/card.js';
import {
  effectiveStatus,
  MAX_APPROVAL_REASON,
  ownerDepartmentsOf,
  personRefs,
  PROPOSAL_ID_PATTERN,
  proposalRoster,
  rosterOf,
  waitText,
  type Proposal,
} from '../proposals/index.js';
import { checkWrite } from '../writes/index.js';
import { grantOfSource } from '../trace/index.js';
import { readForm } from './form.js';
import {
  approvalInboxPage,
  approvalPage,
  messagePage,
  type ApprovalListItem,
  type ApprovalPageView,
  type CardItemView,
  type GameApprovalContext,
} from './html.js';
import {
  currentSession,
  loginAddress,
  redirect,
  refusalPage,
  sameOrigin,
  sendHtml,
  tokensEqual,
  traceStep,
  verifySessionPassword,
  type Step,
} from './page-util.js';

const INBOX_PATH = '/cho-duyet';
const HISTORY_HREF = '/trace';
const APPROVAL_PATH = /^\/duyet\/([^/]+?)(?:\/(duyet|tu-choi))?$/;

type ApprovalAction = 'approve' | 'reject';

const STEP_TOOL: Readonly<Record<ApprovalAction, string>> = {
  approve: 'proposal_approve',
  reject: 'proposal_reject',
};

interface DirectoryView {
  readonly directory: ResourceAdapter;
  readonly people: readonly RecordData[];
  readonly refs: readonly PersonRef[];
}

async function readDirectory(deps: GatewayDeps, recordType?: string): Promise<DirectoryView | undefined> {
  const directory = adapterOf(deps.adapters, 'employee');
  try {
    const people = await directory.list({});
    const scope = recordType === undefined ? undefined : { namespace: namespaceOfResource(recordType) };
    return { directory, people, refs: personRefs(people, directory, deps.userRoles, scope) };
  } catch (error) {
    if (error instanceof SystemUnavailableError) return undefined;
    throw error;
  }
}

function mayApproveAny(deps: GatewayDeps, refs: readonly PersonRef[], viewer: PersonRef): boolean {
  if (viewer.status !== undefined && viewer.status !== 'active') return false;
  const roles = deps.policy.allApproverRoles();
  const decision = deps.policy.approversFor(
    {
      id: viewer.id,
      department: viewer.department,
      ...(viewer.company === undefined ? {} : { company: viewer.company }),
    },
    refs,
    roles.length === 0 ? undefined : roles,
  );
  if (decision.reasonCode === 'POLICY_UNAVAILABLE') return false;
  if (decision.approvers.some((person) => person.id === viewer.id)) return true;
  return refs.some((person) => person.leaderId === viewer.id);
}

function policyUnavailable(deps: GatewayDeps, refs: readonly PersonRef[], department: string): boolean {
  return deps.policy.approversFor({ department }, refs).reasonCode === 'POLICY_UNAVAILABLE';
}

async function approvalRosterOf(
  deps: GatewayDeps,
  directoryView: DirectoryView,
  proposal: Proposal,
  requester: PersonRef,
  records: readonly (RecordData | undefined)[] = [],
) {
  const refs = personRefs(directoryView.people, directoryView.directory, deps.userRoles, {
    namespace: namespaceOfResource(proposal.recordType),
    ...(requester.company === undefined ? {} : { company: requester.company }),
  });
  return proposalRoster(
    deps.adapters,
    deps.policy,
    refs,
    proposal,
    {
      employeeId: requester.id,
      department: requester.department,
      company: requester.company,
      leaderId: requester.leaderId,
    },
    records,
    deps.demoQuickLogin === true,
  );
}

/** How the summary says one field: its adapter label, lower case first, so a new field needs no edit here. */
function fieldPhrase(adapter: ResourceAdapter, field: string): string {
  const label = adapter.fields.find((candidate) => candidate.name === field)?.label ?? field;
  return label.charAt(0).toLowerCase() + label.slice(1);
}

/** `task T-12` or `30 task`, the object the sentence is about. */
function targetOf(proposal: Proposal, adapters: readonly ResourceAdapter[]): string {
  const word = recordWordOf(adapters, proposal.recordType);
  const only = proposal.items[0];
  return proposal.items.length === 1 && only !== undefined
    ? `${word} ${itemLabel(only)}`
    : `${proposal.items.length} ${word}`;
}

/** True when every item changes exactly the same fields to the same values. */
function sameChanges(proposal: Proposal): boolean {
  const first = JSON.stringify(proposal.items[0]?.changes ?? {});
  return proposal.items.every((item) => JSON.stringify(item.changes) === first);
}

/** The new value as a person reads it; a long description is left out of the short line. */
async function valueOf(deps: GatewayDeps, field: string, value: string): Promise<string | null> {
  if (field === 'description') return null;
  if (field === 'assignee') return personLabel(deps.adapters, value);
  return value;
}

/**
 * One line that says what the proposal changes, for the lead's inbox:
 * `Đổi người phụ trách 30 task sang NV-04 Vũ Quốc Minh`, or a shorter
 * generic line when the items do not all carry the same change.
 */
async function summaryOf(deps: GatewayDeps, proposal: Proposal): Promise<string> {
  const adapter = adapterOf(deps.adapters, proposal.recordType);
  if (proposal.items.some((item) => item.kind === 'create')) {
    return `Tạo ${targetOf(proposal, deps.adapters)}`;
  }
  const fields = Object.keys(proposal.changes);
  if (fields.length === 0) return `Đổi ${targetOf(proposal, deps.adapters)}`;
  const phrases = fields.map((field) => fieldPhrase(adapter, field));
  if (!sameChanges(proposal)) {
    return `Đổi ${phrases.join(' và ')} cho ${targetOf(proposal, deps.adapters)}`;
  }

  const item = proposal.items[0];
  if (fields.length === 1) {
    const field = fields[0];
    if (field === undefined) return `Đổi ${targetOf(proposal, deps.adapters)}`;
    const value = item?.changes[field];
    const label = value === undefined ? null : await valueOf(deps, field, value);
    return label === null
      ? `Đổi ${phrases[0] ?? ''} ${targetOf(proposal, deps.adapters)}`
      : `Đổi ${phrases[0] ?? ''} ${targetOf(proposal, deps.adapters)} sang ${label}`;
  }

  const details: string[] = [];
  for (const field of fields) {
    const value = item?.changes[field];
    const label = value === undefined ? null : await valueOf(deps, field, value);
    const phrase = fieldPhrase(adapter, field);
    details.push(label === null ? phrase : `${phrase} sang ${label}`);
  }
  return `Đổi ${phrases.join(' và ')} của ${targetOf(proposal, deps.adapters)} (${details.join(', ')})`;
}

function deadlineOf(proposal: Proposal, now: Date): string {
  return proposal.approvalExpiresAt === null ? 'chưa bắt đầu' : formatMoment(new Date(proposal.approvalExpiresAt), now);
}

async function itemsOf(deps: GatewayDeps, proposal: Proposal): Promise<CardItemView[]> {
  const commands = new Map(
    deps.commands.listByProposal(proposal.proposalId).map((command) => [command.position, command]),
  );
  return Promise.all(
    proposal.items.map(async (item) => ({
      position: item.position,
      recordId: itemLabel(item),
      rows: await itemRows(item, deps.adapters),
      command: commands.get(item.position),
    })),
  );
}

async function viewerLabel(deps: GatewayDeps, employeeId: string): Promise<string> {
  return personLabel(deps.adapters, employeeId);
}

function parseStringArray(raw: unknown): readonly string[] {
  if (typeof raw !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((entry): entry is string => typeof entry === 'string') ? parsed : [];
  } catch {
    return [];
  }
}

function parseReceivedDiamonds(raw: unknown, incidentGroup: ReadonlySet<string>): number {
  if (typeof raw !== 'string') return 0;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return 0;
    return parsed.reduce((sum: number, item: unknown) => {
      if (typeof item !== 'object' || item === null) return sum;
      const row = item as Record<string, unknown>;
      const code = typeof row['incident'] === 'string' ? row['incident'] : '';
      return incidentGroup.has(code) ? sum + Number(row['diamonds'] ?? 0) : sum;
    }, 0);
  } catch {
    return 0;
  }
}

async function loadGameApprovalContext(deps: GatewayDeps, proposal: Proposal): Promise<GameApprovalContext | undefined> {
  if (proposal.recordType !== 'compensation' || proposal.items.length !== 1) return undefined;
  const incidentAdapter = deps.adapters.find((candidate) => candidate.type === 'incident');
  const playerAdapter = deps.adapters.find((candidate) => candidate.type === 'player');
  if (incidentAdapter === undefined || playerAdapter === undefined) return undefined;
  const item = proposal.items[0];
  const playerId = String(item?.changes['player'] ?? '');
  const incidentCode = String(item?.changes['incident'] ?? '');
  const requestedDiamonds = Number(item?.changes['diamonds'] ?? 0);
  if (playerId === '' || playerId === 'ALL' || incidentCode === '' || !Number.isFinite(requestedDiamonds)) return undefined;

  try {
    const [incident, player] = await Promise.all([incidentAdapter.get(incidentCode), playerAdapter.get(playerId)]);
    const groupList = incident === undefined ? [incidentCode] : parseStringArray(incident['group']);
    const groupSet = new Set(groupList.length === 0 ? [incidentCode] : groupList);
    const affectedPlayers = incident === undefined ? [] : parseStringArray(incident['affected_players']);
    const priorFromGrants = player === undefined ? 0 : parseReceivedDiamonds(player['received'], groupSet);
    const priorFromProposals = deps.proposals.gameAmount(playerId, incidentCode, false, proposal.proposalId);
    const amountLimit = deps.policy.amountLimit('compensation');

    return {
      unavailable: false,
      playerId,
      playerNickname: typeof player?.['nickname'] === 'string' ? player['nickname'] : undefined,
      playerLevel: typeof player?.['level'] === 'number' ? player['level'] : undefined,
      playerVip: player?.['vip'] === 'true' || player?.['vip'] === 1,
      incidentCode,
      incidentTitle: typeof incident?.['title'] === 'string' ? incident['title'] : undefined,
      standardDiamonds: typeof incident?.['standard_diamonds'] === 'number' ? incident['standard_diamonds'] : undefined,
      affected: incident === undefined ? false : affectedPlayers.includes(playerId),
      priorDiamonds: priorFromGrants + priorFromProposals,
      requestedDiamonds,
      thresholdDiamonds: amountLimit.effect === 'allow' ? amountLimit.approvalThreshold : undefined,
      capDiamonds: amountLimit.effect === 'allow' ? amountLimit.limit : undefined,
    };
  } catch (error) {
    if (error instanceof SystemUnavailableError) return { unavailable: true };
    throw error;
  }
}

async function buildApprovalView(
  deps: GatewayDeps,
  proposal: Proposal,
  requester: PersonRef,
  viewerLabelText: string,
  waitLabelText: string,
  self: boolean,
  demoSelfApproval: boolean,
  csrfToken: string,
  pendingCount?: number,
): Promise<ApprovalPageView> {
  const approval = proposal.approval;
  const approvalView =
    approval === null
      ? null
      : {
          actorLabel: await personLabel(deps.adapters, approval.actor),
          decision: approval.decision,
          reason: approval.reason,
        };
  const [summary, items, gameContext] = await Promise.all([
    summaryOf(deps, proposal),
    itemsOf(deps, proposal),
    loadGameApprovalContext(deps, proposal),
  ]);
  return {
    proposalId: proposal.proposalId,
    requesterLabel: `${requester.id} ${requester.name}`,
    summary,
    reason: proposal.approvalReason ?? 'Đề xuất này cần trưởng nhóm duyệt trước khi ghi.',
    expiresAtLabel:
      proposal.approvalExpiresAt === null ? null : formatMoment(new Date(proposal.approvalExpiresAt), deps.now()),
    waitLabel: waitLabelText,
    status: effectiveStatus(proposal, deps.now()),
    self,
    demoSelfApproval,
    items,
    approval: approvalView,
    csrfToken,
    gameContext,
    header: {
      viewerLabel: viewerLabelText,
      activeNav: 'inbox',
      canApprove: true,
      pendingCount,
      switchHref: loginAddress(`/duyet/${proposal.proposalId}`),
      ...(deps.demoQuickLogin === true ? { historyHref: HISTORY_HREF } : {}),
    },
  };
}

async function handleInbox(deps: GatewayDeps, req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'GET') {
    return sendHtml(res, 405, messagePage('Không hỗ trợ', 'Hộp chờ duyệt chỉ để xem.', 'bad'), { allow: 'GET' });
  }
  const active = currentSession(deps, req);
  if (active === undefined) return redirect(res, loginAddress(INBOX_PATH));

  const directoryView = await readDirectory(deps);
  if (directoryView === undefined) {
    return refusalPage(
      res,
      502,
      'GATEWAY_UNAVAILABLE',
      'Cổng không đọc được danh bạ nên chưa mở được hộp chờ duyệt. Hãy thử lại sau, hoặc báo người vận hành Lab.',
    );
  }
  const viewer = directoryView.refs.find((person) => person.id === active.session.employeeId);
  if (viewer === undefined) {
    return refusalPage(res, 403, 'NOT_PERMITTED', 'Người của phiên không còn trong danh bạ nên không mở được hộp chờ duyệt.');
  }
  if (viewer.status !== undefined && viewer.status !== 'active') {
    return refusalPage(res, 403, 'NOT_PERMITTED', 'Tài khoản nhân sự này đang bị tạm khóa hoặc đã nghỉ việc nên không mở được hộp chờ duyệt.');
  }
  if (policyUnavailable(deps, directoryView.refs, viewer.department)) {
    return refusalPage(res, 503, 'POLICY_UNAVAILABLE', 'Cổng không đọc được bộ luật quyền nên chặn hộp chờ duyệt. Hãy báo người vận hành Lab.');
  }
  if (!mayApproveAny(deps, directoryView.refs, viewer)) {
    return refusalPage(
      res,
      403,
      'NOT_PERMITTED',
      'Vai của bạn không nằm trong danh sách người duyệt của file luật, nên bạn không có hộp chờ duyệt.',
    );
  }

  const items: ApprovalListItem[] = [];
  const matched: { readonly proposal: Proposal; readonly requester: PersonRef }[] = [];
  for (const proposal of deps.proposals.listAwaitingApproval()) {
    if (deps.demoQuickLogin !== true && proposal.requester === viewer.id) continue;
    const requester = directoryView.refs.find((person) => person.id === proposal.requester);
    if (requester === undefined) continue;
    let roster: Awaited<ReturnType<typeof approvalRosterOf>>;
    try {
      roster = await approvalRosterOf(deps, directoryView, proposal, requester);
    } catch (error) {
      if (!(error instanceof SystemUnavailableError)) throw error;
      return refusalPage(
        res,
        502,
        'GATEWAY_UNAVAILABLE',
        'Cổng không đọc được bản ghi đích nên chưa biết ai duyệt đề xuất đang chờ. Hãy thử lại sau.',
      );
    }
    if (roster.unavailable) {
      return refusalPage(res, 503, 'POLICY_UNAVAILABLE', 'Cổng không đọc được bộ luật quyền nên chặn hộp chờ duyệt. Hãy báo người vận hành Lab.');
    }
    if (!roster.approvers.some((person) => person.id === viewer.id)) continue;
    matched.push({ proposal, requester });
    items.push({
      proposalId: proposal.proposalId,
      requesterLabel: `${requester.id} ${requester.name}`,
      summary: await summaryOf(deps, proposal),
      expiresAtLabel: deadlineOf(proposal, deps.now()),
      expired: effectiveStatus(proposal, deps.now()) === 'expired',
    });
  }

  const waitMinutes = deps.policy.approversFor({ department: viewer.department }, directoryView.refs).waitMinutes;
  const waitLabelText = waitText(waitMinutes);
  const viewerText = await viewerLabel(deps, viewer.id);
  const requestedSelection = new URL(req.url ?? INBOX_PATH, 'http://localhost').searchParams.get('chon') ?? '';
  const selectedMatch =
    matched.find((entry) => entry.proposal.proposalId === requestedSelection) ?? matched[0];
  const selected =
    selectedMatch === undefined
      ? undefined
      : await buildApprovalView(
          deps,
          selectedMatch.proposal,
          selectedMatch.requester,
          viewerText,
          waitLabelText,
          deps.demoQuickLogin !== true && selectedMatch.proposal.requester === viewer.id,
          deps.demoQuickLogin === true && selectedMatch.proposal.requester === viewer.id,
          active.session.csrfToken,
          items.length,
        );

  sendHtml(
    res,
    200,
    approvalInboxPage({
      viewerLabel: viewerText,
      waitLabel: waitLabelText,
      items,
      selected,
      header: {
        viewerLabel: viewerText,
        activeNav: 'inbox',
        canApprove: true,
        pendingCount: items.length,
        switchHref: loginAddress(INBOX_PATH),
        ...(deps.demoQuickLogin === true ? { historyHref: HISTORY_HREF } : {}),
      },
    }),
  );
}

async function handleApprovalPage(deps: GatewayDeps, req: IncomingMessage, res: ServerResponse, proposalId: string): Promise<void> {
  if (req.method !== 'GET') {
    return sendHtml(res, 405, messagePage('Không hỗ trợ', 'Trang duyệt chỉ để xem.', 'bad'), { allow: 'GET' });
  }
  const active = currentSession(deps, req);
  if (active === undefined) return redirect(res, loginAddress(`/duyet/${proposalId}`));

  const proposal = PROPOSAL_ID_PATTERN.test(proposalId) ? deps.proposals.get(proposalId) : undefined;
  if (proposal === undefined) return refusalPage(res, 404, null, `Không tìm thấy đề xuất ${proposalId}.`);

  const directoryView = await readDirectory(deps);
  if (directoryView === undefined) {
    return refusalPage(
      res,
      502,
      'GATEWAY_UNAVAILABLE',
      'Cổng không đọc được danh bạ nên chưa kiểm được người duyệt. Hãy thử lại sau, hoặc báo người vận hành Lab.',
    );
  }
  const viewer = directoryView.refs.find((person) => person.id === active.session.employeeId);
  const requester = directoryView.refs.find((person) => person.id === proposal.requester);
  if (viewer === undefined || requester === undefined) {
    return refusalPage(res, 403, 'NOT_PERMITTED', 'Người của phiên hoặc người yêu cầu không còn trong danh bạ nên không mở được trang duyệt.');
  }
  if (viewer.status !== undefined && viewer.status !== 'active') {
    return refusalPage(res, 403, 'NOT_PERMITTED', 'Tài khoản nhân sự này đang bị tạm khóa hoặc đã nghỉ việc nên không mở được trang duyệt.');
  }
  if (policyUnavailable(deps, directoryView.refs, requester.department)) {
    return refusalPage(res, 503, 'POLICY_UNAVAILABLE', 'Cổng không đọc được bộ luật quyền nên chặn trang duyệt. Hãy báo người vận hành Lab.');
  }
  const self = deps.demoQuickLogin !== true && proposal.requester === viewer.id;
  if (!self) {
    let roster: Awaited<ReturnType<typeof approvalRosterOf>>;
    try {
      roster = await approvalRosterOf(deps, directoryView, proposal, requester);
    } catch (error) {
      if (!(error instanceof SystemUnavailableError)) throw error;
      return refusalPage(
        res,
        502,
        'GATEWAY_UNAVAILABLE',
        'Cổng không đọc được bản ghi đích nên chưa kiểm được người duyệt. Hãy thử lại sau, hoặc báo người vận hành Lab.',
      );
    }
    if (roster.unavailable) {
      return refusalPage(res, 503, 'POLICY_UNAVAILABLE', 'Cổng không đọc được bộ luật quyền nên chặn trang duyệt. Hãy báo người vận hành Lab.');
    }
    if (!roster.approvers.some((person) => person.id === viewer.id)) {
      return refusalPage(
        res,
        403,
        'NOT_PERMITTED',
        'Bạn không thuộc vai được duyệt đề xuất này, nên không mở được trang duyệt.',
      );
    }
  }
  if (!self && proposal.approvalExpiresAt === null) {
    return refusalPage(res, 403, 'NOT_PERMITTED', 'Đề xuất chưa được người yêu cầu bấm Gửi nên chưa vào bước duyệt.');
  }

  const waitMinutes = deps.policy.approversFor({ department: requester.department }, directoryView.refs).waitMinutes;
  const viewerText = await viewerLabel(deps, viewer.id);
  const view = await buildApprovalView(
    deps,
    proposal,
    requester,
    viewerText,
    waitText(waitMinutes),
    self,
    deps.demoQuickLogin === true && proposal.requester === viewer.id,
    active.session.csrfToken,
  );
  sendHtml(res, 200, approvalPage(view));
}

const REFUSAL: Readonly<Record<string, { status: number; code: ReasonCode | null; sentence: string }>> = {
  NOT_FOUND: { status: 404, code: null, sentence: 'Không tìm thấy đề xuất này.' },
  NOT_PERMITTED: {
    status: 403,
    code: 'NOT_PERMITTED',
    sentence: 'Bạn không phải người duyệt của đề xuất này, hoặc bộ luật không còn cho người yêu cầu làm việc này.',
  },
  SELF_APPROVAL: {
    status: 403,
    code: 'SELF_APPROVAL',
    sentence: 'Bạn là người yêu cầu nên không tự duyệt được. Hãy nhờ một trưởng nhóm khác cùng phòng.',
  },
  APPROVAL_EXPIRED: {
    status: 410,
    code: 'APPROVAL_EXPIRED',
    sentence: 'Đề xuất đã hết hạn chờ duyệt nên không ghi được. Người yêu cầu cần nhờ AI soạn lại.',
  },
  APPROVAL_USED: {
    status: 409,
    code: 'APPROVAL_USED',
    sentence: 'Đề xuất này đã được duyệt hoặc từ chối, và mỗi đề xuất chỉ có một lời duyệt.',
  },
  CONTENT_CHANGED: {
    status: 409,
    code: 'CONTENT_CHANGED',
    sentence: 'Nội dung đề xuất không còn khớp với lúc soạn nên cổng không duyệt. Hãy nhờ người yêu cầu soạn lại.',
  },
};

/** A press of Duyệt or Từ chối: checks, one transaction, then the page. */
async function handleApprovalPress(
  deps: GatewayDeps,
  req: IncomingMessage,
  res: ServerResponse,
  proposalId: string,
  action: ApprovalAction,
): Promise<void> {
  const started = performance.now();
  const tool = STEP_TOOL[action];
  if (req.method !== 'POST') {
    return sendHtml(res, 405, messagePage('Không hỗ trợ', 'Nút này chỉ nhận POST.', 'bad'), { allow: 'POST' });
  }
  const active = currentSession(deps, req);
  const proposal = PROPOSAL_ID_PATTERN.test(proposalId) ? deps.proposals.get(proposalId) : undefined;
  const refused = (status: number, code: ReasonCode | null, ruleId: string, sentence: string): void => {
    const trace: Step = {
      tool,
      requester: active?.session.employeeId ?? null,
      caller: proposal === undefined ? null : callerOfAuthorization(deps.authorization, proposal, WEB_DOOR),
      taskId: traceObjectId(proposal),
      proposalId: proposal?.proposalId ?? null,
      grantId: grantOfSource(proposal?.authorization),
      outcome: code !== null ? 'refused' : status === 404 ? 'not_found' : 'error',
      reasonCode: code,
      ruleId,
      policyVersion: proposal?.policyVersion ?? null,
    };
    traceStep(deps, started, trace);
    refusalPage(res, status, code, sentence);
  };

  if (!sameOrigin(deps, req)) {
    return refused(403, 'NOT_PERMITTED', 'WEB.ORIGIN', 'Yêu cầu đến từ một trang khác nên bị từ chối.');
  }
  if (active === undefined) {
    return refused(401, 'NOT_PERMITTED', 'WEB.NO_SESSION', 'Bạn chưa đăng nhập hoặc phiên đã hết. Hãy đăng nhập lại rồi mở lại trang duyệt.');
  }

  const form = await readForm(req);
  const csrf = form?.get('csrf') ?? '';
  if (form === undefined || !tokensEqual(csrf, active.session.csrfToken)) {
    return refused(403, 'NOT_PERMITTED', 'WEB.CSRF', 'Thiếu hoặc sai mã chống giả mạo. Hãy mở lại trang duyệt rồi bấm lại.');
  }
  const session = verifySessionPassword(deps, active);
  if (!session.ok) return refused(401, session.code, session.ruleId, session.sentence);

  if (proposal === undefined) return refused(404, null, 'WEB.NOT_FOUND', `Không tìm thấy đề xuất ${proposalId}.`);

  // A revoked or missing source blocks both buttons, not only a lead's approval:
  // no write starts from a proposal whose authority no longer stands.
  const authorization = deps.authorization.resolve(proposal.authorization, WEB_DOOR);
  if (!authorization.ok) {
    const refusal = authorizationRefusal(authorization.reason);
    return refused(refusal.status, refusal.code, refusal.ruleId, refusal.sentence);
  }

  const directoryView = await readDirectory(deps);
  if (directoryView === undefined) {
    return refused(
      502,
      'GATEWAY_UNAVAILABLE',
      'WEB.SYSTEM.directory',
      'Cổng không đọc được danh bạ nên chưa kiểm được người duyệt và không ghi gì. Hãy thử lại sau.',
    );
  }
  const viewer = directoryView.refs.find((person) => person.id === active.session.employeeId);
  const requester = directoryView.refs.find((person) => person.id === proposal.requester);
  if (viewer === undefined || requester === undefined) {
    return refused(403, 'NOT_PERMITTED', 'WEB.NOT_IN_DIRECTORY', 'Người của phiên hoặc người yêu cầu không còn trong danh bạ nên không duyệt được.');
  }
  if (viewer.status !== undefined && viewer.status !== 'active') {
    return refused(403, 'NOT_PERMITTED', 'ACTOR_INACTIVE', 'Tài khoản nhân sự này đang bị tạm khóa hoặc đã nghỉ việc nên không duyệt được.');
  }

  const reasonText = (form.get('reason') ?? '').trim();
  if (reasonText.length > MAX_APPROVAL_REASON) {
    const what = action === 'approve' ? 'Ghi chú khi duyệt' : 'Lý do từ chối';
    return refused(400, null, 'WEB.REASON_TOO_LONG', `${what} dài quá ${MAX_APPROVAL_REASON} ký tự nên chưa lưu gì. Hãy rút ngắn rồi bấm lại.`);
  }

  // The rule file, the directory and the target records are read again; `allowed`
  // runs inside the store's transaction, so a rule edited mid-press cannot pass.
  const settings = deps.policy.approversFor({ department: requester.department, kind: proposal.recordType }, []);
  if (settings.reasonCode === 'POLICY_UNAVAILABLE') {
    return refused(
      503,
      'POLICY_UNAVAILABLE',
      'WEB.POLICY_UNAVAILABLE',
      'Cổng không đọc được bộ luật quyền nên không duyệt. Hãy báo người vận hành Lab.',
    );
  }
  const recordsAdapter = adapterOf(deps.adapters, proposal.recordType);
  let currentRecords: (RecordData | undefined)[] = [];
  // A rejection needs the owner department too when the rule file asks the record owner's lead.
  if (action === 'approve' || settings.approverMode === 'owner_lead') {
    try {
      currentRecords = await Promise.all(
        proposal.items.map(async (item) => (item.kind === 'create' ? undefined : recordsAdapter.get(item.recordId))),
      );
    } catch (error) {
      if (!(error instanceof SystemUnavailableError)) throw error;
      return refused(
        502,
        'GATEWAY_UNAVAILABLE',
        `WEB.SYSTEM.${error.system}`,
        'Cổng không đọc được bản ghi đích nên chưa duyệt và chưa ghi gì. Hãy thử lại sau.',
      );
    }
  }
  let ownerDepartments: readonly string[];
  try {
    ownerDepartments =
      settings.approverMode === 'owner_lead'
        ? await ownerDepartmentsOf(deps.adapters, proposal, requester.department, currentRecords)
        : [requester.department];
  } catch (error) {
    if (!(error instanceof SystemUnavailableError)) throw error;
    return refused(
      502,
      'GATEWAY_UNAVAILABLE',
      `WEB.SYSTEM.${error.system}`,
      'Cổng không đọc được bản ghi đích nên chưa biết người duyệt và chưa ghi gì. Hãy thử lại sau.',
    );
  }
  const requesterRecord = directoryView.people.find(
    (person) => String(recordValue(person, directoryView.directory.fields, 'id')) === proposal.requester,
  );
  if (requesterRecord === undefined) {
    return refused(403, 'NOT_PERMITTED', 'WEB.NOT_IN_DIRECTORY', 'Người yêu cầu không còn trong danh bạ nên không duyệt được.');
  }

  const scopedRefs = personRefs(directoryView.people, directoryView.directory, deps.userRoles, {
    namespace: namespaceOfResource(proposal.recordType),
    ...(requester.company === undefined ? {} : { company: requester.company }),
  });
  const gameContext = action === 'approve' ? await loadGameApprovalContext(deps, proposal) : undefined;
  const pendingAtRead = deps.proposals.gameAmount(String(proposal.changes['player']), String(proposal.changes['incident']), false, proposal.proposalId);
  let problem: string | undefined;
  const allowed = (): boolean => {
    const roster = rosterOf(deps.policy, scopedRefs, {
      employeeId: requester.id,
      department: requester.department,
      company: requester.company,
      leaderId: requester.leaderId,
      recordType: proposal.recordType,
      ownerDepartments,
      allowSelfApproval: deps.demoQuickLogin === true,
      ...(proposal.approverRoles.length === 0 ? {} : { approverRoles: proposal.approverRoles }),
    });
    if (roster.unavailable) {
      problem = 'Cổng không đọc được bộ luật quyền nên không duyệt. Hãy báo người vận hành Lab.';
      return false;
    }
    if (!roster.approvers.some((person) => person.id === viewer.id)) {
      problem = 'Bạn không còn thuộc vai được duyệt đề xuất này theo file luật hiện tại.';
      return false;
    }
    if (action === 'approve') {
      if (proposal.recordType === 'compensation' && proposal.changes['player'] !== 'ALL') {
        const limit = deps.policy.amountLimit('compensation');
        if (limit.effect !== 'allow' || gameContext === undefined || gameContext.unavailable) {
          problem = 'Không kiểm được hạn mức game.';
          return false;
        }
        const priorPending = deps.proposals.gameAmount(String(proposal.changes['player']), String(proposal.changes['incident']), false, proposal.proposalId);
        const total = (gameContext.priorDiamonds ?? 0) - pendingAtRead + priorPending + Number(proposal.changes['diamonds']);
        if (limit.limit > limit.approvalThreshold && total - Number(proposal.changes['diamonds']) > 0 && total >= limit.limit) {
          problem = 'Tổng cộng dồn đã chạm trần cứng.';
          return false;
        }
      }
      const check = checkWrite({
        proposal,
        authorization,
        employee: requesterRecord,
        adapter: recordsAdapter,
        records: currentRecords,
        policy: deps.policy,
        userRoles: deps.userRoles,
      });
      if (!check.ok) {
        problem = check.sentence;
        return false;
      }
    }
    return true;
  };

  const record = (decided: Proposal): void => {
    traceStep(deps, started, {
      tool,
      requester: viewer.id,
      caller: callerOfAuthorization(deps.authorization, proposal, WEB_DOOR),
      taskId: traceObjectId(decided),
      proposalId: decided.proposalId,
      grantId: grantOfSource(decided.authorization),
      outcome: 'ok',
      reasonCode: null,
      ruleId: action === 'approve' ? 'WEB.APPROVE' : 'WEB.REJECT',
      policyVersion: decided.policyVersion,
    });
    // Only an approval writes; the commands join this transaction, so a crash cannot separate them.
    if (action === 'approve') deps.commands.createForProposal(decided);
  };

  const note = reasonText === '' ? null : reasonText;
  const allowSelfApproval = deps.demoQuickLogin === true;
  const result =
    action === 'approve'
      ? deps.proposals.approve(proposal.proposalId, viewer.id, note, allowed, record, allowSelfApproval)
      : deps.proposals.reject(proposal.proposalId, viewer.id, note, allowed, record, allowSelfApproval);

  if (!result.ok) {
    const known = REFUSAL[result.reason];
    if (known === undefined) {
      return refused(500, null, `WEB.${result.reason}`, 'Cổng không xử lý được lời duyệt. Hãy báo người vận hành Lab.');
    }
    const sentence = result.reason === 'NOT_PERMITTED' && problem !== undefined ? problem : known.sentence;
    return refused(known.status, known.code, `WEB.${result.reason}`, sentence);
  }

  // The commands exist from the approval transaction; this only wakes the background loop and answers.
  if (action === 'approve') await deps.executor.execute(result.proposal);
  redirect(res, `/duyet/${result.proposal.proposalId}`);
}

/**
 * The two pages of the approval step. Returns false for a path that is not
 * one of them. Only the two buttons (POST) change anything, and only from a
 * session, with its CSRF token, of a person the rule file names as approver.
 */
export async function handleApprovalPages(
  deps: GatewayDeps,
  req: IncomingMessage,
  res: ServerResponse,
  path: string,
): Promise<boolean> {
  if (path === INBOX_PATH) {
    await handleInbox(deps, req, res);
    return true;
  }
  const match = APPROVAL_PATH.exec(path);
  if (match === null) return false;
  const proposalId = match[1] ?? '';
  const action = match[2];
  if (action === undefined) await handleApprovalPage(deps, req, res, proposalId);
  else await handleApprovalPress(deps, req, res, proposalId, action === 'duyet' ? 'approve' : 'reject');
  return true;
}
