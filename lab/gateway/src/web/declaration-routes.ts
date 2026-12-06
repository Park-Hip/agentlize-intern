import { performance } from 'node:perf_hooks';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ReasonCode } from '@lab/shared';
import { adapterOf, SystemUnavailableError } from '../adapters/index.js';
import { authorizationRefusal, callerOfAuthorization, WEB_DOOR } from '../authorization/index.js';
import type { GatewayDeps } from '../call.js';
import {
  applyDeclarationToRules,
  DECLARATION_ID_PATTERN,
  declarationRuntimeOf,
  ROLE_VIETNAMESE_LABELS,
  roleLabelWithCode,
  type StoredDeclaration,
} from '../declarations/index.js';
import { historyVersions, loadRules, namespaceOfResource, writeRules, type PersonRef } from '../policy/index.js';
import { formatMoment, personLabel } from '../proposals/card.js';
import { personRefs } from '../proposals/index.js';
import { grantOfSource } from '../trace/index.js';
import { readForm } from './form.js';
import { banner, esc, layout, messagePage } from './html.js';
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
} from './page-util.js';

export const DECLARATION_NEXT_PATTERN = /^\/xac-nhan\/loi-khai\/lk-[0-9a-f]{16}$/;
const DECLARATION_PATH = /^\/xac-nhan\/loi-khai\/([^/]+?)(?:\/(xac-nhan))?$/;

type DeclarationPageState = 'pending' | 'confirmed' | 'expired' | 'stale';

interface DeclarationPageView {
  readonly declaration: StoredDeclaration;
  readonly requesterLabel: string;
  readonly viewerLabel: string;
  readonly confirmerLabel: string | null;
  readonly expiresAtLabel: string;
  readonly confirmedAtLabel: string | null;
  readonly activePolicyVersion: number;
  readonly state: DeclarationPageState;
  readonly csrfToken: string;
  readonly demoQuickLogin: boolean;
}

async function readDirectoryPeople(deps: GatewayDeps): Promise<readonly PersonRef[] | undefined> {
  const directory = adapterOf(deps.adapters, 'employee');
  try {
    const people = await directory.list({});
    return personRefs(people, directory, deps.userRoles, { namespace: namespaceOfResource('compensation') });
  } catch (error) {
    if (error instanceof SystemUnavailableError) return undefined;
    throw error;
  }
}

function hasShiftLeadRole(viewer: PersonRef): boolean {
  if (viewer.status !== undefined && viewer.status !== 'active') return false;
  return [viewer.role, ...(viewer.roles ?? [])].includes('shift_lead');
}

const LOCK_SVG = '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none"><rect x="3" y="7" width="10" height="7" rx="1.8" stroke="currentColor" stroke-width="1.6"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

function renderRulesSummary(declaration: StoredDeclaration, demoQuickLogin: boolean): string {
  const { rules } = declaration;
  const approverLabel = demoQuickLogin
    ? (ROLE_VIETNAMESE_LABELS[rules.approver_role] ?? rules.approver_role)
    : roleLabelWithCode(rules.approver_role);
  const bulkApproverLabel = demoQuickLogin
    ? (ROLE_VIETNAMESE_LABELS[rules.bulk_approver_role] ?? rules.bulk_approver_role)
    : roleLabelWithCode(rules.bulk_approver_role);
  const underDetail =
    rules.amount_limit_diamonds === rules.approval_threshold_diamonds
      ? `Bot tự phát ngay vào hộp thư. Tổng cộng dồn từ ${rules.amount_limit_diamonds} kim cương cho mỗi người chơi trong cùng sự cố cần duyệt.`
      : `Bot tự phát ngay; chặn cộng dồn từ ${rules.amount_limit_diamonds} kim cương trở lên cho mỗi người chơi trong cùng sự cố.`;
  return `<div class="tier-list">
<div class="tier-row">
<span class="pill ok"><span class="dot"></span>Tự phát ngay</span>
<div class="tier-detail"><strong>Dưới ${esc(String(rules.approval_threshold_diamonds))} kim cương</strong><span>${esc(underDetail)}</span></div>
</div>
<div class="tier-row">
<span class="pill warn"><span class="dot"></span>Dừng chờ duyệt</span>
<div class="tier-detail"><strong>Từ ${esc(String(rules.approval_threshold_diamonds))} kim cương trở lên</strong><span>Chuyển sang hộp Chờ tôi duyệt của <strong>${esc(approverLabel)}</strong> trước khi phát.</span></div>
</div>
<div class="tier-row">
<span class="pill lock">${LOCK_SVG}Khóa cứng</span>
<div class="tier-detail"><strong>Phát hàng loạt</strong><span>Luôn chờ <strong>${esc(bulkApproverLabel)}</strong> duyệt (khóa trần, không thể hạ mức).</span></div>
</div>
</div>`;
}

function renderDeclarationPage(view: DeclarationPageView): string {
  const { declaration } = view;
  const title = 'Xác nhận giới hạn cho bot';
  let statusBanner = '';
  let actionBlock = '';

  if (view.state === 'confirmed') {
    const who = view.confirmerLabel ?? declaration.confirmedBy ?? 'Trưởng ca';
    const when = view.confirmedAtLabel === null ? '' : ` lúc ${view.confirmedAtLabel}`;
    statusBanner = `${banner(
      `Đã áp dụng giới hạn mới (${who} xác nhận${when}). Bạn có thể quay lại khung chat để tiếp tục.`,
      'ok',
    )}
<div class="actions" style="margin:0 0 1rem"><a class="btn secondary" href="/cho-duyet">Mở hộp Chờ tôi duyệt</a></div>`;
  } else if (view.state === 'expired') {
    statusBanner = banner(
      'CHƯA THỰC HIỆN [APPROVAL_EXPIRED] Lời khai đã hết hạn xác nhận nên giới hạn cũ giữ nguyên. Hãy nhờ bot gửi lại link mới.',
      'bad',
    );
  } else if (view.state === 'stale') {
    statusBanner = banner(
      `CHƯA THỰC HIỆN [TARGET_CHANGED] Giới hạn đã thay đổi sang bản ${view.activePolicyVersion} sau khi tạo link này. Hãy nhờ bot gửi lại link mới.`,
      'bad',
    );
  } else {
    actionBlock = `<div class="slip-foot">
<div class="slip-foot-row">
<div class="actions">
<form method="post" action="/xac-nhan/loi-khai/${esc(declaration.declarationId)}/xac-nhan">
<input type="hidden" name="csrf" value="${esc(view.csrfToken)}">
<button type="submit">Xác nhận áp dụng giới hạn</button>
</form>
</div>
<p class="meta">Áp dụng ngay sau khi bấm · Hết hạn lúc ${esc(view.expiresAtLabel)}.</p>
</div>
</div>
`;
  }

  const metaSection = `<section class="slip-body slip-section">
<p class="meta">Mã lời khai <code>${esc(declaration.declarationId)}</code> · Bản luật gốc ${esc(String(declaration.baseVersion))}.</p>
</section>`;

  const currentPath = `/xac-nhan/loi-khai/${declaration.declarationId}`;
  return layout(
    title,
    `<h1>${esc(title)}</h1>
<p class="sub">Đang xem với vai ${esc(view.viewerLabel)}. Giới hạn chỉ có hiệu lực sau khi bạn bấm xác nhận.</p>
${statusBanner}
<article class="slip ${view.state === 'pending' ? 'pending' : view.state === 'confirmed' ? 'done' : 'stopped'}">
<section class="slip-body">
<p class="band-label">Lời khai bạn vừa nói với bot</p>
<blockquote class="said">${esc(declaration.plainText)}</blockquote>
</section>
<section class="slip-body slip-section">
<p class="band-label">Cổng sẽ thực thi cứng ba mức</p>
${renderRulesSummary(declaration, view.demoQuickLogin)}
</section>
${metaSection}${actionBlock}</article>`,
    undefined,
    false,
    {
      viewerLabel: view.viewerLabel,
      activeNav: 'declaration',
      canApprove: true,
      switchHref: loginAddress(currentPath),
    },
  );
}

async function handleDeclarationView(
  deps: GatewayDeps,
  req: IncomingMessage,
  res: ServerResponse,
  declarationId: string,
): Promise<void> {
  if (req.method !== 'GET') {
    return sendHtml(res, 405, messagePage('Không hỗ trợ', 'Trang xác nhận lời khai chỉ để xem.', 'bad'), {
      allow: 'GET',
    });
  }

  const pagePath = `/xac-nhan/loi-khai/${encodeURIComponent(declarationId)}`;
  const active = currentSession(deps, req);
  if (active === undefined) {
    return redirect(res, loginAddress(pagePath));
  }

  const runtime = declarationRuntimeOf(deps.trace);
  if (runtime === undefined) {
    return refusalPage(res, 503, 'POLICY_UNAVAILABLE', 'Cổng chưa bật bộ lưu lời khai.');
  }

  runtime.declarations.expireDue('web');

  const people = await readDirectoryPeople(deps);
  if (people === undefined) {
    return refusalPage(
      res,
      502,
      'GATEWAY_UNAVAILABLE',
      'Cổng không đọc được danh bạ nên chưa kiểm được vai trưởng ca. Hãy thử lại sau.',
    );
  }
  const viewer = people.find((person) => person.id === active.session.employeeId);
  if (viewer === undefined) {
    return refusalPage(res, 403, 'NOT_PERMITTED', 'Người của phiên không còn trong danh bạ nên không mở được trang xác nhận lời khai.');
  }
  if (!hasShiftLeadRole(viewer)) {
    return refusalPage(
      res,
      403,
      'NOT_PERMITTED',
      'Chỉ người có vai trưởng ca (shift_lead) mới được xem và xác nhận lời khai.',
    );
  }

  const declaration = DECLARATION_ID_PATTERN.test(declarationId)
    ? runtime.declarations.get(declarationId, 'web')
    : undefined;
  if (declaration === undefined) {
    return refusalPage(res, 404, null, `Không tìm thấy lời khai ${declarationId}.`);
  }

  const loaded = loadRules(runtime.rulesPath);
  if (!loaded.ok) {
    return refusalPage(res, 503, 'POLICY_UNAVAILABLE', 'Cổng không đọc được bộ luật quyền hiện tại.');
  }

  const state: DeclarationPageState =
    declaration.status === 'confirmed'
      ? 'confirmed'
      : declaration.status === 'expired'
        ? 'expired'
        : declaration.baseVersion !== loaded.rules.version
          ? 'stale'
          : 'pending';

  const confirmerLabel =
    declaration.confirmedBy === null ? null : await personLabel(deps.adapters, declaration.confirmedBy);
  const confirmedAtLabel =
    declaration.confirmedAt === null ? null : formatMoment(new Date(declaration.confirmedAt), deps.now());

  sendHtml(
    res,
    200,
    renderDeclarationPage({
      declaration,
      requesterLabel: await personLabel(deps.adapters, declaration.requester),
      viewerLabel: await personLabel(deps.adapters, viewer.id),
      confirmerLabel,
      expiresAtLabel: formatMoment(new Date(declaration.expiresAt), deps.now()),
      confirmedAtLabel,
      activePolicyVersion: loaded.rules.version,
      state,
      csrfToken: active.session.csrfToken,
      demoQuickLogin: deps.demoQuickLogin === true,
    }),
  );
}

async function handleDeclarationConfirm(
  deps: GatewayDeps,
  req: IncomingMessage,
  res: ServerResponse,
  declarationId: string,
): Promise<void> {
  const started = performance.now();
  if (req.method !== 'POST') {
    return sendHtml(res, 405, messagePage('Không hỗ trợ', 'Nút xác nhận lời khai chỉ nhận POST.', 'bad'), {
      allow: 'POST',
    });
  }

  const runtime = declarationRuntimeOf(deps.trace);
  if (runtime !== undefined) {
    runtime.declarations.expireDue('web');
  }

  const active = currentSession(deps, req);
  const stored =
    runtime !== undefined && DECLARATION_ID_PATTERN.test(declarationId)
      ? runtime.declarations.get(declarationId, 'web')
      : undefined;

  const refused = (status: number, code: ReasonCode | null, ruleId: string, sentence: string): void => {
    traceStep(deps, started, {
      tool: 'declaration_confirm',
      requester: active?.session.employeeId ?? null,
      caller: stored === undefined ? null : callerOfAuthorization(deps.authorization, stored, WEB_DOOR),
      taskId: stored?.declarationId ?? (DECLARATION_ID_PATTERN.test(declarationId) ? declarationId : null),
      proposalId: null,
      grantId: grantOfSource(stored?.authorization),
      outcome: code !== null ? 'refused' : status === 404 ? 'not_found' : 'error',
      reasonCode: code,
      ruleId,
      policyVersion: stored?.baseVersion ?? null,
    });
    refusalPage(res, status, code, sentence);
  };

  if (!sameOrigin(deps, req)) {
    return refused(403, 'NOT_PERMITTED', 'WEB.ORIGIN', 'Yêu cầu đến từ một trang khác nên bị từ chối.');
  }
  if (active === undefined) {
    return refused(
      401,
      'NOT_PERMITTED',
      'WEB.NO_SESSION',
      'Bạn chưa đăng nhập hoặc phiên đã hết. Hãy đăng nhập lại rồi mở lại trang xác nhận lời khai.',
    );
  }

  const form = await readForm(req);
  const csrf = form?.get('csrf') ?? '';
  if (form === undefined || !tokensEqual(csrf, active.session.csrfToken)) {
    return refused(403, 'NOT_PERMITTED', 'WEB.CSRF', 'Thiếu hoặc sai mã chống giả mạo. Hãy mở lại trang rồi bấm lại.');
  }

  const session = verifySessionPassword(deps, active);
  if (!session.ok) {
    return refused(401, session.code, session.ruleId, session.sentence);
  }

  if (runtime === undefined) {
    return refused(503, 'POLICY_UNAVAILABLE', 'WEB.POLICY_UNAVAILABLE', 'Cổng chưa bật bộ lưu lời khai.');
  }
  if (stored === undefined) {
    return refused(404, null, 'WEB.NOT_FOUND', `Không tìm thấy lời khai ${declarationId}.`);
  }

  const people = await readDirectoryPeople(deps);
  if (people === undefined) {
    return refused(
      502,
      'GATEWAY_UNAVAILABLE',
      'WEB.SYSTEM.directory',
      'Cổng không đọc được danh bạ nên chưa kiểm được vai trưởng ca và chưa đổi luật.',
    );
  }
  const viewer = people.find((person) => person.id === active.session.employeeId);
  if (viewer === undefined) {
    return refused(403, 'NOT_PERMITTED', 'WEB.NOT_IN_DIRECTORY', 'Người của phiên không còn trong danh bạ nên không xác nhận được.');
  }
  if (!hasShiftLeadRole(viewer)) {
    return refused(
      403,
      'NOT_PERMITTED',
      'DECLARATION.NOT_SHIFT_LEAD',
      'Chỉ người có vai trưởng ca (shift_lead) mới được xác nhận lời khai.',
    );
  }

  const authorization = deps.authorization.resolve(stored.authorization, WEB_DOOR);
  if (!authorization.ok) {
    const refusal = authorizationRefusal(authorization.reason);
    return refused(refusal.status, refusal.code, refusal.ruleId, refusal.sentence);
  }

  if (stored.status === 'confirmed') {
    return refused(409, 'APPROVAL_USED', 'DECLARATION.ALREADY_CONFIRMED', 'Lời khai này đã được xác nhận trước đó.');
  }
  if (stored.status === 'expired') {
    return refused(
      410,
      'APPROVAL_EXPIRED',
      'WEB.APPROVAL_EXPIRED',
      'Lời khai đã hết hạn xác nhận nên cổng không đổi luật. Hãy nhờ bot gửi lại lời khai mới.',
    );
  }

  const loaded = loadRules(runtime.rulesPath);
  if (!loaded.ok) {
    return refused(
      503,
      'POLICY_UNAVAILABLE',
      'WEB.POLICY_UNAVAILABLE',
      'Cổng không đọc được bộ luật quyền hiện tại nên chưa xác nhận lời khai.',
    );
  }

  if (stored.baseVersion !== loaded.rules.version) {
    return refused(
      409,
      'TARGET_CHANGED',
      'DECLARATION.STALE_VERSION',
      `Bộ luật quyền đã sang phiên bản ${loaded.rules.version} trong khi lời khai soạn trên phiên bản ${stored.baseVersion} nên không xác nhận được nữa.`,
    );
  }

  const highest = Math.max(loaded.rules.version, ...historyVersions(runtime.rulesPath));
  const nextVersion = highest + 1;
  const nextRules = applyDeclarationToRules(loaded.rules, stored.rules, nextVersion);

  const confirmed = runtime.declarations.confirm(
    stored.declarationId,
    viewer.id,
    nextVersion,
    (updated) => {
      traceStep(deps, started, {
        tool: 'declaration_confirm',
        requester: viewer.id,
        caller: authorization.grant.caller,
        taskId: updated.declarationId,
        proposalId: null,
        grantId: grantOfSource(updated.authorization),
        outcome: 'ok',
        reasonCode: null,
        ruleId: 'DECLARATION.CONFIRM',
        policyVersion: nextVersion,
      });
      writeRules(runtime.rulesPath, nextRules);
    },
  );

  if (!confirmed.ok) {
    if (confirmed.reason === 'EXPIRED') {
      return refused(
        410,
        'APPROVAL_EXPIRED',
        'WEB.APPROVAL_EXPIRED',
        'Lời khai đã hết hạn xác nhận nên cổng không đổi luật.',
      );
    }
    if (confirmed.reason === 'ALREADY_CONFIRMED') {
      return refused(409, 'APPROVAL_USED', 'DECLARATION.ALREADY_CONFIRMED', 'Lời khai này đã được xác nhận trước đó.');
    }
    return refused(404, null, 'WEB.NOT_FOUND', `Không tìm thấy lời khai ${declarationId}.`);
  }

  redirect(res, `/xac-nhan/loi-khai/${confirmed.declaration.declarationId}`);
}

export async function handleDeclarationPages(
  deps: GatewayDeps,
  req: IncomingMessage,
  res: ServerResponse,
  path: string,
): Promise<boolean> {
  const match = DECLARATION_PATH.exec(path);
  if (match === null) return false;
  let declarationId: string;
  try {
    declarationId = decodeURIComponent(match[1] ?? '');
  } catch {
    declarationId = '';
  }
  const action = match[2];
  if (action === undefined) {
    await handleDeclarationView(deps, req, res, declarationId);
  } else {
    await handleDeclarationConfirm(deps, req, res, declarationId);
  }
  return true;
}
