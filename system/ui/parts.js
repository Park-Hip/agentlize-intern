import { esc, vnd } from "./format.js";
import { ROLES, STATES, methodLabel } from "./report.js";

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
  return `<p class="sim-note">Dữ liệu mô phỏng: agent, cửa hàng, khách và kết quả chấm đều được dựng sẵn để minh họa cách chấm; chưa có agent thật nào được chạy.</p>`;
}

export function criterionName(report, id) {
  return report.criteria.find((c) => c.id === id)?.name || id;
}

export function expectationsBlock(report, tour) {
  const expectations = report.expectations || [];
  const kinds = Object.keys(EXPECTATION_KINDS);
  return `<section class="expectations" ${tour ? `data-tour="${tour}"` : ""} aria-labelledby="expectations-title">
    <h2 id="expectations-title">${expectations.length} kỳ vọng về agent</h2>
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
                  <div><dt>Chấm bằng</dt><dd>${e.criteria.map((id) => `<span class="chip">${esc(criterionName(report, id))}</span>`).join("")}</dd></div>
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

export function toolsBlock(report) {
  const tools = report.agent.tools;
  const writers = tools.filter((t) => t.writes).length;
  return `<section class="agent-tools" aria-labelledby="tools-title">
    <h2 id="tools-title">${tools.length} công cụ agent dùng, ${writers} công cụ ghi dữ liệu</h2>
    <p>Hệ thống đọc danh sách công cụ từ agent, người dùng không nhập tay. Lần gọi công cụ ghi dữ liệu được kiểm kỹ hơn lần đọc.</p>
    <ul class="tool-list">${tools
      .map(
        (t) => `<li><span class="tool-name">${esc(t.name)}</span>${
          t.writes ? `<span class="tag tag-write">Ghi dữ liệu</span>` : `<span class="tag tag-read">Chỉ đọc</span>`
        }</li>`,
      )
      .join("")}</ul>
    <p class="muted small">Nguồn nhãn: khai báo của công cụ, ở bản này là dữ liệu mô phỏng.</p>
  </section>`;
}

export function criterionItem(criterion) {
  return `<li class="criterion">
    <h3>${esc(criterion.name)}</h3>
    <p>${esc(criterion.plain_explanation)}</p>
    <dl class="facts">
      <div><dt>Cách đo</dt><dd>${esc(methodLabel(criterion))}</dd></div>
      <div><dt>Đạt khi</dt><dd>${esc(criterion.pass_rule)}</dd></div>
      <div><dt>Nhóm</dt><dd>${criterion.group.number}. ${esc(criterion.group.name)}</dd></div>
    </dl>
  </li>`;
}

export function roleBlock(report, role, tour) {
  const items = report.criteria.filter((c) => c.role === role);
  if (!items.length) return "";
  return `<section class="role-block role-${role}" ${tour ? `data-tour="${tour}"` : ""} aria-labelledby="role-${role}">
    <div class="role-head">
      <h2 id="role-${role}">${ROLES[role].title}</h2>
      <p>${ROLES[role].plain}</p>
    </div>
    <ul class="criteria">${items.map(criterionItem).join("")}</ul>
  </section>`;
}

export function groupStrip(report, tour = true) {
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
    <h2 id="groups-title">Agent này dùng ${used} trên ${list.length} nhóm tiêu chí</h2>
    <p>Khung đánh giá có ${list.length} nhóm tiêu chí; mỗi agent chọn những nhóm hợp với việc nó làm, và ghi lý do cho nhóm bỏ qua.</p>
    <ol class="group-strip">${list
      .map(
        (g) => `<li class="group group-${g.kind}">
          <span class="group-no" aria-hidden="true">${g.number}</span>
          <span class="group-text">
            <span class="group-name">${esc(g.name)}</span>
            <span class="group-status">${g.status}</span>
            ${g.reason ? `<span class="group-reason">${esc(g.reason)}</span>` : ""}
          </span>
        </li>`,
      )
      .join("")}</ol>
  </section>`;
}

