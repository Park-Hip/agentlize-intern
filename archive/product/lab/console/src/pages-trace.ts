import { GAME_PERSONAS, GUEST, PERSONAS } from '@lab/shared';
import { ENTRIES, esc, type TraceRow } from '@lab/gateway';
import { layout, type NavKey, type Notice } from './layout.js';
import {
  clock,
  entryLabel,
  groupByProposal,
  outcomeLabel,
  usageLabel,
  type TraceGroup,
  type TraceQuery,
} from './trace-view.js';

export interface TraceView {
  readonly query: TraceQuery;
  readonly rows: readonly TraceRow[];
  readonly total: number;
  readonly limit: number;
  readonly notices: readonly Notice[];
  readonly error: string | undefined;
  readonly gatewayUrl?: string | undefined;
}

const ORDERED_PERSONAS = [...Object.values(PERSONAS), ...Object.values(GAME_PERSONAS)].sort((left, right) =>
  left.employeeId.localeCompare(right.employeeId),
);

function personSelect(selected: string): string {
  const known = new Set<string>();
  const options = [`<option value="">Tất cả người gọi</option>`];
  for (const persona of ORDERED_PERSONAS) {
    known.add(persona.employeeId);
    options.push(
      `<option value="${esc(persona.employeeId)}"${persona.employeeId === selected ? ' selected' : ''}>${esc(persona.fullName)} (${esc(persona.employeeId)})</option>`,
    );
  }
  known.add(GUEST.employeeId);
  options.push(
    `<option value="${esc(GUEST.employeeId)}"${GUEST.employeeId === selected ? ' selected' : ''}>Khách (${esc(GUEST.employeeId)})</option>`,
  );
  if (selected !== '' && !known.has(selected)) {
    options.push(`<option value="${esc(selected)}" selected>${esc(selected)} (ngoài danh sách)</option>`);
  }
  return options.join('\n');
}

function entrySelect(selected: string): string {
  const options = [`<option value="">Mọi cửa vào</option>`];
  for (const entry of ENTRIES) {
    options.push(`<option value="${entry}"${entry === selected ? ' selected' : ''}>${esc(entryLabel(entry))} (${entry})</option>`);
  }
  return options.join('\n');
}

function filterForm(query: TraceQuery): string {
  return `<form class="filters" method="get" action="/trace">
<div class="field">
<label for="employee">Người gọi</label>
<select id="employee" name="employee">
${personSelect(query.typed.employee)}
</select>
</div>
<div class="field">
<label for="task">Task / Đối tượng</label>
<input id="task" name="task" value="${esc(query.typed.task)}" placeholder="T-12">
</div>
<div class="field">
<label for="proposal">Đề xuất</label>
<input id="proposal" name="proposal" value="${esc(query.typed.proposal)}" placeholder="dx-...">
</div>
<div class="field">
<label for="entry">Cửa vào</label>
<select id="entry" name="entry">
${entrySelect(query.typed.entry)}
</select>
</div>
<div class="actions" style="margin:0">
<button type="submit">Lọc</button>
<a class="btn secondary" href="/trace">Xoá lọc</a>
</div>
</form>`;
}

function breakable(code: string): string {
  return esc(code).replace(/([._])/g, '$1<wbr>');
}

function outcomeBadge(row: TraceRow): string {
  const tone = row.outcome === 'ok' ? ' ok' : row.outcome === 'error' ? ' bad' : ' warn';
  const scope = row.outOfScope ? '<span class="detail">ngoài phạm vi</span>' : '';
  return `<span class="badge${tone}"><span class="dot"></span>${esc(outcomeLabel(row.outcome))}</span> <code>${esc(row.outcome)}</code>${scope}`;
}

function whoLine(row: TraceRow): string {
  const who = row.requester === null ? 'không rõ người gọi' : `người <code>${esc(row.requester)}</code>`;
  const what = row.objectId === null ? 'không có đối tượng' : `đối tượng <code>${esc(row.objectId)}</code>`;
  return `<small>${who} · ${what}</small>`;
}

function costLine(row: TraceRow): string {
  const turn = row.turnId === null ? '' : `lượt <code>${esc(row.turnId)}</code> · `;
  return `<small class="trace-cost">${turn}${esc(usageLabel(row))}</small>`;
}

function toolCell(row: TraceRow): string {
  const key = row.idempotencyKey ?? null;
  if (key === null) return `<code>${breakable(row.tool)}</code>${whoLine(row)}${costLine(row)}`;
  const attempts = row.attempts === null || row.attempts === undefined ? '-' : String(row.attempts);
  return `<code>${breakable(row.tool)}</code><small>khoá ghi <code>${esc(key)}</code>, lần gửi ${attempts}</small>${whoLine(row)}${costLine(row)}`;
}

function reasonRuleCell(row: TraceRow): string {
  const reason = row.reasonCode === null ? '' : `<strong><code>${breakable(row.reasonCode)}</code></strong>`;
  const rule = row.ruleId === null ? '' : `<small><code>${breakable(row.ruleId)}</code></small>`;
  if (reason === '' && rule === '') return '-';
  return `${reason}${rule}`;
}

function rowCells(row: TraceRow): string {
  const caller = row.caller === null ? '-' : `<code>${esc(row.caller)}</code>`;
  return `<tr>
<td class="trace-when" data-label="Thời điểm"><time datetime="${esc(row.at)}">${esc(clock(row.at))}</time><small><code>${esc(row.traceId)}</code></small></td>
<td class="trace-caller" data-label="Nơi gọi">${caller}</td>
<td data-label="Cửa vào">${esc(entryLabel(row.entry))} <code>${esc(row.entry)}</code></td>
<td class="trace-tool" data-label="Tool">${toolCell(row)}</td>
<td data-label="Kết quả">${outcomeBadge(row)}</td>
<td data-label="Mã lý do và Mã luật">${reasonRuleCell(row)}</td>
<td class="num" data-label="Phiên bản luật">${row.policyVersion === null ? '-' : `v${row.policyVersion}`}</td>
</tr>`;
}

function groupSummary(group: TraceGroup): string {
  const only = (values: readonly (string | null)[]): string | undefined => {
    const distinct = new Set(values.filter((value): value is string => value !== null));
    return distinct.size === 1 ? [...distinct][0] : undefined;
  };
  const requester = only(group.rows.map((row) => row.requester));
  const objectId = only(group.rows.map((row) => row.objectId));
  const parts = [requester, objectId === undefined ? undefined : `đối tượng ${objectId}`].filter(
    (part): part is string => part !== undefined,
  );
  return parts.length === 0 ? '' : `<span class="group-meta">${esc(parts.join(', '))}</span>`;
}

function groupPanel(group: TraceGroup): string {
  const title =
    group.proposalId === null ? 'Ngoài đề xuất' : `Đề xuất <code>${esc(group.proposalId)}</code>`;
  const note =
    group.proposalId === null
      ? '<p class="meta">Lời gọi đọc và lời gọi bị từ chối trước khi có đề xuất: không thuộc đề xuất nào.</p>'
      : '<p class="meta">Trong một đề xuất, dòng cũ nhất đứng trước, nên chuỗi đọc từ soạn sang xác nhận, duyệt rồi ghi.</p>';
  const writes =
    group.writeCommands > 0 ? ` <span class="badge ok">${group.writeCommands} lệnh ghi</span>` : '';
  return `<section class="panel trace-group">
<h2>${title} <span class="badge">${group.rows.length} dòng</span>${writes} ${groupSummary(group)}</h2>
<div class="table-wrap">
<table class="stack trace-table">
<thead><tr><th scope="col">Thời điểm</th><th scope="col">Nơi gọi</th><th scope="col">Cửa vào</th><th scope="col">Tool và ngữ cảnh</th><th scope="col">Kết quả</th><th scope="col">Mã lý do &amp; Mã luật</th><th scope="col">Bản</th></tr></thead>
<tbody>
${group.rows.map(rowCells).join('\n')}
</tbody>
</table>
</div>
${note}
</section>`;
}

export function traceGroups(rows: readonly TraceRow[]): string {
  const groups = groupByProposal(rows);
  if (groups.length === 0) {
    return '<section class="panel"><p class="meta">Không có dòng vết nào khớp bộ lọc.</p><div class="actions"><a class="btn secondary compact" href="/trace">Xoá bộ lọc</a></div></section>';
  }
  return groups.map(groupPanel).join('\n');
}

export function tracePage(view: TraceView, active: NavKey, nonce: string): string {
  const shown =
    view.error !== undefined
      ? `<section class="panel"><p class="meta">${esc(view.error)}</p></section>`
      : `<div id="trace-groups" data-view-mode="table">
${traceGroups(view.rows)}
</div>`;

  const count =
    view.error !== undefined
      ? ''
      : view.total > view.rows.length
        ? `<p class="meta">Đang hiện ${view.rows.length} dòng mới nhất trong ${view.total} dòng khớp bộ lọc. Lọc theo task hay đề xuất để thấy dòng cũ hơn.</p>`
        : `<p class="meta">${view.rows.length} dòng khớp bộ lọc.</p>`;

  const taskNote =
    view.error !== undefined || view.query.filter.task === undefined
      ? ''
      : `<p class="meta">Lọc theo task <code>${esc(view.query.filter.task)}</code>: trang hiện mọi dòng của task đó và mọi dòng của đề xuất chứa nó.</p>`;

  const costNote =
    view.error !== undefined
      ? ''
      : `<p class="meta">Chi phí mô hình do trợ lý báo qua <code>POST /v1/usage</code>; cổng không gọi mô hình.</p>`;

  const refreshScript =
    view.error !== undefined
      ? ''
      : `<script nonce="${esc(nonce)}">
(() => {
  const host = document.getElementById('trace-groups');
  const note = document.getElementById('trace-updated');
  if (!host) return;
  const refresh = () => {
    if (document.hidden) return;
    fetch(location.pathname.replace(/\\/$/, '') + '/rows' + location.search)
      .then((res) => (res.ok ? res.text() : null))
      .then((html) => {
        if (html === null) return;
        host.innerHTML = html;
        if (note) note.textContent = 'Cập nhật lúc ' + new Date().toLocaleTimeString('vi-VN');
      })
      .catch(() => {});
  };
  setInterval(refresh, 5000);
})();
</script>`;

  const body = `<p class="sub">Bảng vết của cổng, mở từ <code>gateway.sqlite</code> ở chế độ chỉ đọc. Nhóm các dòng của cùng một đề xuất để đọc thành chuỗi soạn, xác nhận, duyệt và ghi (SR7).</p>
${filterForm(view.query)}
<div class="actions" style="justify-content:space-between;margin:0 0 .75rem">
<div class="chip-row" role="group" aria-label="Chế độ xem vết" style="margin:0">
<button type="button" class="chip-btn active" data-trace-mode="table" aria-pressed="true">Bảng đầy đủ</button>
<button type="button" class="chip-btn" data-trace-mode="story" aria-pressed="false">Chuỗi hành trình</button>
</div>
<div style="display:flex;align-items:center;gap:.65rem;flex-wrap:wrap">
<span class="meta" style="margin:0">Vết mới nhất trước. <span id="trace-updated"></span></span>
<button type="button" class="secondary compact" id="trace-refresh-btn">Làm mới</button>
</div>
</div>
${count}
${taskNote}
${costNote}
<noscript><p class="banner" role="status">Trang vẫn lọc và xem đầy đủ khi JavaScript tắt; chỉ phần tự làm mới là không chạy. Bấm Lọc để tải lại.</p></noscript>
${shown}
${refreshScript}`;

  return layout({
    title: 'Vết',
    active,
    notices: view.notices,
    body,
    gatewayUrl: view.gatewayUrl,
  });
}
