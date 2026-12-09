import { GAME_PERSONAS, PERSONAS } from '@lab/shared';
import { formatClock, type CardRow } from '../proposals/card.js';
import type { ProposalStatus } from '../proposals/index.js';
import type { WriteCommand } from '../writes/command-store.js';
import { THEME_CSS } from './theme.js';

export function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export const PAGE_SECURITY_HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'same-origin',
} as const;

export const INTERACTION_SECURITY_HEADERS = {
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'same-origin',
} as const;

export interface GatewayHeader {
  readonly viewerLabel?: string | undefined;
  readonly activeNav?: 'inbox' | 'connections' | 'declaration' | 'proposal' | undefined;
  readonly canApprove?: boolean | undefined;
  readonly pendingCount?: number | undefined;
  readonly switchHref?: string | undefined;
  readonly historyHref?: string | undefined;
}

const STYLE = `${THEME_CSS}
.bar{background:var(--bar-bg);color:var(--bar-text);border-bottom:1px solid var(--line)}
.bar-inner{max-width:48rem;margin:0 auto;padding:.55rem 1.25rem;min-height:3.75rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem 1rem}
.bar-inner.wide{max-width:68rem}
.brand-wrap{display:inline-flex;align-items:center;gap:.55rem;min-width:0}
.brand-mark{width:1.55rem;height:1.55rem;border-radius:var(--radius-sm);background:var(--accent);color:var(--accent-ink);display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:.8rem;flex:none}
.brand{font-family:var(--display);font-weight:700;font-size:.96875rem;letter-spacing:-.015em;color:var(--ink);text-decoration:none}
.env-tag{font-size:var(--t-xs);color:var(--muted);background:var(--sunken);border:1px solid var(--line);border-radius:var(--radius-sm);padding:.1rem .48rem;white-space:nowrap}
.bar-nav{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem}
.bar-link{display:inline-flex;align-items:center;gap:.4rem;min-height:2.75rem;padding:0 .75rem;border-radius:var(--radius-sm);color:var(--ink-2);text-decoration:none;font-size:var(--t-sm);font-weight:500;white-space:nowrap;transition:background-color 120ms ease,color 120ms ease}
.bar-link:hover{background:var(--sunken);color:var(--ink)}
.bar-link[aria-current=page]{background:var(--sunken);color:var(--ink);font-weight:650}
.bar-count{font-size:var(--t-xs);font-weight:650;padding:.05rem .45rem;border-radius:var(--radius-pill);background:var(--warn-bg);color:var(--warn-text);font-variant-numeric:tabular-nums}
.bar-user{display:flex;flex-wrap:wrap;align-items:center;gap:.55rem}
.user-name{font-size:var(--t-sm);font-weight:600;color:var(--ink)}
.switch-link{display:inline-flex;align-items:center;justify-content:center;min-height:2.75rem;padding:0 .8rem;border-radius:var(--radius-sm);border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);text-decoration:none;font-size:var(--t-xs);font-weight:600;white-space:nowrap}
.switch-link:hover{background:var(--sunken);border-color:var(--accent);color:var(--ink)}
main{max-width:48rem;margin:0 auto;padding:2rem 1.25rem 3.5rem}
main.wide{max-width:68rem}
.back-link{display:inline-flex;align-items:center;gap:.4rem;min-height:2.75rem;color:var(--ink-2);text-decoration:none;font-size:var(--t-sm);font-weight:600;margin:0 0 .35rem}
.back-link:hover{color:var(--ink)}
.sub+.sub{margin-top:-1rem}
.stepper{display:flex;flex-wrap:wrap;gap:.5rem 1.15rem;font-size:var(--t-xs);margin:0 0 1.1rem}
.step{display:inline-flex;align-items:center;gap:.4rem;color:var(--muted)}
.step.done{color:var(--ok-text);font-weight:600}
.step.current{color:var(--ink);font-weight:700}
.step.stopped{color:var(--bad-text);font-weight:600}
.step-num{width:1.25rem;height:1.25rem;border-radius:999px;border:1px solid var(--line-strong);display:inline-flex;align-items:center;justify-content:center;font-size:.7rem;font-weight:700;font-variant-numeric:tabular-nums}
.step.done .step-num{background:var(--ok-bg);border-color:var(--ok-line);color:var(--ok-text)}
.step.current .step-num{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.step.stopped .step-num{background:var(--bad-bg);border-color:var(--bad-line);color:var(--bad-text)}
.slip{background:var(--surface);border:1px solid var(--line);border-top:3px solid var(--line-strong);border-radius:var(--radius-lg);margin:0 0 1.25rem;overflow:hidden;box-shadow:var(--shadow)}
.slip.pending{border-top-color:var(--accent)}
.slip.waiting{border-top-color:var(--warn-line)}
.slip.done{border-top-color:var(--ok-line)}
.slip.stopped{border-top-color:var(--bad-line)}
.slip-body{padding:1.15rem 1.4rem;overflow-x:auto}
.slip-body>:last-child{margin-bottom:0}
.slip-section{border-top:1px solid var(--line)}
.slip-foot{border-top:1px solid var(--line);background:var(--sunken);padding:1rem 1.4rem}
.slip-foot-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem 1rem}
.slip-foot .actions{margin:0}
.slip-foot .meta{margin:.5rem 0 0}
.slip-foot-row .meta{margin:0}
.band-label{font-size:var(--t-xs);font-weight:600;color:var(--muted);margin:0 0 .65rem}
.diff th[scope=row]{font-weight:600;color:var(--ink);white-space:nowrap}
.diff td.v{white-space:pre-wrap;overflow-wrap:anywhere}
.diff td.before{color:var(--muted)}
.diff td.after{font-weight:600}
.diff td.after>span{background:var(--accent-soft);border-radius:4px;padding:.08rem .35rem;margin:0 -.35rem;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.diff td.result{color:var(--muted)}
.diff.create th[scope=row]{width:14rem}
td.code{font-weight:600;white-space:nowrap}
.group-line{margin:0 0 .45rem;font-weight:600}
.ids{display:flex;flex-wrap:wrap;gap:.35rem;list-style:none;padding:0;margin:0 0 .85rem}
.ids li{font-size:var(--t-xs);font-weight:600;font-variant-numeric:tabular-nums;border:1px solid var(--line);background:var(--sunken);border-radius:var(--radius-sm);padding:.08rem .48rem}
details.all-items{margin:.85rem 0 0;border-top:1px solid var(--line);padding-top:.55rem}
details.all-items summary{min-height:2.75rem;display:flex;align-items:center;gap:.45rem;color:var(--ink);font-weight:600;font-size:var(--t-sm)}
details.all-items[open] summary{margin-bottom:.4rem}
.reason{margin:0 0 1rem}
.game-ctx{background:var(--sunken);border:1px solid var(--line);border-radius:var(--radius);padding:.9rem 1.05rem;margin:0 0 1rem;display:grid;gap:.65rem}
.game-ctx-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.4rem}
.game-ctx-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:.55rem 1rem;margin:0;font-size:var(--t-sm)}
.game-ctx-grid dt{font-size:var(--t-xs);color:var(--muted);font-weight:600;margin:0 0 .1rem}
.game-ctx-grid dd{margin:0;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums}
.decide{display:grid;grid-template-columns:1fr;gap:1rem;margin:0 0 1rem}
@media (min-width:48rem){.decide{grid-template-columns:3fr 2fr}}
.decide .panel{margin:0;display:flex;flex-direction:column}
.decide .panel:last-child{background:var(--sunken);box-shadow:none}
.decide h2{margin-bottom:.55rem}
.decide textarea{min-height:4rem}
.decide .actions{margin-top:.75rem}
.login{max-width:30rem;margin:0 auto}
.login select,.login input{margin:0 0 1rem}
.login button[type=submit]:not(.quick-role-btn){width:100%}
.quick-roles{display:grid;gap:.75rem;margin:0 0 1.25rem}
.quick-roles form{margin:0}
.quick-role-btn{width:100%;min-height:4.25rem;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:.85rem;padding:.9rem 1.1rem;background:var(--surface);color:var(--ink);border:1px solid var(--line-strong);border-radius:var(--radius);font-weight:400;box-shadow:var(--shadow)}
.quick-role-btn:hover{border-color:var(--accent);background:var(--accent-soft);color:var(--ink)}
.quick-role-body{display:flex;flex-direction:column;gap:.2rem;min-width:0}
.quick-role-btn strong{font-size:.96875rem;color:var(--ink);font-weight:650}
.quick-role-btn span{font-size:var(--t-xs);color:var(--ink-2)}
.quick-role-arrow{color:var(--muted);flex:none;font-size:1rem;font-weight:600}
.inbox-split{display:grid;grid-template-columns:1fr;gap:1.25rem;align-items:start}
@media (min-width:56rem){.inbox-split{grid-template-columns:21rem minmax(0,1fr)}}
.queue-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-lg);overflow:hidden;box-shadow:var(--shadow)}
.queue-head{padding:.85rem 1rem;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;font-size:var(--t-sm);font-weight:650;color:var(--ink);background:var(--sunken)}
.queue-list{list-style:none;margin:0;padding:0}
.queue-item-row{border-bottom:1px solid var(--line);transition:background-color 120ms ease}
.queue-list li:last-child .queue-item-row{border-bottom:0}
.queue-item-row:hover{background:var(--sunken)}
.queue-item-row.current{background:var(--accent-soft);box-shadow:inset 3px 0 0 var(--accent)}
.queue-item{display:block;padding:.8rem 1rem .3rem;text-decoration:none;color:var(--ink)}
.queue-item:hover{color:var(--ink)}
.queue-title{display:block;font-weight:650;font-size:var(--t-sm);color:var(--ink);margin:0 0 .25rem}
.queue-meta{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.25rem .6rem;font-size:var(--t-xs);color:var(--muted);font-variant-numeric:tabular-nums}
.queue-id{display:flex;justify-content:space-between;align-items:center;padding:0 1rem .7rem;font-size:.74rem;color:var(--muted)}
.queue-id a{color:var(--muted);text-decoration-color:var(--line-strong)}
.queue-id a:hover{color:var(--ink)}
.inbox td{vertical-align:middle}
.inbox td.nowrap{white-space:nowrap}
.inbox .late,.queue-meta .late{color:var(--bad-text);font-weight:650}
.said{border-left:3px solid var(--accent);background:var(--sunken);border-radius:0 var(--radius-sm) var(--radius-sm) 0;padding:.75rem 1rem;margin:0;font-size:1rem;font-weight:500;color:var(--ink)}
.tier-list{display:grid;gap:.65rem;margin:0}
.tier-row{display:grid;grid-template-columns:10.5rem minmax(0,1fr);gap:.5rem 1rem;align-items:start;padding:.75rem .9rem;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface)}
.tier-detail > strong{display:block;font-size:var(--t-body);font-weight:650;color:var(--ink);margin:0 0 .1rem}
.tier-detail > span{display:block;font-size:var(--t-sm);color:var(--ink-2)}
.impact-stats{display:flex;flex-wrap:wrap;gap:.45rem 1rem;align-items:center;font-size:var(--t-sm);margin:0 0 .5rem}
.impact-item{display:inline-flex;align-items:center;gap:.38rem;font-weight:650;color:var(--ink);font-variant-numeric:tabular-nums}
.impact-item small{font-weight:400;color:var(--ink-2);font-size:var(--t-sm)}
.impact-diff{margin-left:auto;font-size:var(--t-xs);color:var(--muted);font-variant-numeric:tabular-nums}
.preview td{white-space:nowrap}
.preview td.v{white-space:normal}
.preview tr.changed td{background:var(--accent-soft)}
.scope-list{list-style:none;padding:0;margin:0;display:grid;gap:.55rem}
.scope-item{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:.3rem .85rem;padding:.7rem .9rem;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface)}
.scope-item strong{font-size:var(--t-sm);color:var(--ink)}
.scope-item p{margin:.15rem 0 0;font-size:var(--t-xs);color:var(--ink-2);flex-basis:100%}
.chip-list{list-style:none;padding:0;margin:.5rem 0 0;display:flex;flex-wrap:wrap;gap:.4rem}
.chip-list li{padding:.18rem .58rem;border-radius:var(--radius-sm);font-size:var(--t-xs);font-weight:600;background:var(--warn-bg);color:var(--warn-text)}
footer{color:var(--muted);font-size:var(--t-xs);margin-top:2.5rem}
@media (max-width:40rem){
.bar-inner{padding:.55rem 1rem}
main{padding:1.35rem 1rem 3rem}
.panel{padding:1rem}
.slip-body{padding:1rem}
.slip-foot{padding:.9rem 1rem}
.slip-foot .actions,.decide .actions{flex-direction:column;align-items:stretch}
.slip-foot .actions button,.decide .actions button{width:100%}
.tier-row{grid-template-columns:1fr;gap:.4rem}
.impact-diff{margin-left:0}
thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
table,tbody,tr,th,td{display:block;width:auto}
tbody tr{border-bottom:1px solid var(--line);padding:.65rem 0}
tbody tr:last-child{border-bottom:0}
tbody th,tbody td{border-bottom:0;padding:.12rem 0}
tbody td::before{content:attr(data-label);display:block;font-size:var(--t-xs);font-weight:600;color:var(--muted)}
.diff tbody tr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.2rem 1rem}
.diff tbody th,.diff td.code{grid-column:1/-1}
.diff td.code::before{display:none}
.diff td.code{font-size:var(--t-xs);color:var(--muted)}
.inbox td.nowrap,.preview td{white-space:normal}
.preview tbody tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.25rem 1rem;padding:.7rem .4rem}
}
`;

function renderHeader(wide: boolean, header?: GatewayHeader): string {
  const signedIn = header?.viewerLabel !== undefined && header.viewerLabel !== '';
  const navLinks: string[] = [];
  if (signedIn) {
    if (header.canApprove !== false) {
      const count =
        header.pendingCount !== undefined && header.pendingCount > 0
          ? ` <span class="bar-count">${header.pendingCount}</span>`
          : '';
      const current = header.activeNav === 'inbox' ? ' aria-current="page"' : '';
      navLinks.push(`<a class="bar-link" href="/cho-duyet"${current}>Chờ tôi duyệt${count}</a>`);
    }
    const connCurrent = header.activeNav === 'connections' ? ' aria-current="page"' : '';
    navLinks.push(`<a class="bar-link" href="/ket-noi"${connCurrent}>Kết nối</a>`);
    if (header.historyHref !== undefined) {
      navLinks.push(`<a class="bar-link" href="${esc(header.historyHref)}">Sổ lịch sử</a>`);
    }
  }
  const navHtml = navLinks.length === 0 ? '' : `<nav class="bar-nav" aria-label="Điều hướng cổng">${navLinks.join('')}</nav>`;
  const userHtml = signedIn
    ? `<div class="bar-user"><span class="user-name">${esc(header.viewerLabel ?? '')}</span><a class="switch-link" href="${esc(header.switchHref ?? '/dang-nhap')}">Đổi vai</a></div>`
    : '';
  return `<header class="bar"><div class="bar-inner${wide ? ' wide' : ''}"><div class="brand-wrap"><span class="brand-mark" aria-hidden="true">L</span><span class="brand">Lab kết nối</span><span class="env-tag">Bản thử, dữ liệu giả</span></div>${navHtml}${userHtml}</div></header>`;
}

export function layout(
  title: string,
  body: string,
  refreshSeconds?: number,
  wide = false,
  header?: GatewayHeader,
): string {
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
<a class="skip" href="#main">Bỏ qua điều hướng</a>
${renderHeader(wide, header)}
<main${wide ? ' class="wide"' : ''}>
<div id="main">
${body}
</div>
</main>
</body>
</html>
`;
}

export type Tone = 'info' | 'ok' | 'bad';

export function banner(text: string, tone: Tone): string {
  return `<div class="banner${tone === 'info' ? '' : ` ${tone}`}" role="${tone === 'bad' ? 'alert' : 'status'}">${esc(text)}</div>`;
}

export function messagePage(
  title: string,
  message: string,
  tone: Tone,
  link?: { href: string; label: string },
  header?: GatewayHeader,
): string {
  const next = link === undefined ? '' : `<p><a class="btn secondary" href="${esc(link.href)}">${esc(link.label)}</a></p>`;
  return layout(title, `<h1>${esc(title)}</h1>\n${banner(message, tone)}\n${next}`, undefined, false, header);
}

export function personaOptions(selected?: string): string {
  const group = (label: string, people: readonly { readonly employeeId: string; readonly fullName: string }[]): string =>
    `<optgroup label="${esc(label)}">\n${people
      .map(
        (persona) =>
          `<option value="${esc(persona.employeeId)}"${persona.employeeId === selected ? ' selected' : ''}>${esc(persona.fullName)} (${esc(persona.employeeId)})</option>`,
      )
      .join('\n')}\n</optgroup>`;
  return `${group('Hỗ trợ game', Object.values(GAME_PERSONAS))}\n${group('Văn phòng', Object.values(PERSONAS))}`;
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
<button type="submit" class="quick-role-btn"><span class="quick-role-body"><strong>${esc(copy.title)}</strong><span>${esc(copy.hint)}</span></span><span class="quick-role-arrow" aria-hidden="true">-&gt;</span></button>
</form>`;
    })
    .join('\n');
  return `<div class="quick-roles">\n${forms}\n</div>`;
}

function nextDestinationNote(next: string): string {
  if (next.startsWith('/xac-nhan/loi-khai/')) {
    return 'Sau khi chọn vai Trưởng ca, trang sẽ mở thẳng phiếu xác nhận giới hạn bot.';
  }
  if (next.startsWith('/duyet/') || next === '/cho-duyet') {
    return 'Sau khi chọn vai người duyệt, trang sẽ mở thẳng đề xuất đang chờ quyết định.';
  }
  if (next.startsWith('/xac-nhan/')) {
    return 'Chọn đúng vai đã nhờ AI soạn để mở thẻ xác nhận đề xuất.';
  }
  if (next === '/ket-noi') {
    return 'Sau khi chọn vai, trang sẽ mở danh sách kết nối ứng dụng của vai đó.';
  }
  if (next === '/trace') {
    return 'Sau khi chọn vai, trang sẽ mở sổ lịch sử: ai yêu cầu, ai duyệt, luật nào cho qua hay chặn.';
  }
  return 'Bấm chọn 1 vai mô phỏng để vào thẳng trang xác nhận hoặc duyệt (chế độ thử nhanh, không cần mật khẩu).';
}

export function loginPage(next: string, error?: string, selected?: string, demoQuickLogin = false): string {
  const options = personaOptions(selected);
  if (demoQuickLogin) {
    return layout(
      'Chọn vai để tiếp tục',
      `<div class="login">
<h1>Chọn vai để tiếp tục</h1>
<p class="sub">${esc(nextDestinationNote(next))}</p>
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
<p class="sub">Chọn nhân vật rồi dán mật khẩu trang của nhân vật đó.</p>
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
<p class="meta">Đây không phải đăng nhập thật: cổng kiểm mật khẩu trang rồi mở phiên 15 phút. Khoá công cụ <code>lab_</code> không mở được trang này.</p>
</form>
<p class="meta">Người duyệt mở <a href="/cho-duyet">hộp Chờ tôi duyệt</a> sau khi đăng nhập.</p>
</div>`,
  );
}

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
  readonly expiresAtLabel: string;
  readonly status: ProposalStatus;
  readonly requiresApproval: boolean;
  readonly waitLabel: string;
  readonly approvers: readonly string[];
  readonly approvalExpiresAtLabel: string | null;
  readonly approval: { readonly actorLabel: string; readonly decision: 'approve' | 'reject'; readonly reason: string | null } | null;
  readonly csrfToken: string;
  readonly header?: GatewayHeader | undefined;
}

export interface GameApprovalContext {
  readonly unavailable: boolean;
  readonly playerId?: string | undefined;
  readonly playerNickname?: string | undefined;
  readonly playerLevel?: number | undefined;
  readonly playerVip?: boolean | undefined;
  readonly incidentCode?: string | undefined;
  readonly incidentTitle?: string | undefined;
  readonly standardDiamonds?: number | undefined;
  readonly affected?: boolean | undefined;
  readonly priorDiamonds?: number | undefined;
  readonly requestedDiamonds?: number | undefined;
  readonly thresholdDiamonds?: number | undefined;
  readonly capDiamonds?: number | undefined;
}

const STATUS_BANNER: Readonly<Record<'cancelled' | 'expired', { text: string; tone: Tone }>> = {
  cancelled: { text: 'Đề xuất đã bị huỷ. Hãy nhờ AI soạn lại với nội dung đã sửa.', tone: 'info' },
  expired: { text: 'CHƯA THỰC HIỆN [APPROVAL_EXPIRED] Đề xuất đã hết hạn. Hãy nhờ AI soạn lại.', tone: 'bad' },
};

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
): { text: string; tone: Tone; doneCount: number; totalCount: number } {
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
    return { text: `${approved}Đã xác nhận đề xuất. Cổng chưa gửi lệnh ghi.`, tone: 'info', doneCount: done, totalCount: total };
  }

  if (total === 1) {
    const item = items[0];
    const command = item?.command;
    if (item === undefined || command === undefined) {
      return { text: `${approved}Đã xác nhận đề xuất. Cổng chưa gửi lệnh ghi.`, tone: 'info', doneCount: done, totalCount: total };
    }
    if (command.status === 'sent_unknown') {
      return {
        text: `${approved}Cổng đã gửi lệnh nhưng chưa nhận được kết quả. Cổng giữ lệnh và gửi lại với đúng mã cũ, nên bản ghi không bị ghi hai lần. Trang tự cập nhật khi có kết quả.`,
        tone: 'info',
        doneCount: done,
        totalCount: total,
      };
    }
    if (command.status === 'done') {
      return { text: `${approved}Đã ghi thay đổi vào ${item.recordId} ở lần gửi thứ ${command.attempts}.`, tone: 'ok', doneCount: done, totalCount: total };
    }
    const known = command.reasonCode === null ? undefined : COMMAND_BANNER[command.reasonCode];
    return {
      ...(known ?? { text: 'Không ghi được: lệnh ghi không thành công. Cột Kết quả nói lý do. Hãy báo người vận hành Lab.', tone: 'bad' as Tone }),
      doneCount: done,
      totalCount: total,
    };
  }

  if (done === total) return { text: `${approved}Xong hết: đã ghi ${done} trên ${total} mục.`, tone: 'ok', doneCount: done, totalCount: total };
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
      doneCount: done,
      totalCount: total,
    };
  }

  if (done > 0) {
    return {
      text: `${approved}Xong một phần: đã ghi ${done} trên ${total} mục; ${skipped} mục bị bỏ qua. Cột Kết quả nói lý do từng mục.`,
      tone: 'bad',
      doneCount: done,
      totalCount: total,
    };
  }
  return {
    text: `Không ghi được mục nào trong ${total} mục. Cột Kết quả nói lý do từng mục.`,
    tone: 'bad',
    doneCount: done,
    totalCount: total,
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
  if (creating) return `<td class="v" data-label="Giá trị"><strong>${esc(row.after)}</strong></td>`;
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

function renderStepper(status: ProposalStatus, requiresApproval: boolean, items: readonly CardItemView[], approverText: string): string {
  const allDone = status === 'confirmed' && items.every((item) => item.command?.status === 'done');
  const stopped = status === 'rejected' || status === 'expired' || status === 'cancelled';
  const stepClass = (state: 'done' | 'current' | 'stopped' | 'idle'): string =>
    state === 'idle' ? 'step' : `step ${state}`;

  const confirmState: 'done' | 'current' | 'stopped' | 'idle' =
    status === 'awaiting_confirmation' ? 'current' : stopped && status === 'cancelled' ? 'stopped' : 'done';
  const approveState: 'done' | 'current' | 'stopped' | 'idle' =
    status === 'awaiting_approval'
      ? 'current'
      : status === 'confirmed'
        ? 'done'
        : status === 'rejected' || status === 'expired'
          ? 'stopped'
          : 'idle';
  const writeState: 'done' | 'current' | 'stopped' | 'idle' = allDone
    ? 'done'
    : status === 'confirmed'
      ? 'current'
      : 'idle';

  const steps: { readonly label: string; readonly state: 'done' | 'current' | 'stopped' | 'idle' }[] = [
    { label: 'AI soạn', state: 'done' },
    { label: 'Xác nhận', state: confirmState },
    ...(requiresApproval ? [{ label: `Chờ ${approverText}`, state: approveState }] : []),
    { label: 'Ghi hệ thống', state: writeState },
  ];

  return `<div class="stepper" aria-label="Tiến độ xử lý">${steps
    .map(
      (step, index) =>
        `<span class="${stepClass(step.state)}"><span class="step-num">${index + 1}</span>${esc(step.label)}</span>`,
    )
    .join('')}</div>`;
}

function renderGameContext(ctx?: GameApprovalContext): string {
  if (ctx === undefined) return '';
  if (ctx.unavailable) {
    return '<div class="banner neutral" role="status">Chưa đọc được ngữ cảnh người chơi từ hệ thống game; bảng thay đổi bên dưới vẫn đầy đủ.</div>';
  }
  const matchPill =
    ctx.affected === true
      ? '<span class="pill ok"><span class="dot"></span>Có trong danh sách ảnh hưởng</span>'
      : ctx.affected === false
        ? '<span class="pill bad"><span class="dot"></span>Không nằm trong danh sách ảnh hưởng</span>'
        : '<span class="pill lock">Chưa xác định sự cố</span>';
  const prior = ctx.priorDiamonds ?? 0;
  const req = ctx.requestedDiamonds ?? 0;
  const total = prior + req;
  const cap = ctx.capDiamonds ?? ctx.thresholdDiamonds ?? 50;
  const playerMeta = [
    ctx.playerId ?? '-',
    ctx.playerNickname ? ctx.playerNickname : undefined,
    ctx.playerLevel !== undefined ? `Cấp ${ctx.playerLevel}` : undefined,
    ctx.playerVip ? 'VIP' : undefined,
  ]
    .filter((part): part is string => part !== undefined)
    .join(' · ');
  const incidentMeta =
    ctx.incidentCode === undefined
      ? '-'
      : `${ctx.incidentCode}${ctx.incidentTitle ? ` · ${ctx.incidentTitle}` : ''}${ctx.standardDiamonds !== undefined ? ` (chuẩn ${ctx.standardDiamonds} kc)` : ''}`;
  const barMax = Math.max(cap, total, 1);
  const priorPct = Math.round((prior / barMax) * 100);
  const reqPct = Math.round((req / barMax) * 100);
  const overCap = total >= cap;

  return `<div class="game-ctx">
<div class="game-ctx-head"><span class="band-label" style="margin:0">Căn cứ đối chiếu từ hệ thống game</span>${matchPill}</div>
<dl class="game-ctx-grid">
<div><dt>Người chơi</dt><dd>${esc(playerMeta)}</dd></div>
<div><dt>Sự cố khớp</dt><dd>${esc(incidentMeta)}</dd></div>
<div><dt>Cộng dồn kim cương</dt><dd>Đã nhận ${prior} + đề xuất ${req} = ${total} kc (ngưỡng ${cap} kc)</dd></div>
</dl>
<div class="impact-bar" aria-hidden="true">${prior > 0 ? `<div class="seg-lock" style="flex:${Math.max(priorPct, 1)}"></div>` : ''}<div class="${overCap ? 'seg-warn' : 'seg-ok'}" style="flex:${Math.max(reqPct, 1)}"></div></div>
</div>`;
}

export function cardPage(view: CardView): string {
  const title = proposalTitle('Xác nhận', view.items);
  const sendLabel = view.requiresApproval ? 'Gửi chờ duyệt' : 'Gửi';
  const pending = `<div class="actions">
<form method="post" action="/xac-nhan/${esc(view.proposalId)}/gui">
<input type="hidden" name="csrf" value="${esc(view.csrfToken)}">
<button type="submit">${esc(sendLabel)}</button>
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
  let progressBar = '';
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
    if (info.totalCount > 1 && info.doneCount < info.totalCount) {
      progressBar = `<progress max="${info.totalCount}" value="${info.doneCount}" aria-label="Tiến độ ghi ${info.doneCount} trên ${info.totalCount} mục"></progress>`;
    }
  } else if (view.status !== 'awaiting_confirmation') {
    const info = STATUS_BANNER[view.status];
    result = banner(info.text, info.tone);
  }

  const inProgress =
    view.status === 'confirmed' &&
    view.items.some((item) => item.command === undefined || item.command.status === 'not_sent' || item.command.status === 'sent_unknown');
  const settled = view.status === 'confirmed' || view.status === 'rejected' || view.status === 'cancelled';
  const deadline = settled
    ? ''
    : ` ${view.approvalExpiresAtLabel === null ? 'Hết hạn' : 'Hạn duyệt'} lúc ${view.expiresAtLabel}.`;

  return layout(
    title,
    `<h1>${esc(title)}</h1>
<p class="sub">Người yêu cầu: ${esc(view.requesterLabel)}</p>
${renderStepper(view.status, view.requiresApproval, view.items, approverList(view.approvers))}
${requirement}${result}${progressBar}
<article class="slip ${slipTone(view.status, view.items)}">
<div class="slip-body">
${itemsTable(view.items, view.status === 'confirmed')}
<p class="meta">Mã đề xuất <code>${esc(view.proposalId)}</code>.${esc(deadline)}</p>
</div>
${actions}</article>`,
    inProgress ? 2 : undefined,
    true,
    view.header,
  );
}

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
  readonly selected?: ApprovalPageView | undefined;
  readonly header?: GatewayHeader | undefined;
}

export interface ApprovalPageView {
  readonly proposalId: string;
  readonly requesterLabel: string;
  readonly summary: string;
  readonly reason: string;
  readonly expiresAtLabel: string | null;
  readonly waitLabel: string;
  readonly status: ProposalStatus;
  readonly self: boolean;
  readonly demoSelfApproval?: boolean | undefined;
  readonly items: readonly CardItemView[];
  readonly approval: { readonly actorLabel: string; readonly decision: 'approve' | 'reject'; readonly reason: string | null } | null;
  readonly csrfToken: string;
  readonly gameContext?: GameApprovalContext | undefined;
  readonly header?: GatewayHeader | undefined;
}

function renderApprovalBody(view: ApprovalPageView, compactHeading: boolean): string {
  const title = proposalTitle('Duyệt', view.items);
  let state = '';
  let decide = '';
  if (view.status === 'awaiting_approval') {
    if (view.self) {
      state = banner('Bạn là người yêu cầu nên không tự duyệt được. Hãy nhờ một người duyệt khác.', 'bad');
    } else {
      if (view.demoSelfApproval === true) {
        state = banner(
          'Đang bật chế độ thử nhanh 1 vai (LAB_DEMO_QUICK_LOGIN=1): cho phép tự duyệt để chạy thử. Ở chế độ chuẩn, người đề xuất không thể tự duyệt.',
          'info',
        );
      }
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

  const settled = view.status === 'confirmed' || view.status === 'rejected' || view.status === 'cancelled';
  const deadline =
    settled
      ? null
      : view.expiresAtLabel === null
        ? 'Đề xuất chưa vào bước duyệt.'
        : `${view.status === 'awaiting_approval' ? 'Hạn duyệt' : 'Hạn duyệt đã ghi'} lúc ${view.expiresAtLabel} (${view.waitLabel} tính từ lúc người yêu cầu bấm Gửi).`;

  const heading = compactHeading
    ? `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:.5rem;margin:0 0 .5rem"><h2 style="margin:0">${esc(view.summary)}</h2><a class="meta" style="margin:0" href="/duyet/${esc(view.proposalId)}">Mở trang riêng</a></div>
<p class="meta" style="margin:0 0 1rem">Người yêu cầu: <strong>${esc(view.requesterLabel)}</strong></p>`
    : `<a class="back-link" href="/cho-duyet">&lt;- Quay lại Chờ tôi duyệt</a>
<h1>${esc(title)}</h1>
<p class="sub">Người yêu cầu: ${esc(view.requesterLabel)} · ${esc(view.summary)}</p>`;

  return `${heading}
${renderStepper(view.status, true, view.items, 'người duyệt')}
<div class="banner reason" role="status">Lý do cần duyệt: ${esc(view.reason)}</div>
${state}
${renderGameContext(view.gameContext)}
<article class="slip ${slipTone(view.status, view.items)}">
<div class="slip-body">
${itemsTable(view.items, view.status === 'confirmed')}
<p class="meta">Mã đề xuất <code>${esc(view.proposalId)}</code>.${deadline === null ? '' : ` ${esc(deadline)}`}</p>
</div>
</article>
${decide}`;
}

export function approvalInboxPage(view: ApprovalInboxView): string {
  const header = view.header ?? {
    viewerLabel: view.viewerLabel,
    activeNav: 'inbox' as const,
    canApprove: true,
    pendingCount: view.items.length,
    switchHref: '/dang-nhap?next=%2Fcho-duyet',
  };
  if (view.items.length === 0) {
    return layout(
      'Chờ tôi duyệt',
      `<h1>Chờ tôi duyệt</h1>
<p class="sub">Đăng nhập giả lập: ${esc(view.viewerLabel)}. Danh sách chỉ gồm đề xuất vai của bạn được duyệt; mỗi đề xuất có hạn ${esc(view.waitLabel)} tính từ lúc người yêu cầu bấm Gửi.</p>
<section class="panel">
<p><strong>Không có đề xuất nào chờ bạn duyệt.</strong></p>
<p class="meta">Khi có yêu cầu vượt hạn mức hoặc phát hàng loạt gửi lên vai của bạn, phiếu sẽ hiện ở đây.</p>
<div class="actions"><a class="btn secondary" href="/dang-nhap?next=%2Fcho-duyet">Đổi vai khác</a></div>
</section>`,
      undefined,
      true,
      header,
    );
  }

  const selectedId = view.selected?.proposalId ?? view.items[0]?.proposalId;
  const queueRows = view.items
    .map((item) => {
      const active = item.proposalId === selectedId;
      return `<li><div class="queue-item-row${active ? ' current' : ''}">
<a class="queue-item" href="/cho-duyet?chon=${esc(encodeURIComponent(item.proposalId))}"${active ? ' aria-current="true"' : ''}>
<span class="queue-title">${esc(item.summary)}</span>
<span class="queue-meta"><span>${esc(item.requesterLabel)}</span><span${item.expired ? ' class="late"' : ''}>${item.expired ? 'Đã hết hạn' : `Hạn ${esc(item.expiresAtLabel)}`}</span></span>
</a>
<div class="queue-id"><a href="/duyet/${esc(item.proposalId)}"><code>${esc(item.proposalId)}</code></a><span>${item.expired ? 'Đã hết hạn' : 'Đang chờ'}</span></div>
</div></li>`;
    })
    .join('\n');

  const detailHtml =
    view.selected === undefined
      ? `<section class="panel"><table class="inbox">
<thead><tr><th scope="col">Nội dung</th><th scope="col">Người yêu cầu</th><th scope="col">Hạn duyệt</th><th scope="col">Trạng thái</th><th scope="col">Đề xuất</th></tr></thead>
<tbody>
${view.items
  .map(
    (item) => `<tr>
<td data-label="Nội dung"><a href="/duyet/${esc(item.proposalId)}"><strong>${esc(item.summary)}</strong></a></td>
<td class="nowrap" data-label="Người yêu cầu">${esc(item.requesterLabel)}</td>
<td data-label="Hạn duyệt">${esc(item.expiresAtLabel)}</td>
<td data-label="Trạng thái">${item.expired ? '<strong class="late">Đã hết hạn</strong>' : 'Đang chờ'}</td>
<td class="code" data-label="Đề xuất"><a href="/duyet/${esc(item.proposalId)}"><code>${esc(item.proposalId)}</code></a></td>
</tr>`,
  )
  .join('\n')}
</tbody>
</table></section>`
      : `<section aria-label="Chi tiết đề xuất đang chọn">
${renderApprovalBody(view.selected, true)}
<p class="meta">Mỗi đề xuất cũng có liên kết trực tiếp tại <a href="/duyet/${esc(view.selected.proposalId)}"><code>/duyet/${esc(view.selected.proposalId)}</code></a>.</p>
</section>`;

  return layout(
    'Chờ tôi duyệt',
    `<h1>Chờ tôi duyệt</h1>
<p class="sub">Đăng nhập giả lập: ${esc(view.viewerLabel)}. Chỉ hiện đề xuất vai của bạn được duyệt; hạn ${esc(view.waitLabel)} tính từ lúc người yêu cầu bấm Gửi.</p>
<div class="inbox-split">
<aside class="queue-card" aria-label="Danh sách đề xuất chờ duyệt">
<div class="queue-head"><span>Đang chờ xử lý</span><span class="meta" style="margin:0">${view.items.length} đề xuất</span></div>
<ul class="queue-list">
${queueRows}
</ul>
</aside>
<div>
${detailHtml}
</div>
</div>`,
    undefined,
    true,
    header,
  );
}

export function approvalPage(view: ApprovalPageView): string {
  const title = proposalTitle('Duyệt', view.items);
  const inProgress =
    view.status === 'confirmed' &&
    view.items.some((item) => item.command === undefined || item.command.status === 'not_sent' || item.command.status === 'sent_unknown');

  return layout(
    title,
    renderApprovalBody(view, false),
    inProgress ? 2 : undefined,
    true,
    view.header,
  );
}
