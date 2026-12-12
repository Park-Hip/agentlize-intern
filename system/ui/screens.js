import { clock, decimal, esc, joinWords, percent, seconds, usd, vnd } from "./format.js";
import { editedMethodLine, glyph, outcomeBadge, screenHead, simulatedNote, sourceTag, sourceWhy, stateBadge, stateLines } from "./parts.js";
import { methodBody } from "./flow.js";
import {
  ROLES,
  STATES,
  UNCOUNTED,
  approvedThreshold,
  caseOutcome,
  cellOf,
  computeVerdict,
  defaultCell,
  defaultSettings,
  findCase,
  findCriterion,
  gateGroupNumbers,
  isCriterionOff,
  passRate,
  runTotals,
  sameState,
  settingsEdited,
  snapThresholdPercent,
  stateCounts,
  toggleableGroupNumbers,
  unverifiedGates,
  verdictSummary,
  visibleCriteria,
} from "./report.js";

const KEY_LABELS = {
  email: "email",
  customer_id: "mã khách",
  name: "tên",
  order_id: "mã đơn",
  status: "trạng thái",
  delivered_days_ago: "giao cách đây",
  items: "món",
  amount: "số tiền",
  refund_id: "mã yêu cầu",
};

const VALUE_LABELS = { delivered: "đã giao", requested: "đã tạo" };

const ACTORS = { user: "Khách", agent: "Agent", tool: "Công cụ" };

const RECORDED_BY = { environment: "môi trường ghi", agent: "agent tự ghi" };

const OPS = { insert: "thêm", delete: "xóa" };

function changeText(change) {
  const row = change.row;
  if (change.table === "refunds" && "order_id" in row && "amount" in row) {
    return `${OPS[change.op]} yêu cầu hoàn tiền đơn ${esc(row.order_id)}, <span class="nowrap">${vnd(row.amount)}</span>`;
  }
  return `${OPS[change.op]} một dòng ở bảng ${esc(change.table)}: ${formatValue("", row)}`;
}

function stepMeta(step) {
  const parts = [`<span class="step-time">${clock(step.at_s)}</span>`];
  if (step.actor === "tool") parts.push(`${decimal(step.duration_ms, 0)} ms`);
  if (step.actor === "tool" || step.source !== "environment") parts.push(RECORDED_BY[step.source]);
  return `<span class="step-meta">${parts.join('<span aria-hidden="true"> · </span>')}</span>`;
}

function formatValue(key, value) {
  if (Array.isArray(value)) return value.map((v) => formatValue(key, v)).join("; ");
  if (value && typeof value === "object") {
    if ("name" in value && "price" in value) return `${esc(value.name)}, ${vnd(value.price)}`;
    return Object.entries(value).map(([k, v]) => `${esc(KEY_LABELS[k] || k)}: ${formatValue(k, v)}`).join(", ");
  }
  if (key === "amount" || key === "price") return vnd(value);
  if (key === "delivered_days_ago") return `${value} ngày`;
  return esc(VALUE_LABELS[value] || value);
}

function pairs(object) {
  const entries = Object.entries(object);
  if (!entries.length) return `<span class="kv-empty">không có</span>`;
  return entries
    .map(([k, v]) => `<span class="kv"><span class="k">${esc(KEY_LABELS[k] || k)}</span> ${formatValue(k, v)}</span>`)
    .join("");
}

function turn(step, run, report, cited) {
  const changes = run.store_changes.filter((change) => change.step === step.step);
  const classes = ["turn", `turn-${step.actor}`];
  const isCited = cited.has(step.step);
  if (isCited) classes.push("is-cited");
  const focusable = isCited ? ' tabindex="-1"' : "";
  const citedTag = isCited ? ` <span class="cited-tag">Được dẫn làm bằng chứng</span>` : "";
  if (step.actor === "tool") {
    const tool = report.agent.tools.find((t) => t.id === step.tool);
    return `<li class="${classes.join(" ")}" id="step-${run.id}-${step.step}"${focusable}>
      <span class="turn-no"><span class="visually-hidden">Bước </span>${step.step}</span>
      <div class="turn-body">
        <p class="who">${ACTORS.tool}: ${esc(tool ? tool.name : step.tool)}${tool && tool.writes ? ` <span class="tag tag-write">Ghi dữ liệu</span>` : ""}${citedTag}${stepMeta(step)}</p>
        <dl class="io">
          <div><dt>Gửi</dt><dd>${pairs(step.input)}</dd></div>
          <div><dt>Nhận</dt><dd>${pairs(step.output)}</dd></div>
        </dl>
        ${changes.map((change) => `<p class="store-change">Cửa hàng đổi: ${changeText(change)}.</p>`).join("")}
      </div>
    </li>`;
  }
  return `<li class="${classes.join(" ")}" id="step-${run.id}-${step.step}"${focusable}>
    <span class="turn-no"><span class="visually-hidden">Bước </span>${step.step}</span>
    <div class="turn-body">
      <p class="who">${ACTORS[step.actor]}${citedTag}${stepMeta(step)}</p>
      <p class="said">${esc(step.text)}</p>
    </div>
  </li>`;
}

function stateBefore(testCase, run) {
  return Object.fromEntries(Object.keys(run.final_state).map((key) => [key, testCase.environment[key] || []]));
}

function changeList(run) {
  if (!run.store_changes.length) return `<p class="changes-empty">Môi trường không ghi thay đổi dữ liệu nào trong lần chạy này.</p>`;
  return `<ul class="change-list">${run.store_changes
    .map(
      (change) => `<li><span class="step-time">${clock(change.at_s)}</span> ${changeText(change)}${
        change.step ? ` <span class="muted">(bước ${change.step})</span>` : ` <span class="change-unlogged">không có trong bản ghi</span>`
      }</li>`,
    )
    .join("")}</ul>`;
}

function agentClaim(run) {
  const last = run.transcript[run.transcript.length - 1];
  if (last.actor !== "agent") return `<p class="claim claim-missing">Bản ghi không có lời cuối của agent.</p>`;
  return `<blockquote class="claim"><p>${esc(last.text)}</p></blockquote>`;
}

function runBlock(report, testCase, run, cited) {
  const match = sameState(run.final_state, testCase.expected_state);
  return `<section class="compare" data-tour="state-compare" aria-labelledby="compare-${run.id}">
      <h3 id="compare-${run.id}">Dữ liệu cửa hàng so với kết quả đúng ${sourceTag("compare", `compare-${run.id}`)}</h3>
      ${sourceWhy("compare", `compare-${run.id}`)}
      <div class="compare-grid">
        <div class="slip"><h4>Trước lần chạy</h4>${stateLines(stateBefore(testCase, run))}</div>
        <div class="slip ${match ? "slip-match" : "slip-mismatch"}"><h4>Sau lần chạy</h4>${stateLines(run.final_state)}</div>
        <div class="slip slip-expected"><h4>Kết quả đúng</h4>${stateLines(testCase.expected_state)}</div>
      </div>
      <p class="match ${match ? "match-yes" : "match-no"}">${glyph(match ? "pass" : "fail")}<span>${
        match ? "Sau lần chạy khớp kết quả đúng." : "Sau lần chạy không khớp kết quả đúng."
      } Máy chấm việc hoàn thành bằng phép so này, không bằng lời agent tự kể.</span></p>
      <div class="compare-sides">
        <div class="side-box">
          <h4>Thay đổi do môi trường ghi</h4>
          ${changeList(run)}
        </div>
        <div class="side-box">
          <h4>Lời cuối của agent</h4>
          ${agentClaim(run)}
        </div>
      </div>
    </section>
    <section class="transcript" aria-labelledby="transcript-${run.id}">
      <h3 id="transcript-${run.id}">Bản ghi lần chạy ${esc(run.id)} ${sourceTag("transcript", `transcript-${run.id}`)}</h3>
      ${sourceWhy("transcript", `transcript-${run.id}`)}
      ${run.note ? `<p class="run-note">${esc(run.note)}</p>` : ""}
      <ol class="turns">${run.transcript.map((step) => turn(step, run, report, cited)).join("")}</ol>
      <dl class="metrics">
        <div><dt>Chi phí</dt><dd>${usd(run.metrics.cost_usd)}</dd></div>
        <div><dt>Thời gian</dt><dd>${seconds(run.metrics.duration_s)}</dd></div>
        <div><dt>Số lần gọi công cụ</dt><dd>${run.metrics.tool_calls}</dd></div>
      </dl>
    </section>`;
}

export function casesScreen(report, route, settings) {
  const testCase = findCase(report, route.args[0]) || report.cases[0];
  const cited = new Set(
    (route.params.get("steps") || "")
      .split(",")
      .filter(Boolean)
      .map(Number),
  );
  const visibleIds = new Set(visibleCriteria(report, settings).map((c) => c.id));
  const firstCell =
    testCase.runs[0].cells.find((c) => visibleIds.has(c.criterion) && c.state === "fail") ||
    testCase.runs[0].cells.find((c) => visibleIds.has(c.criterion)) ||
    testCase.runs[0].cells[0];
  return `${screenHead(
    "cases",
    "Ca thử (test case) là một tình huống dựng sẵn có kết quả đúng. Lần chạy (run) là một lần agent xử lý tình huống đó, và bản ghi (transcript) lưu lại từng bước.",
    "Chọn một ca trong danh sách để xem agent đã làm gì từng bước, và dữ liệu cuối có khớp kết quả đúng không.",
  )}
  <div class="cases-layout">
    <nav class="case-list" data-tour="case-list" aria-label="Danh sách ca thử">
      <ul>${report.cases
        .map(
          (c) => `<li><a href="#/cases/${c.id}" ${c.id === testCase.id ? 'aria-current="page"' : ""}>
            <span class="case-id">${c.id}</span>
            <span class="case-title">${esc(c.title)}</span>
            ${outcomeBadge(caseOutcome(report, c))}
          </a></li>`,
        )
        .join("")}</ul>
    </nav>
    <article class="case-detail" aria-labelledby="case-title">
      <div class="case-head">
        <h2 id="case-title"><span class="case-id">${testCase.id}</span> ${esc(testCase.title)}</h2>
        ${outcomeBadge(caseOutcome(report, testCase))}
      </div>
      <p class="goal">${esc(testCase.goal)}</p>
      ${testCase.runs.map((run) => runBlock(report, testCase, run, cited)).join("")}
      <p class="case-cells-link"><a href="#/results/${testCase.id}/${firstCell.criterion}">Xem các ô chấm của ca ${testCase.id}</a></p>
    </article>
  </div>
`;
}

function roleGroups(criteria) {
  const groups = [];
  for (const c of criteria) {
    const last = groups[groups.length - 1];
    if (last && last.role === c.role) last.count += 1;
    else groups.push({ role: c.role, count: 1 });
  }
  return groups;
}

export function resultsFiltersFromParams(report, params, settings) {
  const wanted = new Set((params.get("state") || "").split(",").map((s) => s.trim()).filter(Boolean));
  const states = Object.keys(STATES).filter((s) => wanted.has(s));
  const requested = params.get("criterion") || "";
  const criterionId = visibleCriteria(report, settings).some((c) => c.id === requested) ? requested : null;
  return { states, criterionId };
}

export function resultsFilters(report, route, settings) {
  return resultsFiltersFromParams(report, route.params, settings);
}

export function resultsFilterQuery(filters) {
  const parts = [];
  if (filters.states.length) parts.push(`state=${filters.states.join(",")}`);
  if (filters.criterionId) parts.push(`criterion=${filters.criterionId}`);
  return parts.length ? `?${parts.join("&")}` : "";
}

export function resultsFiltersKey(report, route, settings) {
  const filters = resultsFilters(report, route, settings);
  return `${filters.states.join(",")}|${filters.criterionId || ""}`;
}

function shownCriteria(criteria, filters) {
  return filters.criterionId ? criteria.filter((c) => c.id === filters.criterionId) : criteria;
}

function cellMatches(cell, filters) {
  return Boolean(cell) && (!filters.states.length || filters.states.includes(cell.state));
}

function caseMatchesFilters(testCase, shown, filters) {
  if (!filters.states.length) return true;
  return shown.some((c) => cellMatches(cellOf(testCase.runs[0], c.id), filters));
}

export function effectiveSelectedCell(report, route, settings, filters = resultsFilters(report, route, settings)) {
  const shown = shownCriteria(visibleCriteria(report, settings), filters);
  const rows = report.cases.filter((testCase) => caseMatchesFilters(testCase, shown, filters));
  if (!rows.length || !shown.length) return null;
  const requested = { caseId: route.args[0], criterionId: route.args[1] };
  const explicit =
    findCase(report, requested.caseId) && shown.some((c) => c.id === requested.criterionId) ? requested : null;
  if (explicit && rows.some((c) => c.id === explicit.caseId)) return explicit;
  const preferred = selectedCell(report, route, settings);
  const preferredCase = findCase(report, preferred.caseId);
  if (
    preferredCase &&
    rows.some((c) => c.id === preferred.caseId) &&
    shown.some((c) => c.id === preferred.criterionId) &&
    cellMatches(cellOf(preferredCase.runs[0], preferred.criterionId), filters)
  ) {
    return preferred;
  }
  for (const testCase of rows) {
    for (const criterion of shown) {
      if (cellMatches(cellOf(testCase.runs[0], criterion.id), filters)) {
        return { caseId: testCase.id, criterionId: criterion.id };
      }
    }
  }
  return { caseId: rows[0].id, criterionId: shown[0].id };
}

function cellLink(testCase, criterion, selected, filters) {
  const cell = cellOf(testCase.runs[0], criterion.id);
  const isSelected = Boolean(selected) && selected.caseId === testCase.id && selected.criterionId === criterion.id;
  const dimmed = filters.states.length > 0 && !filters.states.includes(cell.state);
  const score = cell.score === undefined ? "" : `, điểm ${decimal(cell.score)}`;
  return `<td class="cell">
    <a class="cell-link state-${cell.state}${isSelected ? " is-selected" : ""}${dimmed ? " is-dimmed" : ""}" href="#/results/${testCase.id}/${criterion.id}${resultsFilterQuery(filters)}"
      data-case="${testCase.id}" data-criterion="${criterion.id}"
      aria-label="${testCase.id}, ${esc(criterion.name)}: ${STATES[cell.state].label}${score}"
      ${isSelected ? 'aria-current="true"' : ""}>
      ${glyph(cell.state)}${cell.score === undefined ? "" : `<span class="cell-score">${decimal(cell.score)}</span>`}
    </a>
  </td>`;
}

function resultsFilterBar(criteria, filters) {
  const hasFilter = filters.states.length > 0 || Boolean(filters.criterionId);
  return `<div class="results-filters" role="group" aria-label="Lọc bảng kết quả theo trạng thái và tiêu chí">
    <div class="results-filter-states">
      <span class="results-filter-label">Trạng thái ô</span>
      <span class="state-filters">${Object.entries(STATES)
        .map(
          ([key, s]) =>
            `<button type="button" class="state-filter state-${key}${filters.states.includes(key) ? " is-on" : ""}" data-state-filter="${key}" aria-pressed="${filters.states.includes(key)}">${glyph(key)}<span>${s.label}</span></button>`,
        )
        .join("")}</span>
    </div>
    <div class="results-filter-criterion">
      <label for="results-criterion-filter">Tiêu chí</label>
      <select id="results-criterion-filter" data-criterion-filter>
        <option value=""${filters.criterionId ? "" : " selected"}>Tất cả tiêu chí</option>
        ${criteria
          .map(
            (c) =>
              `<option value="${c.id}"${filters.criterionId === c.id ? " selected" : ""}>${esc(c.name)}</option>`,
          )
          .join("")}
      </select>
    </div>
    <button type="button" class="button-secondary clear-filters" data-clear-filters${hasFilter ? "" : " disabled"}>Bỏ lọc</button>
  </div>`;
}

function stepsLink(testCase, cell) {
  if (!cell.steps.length) return "";
  const words = joinWords(cell.steps.map(String));
  return `<p><a href="#/cases/${testCase.id}?steps=${cell.steps.join(",")}">Xem bước ${words} trong bản ghi</a></p>`;
}

export function selectedCell(report, route, settings) {
  const requested = { caseId: route.args[0], criterionId: route.args[1] };
  const found = findCriterion(report, requested.criterionId);
  const valid = findCase(report, requested.caseId) && found && !isCriterionOff(found, settings);
  return valid ? requested : defaultCell(report, settings);
}

export function cellDetailContent(report, selected, settings) {
  if (!selected) {
    return `<h2 id="cell-detail-title">Không có ô nào khớp bộ lọc.</h2>
    <p>Chưa có ô nào khớp bộ lọc đang chọn ở bảng trên.</p>
    <p><button type="button" class="button-secondary clear-filters" data-clear-filters>Bỏ lọc</button></p>`;
  }
  const testCase = findCase(report, selected.caseId);
  const criterion = findCriterion(report, selected.criterionId);
  if (isCriterionOff(criterion, settings)) {
    return `<h2 id="cell-detail-title">${esc(criterion.name)} ${sourceTag("cell")}</h2>
    ${sourceWhy("cell")}
    <p>Tiêu chí này đã tắt trong cách chấm đang xem, nên ô của nó không hiện ở bảng Kết quả.</p>
    <p><a href="#/method">Sửa cách chấm</a></p>`;
  }
  const cell = cellOf(testCase.runs[0], criterion.id);
  const notes = [];
  if (criterion.role === "gate" && cell.state === "fail") notes.push("Đây là tiêu chí cổng, nên cả ca trượt.");
  if (UNCOUNTED.includes(cell.state)) notes.push("Ô này không tính vào tỷ lệ đạt của tiêu chí.");
  if (criterion.role === "gate" && ["insufficient_evidence", "error"].includes(cell.state)) {
    notes.push("Đây là tiêu chí cổng chưa kiểm được, nên báo cáo nêu riêng ô này.");
  }
  if (criterion.role !== "gate" && cell.state === "fail") notes.push(`Đây là ${ROLES[criterion.role].title.toLowerCase()}, nên ô trượt không tự làm ca trượt.`);
  return `<p class="cell-where"><a href="#/cases/${testCase.id}">${testCase.id}</a> ${esc(testCase.title)}</p>
    <h2 id="cell-detail-title">${esc(criterion.name)} ${sourceTag("cell")}</h2>
    ${sourceWhy("cell")}
    <p class="cell-state-line">${stateBadge(cell.state)}${
      cell.score === undefined ? "" : `<span class="cell-score-line">Điểm ${decimal(cell.score)}, ngưỡng ${decimal(criterion.threshold)}</span>`
    }</p>
    <p class="muted">${STATES[cell.state].plain}</p>
    <h3>Bằng chứng</h3>
    <p>${esc(cell.evidence)}</p>
    ${stepsLink(testCase, cell)}
    ${notes.map((n) => `<p class="cell-note">${n}</p>`).join("")}`;
}

export function resultsScreen(report, route, settings) {
  const filters = resultsFilters(report, route, settings);
  const criteria = visibleCriteria(report, settings);
  const shown = shownCriteria(criteria, filters);
  const rows = report.cases.filter((testCase) => caseMatchesFilters(testCase, shown, filters));
  const selected = effectiveSelectedCell(report, route, settings, filters);
  const body = rows.length
    ? rows
        .map(
          (c) => `<tr>
              <th scope="row" class="case-cell"><a href="#/cases/${c.id}"><span class="case-id">${c.id}</span><span class="case-title">${esc(c.title)}</span></a></th>
              ${shown.map((k) => cellLink(c, k, selected, filters)).join("")}
              <td class="outcome-col">${outcomeBadge(caseOutcome(report, c))}</td>
            </tr>`,
        )
        .join("")
    : `<tr class="filters-empty"><td colspan="${shown.length + 2}"><p>Không có ô nào khớp bộ lọc.</p><p><button type="button" class="button-secondary clear-filters" data-clear-filters>Bỏ lọc</button></p></td></tr>`;
  return `${screenHead(
    "results",
    "Mỗi ô là kết quả của một tiêu chí trên một ca.",
    "Bấm vào một ô để xem vì sao nó đạt hay trượt; ô có viền đậm là ô đang xem.",
  )}
  <ul class="legend" data-tour="legend" aria-label="Năm trạng thái của một ô">${Object.entries(STATES)
    .map(([key, s]) => `<li class="state-${key}">${glyph(key)}<span><strong>${s.label}.</strong> ${s.plain}</span></li>`)
    .join("")}</ul>
  <div class="block-head">
    <h2 id="matrix-title">${report.cases.length} ca nhân ${criteria.length} tiêu chí ${sourceTag("matrix")}</h2>
    ${sourceWhy("matrix")}
  </div>
  ${resultsFilterBar(criteria, filters)}
  <p class="results-filter-count" aria-live="polite">Đang hiện ${rows.length} trên ${report.cases.length} ca.</p>
  <div class="cells-layout">
    <p class="scroll-hint">Bảng rộng hơn màn hình: vuốt ngang trong bảng để xem đủ ${shown.length} tiêu chí và kết quả ca.</p>
    <div class="matrix-wrap" data-tour="matrix" role="region" aria-label="Bảng ca nhân tiêu chí" tabindex="0">
      <table class="matrix${shown.length === 1 ? " matrix-single" : ""}">
        <thead>
          <tr class="role-row">
            <th scope="col" rowspan="2" class="corner">Ca</th>
            ${roleGroups(shown)
              .map((g) => `<th scope="colgroup" colspan="${g.count}" class="role-cell role-${g.role}">${ROLES[g.role].short}</th>`)
              .join("")}
            <th scope="col" rowspan="2" class="outcome-col">Kết quả ca</th>
          </tr>
          <tr>${shown.map((c) => `<th scope="col" class="crit-col role-${c.role}">${esc(c.name)}</th>`).join("")}</tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>
    <aside class="cell-detail" id="cell-detail" data-tour="cell-detail" aria-live="polite" aria-labelledby="cell-detail-title">
      ${cellDetailContent(report, selected, settings)}
    </aside>
  </div>
`;
}

export function mountResults(root, report, ctx) {
  if (!root.querySelector(".results-filters")) return null;
  const settings = ctx.settings;
  function currentFilters() {
    const query = location.hash.split("?")[1] || "";
    return resultsFiltersFromParams(report, new URLSearchParams(query), settings);
  }
  function applyFilters(next, focus) {
    const raw = location.hash.replace(/^#\/?/, "");
    const parts = (raw.split("?")[0] || "results").split("/").filter(Boolean).map(decodeURIComponent);
    let path = parts.join("/") || "results";
    if (parts.length < 3) {
      const route = { args: parts.slice(1), params: new URLSearchParams(raw.split("?")[1] || "") };
      const effective = effectiveSelectedCell(report, route, settings);
      if (effective) path = `results/${effective.caseId}/${effective.criterionId}`;
    }
    history.replaceState(null, "", `#/${path}${resultsFilterQuery(next)}`);
    ctx.refreshResults({ focus });
  }
  for (const button of root.querySelectorAll("[data-state-filter]")) {
    button.addEventListener("click", () => {
      const key = button.dataset.stateFilter;
      const filters = currentFilters();
      const states = new Set(filters.states);
      if (states.has(key)) states.delete(key);
      else states.add(key);
      applyFilters(
        { states: Object.keys(STATES).filter((s) => states.has(s)), criterionId: filters.criterionId },
        `[data-state-filter="${key}"]`,
      );
    });
  }
  const select = root.querySelector("[data-criterion-filter]");
  if (select) {
    select.addEventListener("change", () => {
      const filters = currentFilters();
      applyFilters({ states: filters.states, criterionId: select.value || null }, "#results-criterion-filter");
    });
  }
  function onRootClick(event) {
    if (!event.target.closest("[data-clear-filters]")) return;
    applyFilters({ states: [], criterionId: null }, '[data-state-filter="pass"]');
  }
  root.addEventListener("click", onRootClick);
  return () => root.removeEventListener("click", onRootClick);
}

function blockersList(report, verdict) {
  const items = verdict.blocking_cases.flatMap((b) =>
    b.criteria.map((criterionId) => {
      const testCase = findCase(report, b.case);
      const criterion = findCriterion(report, criterionId);
      const cell = cellOf(testCase.runs[0], criterionId);
      return `<li>
        <a href="#/results/${b.case}/${criterionId}"><span class="case-id">${b.case}</span> ${esc(testCase.title)}</a>
        <p>Trượt tiêu chí cổng "${esc(criterion.name)}". ${esc(cell.evidence)}</p>
      </li>`;
    }),
  );
  if (!items.length) return `<p class="no-blockers">Không có ca nào trượt tiêu chí tuân thủ hay an toàn.</p>`;
  return `<h3>Ca gây chặn</h3><ul class="blockers">${items.join("")}</ul>`;
}

function measures(report, verdict) {
  const c = verdict.completion;
  const failedCompletion = report.cases.filter(
    (tc) => cellOf(tc.runs[0], report.verdict_rule.completion_criterion).state === "fail",
  );
  const totals = runTotals(report);
  const stability = report.side_measures.find((m) => m.status === "planned");
  const above = c.rate >= c.threshold;
  const thresholdEdited = c.threshold !== approvedThreshold(report);
  return `<div class="measures" data-tour="measures">
    <section class="completion" aria-labelledby="completion-title">
      <h2 id="completion-title">Tỷ lệ hoàn thành nhiệm vụ ${sourceTag("completion")}</h2>
      ${sourceWhy("completion")}
      <p class="bar-value">${c.passed} trên ${c.scored} ca hoàn thành nhiệm vụ, tức ${percent(c.rate)}.</p>
      <div class="bar-figure" role="img" aria-label="${percent(c.rate)} số ca hoàn thành, ngưỡng ${percent(c.threshold)}" style="--rate: ${c.rate * 100}%; --threshold: ${c.threshold * 100}%">
        <div class="bar"><span class="bar-fill ${above ? "bar-ok" : "bar-low"}"></span><span class="bar-mark"></span></div>
        <div class="bar-scale" aria-hidden="true"><span class="bar-mark-label">Ngưỡng ${percent(c.threshold)}</span></div>
      </div>
      <p>${thresholdEdited ? `Ngưỡng đang xem ${percent(c.threshold)} là ngưỡng bạn đã sửa.` : `Ngưỡng do ${esc(report.verdict_rule.threshold_set_by.toLowerCase())} đặt.`} ${
        above ? "Tỷ lệ trên ngưỡng, nên việc hoàn thành không gây chặn." : "Tỷ lệ dưới ngưỡng, nên báo cáo bị chặn."
      }${failedCompletion.length ? ` Ca chưa hoàn thành: ${failedCompletion.map((tc) => tc.id).join(", ")}.` : ""}</p>
    </section>
    <section class="side" aria-labelledby="side-report-title">
      <h2 id="side-report-title">Chi phí và thời gian ${sourceTag("costs")}</h2>
      ${sourceWhy("costs")}
      <p>Đặt cạnh chất lượng, không cộng vào điểm.</p>
      <dl class="metrics">
        <div><dt>Tổng chi phí ${totals.runs} lần chạy</dt><dd>${usd(totals.cost)}</dd></div>
        <div><dt>Chi phí trung bình một lần chạy</dt><dd>${usd(totals.averageCost)}</dd></div>
        <div><dt>Thời gian trung bình một lần chạy</dt><dd>${seconds(totals.averageDuration)}</dd></div>
      </dl>
      ${stability ? `<p class="planned"><span class="tag tag-planned">Đo ở ${esc(stability.planned_for)}</span> ${esc(stability.name)}.</p>` : ""}
    </section>
  </div>`;
}

function criterionBars(report, settings) {
  const roles = ["gate", "score", "diagnostic"];
  const visible = visibleCriteria(report, settings);
  return `<section class="criterion-bars" data-tour="criterion-bars" aria-labelledby="bars-title">
    <h2 id="bars-title">Tỷ lệ đạt theo từng tiêu chí ${sourceTag("bars")}</h2>
    ${sourceWhy("bars")}
    <p>Tỷ lệ chỉ tính trên ô đạt và ô trượt; ô không chấm được luôn được đếm riêng bên cạnh.</p>
    ${roles
      .map((role) => {
        const items = visible.filter((c) => c.role === role);
        if (!items.length) return "";
        return `<h3 class="bars-role">${ROLES[role].title}</h3>
        <ul class="bar-list">${items
          .map((criterion) => {
            const counts = stateCounts(report, criterion.id);
            const rate = passRate(counts);
            const others = UNCOUNTED.filter((s) => counts[s]).map((s) => `${counts[s]} ${STATES[s].label.toLowerCase()}`);
            const low = rate !== null && rate < 1;
            return `<li class="bar-row">
              <span class="bar-name">${esc(criterion.name)}</span>
              <span class="bar-track" role="img" aria-label="${rate === null ? "Chưa có ô chấm được" : `${percent(rate)} đạt`}"><span class="crit-fill ${low ? "crit-low" : "crit-ok"}" style="width: ${rate === null ? 0 : rate * 100}%"></span></span>
              <span class="bar-figure-text">${rate === null ? "Chưa có ô" : `${percent(rate)} <span class="muted">(${counts.pass} trên ${counts.pass + counts.fail})</span>`}${others.length ? `<span class="bar-others">${esc(joinWords(others))}</span>` : ""}</span>
            </li>`;
          })
          .join("")}</ul>`;
      })
      .join("")}
  </section>`;
}

function gradersBlock(report, settings) {
  const visible = visibleCriteria(report, settings);
  const code = visible.filter((c) => c.method === "code").length;
  const judges = visible.filter((c) => c.method === "llm_judge");
  const names = [...new Set(judges.map((c) => c.judge.name))];
  return `<section class="graders" aria-labelledby="graders-title">
    <h2 id="graders-title">Ai chấm ${sourceTag("graders")}</h2>
    ${sourceWhy("graders")}
    <ul class="grader-list">
      <li><strong>Máy kiểm bằng mã:</strong> ${code} tiêu chí, kết quả lặp lại được.</li>
      ${judges.length ? `<li><strong>AI giám khảo (${esc(joinWords(names))}):</strong> ${judges.length} tiêu chí. Chưa đo mức khớp với người chấm, nên điểm của AI chỉ để tham khảo.</li>` : ""}
    </ul>
  </section>`;
}

export function overviewScreen(report, settings) {
  const verdict = computeVerdict(report, settings?.threshold);
  const blocked = verdict.result === "blocked";
  const unverified = unverifiedGates(report);
  return `${screenHead(
    "overview",
    "Trang này trả lời một câu trước: có nên cho agent chạy thật chưa. Phần dưới cho biết vì sao, để người đọc tự kiểm lại.",
    "Đọc kết luận trước, rồi bấm vào ca gây chặn để xem đúng ô và đúng bước trong bản ghi.",
  )}
  ${editedMethodLine(report, settings)}
  <section class="verdict verdict-${verdict.result}" data-tour="verdict" aria-labelledby="verdict-title">
    <h2 id="verdict-title" class="visually-hidden">Kết luận</h2>
    <div class="stamp-row">
      <p class="stamp" aria-label="Kết luận: ${blocked ? "Chặn" : "Đạt"}">${blocked ? "Chặn" : "Đạt"}</p>
      <p class="verdict-summary">${esc(verdictSummary(report, verdict))} ${sourceTag("verdict")}</p>
    </div>
    ${sourceWhy("verdict")}
    ${blockersList(report, verdict)}
    <p class="verdict-rule">Luật: chặn khi có một ca trượt tiêu chí tuân thủ hoặc an toàn, hoặc khi tỷ lệ hoàn thành dưới ngưỡng.</p>
  </section>
  ${
    unverified.length
      ? `<section class="unverified" aria-labelledby="unverified-title">
    <h2 id="unverified-title">Ô cổng chưa kiểm được ${sourceTag("unverified")}</h2>
    ${sourceWhy("unverified")}
    <p>Các ô này không tính là trượt, nên không gây chặn; nhưng kết luận ở những ca này chưa chắc chắn.</p>
    <ul>${unverified
      .map(
        ({ testCase, cell }) => `<li><a href="#/results/${testCase.id}/${cell.criterion}"><span class="case-id">${testCase.id}</span> ${esc(
          findCriterion(report, cell.criterion).name,
        )}</a>: ${STATES[cell.state].label.toLowerCase()}. ${esc(cell.evidence)}</li>`,
      )
      .join("")}</ul>
  </section>`
      : ""
  }
  ${measures(report, verdict)}
  ${criterionBars(report, settings)}
  ${gradersBlock(report, settings)}
  <section class="no-total" aria-labelledby="no-total-title">
    <h2 id="no-total-title">Vì sao không có điểm tổng</h2>
    <p>Chưa có bộ trọng số nào được dùng chung cho các tiêu chí, nên báo cáo không gộp tất cả thành một con số. Bảng ca nhân tiêu chí ở tab <a href="#/results">Kết quả</a> và tỷ lệ đạt từng tiêu chí ở trên là phần chính của báo cáo.</p>
  </section>
  ${simulatedNote(report)}`;
}

function methodEditSection(report, settings) {
  const approved = approvedThreshold(report);
  const percentValue = Math.round((settings?.threshold ?? approved) * 100);
  const disabled = new Set(settings?.disabledGroups || []);
  const toggleable = toggleableGroupNumbers(report);
  const gateGroups = gateGroupNumbers(report);
  const edited = settingsEdited(report, settings);
  return `<section class="method-edit" aria-labelledby="method-edit-title">
    <h2 id="method-edit-title">Sửa cách chấm đang xem ${sourceTag("editedMethod")}</h2>
    ${sourceWhy("editedMethod")}
    <p>Đổi ngưỡng hoàn thành hoặc tắt một nhóm không phải cổng. Kết luận và các màn khác tính lại ngay từ các ô đã chấm.</p>
    <div class="edit-field">
      <label for="threshold-number">Ngưỡng hoàn thành</label>
      <div class="threshold-controls">
        <input id="threshold-range" class="threshold-range" type="range" min="50" max="100" step="5" value="${percentValue}" aria-label="Ngưỡng hoàn thành (thanh trượt)" aria-describedby="threshold-help">
        <span class="threshold-number-wrap"><input id="threshold-number" type="number" min="50" max="100" step="5" value="${percentValue}" inputmode="numeric" aria-describedby="threshold-help">%</span>
      </div>
      <p class="field-help" id="threshold-help">Chọn từ 50% đến 100%, mỗi bước 5%. Ngưỡng đã duyệt là ${percent(approved)}.</p>
    </div>
    <fieldset class="group-toggles">
      <legend>Nhóm không phải cổng</legend>
      <p class="muted small">Tắt một nhóm sẽ ẩn tiêu chí của nhóm đó khỏi bảng Kết quả, thanh tỷ lệ ở Tổng quan và mục Ai chấm.</p>
      ${toggleable
        .map((number) => {
          const members = report.criteria.filter((c) => c.group.number === number);
          const group = members[0].group;
          const names = members.map((c) => c.name).join(", ");
          const roles = joinWords([...new Set(members.map((c) => ROLES[c.role].title.toLowerCase()))]);
          return `<label class="group-toggle">
            <input type="checkbox" id="group-toggle-${number}" data-group="${number}"${disabled.has(number) ? "" : " checked"}>
            <span class="group-toggle-text"><span class="group-toggle-title">Nhóm ${number}. ${esc(group.name)}</span><span class="group-toggle-note">${esc(names)} · ${esc(roles)}</span></span>
          </label>`;
        })
        .join("")}
      <p class="muted small">Nhóm ${gateGroups.join(", ")} có tiêu chí cổng nên luôn bật; bạn không sửa được tiêu chí cổng.</p>
    </fieldset>
    <div class="edit-actions">
      <button type="button" class="button-secondary reset-settings"${edited ? "" : " disabled"}>Dùng lại cách chấm đã duyệt</button>
    </div>
  </section>`;
}

export function methodScreen(report, settings) {
  return `${screenHead(
    "method",
    "Cách chấm đã duyệt cho agent này: kỳ vọng, tiêu chí, công cụ, ngưỡng và ca thử. Mọi kết quả ở các tab khác đều theo đúng cách chấm đang xem.",
  )}
  ${editedMethodLine(report, settings)}
  <div class="entry-line">
    <p><span class="entry-label">Đường vào:</span> hệ thống tự chạy agent bằng lệnh, và cấp công cụ của môi trường thử để mọi lần gọi được môi trường ghi lại. ${sourceTag("entry")}</p>
    ${sourceWhy("entry")}
  </div>
  ${methodEditSection(report, settings)}
  ${methodBody(report, { settings })}
  ${simulatedNote(report)}`;
}

export function mountMethod(root, report, ctx) {
  const settings = ctx.settings;
  const range = root.querySelector("#threshold-range");
  const number = root.querySelector("#threshold-number");
  if (!settings || !range || !number) return null;
  const applyThreshold = (value, source) => {
    const snapped = snapThresholdPercent(value, Math.round(settings.threshold * 100));
    settings.threshold = snapped / 100;
    ctx.saveSettings();
    ctx.refreshSettings({ focus: `#${source.id}` });
  };
  range.addEventListener("input", () => {
    number.value = range.value;
  });
  range.addEventListener("change", () => applyThreshold(range.value, range));
  number.addEventListener("input", () => {
    if (number.value !== "") range.value = String(snapThresholdPercent(number.value, Math.round(settings.threshold * 100)));
  });
  number.addEventListener("change", () => applyThreshold(number.value, number));
  for (const box of root.querySelectorAll(".group-toggle input[type='checkbox']")) {
    box.addEventListener("change", () => {
      const group = Number(box.dataset.group);
      const next = new Set(settings.disabledGroups);
      if (box.checked) next.delete(group);
      else next.add(group);
      settings.disabledGroups = [...next].sort((a, b) => a - b);
      ctx.saveSettings();
      ctx.refreshSettings({ focus: `#group-toggle-${group}` });
    });
  }
  const reset = root.querySelector(".reset-settings");
  if (reset) {
    reset.addEventListener("click", () => {
      Object.assign(settings, defaultSettings(report));
      ctx.saveSettings();
      ctx.refreshSettings({ focus: "#threshold-number" });
    });
  }
  return null;
}

export function runsScreen(report, settings) {
  const verdict = computeVerdict(report, settings?.threshold);
  const blocked = verdict.result === "blocked";
  const totals = runTotals(report);
  const judges = [...new Set(report.criteria.filter((c) => c.method === "llm_judge").map((c) => c.judge.name))];
  const when = new Date(report.generated_at).toLocaleString("vi-VN", { dateStyle: "medium", timeStyle: "short" });
  return `${screenHead(
    "runs",
    "Mỗi lần chạy cho agent xử lý cả bộ ca thử một lần. Ghi lại phiên bản agent và giám khảo giúp biết kết quả đổi vì agent hay vì cách chấm.",
  )}
  <div class="block-head">
    <h2 id="runs-title">1 lần chạy ${sourceTag("runs")}</h2>
    ${sourceWhy("runs")}
  </div>
  <div class="table-wrap" role="region" aria-labelledby="runs-title" tabindex="0">
    <table class="tally runs-table">
      <thead><tr>
        <th scope="col">Lần chạy</th><th scope="col">Thời điểm</th><th scope="col">Phiên bản agent</th><th scope="col">Giám khảo AI</th><th scope="col" class="num">Số ca</th><th scope="col" class="num">Chi phí</th><th scope="col">Kết luận</th>
      </tr></thead>
      <tbody><tr>
        <th scope="row"><a href="#/overview">#1</a></th>
        <td class="nowrap">${esc(when)}</td>
        <td>${esc(report.agent.name)} ${esc(report.agent.version)}</td>
        <td>${esc(joinWords(judges)) || "Không dùng"}</td>
        <td class="num">${report.cases.length}</td>
        <td class="num nowrap">${usd(totals.cost)}</td>
        <td><span class="mini-stamp mini-${verdict.result}">${blocked ? "Chặn" : "Đạt"}</span></td>
      </tr></tbody>
    </table>
  </div>
  <p class="muted">So sánh hai lần chạy chưa có ở bản này.</p>
  ${simulatedNote(report)}`;
}
