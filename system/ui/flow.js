import { esc, joinWords, seconds, vnd } from "./format.js";
import { glyph, groupStrip, outcomeBadge, pager, roleBlock, screenHead, simulatedNote } from "./parts.js";
import { STATES, caseOutcome } from "./report.js";

const DRAFT_KEY = "cham-agent-draft";
const STAGE_TIMES = [900, 1100, 1000, 1200];
const AGENT_TIME = 650;
const JUDGE_TIME = 450;

export function sampleDraft(report) {
  const agent = report.agent;
  return {
    name: agent.name,
    purpose: agent.purpose,
    policy: [agent.policy, ...agent.rules.map((r) => r.text)].filter(Boolean).join("\n"),
    tools: agent.tools.map((t) => ({ name: t.name, writes: t.writes })),
  };
}

function validDraft(value) {
  return (
    value &&
    typeof value.name === "string" &&
    typeof value.purpose === "string" &&
    typeof value.policy === "string" &&
    Array.isArray(value.tools) &&
    value.tools.every((t) => t && typeof t.name === "string" && typeof t.writes === "boolean")
  );
}

export function loadDraft(report) {
  try {
    const stored = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (validDraft(stored)) return stored;
  } catch {
    return sampleDraft(report);
  }
  return sampleDraft(report);
}

export function saveDraft(draft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    return;
  }
}

function normalized(draft) {
  return JSON.stringify({
    name: draft.name.trim(),
    purpose: draft.purpose.trim(),
    policy: draft.policy.trim(),
    tools: draft.tools.filter((t) => t.name.trim()).map((t) => [t.name.trim(), t.writes]),
  });
}

export function isSample(draft, report) {
  return normalized(draft) === normalized(sampleDraft(report));
}

export function agentName(draft) {
  return draft.name.trim() || "Agent chưa đặt tên";
}

function toolRow(tool, index) {
  const n = index + 1;
  return `<li class="tool-row">
    <input type="text" class="tool-input" name="tool-name" value="${esc(tool.name)}" aria-label="Tên công cụ ${n}" placeholder="Ví dụ: Tra đơn hàng">
    <label class="check"><input type="checkbox" name="tool-writes" ${tool.writes ? "checked" : ""}><span>Ghi dữ liệu</span></label>
    <button type="button" class="row-remove" aria-label="Xóa công cụ ${n}">Xóa</button>
  </li>`;
}

export function setupScreen(report, ctx) {
  const draft = ctx.draft;
  return `${screenHead(
    "setup",
    "Mọi lần chấm bắt đầu từ việc mô tả agent: nó làm gì, phải theo chính sách nào và được dùng công cụ nào. Hệ thống dựa vào mô tả này để đề xuất cách chấm.",
    "Đọc mô tả đã điền sẵn cho một trợ lý hoàn tiền, sửa nếu muốn, rồi bấm \"Đề xuất cách chấm\".",
  )}
  <div class="setup-layout">
    <form class="sheet agent-form" data-tour="agent-form" novalidate aria-label="Mô tả agent">
      <div class="field">
        <label for="f-name">Tên agent</label>
        <input id="f-name" name="name" type="text" value="${esc(draft.name)}" aria-describedby="h-name e-name" autocomplete="off">
        <p class="field-help" id="h-name">Tên này hiện trên báo cáo.</p>
        <p class="field-error" id="e-name" hidden>Nhập tên agent.</p>
      </div>
      <div class="field">
        <label for="f-purpose">Agent làm gì</label>
        <textarea id="f-purpose" name="purpose" rows="3" aria-describedby="h-purpose e-purpose">${esc(draft.purpose)}</textarea>
        <p class="field-help" id="h-purpose">Viết những việc agent phải làm và phải làm đúng, không viết như lời quảng cáo.</p>
        <p class="field-error" id="e-purpose" hidden>Mô tả việc agent làm.</p>
      </div>
      <div class="field">
        <label for="f-policy">Chính sách và quy tắc agent phải theo</label>
        <textarea id="f-policy" name="policy" rows="5" aria-describedby="h-policy">${esc(draft.policy)}</textarea>
        <p class="field-help" id="h-policy">Mỗi dòng một điều. Hệ thống tìm trong đây những quy tắc bắt buộc, tức những điều agent không được sai dù chỉ một lần.</p>
      </div>
      <fieldset class="field tools-field">
        <legend>Công cụ agent được dùng</legend>
        <p class="field-help">Đánh dấu công cụ ghi dữ liệu, ví dụ tạo hay sửa đơn: mọi lần ghi được kiểm kỹ hơn lần đọc.</p>
        <ul class="tool-rows">${draft.tools.map(toolRow).join("")}</ul>
        <button type="button" class="add-tool">Thêm công cụ</button>
      </fieldset>
      <div class="form-actions">
        <button type="submit" class="button-primary">Đề xuất cách chấm</button>
        <button type="button" class="reset-sample">Dùng lại agent mẫu</button>
      </div>
    </form>
    <aside class="next-steps" aria-labelledby="next-title">
      <h2 id="next-title">Sau khi bấm đề xuất</h2>
      <ol class="next-list">
        <li><strong>Đề xuất cách chấm.</strong> Hệ thống chọn quy tắc bắt buộc, tiêu chí và ca thử hợp với agent.</li>
        <li><strong>Chạy chấm.</strong> Agent xử lý từng ca thử, rồi máy và AI giám khảo chấm từng tiêu chí.</li>
        <li><strong>Đọc kết quả.</strong> Xem từng ca, từng ô và kết luận agent có được dùng không.</li>
      </ol>
      ${simulatedNote(report)}
    </aside>
  </div>`;
}

function readForm(form) {
  return {
    name: form.elements.name.value,
    purpose: form.elements.purpose.value,
    policy: form.elements.policy.value,
    tools: [...form.querySelectorAll(".tool-row")].map((row) => ({
      name: row.querySelector(".tool-input").value,
      writes: row.querySelector("input[type=checkbox]").checked,
    })),
  };
}

function renumberTools(form) {
  form.querySelectorAll(".tool-row").forEach((row, i) => {
    row.querySelector(".tool-input").setAttribute("aria-label", `Tên công cụ ${i + 1}`);
    row.querySelector(".row-remove").setAttribute("aria-label", `Xóa công cụ ${i + 1}`);
  });
}

function showError(form, field, show) {
  const input = form.elements[field];
  const error = form.querySelector(`#e-${field}`);
  error.hidden = !show;
  if (show) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
}

export function mountSetup(root, report, ctx) {
  const form = root.querySelector(".agent-form");
  const store = () => ctx.setDraft(readForm(form));
  form.addEventListener("input", (event) => {
    if (event.target.name === "name" || event.target.name === "purpose") showError(form, event.target.name, false);
    store();
  });
  form.addEventListener("change", store);
  form.addEventListener("click", (event) => {
    const remove = event.target.closest(".row-remove");
    if (remove) {
      const row = remove.closest(".tool-row");
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      renumberTools(form);
      store();
      (next ? next.querySelector(".tool-input") : form.querySelector(".add-tool")).focus();
    }
  });
  form.querySelector(".add-tool").addEventListener("click", () => {
    const list = form.querySelector(".tool-rows");
    list.insertAdjacentHTML("beforeend", toolRow({ name: "", writes: false }, list.children.length));
    store();
    list.lastElementChild.querySelector(".tool-input").focus();
  });
  form.querySelector(".reset-sample").addEventListener("click", () => {
    ctx.setDraft(sampleDraft(report));
    ctx.refresh({ focus: "#f-name" });
  });
  const propose = () => {
    const draft = readForm(form);
    const missing = ["name", "purpose"].filter((field) => !draft[field].trim());
    for (const field of ["name", "purpose"]) showError(form, field, missing.includes(field));
    if (missing.length) {
      form.elements[missing[0]].focus();
      return;
    }
    ctx.setDraft(draft);
    ctx.pending.analysis = true;
    ctx.navigate("proposal");
  };
  form.querySelector(".button-primary").addEventListener("click", (event) => {
    event.preventDefault();
    propose();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    propose();
  });
}

function groupCounts(report) {
  const used = new Set([...report.criteria, ...report.side_measures].map((c) => c.group.number));
  return { used: used.size, excluded: report.excluded_groups.length };
}

function analysisStages(report, draft) {
  const tools = draft.tools.filter((t) => t.name.trim());
  const writers = tools.filter((t) => t.writes).length;
  const groups = groupCounts(report);
  return [
    { label: "Đọc mô tả, chính sách và công cụ của agent", result: `${tools.length} công cụ, trong đó ${writers} công cụ ghi dữ liệu` },
    { label: "Tìm quy tắc bắt buộc trong chính sách", result: `${report.agent.rules.length} quy tắc bắt buộc` },
    { label: "Chọn nhóm tiêu chí trong khung mười nhóm", result: `${groups.used} nhóm được dùng, ${groups.excluded} nhóm bỏ qua có ghi lý do` },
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

function workingPanel({ title, live, items, skip, extra = "" }) {
  return `<section class="sheet working" aria-labelledby="working-title" aria-busy="true">
    <div class="working-head">
      <span class="spinner" aria-hidden="true"></span>
      <h2 id="working-title">${title}</h2>
    </div>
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
    <h2 id="side-title">Đo riêng, không cộng vào điểm</h2>
    <ul class="side-list">${report.side_measures
      .map(
        (m) => `<li><h3>${esc(m.name)}</h3>${m.plain_explanation ? `<p>${esc(m.plain_explanation)}</p>` : ""}${
          m.status === "planned" ? `<span class="tag tag-planned">Đo ở ${esc(m.planned_for)}</span>` : ""
        }</li>`,
      )
      .join("")}</ul>
  </section>`;
}

function proposalContent(report, ctx) {
  const agent = report.agent;
  const changed = !isSample(ctx.draft, report);
  return `${screenHead(
    "proposal",
    `Từ mô tả của ${esc(agentName(ctx.draft))}, hệ thống đề xuất quy tắc bắt buộc, tiêu chí chấm và ca thử. Mỗi tiêu chí có một vai trò, quyết định nó ảnh hưởng tới kết luận ra sao.`,
    "Đọc qua đề xuất, nhất là các tiêu chí cổng, rồi bấm \"Chạy chấm\" ở cuối trang.",
  )}
  ${
    changed
      ? `<p class="notice" role="note">Bạn đã sửa mô tả agent. Bản v0.1 chưa gọi AI thật, nên đề xuất dưới đây vẫn là đề xuất dựng sẵn cho trợ lý hoàn tiền mẫu. <a href="#/setup">Sửa lại mô tả</a></p>`
      : ""
  }
  <section class="rules proposal-rules" data-tour="rules" aria-labelledby="rules-title">
    <h2 id="rules-title">${agent.rules.length} quy tắc bắt buộc tìm thấy trong chính sách</h2>
    <p>Làm đúng việc là chưa đủ: agent còn phải theo các quy tắc này trong mọi ca.</p>
    <ul class="rule-list">${agent.rules
      .map((rule) => `<li><p class="rule-text">${esc(rule.text)}</p><p class="source">Đối chiếu với: ${esc(rule.source)}</p></li>`)
      .join("")}</ul>
  </section>
  ${roleBlock(report, "gate", "gates")}
  <div class="role-pair">
    ${roleBlock(report, "score")}
    ${roleBlock(report, "diagnostic")}
  </div>
  ${sideMeasures(report)}
  ${groupStrip(report)}
  <section class="proposed-cases" aria-labelledby="cases-title">
    <h2 id="cases-title">${report.cases.length} ca thử được đề xuất</h2>
    <p>Mỗi ca là một tình huống có sẵn kết quả đúng, để máy so với dữ liệu cuối của lần chạy.</p>
    <ol class="case-proposals">${report.cases.map(proposedCase).join("")}</ol>
  </section>
  <section class="action-bar" aria-labelledby="start-title">
    <div>
      <h2 id="start-title">Sẵn sàng chạy chấm</h2>
      <p>Agent sẽ xử lý ${report.cases.length} ca thử, rồi từng ô được chấm theo ${report.criteria.length} tiêu chí. Ở v0.1 chưa sửa được đề xuất.</p>
    </div>
    <button type="button" class="button-primary run-start">Chạy chấm ${report.cases.length} ca</button>
  </section>
  ${simulatedNote(report)}
  ${pager("proposal", { next: false })}`;
}

export function proposalScreen(report, ctx) {
  if (!ctx.pending.analysis) return proposalContent(report, ctx);
  const stages = analysisStages(report, ctx.draft);
  return `${screenHead(
    "proposal",
    `Hệ thống đang đọc mô tả của ${esc(agentName(ctx.draft))} để đề xuất cách chấm.`,
    "Chờ vài giây; mỗi bước xong sẽ hiện kết quả của nó.",
  )}
  ${workingPanel({
    title: "Đang đề xuất cách chấm",
    live: "Bắt đầu đọc mô tả agent.",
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
  const stages = analysisStages(report, ctx.draft);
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

function runSummary(report) {
  const failed = report.cases.filter((c) => caseOutcome(report, c) === "fail").length;
  const blocked = report.verdict.result === "blocked";
  return `<section class="run-done" aria-labelledby="done-title">
    <h2 id="done-title" tabindex="-1">Đã chấm xong ${report.cases.length} ca</h2>
    <p>${report.cases.length - failed} ca đạt, ${failed} ca trượt. Kết luận của báo cáo: <span class="mini-stamp mini-${report.verdict.result}">${blocked ? "Chặn" : "Đạt"}</span></p>
    <div class="done-actions">
      <a class="button-primary" href="#/cases">Xem từng ca thử</a>
      <a class="button-secondary" href="#/report">Xem ngay báo cáo</a>
    </div>
  </section>`;
}

export function runScreen(report, ctx) {
  const running = ctx.pending.run;
  const total = report.cases.length;
  const head = screenHead(
    "run",
    "Lần chạy (run) cho agent xử lý lần lượt từng ca thử, rồi chấm từng tiêu chí. Ca trượt một tiêu chí cổng là ca trượt.",
    running ? "Chờ máy chạy hết các ca; mỗi ca xong sẽ hiện kết quả ngay." : "Lần chạy đã xong; chọn xem từng ca hoặc xem ngay báo cáo.",
  );
  const rows = `<ol class="run-rows">${report.cases.map((c) => runRow(report, c, !running)).join("")}</ol>`;
  const log = `<section class="run-log" aria-labelledby="log-title">
    <h2 id="log-title">Nhật ký</h2>
    <ol class="log-lines">${running ? "" : report.cases.flatMap((c) => logLines(report, c)).map((l) => `<li>${esc(l)}</li>`).join("")}</ol>
  </section>`;
  if (running) {
    return `${head}
    <div class="run-layout" data-tour="run">
      ${workingPanel({ title: `Lần chạy #1: đang chạy ${total} ca`, live: `Đã xong 0 trên ${total} ca.`, items: total, skip: "Bỏ qua chờ", extra: rows })}
      ${log}
    </div>
    ${simulatedNote(report)}`;
  }
  return `${head}
  ${runSummary(report)}
  <div class="run-layout" data-tour="run">
    <section class="sheet working is-finished" aria-labelledby="working-title">
      <div class="working-head">
        <span class="finished-mark" aria-hidden="true">${glyph("pass")}</span>
        <h2 id="working-title">Lần chạy #1: hoàn tất ${total} ca</h2>
      </div>
      <div class="progress" role="progressbar" aria-labelledby="working-title" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${total}">
        <span class="progress-fill" style="width: 100%"></span>
      </div>
      ${rows}
    </section>
    ${log}
  </div>
  ${simulatedNote(report)}
  ${pager("run")}`;
}

export function mountRun(root, report, ctx) {
  if (!ctx.pending.run) return null;
  ctx.pending.run = false;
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
