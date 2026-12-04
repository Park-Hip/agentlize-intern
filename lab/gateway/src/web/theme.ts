const LIGHT = `--bg:#eef2f0;--panel:#fff;--sunken:#f5f8f6;--text:#14201b;--muted:#55635d;--line:#d5ddd9;--line-strong:#b6c4bd;--accent:#0d6b58;--accent-hover:#0a5747;--accent-text:#fff;--accent-soft:#d9eee5;--warn-bg:#fbf1dc;--warn-line:#d7a23f;--warn-text:#6b4700;--ok-bg:#e2f3e9;--ok-line:#4aa474;--ok-text:#145a3a;--bad-bg:#fbe9e6;--bad-line:#d26a5e;--bad-text:#932b21;--bar-bg:#14302a;--bar-text:#e8f1ed;--bar-muted:#9fbab0`;

const DARK = `--bg:#0f1513;--panel:#17201c;--sunken:#121a17;--text:#e5ece8;--muted:#9aa9a2;--line:#2b3833;--line-strong:#3d4d46;--accent:#4dc4a3;--accent-hover:#6fd3b7;--accent-text:#04211a;--accent-soft:#163a30;--warn-bg:#33290f;--warn-line:#8f6c1f;--warn-text:#f0d38c;--ok-bg:#12291d;--ok-line:#2f7a52;--ok-text:#9fdcba;--bad-bg:#371915;--bad-line:#9b4036;--bad-text:#f2b4aa;--bar-bg:#0a1210;--bar-text:#e5ece8;--bar-muted:#8fa79d`;

export const THEME_CSS = `
:root{color-scheme:light dark;${LIGHT};--sans:"Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif;--display:"Segoe UI Variable Display","Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif;--mono:"Cascadia Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
@media (prefers-color-scheme:dark){:root{${DARK}}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 var(--sans);-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:var(--display);font-weight:650;letter-spacing:-.012em;color:var(--text)}
h1{font-size:1.75rem;line-height:1.2;margin:0 0 .35rem}
h2{font-size:1.2rem;line-height:1.3;margin:0 0 .75rem}
h3{font-size:1rem;line-height:1.35;margin:1.25rem 0 .5rem}
p{margin:0 0 .75rem}
a{color:var(--accent);text-decoration-thickness:1px;text-underline-offset:.18em}
a:hover{color:var(--accent-hover)}
code{font-family:var(--mono);font-size:.86em}
.muted{color:var(--muted)}
.nowrap{white-space:nowrap}
.sub{color:var(--muted);margin:0 0 1.5rem;max-width:44rem}
.meta{color:var(--muted);font-size:.875rem;margin:.75rem 0 0}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:1.25rem 1.35rem;margin:0 0 1rem}
.panel>:last-child{margin-bottom:0}
.banner{border:1px solid var(--warn-line);border-left-width:4px;background:var(--warn-bg);color:var(--warn-text);border-radius:8px;padding:.7rem 1rem;margin:0 0 1rem;font-size:.95rem;line-height:1.5}
.banner.ok{border-color:var(--ok-line);background:var(--ok-bg);color:var(--ok-text)}
.banner.bad{border-color:var(--bad-line);background:var(--bad-bg);color:var(--bad-text)}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{text-align:left;vertical-align:top;padding:.6rem .7rem;border-bottom:1px solid var(--line)}
thead th{font-size:.8125rem;font-weight:600;color:var(--muted);border-bottom-color:var(--line-strong);white-space:nowrap}
tbody tr:last-child th,tbody tr:last-child td{border-bottom:0}
label{display:block;font-weight:600;font-size:.9375rem;margin:0 0 .35rem}
input,select,textarea{font:inherit;color:var(--text)}
select,textarea,input[type=password],input[type=text],input[type=number],input[type=search],input:not([type]){width:100%;padding:.55rem .7rem;border:1px solid var(--line-strong);border-radius:7px;background:var(--panel)}
textarea{min-height:5rem;resize:vertical;line-height:1.5}
button,.btn,a.button{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;font:inherit;font-weight:600;line-height:1.25;padding:.62rem 1.15rem;min-height:2.6rem;border-radius:7px;border:1px solid var(--accent);background:var(--accent);color:var(--accent-text);cursor:pointer;text-decoration:none}
button:hover,.btn:hover,a.button:hover{background:var(--accent-hover);border-color:var(--accent-hover);color:var(--accent-text)}
button.secondary,.btn.secondary,a.button.secondary{background:transparent;color:var(--accent);border-color:var(--line-strong)}
button.secondary:hover,.btn.secondary:hover,a.button.secondary:hover{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
button.danger{background:transparent;color:var(--bad-text);border-color:var(--bad-line)}
button.danger:hover{background:var(--bad-bg);color:var(--bad-text);border-color:var(--bad-line)}
button:disabled{opacity:.55;cursor:not-allowed}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.actions{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin:1rem 0 0}
.actions form{margin:0}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;
