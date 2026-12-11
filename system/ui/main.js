import { esc } from "./format.js";
import { agentName, loadDraft, mountProposal, mountRun, mountSetup, proposalScreen, runScreen, saveDraft, setupScreen } from "./flow.js";
import { SCREENS } from "./parts.js";
import { casesScreen, cellDetailContent, cellsScreen, reportScreen, selectedCell } from "./screens.js";
import { createTour } from "./tour.js";
import { tourSteps } from "./tour-steps.js";

const REPORT_URL = "../report/sample-refund-report.json";
const APP_NAME = "Chấm agent";
const GUIDE_KEY = "cham-agent-guide-seen";

const RENDERERS = {
  setup: (report, route, ctx) => setupScreen(report, ctx),
  proposal: (report, route, ctx) => proposalScreen(report, ctx),
  run: (report, route, ctx) => runScreen(report, ctx),
  cases: (report, route) => casesScreen(report, route),
  cells: (report, route) => cellsScreen(report, route),
  report: (report) => reportScreen(report),
};

const MOUNTS = {
  setup: mountSetup,
  proposal: mountProposal,
  run: mountRun,
};

const main = document.getElementById("main");
let report = null;
let current = null;
let cleanup = null;

const ctx = {
  draft: null,
  pending: { analysis: false, run: false },
  navigate,
  refresh,
  setDraft(draft) {
    ctx.draft = draft;
    saveDraft(draft);
    document.getElementById("subject").textContent = agentName(draft);
  },
};

function parseRoute(hash) {
  const raw = hash.replace(/^#\/?/, "");
  const [path, query = ""] = raw.split("?");
  const [screen, ...args] = path.split("/").filter(Boolean).map(decodeURIComponent);
  const known = SCREENS.some((s) => s.id === screen);
  return {
    screen: known ? screen : SCREENS[0].id,
    args: known ? args : [],
    params: new URLSearchParams(query),
    known,
    key: known ? raw : SCREENS[0].id,
  };
}

function buildChrome() {
  document.getElementById("subject").textContent = agentName(ctx.draft);
  document.getElementById("sim-badge").hidden = !report.simulated;
  document.getElementById("tour-button").hidden = false;
  document.getElementById("stepper-list").innerHTML = SCREENS.map(
    (s, i) => `<li><a href="#/${s.id}" data-screen="${s.id}"><span class="step-no" aria-hidden="true">${i + 1}</span><span class="step-label">${s.nav}</span></a></li>`,
  ).join("");
  const blocked = report.verdict.result === "blocked";
  const mini = document.getElementById("mini-verdict");
  mini.innerHTML = `<span class="mini-label">Kết luận</span><span class="mini-stamp mini-${report.verdict.result}">${blocked ? "Chặn" : "Đạt"}</span>`;
}

function markNav(screen) {
  for (const link of document.querySelectorAll("#stepper-list a")) {
    if (link.dataset.screen === screen) link.setAttribute("aria-current", "step");
    else link.removeAttribute("aria-current");
  }
}

function tourActive() {
  return document.body.classList.contains("touring");
}

function guideSeen() {
  try {
    return localStorage.getItem(GUIDE_KEY) === "1";
  } catch {
    return false;
  }
}

function markGuideSeen() {
  try {
    localStorage.setItem(GUIDE_KEY, "1");
  } catch {}
}

function updateCellSelection(route) {
  const selected = selectedCell(report, route);
  for (const link of main.querySelectorAll(".cell-link")) {
    const on = link.dataset.case === selected.caseId && link.dataset.criterion === selected.criterionId;
    link.classList.toggle("is-selected", on);
    if (on) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  const detail = document.getElementById("cell-detail");
  detail.innerHTML = cellDetailContent(report, selected);
  if (tourActive()) return;
  const rect = detail.getBoundingClientRect();
  if (rect.top > window.innerHeight - 80 || rect.bottom < 0) detail.scrollIntoView({ block: "start" });
}

function revealCurrentCase() {
  const list = main.querySelector(".case-list ul");
  const currentCase = list && list.querySelector("[aria-current]");
  if (!currentCase || list.scrollWidth <= list.clientWidth) return;
  const item = currentCase.parentElement;
  list.scrollLeft = item.offsetLeft - parseFloat(getComputedStyle(list).paddingLeft);
}

function afterCaseRender() {
  if (tourActive()) return;
  const cited = main.querySelector(".turn.is-cited");
  if (cited) {
    cited.scrollIntoView({ block: "center" });
    cited.focus({ preventScroll: true });
    return;
  }
  const heading = document.getElementById("case-title");
  heading.setAttribute("tabindex", "-1");
  heading.focus({ preventScroll: true });
  const top = main.querySelector(".case-detail").getBoundingClientRect().top;
  if (top < 0 || top > window.innerHeight / 2) heading.scrollIntoView({ block: "start" });
}

function showVerdict(screen) {
  const early = screen === "setup" || screen === "proposal" || (screen === "run" && ctx.pending.run);
  document.getElementById("mini-verdict").hidden = early;
}

function paint(route) {
  if (cleanup) cleanup();
  cleanup = null;
  showVerdict(route.screen);
  main.innerHTML = RENDERERS[route.screen](report, route, ctx);
  if (route.screen === "cases") revealCurrentCase();
  const mount = MOUNTS[route.screen];
  if (mount) cleanup = mount(main, report, ctx) || null;
}

function render() {
  if (!report) return;
  const route = parseRoute(location.hash);
  if (!route.known) history.replaceState(null, "", `#/${route.screen}`);
  if (current && current.key === route.key) return;
  const previous = current;
  current = route;
  markNav(route.screen);
  const screen = SCREENS.find((s) => s.id === route.screen);
  document.title = `${screen.title} - ${APP_NAME}`;
  if (previous && previous.screen === "cells" && route.screen === "cells") {
    updateCellSelection(route);
    return;
  }
  paint(route);
  if (route.screen === "cases" && ((previous && previous.screen === "cases") || route.params.has("steps"))) {
    afterCaseRender();
    return;
  }
  if (!previous || tourActive()) return;
  window.scrollTo(0, 0);
  main.querySelector("h1").focus({ preventScroll: true });
}

function refresh({ focus } = {}) {
  if (!current) return;
  paint(current);
  if (tourActive()) return;
  window.scrollTo(0, 0);
  const target = focus && main.querySelector(focus);
  if (target) target.focus({ preventScroll: true });
}

function navigate(route) {
  const hash = `#/${route}`;
  if (location.hash !== hash) location.hash = hash;
  render();
}

function showLoadError(error) {
  document.title = `Chưa mở được báo cáo - ${APP_NAME}`;
  main.innerHTML = `<div class="load-error">
    <h1 tabindex="-1">Chưa mở được báo cáo</h1>
    <p>Trang này đọc file báo cáo mẫu qua một máy chủ tĩnh, nên không mở được khi bấm đúp vào file HTML hoặc khi máy chủ không thấy file đó. Chạy một trong hai lệnh dưới đây ở thư mục gốc của repo, rồi mở <a href="http://localhost:8000/ui/">http://localhost:8000/ui/</a>.</p>
    <pre>npm run serve --prefix system</pre>
    <pre>python -m http.server 8000 -d system</pre>
    <p class="muted">Chi tiết lỗi: ${esc(error.message)}</p>
  </div>`;
}

async function loadReport() {
  if (window.__REPORT__) return window.__REPORT__;
  const response = await fetch(REPORT_URL, { cache: "no-store" });
  if (!response.ok) throw new Error(`${REPORT_URL} trả về mã ${response.status}`);
  return response.json();
}

async function start() {
  const firstOpen = !location.hash;
  try {
    report = await loadReport();
  } catch (error) {
    showLoadError(error);
    return;
  }
  ctx.draft = loadDraft(report);
  buildChrome();
  render();
  window.addEventListener("hashchange", render);

  const tour = createTour(tourSteps, {
    navigate,
    fallbackFocus: () => main.querySelector("h1"),
    onEnd: markGuideSeen,
  });
  document.getElementById("tour-button").addEventListener("click", () => tour.start());
  document.querySelector("[data-skip]").addEventListener("click", (event) => {
    event.preventDefault();
    main.querySelector("h1").focus();
  });
  if (firstOpen && !guideSeen()) tour.start();
}

start();
