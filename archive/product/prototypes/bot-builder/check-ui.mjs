import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { chromium } from "../../lab/node_modules/playwright-core/index.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const target = path.join(root, "prototypes/bot-builder/index.html");
const html = await readFile(target);
const output = path.join(root, "scratch/bot-ui/tutorial-checks");
await mkdir(output, { recursive: true });
const server = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1480, height: 960 },
});
const errors = [];
const externalRequests = [];
const checks = [];
const actions = new Set();
const storageKey = "thothan-transcript-intro";
await context.exposeBinding("recordAction", (_, action) => actions.add(action));
await context.addInitScript(() =>
  document.addEventListener(
    "click",
    (event) => {
      const action = event.target.closest("[data-action]");
      if (action) window.recordAction(action.dataset.action);
    },
    true,
  ),
);
context.on("page", (p) => {
  p.on("pageerror", (error) => errors.push(error.message));
  p.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  p.on("request", (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(url))
      externalRequests.push(request.url());
  });
});
const page = await context.newPage();
const click = async (action) =>
  page.locator(`[data-action="${action}"]:visible`).first().click();
const stored = () =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
const phase = async (value) =>
  page.waitForFunction(
    ([key, value]) =>
      JSON.parse(localStorage.getItem(key) || "{}").phase === value,
    [storageKey, value],
  );
const pass = (name) => {
  checks.push({ name, status: "PASS" });
  console.log("PASS: " + name);
};
const shot = async (name) =>
  page.screenshot({ path: path.join(output, name + ".png") });

async function layout(label) {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
    label + " tràn ngang",
  );
  if (await page.locator("#coach").count()) {
    await page.waitForFunction(
      () =>
        getComputedStyle(document.getElementById("coach")).visibility ===
        "visible",
    );
    const geometry = await page.evaluate(() => {
      const coach = document.getElementById("coach").getBoundingClientRect();
      const spot = document.querySelector(".spotlight").getBoundingClientRect();
      const box = (el) => ({
        x: el.x,
        y: el.y,
        right: el.right,
        bottom: el.bottom,
      });
      return {
        coach: box(coach),
        spot: box(spot),
        overlap:
          coach.left < spot.right &&
          coach.right > spot.left &&
          coach.top < spot.bottom &&
          coach.bottom > spot.top,
        width: innerWidth,
        height: innerHeight,
      };
    });
    assert.equal(
      geometry.overlap,
      false,
      label + " hướng dẫn che vùng thao tác " + JSON.stringify(geometry),
    );
    assert.ok(
      geometry.coach.x >= 0 && geometry.coach.right <= geometry.width,
      label + " hướng dẫn nằm ngoài màn hình",
    );
    assert.ok(
      geometry.coach.y >= 0 && geometry.coach.bottom <= geometry.height,
      label + " hướng dẫn bị cắt chiều cao",
    );
    assert.equal(await page.locator("#coach").count(), 1);
    assert.equal(
      await page
        .locator("#coach>p:not(.coach-meta)")
        .evaluate((el) => getComputedStyle(el).fontSize),
      "18px",
    );
  }
}

async function contrast(label) {
  const failures = await page.evaluate(() => {
    const rgb = (value) => (value.match(/[\d.]+/g) || []).map(Number);
    const lum = (c) =>
      c
        .slice(0, 3)
        .map((n) => {
          const s = n / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        })
        .reduce((a, b, i) => a + b * [0.2126, 0.7152, 0.0722][i], 0);
    const coach = document.getElementById("coach");
    const spotlight = document.querySelector(".spotlight");
    const result = [];
    for (const el of document.querySelectorAll("#app *")) {
      if (
        !el.checkVisibility() ||
        el.closest(":disabled") ||
        !Array.from(el.childNodes).some(
          (n) => n.nodeType === 3 && n.textContent.trim(),
        )
      )
        continue;
      if (coach && !coach.contains(el)) {
        const r = el.getBoundingClientRect(),
          s = spotlight.getBoundingClientRect();
        if (!(
          r.left >= s.left &&
          r.right <= s.right &&
          r.top >= s.top &&
          r.bottom <= s.bottom
        ))
          continue;
      }
      const style = getComputedStyle(el);
      let ancestor = el,
        bg;
      while (ancestor) {
        const c = rgb(getComputedStyle(ancestor).backgroundColor);
        if (c.length === 3 || c[3] === 1) {
          bg = c;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      bg ||= [255, 255, 255];
      const fg = rgb(style.color);
      const ratio =
        (Math.max(lum(fg), lum(bg)) + 0.05) /
        (Math.min(lum(fg), lum(bg)) + 0.05);
      const size = parseFloat(style.fontSize);
      const min =
        size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700)
          ? 3
          : 4.5;
      if (ratio < min)
        result.push({ text: el.textContent.trim().slice(0, 70), ratio });
      if (size < 14)
        result.push({
          text: el.textContent.trim().slice(0, 70),
          fontSize: size,
        });
    }
    return result;
  });
  assert.deepEqual(failures, [], label + " độ tương phản hoặc chữ nhỏ");
}

async function reset() {
  if (await page.locator("#coach").count()) await click("tour-off");
  await click("reset");
  await click("confirm-reset");
}

async function completeFlow(label) {
  await layout(label + "-start");
  await contrast(label + "-start");
  await shot(label + "-step-1");
  assert.match(
    await page.locator("main").innerText(),
    /Chưa|Giao một công việc/,
  );
  await click("new");
  await phase(1);
  await layout(label + "-goal");
  assert.equal(
    await page.locator("#goal").evaluate((el) => getComputedStyle(el).fontSize),
    "16px",
  );
  assert.equal(
    await page.locator("#goal").evaluate((el) => el === document.activeElement),
    true,
  );
  await page.locator("#goal-form button[type=submit]").click();
  assert.match(
    await page.locator("#goal-error").innerText(),
    /Mô tả công việc/,
  );
  assert.equal((await stored()).phase, 1);
  await click("use-example");
  const goal = await page.locator("#goal").inputValue();
  assert.match(goal, /Intern Agentlize/);
  await page.locator("#goal").fill(goal + " Giữ đúng nội dung đã trao đổi.");
  await layout(label + "-filled");
  await contrast(label + "-filled");
  await shot(label + "-step-2");
  await page.locator("#goal-form button[type=submit]").click();
  assert.equal(
    await page.locator("#goal-form button[type=submit]").isDisabled(),
    true,
  );
  assert.match(await page.locator(".status-line").innerText(), /Đang chuẩn bị/);
  await phase(2);
  assert.equal(await page.locator(".searching").count(), 1);
  await layout(label + "-searching");
  await shot(label + "-searching");
  await page.waitForSelector("#skill-search");
  await layout(label + "-market-guide");
  await click("explore-market");
  await page
    .getByRole("tab", { name: "Công việc đã giao", exact: true })
    .click();
  assert.equal(
    await page.locator(".goal-readback").innerText(),
    goal + " Giữ đúng nội dung đã trao đổi.",
  );
  await click("open-market");
  assert.equal(await page.locator(".catalog-card").count(), 6);
  assert.equal(await page.locator(".catalog-section").count(), 2);
  assert.equal((await stored()).confirmedTools.length, 0);
  await page
    .locator("[data-action=skill-detail][data-id=meeting-summary]")
    .click();
  assert.match(
    await page.locator("#detail-dialog").innerText(),
    /Owner|Version/,
  );
  await page.getByRole("tab", { name: /Công cụ & quyền/ }).click();
  assert.match(
    await page.locator("#detail-dialog").innerText(),
    /meetings.get_transcript/,
  );
  assert.match(
    await page.locator("#detail-dialog").innerText(),
    /directory.get_team_members/,
  );
  await contrast(label + "-skill-detail");
  await shot(label + "-skill-detail");
  await click("choose-detail");
  await page.locator("[data-skill=group-summary]").check();
  assert.equal((await stored()).confirmedTools.length, 0);
  await layout(label + "-skill");
  await contrast(label + "-skill");
  await shot(label + "-step-3");
  await click("continue-skills");
  await phase(3);
  assert.equal(await page.locator(".scope-row").count(), 3);
  assert.match(
    await page.locator("#scope-card").innerText(),
    /Hiệp duyệt trước mỗi lần gửi/,
  );
  await page.locator("#scope-card [data-action=members]").click();
  assert.equal(await page.locator(".member-list li").count(), 9);
  assert.equal(
    await page.locator(".member-list").first().locator("li").count(),
    5,
  );
  assert.equal(
    await page.locator(".member-list").last().locator("li").count(),
    4,
  );
  assert.match(
    await page.locator("#detail-dialog").innerText(),
    /Phạm Bách Hiệp/,
  );
  assert.doesNotMatch(
    await page.locator("#detail-dialog").innerText(),
    /Hồng Mai/,
  );
  await click("close-detail");
  await page.locator("#scope-card [data-action=transcript-source]").click();
  assert.match(
    await page.locator("#detail-dialog").innerText(),
    /bản chép lời/,
  );
  await click("close-detail");
  await page.locator("#scope-card [data-action=permissions]").click();
  assert.match(
    await page.locator("#detail-dialog").innerText(),
    /messages.post_group/,
  );
  await contrast(label + "-permissions");
  await page.keyboard.press("Escape");
  await layout(label + "-scope");
  await contrast(label + "-scope");
  await shot(label + "-step-4");
  await click("confirm-scope");
  await phase(4);
  assert.equal(await page.locator("#coach").count(), 0);
  assert.match(await page.locator("main").innerText(), /Đã hoàn thành chặng 1/);
  assert.match(
    await page.locator("main").innerText(),
    /Bot chưa được kích hoạt/,
  );
  assert.equal(
    await page
      .getByRole("button", { name: /Chạy thử|Kích hoạt|Duyệt và gửi/ })
      .count(),
    0,
  );
  const saved = await stored();
  assert.equal(saved.selectedSkillIds.length, 2);
  assert.equal(saved.confirmed, true);
  assert.equal(saved.confirmedTools.length, 3);
  assert.equal(saved.skillRefs[0].version, "1.3.0");
  await contrast(label + "-complete");
  await shot(label + "-complete");
}

async function pickRecommended() {
  await page.waitForSelector("#skill-search");
  if (await page.locator("#coach").count()) await click("explore-market");
  await page.locator("[data-skill=meeting-summary]").check();
  await page.locator("[data-skill=group-summary]").check();
  await click("continue-skills");
  await phase(3);
}

try {
  await page.goto(url);
  await completeFlow("desktop-1480");
  pass(
    "Bốn bước có hướng dẫn, đầu vào được sửa, kỹ năng được gắn và phạm vi được xác nhận",
  );
  await page.reload();
  await phase(4);
  assert.match(
    await page.locator("main").innerText(),
    /Giữ đúng nội dung đã trao đổi/,
  );
  await click("review");
  await phase(3);
  await click("back");
  await phase(2);
  await page
    .getByRole("tab", { name: "Công việc đã giao", exact: true })
    .click();
  await click("back");
  await phase(1);
  assert.match(await page.locator("#goal").inputValue(), /Giữ đúng nội dung/);
  await page
    .locator("#goal")
    .fill(
      "Tóm tắt nội dung họp từ transcript của Intern Agentlize, phân biệt ý kiến và quyết định.",
    );
  await page.locator("#goal").press("Control+Enter");
  await phase(2);
  assert.equal((await stored()).confirmed, false);
  assert.equal((await stored()).selectedSkillIds.length, 0);
  await pickRecommended();
  await click("confirm-scope");
  pass("Bản nháp giữ khi tải lại; sửa công việc yêu cầu gắn và xác nhận lại");

  await click("replay");
  await phase(0);
  await click("new");
  await phase(1);
  await click("back");
  await phase(0);
  await click("new");
  await phase(1);
  assert.notEqual(await page.locator("#goal").inputValue(), "");
  await page.keyboard.press("Tab");
  assert.equal(
    await page
      .locator("[data-action=use-example]")
      .evaluate((el) => el === document.activeElement),
    true,
  );
  await page.keyboard.press("Shift+Tab");
  assert.equal(
    await page.locator("#goal").evaluate((el) => el === document.activeElement),
    true,
  );
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#coach").count(), 0);
  assert.equal(
    await page
      .locator("[data-action=tour-toggle]")
      .evaluate((el) => el === document.activeElement),
    true,
  );
  await click("tour-toggle");
  await layout("resumed");
  await page.reload();
  assert.equal(await page.locator("#coach").count(), 1);
  await click("tour-off");
  await click("home");
  await phase(0);
  await click("open-draft");
  await phase(4);
  pass(
    "Đi lại, quay lại, tắt hoặc bật hướng dẫn, giữ mô tả và thao tác Tab, Enter, Escape",
  );

  await click("new");
  assert.equal(await page.locator("dialog[open]").count(), 1);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await click("reset");
  await click("cancel-reset");
  assert.equal((await stored()).confirmed, true);
  await reset();
  pass("Tạo lại hoặc đặt lại có xác nhận; hủy giữ nguyên bản nháp");

  await click("new");
  await click("use-example");
  await page.locator("#goal-form button[type=submit]").click();
  await phase(2);
  await page.waitForSelector("#skill-search");
  await click("explore-market");
  const ids = [
    "meeting-summary",
    "group-summary",
    "email-sort",
    "expense-review",
    "social-copy",
    "document-extract",
  ];
  await page
    .locator("[data-action=skill-detail][data-id=meeting-summary]")
    .click();
  await page.locator(".skill-source summary").click();
  const skillSource = await readFile(
    path.join(root, "prototypes/bot-builder/skills/meeting-summary/SKILL.md"),
    "utf8",
  );
  assert.equal(
    await page.locator(".skill-source pre").textContent(),
    skillSource.trim(),
  );
  assert.doesNotMatch(skillSource, /Hiệp|Intern Agentlize|mentor|mentee/);
  await click("close-detail");
  for (const id of ids) {
    await page
      .locator('[data-action=skill-detail][data-id="' + id + '"]')
      .click();
    assert.equal(
      await page.locator("#detail-dialog .owner-grid strong").count(),
      2,
    );
    assert.match(
      await page
        .locator("#detail-dialog .owner-grid strong")
        .last()
        .innerText(),
      /^\d+\.\d+\.\d+$/,
    );
    await page.getByRole("tab", { name: /Công cụ & quyền/ }).click();
    await contrast("detail-" + id);
    if (id === "social-copy")
      assert.match(
        await page.locator("#detail-dialog").innerText(),
        /Không yêu cầu công cụ ngoài/,
      );
    await page.keyboard.press("ArrowLeft");
    assert.equal(
      await page
        .getByRole("tab", { name: "Tổng quan", exact: true })
        .getAttribute("aria-selected"),
      "true",
    );
    await click("close-detail");
  }
  await page.locator("#skill-search").fill("không có skill này");
  assert.match(
    await page.locator("#market-results").innerText(),
    /Không tìm thấy skill/,
  );
  await page.locator("#skill-search").fill("Tài chính");
  assert.equal(await page.locator(".catalog-card").count(), 1);
  await page.locator("#skill-search").fill("");
  await click("find-skills");
  assert.equal(await page.locator(".searching").count(), 1);
  await page.waitForSelector("#skill-search");
  await click("explore-market");
  await page.locator("[data-skill=meeting-summary]").check();
  await page.locator("[data-skill=group-summary]").check();
  await page.locator("[data-skill=email-sort]").check();
  assert.equal((await stored()).confirmedTools.length, 0);
  await click("continue-skills");
  await page.locator("#scope-card [data-action=permissions]").click();
  assert.match(
    await page.locator("#detail-dialog").innerText(),
    /mail.list_messages/,
  );
  await click("close-detail");
  await click("tour-off");
  await click("back");
  await page.locator("[data-skill=email-sort]").uncheck();
  await click("continue-skills");
  await click("permissions");
  assert.doesNotMatch(
    await page.locator("#detail-dialog").innerText(),
    /mail.list_messages/,
  );
  await click("close-detail");
  await page.locator(".workspace-button").click();
  assert.deepEqual(
    await page
      .locator(".member-list")
      .first()
      .locator("li>span:nth-child(2)")
      .allTextContents(),
    [
      "Kevin",
      "Trần Quốc Hữu",
      "Nguyễn Đình Chính",
      "Trương Tấn Huy",
      "Trần Quốc Toản",
    ],
  );
  assert.deepEqual(
    await page
      .locator(".member-list")
      .last()
      .locator("li>span:nth-child(2)")
      .allTextContents(),
    ["Hồ Nguyên", "Nguyễn Võ An Vi", "Phạm Bách Hiệp", "Nguyễn Minh Nhật"],
  );
  await click("close-detail");
  await reset();
  pass(
    "Chợ có sáu skill mở được owner, version, tổng quan và công cụ; tìm kiếm, tìm lại và lọc theo owner hoạt động",
  );
  pass(
    "Chọn skill không tự cấp quyền; thêm hoặc bỏ skill cập nhật công cụ, đúng năm mentor và bốn mentee trong danh sách",
  );

  for (const [width, height] of [
    [1280, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await completeFlow("desktop-" + width);
    await reset();
  }
  pass(
    "Desktop 1280, 1480 và 1920 px: một vùng nổi bật, thẻ hướng dẫn không che vùng thao tác hoặc bị cắt",
  );
  await page.setViewportSize({ width: 1480, height: 960 });
  await click("tour-off");
  await contrast("unguided-home");
  await click("new");
  await contrast("unguided-goal");
  await click("use-example");
  await page.locator("#goal-form button[type=submit]").click();
  await phase(2);
  await page.waitForSelector("#skill-search");
  await contrast("unguided-skill");
  await pickRecommended();
  await contrast("unguided-scope");
  await click("tour-toggle");
  await layout("restored-scope");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    true,
  );
  pass(
    "Chữ nội dung 16 px, hướng dẫn 18 px, chú thích tối thiểu 14 px; tương phản đạt ở các vùng đọc được kiểm",
  );

  const filePage = await context.newPage();
  await filePage.goto(pathToFileURL(target).href);
  await filePage.getByRole("button", { name: "Tạo bot", exact: true }).click();
  assert.equal(await filePage.locator("#goal").isVisible(), true);
  await filePage.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(externalRequests, []);
  pass(
    "Mở trực tiếp tệp HTML; không lỗi JavaScript hoặc console, không gọi dịch vụ bên ngoài",
  );
  const result = {
    checks,
    actions: [...actions].sort(),
    consoleErrors: errors,
    externalRequests,
    scope: "Chặng 1, desktop",
    screenshots: output,
  };
  await writeFile(
    path.join(output, "result.json"),
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(JSON.stringify(errors));
  await shot("failure");
  throw error;
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
