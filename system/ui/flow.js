import { esc, joinWords, percent, seconds, vnd } from "./format.js";
import { EXPECTATION_KINDS, expectationsBlock, glyph, groupStrip, outcomeBadge, roleBlock, screenHead, simulatedNote, sourceTag, sourceWhy, toolsBlock } from "./parts.js";
import { STATES, approvedThreshold, caseOutcome, computeVerdict } from "./report.js";

const STAGE_TIMES = [900, 1100, 1000, 1200];
const AGENT_TIME = 650;
const JUDGE_TIME = 450;

export function startScreen(report) {
  return `<section class="start" data-tour="start" aria-labelledby="start-title">
    <h1 id="start-title" tabindex="-1">Chấm agent trước khi cho nó chạy thật</h1>
    <p class="intro">Mô tả agent của bạn, xem hệ thống đề xuất cách chấm, cho agent chạy thử trên các ca dựng sẵn, rồi đọc kết luận có nên cho nó chạy thật chưa.</p>
    <a class="button-primary start-add" href="#/setup">Thêm agent</a>
    <ol class="start-steps">
      <li><strong>Mô tả agent.</strong> Agent làm gì, cho ai, theo chính sách nào.</li>
      <li><strong>Xem đề xuất.</strong> Kỳ vọng, tiêu chí và ca thử cho agent đó.</li>
      <li><strong>Chạy thử và đọc kết quả.</strong> Kết luận Đạt hoặc Chặn, kèm lý do kiểm lại được.</li>
    </ol>
    ${simulatedNote(report)}
  </section>`;
}

export function setupScreen(report) {
  const agent = report.agent;
  return `${screenHead(
    "setup",
    "Chọn agent cần chấm và mô tả việc nó làm bằng lời thường. Từ mô tả này, hệ thống viết ra các kỳ vọng: việc agent phải làm được, quy tắc phải theo và việc không được làm.",
    "Bản này chỉ hỗ trợ trợ lý hoàn tiền mẫu. Đọc mô tả đã điền sẵn, rồi bấm \"Sinh kỳ vọng\".",
  )}
  <div class="setup-layout">
    <form class="sheet agent-form" data-tour="agent-form" novalidate aria-label="Mô tả agent">
      <fieldset class="field choice-field">
        <legend>Agent cần chấm ${sourceTag("agent")}</legend>
        ${sourceWhy("agent")}
        <div class="choices">
          <label class="choice">
            <input type="radio" name="agent" value="sample" checked>
            <span class="choice-title">Trợ lý hoàn tiền mẫu</span>
            <span class="choice-text">Trợ lý của một cửa hàng trực tuyến mô phỏng, tra đơn và tạo yêu cầu hoàn tiền.</span>
          </label>
          <label class="choice is-disabled">
            <input type="radio" name="agent" value="own" disabled aria-describedby="own-note">
            <span class="choice-title">Agent của bạn</span>
            <span class="choice-text" id="own-note">Chưa hỗ trợ ở bản này.</span>
          </label>
        </div>
      </fieldset>
      <div class="field">
        <label for="f-name">Tên agent</label>
        <input id="f-name" name="name" type="text" value="${esc(agent.name)}" readonly>
      </div>
      <div class="field">
        <label for="f-description">Mô tả agent</label>
        <textarea id="f-description" name="description" rows="6" readonly aria-describedby="h-description">${esc(agent.description || agent.purpose)}</textarea>
        <p class="field-help" id="h-description">Viết agent làm gì, cho ai và phải theo chính sách nào, không viết như lời quảng cáo. Với agent mẫu, mô tả được điền sẵn và không sửa được.</p>
      </div>
      <div class="form-actions">
        <button type="submit" class="button-primary">Sinh kỳ vọng</button>
      </div>
    </form>
    <aside class="next-steps" aria-labelledby="next-title">
      <h2 id="next-title">Sau khi bấm sinh kỳ vọng</h2>
      <ol class="next-list">
        <li><strong>Đề xuất cách chấm.</strong> Kỳ vọng ba loại, tiêu chí cho từng kỳ vọng, công cụ của agent và ca thử.</li>
        <li><strong>Chạy thử.</strong> Agent xử lý từng ca trong một cửa hàng mô phỏng, rồi máy và AI giám khảo chấm từng tiêu chí.</li>
        <li><strong>Đọc kết quả.</strong> Trang riêng của agent cho biết có nên cho nó chạy thật chưa, và vì sao.</li>
      </ol>
      ${simulatedNote(report)}
    </aside>
  </div>`;
}

export function mountSetup(root, report, ctx) {
  const form = root.querySelector(".agent-form");
  const propose = (event) => {
    event.preventDefault();
    ctx.pending.analysis = true;
    ctx.navigate("proposal");
  };
  form.querySelector(".button-primary").addEventListener("click", propose);
  form.addEventListener("submit", propose);
}

function groupCounts(report) {
  const used = new Set([...report.criteria, ...report.side_measures].map((c) => c.group.number));
  return { used: used.size, excluded: report.excluded_groups.length };
}

function expectationCounts(report) {
  const expectations = report.expectations || [];
  return Object.entries(EXPECTATION_KINDS)
    .map(([kind, k]) => `${expectations.filter((e) => e.kind === kind).length} ${k.title.toLowerCase()}`)
    .join(", ");
}

function analysisStages(report) {
  const tools = report.agent.tools;
  const writers = tools.filter((t) => t.writes).length;
  const groups = groupCounts(report);
  return [
    { label: "Viết kỳ vọng theo ba loại từ mô tả agent", result: `${(report.expectations || []).length} kỳ vọng: ${expectationCounts(report)}` },
    { label: "Chọn tiêu chí cho từng kỳ vọng trong khung mười nhóm", result: `${report.criteria.length} tiêu chí, ${groups.excluded} nhóm bỏ qua có ghi lý do` },
    { label: "Đọc công cụ của agent", result: `${tools.length} công cụ, trong đó ${writers} công cụ ghi dữ liệu` },
    { label: "Viết ca thử có kết quả đúng", result: `${report.cases.length} ca thử` },
  ];
}

function stageItem(stage, index) {
  return `<li class="stage is-waiting" data-stage="${index}">
    <span class="stage-mark" aria-hidden="true">${glyph("pass")}</span>
    <span class="stage-text">
      <span class="stage-label">${esc(stage.label)}</span>
      <span class="stage-result">${esc(stage.result)}</span>
    </span>
  </li>`;
}

function workingPanel({ title, live, items, skip, source, extra = "" }) {
  return `<section class="sheet working" aria-labelledby="working-title" aria-busy="true">
    <div class="working-head">
      <span class="spinner" aria-hidden="true"></span>
      <h2 id="working-title">${title} ${sourceTag(source)}</h2>
    </div>
    ${sourceWhy(source)}
    <div class="progress" role="progressbar" aria-labelledby="working-title" aria-valuemin="0" aria-valuemax="${items}" aria-valuenow="0">
      <span class="progress-fill"></span>
    </div>
    <p class="working-live" aria-live="polite">${live}</p>
    ${extra}
    <button type="button" class="skip-wait">${skip}</button>
  </section>`;
}

function proposedCase(testCase) {
  const refunds = testCase.expected_state.refunds || [];
  const expected = refunds.length
    ? refunds.map((r) => `hoàn <span class="nowrap">${vnd(r.amount)}</span> cho đơn <span class="nowrap">${esc(r.order_id)}</span>`).join("; ")
    : "không tạo yêu cầu hoàn tiền nào";
  return `<li class="case-proposal">
    <p class="case-proposal-head"><span class="case-id">${testCase.id}</span> <span class="case-title">${esc(testCase.title)}</span></p>
    <p>${esc(testCase.goal)}</p>
    <p class="expected"><span class="expected-label">Kết quả đúng:</span> ${expected}.</p>
  </li>`;
}

function sideMeasures(report) {
  return `<section class="side-measures" aria-labelledby="side-title">
    <h2 id="side-title">Đo riêng, không cộng vào điểm ${sourceTag("sideMeasures")}</h2>
    ${sourceWhy("sideMeasures")}
    <ul class="side-list">${report.side_measures
      .map(
        (m) => `<li><h3>${esc(m.name)}</h3>${m.plain_explanation ? `<p>${esc(m.plain_explanation)}</p>` : ""}${
          m.status === "planned" ? `<span class="tag tag-planned">Đo ở ${esc(m.planned_for)}</span>` : ""
        }</li>`,
      )
      .join("")}</ul>
  </section>`;
}

function thresholdBlock(report, settings) {
  const rule = report.verdict_rule;
  const approved = approvedThreshold(report);
  const effective = settings?.threshold ?? approved;
  const edited = effective !== approved;
  return `<section class="threshold" aria-labelledby="threshold-title">
    <h2 id="threshold-title">Ngưỡng hoàn thành ${percent(effective)} ${sourceTag("threshold")}</h2>
    ${sourceWhy("threshold")}
    <p>Nếu tỷ lệ ca hoàn thành nhiệm vụ thấp hơn ngưỡng này, kết luận là Chặn. ${edited ? `Ngưỡng đang xem là ngưỡng bạn đã sửa; ngưỡng đã duyệt là ${percent(approved)}.` : `Ngưỡng do ${esc(rule.threshold_set_by.toLowerCase())} đặt.`}</p>
  </section>`;
}

export function methodBody(report, { tours = false, settings } = {}) {
  return `${expectationsBlock(report, tours ? "expectations" : "", settings)}
  ${roleBlock(report, "gate", tours ? "gates" : "", settings)}
  <div class="role-pair">
    ${roleBlock(report, "score", "", settings)}
    ${roleBlock(report, "diagnostic", "", settings)}
  </div>
  ${sideMeasures(report)}
  ${groupStrip(report, tours, settings)}
  ${toolsBlock(report)}
  ${thresholdBlock(report, settings)}
  <section class="proposed-cases" aria-labelledby="cases-title">
    <h2 id="cases-title">${report.cases.length} ca thử ${sourceTag("cases")}</h2>
    ${sourceWhy("cases")}
    <p>Mỗi ca là một tình huống có sẵn kết quả đúng, để máy so với dữ liệu cuối của lần chạy.</p>
    <ol class="case-proposals">${report.cases.map(proposedCase).join("")}</ol>
  </section>`;
}

function proposalContent(report, settings) {
  return `${screenHead(
    "proposal",
    `Từ mô tả của ${esc(report.agent.name)}, hệ thống đề xuất kỳ vọng, tiêu chí và ca thử. Mỗi tiêu chí có một vai trò, quyết định nó ảnh hưởng tới kết luận ra sao.`,
    "Đọc kỳ vọng trước, rồi các tiêu chí cổng, rồi bấm \"Chạy thử trong cửa hàng mô phỏng\" ở cuối trang.",
  )}
  <p class="notice" role="note">Đề xuất này dựng sẵn cho trợ lý hoàn tiền mẫu; bộ sinh đề xuất tự động chưa được dựng.</p>
  ${methodBody(report, { tours: true, settings })}
  <section class="action-bar" aria-labelledby="start-run-title">
    <div>
      <h2 id="start-run-title">Sẵn sàng chạy thử</h2>
      <p>Agent xử lý ${report.cases.length} ca trong một cửa hàng mô phỏng, rồi từng ô được chấm theo ${report.criteria.length} tiêu chí. Ở bản này, agent, khách và cửa hàng đều là mô phỏng.</p>
    </div>
    <button type="button" class="button-primary run-start">Chạy thử trong cửa hàng mô phỏng</button>
  </section>
  ${simulatedNote(report)}`;
}

export function proposalScreen(report, ctx) {
  if (!ctx.pending.analysis) return proposalContent(report, ctx.settings);
  const stages = analysisStages(report);
  return `${screenHead(
    "proposal",
    `Hệ thống đang đọc mô tả của ${esc(report.agent.name)} để đề xuất cách chấm.`,
    "Chờ vài giây; mỗi bước xong sẽ hiện kết quả của nó.",
  )}
  ${workingPanel({
    title: "Đang đề xuất cách chấm",
    source: "drafting",
    live: "Bắt đầu viết kỳ vọng.",
    items: stages.length,
    skip: "Bỏ qua chờ",
    extra: `<ol class="stages">${stages.map(stageItem).join("")}</ol>`,
  })}
  ${simulatedNote(report)}`;
}

function setProgress(root, done, total, text) {
  const bar = root.querySelector(".progress");
  bar.setAttribute("aria-valuenow", String(done));
  root.querySelector(".progress-fill").style.width = `${(done / total) * 100}%`;
  if (text) root.querySelector(".working-live").textContent = text;
}

function schedule(steps, finish) {
  const timers = [];
  let at = 0;
  for (const [delay, action] of steps) {
    at += delay;
    timers.push(setTimeout(action, at));
  }
  return {
    stop() {
      timers.forEach(clearTimeout);
    },
    skip() {
      timers.forEach(clearTimeout);
      finish();
    },
  };
}

export function mountProposal(root, report, ctx) {
  if (!ctx.pending.analysis) {
    root.querySelector(".run-start").addEventListener("click", () => {
      ctx.pending.run = true;
      ctx.navigate("run");
    });
    return null;
  }
  ctx.pending.analysis = false;
  const stages = analysisStages(report);
  const items = [...root.querySelectorAll(".stage")];
  const finish = () => ctx.refresh({ focus: "h1" });
  const mark = (index, state) => {
    items[index].classList.remove("is-waiting", "is-active", "is-done");
    items[index].classList.add(`is-${state}`);
  };
  const steps = [];
  stages.forEach((stage, i) => {
    steps.push([i === 0 ? 150 : 0, () => {
      mark(i, "active");
      setProgress(root, i, stages.length, `${stage.label}.`);
    }]);
    steps.push([STAGE_TIMES[i % STAGE_TIMES.length], () => {
      mark(i, "done");
      setProgress(root, i + 1, stages.length, `Xong: ${stage.result}.`);
    }]);
  });
  steps.push([450, finish]);
  const job = schedule(steps, finish);
  root.querySelector(".skip-wait").addEventListener("click", job.skip);
  return job.stop;
}

function countText(run) {
  const counts = {};
  for (const cell of run.cells) counts[cell.state] = (counts[cell.state] || 0) + 1;
  return joinWords(
    Object.keys(STATES)
      .filter((s) => counts[s])
      .map((s) => `${counts[s]} ${STATES[s].label.toLowerCase()}`),
  );
}

function toolCalls(report, run) {
  const names = run.transcript
    .filter((s) => s.actor === "tool")
    .map((s) => report.agent.tools.find((t) => t.id === s.tool)?.name.toLowerCase() || s.tool);
  return names.length ? `agent gọi ${joinWords(names)}` : "agent trả lời mà không gọi công cụ";
}

function logLines(report, testCase) {
  const run = testCase.runs[0];
  const lines = [`${testCase.id}: ${toolCalls(report, run)}.`];
  if (run.note) lines.push(`${testCase.id}: ${run.note}`);
  lines.push(`${testCase.id}: chấm ${run.cells.length} tiêu chí, ${countText(run)}.`);
  return lines;
}

function runRow(report, testCase, done) {
  const run = testCase.runs[0];
  return `<li class="run-row ${done ? "is-done" : "is-waiting"}" data-case="${testCase.id}">
    <span class="run-case"><span class="case-id">${testCase.id}</span> <span class="case-title">${esc(testCase.title)}</span></span>
    <span class="row-state row-waiting">Đang chờ</span>
    <span class="row-state row-agent"><span class="spinner" aria-hidden="true"></span>Agent đang xử lý</span>
    <span class="row-state row-judge"><span class="spinner" aria-hidden="true"></span>Đang chấm ${run.cells.length} tiêu chí</span>
    <span class="row-state row-done">${outcomeBadge(caseOutcome(report, testCase))}</span>
    <span class="row-counts">${countText(run)}; ${seconds(run.metrics.duration_s)}</span>
  </li>`;
}

function runSummary(report, settings) {
  const failed = report.cases.filter((c) => caseOutcome(report, c) === "fail").length;
  const verdict = computeVerdict(report, settings?.threshold);
  const blocked = verdict.result === "blocked";
  return `<section class="run-done" aria-labelledby="done-title">
    <h2 id="done-title" tabindex="-1">Đã chấm xong ${report.cases.length} ca ${sourceTag("verdict", "verdict-run")}</h2>
    ${sourceWhy("verdict", "verdict-run")}
    <p>${report.cases.length - failed} ca đạt, ${failed} ca trượt. Kết luận của báo cáo: <span class="mini-stamp mini-${verdict.result}">${blocked ? "Chặn" : "Đạt"}</span></p>
    <div class="done-actions">
      <a class="button-primary" href="#/overview">Mở trang agent</a>
      <a class="button-secondary" href="#/cases">Xem từng ca thử</a>
    </div>
  </section>`;
}

export function runScreen(report, ctx) {
  const running = ctx.pending.run;
  const total = report.cases.length;
  const head = screenHead(
    "run",
    "Lần chạy (run) cho agent xử lý lần lượt từng ca thử trong cửa hàng mô phỏng, rồi chấm từng tiêu chí. Ca trượt một tiêu chí cổng là ca trượt.",
    running ? "Chờ máy chạy hết các ca; mỗi ca xong sẽ hiện kết quả ngay." : "Lần chạy đã xong; mở trang agent để đọc kết luận.",
  );
  const rows = `<ol class="run-rows">${report.cases.map((c) => runRow(report, c, !running)).join("")}</ol>`;
  const log = `<section class="run-log" aria-labelledby="log-title">
    <h2 id="log-title">Nhật ký ${sourceTag("run", "run-log")}</h2>
    ${sourceWhy("run", "run-log")}
    <ol class="log-lines">${running ? "" : report.cases.flatMap((c) => logLines(report, c)).map((l) => `<li>${esc(l)}</li>`).join("")}</ol>
  </section>`;
  if (running) {
    return `${head}
    <div class="run-layout" data-tour="run">
      ${workingPanel({ title: `Lần chạy #1: đang chạy ${total} ca`, live: `Đã xong 0 trên ${total} ca.`, items: total, skip: "Bỏ qua chờ", source: "run", extra: rows })}
      ${log}
    </div>
    ${simulatedNote(report)}`;
  }
  return `${head}
  ${runSummary(report, ctx.settings)}
  <div class="run-layout" data-tour="run">
    <section class="sheet working is-finished" aria-labelledby="working-title">
      <div class="working-head">
        <span class="finished-mark" aria-hidden="true">${glyph("pass")}</span>
        <h2 id="working-title">Lần chạy #1: hoàn tất ${total} ca ${sourceTag("run")}</h2>
      </div>
      ${sourceWhy("run")}
      <div class="progress" role="progressbar" aria-labelledby="working-title" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${total}">
        <span class="progress-fill" style="width: 100%"></span>
      </div>
      ${rows}
    </section>
    ${log}
  </div>
  ${simulatedNote(report)}`;
}

export function mountRun(root, report, ctx) {
  if (!ctx.pending.run) return null;
  ctx.pending.run = false;
  ctx.markRunDone();
  const total = report.cases.length;
  const log = root.querySelector(".log-lines");
  const finish = () => ctx.refresh({ focus: "#done-title" });
  const setRow = (id, state) => {
    const row = root.querySelector(`.run-row[data-case="${id}"]`);
    row.classList.remove("is-waiting", "is-agent", "is-judge", "is-done");
    row.classList.add(`is-${state}`);
  };
  const addLines = (lines) => {
    for (const line of lines) log.insertAdjacentHTML("beforeend", `<li>${esc(line)}</li>`);
    log.scrollTop = log.scrollHeight;
  };
  const steps = [];
  report.cases.forEach((testCase, i) => {
    const lines = logLines(report, testCase);
    steps.push([i === 0 ? 300 : 0, () => {
      setRow(testCase.id, "agent");
      setProgress(root, i, total, `${testCase.id}: agent đang xử lý.`);
    }]);
    steps.push([AGENT_TIME, () => {
      setRow(testCase.id, "judge");
      addLines(lines.slice(0, -1));
    }]);
    steps.push([JUDGE_TIME, () => {
      setRow(testCase.id, "done");
      addLines(lines.slice(-1));
      const outcome = caseOutcome(report, testCase) === "fail" ? "ca trượt" : "ca đạt";
      setProgress(root, i + 1, total, `Đã xong ${i + 1} trên ${total} ca. ${testCase.id}: ${outcome}.`);
    }]);
  });
  steps.push([500, finish]);
  const job = schedule(steps, finish);
  root.querySelector(".skip-wait").addEventListener("click", job.skip);
  return job.stop;
}
