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
  readonly href?: string;
}

const NAV: readonly NavItem[] = [
  { key: 'overview', label: 'Tổng quan', href: '/' },
  { key: 'tools', label: 'Tool', href: '/tools' },
  { key: 'permissions', label: 'Quyền và trường', href: '/permissions' },
  { key: 'playground', label: 'Sân chơi', href: '/playground' },
  { key: 'data', label: 'Dữ liệu gốc', href: '/data' },
  { key: 'trace', label: 'Vết', href: '/trace' },
];

const STYLE = `${THEME_CSS}
.skip{position:absolute;left:-999px;top:0;background:var(--panel);color:var(--text);padding:.6rem .8rem;z-index:10}
.skip:focus{left:.5rem;top:.5rem}
.top{background:var(--bar-bg);color:var(--bar-text)}
.top-inner{max-width:76rem;margin:0 auto;padding:.6rem 1.25rem;display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;align-items:center}
.brand{display:flex;align-items:baseline;gap:.6rem;line-height:1.2;color:inherit;text-decoration:none;font-family:var(--display);font-weight:650;font-size:1.05rem}
.brand:hover{color:inherit}
.brand span{color:var(--bar-muted);font-size:.8125rem;font-weight:500;font-family:var(--sans)}
.top nav{display:flex;flex-wrap:wrap;gap:.15rem;flex:1 1 100%;margin:0 -.6rem}
@media (min-width:60rem){.top nav{flex:1 1 auto;justify-content:flex-end;margin:0}}
.nav-link{display:inline-flex;align-items:center;gap:.4rem;padding:.45rem .6rem;border-radius:6px;color:var(--bar-muted);text-decoration:none;font-size:.9375rem;white-space:nowrap;box-shadow:inset 0 -2px 0 transparent}
.nav-link:hover{color:var(--bar-text);background:#ffffff14}
.nav-link[aria-current=page]{color:var(--bar-text);font-weight:600;border-radius:6px 6px 0 0;box-shadow:inset 0 -2px 0 #6fd3b7}
.nav-link.disabled{color:var(--bar-muted);opacity:.7}
.soon{font-size:.7rem;border:1px solid currentColor;border-radius:999px;padding:.02rem .4rem}
main{max-width:76rem;margin:0 auto;padding:2rem 1.25rem 3rem}
h2{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem}
.sub{max-width:62rem}
.grid{display:grid;grid-template-columns:1fr;gap:1rem}
.grid .panel{margin:0}
@media (min-width:62rem){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.grid .wide{grid-column:1/-1}}
.panel .banner{margin:.3rem 0 0}
.table-wrap{overflow-x:auto}
tbody th{font-weight:600}
td.num,th.num{font-variant-numeric:tabular-nums;white-space:nowrap}
.badge{display:inline-block;border:1px solid var(--line-strong);border-radius:999px;padding:.05rem .55rem;font-size:.78rem;font-weight:600;white-space:nowrap;color:var(--muted);font-family:var(--sans);letter-spacing:0}
.badge.ok{color:var(--ok-text);background:var(--ok-bg);border-color:var(--ok-line)}
.badge.warn{color:var(--warn-text);background:var(--warn-bg);border-color:var(--warn-line)}
.badge.bad{color:var(--bad-text);background:var(--bad-bg);border-color:var(--bad-line)}
.state{font-weight:600}
.state.ok{color:var(--ok-text)}
.state.bad{color:var(--bad-text)}
.detail{display:block;color:var(--muted);font-size:.85rem;margin:.2rem 0 0}
.version{font-family:var(--display);font-size:2rem;font-weight:650;letter-spacing:-.02em;margin:0 0 .4rem}
.tool{padding:1rem 1.1rem}
.tool h2{margin-bottom:.2rem}
.tool .description{margin:.2rem 0 .9rem;max-width:68rem}
.params{font-size:.93rem}
.params th.nested{padding-left:1.4rem;font-weight:500;color:var(--muted)}
.params th.nested code{color:var(--text)}
.required{font-weight:650}
.guest{color:var(--muted);font-size:.82rem;display:block;margin:.15rem 0 0}
.operator-view{border-left:3px solid var(--accent);padding:.15rem 0 .15rem .85rem;margin:0 0 1.25rem;color:var(--muted);max-width:62rem}
.operator-view strong{color:var(--text)}
.filters{display:flex;flex-wrap:wrap;gap:.75rem 1rem;align-items:flex-end;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:1rem 1.25rem;margin:0 0 1rem}
.filters .field{display:flex;flex-direction:column;gap:.2rem;min-width:9rem}
.filters label{font-size:.8125rem;font-weight:600;color:var(--muted);margin:0}
.filters input,.filters select{min-width:9rem}
.filters .matrix{min-width:46rem}
.matrix td{padding:.4rem .45rem}
.matrix select{min-width:8.5rem}
.matrix th[scope=row]{white-space:nowrap}
.code{display:block;font-family:var(--mono);font-size:.75rem;font-weight:400;color:var(--muted);letter-spacing:0}
.role-grid{display:grid;grid-template-columns:1fr;gap:.8rem}
@media (min-width:46rem){.role-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (min-width:70rem){.role-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
.role-card{border:1px solid var(--line);border-radius:8px;padding:.6rem .8rem .75rem;margin:0;min-width:0;background:var(--sunken)}
.role-card legend{padding:0 .35rem;font-weight:600;font-size:.9rem}
.check{display:flex;gap:.5rem;align-items:flex-start;font-weight:400;margin:.35rem 0;font-size:.9rem;line-height:1.35}
.check input{flex:none;margin:.2rem 0 0;accent-color:var(--accent);width:1rem;height:1rem}
.check code{font-size:.82em}
.chips{list-style:none;display:flex;flex-wrap:wrap;gap:.4rem;padding:0;margin:.2rem 0 .6rem}
.chips li,.chips .chip{border:1px solid var(--line);border-radius:999px;padding:.15rem .65rem;font-size:.875rem;background:var(--sunken)}
.decide-grid{display:grid;grid-template-columns:1fr;gap:0 1rem}
@media (min-width:52rem){.decide-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.decide label{margin:.6rem 0 .3rem;font-size:.9rem}
.decide select,.decide input{margin:0}
.result{margin-top:1rem;border:1px solid var(--line);border-radius:8px;padding:.85rem 1rem;background:var(--sunken)}
.result-effect{margin:0}
.result dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:.3rem .9rem;margin:.6rem 0 0;font-size:.92rem}
.result dt{font-weight:600;color:var(--muted);font-size:.85rem}
.result dd{margin:0;overflow-wrap:anywhere}
.rule-actions{margin:.8rem 0 1rem}
.pager{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;margin:.9rem 0 0;font-size:.9rem}
.pager a,.pager span{padding:.2rem .65rem;border:1px solid var(--line);border-radius:6px;color:var(--accent);text-decoration:none;background:var(--panel)}
.pager span[aria-current=page]{background:var(--accent);border-color:var(--accent);color:var(--accent-text);font-weight:600}
.pager .count{color:var(--muted);border:0;padding-left:0;background:none}
.raw-cell{overflow-wrap:anywhere;max-width:26rem}
.raw-cell code{font-size:.85em}
.raw-table{min-width:64rem}
.raw-table tbody th{white-space:nowrap}
.raw-table td.nowrap{white-space:nowrap}
.trace-group small{display:block;color:var(--muted);font-size:.8rem;margin:.15rem 0 0}
.trace-group small code{font-size:.95em}
.trace-when time{white-space:nowrap}
.trace-caller,.trace-entry{white-space:nowrap}
.trace-group h2{justify-content:flex-start}
.trace-group .badge{font-weight:600}
.group-meta{color:var(--muted);font-size:.85rem;font-weight:500}
details summary{cursor:pointer;color:var(--accent);font-size:.9rem;font-weight:600}
details p{margin:.3rem 0 0;overflow-wrap:anywhere}
footer{max-width:76rem;margin:0 auto;padding:0 1.25rem 2.5rem;color:var(--muted);font-size:.8125rem}
.description{max-width:68rem;margin:.2rem 0 1rem}
.form-grid{display:grid;grid-template-columns:1fr;gap:.85rem 1.1rem}
@media (min-width:48rem){.form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.form-grid .field{display:flex;flex-direction:column;gap:.3rem;min-width:0}
.form-grid .field label,.fieldset legend{font-weight:600;font-size:.9375rem;color:var(--text);margin:0}
.req{font-weight:500;color:var(--muted);font-size:.8125rem}
.hint{color:var(--muted);font-size:.8125rem}
.form-grid input,.form-grid select,.form-grid textarea{width:100%}
.form-actions{margin:1rem 0 0}
.fieldset{border:1px solid var(--line);border-radius:8px;padding:.6rem .85rem .9rem;margin:0;min-width:0}
.fieldset legend{padding:0 .35rem}
.verbatim{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--sunken);border:1px solid var(--line);border-radius:8px;padding:.85rem 1rem;font-family:var(--mono);font-size:.85rem;line-height:1.55;margin:.2rem 0 1rem}
.kv th{width:11rem;color:var(--muted);font-weight:600}
.kv td{overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
h2.plain{display:block}
.link{overflow-wrap:anywhere;margin:.5rem 0 0;font-size:.85rem}
@media (max-width:46rem){
.kv th{display:block;width:auto;border-bottom:0;padding-bottom:0;font-size:.8125rem}
.kv td{display:block;padding-top:.1rem;padding-bottom:.5rem}
.kv tr:last-child td{border-bottom:0}
}
.scenario-grid{display:grid;grid-template-columns:1fr;gap:.75rem;margin:.75rem 0 0}
@media (min-width:62rem){.scenario-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.scenario{border:1px solid var(--line);border-radius:8px;padding:.9rem 1rem;margin:0;display:flex;flex-direction:column;align-items:flex-start;gap:.4rem;background:var(--sunken)}
.scenario h3{margin:0;font-size:1rem}
.scenario p{margin:0;font-size:.9rem;color:var(--muted);flex:1}
.scenario button{margin-top:.35rem}
@media (max-width:46rem){
.raw-table{min-width:0}
.stack thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.stack,.stack tbody,.stack tr,.stack th,.stack td{display:block;width:auto}
.stack tr{border-bottom:1px solid var(--line);padding:.45rem 0}
.stack tr:last-child{border-bottom:0}
.stack th,.stack td{border-bottom:0;padding:.14rem 0}
.stack th[scope=row]{padding-top:.25rem;font-size:1.02rem}
.stack td::before{content:attr(data-label);display:block;font-size:.75rem;font-weight:600;color:var(--muted)}
.result dl{grid-template-columns:1fr;gap:.1rem}
.result dt{margin-top:.5rem}
}
`;

export function banner(text: string, tone: Tone = 'bad'): string {
  const role = tone === 'bad' ? 'alert' : 'status';
  return `<div class="banner${tone === 'info' ? '' : ` ${tone}`}" role="${role}">${esc(text)}</div>`;
}

export function layout(options: {
  readonly title: string;
  readonly active: NavKey | null;
  readonly notices: readonly Notice[];
  readonly body: string;
  /** A page's own plain JavaScript, with the nonce the response allows in its content security policy. */
  readonly script?: { readonly code: string; readonly nonce: string };
}): string {
  const items = NAV.map((item) => {
    if (item.href === undefined) {
      return `<span class="nav-link disabled" aria-disabled="true" title="Chưa có trong bản này">${esc(item.label)} <span class="soon">sắp có</span></span>`;
    }
    const current = item.key === options.active ? ' aria-current="page"' : '';
    return `<a class="nav-link" href="${esc(item.href)}"${current}>${esc(item.label)}</a>`;
  }).join('\n');

  const notices = options.notices.map((notice) => banner(notice.text, notice.tone)).join('\n');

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
<header class="top">
<div class="top-inner">
<a class="brand" href="/">Lab kết nối<span>Trang điều khiển</span></a>
<nav aria-label="Sáu màn hình">
${items}
</nav>
</div>
</header>
<main id="main">
<h1>${esc(options.title)}</h1>
${notices}
${options.body}
</main>
<footer>Dữ liệu giả, chỉ chạy trên máy này. Không mở trang điều khiển qua đường hầm hay địa chỉ công khai.</footer>
${options.script === undefined ? '' : `<script nonce="${esc(options.script.nonce)}">${options.script.code}</script>`}
</body>
</html>
`;
}
