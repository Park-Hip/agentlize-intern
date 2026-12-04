import { PERSONAS, type Persona } from '@lab/shared';
import { esc, PAGE_SECURITY_HEADERS, THEME_CSS } from '@lab/gateway';

const STYLE = `${THEME_CSS}
main{max-width:46rem;margin:0 auto;padding:2rem 1.25rem 3rem}
.banner.info{border-color:var(--line-strong);background:var(--sunken);color:var(--text)}
dl{margin:0}
dt{font-size:.8125rem;font-weight:600;color:var(--muted);margin:.7rem 0 .1rem}
dd{margin:0 0 .3rem;overflow-wrap:anywhere}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--sunken);border:1px solid var(--line);border-radius:8px;padding:.8rem .9rem;margin:.5rem 0 0;font-family:var(--mono);font-size:.85rem}
header.app{display:flex;flex-wrap:wrap;align-items:baseline;gap:.25rem .75rem;color:var(--muted);font-size:.875rem;margin:0 0 1.5rem;padding:0 0 .9rem;border-bottom:1px solid var(--line)}
header.app strong{font-family:var(--display);font-size:1.05rem;color:var(--text)}
footer{color:var(--muted);font-size:.8125rem;margin-top:2.5rem}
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
<header class="app"><strong>${esc(view.appName)}</strong><span>Ứng dụng thử của Lab, dữ liệu giả</span></header>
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
