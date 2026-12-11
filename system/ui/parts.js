import { esc, vnd } from "./format.js";
import { ROLES, STATES, methodLabel } from "./report.js";

export const SCREENS = [
  { id: "setup", nav: "Mô tả agent", title: "Mô tả agent" },
  { id: "proposal", nav: "Đề xuất", title: "Đề xuất cách chấm" },
  { id: "run", nav: "Chạy chấm", title: "Chạy chấm" },
  { id: "cases", nav: "Ca thử", title: "Ca thử và lần chạy" },
  { id: "cells", nav: "Từng ô", title: "Kết quả từng ô" },
  { id: "report", nav: "Báo cáo", title: "Báo cáo" },
];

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

export function pager(id, { next = true } = {}) {
  const index = SCREENS.findIndex((s) => s.id === id);
  const prev = SCREENS[index - 1];
  const after = next ? SCREENS[index + 1] : null;
  return `<nav class="pager" aria-label="Chuyển bước">
    ${prev ? `<a class="pager-prev" href="#/${prev.id}">Quay lại: ${prev.title}</a>` : ""}
    ${after ? `<a class="pager-next" href="#/${after.id}">Tiếp theo: ${after.title}</a>` : ""}
  </nav>`;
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

export function groupStrip(report) {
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
  return `<section class="groups" data-tour="groups" aria-labelledby="groups-title">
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

