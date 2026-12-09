import { esc, THEME_CSS } from '@lab/gateway';

export type NavKey = 'overview' | 'tools' | 'permissions' | 'playground' | 'data' | 'trace';

export type Tone = 'info' | 'ok' | 'bad';

export interface Notice {
  readonly text: string;
  readonly tone: Tone;
}

interface NavItem {
  readonly key: NavKey;
  readonly label: string;
  readonly href: string;
  readonly group: 'monitor' | 'config';
}

const NAV: readonly NavItem[] = [
  { key: 'overview', label: 'Tổng quan', href: '/', group: 'monitor' },
  { key: 'trace', label: 'Vết', href: '/trace', group: 'monitor' },
  { key: 'data', label: 'Dữ liệu gốc', href: '/data', group: 'monitor' },
  { key: 'permissions', label: 'Quyền và trường', href: '/permissions', group: 'config' },
  { key: 'playground', label: 'Sân chơi', href: '/playground', group: 'config' },
  { key: 'tools', label: 'Tool', href: '/tools', group: 'config' },
];

const STYLE = `${THEME_CSS}
.shell{display:grid;grid-template-columns:1fr;min-height:100dvh}
@media (min-width:60rem){.shell{grid-template-columns:15.5rem minmax(0,1fr)}}
.mobile-bar{background:var(--surface);border-bottom:1px solid var(--line);padding:.55rem 1rem}
@media (min-width:60rem){.mobile-bar{display:none}}
.mobile-bar details summary{min-height:2.75rem;display:flex;align-items:center;justify-content:space-between;gap:.75rem;font-weight:650;color:var(--ink);list-style:none}
.mobile-bar details summary::-webkit-details-marker{display:none}
.mobile-nav-list{display:flex;flex-direction:column;gap:.2rem;padding:.55rem 0 .25rem;border-top:1px solid var(--line);margin-top:.45rem}
.sidebar{display:none;background:var(--sidebar);border-right:1px solid var(--line);padding:1.25rem .9rem;flex-direction:column;gap:1.25rem;position:sticky;top:0;max-height:100dvh;overflow-y:auto}
@media (min-width:60rem){.sidebar{display:flex}}
.brand{display:flex;align-items:center;gap:.65rem;padding:.15rem .5rem;color:var(--ink);text-decoration:none}
.brand:hover{color:var(--ink)}
.brand-mark{width:1.65rem;height:1.65rem;border-radius:var(--radius-sm);background:var(--accent);color:var(--accent-ink);display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:.82rem;flex:none}
.brand-name{display:block;font-family:var(--display);font-weight:700;font-size:.96875rem;line-height:1.2;letter-spacing:-.015em}
.brand-sub{display:block;color:var(--muted);font-size:var(--t-xs);font-weight:500}
.nav-group-label{font-size:var(--t-xs);font-weight:600;color:var(--muted);padding:0 .65rem;margin:0 0 .35rem}
.nav-list{display:flex;flex-direction:column;gap:.2rem}
.nav-link{display:flex;align-items:center;min-height:2.75rem;padding:0 .7rem;border-radius:var(--radius-sm);color:var(--ink-2);text-decoration:none;font-size:var(--t-sm);font-weight:500;transition:background-color 120ms ease,color 120ms ease}
.nav-link:hover{background:var(--sunken);color:var(--ink)}
.nav-link[aria-current=page]{background:var(--surface);color:var(--ink);font-weight:650;border:1px solid var(--line);box-shadow:0 1px 2px rgba(0,0,0,.05)}
.sb-footer{margin-top:auto;padding:.85rem;border-radius:var(--radius);background:var(--surface);border:1px solid var(--line);display:flex;flex-direction:column;gap:.55rem;font-size:var(--t-xs);color:var(--ink-2)}
.sb-footer button,.sb-footer a.btn{width:100%;min-height:2.75rem}
.workspace{min-width:0;display:flex;flex-direction:column}
main{width:100%;max-width:74rem;margin:0 auto;padding:1.75rem 1.75rem 5.5rem;flex:1}
@media (max-width:40rem){main{padding:1.25rem 1rem 5.5rem}}
.page-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:.75rem 1.25rem;padding-bottom:1.1rem;margin-bottom:1.35rem;border-bottom:1px solid var(--line)}
.page-head h1{margin:0 0 .25rem}
.page-head .sub{margin:0}
h2{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem}
h2.plain{display:block}
.stat-strip{display:grid;grid-template-columns:1fr;gap:.85rem;margin:0 0 1.25rem}
@media (min-width:40rem){.stat-strip{grid-template-columns:repeat(3,minmax(0,1fr))}}
.stat-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:.9rem 1.1rem;display:flex;flex-direction:column;gap:.2rem;box-shadow:var(--shadow)}
.stat-label{font-size:var(--t-xs);font-weight:600;color:var(--muted)}
.stat-val{font-family:var(--display);font-size:1.3rem;font-weight:700;letter-spacing:-.02em;color:var(--ink);font-variant-numeric:tabular-nums}
.stat-foot{font-size:var(--t-xs);color:var(--ink-2)}
.grid{display:grid;grid-template-columns:1fr;gap:1.1rem}
.grid .panel{margin:0}
@media (min-width:60rem){.grid{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr)}.grid .wide{grid-column:1/-1}}
.panel .banner{margin:.35rem 0 0}
.table-wrap{overflow-x:auto}
tbody th{font-weight:600}
td.num,th.num{font-variant-numeric:tabular-nums;white-space:nowrap}
.group-row td{background:var(--sunken);font-size:var(--t-xs);font-weight:650;color:var(--ink-2);padding:.45rem .8rem}
.state{display:inline-flex;align-items:center;gap:.38rem;font-weight:600;font-size:var(--t-xs);padding:.14rem .6rem;border-radius:var(--radius-pill)}
.state.ok{color:var(--ok-text);background:var(--ok-bg)}
.state.bad{color:var(--bad-text);background:var(--bad-bg)}
.detail{display:block;color:var(--muted);font-size:var(--t-xs);margin:.2rem 0 0}
.version{font-family:var(--display);font-size:1.75rem;font-weight:700;letter-spacing:-.02em;margin:0 0 .35rem}
.decl-quote{border-left:3px solid var(--accent);background:var(--sunken);border-radius:0 var(--radius-sm) var(--radius-sm) 0;padding:.7rem .95rem;margin:.4rem 0 .75rem;font-weight:500;color:var(--ink)}
.chip-row{display:flex;flex-wrap:wrap;gap:.45rem;margin:0 0 1rem}
.chip-btn{min-height:2.75rem;padding:0 .85rem;border-radius:var(--radius-sm);border:1px solid var(--line-strong);background:var(--surface);color:var(--ink-2);font:inherit;font-size:var(--t-xs);font-weight:600;text-decoration:none;display:inline-flex;align-items:center;gap:.35rem}
.chip-btn:hover{background:var(--sunken);color:var(--ink);border-color:var(--accent)}
.chip-btn.active{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.tool{padding:1.1rem 1.25rem}
.tool h2{margin-bottom:.25rem}
.tool .description{margin:.2rem 0 .85rem;max-width:68ch;color:var(--ink-2)}
.params{font-size:var(--t-sm)}
.params th.nested{padding-left:1.4rem;font-weight:500;color:var(--muted)}
.params th.nested code{color:var(--ink)}
.required{font-weight:650}
.guest{color:var(--muted);font-size:var(--t-xs);display:block;margin:.15rem 0 0}
.operator-view{border-left:3px solid var(--accent);background:var(--sunken);border-radius:0 var(--radius-sm) var(--radius-sm) 0;padding:.7rem 1rem;margin:0 0 1rem;color:var(--ink-2);font-size:var(--t-sm);max-width:68ch}
.operator-view strong{color:var(--ink)}
.priv-tag{display:inline-block;font-size:.7rem;font-weight:600;padding:.06rem .42rem;border-radius:4px;background:var(--warn-bg);color:var(--warn-text);margin-left:.3rem;vertical-align:middle}
.filters{display:flex;flex-wrap:wrap;gap:.75rem 1rem;align-items:flex-end;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:1rem 1.2rem;margin:0 0 1rem}
.filters .field{display:flex;flex-direction:column;gap:.25rem;min-width:9.5rem;flex:1 1 10rem}
.filters label{font-size:var(--t-xs);font-weight:600;color:var(--muted);margin:0}
.matrix td{padding:.5rem .55rem}
.matrix select{min-width:8.5rem;min-height:2.25rem;padding:.3rem .55rem;font-size:var(--t-xs)}
.matrix th[scope=row]{white-space:nowrap}
.perm-cell{display:flex;flex-direction:column;gap:.35rem}
.perm-sub{display:grid;grid-template-columns:4.2rem minmax(0,1fr);gap:.35rem;align-items:center}
.code{display:block;font-family:var(--mono);font-size:.74rem;font-weight:400;color:var(--muted)}
.role-grid{display:grid;grid-template-columns:1fr;gap:.8rem;margin-top:.75rem}
@media (min-width:44rem){.role-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:70rem){.role-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
.role-card{border:1px solid var(--line);border-radius:var(--radius);padding:.65rem .85rem .8rem;margin:0;min-width:0;background:var(--sunken)}
.role-card legend{padding:0 .35rem;font-weight:650;font-size:var(--t-sm)}
.check{display:flex;gap:.5rem;align-items:flex-start;font-weight:400;margin:.35rem 0;font-size:var(--t-sm);line-height:1.35}
.check input{flex:none;margin:.2rem 0 0;accent-color:var(--accent);width:1rem;height:1rem;min-height:0}
.check code{font-size:.82em}
.chips{list-style:none;display:flex;flex-wrap:wrap;gap:.45rem;padding:0;margin:.25rem 0 .75rem}
.chips li,.chips .chip{border:1px solid var(--line);border-radius:var(--radius-pill);padding:.16rem .65rem;font-size:var(--t-xs);background:var(--sunken)}
.decide-grid{display:grid;grid-template-columns:1fr;gap:.75rem 1rem}
@media (min-width:48rem){.decide-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.decide label{margin:0 0 .25rem;font-size:var(--t-xs)}
.decide select,.decide input{margin:0}
.result{margin-top:1rem;border:1px solid var(--line);border-radius:var(--radius);padding:.9rem 1.05rem;background:var(--sunken)}
.result-effect{margin:0}
.result dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:.3rem .9rem;margin:.6rem 0 0;font-size:var(--t-sm)}
.result dt{font-weight:600;color:var(--muted);font-size:var(--t-xs)}
.result dd{margin:0;overflow-wrap:anywhere}
.sticky-save{position:sticky;bottom:0;z-index:20;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem 1rem;padding:.85rem 1.15rem;margin:1.25rem 0 0;border-radius:var(--radius);background:var(--surface);border:1px solid var(--line-strong);box-shadow:0 8px 24px rgba(0,0,0,.14)}
.sticky-save .actions{margin:0}
.sticky-save .meta{margin:0}
.rule-actions{margin:.8rem 0 1rem}
.pager{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;margin:.9rem 0 0;font-size:var(--t-sm)}
.pager a,.pager span{min-height:2.75rem;min-width:2.75rem;display:inline-flex;align-items:center;justify-content:center;padding:0 .7rem;border:1px solid var(--line);border-radius:var(--radius-sm);color:var(--ink);text-decoration:none;background:var(--surface)}
.pager span[aria-current=page]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-weight:600}
.pager .count{color:var(--muted);border:0;background:none;min-width:auto}
.raw-cell{overflow-wrap:anywhere;max-width:26rem}
.raw-cell code{font-size:.84em}
.raw-table{min-width:56rem}
.raw-table tbody th{white-space:nowrap}
.raw-table td.nowrap{white-space:nowrap}
.trace-group small{display:block;color:var(--muted);font-size:var(--t-xs);margin:.15rem 0 0}
.trace-group small code{font-size:.95em}
.trace-when time{white-space:nowrap}
.trace-caller,.trace-entry{white-space:nowrap}
.trace-group h2{justify-content:flex-start}
.group-meta{color:var(--muted);font-size:var(--t-xs);font-weight:500}
#trace-groups[data-view-mode=story] .trace-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
#trace-groups[data-view-mode=story] .trace-table,#trace-groups[data-view-mode=story] .trace-table tbody{display:grid;gap:.55rem;width:100%}
#trace-groups[data-view-mode=story] .trace-table tr{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));gap:.35rem .9rem;padding:.75rem .95rem;border:1px solid var(--line);border-left:3px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--sunken)}
#trace-groups[data-view-mode=story] .trace-table td{display:block;border:0;padding:0;text-align:left}
#trace-groups[data-view-mode=story] .trace-table td::before{content:attr(data-label);display:block;font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);margin:0 0 .12rem}
details summary{min-height:2.75rem;display:flex;align-items:center;gap:.45rem;color:var(--ink);font-size:var(--t-sm);font-weight:600}
details p{margin:.35rem 0 0;overflow-wrap:anywhere}
footer{width:100%;max-width:74rem;margin:0 auto;padding:1rem 1.75rem 2.25rem;color:var(--muted);font-size:var(--t-xs);border-top:1px solid var(--line)}
.description{max-width:68ch;margin:.2rem 0 1rem;color:var(--ink-2)}
.form-grid{display:grid;grid-template-columns:1fr;gap:.85rem 1.1rem}
@media (min-width:44rem){.form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.form-grid .field{display:flex;flex-direction:column;gap:.3rem;min-width:0}
.form-grid .field label,.fieldset legend{font-weight:600;font-size:var(--t-sm);color:var(--ink);margin:0}
.req{font-weight:500;color:var(--muted);font-size:var(--t-xs)}
.hint{color:var(--muted);font-size:var(--t-xs)}
.form-grid input,.form-grid select,.form-grid textarea{width:100%}
.form-actions{margin:1rem 0 0}
.fieldset{border:1px solid var(--line);border-radius:var(--radius);padding:.75rem .9rem .95rem;margin:0;min-width:0}
.fieldset legend{padding:0 .35rem}
.verbatim{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--sunken);border:1px solid var(--line);border-radius:var(--radius);padding:.85rem 1rem;font-family:var(--mono);font-size:.84rem;line-height:1.55;margin:.25rem 0 1rem}
.kv th{width:11rem;color:var(--muted);font-weight:600}
.kv td{overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.link{overflow-wrap:anywhere;margin:.5rem 0 0;font-size:var(--t-xs)}
.scenario-grid{display:grid;grid-template-columns:1fr;gap:.8rem;margin:.6rem 0 0}
@media (min-width:44rem){.scenario-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:68rem){.scenario-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
.scenario{border:1px solid var(--line);border-radius:var(--radius);padding:.95rem 1.05rem;margin:0;display:flex;flex-direction:column;align-items:flex-start;gap:.45rem;background:var(--surface);box-shadow:var(--shadow)}
.scenario h3{margin:0;font-size:var(--t-sm);font-weight:650}
.scenario p{margin:0;font-size:var(--t-xs);color:var(--ink-2);flex:1;line-height:1.5}
.scenario button{margin-top:.35rem}
.preview-summary-box{margin-top:1rem;padding:1rem;border:1px solid var(--line);border-radius:var(--radius);background:var(--sunken)}
.impact-stats{display:flex;flex-wrap:wrap;gap:.4rem 1rem;align-items:center;font-size:var(--t-sm);margin:0 0 .5rem}
.impact-item{display:inline-flex;align-items:center;gap:.38rem;font-weight:650;color:var(--ink);font-variant-numeric:tabular-nums}
.impact-item small{font-weight:400;color:var(--ink-2)}
.impact-diff{margin-left:auto;font-size:var(--t-xs);color:var(--muted)}
tr.changed td{background:var(--accent-soft)}
@media (max-width:44rem){
.kv th{display:block;width:auto;border-bottom:0;padding-bottom:0;font-size:var(--t-xs)}
.kv td{display:block;padding-top:.1rem;padding-bottom:.5rem}
.kv tr:last-child td{border-bottom:0}
.raw-table{min-width:0}
.stack thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.stack,.stack tbody,.stack tr,.stack th,.stack td{display:block;width:auto}
.stack tr{border-bottom:1px solid var(--line);padding:.5rem 0}
.stack tr:last-child{border-bottom:0}
.stack th,.stack td{border-bottom:0;padding:.14rem 0}
.stack th[scope=row]{padding-top:.25rem;font-size:.98rem}
.stack td::before{content:attr(data-label);display:block;font-size:var(--t-xs);font-weight:600;color:var(--muted)}
.result dl{grid-template-columns:1fr;gap:.1rem}
.result dt{margin-top:.5rem}
.story-step{grid-template-columns:1fr;gap:.25rem}
.sticky-save{padding:.75rem .9rem}
}
`;

export function banner(text: string, tone: Tone = 'bad'): string {
  const role = tone === 'bad' ? 'alert' : 'status';
  return `<div class="banner${tone === 'info' ? '' : ` ${tone}`}" role="${role}">${esc(text)}</div>`;
}

function navLinksFor(items: readonly NavItem[], active: NavKey | null): string {
  return items
    .map((item) => {
      const current = item.key === active ? ' aria-current="page"' : '';
      return `<a class="nav-link" href="${esc(item.href)}"${current}>${esc(item.label)}</a>`;
    })
    .join('\n');
}

export function layout(options: {
  readonly title: string;
  readonly active: NavKey | null;
  readonly notices: readonly Notice[];
  readonly body: string;
  readonly gatewayUrl?: string | undefined;
  readonly script?: { readonly code: string; readonly nonce: string };
}): string {
  const monitorItems = NAV.filter((item) => item.group === 'monitor');
  const configItems = NAV.filter((item) => item.group === 'config');
  const allMobileItems = navLinksFor(NAV, options.active);
  const notices = options.notices.map((notice) => banner(notice.text, notice.tone)).join('\n');
  const approvalHref = options.gatewayUrl === undefined ? '/cho-duyet' : `${options.gatewayUrl.replace(/\/$/, '')}/cho-duyet`;

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(options.title)} - Lab kết nối</title>
<style>${STYLE}</style>
</head>
<body>
<a class="skip" href="#main">Bỏ qua điều hướng</a>
<div class="mobile-bar">
<details class="mobile-nav">
<summary><span>Menu · ${esc(options.title)}</span><span class="muted">6 màn hình</span></summary>
<nav class="mobile-nav-list" aria-label="Điều hướng di động">
${allMobileItems}
</nav>
</details>
</div>
<div class="shell">
<aside class="sidebar">
<a class="brand" href="/"><span class="brand-mark" aria-hidden="true">L</span><span><span class="brand-name">Lab kết nối</span><span class="brand-sub">Trang điều khiển</span></span></a>
<nav aria-label="Giám sát">
<p class="nav-group-label">Giám sát</p>
<div class="nav-list">
${navLinksFor(monitorItems, options.active)}
</div>
</nav>
<nav aria-label="Cấu hình và thử nghiệm">
<p class="nav-group-label">Cấu hình và thử nghiệm</p>
<div class="nav-list">
${navLinksFor(configItems, options.active)}
</div>
</nav>
<div class="sb-footer">
<span>Chỉ mở trên máy nội bộ</span>
<a class="btn secondary compact" href="${esc(approvalHref)}">Hộp Chờ tôi duyệt</a>
<button type="button" class="secondary compact" id="theme-toggle" aria-pressed="false">Chế độ Tối</button>
</div>
</aside>
<div class="workspace">
<main id="main">
<h1>${esc(options.title)}</h1>
${notices}
${options.body}
</main>
<footer>Dữ liệu giả, chỉ chạy trên máy này. Không mở trang điều khiển qua đường hầm hay địa chỉ công khai.</footer>
</div>
</div>
<script defer src="/assets/console.js"></script>
${options.script === undefined ? '' : `<script nonce="${esc(options.script.nonce)}">${options.script.code}</script>`}
</body>
</html>
`;
}
