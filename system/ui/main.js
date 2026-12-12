import { esc } from "./format.js";
import { mountProposal, mountRun, mountSetup, proposalScreen, runScreen, setupScreen, startScreen } from "./flow.js";
import { SCREENS } from "./parts.js";
import { computeVerdict, normalizeSettings } from "./report.js";
import {
  casesScreen,
  cellDetailContent,
  effectiveSelectedCell,
  methodScreen,
  mountMethod,
  mountResults,
  overviewScreen,
  resultsFiltersKey,
  resultsScreen,
  runsScreen,
} from "./screens.js";
import { createTour } from "./tour.js";
import { tourSteps } from "./tour-steps.js";

const REPORT_URL = "../report/sample-refund-report.json";
const APP_NAME = "Chấm agent";
const GUIDE_KEY = "cham-agent-guide-seen";
const RUN_KEY = "cham-agent-run-done";
const SETTINGS_KEY = "cham-agent-settings";

const RENDERERS = {
  start: (report) => startScreen(report),
  setup: (report) => setupScreen(report),
  proposal: (report, route, ctx) => proposalScreen(report, ctx),
  run: (report, route, ctx) => runScreen(report, ctx),
  overview: (report, route, ctx) => overviewScreen(report, ctx.settings),
  results: (report, route, ctx) => resultsScreen(report, route, ctx.settings),
  cases: (report, route, ctx) => casesScreen(report, route, ctx.settings),
  method: (report, route, ctx) => methodScreen(report, ctx.settings),
  runs: (report, route, ctx) => runsScreen(report, ctx.settings),
};

const MOUNTS = {
  setup: mountSetup,
  proposal: mountProposal,
  run: mountRun,
  method: mountMethod,
  results: mountResults,
};

const main = document.getElementById("main");
let report = null;
let current = null;
let cleanup = null;

const ctx = {
  pending: { analysis: false, run: false },
  settings: null,
  navigate,
  refresh,
  saveSettings() {
    persistSettings();
  },
  refreshSettings({ focus } = {}) {
    updateAgentStamp();
    refresh({ focus, keepScroll: true });
  },
  refreshResults({ focus } = {}) {
    const route = parseRoute(location.hash);
    const scrollY = window.scrollY;
    current = route;
    paint(route);
    if (tourActive()) return;
    window.scrollTo(0, scrollY);
    const target = focus && main.querySelector(focus);
    if (target && !target.disabled) target.focus({ preventScroll: true });
  },
  markRunDone() {
    remember(RUN_KEY);
  },
};

function remembered(key) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function remember(key) {
  try {
    localStorage.setItem(key, "1");
  } catch {}
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return normalizeSettings(report, raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeSettings(report, null);
  }
}

function persistSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(ctx.settings));
  } catch {}
}

function homeScreen() {
  return remembered(RUN_KEY) ? "overview" : "start";
}

function parseRoute(hash) {
  const raw = hash.replace(/^#\/?/, "");
  const [path, query = ""] = raw.split("?");
  const [screen, ...args] = path.split("/").filter(Boolean).map(decodeURIComponent);
  const known = SCREENS.some((s) => s.id === screen);
  const fallback = homeScreen();
  return {
    screen: known ? screen : fallback,
    args: known ? args : [],
    params: new URLSearchParams(query),
    known,
    key: known ? raw : fallback,
  };
}

function navItem(screen, index, numbered) {
  const number = numbered ? `<span class="step-no" aria-hidden="true">${index + 1}</span>` : "";
  return `<li><a href="#/${screen.id}" data-screen="${screen.id}">${number}<span class="step-label">${screen.nav}</span></a></li>`;
}

function updateAgentStamp() {
  if (!report) return;
  const verdict = computeVerdict(report, ctx.settings?.threshold);
  const blocked = verdict.result === "blocked";
  document.getElementById("agent-meta").innerHTML = `Lần chạy #1, ${report.cases.length} ca thử. Kết luận <a class="mini-stamp mini-${verdict.result}" href="#/overview">${blocked ? "Chặn" : "Đạt"}</a>`;
}

function buildChrome() {
  const agent = report.agent;
  document.getElementById("subject").textContent = agent.name;
  document.getElementById("sim-badge").hidden = !report.simulated;
  document.getElementById("tour-button").hidden = false;
  document.getElementById("stepper-list").innerHTML = SCREENS.filter((s) => s.kind === "onboarding")
    .map((s, i) => navItem(s, i, true))
    .join("");
  document.getElementById("tab-list").innerHTML = SCREENS.filter((s) => s.kind === "tab")
    .map((s, i) => navItem(s, i, false))
    .join("");
  document.getElementById("agent-name").textContent = agent.name;
  updateAgentStamp();
}

function setMode(kind) {
  document.body.dataset.mode = kind;
  document.getElementById("stepper").hidden = kind !== "onboarding";
  document.getElementById("agent-bar").hidden = kind !== "tab";
  document.getElementById("subject").hidden = kind === "start";
}

function markNav(screen) {
  for (const link of document.querySelectorAll("#stepper-list a, #tab-list a")) {
    if (link.dataset.screen === screen) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const tabs = document.querySelector(".tabs");
  const active = document.querySelector("#tab-list a[aria-current]");
  if (tabs && active && tabs.scrollWidth > tabs.clientWidth) {
    tabs.scrollLeft = active.offsetLeft - (tabs.clientWidth - active.offsetWidth) / 2;
  }
}

function tourActive() {
  return document.body.classList.contains("touring");
}

function updateCellSelection(route) {
  const selected = effectiveSelectedCell(report, route, ctx.settings);
  for (const link of main.querySelectorAll(".cell-link")) {
    const on = Boolean(selected) && link.dataset.case === selected.caseId && link.dataset.criterion === selected.criterionId;
    link.classList.toggle("is-selected", on);
    if (on) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  const detail = document.getElementById("cell-detail");
  if (!detail || !selected) return;
  detail.innerHTML = cellDetailContent(report, selected, ctx.settings);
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

function paint(route) {
  if (cleanup) cleanup();
  cleanup = null;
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
  const screen = SCREENS.find((s) => s.id === route.screen);
  setMode(screen.kind);
  markNav(route.screen);
  document.title = `${screen.title} - ${APP_NAME}`;
  if (
    previous &&
    previous.screen === "results" &&
    route.screen === "results" &&
    resultsFiltersKey(report, previous, ctx.settings) === resultsFiltersKey(report, route, ctx.settings)
  ) {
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

function refresh({ focus, keepScroll = false } = {}) {
  if (!current) return;
  const scrollY = window.scrollY;
  paint(current);
  if (tourActive()) return;
  window.scrollTo(0, keepScroll ? scrollY : 0);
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
  setMode("start");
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
  ctx.settings = loadSettings();
  buildChrome();
  render();
  window.addEventListener("hashchange", render);

  const tour = createTour(tourSteps, {
    navigate,
    fallbackFocus: () => main.querySelector("h1"),
    onEnd: () => remember(GUIDE_KEY),
  });
  document.getElementById("tour-button").addEventListener("click", () => tour.start());
  main.addEventListener("click", (event) => {
    const tag = event.target.closest("button.source");
    if (!tag) return;
    const why = document.getElementById(tag.getAttribute("aria-controls"));
    const open = tag.getAttribute("aria-expanded") !== "true";
    tag.setAttribute("aria-expanded", String(open));
    why.hidden = !open;
  });
  document.querySelector("[data-skip]").addEventListener("click", (event) => {
    event.preventDefault();
    main.querySelector("h1").focus();
  });
  if (firstOpen && !remembered(GUIDE_KEY)) tour.start();
}

start();
