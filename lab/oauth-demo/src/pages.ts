import { PERSONAS, type Persona } from '@lab/shared';
import { esc, PAGE_SECURITY_HEADERS } from '@lab/gateway';

const STYLE = `
:root{color-scheme:light dark;--bg:#f6f7f9;--panel:#fff;--text:#1b1f24;--muted:#5b6570;--line:#d8dde3;--accent:#0b5fff;--accent-text:#fff;--warn-bg:#fff4d6;--warn-line:#e3b341;--ok-bg:#e4f6e9;--ok-line:#3fa65f;--bad-bg:#fde8e8;--bad-line:#d65454}
@media (prefers-color-scheme:dark){:root{--bg:#14171a;--panel:#1d2126;--text:#e8ebee;--muted:#9aa5b1;--line:#343b43;--accent:#5b92ff;--accent-text:#0a0f1a;--warn-bg:#3a3017;--warn-line:#8a6d1c;--ok-bg:#172a1d;--ok-line:#2f7a47;--bad-bg:#3a1c1c;--bad-line:#9c3d3d}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:44rem;margin:0 auto;padding:1.5rem 1rem 3rem}
a{color:var(--accent);text-decoration:none;text-underline-offset:.15em}
a:hover,a:focus-visible{text-decoration:underline}
h1{font-size:1.4rem;line-height:1.25;margin:0 0 .25rem}
h2{font-size:1.05rem;line-height:1.3;margin:0 0 .5rem}
.sub{color:var(--muted);margin:0 0 1.25rem}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:.6rem;padding:1rem 1.1rem;margin:0 0 1rem}
.banner{border:1px solid var(--warn-line);background:var(--warn-bg);border-radius:.6rem;padding:.6rem .9rem;margin:0 0 1rem;font-size:.95rem}
.banner.info{border-color:var(--line);background:var(--bg)}
.banner.ok{border-color:var(--ok-line);background:var(--ok-bg)}
.banner.bad{border-color:var(--bad-line);background:var(--bad-bg)}
.nowrap{white-space:nowrap}
dl{margin:0}
dt{font-size:.8rem;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.03em;margin:.55rem 0 .1rem}
dd{margin:0 0 .3rem;overflow-wrap:anywhere}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--bg);border:1px solid var(--line);border-radius:.45rem;padding:.7rem .8rem;margin:.5rem 0 0;font-size:.9rem}
.meta{color:var(--muted);font-size:.9rem;margin:.75rem 0 0}
.actions{display:flex;flex-wrap:wrap;gap:.6rem;margin:1rem 0 0}
.actions form{margin:0}
button{font:inherit;font-weight:600;padding:.6rem 1.2rem;border-radius:.45rem;border:1px solid var(--accent);background:var(--accent);color:var(--accent-text);cursor:pointer}
a.button{display:inline-block;font:inherit;font-weight:600;padding:.6rem 1.2rem;border-radius:.45rem;border:1px solid var(--accent);background:var(--accent);color:var(--accent-text);cursor:pointer;text-decoration:none}
a.button:hover,a.button:focus-visible{text-decoration:none;filter:brightness(1.05)}
button.secondary,a.button.secondary{background:transparent;color:var(--accent)}
button.danger{border-color:var(--bad-line);background:transparent;color:var(--bad-line)}
button:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.9em}
header.app{color:var(--muted);font-size:.9rem;margin:0 0 1rem}
footer{color:var(--muted);font-size:.85rem;margin-top:1.5rem}
`;

export interface PageShell {
  readonly title: string;
  readonly appName: string;
  readonly body: string;
}

export function layout(view: PageShell): string {
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(view.title)} - ${esc(view.appName)}</title>
<style>${STYLE}</style>
</head>
<body>
<main>
<header class="app"><strong>${esc(view.appName)}</strong> · ứng dụng thử của Lab, dữ liệu giả</header>
${view.body}
<footer>Ứng dụng thử của Lab: thẻ truy cập nằm ở máy chủ ứng dụng, trình duyệt chỉ giữ cookie phiên.</footer>
</main>
</body>
</html>
`;
}

export { PAGE_SECURITY_HEADERS };

export type Tone = 'info' | 'ok' | 'bad';

export function banner(text: string, tone: Tone): string {
  return `<div class="banner ${tone}" role="${tone === 'bad' ? 'alert' : 'status'}">${esc(text)}</div>`;
}

export function messagePage(
  view: PageShell,
  message: string,
  tone: Tone,
  link?: { readonly href: string; readonly label: string },
): string {
  const next = link === undefined ? '' : `<p><a href="${esc(link.href)}">${esc(link.label)}</a></p>`;
  return layout({ ...view, body: `<h1>${esc(view.title)}</h1>\n${banner(message, tone)}\n${next}` });
}

export function personaOf(employeeId: string): Persona | undefined {
  return Object.values(PERSONAS).find((candidate) => candidate.employeeId === employeeId);
}

export function personText(employeeId: string): string {
  const persona = personaOf(employeeId);
  return persona === undefined ? employeeId : `${persona.fullName} (${employeeId})`;
}

export function personHtml(employeeId: string): string {
  const persona = personaOf(employeeId);
  const code = `<span class="nowrap">${esc(employeeId)}</span>`;
  return persona === undefined ? code : `${esc(persona.fullName)} (${code})`;
}

export function momentLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
  }).format(date);
}
