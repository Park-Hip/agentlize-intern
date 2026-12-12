import { mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startServer } from "./serve.mjs";
import { tourSteps } from "./tour-steps.js";
import { singleFileHtml } from "./build-single-file.mjs";

const SHOTS = fileURLToPath(new URL("../../scratch/ui-checks/", import.meta.url));
const FONT_HOSTS = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);

const SCREENS = [
  { hash: "#/setup", h1: "Mô tả agent", ready: ".agent-form" },
  { hash: "#/proposal", h1: "Đề xuất cách chấm", ready: ".run-start" },
  { hash: "#/run", h1: "Chạy chấm", ready: "#done-title" },
  { hash: "#/cases/CA-07", h1: "Ca thử và lần chạy", ready: ".case-detail" },
  { hash: "#/cells", h1: "Kết quả từng ô", ready: "table.matrix" },
  { hash: "#/report", h1: "Báo cáo", ready: ".stamp" },
];

const EDITED_NAME = "Trợ lý hoàn tiền bản thử";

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
  check(profile, after.hash === "#/report", `tour ended on ${after.hash}, not the report`);
  check(profile, after.inert === 0, "page stays inert after the tour");
}

async function heading(page, text) {
  await page.waitForFunction((h1) => document.querySelector("main h1")?.textContent === h1, text, { timeout: 5000 }).catch(() => null);
  return page.textContent("main h1");
}

async function shoot(page, profile, name, fullPage = false) {
  await page.screenshot({ path: `${SHOTS}${profile.name}-${name}.png`, fullPage });
}

async function checkFirstVisit(page, profile, baseUrl) {
  await page.goto(`${baseUrl}#/report`);
  await page.waitForSelector(".stamp");
  await settle(page);
  check(profile, (await page.$(".tour-card")) === null, "tour opens by itself on a deep link");
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${baseUrl}?lan-dau=1`);
  check(profile, (await heading(page, "Mô tả agent")) === "Mô tả agent", "the first visit does not open the setup screen");
  await settle(page);
  const first = await page.evaluate(() => ({
    hash: location.hash,
    tour: Boolean(document.querySelector(".tour-card")),
    name: document.querySelector("#f-name")?.value,
    tools: document.querySelectorAll(".tool-row").length,
    verdict: document.getElementById("mini-verdict").hidden,
    hint: document.querySelector(".step-hint")?.textContent.trim(),
  }));
  check(profile, first.hash === "#/setup", `the first visit lands on ${first.hash}`);
  check(profile, first.tour, "the guide does not open by itself on the first visit");
  check(profile, first.name === "Trợ lý hoàn tiền", `the form starts with the name "${first.name}"`);
  check(profile, first.tools === 3, `the form starts with ${first.tools} tools, expected 3`);
  check(profile, first.verdict, "the verdict shows in the stepper before any run");
  check(profile, first.hint?.startsWith("Việc của bạn:"), "setup screen has no step hint");
  check(profile, await noHorizontalOverflow(page), "setup: page scrolls sideways");
  await shoot(page, profile, "setup-first-visit");
  await page.click(".tour-skip");
  await page.waitForFunction(() => !document.querySelector(".tour-card"), null, { timeout: 5000 }).catch(() => null);
  check(profile, (await page.$(".tour-card")) === null, "the guide does not close from its skip button");
  check(profile, await page.evaluate(() => document.querySelectorAll("[inert]").length === 0), "page stays inert after the guide closes");
  await page.goto(`${baseUrl}?mo-lai=1`);
  await page.waitForSelector(".agent-form");
  await settle(page);
  check(profile, (await page.$(".tour-card")) === null, "the guide reopens on a later visit");
}

async function checkValidation(page, profile) {
  await page.fill("#f-name", "");
  await page.click(".agent-form .button-primary");
  const invalid = await page.evaluate(() => ({
    error: !document.getElementById("e-name").hidden,
    aria: document.getElementById("f-name").getAttribute("aria-invalid"),
    focus: document.activeElement?.id,
    heading: document.querySelector("main h1")?.textContent,
  }));
  check(profile, invalid.error, "an empty name shows no error");
  check(profile, invalid.aria === "true", "an empty name is not marked invalid");
  check(profile, invalid.focus === "f-name", `focus after the failed submit is on "${invalid.focus}"`);
  check(profile, invalid.heading === "Mô tả agent", "an empty name still moves to the proposal");
  await shoot(page, profile, "setup-error");
  await page.fill("#f-name", EDITED_NAME);
  check(profile, await page.isHidden("#e-name"), "the name error stays after typing a name");
  await page.click(".add-tool");
  const added = await page.evaluate(() => ({ rows: document.querySelectorAll(".tool-row").length, focus: document.activeElement?.className }));
  check(profile, added.rows === 4 && added.focus === "tool-input", `adding a tool gives ${added.rows} rows with focus on "${added.focus}"`);
  await page.click(".tool-row:last-child .row-remove");
  check(profile, (await page.$$(".tool-row")).length === 3, "removing the new tool does not remove its row");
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

async function checkFlow(page, profile) {
  const realTime = profile.name === "desktop";
  if (profile.interact) await checkValidation(page, profile);
  else await page.fill("#f-name", EDITED_NAME);
  const subject = await page.textContent("#subject");
  check(profile, subject === EDITED_NAME, `topbar shows "${subject}" after editing the name`);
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
    cases: document.querySelectorAll(".case-proposal").length,
    rules: document.querySelectorAll(".proposal-rules .rule-list li").length,
    focus: document.activeElement?.tagName,
  }));
  check(profile, proposal.notice, "the proposal does not say the edited draft still uses the sample proposal");
  check(profile, proposal.cases === 7, `the proposal lists ${proposal.cases} cases, expected 7`);
  check(profile, proposal.rules === 3, `the proposal lists ${proposal.rules} rules, expected 3`);
  check(profile, proposal.focus === "H1", `focus after the proposal loads is on ${proposal.focus}`);
  await page.click(".run-start");
  check(profile, (await heading(page, "Chạy chấm")) === "Chạy chấm", "starting the run does not open the run screen");
  await page.waitForSelector(".run-row.is-done", { timeout: 5000 }).catch(() => null);
  const running = await page.evaluate(() => ({
    rows: document.querySelectorAll(".run-row").length,
    verdict: document.getElementById("mini-verdict").hidden,
    states: [...document.querySelectorAll(".run-row")].map((row) => [...row.querySelectorAll(".row-state")].filter((s) => getComputedStyle(s).display !== "none").length),
  }));
  check(profile, running.rows === 7, `the run shows ${running.rows} rows, expected 7`);
  check(profile, running.verdict, "the verdict shows in the stepper while the run is going");
  check(profile, running.states.every((n) => n === 1), `run rows show ${running.states.join(",")} states each, expected 1`);
  check(profile, await noHorizontalOverflow(page), "run in progress: page scrolls sideways");
  await shoot(page, profile, "run-progress");
  const runTime = await waitOrSkip(page, profile, "#done-title", realTime);
  if (realTime) check(profile, runTime > 5000 && runTime < 13000, `the run took ${runTime} ms, expected about 8 s`);
  const done = await page.evaluate(() => ({
    focus: document.activeElement?.id,
    rows: document.querySelectorAll(".run-row.is-done").length,
    log: document.querySelectorAll(".log-lines li").length,
    verdict: document.getElementById("mini-verdict").hidden,
    skip: Boolean(document.querySelector(".skip-wait")),
  }));
  check(profile, done.focus === "done-title", `focus after the run is on "${done.focus}"`);
  check(profile, done.rows === 7, `${done.rows} rows are done after the run, expected 7`);
  check(profile, done.log >= 14, `the log has ${done.log} lines, expected at least 14`);
  check(profile, !done.verdict, "the verdict stays hidden after the run");
  check(profile, !done.skip, "the skip button stays after the run");
  await shoot(page, profile, "run-done", true);
  await page.reload();
  await page.waitForSelector("#done-title");
  check(profile, (await page.textContent("#subject")) === EDITED_NAME, "the edited name is lost after a reload");
  await page.evaluate(() => {
    location.hash = "#/setup";
  });
  await page.waitForSelector(".agent-form");
  check(profile, (await page.inputValue("#f-name")) === EDITED_NAME, "the form forgets the edited name after a reload");
  await page.click(".reset-sample");
  await page.waitForFunction(() => document.querySelector("#f-name")?.value === "Trợ lý hoàn tiền", null, { timeout: 3000 }).catch(() => null);
  check(profile, (await page.textContent("#subject")) === "Trợ lý hoàn tiền", "resetting does not restore the sample agent");
}

async function visitScreens(page, profile) {
  for (const screen of SCREENS) {
    await page.evaluate((hash) => {
      location.hash = hash;
    }, screen.hash);
    await page.waitForFunction((h1) => document.querySelector("main h1")?.textContent === h1, screen.h1, { timeout: 5000 }).catch(() => null);
    await settle(page);
    check(profile, await page.isVisible(screen.ready), `${screen.hash}: ${screen.ready} is not shown on a direct visit`);
    const state = await page.evaluate(() => ({
      h1: document.querySelector("main h1")?.textContent,
      current: document.querySelector("#stepper-list a[aria-current]")?.getAttribute("href"),
      title: document.title,
    }));
    const name = screen.hash.split("/")[1];
    check(profile, state.h1 === screen.h1, `${screen.hash}: heading is "${state.h1}"`);
    check(profile, state.current === `#/${name}`, `${screen.hash}: stepper marks ${state.current}`);
    check(profile, state.title === `${screen.h1} - Chấm agent`, `${screen.hash}: document title is "${state.title}"`);
    check(profile, await noHorizontalOverflow(page), `${screen.hash}: page scrolls sideways`);
    await page.screenshot({ path: `${SHOTS}${profile.name}-${name}.png`, fullPage: true });
  }
}

async function checkContent(page, profile) {
  await page.evaluate(() => {
    location.hash = "#/cells";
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
  check(profile, matrix.selected === "#/cells/CA-03/confirm_before_refund", `default cell is ${matrix.selected}`);

  await page.evaluate(() => {
    location.hash = "#/report";
  });
  await page.waitForSelector(".stamp");
  const stamp = await page.textContent(".stamp");
  check(profile, stamp === "Chặn", `verdict stamp reads "${stamp}"`);
  const blockers = await page.$$eval(".blockers a", (links) => links.map((a) => a.getAttribute("href")));
  check(profile, blockers.length === 1 && blockers[0] === "#/cells/CA-03/confirm_before_refund", `blocking list links ${blockers.join(", ")}`);
}

async function checkInteractions(page, profile) {
  await page.evaluate(() => {
    location.hash = "#/cells";
  });
  await page.waitForSelector("table.matrix");
  await page.click('.cell-link[data-case="CA-05"][data-criterion="confirm_before_refund"]');
  await page.waitForFunction(() => document.querySelector(".cell-link.is-selected")?.dataset.case === "CA-05");
  const detail = await page.evaluate(() => ({
    title: document.querySelector("#cell-detail h2")?.textContent,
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
  await page.waitForFunction(() => location.hash === "#/setup", null, { timeout: 3000 }).catch(() => null);
  check(profile, (await page.textContent("main h1")) === "Mô tả agent", "unknown route does not fall back to the setup screen");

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
  await frame.click(".button-primary");
  await frame.waitForSelector(".run-start", { timeout: 5000 }).catch(() => null);
  check(label, await frame.isVisible(".run-start"), "the single file does not leave the setup screen when the frame is sandboxed");
  if (await frame.isVisible(".run-start")) {
    await frame.click(".run-start");
    await frame.waitForSelector("#done-title, .skip-wait", { timeout: 15000 }).catch(() => null);
    if (await frame.locator(".skip-wait").count()) await frame.click(".skip-wait");
    await frame.waitForSelector("#done-title", { timeout: 10000 }).catch(() => null);
    check(label, await frame.isVisible("#done-title"), "the single file never finishes the run when the frame is sandboxed");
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
  await shoot(page, profile, "start");
  await checkFlow(page, profile);
  await page.evaluate(() => {
    location.hash = "#/setup";
  });
  await heading(page, "Mô tả agent");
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
