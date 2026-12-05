import { GAME_PERSONAS, PERSONAS } from '@lab/shared';
import { formatClock, type CardRow } from '../proposals/card.js';
import type { ProposalStatus } from '../proposals/index.js';
import type { WriteCommand } from '../writes/command-store.js';
import { THEME_CSS } from './theme.js';

/** Escape the five characters that can open a tag or leave an attribute. Every value that reaches a page goes through this. */
export function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * The headers every page of the lab sends: nothing loads from outside, nothing
 * can be framed, and the browser does not guess a content type. The console
 * sends the same set (ADR-0006 section 3.1).
 *
 * `same-origin` rather than `no-referrer`: Chrome sends `Origin: null` on a form
 * POST when the page says `no-referrer`, and the Origin check of the buttons and
 * the confirmation pages would then refuse every real browser. `same-origin`
 * still sends no referrer to another site, and the CSP already forbids loading
 * anything from one.
 */
export const PAGE_SECURITY_HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'same-origin',
} as const;

/**
 * The interaction pages keep every directive of `PAGE_SECURITY_HEADERS` except
 * `form-action`. Their own form posts to this origin, but the provider answers
 * with a redirect to the client, which sits on another origin; Chrome cancels a
 * form navigation whose redirect `form-action 'self'` forbids, with
 * `net::ERR_ABORTED` (research section 7.5, ADR-0011 section 2). The form action
 * is a fixed server path, never a value from the request.
 */
export const INTERACTION_SECURITY_HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'same-origin',
} as const;

const STYLE = `${THEME_CSS}
.bar{background:var(--bar-bg);color:var(--bar-text)}
.bar-inner{max-width:46rem;margin:0 auto;padding:.75rem 1.25rem;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:.25rem 1rem}
.brand{font-family:var(--display);font-weight:650;font-size:1rem;letter-spacing:-.005em}
.bar small{color:var(--bar-muted);font-size:.8125rem}
main{max-width:46rem;margin:0 auto;padding:2rem 1.25rem 3.5rem}
.bar-inner.wide,main.wide{max-width:64rem}
.sub+.sub{margin-top:-1.1rem}
.slip{background:var(--panel);border:1px solid var(--line);border-top:4px solid var(--line-strong);border-radius:10px;margin:0 0 1.25rem;overflow:hidden}
.slip.pending{border-top-color:var(--accent)}
.slip.waiting{border-top-color:var(--warn-line)}
.slip.done{border-top-color:var(--ok-line)}
.slip.stopped{border-top-color:var(--bad-line)}
.slip-body{padding:.5rem 1.35rem 1.1rem;overflow-x:auto}
.slip-body>.meta:last-child{margin-bottom:0}
.slip-section{border-top:1px solid var(--line);padding-top:1.1rem}
.slip-body>h2:first-child{margin-top:.75rem}
.slip-foot{border-top:1px solid var(--line);background:var(--sunken);padding:1rem 1.35rem 1.1rem}
.slip-foot .actions{margin:0}
.slip-foot .meta{margin:.65rem 0 0}
.diff th[scope=row]{font-weight:600;color:var(--text);white-space:nowrap}
.diff td.v{white-space:pre-wrap;overflow-wrap:anywhere}
.diff td.before{color:var(--muted)}
.diff td.after{font-weight:600}
.diff td.after>span{background:var(--accent-soft);border-radius:4px;padding:.08rem .35rem;margin:0 -.35rem;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.diff td.result{color:var(--muted)}
.diff.create th[scope=row]{width:16rem}
td.code{font-weight:600;white-space:nowrap}
.group-line{margin:.75rem 0 .35rem}
.ids{display:flex;flex-wrap:wrap;gap:.3rem;list-style:none;padding:0;margin:0 0 .75rem}
.ids li{font-size:.8125rem;font-weight:600;font-variant-numeric:tabular-nums;border:1px solid var(--line);background:var(--sunken);border-radius:5px;padding:.05rem .45rem}
details.all-items{margin:.75rem 0 0;border-top:1px solid var(--line);padding-top:.6rem}
details.all-items summary{cursor:pointer;color:var(--accent);font-weight:600;font-size:.9375rem}
details.all-items[open] summary{margin-bottom:.5rem}
.reason{margin:0 0 1.25rem}
.decide{display:grid;grid-template-columns:1fr;gap:1rem;margin:0 0 1rem}
@media (min-width:48rem){.decide{grid-template-columns:repeat(2,minmax(0,1fr))}}
.decide .panel{margin:0;display:flex;flex-direction:column}
.decide h2{margin-bottom:.6rem}
.decide textarea{min-height:4.5rem}
.decide .actions{margin-top:.75rem}
.login{max-width:28rem;margin:0 auto}
.login select,.login input{margin:0 0 1rem}
.login button{width:100%}
.inbox td{vertical-align:middle}
.inbox td.nowrap{white-space:nowrap}
.inbox .late{color:var(--bad-text);font-weight:600}
.rules th[scope=row]{width:17rem;font-weight:600}
.rules td.v{white-space:pre-wrap}
.said{border-left:3px solid var(--accent);padding:.1rem 0 .1rem .9rem;margin:0 0 1rem;font-size:1.05rem}
.readback{color:var(--muted);margin:0 0 1rem}
.preview td{white-space:nowrap}
.preview td.v{white-space:normal}
.preview tr.changed td{background:var(--accent-soft)}
.quick-roles{display:grid;gap:.75rem;margin:0 0 1.25rem}
.quick-role-btn{width:100%;text-align:left;display:flex;flex-direction:column;gap:.2rem;padding:.95rem 1.1rem;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius);cursor:pointer;font-weight:400}
.quick-role-btn:hover{border-color:var(--accent);background:var(--accent-soft)}
.quick-role-btn strong{font-size:1rem;color:var(--ink)}
.quick-role-btn span{font-size:.875rem;color:var(--muted)}
.summary-list{list-style:none;padding:0;margin:0 0 1.15rem;display:grid;gap:.55rem}
.summary-list li{padding:.65rem .85rem;background:var(--bg);border:1px solid var(--line);border-radius:var(--radius)}
footer{color:var(--muted);font-size:.8125rem;margin-top:2.5rem}
@media (max-width:40rem){
main{padding:1.5rem 1rem 3rem}
h1{font-size:1.45rem}
.panel{padding:1rem}
.slip-body{padding:.25rem 1rem 1rem}
.slip-foot{padding:.9rem 1rem 1rem}
.slip-foot .actions,.decide .actions{flex-direction:column;align-items:stretch}
thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
table,tbody,tr,th,td{display:block;width:auto}
tbody tr{border-bottom:1px solid var(--line);padding:.7rem 0}
tbody tr:last-child{border-bottom:0}
tbody th,tbody td{border-bottom:0;padding:.1rem 0}
tbody td::before{content:attr(data-label);display:block;font-size:.75rem;font-weight:600;color:var(--muted)}
.diff tbody tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.2rem 1rem}
.diff tbody th,.diff td.code{grid-column:1/-1}
.diff td.code::before{display:none}
.diff td.code{font-size:.8125rem;color:var(--muted)}
.inbox td.nowrap,.preview td{white-space:normal}
.preview tbody tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.25rem 1rem;padding:.75rem .5rem}
.rules th[scope=row]{width:auto}
}
`;

export function layout(title: string, body: string, refreshSeconds?: number, wide = false): string {
  const refresh = refreshSeconds === undefined ? '' : `<meta http-equiv="refresh" content="${refreshSeconds}">\n`;
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${refresh}<title>${esc(title)} - Lab kết nối</title>
<style>${STYLE}</style>
</head>
<body>
<header class="bar"><div class="bar-inner${wide ? ' wide' : ''}"><span class="brand">Lab kết nối</span><small>Bản thử, dữ liệu giả</small></div></header>
<main${wide ? ' class="wide"' : ''}>
${body}
</main>
</body>
</html>
`;
}

export type Tone = 'info' | 'ok' | 'bad';

export function banner(text: string, tone: Tone): string {
  return `<div class="banner${tone === 'info' ? '' : ` ${tone}`}" role="${tone === 'bad' ? 'alert' : 'status'}">${esc(text)}</div>`;
}

/** A page that only says one thing: a refusal, an error or a finished step. */
export function messagePage(title: string, message: string, tone: Tone, link?: { href: string; label: string }): string {
  const next = link === undefined ? '' : `<p><a href="${esc(link.href)}">${esc(link.label)}</a></p>`;
  return layout(title, `<h1>${esc(title)}</h1>\n${banner(message, tone)}\n${next}`);
}

/**
 * The `<option>` list of the six characters, as every login page shows them:
 * `Full Name (NV-xx)`, with the signed-in one pre-selected. One copy of this
 * markup keeps the gateway login page and the OAuth login page identical.
 */
export function personaOptions(selected?: string): string {
  const group = (label: string, people: readonly { readonly employeeId: string; readonly fullName: string }[]): string =>
    `<optgroup label="${esc(label)}">\n${people
      .map(
        (persona) =>
          `<option value="${esc(persona.employeeId)}"${persona.employeeId === selected ? ' selected' : ''}>${esc(persona.fullName)} (${esc(persona.employeeId)})</option>`,
      )
      .join('\n')}\n</optgroup>`;
  return `${group('Văn phòng', Object.values(PERSONAS))}\n${group('Hỗ trợ game', Object.values(GAME_PERSONAS))}`;
}

const DEMO_ROLE_DESCRIPTIONS: Readonly<Record<string, { readonly title: string; readonly hint: string }>> = {
  'NV-21': { title: 'Chị Thu · Trưởng ca', hint: 'Xác nhận giới hạn bot và duyệt khoản lớn' },
  'NV-22': { title: 'Anh Nam · Vận hành', hint: 'Duyệt các lệnh phát hàng loạt' },
  'NV-23': { title: 'Nhân viên trực ca', hint: 'Dùng khi chạy thử bot để khoản lớn gửi lên Chị Thu duyệt' },
};

export function demoQuickLoginButtons(action: string, hidden: Readonly<Record<string, string>> = {}): string {
  const extraInputs = Object.entries(hidden)
    .filter(([, value]) => value !== '')
    .map(([name, value]) => `<input type="hidden" name="${esc(name)}" value="${esc(value)}">`)
    .join('\n');
  const forms = Object.values(GAME_PERSONAS)
    .map((persona) => {
      const copy = DEMO_ROLE_DESCRIPTIONS[persona.employeeId] ?? {
        title: `${persona.fullName} (${persona.employeeId})`,
        hint: persona.department,
      };
      return `<form method="post" action="${esc(action)}">
<input type="hidden" name="employee" value="${esc(persona.employeeId)}">
<input type="hidden" name="quick" value="1">
${extraInputs}
<button type="submit" class="quick-role-btn"><strong>${esc(copy.title)}</strong><span>${esc(copy.hint)}</span></button>
</form>`;
    })
    .join('\n');
  return `<div class="quick-roles">\n${forms}\n</div>`;
}

export function loginPage(next: string, error?: string, selected?: string, demoQuickLogin = false): string {
  const options = personaOptions(selected);
  if (demoQuickLogin) {
    return layout(
      'Chọn vai để tiếp tục',
      `<div class="login">
<h1>Chọn vai để tiếp tục</h1>
<p class="sub">Bấm chọn 1 vai mô phỏng để vào thẳng trang xác nhận hoặc duyệt (chế độ thử nhanh, không cần mật khẩu).</p>
${error === undefined ? '' : banner(error, 'bad')}
${demoQuickLoginButtons('/dang-nhap', { next })}
<details class="all-items"><summary>Đăng nhập bằng mật khẩu trang (vai khác)</summary>
<form class="panel" method="post" action="/dang-nhap">
<label for="employee">Nhân vật</label>
<select id="employee" name="employee" required>
${options}
</select>
<label for="password">Mật khẩu trang</label>
<input id="password" name="password" type="password" autocomplete="off" required placeholder="trang_...">
<input type="hidden" name="next" value="${esc(next)}">
<button type="submit">Đăng nhập giả lập</button>
</form>
</details>
<p class="meta">Người duyệt có thể mở <a href="/cho-duyet">hộp Chờ tôi duyệt</a> sau khi chọn vai.</p>
</div>`,
    );
  }
  return layout(
    'Đăng nhập giả lập',
    `<div class="login">
<h1>Đăng nhập giả lập</h1>
<p class="sub">Chọn nhân vật rồi dán mật khẩu trang của nhân vật đó. Đây không phải đăng nhập thật: cổng chỉ kiểm mật khẩu đúng người rồi mở một phiên 15 phút. Khoá công cụ <code>lab_</code> không mở được trang này.</p>
${error === undefined ? '' : banner(error, 'bad')}
<form class="panel" method="post" action="/dang-nhap">
<label for="employee">Nhân vật</label>
<select id="employee" name="employee" required>
${options}
</select>
<label for="password">Mật khẩu trang</label>
<input id="password" name="password" type="password" autocomplete="off" required placeholder="trang_...">
<input type="hidden" name="next" value="${esc(next)}">
<button type="submit">Đăng nhập giả lập</button>
</form>
<p class="meta">Người duyệt mở <a href="/cho-duyet">hộp Chờ tôi duyệt</a> sau khi đăng nhập.</p>
</div>`,
  );
}

/** One item of a proposal: its rows and, after a write starts, the result of its own write command. */
export interface CardItemView {
  readonly position: number;
  readonly recordId: string;
  readonly rows: readonly CardRow[];
  readonly command?: WriteCommand | undefined;
}

export interface CardView {
  readonly proposalId: string;
  readonly requesterLabel: string;
  readonly items: readonly CardItemView[];
  /** The deadline of the step the proposal is on: Gửi for a draft, the lead for a waiting one. */
  readonly expiresAtLabel: string;
  readonly status: ProposalStatus;
  readonly requiresApproval: boolean;
  /** `2 giờ`, from `approval.wait_minutes`. */
  readonly waitLabel: string;
  /** Names of the people the rule file lets approve this request now. */
  readonly approvers: readonly string[];
  readonly approvalExpiresAtLabel: string | null;
  readonly approval: { readonly actorLabel: string; readonly decision: 'approve' | 'reject'; readonly reason: string | null } | null;
  readonly csrfToken: string;
}

const STATUS_BANNER: Readonly<Record<'cancelled' | 'expired', { text: string; tone: Tone }>> = {
  cancelled: { text: 'Đề xuất đã bị huỷ. Hãy nhờ AI soạn lại với nội dung đã sửa.', tone: 'info' },
  expired: { text: 'CHƯA THỰC HIỆN [APPROVAL_EXPIRED] Đề xuất đã hết hạn. Hãy nhờ AI soạn lại.', tone: 'bad' },
};

/** What the page says about the write command: written, still unknown, or not carried out with the reason. */
const COMMAND_BANNER: Readonly<Record<string, { text: string; tone: Tone }>> = {
  TARGET_CHANGED: {
    text: 'CHƯA THỰC HIỆN [TARGET_CHANGED] Bản ghi đã bị người khác sửa sau khi đề xuất được soạn nên cổng không ghi. Hãy nhờ AI soạn lại với dữ liệu mới.',
    tone: 'bad',
  },
  CONTENT_CHANGED: {
    text: 'CHƯA THỰC HIỆN [CONTENT_CHANGED] Nội dung đề xuất không còn khớp với lúc soạn nên cổng không ghi. Hãy nhờ AI soạn lại.',
    tone: 'bad',
  },
  GATEWAY_UNAVAILABLE: {
    text: 'CHƯA THỰC HIỆN [GATEWAY_UNAVAILABLE] Hệ thống đích từ chối lệnh hoặc trả lời không đọc được nên cổng không ghi. Hãy báo người vận hành Lab.',
    tone: 'bad',
  },
};

function resultOf(item: CardItemView): string {
  const command = item.command;
  if (command === undefined || command.status === 'not_sent') return 'Chưa gửi';
  if (command.status === 'sent_unknown') return `Đang gửi lại (lần ${command.attempts})`;
  if (command.status === 'done') return `Đã ghi (lần ${command.attempts})`;
  return command.reasonCode === null ? 'Bị bỏ qua' : `Bị bỏ qua (${command.reasonCode})`;
}

/** The "lần gửi lại kế tiếp" cell: a clock time for a waiting send, and a word for the other states. */
function retryOf(item: CardItemView): string {
  const command = item.command;
  if (command === undefined || command.status === 'done' || command.status === 'failed') return '-';
  if (command.status === 'not_sent') return 'Ngay';
  if (command.nextAttemptAt === null) return 'Đang gửi';
  return formatClock(new Date(command.nextAttemptAt));
}

function confirmedBanner(
  items: readonly CardItemView[],
  approval: { readonly actorLabel: string; readonly decision: 'approve' | 'reject'; readonly reason: string | null } | null,
): { text: string; tone: Tone } {
  const total = items.length;
  const commands = items.map((item) => item.command);
  const done = commands.filter((command) => command?.status === 'done').length;
  const unknown = commands.filter((command) => command?.status === 'sent_unknown').length;
  const waiting = commands.filter((command) => command === undefined || command.status === 'not_sent').length;
  const note =
    approval?.decision === 'approve' && approval.reason !== null && approval.reason !== ''
      ? `Ghi chú khi duyệt: ${approval.reason}. `
      : '';
  const approved = approval?.decision === 'approve' ? `${approval.actorLabel} đã duyệt. ${note}` : '';

  if (waiting === total) {
    return { text: `${approved}Đã xác nhận đề xuất. Cổng chưa gửi lệnh ghi.`, tone: 'info' };
  }

  if (total === 1) {
    const item = items[0];
    const command = item?.command;
    if (item === undefined || command === undefined) {
      return { text: `${approved}Đã xác nhận đề xuất. Cổng chưa gửi lệnh ghi.`, tone: 'info' };
    }
    if (command.status === 'sent_unknown') {
      return {
        text: `${approved}Cổng đã gửi lệnh nhưng chưa nhận được kết quả. Cổng giữ lệnh và gửi lại với đúng mã cũ, nên bản ghi không bị ghi hai lần. Trang tự cập nhật khi có kết quả.`,
        tone: 'info',
      };
    }
    if (command.status === 'done') {
      return { text: `${approved}Đã ghi thay đổi vào ${item.recordId} ở lần gửi thứ ${command.attempts}.`, tone: 'ok' };
    }
    const known = command.reasonCode === null ? undefined : COMMAND_BANNER[command.reasonCode];
    return known ?? { text: 'Không ghi được: lệnh ghi không thành công. Cột Kết quả nói lý do. Hãy báo người vận hành Lab.', tone: 'bad' };
  }

  if (done === total) return { text: `${approved}Xong hết: đã ghi ${done} trên ${total} mục.`, tone: 'ok' };
  const skipped = total - done - unknown - waiting;
  if (unknown > 0 || waiting > 0) {
    const next = items.find((item) => item.command?.status === 'sent_unknown' && item.command.nextAttemptAt !== null);
    const when =
      next?.command?.nextAttemptAt == null
        ? ''
        : ` Lần gửi lại kế tiếp lúc ${formatClock(new Date(next.command.nextAttemptAt))}.`;
    const left = skipped > 0 ? ` ${skipped} mục bị bỏ qua.` : '';
    return {
      text: `${approved}Đang chạy nền: đã chuyển ${done} trên ${total} mục.${left}${when} Trang tự cập nhật mỗi 2 giây.`,
      tone: 'info',
    };
  }

  if (done > 0) {
    return {
      text: `${approved}Xong một phần: đã ghi ${done} trên ${total} mục; ${skipped} mục bị bỏ qua. Cột Kết quả nói lý do từng mục.`,
      tone: 'bad',
    };
  }
  return {
    text: `Không ghi được mục nào trong ${total} mục. Cột Kết quả nói lý do từng mục.`,
    tone: 'bad',
  };
}

type ShownRow = Pick<CardRow, 'label' | 'before' | 'after' | 'create'>;

const EMPTY_ROW: ShownRow = { label: '-', before: '', after: '' };

function shownRows(item: CardItemView): readonly ShownRow[] {
  return item.rows.length === 0 ? [EMPTY_ROW] : item.rows;
}

function currentText(row: ShownRow): string {
  if (row.create === true) return '(mới)';
  return row.before === '' ? '(trống)' : row.before;
}

function isCreation(items: readonly CardItemView[]): boolean {
  return items.every((item) => item.rows.length > 0 && item.rows.every((row) => row.create === true));
}

function changeCells(row: ShownRow, creating: boolean): string {
  const before = creating ? '' : `<td class="v before" data-label="Hiện tại">${esc(currentText(row))}</td>`;
  if (creating) return `<td class="v" data-label="Giá trị">${esc(row.after)}</td>`;
  return `${before}<td class="v after" data-label="Đề xuất"><span>${esc(row.after)}</span></td>`;
}

function changeHead(creating: boolean): string {
  return creating ? '<th scope="col">Giá trị</th>' : '<th scope="col">Hiện tại</th><th scope="col">Đề xuất</th>';
}

function sharedChange(items: readonly CardItemView[]): readonly ShownRow[] | null {
  const first = items[0];
  if (items.length < 4 || first === undefined) return null;
  const key = JSON.stringify(shownRows(first));
  return items.every((item) => JSON.stringify(shownRows(item)) === key) ? shownRows(first) : null;
}

function diffClass(creating: boolean): string {
  return creating ? 'diff create' : 'diff';
}

function draftTable(items: readonly CardItemView[], creating: boolean): string {
  const idHead = creating ? '' : '<th scope="col">Mục</th>';
  const rows = items
    .flatMap((item) =>
      shownRows(item).map((row) => {
        const id = creating ? '' : `<td class="code" data-label="Mục">${esc(item.recordId)}</td>`;
        return `<tr>${id}<th scope="row">${esc(row.label)}</th>${changeCells(row, creating)}</tr>`;
      }),
    )
    .join('\n');
  return `<table class="${diffClass(creating)}">
<thead><tr>${idHead}<th scope="col">Trường</th>${changeHead(creating)}</tr></thead>
<tbody>
${rows}
</tbody>
</table>`;
}

/** The item table of a proposal; results and retry times appear once the write has started. */
export function itemsTable(items: readonly CardItemView[], showResults: boolean): string {
  const creating = isCreation(items);
  if (!showResults) {
    const shared = sharedChange(items);
    if (shared === null) return draftTable(items, creating);
    const ids = items.map((item) => `<li>${esc(item.recordId)}</li>`).join('');
    const rows = shared.map((row) => `<tr><th scope="row">${esc(row.label)}</th>${changeCells(row, creating)}</tr>`).join('\n');
    return `<p class="group-line">Cùng một thay đổi cho cả ${items.length} mục:</p>
<ul class="ids">${ids}</ul>
<table class="${diffClass(creating)}">
<thead><tr><th scope="col">Trường</th>${changeHead(creating)}</tr></thead>
<tbody>
${rows}
</tbody>
</table>
<details class="all-items"><summary>Xem từng mục (${items.length} mục)</summary>
${draftTable(items, creating)}
</details>`;
  }

  const showRetry = items.some((item) => item.command?.status === 'sent_unknown');
  const idHead = creating ? '' : '<th scope="col">Mục</th>';
  const rows = items
    .flatMap((item) => {
      const itemRows = shownRows(item);
      return itemRows.map((row, index) => {
        const retry =
          showRetry && index === 0
            ? `<td class="v" rowspan="${itemRows.length}" data-label="Lần gửi lại kế tiếp">${esc(retryOf(item))}</td>`
            : '';
        const id = creating ? '' : `<td class="code" data-label="Mục">${esc(item.recordId)}</td>`;
        return `<tr>${id}<th scope="row">${esc(row.label)}</th>${changeCells(row, creating)}<td class="v result" data-label="Kết quả">${esc(resultOf(item))}</td>${retry}</tr>`;
      });
    })
    .join('\n');
  const retryHead = showRetry ? '<th scope="col">Lần gửi lại kế tiếp</th>' : '';

  return `<table class="${diffClass(creating)}">
<thead><tr>${idHead}<th scope="col">Trường</th>${changeHead(creating)}<th scope="col">Kết quả</th>${retryHead}</tr></thead>
<tbody>
${rows}
</tbody>
</table>`;
}

/** `Nguyễn Thị Hoa hoặc Trần Văn Quang`, or the fallback when the directory named none. */
function approverList(names: readonly string[]): string {
  return names.length === 0 ? 'người duyệt mà luật chỉ định' : names.join(' hoặc ');
}

type SlipTone = 'pending' | 'waiting' | 'done' | 'stopped' | 'closed';

function slipTone(status: ProposalStatus, items: readonly CardItemView[]): SlipTone {
  if (status === 'awaiting_confirmation') return 'pending';
  if (status === 'awaiting_approval') return 'waiting';
  if (status === 'rejected' || status === 'expired') return 'stopped';
  if (status !== 'confirmed') return 'closed';
  if (items.every((item) => item.command?.status === 'done')) return 'done';
  if (items.some((item) => item.command?.status === 'failed')) return 'stopped';
  return 'waiting';
}

function proposalTitle(verb: string, items: readonly CardItemView[]): string {
  const count = items.length;
  if (isCreation(items)) return count === 1 ? `${verb} tạo mới` : `${verb} tạo ${count} mục mới`;
  return count === 1 ? `${verb} thay đổi ${items[0]?.recordId ?? ''}` : `${verb} thay đổi ${count} mục`;
}

/** The confirmation card. Every value on it was read from the systems by the gateway, none is the agent's wording. */
export function cardPage(view: CardView): string {
  const title = proposalTitle('Xác nhận', view.items);
  const pending = `<div class="actions">
<form method="post" action="/xac-nhan/${esc(view.proposalId)}/gui">
<input type="hidden" name="csrf" value="${esc(view.csrfToken)}">
<button type="submit">Gửi</button>
</form>
<form method="post" action="/xac-nhan/${esc(view.proposalId)}/huy">
<input type="hidden" name="csrf" value="${esc(view.csrfToken)}">
<button type="submit" class="secondary">Sửa (huỷ đề xuất này)</button>
</form>
</div>`;
  const requirement =
    view.status === 'awaiting_confirmation' && view.requiresApproval
      ? banner(
          `Việc này cần người duyệt đồng ý trước khi ghi (hạn ${view.waitLabel}). Người duyệt: ${approverList(view.approvers)}.`,
          'info',
        )
      : '';
  const actions = view.status === 'awaiting_confirmation' ? `<div class="slip-foot">\n${pending}\n</div>\n` : '';
  let result = '';
  if (view.status === 'awaiting_approval') {
    const deadline = view.approvalExpiresAtLabel === null ? '' : `, hạn ${view.approvalExpiresAtLabel}`;
    result = banner(`Đang chờ ${approverList(view.approvers)} duyệt${deadline}. Chưa có gì được ghi vào hệ thống.`, 'info');
  } else if (view.status === 'rejected') {
    const reason = view.approval?.reason;
    result = banner(
      `${view.approval?.actorLabel ?? 'Trưởng nhóm'} đã từ chối đề xuất này nên không có gì được ghi.${reason === null || reason === undefined ? '' : ` Lý do: ${reason}`} Hãy nhờ AI soạn lại nếu vẫn cần.`,
      'bad',
    );
  } else if (view.status === 'confirmed') {
    const info = confirmedBanner(view.items, view.approval);
    result = banner(info.text, info.tone);
  } else if (view.status !== 'awaiting_confirmation') {
    const info = STATUS_BANNER[view.status];
    result = banner(info.text, info.tone);
  }

  // While the background loop still has an item, the page reloads itself so the person sees the count move.
  const inProgress =
    view.status === 'confirmed' &&
    view.items.some((item) => item.command === undefined || item.command.status === 'not_sent' || item.command.status === 'sent_unknown');
  // A settled proposal no longer has a deadline to watch; the line would only repeat an old time.
  const settled = view.status === 'confirmed' || view.status === 'rejected' || view.status === 'cancelled';
  const deadline = settled
    ? ''
    : ` ${view.approvalExpiresAtLabel === null ? 'Hết hạn' : 'Hạn duyệt'} lúc ${view.expiresAtLabel}.`;

  return layout(
    title,
    `<h1>${esc(title)}</h1>
<p class="sub">Người yêu cầu: ${esc(view.requesterLabel)}</p>
${requirement}${result}
<article class="slip ${slipTone(view.status, view.items)}">
<div class="slip-body">
${itemsTable(view.items, view.status === 'confirmed')}
<p class="meta">Mã đề xuất <code>${esc(view.proposalId)}</code>.${esc(deadline)}</p>
</div>
${actions}</article>`,
    inProgress ? 2 : undefined,
    true,
  );
}

/** One waiting proposal as the inbox lists it. */
export interface ApprovalListItem {
  readonly proposalId: string;
  readonly requesterLabel: string;
  readonly summary: string;
  readonly expiresAtLabel: string;
  readonly expired: boolean;
}

export interface ApprovalInboxView {
  readonly viewerLabel: string;
  readonly waitLabel: string;
  readonly items: readonly ApprovalListItem[];
}

/** The lead's inbox: the proposals this person may answer, newest deadline first. */
export function approvalInboxPage(view: ApprovalInboxView): string {
  const rows =
    view.items.length === 0
      ? ''
      : view.items
          .map(
            (item) => `<tr>
<td class="code" data-label="Đề xuất"><a href="/duyet/${esc(item.proposalId)}"><code>${esc(item.proposalId)}</code></a></td>
<td class="nowrap" data-label="Người yêu cầu">${esc(item.requesterLabel)}</td>
<td data-label="Nội dung">${esc(item.summary)}</td>
<td data-label="Hạn duyệt">${esc(item.expiresAtLabel)}</td>
<td data-label="Trạng thái">${item.expired ? '<strong class="late">Đã hết hạn</strong>' : 'Đang chờ'}</td>
</tr>`,
          )
          .join('\n');
  const body =
    view.items.length === 0
      ? '<section class="panel"><p>Không có đề xuất nào chờ bạn duyệt.</p></section>'
      : `<section class="panel">
<table class="inbox">
<thead><tr><th scope="col">Đề xuất</th><th scope="col">Người yêu cầu</th><th scope="col">Nội dung</th><th scope="col">Hạn duyệt</th><th scope="col">Trạng thái</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</section>`;
  return layout(
    'Chờ tôi duyệt',
    `<h1>Chờ tôi duyệt</h1>
<p class="sub">Đăng nhập giả lập: ${esc(view.viewerLabel)}. Danh sách chỉ gồm đề xuất vai của bạn được duyệt; mỗi đề xuất có hạn ${esc(view.waitLabel)} tính từ lúc người yêu cầu bấm Gửi.</p>
${body}
<p class="meta">Không có thông báo qua Lark, email hay chat. Hộp này chỉ để xem; mọi lần duyệt đều là một lần bấm có mã chống giả mạo.</p>`,
    undefined,
    true,
  );
}

export interface ApprovalPageView {
  readonly proposalId: string;
  readonly requesterLabel: string;
  /** One line that says what the proposal does, in the inbox's words. */
  readonly summary: string;
  readonly reason: string;
  readonly expiresAtLabel: string | null;
  readonly waitLabel: string;
  readonly status: ProposalStatus;
  readonly self: boolean;
  readonly items: readonly CardItemView[];
  readonly approval: { readonly actorLabel: string; readonly decision: 'approve' | 'reject'; readonly reason: string | null } | null;
  readonly csrfToken: string;
}

/** The lead's page for one proposal: every item, who asked, why, the deadline, and a form per button with its own sentence. */
export function approvalPage(view: ApprovalPageView): string {
  const title = proposalTitle('Duyệt', view.items);
  let state = '';
  let decide = '';
  if (view.status === 'awaiting_approval') {
    if (view.self) {
      state = banner('Bạn là người yêu cầu nên không tự duyệt được. Hãy nhờ một người duyệt khác.', 'bad');
    } else {
      decide = `<div class="decide">
<form class="panel" method="post" action="/duyet/${esc(view.proposalId)}/duyet">
<input type="hidden" name="csrf" value="${esc(view.csrfToken)}">
<h2>Duyệt đề xuất</h2>
<label for="note">Ghi chú khi duyệt (tuỳ chọn, tối đa 500 ký tự)</label>
<textarea id="note" name="reason" maxlength="500"></textarea>
<div class="actions">
<button type="submit">Duyệt</button>
</div>
<p class="meta">Duyệt xong thì cổng ghi thay đổi ngay, chạy nền. Ghi chú của bạn hiện cho người yêu cầu.</p>
</form>
<form class="panel" method="post" action="/duyet/${esc(view.proposalId)}/tu-choi">
<input type="hidden" name="csrf" value="${esc(view.csrfToken)}">
<h2>Từ chối đề xuất</h2>
<label for="reason">Lý do từ chối (tuỳ chọn, tối đa 500 ký tự)</label>
<textarea id="reason" name="reason" maxlength="500"></textarea>
<div class="actions">
<button type="submit" class="danger">Từ chối</button>
</div>
<p class="meta">Từ chối thì không có gì được ghi và lý do của bạn hiện cho người yêu cầu.</p>
</form>
</div>`;
    }
  } else if (view.status === 'confirmed') {
    const info = confirmedBanner(view.items, view.approval);
    state = banner(info.text, info.tone);
  } else if (view.status === 'rejected') {
    const reason = view.approval?.reason;
    state = banner(
      `${view.approval?.actorLabel ?? 'Trưởng nhóm'} đã từ chối đề xuất này.${reason === null || reason === undefined ? '' : ` Lý do: ${reason}`}`,
      'bad',
    );
  } else if (view.status === 'expired') {
    state = banner('CHƯA THỰC HIỆN [APPROVAL_EXPIRED] Đề xuất đã hết hạn chờ duyệt nên không ghi được. Người yêu cầu cần nhờ AI soạn lại.', 'bad');
  } else if (view.status === 'cancelled') {
    state = banner('Người yêu cầu đã huỷ đề xuất này nên không còn gì để duyệt.', 'info');
  } else {
    state = banner('Đề xuất chưa được người yêu cầu bấm Gửi nên chưa vào bước duyệt.', 'info');
  }

  const inProgress =
    view.status === 'confirmed' &&
    view.items.some((item) => item.command === undefined || item.command.status === 'not_sent' || item.command.status === 'sent_unknown');
  const settled = view.status === 'confirmed' || view.status === 'rejected' || view.status === 'cancelled';
  const deadline =
    settled
      ? null
      : view.expiresAtLabel === null
        ? 'Đề xuất chưa vào bước duyệt.'
        : `${view.status === 'awaiting_approval' ? 'Hạn duyệt' : 'Hạn duyệt đã ghi'} lúc ${view.expiresAtLabel} (${view.waitLabel} tính từ lúc người yêu cầu bấm Gửi).`;

  return layout(
    title,
    `<h1>${esc(title)}</h1>
<p class="sub">Người yêu cầu: ${esc(view.requesterLabel)}</p>
<p class="sub">${esc(view.summary)}</p>
<div class="banner reason" role="status">Lý do cần duyệt: ${esc(view.reason)}</div>
${state}
<article class="slip ${slipTone(view.status, view.items)}">
<div class="slip-body">
${itemsTable(view.items, view.status === 'confirmed')}
<p class="meta">Mã đề xuất <code>${esc(view.proposalId)}</code>.${deadline === null ? '' : ` ${esc(deadline)}`}</p>
</div>
</article>
${decide}`,
    inProgress ? 2 : undefined,
    true,
  );
}
