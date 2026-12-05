const LIGHT = `--bg:#f7f7f8;--surface:#ffffff;--panel:var(--surface);--sunken:#f1f2f4;--sidebar:#f3f4f6;--ink:#111315;--text:var(--ink);--ink-2:#4b5563;--muted:#596069;--line:#e4e5e9;--line-strong:#767d87;--accent:#111827;--accent-hover:#27303f;--accent-ink:#ffffff;--accent-text:var(--accent-ink);--accent-soft:#ebedf0;--ok-bg:#e8f6ef;--ok-line:#238255;--ok-text:#0f5b3a;--warn-bg:#fef3dd;--warn-line:#b46e06;--warn-text:#7c4700;--bad-bg:#fdece9;--bad-line:#c43d32;--bad-text:#9e231c;--lock-bg:#ecedf0;--lock-line:#5b6370;--lock-text:#272d38;--bar-bg:#ffffff;--bar-text:#111315;--bar-muted:#596069;--shadow:0 1px 2px rgba(16,24,40,.05),0 6px 20px rgba(16,24,40,.04)`;

const DARK = `--bg:#0b0d0f;--surface:#141619;--panel:var(--surface);--sunken:#0f1114;--sidebar:#101216;--ink:#f3f4f6;--text:var(--ink);--ink-2:#a6adb8;--muted:#8b93a0;--line:#242830;--line-strong:#636b78;--accent:#f3f4f6;--accent-hover:#d6dae0;--accent-ink:#0b0d0f;--accent-text:var(--accent-ink);--accent-soft:#1f2329;--ok-bg:#0f2920;--ok-line:#3eb480;--ok-text:#7ee2b8;--warn-bg:#2c220e;--warn-line:#d49c2a;--warn-text:#f7ce76;--bad-bg:#331717;--bad-line:#de6b61;--bad-text:#f7a8a0;--lock-bg:#1f2329;--lock-line:#7a8391;--lock-text:#cfd5de;--bar-bg:#141619;--bar-text:#f3f4f6;--bar-muted:#8b93a0;--shadow:0 1px 0 rgba(255,255,255,.03),0 12px 28px rgba(0,0,0,.4)`;

export const THEME_CSS = `
:root{color-scheme:light dark;${LIGHT};--radius-sm:6px;--radius:10px;--radius-lg:12px;--radius-pill:999px;--sp-1:4px;--sp-2:8px;--sp-3:12px;--sp-4:16px;--sp-5:24px;--sp-6:32px;--t-h1:clamp(1.3rem,1.15rem + .65vw,1.625rem);--t-h2:clamp(1.05rem,.98rem + .25vw,1.15rem);--t-body:.96875rem;--t-sm:.875rem;--t-xs:.78125rem;--sans:"Segoe UI Variable Text","Segoe UI",-apple-system,BlinkMacSystemFont,"SF Pro Text",Roboto,"Helvetica Neue",Arial,sans-serif;--display:"Segoe UI Variable Display","Segoe UI",-apple-system,BlinkMacSystemFont,"SF Pro Display",Roboto,"Helvetica Neue",Arial,sans-serif;--mono:"Cascadia Mono",ui-monospace,"SFMono-Regular",Menlo,Consolas,monospace}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${DARK}}}
:root[data-theme=dark]{color-scheme:dark;${DARK}}
:root[data-theme=light]{color-scheme:light;${LIGHT}}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 var(--t-body)/1.55 var(--sans);-webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:var(--display);font-weight:650;letter-spacing:-.018em;color:var(--ink)}
h1{font-size:var(--t-h1);line-height:1.22;margin:0 0 .35rem}
h2{font-size:var(--t-h2);line-height:1.32;margin:0 0 .75rem;letter-spacing:-.012em}
h3{font-size:var(--t-body);line-height:1.35;margin:1.25rem 0 .5rem}
p{margin:0 0 .75rem}
a{color:var(--ink);text-decoration:underline;text-decoration-color:var(--line-strong);text-decoration-thickness:1px;text-underline-offset:.2em;transition:color 120ms ease,text-decoration-color 120ms ease}
a:hover{color:var(--accent);text-decoration-color:var(--accent)}
code{font-family:var(--mono);font-size:.85em}
.muted{color:var(--muted)}
.nowrap{white-space:nowrap}
.nums{font-variant-numeric:tabular-nums}
.sub{color:var(--ink-2);font-size:var(--t-sm);margin:0 0 1.4rem;max-width:62ch;line-height:1.55}
.meta{color:var(--muted);font-size:var(--t-xs);margin:.75rem 0 0;line-height:1.5}
.skip{position:absolute;left:-999px;top:0;background:var(--accent);color:var(--accent-ink);padding:.65rem 1rem;border-radius:var(--radius-sm);font-weight:600;text-decoration:none;z-index:50}
.skip:focus{left:.75rem;top:.75rem}
a[href],button:not(:disabled),summary,select:not(:disabled),label[for],input[type=checkbox]:not(:disabled),input[type=radio]:not(:disabled){cursor:pointer}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-lg);padding:1.25rem 1.4rem;margin:0 0 1rem;box-shadow:var(--shadow)}
.panel>:last-child{margin-bottom:0}
.banner{border:1px solid var(--warn-line);border-left-width:3px;background:var(--warn-bg);color:var(--warn-text);border-radius:var(--radius);padding:.75rem 1rem;margin:0 0 1rem;font-size:var(--t-sm);line-height:1.5}
.banner.ok{border-color:var(--ok-line);background:var(--ok-bg);color:var(--ok-text)}
.banner.bad{border-color:var(--bad-line);background:var(--bad-bg);color:var(--bad-text)}
.banner.neutral{border-color:var(--line-strong);border-left-color:var(--accent);background:var(--sunken);color:var(--ink)}
.pill,.badge{display:inline-flex;align-items:center;gap:.38rem;border:1px solid transparent;border-radius:var(--radius-pill);padding:.14rem .6rem;font-size:var(--t-xs);font-weight:600;white-space:nowrap;color:var(--lock-text);background:var(--lock-bg);font-family:var(--sans);line-height:1.4}
.pill.ok,.badge.ok{color:var(--ok-text);background:var(--ok-bg)}
.pill.warn,.badge.warn{color:var(--warn-text);background:var(--warn-bg)}
.pill.bad,.badge.bad{color:var(--bad-text);background:var(--bad-bg)}
.pill.lock,.badge.lock{color:var(--lock-text);background:var(--lock-bg)}
.dot{width:7px;height:7px;border-radius:999px;background:currentColor;flex:none;display:inline-block}
.impact-bar{display:flex;height:8px;border-radius:999px;overflow:hidden;gap:2px;margin:0 0 .75rem;background:var(--sunken)}
.impact-bar .seg-ok{background:var(--ok-line)}
.impact-bar .seg-warn{background:var(--warn-line)}
.impact-bar .seg-bad{background:var(--bad-line)}
.impact-bar .seg-lock{background:var(--lock-line)}
progress{width:100%;height:8px;border:0;border-radius:999px;background:var(--sunken);overflow:hidden;margin:.5rem 0 0;appearance:none}
progress::-webkit-progress-bar{background:var(--sunken);border-radius:999px}
progress::-webkit-progress-value{background:var(--accent);border-radius:999px}
progress::-moz-progress-bar{background:var(--accent);border-radius:999px}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:var(--t-sm)}
th,td{text-align:left;vertical-align:top;padding:.65rem .8rem;border-bottom:1px solid var(--line)}
thead th{font-size:var(--t-xs);font-weight:600;color:var(--muted);background:var(--sunken);border-bottom:1px solid var(--line);white-space:nowrap}
tbody tr:last-child th,tbody tr:last-child td{border-bottom:0}
label{display:block;font-weight:600;font-size:var(--t-sm);margin:0 0 .35rem;color:var(--ink)}
input,select,textarea{font:inherit;font-size:var(--t-sm);color:var(--ink)}
select,textarea,input[type=password],input[type=text],input[type=number],input[type=search],input[type=date],input:not([type]){width:100%;min-height:2.75rem;padding:.5rem .75rem;border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--surface);transition:border-color 120ms ease}
textarea{min-height:5rem;resize:vertical;line-height:1.5}
button,.btn,a.button{display:inline-flex;align-items:center;justify-content:center;gap:.45rem;font:inherit;font-size:var(--t-sm);font-weight:600;line-height:1.25;padding:.55rem 1.1rem;min-height:2.75rem;border-radius:var(--radius-sm);border:1px solid var(--accent);background:var(--accent);color:var(--accent-ink);text-decoration:none;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease,transform 80ms ease}
button:hover,.btn:hover,a.button:hover{background:var(--accent-hover);border-color:var(--accent-hover);color:var(--accent-ink)}
button:active,.btn:active,a.button:active{transform:translateY(1px)}
button.secondary,.btn.secondary,a.button.secondary{background:var(--surface);color:var(--ink);border-color:var(--line-strong)}
button.secondary:hover,.btn.secondary:hover,a.button.secondary:hover{background:var(--sunken);border-color:var(--accent);color:var(--ink)}
button.danger,.btn.danger{background:var(--surface);color:var(--bad-text);border-color:var(--bad-line)}
button.danger:hover,.btn.danger:hover{background:var(--bad-bg);color:var(--bad-text);border-color:var(--bad-line)}
button.compact,.btn.compact{min-height:2.75rem;padding:.45rem .9rem;font-size:var(--t-sm)}
button:disabled,select:disabled,input:disabled,[aria-disabled=true]{opacity:.55;cursor:not-allowed}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.actions{display:flex;flex-wrap:wrap;gap:.55rem;align-items:center;margin:1rem 0 0}
.actions form{margin:0}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}
`;
