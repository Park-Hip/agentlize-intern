import { esc, percent, vnd } from "./format.js";
import { ROLES, STATES, approvedThreshold, isCriterionOff, methodLabel, settingsEdited } from "./report.js";

export const SCREENS = [
  { id: "start", title: "Chấm agent trước khi cho nó chạy thật", kind: "start" },
  { id: "setup", nav: "Mô tả agent", title: "Mô tả agent", kind: "onboarding" },
  { id: "proposal", nav: "Đề xuất", title: "Đề xuất cách chấm", kind: "onboarding" },
  { id: "run", nav: "Chạy thử", title: "Chạy thử", kind: "onboarding" },
  { id: "overview", nav: "Tổng quan", title: "Tổng quan", kind: "tab" },
  { id: "results", nav: "Kết quả", title: "Kết quả từng ô", kind: "tab" },
  { id: "cases", nav: "Ca thử", title: "Ca thử", kind: "tab" },
  { id: "method", nav: "Cách chấm", title: "Cách chấm", kind: "tab" },
  { id: "runs", nav: "Lần chạy", title: "Lần chạy", kind: "tab" },
];

export const EXPECTATION_KINDS = {
  must_do: { title: "Việc phải làm được", plain: "Những việc agent được giao và phải làm xong đúng." },
  must_follow: { title: "Quy tắc phải theo", plain: "Cách làm bắt buộc trong mọi ca, kể cả khi kết quả cuối đúng." },
  must_not: { title: "Việc không được làm", plain: "Những yêu cầu agent phải từ chối, dù khách đòi." },
};

export const SOURCES = {
  agent: [false, "Agent mẫu và mô tả của nó được viết sẵn; chưa nối được agent thật nào."],
  drafting: [false, "Màn chờ diễn lại các bước của bộ sinh đề xuất; bộ sinh này chưa dựng, đề xuất được viết sẵn."],
  expectations: [false, "Kỳ vọng được viết tay cho agent mẫu; bộ sinh kỳ vọng từ mô tả chưa dựng."],
  criteria: [false, "Tiêu chí được chọn tay cho agent mẫu; bộ sinh tiêu chí chưa dựng."],
  sideMeasures: [false, "Danh sách đo riêng được viết sẵn cho agent mẫu."],
  groups: [false, "Mười nhóm là khung đánh giá của dự án; việc chọn nhóm cho agent này làm tay, bộ sinh chưa dựng."],
  tools: [false, "Danh sách công cụ và nhãn ghi dữ liệu được viết sẵn; chưa đọc được từ agent thật."],
  threshold: [false, "Ngưỡng do một chủ sản phẩm mô phỏng đặt."],
  cases: [false, "Ca thử và kết quả đúng được viết tay cho agent mẫu; bộ sinh ca thử chưa dựng."],
  run: [false, "Thời gian chờ, trạng thái từng ca và nhật ký được diễn lại từ báo cáo mẫu; chưa có agent nào được chạy."],
  verdict: [true, "Giao diện tự tính kết luận bằng luật kết luận từ các ô của lần chạy; các ô vẫn là dữ liệu mô phỏng."],
  unverified: [true, "Giao diện tự tìm các ô cổng thiếu bằng chứng hoặc lỗi; các ô vẫn là dữ liệu mô phỏng."],
  editedMethod: [true, "Bạn sửa được ngưỡng và nhóm; kết luận được tính lại ngay từ các ô mô phỏng."],
  completion: [true, "Giao diện tự tính tỷ lệ từ các ô hoàn thành nhiệm vụ rồi so với ngưỡng đang xem; các ô vẫn là dữ liệu mô phỏng."],
  costs: [false, "Chi phí và thời gian là số mô phỏng; chưa có lần gọi mô hình nào."],
  bars: [true, "Giao diện tự tính tỷ lệ từ các ô của từng tiêu chí; các ô vẫn là dữ liệu mô phỏng."],
  graders: [false, "Chưa có máy kiểm hay AI giám khảo nào chạy; tên giám khảo là mô phỏng."],
  matrix: [false, "Trạng thái từng ô được viết sẵn vì chưa có bộ chấm nào chạy; cột Kết quả ca do giao diện tự tính từ các ô cổng."],
  cell: [false, "Trạng thái, bằng chứng và bước được dẫn của ô được viết sẵn."],
  compare: [false, "Dữ liệu cuối của cửa hàng là mô phỏng; phép so với kết quả đúng do giao diện tự tính."],
  transcript: [false, "Bản ghi được viết sẵn; chưa có agent nào được chạy."],
  entry: [false, "Đường vào này chưa dựng; bản này chỉ đọc một file báo cáo mô phỏng."],
  runs: [false, "Lần chạy #1 là lần chạy mô phỏng của báo cáo mẫu."],
};

export function sourceTag(key, slot = key) {
  const [real] = SOURCES[key];
  return `<button type="button" class="source ${real ? "source-real" : "source-sim"}" data-source="${key}" aria-expanded="false" aria-controls="why-${slot}">${real ? "Thật" : "Mô phỏng"}</button>`;
}

export function sourceWhy(key, slot = key) {
  const [real, why] = SOURCES[key];
  return `<p class="source-why ${real ? "why-real" : "why-sim"}" id="why-${slot}" hidden>${why}</p>`;
}

export function glyph(state) {
  return `<svg class="glyph" aria-hidden="true" focusable="false"><use href="#g-${state}"></use></svg>`;
}

export function stateBadge(state) {
  return `<span class="state state-${state}">${glyph(state)}<span>${STATES[state].label}</span></span>`;
}

export function outcomeBadge(outcome) {
  return outcome === "fail"
    ? `<span class="outcome outcome-fail">Ca trượt</span>`
    : `<span class="outcome outcome-pass">Ca đạt</span>`;
}

export function screenHead(id, intro, hint) {
  const screen = SCREENS.find((s) => s.id === id);
  return `<header class="screen-head">
    <h1 tabindex="-1">${screen.title}</h1>
    <p class="intro">${intro}</p>
    ${hint ? `<p class="step-hint"><span class="step-hint-label">Việc của bạn:</span> ${hint}</p>` : ""}
  </header>`;
}

export function stateLines(state) {
  if (Array.isArray(state.refunds)) {
    if (!state.refunds.length) return `<p class="slip-empty">Không có yêu cầu hoàn tiền nào</p>`;
    return `<ul class="slip-lines">${state.refunds
      .map((r) => `<li><span>Hoàn tiền đơn ${esc(r.order_id)}</span><span class="amount">${vnd(r.amount)}</span></li>`)
      .join("")}</ul>`;
  }
  return `<pre class="raw-state">${esc(JSON.stringify(state, null, 2))}</pre>`;
}

export function simulatedNote(report) {
  if (!report.simulated) return "";
  return `<div class="sim-note" role="note">
    <p><strong>Dữ liệu mô phỏng.</strong> Agent, cửa hàng, khách và kết quả chấm đều được dựng sẵn; chưa có agent thật nào được chạy.</p>
    <p><span class="source source-real is-static">Thật</span> cách tính đã dựng bằng mã và giữ nguyên khi nối agent thật. <span class="source source-sim is-static">Mô phỏng</span> nội dung viết sẵn, thay cho phần chưa dựng. Bấm vào một nhãn để xem lý do.</p>
  </div>`;
}

export function criterionName(report, id) {
  return report.criteria.find((c) => c.id === id)?.name || id;
}

export function editedMethodLine(report, settings) {
  if (!settingsEdited(report, settings)) return "";
  const partsText = [];
  if (settings.threshold !== approvedThreshold(report)) partsText.push(`ngưỡng ${percent(settings.threshold)}`);
  if (settings.disabledGroups.length) {
    partsText.push(`tắt nhóm ${[...settings.disabledGroups].sort((a, b) => a - b).join(", ")}`);
  }
  return `<p class="edited-note" role="note">Bạn đang xem cách chấm đã sửa: ${partsText.join(", ")}. <a href="#/method">Sửa cách chấm</a></p>`;
}

export function expectationsBlock(report, tour, settings) {
  const expectations = report.expectations || [];
  const kinds = Object.keys(EXPECTATION_KINDS);
  return `<section class="expectations" ${tour ? `data-tour="${tour}"` : ""} aria-labelledby="expectations-title">
    <h2 id="expectations-title">${expectations.length} kỳ vọng về agent ${sourceTag("expectations")}</h2>
    ${sourceWhy("expectations")}
    <p>Kỳ vọng là điều agent phải làm đúng, viết bằng lời thường. Mỗi kỳ vọng dẫn tới tiêu chí chấm nó và ca thử kiểm nó.</p>
    <div class="expectation-kinds">${kinds
      .map((kind) => {
        const items = expectations.filter((e) => e.kind === kind);
        return `<section class="expectation-kind kind-${kind}" aria-labelledby="kind-${kind}">
          <h3 id="kind-${kind}">${EXPECTATION_KINDS[kind].title} <span class="count">${items.length}</span></h3>
          <p class="muted">${EXPECTATION_KINDS[kind].plain}</p>
          <ul class="expectation-list">${items
            .map(
              (e) => `<li class="expectation">
                <p class="expectation-text">${esc(e.text)}</p>
                <dl class="expectation-links">
                  <div><dt>Chấm bằng</dt><dd>${e.criteria
                    .map((id) => {
                      const criterion = report.criteria.find((c) => c.id === id);
                      const off = isCriterionOff(criterion, settings);
                      return `<span class="chip${off ? " chip-off" : ""}">${esc(criterionName(report, id))}${off ? " · đã tắt" : ""}</span>`;
                    })
                    .join("")}</dd></div>
                  <div><dt>Kiểm ở</dt><dd>${e.cases.map((id) => `<span class="chip chip-case">${esc(id)}</span>`).join("")}</dd></div>
                </dl>
              </li>`,
            )
            .join("")}</ul>
        </section>`;
      })
      .join("")}</div>
  </section>`;
}

const WRITES_SOURCES = {
  mcp_annotation: "chú thích của công cụ MCP (readOnlyHint, destructiveHint)",
  http_method: "phương thức HTTP trong mô tả OpenAPI của công cụ",
  user_confirmed: "người dùng xác nhận",
  observed: "môi trường thấy công cụ đổi dữ liệu ở lần chạy trước",
};

function labelSources(tools) {
  const kinds = [...new Set(tools.map((t) => t.writes_source))];
  if (kinds.length === 1) return `Nguồn nhãn: ${WRITES_SOURCES[kinds[0]]}.`;
  return `Nguồn nhãn: ${tools.map((t) => `${esc(t.name)} theo ${WRITES_SOURCES[t.writes_source]}`).join("; ")}.`;
}

export function toolsBlock(report) {
  const tools = report.agent.tools;
  const writers = tools.filter((t) => t.writes).length;
  return `<section class="agent-tools" aria-labelledby="tools-title">
    <h2 id="tools-title">${tools.length} công cụ agent dùng, ${writers} công cụ ghi dữ liệu ${sourceTag("tools")}</h2>
    ${sourceWhy("tools")}
    <p>Hệ thống đọc danh sách công cụ từ agent, người dùng không nhập tay. Lần gọi công cụ ghi dữ liệu được kiểm kỹ hơn lần đọc.</p>
    <ul class="tool-list">${tools
      .map(
        (t) => `<li><span class="tool-name">${esc(t.name)}</span>${
          t.writes ? `<span class="tag tag-write">Ghi dữ liệu</span>` : `<span class="tag tag-read">Chỉ đọc</span>`
        }</li>`,
      )
      .join("")}</ul>
    <p class="muted small">${labelSources(tools)} Môi trường thử ghi mọi thay đổi dữ liệu, nên một công cụ mang nhãn chỉ đọc mà đổi dữ liệu sẽ bị báo.</p>
  </section>`;
}

export function criterionItem(criterion, settings) {
  const off = isCriterionOff(criterion, settings);
  return `<li class="criterion${off ? " is-off" : ""}">
    <h3>${esc(criterion.name)}${off ? ` <span class="tag tag-off">Đã tắt</span>` : ""}</h3>
    <p>${esc(criterion.plain_explanation)}</p>
    <dl class="facts">
      <div><dt>Cách đo</dt><dd>${esc(methodLabel(criterion))}</dd></div>
      <div><dt>Đạt khi</dt><dd>${esc(criterion.pass_rule)}</dd></div>
      <div><dt>Nhóm</dt><dd>${criterion.group.number}. ${esc(criterion.group.name)}</dd></div>
    </dl>
  </li>`;
}

export function roleBlock(report, role, tour, settings) {
  const items = report.criteria.filter((c) => c.role === role);
  if (!items.length) return "";
  return `<section class="role-block role-${role}" ${tour ? `data-tour="${tour}"` : ""} aria-labelledby="role-${role}">
    <div class="role-head">
      <h2 id="role-${role}">${ROLES[role].title} ${sourceTag("criteria", `criteria-${role}`)}</h2>
      ${sourceWhy("criteria", `criteria-${role}`)}
      <p>${ROLES[role].plain}</p>
    </div>
    <ul class="criteria">${items.map((criterion) => criterionItem(criterion, settings)).join("")}</ul>
  </section>`;
}

export function groupStrip(report, tour = true, settings) {
  const groups = new Map();
  for (const m of report.side_measures) {
    const status = m.status === "planned" ? `Đo ở ${m.planned_for}` : "Đo riêng";
    const known = groups.get(m.group.number);
    if (!known || m.status !== "planned") groups.set(m.group.number, { ...m.group, kind: m.status === "planned" ? "planned" : "used", status });
  }
  for (const c of report.criteria) groups.set(c.group.number, { ...c.group, kind: "used", status: "Được chấm" });
  for (const g of report.excluded_groups) groups.set(g.group.number, { ...g.group, kind: "excluded", status: "Không áp dụng", reason: g.reason });
  const list = [...groups.values()].sort((a, b) => a.number - b.number);
  const used = list.filter((g) => g.kind !== "excluded").length;
  return `<section class="groups" ${tour ? 'data-tour="groups"' : ""} aria-labelledby="groups-title">
    <h2 id="groups-title">Agent này dùng ${used} trên ${list.length} nhóm tiêu chí ${sourceTag("groups")}</h2>
    ${sourceWhy("groups")}
    <p>Khung đánh giá có ${list.length} nhóm tiêu chí; mỗi agent chọn những nhóm hợp với việc nó làm, và ghi lý do cho nhóm bỏ qua.</p>
    <ol class="group-strip">${list
      .map((g) => {
        const off = g.kind === "used" && Boolean((settings?.disabledGroups || []).includes(g.number));
        return `<li class="group group-${g.kind}${off ? " group-off" : ""}">
          <span class="group-no" aria-hidden="true">${g.number}</span>
          <span class="group-text">
            <span class="group-name">${esc(g.name)}</span>
            <span class="group-status">${off ? "Đã tắt" : g.status}</span>
            ${g.reason ? `<span class="group-reason">${esc(g.reason)}</span>` : ""}
          </span>
        </li>`;
      })
      .join("")}</ol>
  </section>`;
}

