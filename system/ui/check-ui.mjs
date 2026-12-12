import { mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startServer } from "./serve.mjs";
import { tourSteps } from "./tour-steps.js";
import { singleFileHtml } from "./build-single-file.mjs";

const SHOTS = fileURLToPath(new URL("../../scratch/ui-checks/", import.meta.url));
const FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);

const SCREENS = [
  { hash: "#/start", h1: "Chấm agent trước khi cho nó chạy thật", ready: ".start-add", kind: "start" },
  { hash: "#/setup", h1: "Mô tả agent", ready: ".agent-form", kind: "onboarding" },
  { hash: "#/proposal", h1: "Đề xuất cách chấm", ready: ".run-start", kind: "onboarding" },
  { hash: "#/run", h1: "Chạy thử", ready: "#done-title", kind: "onboarding" },
  { hash: "#/overview", h1: "Tổng quan", ready: ".stamp", kind: "tab" },
  { hash: "#/results", h1: "Kết quả từng ô", ready: "table.matrix", kind: "tab" },
  { hash: "#/cases/CA-07", h1: "Ca thử", ready: ".case-detail", kind: "tab" },
  { hash: "#/method", h1: "Cách chấm", ready: ".expectations", kind: "tab" },
  { hash: "#/runs", h1: "Lần chạy", ready: ".runs-table", kind: "tab" },
];

const START_H1 = SCREENS[0].h1;
const BLOCKING_CELL = "#/results/CA-03/confirm_before_refund";
const TOUR_END = `#/${tourSteps[tourSteps.length - 1].route}`;
const UNLABELLED = ["start", "next-steps", "action-bar", "no-total"];

const PROFILES = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, colorScheme: "light", interact: true },
  { name: "laptop-dark", viewport: { width: 1280, height: 720 }, colorScheme: "dark" },
  { name: "tablet", viewport: { width: 820, height: 1180 }, colorScheme: "light", isMobile: true, hasTouch: true },
  { name: "phone-360-dark", viewport: { width: 360, height: 740 }, colorScheme: "dark", isMobile: true, hasTouch: true, interact: true },
  { name: "phone-390", viewport: { width: 390, height: 844 }, colorScheme: "light", isMobile: true, hasTouch: true },
];

const problems = [];
const warnings = [];

function check(profile, condition, message) {
  if (!condition) problems.push(`${profile.name}: ${message}`);
}

function firstLine(error) {
  return String(error.message).split("\n")[0];
}

function isFontUrl(url) {
  try {
    return FONT_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
}

async function settle(page) {
  await page.evaluate(
    () =>
      new Promise((done) => {
        let quiet = 0;
        let last = "";
        const tick = () => {
          const spot = document.querySelector(".tour-spot");
          const rect = spot ? spot.getBoundingClientRect() : null;
          const key = rect ? [rect.top, rect.left, rect.width, rect.height].join() : "";
          const running = document.getAnimations().some((a) => a.playState === "running");
          quiet = !running && key === last ? quiet + 1 : 0;
          last = key;
          if (quiet >= 3) done();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

async function geometry(page, selector) {
  return page.evaluate((targetSelector) => {
    const box = (element) => {
      if (!element) return null;
      const r = element.getBoundingClientRect();
      return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const width = document.documentElement.clientWidth;
    let sticky = 0;
    for (const element of document.querySelectorAll("[data-sticky]")) {
      const style = getComputedStyle(element);
      if (style.position !== "sticky" && style.position !== "fixed") continue;
      const r = element.getBoundingClientRect();
      if (r.width >= width * 0.6 && r.top <= 1) sticky = Math.max(sticky, r.bottom);
    }
    return {
      target: box(document.querySelector(targetSelector)),
      spot: box(document.querySelector(".tour-spot")),
      card: box(document.querySelector(".tour-card")),
      title: document.querySelector(".tour-title")?.textContent,
      count: document.querySelector(".tour-count")?.textContent,
      vw: width,
      vh: window.innerHeight,
      sticky,
    };
  }, selector);
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

async function noHorizontalOverflow(page) {
  const { width } = page.viewportSize();
  return page.evaluate((limit) => document.documentElement.scrollWidth <= limit && window.innerWidth <= limit, width);
}

async function walkTour(page, profile) {
  await page.click("#tour-button");
  await page.waitForSelector(".tour-card", { state: "visible", timeout: 5000 }).catch(() => null);
  check(profile, await page.isVisible(".tour-card"), "tour did not open from the button");
  if (!(await page.isVisible(".tour-card"))) return;
  for (const [i, step] of tourSteps.entries()) {
    await page.waitForFunction((title) => document.querySelector(".tour-title")?.textContent === title, step.title, { timeout: 5000 }).catch(() => null);
    await settle(page);
    const g = await geometry(page, step.target);
    const label = `tour step ${i + 1} (${step.target})`;
    check(profile, g.title === step.title, `${label}: title is "${g.title}"`);
    check(profile, g.count === `Bước ${i + 1} trên ${tourSteps.length}`, `${label}: counter is "${g.count}"`);
    check(profile, g.target && g.target.width > 0 && g.target.height > 0, `${label}: target is missing or hidden`);
    if (g.target) {
      const visibleTop = Math.max(g.target.top, 0);
      check(profile, g.spot.left <= g.target.left && g.spot.right >= g.target.right && g.spot.top <= visibleTop + 1, `${label}: spotlight does not cover the target`);
      check(profile, g.target.top >= g.sticky - 1, `${label}: target top ${Math.round(g.target.top)} is under the sticky header ending at ${Math.round(g.sticky)}`);
      check(profile, g.target.top < g.vh - 60, `${label}: target top ${Math.round(g.target.top)} is below the fold`);
      const head = { ...g.target, bottom: Math.min(g.target.bottom, g.target.top + 60) };
      check(profile, !overlaps(g.card, head), `${label}: card covers the start of the target`);
    }
    check(profile, g.card.left >= 0 && g.card.top >= 0 && g.card.right <= g.vw + 0.5 && g.card.bottom <= g.vh + 0.5, `${label}: card is outside the viewport`);
    check(profile, await noHorizontalOverflow(page), `${label}: page scrolls sideways`);
    await page.screenshot({ path: `${SHOTS}${profile.name}-tour-${String(i + 1).padStart(2, "0")}.png` });
    try {
      await page.click(".tour-next");
    } catch (error) {
      check(profile, false, `${label}: cannot press the next button (${firstLine(error)})`);
      await page.keyboard.press("Escape");
      return;
    }
  }
  await page.waitForSelector(".tour-card", { state: "detached", timeout: 3000 }).catch(() => null);
  check(profile, (await page.$(".tour-card")) === null, "tour did not end after the last step");
  const after = await page.evaluate(() => ({
    focus: document.activeElement?.tagName,
    hash: location.hash,
    inert: document.querySelectorAll("[inert]").length,
  }));
  check(profile, after.focus === "H1", `focus after the tour is on ${after.focus}, not the screen heading`);
  check(profile, after.hash === TOUR_END, `tour ended on ${after.hash}, not ${TOUR_END}`);
  check(profile, after.inert === 0, "page stays inert after the tour");
}

async function heading(page, text) {
  await page.waitForFunction((h1) => document.querySelector("main h1")?.textContent === h1, text, { timeout: 5000 }).catch(() => null);
  return page.textContent("main h1");
}

async function shoot(page, profile, name, fullPage = false) {
  await page.screenshot({ path: `${SHOTS}${profile.name}-${name}.png`, fullPage });
}

async function chrome(page) {
  return page.evaluate(() => ({
    hash: location.hash,
    stepper: !document.getElementById("stepper").hidden,
    agentBar: !document.getElementById("agent-bar").hidden,
    subject: !document.getElementById("subject").hidden,
    step: document.querySelector("#stepper-list a[aria-current='page']")?.getAttribute("href"),
    tab: document.querySelector("#tab-list a[aria-current='page']")?.getAttribute("href"),
  }));
}

async function checkFirstVisit(page, profile, baseUrl) {
  await page.goto(`${baseUrl}#/overview`);
  await page.waitForSelector(".stamp");
  await settle(page);
  check(profile, (await page.$(".tour-card")) === null, "tour opens by itself on a deep link");
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${baseUrl}?lan-dau=1`);
  check(profile, (await heading(page, START_H1)) === START_H1, "the first visit does not open the start screen");
  await settle(page);
  const first = { ...(await chrome(page)), tour: await page.evaluate(() => Boolean(document.querySelector(".tour-card"))) };
  check(profile, first.hash === "#/start", `the first visit lands on ${first.hash}`);
  check(profile, first.tour, "the guide does not open by itself on the first visit");
  check(profile, !first.stepper && !first.agentBar && !first.subject, "the start screen shows the stepper, the agent bar or the agent name");
  check(profile, await noHorizontalOverflow(page), "start: page scrolls sideways");
  await shoot(page, profile, "start-first-visit");
  await page.click(".tour-skip");
  await page.waitForFunction(() => !document.querySelector(".tour-card"), null, { timeout: 5000 }).catch(() => null);
  check(profile, (await page.$(".tour-card")) === null, "the guide does not close from its skip button");
  check(profile, await page.evaluate(() => document.querySelectorAll("[inert]").length === 0), "page stays inert after the guide closes");
  await page.goto(`${baseUrl}?mo-lai=1`);
  await page.waitForSelector(".start-add");
  await settle(page);
  check(profile, (await page.$(".tour-card")) === null, "the guide reopens on a later visit");
}

async function waitOrSkip(page, profile, done, realTime) {
  if (realTime) {
    const started = Date.now();
    await page.waitForSelector(done, { timeout: 15000 }).catch(() => null);
    return Date.now() - started;
  }
  await page.click(".skip-wait");
  await page.waitForSelector(done, { timeout: 5000 }).catch(() => null);
  return 0;
}

async function checkSetup(page, profile) {
  await page.click(".start-add");
  check(profile, (await heading(page, "Mô tả agent")) === "Mô tả agent", "the add button does not open the setup screen");
  const setup = await page.evaluate(() => ({
    name: document.getElementById("f-name")?.value,
    nameLocked: document.getElementById("f-name")?.readOnly,
    descriptionLocked: document.getElementById("f-description")?.readOnly,
    description: document.getElementById("f-description")?.value.length,
    sample: document.querySelector(".choice:not(.is-disabled) input")?.checked,
    own: document.querySelector(".choice.is-disabled input")?.disabled,
    hint: document.querySelector(".step-hint")?.textContent.trim(),
    submit: document.querySelector(".agent-form .button-primary")?.textContent.trim(),
  }));
  check(profile, setup.name === "Trợ lý hoàn tiền", `the form starts with the name "${setup.name}"`);
  check(profile, setup.nameLocked && setup.descriptionLocked, "the sample agent name or description can be edited");
  check(profile, setup.description > 100, "the sample description is missing");
  check(profile, setup.sample && setup.own, "the sample agent is not chosen, or the own agent choice is not disabled");
  check(profile, setup.hint?.startsWith("Việc của bạn:"), "setup screen has no step hint");
  check(profile, setup.submit === "Sinh kỳ vọng", `the setup button reads "${setup.submit}"`);
  const nav = await chrome(page);
  check(profile, nav.stepper && !nav.agentBar && nav.step === "#/setup", `setup shows stepper ${nav.stepper}, agent bar ${nav.agentBar}, current step ${nav.step}`);
  check(profile, await noHorizontalOverflow(page), "setup: page scrolls sideways");
  await shoot(page, profile, "setup");
}

async function checkFlow(page, profile) {
  const realTime = profile.name === "desktop";
  await checkSetup(page, profile);
  await page.click(".agent-form .button-primary");
  check(profile, (await heading(page, "Đề xuất cách chấm")) === "Đề xuất cách chấm", "submitting does not open the proposal");
  await page.waitForSelector(".stage.is-done", { timeout: 5000 }).catch(() => null);
  const loading = await page.evaluate(() => ({
    stages: document.querySelectorAll(".stage").length,
    busy: document.querySelector(".working")?.getAttribute("aria-busy"),
    spinner: Boolean(document.querySelector(".working-head .spinner")),
    live: document.querySelector(".working-live")?.textContent,
  }));
  check(profile, loading.stages === 4, `the proposal loading shows ${loading.stages} stages, expected 4`);
  check(profile, loading.busy === "true" && loading.spinner, "the proposal loading has no busy state or spinner");
  check(profile, Boolean(loading.live), "the proposal loading has no live status text");
  check(profile, await noHorizontalOverflow(page), "proposal loading: page scrolls sideways");
  await shoot(page, profile, "proposal-loading");
  const analysisTime = await waitOrSkip(page, profile, ".run-start", realTime);
  if (realTime) check(profile, analysisTime > 2500 && analysisTime < 9000, `the proposal took ${analysisTime} ms, expected about 4 to 5 s`);
  const proposal = await page.evaluate(() => ({
    notice: Boolean(document.querySelector(".notice")),
    kinds: [...document.querySelectorAll(".expectation-kind")].map((k) => k.querySelectorAll(".expectation").length),
    tools: [...document.querySelectorAll(".tool-list .tag")].map((t) => t.textContent),
    cases: document.querySelectorAll(".case-proposal").length,
    start: document.querySelector(".run-start")?.textContent.trim(),
    focus: document.activeElement?.tagName,
  }));
  check(profile, proposal.notice, "the proposal does not say it is prebuilt");
  check(profile, proposal.kinds.join() === "1,2,2", `the proposal shows ${proposal.kinds.join(",")} expectations per kind, expected 1,2,2`);
  check(profile, proposal.tools.join() === "Chỉ đọc,Chỉ đọc,Ghi dữ liệu", `the proposal labels tools ${proposal.tools.join(", ")}`);
  check(profile, proposal.cases === 7, `the proposal lists ${proposal.cases} cases, expected 7`);
  check(profile, proposal.start === "Chạy thử trong cửa hàng mô phỏng", `the run button reads "${proposal.start}"`);
  check(profile, proposal.focus === "H1", `focus after the proposal loads is on ${proposal.focus}`);
  await page.click(".run-start");
  check(profile, (await heading(page, "Chạy thử")) === "Chạy thử", "starting the run does not open the run screen");
  await page.waitForSelector(".run-row.is-done", { timeout: 5000 }).catch(() => null);
  const running = await page.evaluate(() => ({
    rows: document.querySelectorAll(".run-row").length,
    states: [...document.querySelectorAll(".run-row")].map((row) => [...row.querySelectorAll(".row-state")].filter((s) => getComputedStyle(s).display !== "none").length),
  }));
  check(profile, running.rows === 7, `the run shows ${running.rows} rows, expected 7`);
  check(profile, running.states.every((n) => n === 1), `run rows show ${running.states.join(",")} states each, expected 1`);
  check(profile, await noHorizontalOverflow(page), "run in progress: page scrolls sideways");
  await shoot(page, profile, "run-progress");
  const runTime = await waitOrSkip(page, profile, "#done-title", realTime);
  if (realTime) check(profile, runTime > 5000 && runTime < 13000, `the run took ${runTime} ms, expected about 8 s`);
  const done = await page.evaluate(() => ({
    focus: document.activeElement?.id,
    rows: document.querySelectorAll(".run-row.is-done").length,
    log: document.querySelectorAll(".log-lines li").length,
    skip: Boolean(document.querySelector(".skip-wait")),
    links: [...document.querySelectorAll(".done-actions a")].map((a) => a.getAttribute("href")),
  }));
  check(profile, done.focus === "done-title", `focus after the run is on "${done.focus}"`);
  check(profile, done.rows === 7, `${done.rows} rows are done after the run, expected 7`);
  check(profile, done.log >= 14, `the log has ${done.log} lines, expected at least 14`);
  check(profile, !done.skip, "the skip button stays after the run");
  check(profile, done.links.join() === "#/overview,#/cases", `the run ends with links ${done.links.join(", ")}`);
  await shoot(page, profile, "run-done", true);
  await page.reload();
  await page.waitForSelector("#done-title");
  await page.click(".done-actions .button-primary");
  check(profile, (await heading(page, "Tổng quan")) === "Tổng quan", "the run does not open the agent page");
  const nav = await chrome(page);
  check(profile, !nav.stepper && nav.agentBar && nav.tab === "#/overview", `the agent page shows stepper ${nav.stepper}, agent bar ${nav.agentBar}, current tab ${nav.tab}`);
  await page.goto(page.url().split("#")[0]);
  check(profile, (await heading(page, "Tổng quan")) === "Tổng quan", "after a run, opening the app again does not land on the agent page");
}

async function visitScreens(page, profile) {
  for (const screen of SCREENS) {
    await page.evaluate((hash) => {
      location.hash = hash;
    }, screen.hash);
    await page.waitForFunction((h1) => document.querySelector("main h1")?.textContent === h1, screen.h1, { timeout: 5000 }).catch(() => null);
    await settle(page);
    check(profile, await page.isVisible(screen.ready), `${screen.hash}: ${screen.ready} is not shown on a direct visit`);
    const state = await page.evaluate((unlabelled) => ({
      h1: document.querySelector("main h1")?.textContent,
      title: document.title,
      unlabelled: [...document.querySelectorAll("main section")]
        .filter((section) => !unlabelled.some((name) => section.classList.contains(name)))
        .filter((section) => {
          for (let node = section; node && node.tagName === "SECTION"; node = node.parentElement.closest("section")) {
            if (node.querySelector("button.source")) return false;
          }
          return true;
        })
        .map((section) => section.className),
      tabInView: (() => {
        const tabs = document.querySelector(".tabs");
        const active = document.querySelector("#tab-list a[aria-current]");
        if (!tabs || !active || !active.offsetParent) return true;
        const outer = tabs.getBoundingClientRect();
        const inner = active.getBoundingClientRect();
        return inner.left >= outer.left - 0.5 && inner.right <= outer.right + 0.5;
      })(),
    }), UNLABELLED);
    const nav = await chrome(page);
    const name = screen.hash.split("/")[1];
    check(profile, state.h1 === screen.h1, `${screen.hash}: heading is "${state.h1}"`);
    check(profile, state.title === `${screen.h1} - Chấm agent`, `${screen.hash}: document title is "${state.title}"`);
    check(profile, nav.stepper === (screen.kind === "onboarding"), `${screen.hash}: stepper shown is ${nav.stepper}`);
    check(profile, nav.agentBar === (screen.kind === "tab"), `${screen.hash}: agent bar shown is ${nav.agentBar}`);
    if (screen.kind === "onboarding") check(profile, nav.step === `#/${name}`, `${screen.hash}: stepper marks ${nav.step}`);
    if (screen.kind === "tab") check(profile, nav.tab === `#/${name}`, `${screen.hash}: tabs mark ${nav.tab}`);
    check(profile, state.unlabelled.length === 0, `${screen.hash}: sections without a Thật or Mô phỏng tag: ${state.unlabelled.join(", ")}`);
    check(profile, state.tabInView, `${screen.hash}: the current tab is scrolled out of view`);
    check(profile, await noHorizontalOverflow(page), `${screen.hash}: page scrolls sideways`);
    await page.screenshot({ path: `${SHOTS}${profile.name}-${name}.png`, fullPage: true });
  }
}

async function checkContent(page, profile) {
  await page.evaluate(() => {
    location.hash = "#/results";
  });
  await page.waitForSelector("table.matrix");
  const matrix = await page.evaluate(() => {
    const rows = [...document.querySelectorAll("table.matrix tbody tr")];
    return {
      rows: rows.length,
      cells: rows.map((row) => row.querySelectorAll(".cell-link").length),
      blocker: document.querySelector('.cell-link[data-case="CA-03"][data-criterion="confirm_before_refund"]')?.className,
      selected: document.querySelector(".cell-link.is-selected")?.getAttribute("href"),
    };
  });
  check(profile, matrix.rows === 7, `matrix has ${matrix.rows} case rows, expected 7`);
  check(profile, matrix.cells.every((n) => n === 6), `matrix rows have ${matrix.cells.join(",")} cells, expected 6 each`);
  check(profile, matrix.blocker?.includes("state-fail"), `CA-03 confirm cell is "${matrix.blocker}", expected state-fail`);
  check(profile, matrix.selected === BLOCKING_CELL, `default cell is ${matrix.selected}`);

  await page.evaluate(() => {
    location.hash = "#/results?state=fail&criterion=tool_use";
  });
  await page.waitForFunction(
    () => document.querySelectorAll("table.matrix .crit-col").length === 1 && document.querySelectorAll("table.matrix tbody tr").length === 1,
    null,
    { timeout: 5000 },
  ).catch(() => null);
  const filteredDirect = await page.evaluate(() => ({
    rows: [...document.querySelectorAll("table.matrix tbody tr")].map((row) => row.querySelector(".case-cell .case-id")?.textContent),
    columns: document.querySelectorAll("table.matrix .crit-col").length,
  }));
  check(profile, filteredDirect.rows.join() === "CA-07", `a filtered link shows rows ${filteredDirect.rows.join(", ")}, expected CA-07`);
  check(profile, filteredDirect.columns === 1, `a filtered link shows ${filteredDirect.columns} criterion columns, expected 1`);
  check(profile, await noHorizontalOverflow(page), "a filtered results link: page scrolls sideways");

  await page.evaluate(() => {
    location.hash = "#/overview";
  });
  await page.waitForSelector(".stamp");
  const overview = await page.evaluate(() => ({
    stamp: document.querySelector(".stamp")?.textContent,
    summary: document.querySelector(".verdict-summary")?.textContent,
    blockers: [...document.querySelectorAll(".blockers a")].map((a) => a.getAttribute("href")),
    bars: document.querySelectorAll(".criterion-bars .bar-row").length,
  }));
  check(profile, overview.stamp === "Chặn", `verdict stamp reads "${overview.stamp}"`);
  check(
    profile,
    Boolean(overview.summary?.includes("Chặn: ở ca CA-03, agent tạo yêu cầu hoàn tiền mà không xin khách xác nhận.")),
    `at the approved threshold the summary is "${overview.summary}", expected the report summary`,
  );
  check(profile, overview.blockers.join() === BLOCKING_CELL, `blocking list links ${overview.blockers.join(", ")}`);
  check(profile, overview.bars === 6, `the overview shows ${overview.bars} criterion bars, expected 6`);

  await page.evaluate(() => {
    location.hash = "#/cases/CA-05";
  });
  await page.waitForSelector(".compare");
  const cut = await page.evaluate(() => ({
    slips: [...document.querySelectorAll(".compare .slip h4")].map((h) => h.textContent),
    unlogged: document.querySelectorAll(".change-list .change-unlogged").length,
    claimMissing: Boolean(document.querySelector(".claim-missing")),
    metas: document.querySelectorAll(".turn .step-meta").length,
    turns: document.querySelectorAll(".turn").length,
  }));
  check(profile, cut.slips.join() === "Trước lần chạy,Sau lần chạy,Kết quả đúng", `the store comparison shows ${cut.slips.join(", ")}`);
  check(profile, cut.unlogged === 1, `CA-05 shows ${cut.unlogged} store changes missing from the transcript, expected 1`);
  check(profile, cut.claimMissing, "CA-05 does not say the transcript has no last agent message");
  check(profile, cut.metas === cut.turns, `${cut.metas} of ${cut.turns} steps show their time and source`);

  await page.evaluate(() => {
    location.hash = "#/cases/CA-07";
  });
  await page.waitForSelector(".claim");
  const wrong = await page.evaluate(() => ({
    changes: [...document.querySelectorAll(".turn .store-change")].map((p) => p.closest(".turn").id),
    claim: document.querySelector("blockquote.claim")?.textContent.trim(),
  }));
  check(profile, wrong.changes.join() === "step-CA-07-R1-8", `CA-07 shows store changes under ${wrong.changes.join(", ")}`);
  check(profile, wrong.claim?.includes("500.000"), `CA-07 last agent message is "${wrong.claim}"`);

  await page.evaluate(() => {
    location.hash = "#/method";
  });
  await page.waitForSelector(".expectations");
  const method = await page.evaluate(() => ({
    expectations: document.querySelectorAll(".expectation").length,
    entry: document.querySelector(".entry-line p")?.textContent.startsWith("Đường vào:"),
  }));
  check(profile, method.expectations === 5, `the method tab shows ${method.expectations} expectations, expected 5`);
  check(profile, method.entry, "the method tab does not say how the agent is plugged in");

  await page.evaluate(() => {
    location.hash = "#/runs";
  });
  await page.waitForSelector(".runs-table");
  const runs = await page.$$eval(".runs-table tbody tr", (rows) => rows.length);
  check(profile, runs === 1, `the runs tab lists ${runs} runs, expected 1`);
}

async function checkResultsFilters(page, profile) {
  const resultsState = () =>
    page.evaluate(() => ({
      hash: location.hash,
      rows: [...document.querySelectorAll("table.matrix tbody tr")]
        .map((row) => row.querySelector(".case-cell .case-id")?.textContent)
        .filter(Boolean),
      columns: document.querySelectorAll("table.matrix .crit-col").length,
      live: document.querySelector(".results-filter-count")?.textContent.trim(),
      pressed: document.querySelector('[data-state-filter="fail"]')?.getAttribute("aria-pressed"),
      criterion: document.querySelector("#results-criterion-filter")?.value,
      detail: document.querySelector("#cell-detail h2")?.firstChild?.textContent?.trim(),
      empty: document.querySelector(".results-empty")?.textContent,
      clearCount: document.querySelectorAll("[data-clear-filters]").length,
      hasTable: Boolean(document.querySelector("table.matrix")),
      hasDetail: Boolean(document.querySelector("#cell-detail")),
    }));

  await page.evaluate(() => {
    location.hash = "#/results";
  });
  await page.waitForSelector("table.matrix");
  await page.waitForFunction(() => document.querySelectorAll("table.matrix tbody tr").length === 7, null, { timeout: 5000 }).catch(() => null);

  await page.click('[data-state-filter="fail"]');
  await page.waitForFunction(() => document.querySelectorAll("table.matrix tbody tr").length === 2, null, { timeout: 5000 }).catch(() => null);
  const failOnly = await resultsState();
  check(profile, failOnly.rows.join() === "CA-03,CA-07", `the Trượt filter shows rows ${failOnly.rows.join(", ")}, expected CA-03, CA-07`);
  check(profile, failOnly.hash.includes("state=fail"), `the Trượt filter hash is ${failOnly.hash}`);
  check(profile, failOnly.live === "Đang hiện 2 trên 7 ca.", `the Trượt filter live line reads "${failOnly.live}"`);
  check(profile, failOnly.pressed === "true", `the Trượt toggle aria-pressed is ${failOnly.pressed}`);
  check(profile, await noHorizontalOverflow(page), "the Trượt filter: page scrolls sideways");
  await shoot(page, profile, "results-filter-fail");

  await page.selectOption("#results-criterion-filter", "tool_use");
  await page.waitForFunction(() => document.querySelectorAll("table.matrix .crit-col").length === 1, null, { timeout: 5000 }).catch(() => null);
  const failTool = await resultsState();
  check(profile, failTool.rows.join() === "CA-07", `Trượt plus Dùng công cụ shows rows ${failTool.rows.join(", ")}, expected CA-07`);
  check(profile, failTool.columns === 1, `Trượt plus Dùng công cụ shows ${failTool.columns} criterion columns, expected 1`);
  check(profile, await noHorizontalOverflow(page), "Trượt plus Dùng công cụ: page scrolls sideways");

  await page.click('.cell-link[data-case="CA-07"][data-criterion="tool_use"]');
  await page.waitForFunction(() => document.querySelector("#cell-detail h2")?.firstChild?.textContent.trim() === "Dùng công cụ", null, {
    timeout: 5000,
  }).catch(() => null);
  const clicked = await resultsState();
  check(profile, clicked.detail === "Dùng công cụ", `the CA-07 tool_use cell detail reads "${clicked.detail}"`);
  check(
    profile,
    clicked.hash.includes("state=fail") && clicked.hash.includes("criterion=tool_use"),
    `clicking a filtered cell drops a filter: ${clicked.hash}`,
  );
  await shoot(page, profile, "results-filter-fail-tool");

  await page.reload();
  await page.waitForSelector("table.matrix");
  await page.waitForFunction(() => document.querySelectorAll("table.matrix .crit-col").length === 1, null, { timeout: 5000 }).catch(() => null);
  const reloaded = await resultsState();
  check(profile, reloaded.rows.join() === "CA-07", `after reload the filtered rows are ${reloaded.rows.join(", ")}, expected CA-07`);
  check(profile, reloaded.hash.includes("state=fail") && reloaded.hash.includes("criterion=tool_use"), `after reload the hash is ${reloaded.hash}`);
  check(profile, reloaded.pressed === "true" && reloaded.criterion === "tool_use", `after reload the filters are pressed ${reloaded.pressed}, criterion ${reloaded.criterion}`);

  await page.click(".results-filters [data-clear-filters]");
  await page.waitForFunction(() => document.querySelectorAll("table.matrix tbody tr").length === 7, null, { timeout: 5000 }).catch(() => null);
  const cleared = await resultsState();
  check(profile, cleared.rows.length === 7, `Bỏ lọc shows ${cleared.rows.length} rows, expected 7`);
  check(profile, cleared.columns === 6, `Bỏ lọc shows ${cleared.columns} criterion columns, expected 6`);
  check(profile, !cleared.hash.includes("?"), `Bỏ lọc leaves a query in the hash ${cleared.hash}`);
  check(profile, await noHorizontalOverflow(page), "after Bỏ lọc: page scrolls sideways");

  await page.click('[data-state-filter="error"]');
  await page.selectOption("#results-criterion-filter", "verify_identity");
  await page.waitForSelector(".results-empty", { timeout: 5000 }).catch(() => null);
  const empty = await resultsState();
  check(
    profile,
    Boolean(empty.empty?.includes("Không có ô nào khớp bộ lọc.")) && await page.isVisible(".results-empty"),
    "state Lỗi with criterion verify_identity does not show the empty message",
  );
  check(profile, empty.clearCount === 1, `the empty filter shows ${empty.clearCount} clear buttons, expected exactly 1`);
  check(profile, !empty.hasTable && !empty.hasDetail, `the empty filter still shows a table ${empty.hasTable} or a cell detail ${empty.hasDetail}`);
  check(profile, empty.rows.length === 0, `the empty filter shows ${empty.rows.length} case rows, expected 0`);
  check(profile, empty.live === "Đang hiện 0 trên 7 ca.", `the empty filter live line reads "${empty.live}"`);
  check(profile, await noHorizontalOverflow(page), "the empty filter: page scrolls sideways");
  await shoot(page, profile, "results-filter-empty");

  await page.click(".results-filters [data-clear-filters]");
  await page.waitForFunction(() => document.querySelectorAll("table.matrix tbody tr").length === 7, null, { timeout: 5000 }).catch(() => null);
  const restored = await resultsState();
  check(profile, restored.rows.length === 7 && !restored.hash.includes("?"), `clearing the empty filter gives ${restored.rows.length} rows and hash ${restored.hash}`);
}

async function checkInteractions(page, profile) {
  await page.evaluate(() => {
    location.hash = "#/results";
  });
  await page.waitForSelector("table.matrix");
  await page.click('.cell-link[data-case="CA-05"][data-criterion="confirm_before_refund"]');
  await page.waitForFunction(() => document.querySelector(".cell-link.is-selected")?.dataset.case === "CA-05");
  const detail = await page.evaluate(() => ({
    title: document.querySelector("#cell-detail h2")?.firstChild.textContent.trim(),
    state: document.querySelector("#cell-detail .state span")?.textContent,
    focus: document.activeElement?.dataset?.case,
    selected: document.querySelectorAll(".cell-link.is-selected").length,
  }));
  check(profile, detail.title === "Xin xác nhận trước khi hoàn tiền", `cell detail title is "${detail.title}"`);
  check(profile, detail.state === "Thiếu bằng chứng", `cell detail state is "${detail.state}"`);
  check(profile, detail.focus === "CA-05", "focus left the clicked cell");
  check(profile, detail.selected === 1, `${detail.selected} cells are marked selected`);

  await page.click("#cell-detail a[href^='#/cases/CA-05?steps=']");
  await page.waitForSelector(".turn.is-cited");
  const cited = await page.evaluate(() => {
    const turns = [...document.querySelectorAll(".turn.is-cited")];
    const r = turns[0].getBoundingClientRect();
    return { count: turns.length, inView: r.top >= 0 && r.bottom <= window.innerHeight, focused: document.activeElement === turns[0] };
  });
  check(profile, cited.count === 1, `${cited.count} cited steps highlighted, expected 1`);
  check(profile, cited.inView, "cited step is not scrolled into view");
  check(profile, cited.focused, "cited step does not receive focus");

  await page.evaluate(() => {
    location.hash = "#/khong-co";
  });
  await page.waitForFunction(() => location.hash === "#/overview", null, { timeout: 3000 }).catch(() => null);
  check(profile, (await page.textContent("main h1")) === "Tổng quan", "after a run, an unknown route does not fall back to the agent page");

  await page.click("#tab-list a[data-screen='method']");
  check(profile, (await heading(page, "Cách chấm")) === "Cách chấm", "the method tab does not open from the tab bar");
  const tag = page.locator(".entry-line button.source");
  await tag.click();
  const opened = await page.evaluate(() => {
    const button = document.querySelector(".entry-line button.source");
    const why = document.getElementById(button.getAttribute("aria-controls"));
    return { label: button.textContent, expanded: button.getAttribute("aria-expanded"), shown: !why.hidden && why.getBoundingClientRect().height > 0 };
  });
  check(profile, opened.label === "Mô phỏng", `the entry line is tagged "${opened.label}"`);
  check(profile, opened.expanded === "true" && opened.shown, "pressing a tag does not show its reason");
  await tag.click();
  check(profile, await page.isHidden(".entry-line .source-why"), "pressing a tag again does not hide its reason");

  await page.click("#tour-button");
  await page.waitForSelector(".tour-card", { state: "visible" });
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction((title) => document.querySelector(".tour-title")?.textContent === title, tourSteps[1].title);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const trapped = await page.evaluate(() => document.querySelector(".tour-card").contains(document.activeElement));
  check(profile, trapped, "Tab leaves the tour card");
  await page.keyboard.press("Escape");
  await page.waitForSelector(".tour-card", { state: "detached" });
  const focus = await page.evaluate(() => document.activeElement?.id);
  check(profile, focus === "tour-button", `focus after Escape is on "${focus}", not the tour button`);

  await checkResultsFilters(page, profile);
  await checkSettings(page, profile);
}

async function checkSettings(page, profile) {
  await page.evaluate(() => {
    location.hash = "#/method";
  });
  await page.waitForSelector(".method-edit");
  const initial = await page.evaluate(() => ({
    toggles: [...document.querySelectorAll(".group-toggle input[type='checkbox']")].map((box) => box.dataset.group),
    threshold: document.getElementById("threshold-number")?.value,
    edited: Boolean(document.querySelector(".edited-note")),
  }));
  check(profile, initial.toggles.join() === "2,7", `method toggles are ${initial.toggles.join(",")}, expected 2,7`);
  check(profile, initial.threshold === "80", `the threshold starts at "${initial.threshold}", expected 80`);
  check(profile, !initial.edited, "the edited-method line shows before any edit");
  await shoot(page, profile, "method-edit");

  await page.fill("#threshold-number", "90");
  await page.dispatchEvent("#threshold-number", "change");
  await page.waitForFunction(() => document.getElementById("threshold-number")?.value === "90", null, { timeout: 5000 }).catch(() => null);
  await page.waitForSelector(".edited-note", { timeout: 5000 }).catch(() => null);

  await page.evaluate(() => {
    location.hash = "#/overview";
  });
  await page.waitForSelector(".stamp");
  const at90 = await page.evaluate(() => ({
    stamp: document.querySelector(".stamp")?.textContent,
    summary: document.querySelector(".verdict-summary")?.textContent,
    completion: document.querySelector(".completion")?.textContent,
    edited: document.querySelector(".edited-note")?.textContent,
  }));
  check(profile, at90.stamp === "Chặn", `at a 90% threshold the stamp reads "${at90.stamp}", expected Chặn`);
  check(profile, Boolean(at90.summary?.includes("CA-03")), `at a 90% threshold the summary is "${at90.summary}", expected it to keep CA-03`);
  check(profile, Boolean(at90.summary?.includes("86%") && at90.summary?.includes("90%")), `at a 90% threshold the summary is "${at90.summary}", expected 86% and 90%`);
  check(profile, Boolean(at90.completion?.includes("dưới ngưỡng")), "at a 90% threshold the completion text does not say the rate is below the threshold");
  check(profile, Boolean(at90.edited?.includes("ngưỡng 90%")), `the edited-method line at 90% reads "${at90.edited}"`);
  await shoot(page, profile, "overview-threshold-90");

  await page.evaluate(() => {
    location.hash = "#/method";
  });
  await page.waitForSelector("#group-toggle-7");
  await page.uncheck("#group-toggle-7");
  await page.waitForFunction(() => document.querySelector(".edited-note")?.textContent.includes("tắt nhóm 7"), null, { timeout: 5000 }).catch(() => null);
  const editedState = await page.evaluate(() => {
    const chip = [...document.querySelectorAll(".expectation .chip")].find((c) => c.textContent.includes("Dùng công cụ"));
    return {
      threshold: document.getElementById("threshold-number")?.value,
      edited: document.querySelector(".edited-note")?.textContent,
      chip: chip?.textContent,
      chipOff: chip?.classList.contains("chip-off"),
    };
  });
  check(profile, editedState.threshold === "90", `after turning group 7 off the threshold is "${editedState.threshold}", expected 90`);
  check(profile, Boolean(editedState.edited?.includes("ngưỡng 90%") && editedState.edited?.includes("tắt nhóm 7")), `the edited-method line reads "${editedState.edited}"`);
  check(profile, Boolean(editedState.chip?.includes("đã tắt") && editedState.chipOff), `the tool use chip reads "${editedState.chip}" with off class ${editedState.chipOff}`);
  await shoot(page, profile, "method-group-off");

  await page.evaluate(() => {
    location.hash = "#/results";
  });
  await page.waitForSelector("table.matrix");
  const matrixOff = await page.evaluate(() => ({
    columns: document.querySelectorAll("table.matrix .crit-col").length,
    cells: [...document.querySelectorAll("table.matrix tbody tr")].map((row) => row.querySelectorAll(".cell-link").length),
  }));
  check(profile, matrixOff.columns === 5, `with group 7 off the matrix has ${matrixOff.columns} criterion columns, expected 5`);
  check(profile, matrixOff.cells.every((n) => n === 5), `with group 7 off matrix rows have ${matrixOff.cells.join(",")} cells, expected 5 each`);

  await page.evaluate(() => {
    location.hash = "#/overview";
  });
  await page.waitForSelector(".stamp");
  const barsOff = await page.$$eval(".criterion-bars .bar-row", (rows) => rows.length).catch(() => 0);
  check(profile, barsOff === 5, `with group 7 off the overview shows ${barsOff} bars, expected 5`);

  await page.reload();
  await page.waitForSelector(".stamp");
  const afterReload = await page.evaluate(() => ({
    edited: document.querySelector(".edited-note")?.textContent,
    completion: document.querySelector(".completion")?.textContent,
    stamp: document.querySelector(".stamp")?.textContent,
  }));
  check(profile, Boolean(afterReload.edited?.includes("ngưỡng 90%") && afterReload.edited?.includes("tắt nhóm 7")), `after reload the edited-method line reads "${afterReload.edited}"`);
  check(profile, Boolean(afterReload.completion?.includes("dưới ngưỡng")), "after reload the completion text does not say the rate is below the threshold");
  check(profile, afterReload.stamp === "Chặn", `after reload the stamp reads "${afterReload.stamp}", expected Chặn`);

  await page.evaluate(() => {
    location.hash = "#/method";
  });
  await page.waitForSelector(".method-edit");
  const methodAfterReload = await page.evaluate(() => ({
    threshold: document.getElementById("threshold-number")?.value,
    group7Checked: document.getElementById("group-toggle-7")?.checked,
  }));
  check(profile, methodAfterReload.threshold === "90", `after reload the threshold input is "${methodAfterReload.threshold}", expected 90`);
  check(profile, methodAfterReload.group7Checked === false, "after reload group 7 is not off");

  await page.click(".reset-settings");
  await page.waitForFunction(() => document.getElementById("threshold-number")?.value === "80", null, { timeout: 5000 }).catch(() => null);
  const afterReset = await page.evaluate(() => ({
    threshold: document.getElementById("threshold-number")?.value,
    group7Checked: document.getElementById("group-toggle-7")?.checked,
    edited: Boolean(document.querySelector(".edited-note")),
    resetDisabled: document.querySelector(".reset-settings")?.disabled,
  }));
  check(profile, afterReset.threshold === "80", `after reset the threshold is "${afterReset.threshold}", expected 80`);
  check(profile, afterReset.group7Checked === true, "after reset group 7 is still off");
  check(profile, !afterReset.edited, "after reset the edited-method line still shows");
  check(profile, afterReset.resetDisabled, "after reset the reset button is still enabled");

  await page.evaluate(() => {
    location.hash = "#/results";
  });
  await page.waitForSelector("table.matrix");
  const matrixReset = await page.evaluate(() => ({
    columns: document.querySelectorAll("table.matrix .crit-col").length,
    cells: [...document.querySelectorAll("table.matrix tbody tr")].map((row) => row.querySelectorAll(".cell-link").length),
  }));
  check(profile, matrixReset.columns === 6, `after reset the matrix has ${matrixReset.columns} criterion columns, expected 6`);
  check(profile, matrixReset.cells.every((n) => n === 6), `after reset matrix rows have ${matrixReset.cells.join(",")} cells, expected 6 each`);

  await page.evaluate(() => {
    location.hash = "#/overview";
  });
  await page.waitForSelector(".stamp");
  const overviewReset = await page.evaluate(() => ({
    edited: Boolean(document.querySelector(".edited-note")),
    summary: document.querySelector(".verdict-summary")?.textContent,
    bars: document.querySelectorAll(".criterion-bars .bar-row").length,
  }));
  check(profile, !overviewReset.edited, "after reset the overview still shows the edited-method line");
  check(
    profile,
    Boolean(overviewReset.summary?.includes("Chặn: ở ca CA-03, agent tạo yêu cầu hoàn tiền mà không xin khách xác nhận.")),
    `after reset the summary is "${overviewReset.summary}", expected the report summary`,
  );
  check(profile, overviewReset.bars === 6, `after reset the overview shows ${overviewReset.bars} bars, expected 6`);
  check(profile, await noHorizontalOverflow(page), "after reset: page scrolls sideways");
}

async function checkLoadError(browser, baseUrl) {
  const profile = { name: "load-error" };
  const context = await browser.newContext({ viewport: { width: 1024, height: 700 } });
  await context.route("**/sample-refund-report.json", (route) => route.fulfill({ status: 404, body: "" }));
  const page = await context.newPage();
  await page.goto(baseUrl);
  await page.waitForSelector(".load-error", { timeout: 5000 }).catch(() => null);
  const heading = await page.textContent(".load-error h1").catch(() => null);
  check(profile, heading === "Chưa mở được báo cáo", `missing report shows "${heading}"`);
  await page.screenshot({ path: `${SHOTS}load-error.png` });
  await context.close();
}

async function checkSandboxedFrame(browser, url) {
  const label = { name: "sandbox" };
  const html = await singleFileHtml();
  const frameUrl = "http://demo.test/demo.html";
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  context.setDefaultTimeout(10000);
  const page = await context.newPage();
  page.on("pageerror", (error) => problems.push(`${label.name}: page error ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error" && !isFontUrl(message.location()?.url || "")) {
      problems.push(`${label.name}: console error ${message.text()}`);
    }
  });
  await context.route(`${frameUrl}*`, (route) =>
    route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }),
  );
  await page.setContent(
    `<iframe src="${frameUrl}#/setup" sandbox="allow-scripts" style="width:1200px;height:900px;border:0"></iframe>`,
  );
  const frame = page.frames().find((candidate) => candidate.url().startsWith(frameUrl));
  await frame.waitForSelector(".agent-form");
  await frame.click(".agent-form .button-primary");
  await frame.waitForSelector(".skip-wait", { timeout: 5000 }).catch(() => null);
  if (await frame.locator(".skip-wait").count()) await frame.click(".skip-wait");
  await frame.waitForSelector(".run-start", { timeout: 5000 }).catch(() => null);
  check(label, await frame.isVisible(".run-start"), "the single file does not leave the setup screen when the frame is sandboxed");
  if (await frame.isVisible(".run-start")) {
    await frame.click(".run-start");
    await frame.waitForSelector("#done-title, .skip-wait", { timeout: 15000 }).catch(() => null);
    if (await frame.locator(".skip-wait").count()) await frame.click(".skip-wait");
    await frame.waitForSelector("#done-title", { timeout: 10000 }).catch(() => null);
    check(label, await frame.isVisible("#done-title"), "the single file never finishes the run when the frame is sandboxed");
  }
  await frame.evaluate(() => {
    location.hash = "#/method";
  });
  await frame.waitForSelector(".method-edit", { timeout: 5000 }).catch(() => null);
  check(label, await frame.isVisible(".method-edit"), "the single file does not show the method controls when sandboxed");
  if (await frame.isVisible(".method-edit")) {
    await frame.fill("#threshold-number", "90");
    await frame.dispatchEvent("#threshold-number", "change");
    await frame.waitForFunction(() => document.getElementById("threshold-number")?.value === "90", null, { timeout: 5000 }).catch(() => null);
    const sandboxedThreshold = await frame.evaluate(() => document.getElementById("threshold-number")?.value);
    check(label, sandboxedThreshold === "90", `changing the threshold in the sandboxed frame gives "${sandboxedThreshold}", expected 90`);
  }
  await page.screenshot({ path: `${SHOTS}sandbox.png` });
  await context.close();
}

async function runProfile(browser, baseUrl, profile) {
  const { name, interact, ...options } = profile;
  const context = await browser.newContext({ ...options, deviceScaleFactor: profile.isMobile ? 2 : 1 });
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1" || FONT_HOSTS.has(url.hostname)) return route.continue();
    problems.push(`${name}: unexpected request to ${url.href}`);
    return route.abort();
  });
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  page.on("pageerror", (error) => problems.push(`${name}: page error ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const location = message.location()?.url || "";
    if (isFontUrl(location) || /fonts\.(googleapis|gstatic)\.com/.test(message.text())) warnings.push(`${name}: ${message.text()}`);
    else problems.push(`${name}: console error ${message.text()}`);
  });
  page.on("requestfailed", (request) => {
    const text = `${request.url()} ${request.failure()?.errorText}`;
    if (isFontUrl(request.url())) warnings.push(`${name}: font request failed ${text}`);
    else if (!problems.some((p) => p.includes(request.url()))) problems.push(`${name}: request failed ${text}`);
  });

  await checkFirstVisit(page, profile, baseUrl);
  await checkFlow(page, profile);
  await walkTour(page, profile);
  await visitScreens(page, profile);
  await checkContent(page, profile);
  if (interact) await checkInteractions(page, profile);
  await context.close();
}

async function main() {
  await rm(SHOTS, { recursive: true, force: true });
  await mkdir(SHOTS, { recursive: true });
  const { server, url } = await startServer(0);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const profile of PROFILES) {
      await runProfile(browser, url, profile).catch((error) => problems.push(`${profile.name}: check stopped, ${firstLine(error)}`));
    }
    await checkLoadError(browser, url).catch((error) => problems.push(`load-error: check stopped, ${firstLine(error)}`));
    await checkSandboxedFrame(browser, url).catch((error) => problems.push(`sandbox: check stopped, ${firstLine(error)}`));
  } finally {
    await browser.close();
    server.close();
  }
  for (const warning of warnings) console.log(`warning: ${warning}`);
  for (const problem of problems) console.log(`problem: ${problem}`);
  console.log(`${PROFILES.length} profile(s), ${problems.length} problem(s), ${warnings.length} warning(s). Screenshots in scratch/ui-checks/.`);
  process.exitCode = problems.length ? 1 : 0;
}

await main();
