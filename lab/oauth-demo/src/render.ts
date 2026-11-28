import { PERSONAS } from '@lab/shared';
import { esc } from '@lab/gateway';
import { DEMO_CLIENTS, DEMO_SCOPE, type DemoClientKey, type DemoEndpoints } from './config.js';
import { banner, layout, messagePage, momentLabel, personHtml, type Tone } from './pages.js';
import type { Connection } from './store.js';

export const SCRIPT_JOBS = [
  {
    id: 'find_minh',
    label: 'Tra danh bạ: tìm anh Minh',
    tool: 'find_employee',
    args: { name: 'Minh' },
  },
  {
    id: 'task_t12',
    label: 'Xem task T-12',
    tool: 'get_task',
    args: { task_id: 'T-12' },
  },
] as const;

export type ScriptJobId = (typeof SCRIPT_JOBS)[number]['id'];

export interface HomeView {
  readonly client: DemoClientKey;
  readonly endpoints: DemoEndpoints;
  readonly connections: readonly Connection[];
  readonly notice: { readonly text: string; readonly tone: Tone } | null;
}

export function appName(client: DemoClientKey): string {
  return DEMO_CLIENTS[client].clientName;
}

function appShell(client: DemoClientKey, body: string): string {
  return layout({ title: appName(client), appName: appName(client), body });
}

function connectionCard(connection: Connection): string {
  return `<section class="panel">
<h2>${personHtml(connection.employeeId)}</h2>
<dl>
<dt>Thẻ truy cập</dt>
<dd>Đang giữ ở máy chủ ứng dụng; trình duyệt không nhận thẻ này.</dd>
<dt>Phạm vi đã cấp</dt>
<dd><code>${esc(connection.scopes.join(' '))}</code></dd>
<dt>Kết nối lúc</dt>
<dd>${esc(momentLabel(connection.connectedAt))}</dd>
<dt>Grant</dt>
<dd><code class="nowrap">${esc(connection.grantId.slice(0, 8))}…</code></dd>
</dl>
<div class="actions">
${SCRIPT_JOBS.map(
  (job) => `<form method="post" action="/ask">
<input type="hidden" name="employee" value="${esc(connection.employeeId)}">
<input type="hidden" name="job" value="${esc(job.id)}">
<button type="submit">${esc(job.label)}</button>
</form>`,
).join('\n')}
<form method="post" action="/disconnect">
<input type="hidden" name="employee" value="${esc(connection.employeeId)}">
<button type="submit" class="danger">Ngắt kết nối</button>
</form>
</div>
</section>`;
}

function connectCards(connections: readonly Connection[]): string {
  const connected = new Set(connections.map((connection) => connection.employeeId));
  const missing = Object.values(PERSONAS).filter((persona) => !connected.has(persona.employeeId));
  if (missing.length === 0) return '<section class="panel"><p>Mọi nhân vật đã kết nối trên ứng dụng này.</p></section>';
  return `<section class="panel">
<h2>Kết nối một nhân vật</h2>
<p>Mỗi người kết nối riêng; cùng một ứng dụng giữ được nhiều người, mỗi người một thẻ riêng.</p>
<div class="actions">
${missing
  .map(
    (persona) => `<form method="get" action="/connect">
<input type="hidden" name="as" value="${esc(persona.employeeId)}">
<button type="submit" class="secondary">Kết nối ${esc(persona.fullName)} (${esc(persona.employeeId)})</button>
</form>`,
  )
  .join('\n')}
</div>
</section>`;
}

export function homePage(view: HomeView): string {
  const notice = view.notice === null ? '' : banner(view.notice.text, view.notice.tone);
  const cards =
    view.connections.length === 0
      ? '<section class="panel"><p>Chưa có ai kết nối trên ứng dụng này. Chọn một nhân vật bên dưới để bắt đầu.</p></section>'
      : view.connections.map(connectionCard).join('\n');
  return appShell(
    view.client,
    `<h1>Ứng dụng thử ${esc(appName(view.client))}</h1>
<p class="sub">Cùng một ứng dụng, cùng bộ công cụ của Lab, nhưng mỗi người giữ một thẻ truy cập riêng ở máy chủ. Đây là dữ liệu giả.</p>
${notice}
${cards}
${connectCards(view.connections)}
<p class="meta">Cổng Lab: <code>${esc(view.endpoints.issuer)}</code>. Ứng dụng đăng ký mã <code>${esc(DEMO_CLIENTS[view.client].clientId)}</code> và chỉ xin phạm vi <code>${esc(DEMO_SCOPE)}</code>.</p>`,
  );
}

export interface ScriptView {
  readonly client: DemoClientKey;
  readonly employeeId: string;
  readonly jobLabel: string;
  readonly tool: string;
  readonly replyText: string;
  readonly reasonCode: string | null;
  readonly traceId: string | null;
  readonly isError: boolean;
  readonly proposalLink: string | null;
}

export function scriptPage(view: ScriptView): string {
  const tone: Tone = view.isError ? 'bad' : 'ok';
  const link =
    view.proposalLink === null
      ? ''
      : `<p>Link xác nhận của cổng: <a href="${esc(view.proposalLink)}">${esc(view.proposalLink)}</a></p>`;
  return appShell(
    view.client,
    `<h1>Kết quả kịch bản cố định</h1>
<p class="sub">Máy chủ ứng dụng gọi công cụ bằng thẻ của <strong>${personHtml(view.employeeId)}</strong>; không gọi mô hình và không tự bấm nghiệp vụ.</p>
<div class="banner${tone === 'bad' ? ' bad' : ''}" role="${tone === 'bad' ? 'alert' : 'status'}">Công cụ <code>${esc(view.tool)}</code>${view.reasonCode === null ? '' : ` · mã ${esc(view.reasonCode)}`}${view.traceId === null ? '' : ` · vết ${esc(view.traceId)}`}</div>
<section class="panel">
<h2>${esc(view.jobLabel)}</h2>
<pre>${esc(view.replyText)}</pre>
</section>
${link}
<p class="meta"><a href="/">Về trang chính</a></p>`,
  );
}

export function appErrorPage(client: DemoClientKey, title: string, message: string, back = '/'): string {
  return messagePage({ title, appName: appName(client), body: '' }, message, 'bad', { href: back, label: 'Về trang chính' });
}
