import { PERSONAS, type Persona } from '@lab/shared';
import { esc, PAGE_SECURITY_HEADERS, THEME_CSS } from '@lab/gateway';

const STYLE = `${THEME_CSS}
.app-bar{background:var(--bar-bg);border-bottom:1px solid var(--line)}
.app-bar-inner{max-width:48rem;margin:0 auto;padding:.75rem 1.25rem;min-height:3.75rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem 1rem}
.app-brand{display:inline-flex;align-items:center;gap:.6rem;font-family:var(--display);font-weight:700;font-size:.96875rem;color:var(--ink);letter-spacing:-.015em}
.app-mark{width:1.6rem;height:1.6rem;border-radius:var(--radius-sm);background:var(--accent);color:var(--accent-ink);display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:.8rem}
.app-env{font-size:var(--t-xs);color:var(--muted);background:var(--sunken);border:1px solid var(--line);border-radius:var(--radius-sm);padding:.12rem .5rem}
main{max-width:48rem;margin:0 auto;padding:2rem 1.25rem 3rem}
.banner.info{border-color:var(--line-strong);border-left-color:var(--accent);background:var(--sunken);color:var(--ink)}
dl{margin:0}
dt{font-size:var(--t-xs);font-weight:600;color:var(--muted);margin:.8rem 0 .15rem}
dd{margin:0 0 .35rem;overflow-wrap:anywhere}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--sunken);border:1px solid var(--line);border-radius:var(--radius);padding:.85rem 1rem;margin:.5rem 0 0;font-family:var(--mono);font-size:.84rem;line-height:1.55}
footer{color:var(--muted);font-size:var(--t-xs);margin-top:2.5rem;padding-top:1rem;border-top:1px solid var(--line)}
@media (max-width:40rem){
.app-bar-inner{padding:.6rem 1rem}
main{padding:1.4rem 1rem 2.5rem}
}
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
<a class="skip" href="#main">Bỏ qua điều hướng</a>
<header class="app-bar"><div class="app-bar-inner"><span class="app-brand"><span class="app-mark" aria-hidden="true">A</span>${esc(view.appName)}</span><span class="app-env">Ứng dụng thử của Lab, dữ liệu giả</span></div></header>
<main id="main">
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
