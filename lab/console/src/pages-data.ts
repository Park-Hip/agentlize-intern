import { DEPARTMENTS } from '@lab/shared';
import { esc } from '@lab/gateway';
import type { Employee, LeaveRequestRecord, TaskRecord } from './upstream.js';
import type { GameSnapshot } from './upstream-game.js';
import { employeeColumns, fieldText, statusLabel, type Paged } from './source-data.js';
import { layout, type NavKey, type Notice } from './layout.js';

export interface DataView {
  readonly department: string | undefined;
  readonly employees: readonly Employee[] | undefined;
  readonly tasks: readonly TaskRecord[] | undefined;
  readonly page: Paged<TaskRecord> | undefined;
  readonly leaves: readonly LeaveRequestRecord[] | undefined;
  readonly game?: GameSnapshot | undefined;
  readonly notices: readonly Notice[];
  readonly csrfToken: string | undefined;
  readonly actionCsrfToken?: string | undefined;
  readonly gatewayUrl?: string | undefined;
}

const PRIVATE_COLUMNS = new Set(['personal_phone', 'personal_email', 'home_address']);

function dataHref(department: string | undefined, page: number): string {
  const params = new URLSearchParams();
  if (department !== undefined) params.set('department', department);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query === '' ? '/data' : `/data?${query}`;
}

function departmentFilter(department: string | undefined): string {
  const options = [
    `<option value=""${department === undefined ? ' selected' : ''}>Cả hai phòng</option>`,
    ...DEPARTMENTS.map(
      (name) => `<option value="${esc(name)}"${department === name ? ' selected' : ''}>${esc(name)}</option>`,
    ),
  ].join('\n');
  return `<form class="filters" method="get" action="/data">
<div class="field">
<label for="department">Phòng (văn phòng)</label>
<select id="department" name="department">
${options}
</select>
</div>
<div class="actions" style="margin:0">
<button type="submit">Lọc</button>
<a class="btn secondary" href="/data">Xoá lọc</a>
</div>
</form>`;
}

function gamePanel(game: GameSnapshot | undefined, releaseCsrf: string | undefined): string {
  if (game === undefined) {
    return '<p class="meta">Chưa đọc được hệ thống game giả (cổng 8795). Kiểm tra dịch vụ <code>fake-game</code> và khoá dịch vụ.</p>';
  }
  const incRows = game.incidents
    .map(
      (incident) => `<tr>
<th scope="row"><code>${esc(incident.code)}</code></th>
<td data-label="Tên sự cố">${esc(incident.title)}${incident.mergedInto === null ? '' : ` <span class="badge lock">Gộp vào ${esc(incident.mergedInto)}</span>`}</td>
<td class="num" data-label="Mức chuẩn">${incident.standardDiamonds} kim cương</td>
<td class="num" data-label="Người ảnh hưởng">${incident.affectedCount}</td>
<td class="num" data-label="Thời điểm">${esc(incident.occurredAt)}</td>
</tr>`,
    )
    .join('\n');

  const grantRows =
    game.grants.length === 0
      ? '<p class="meta">Chưa có khoản kim cương nào trong hộp thư.</p>'
      : `<div class="table-wrap">
<table class="stack">
<thead><tr><th scope="col">Mã phát</th><th scope="col">Người chơi</th><th scope="col">Sự cố</th><th scope="col">Phiếu</th><th scope="col">Kim cương</th><th scope="col">Ghi chú</th><th scope="col">Phát lúc</th></tr></thead>
<tbody>
${game.grants
  .map(
    (grant) => `<tr>
<th scope="row"><code>${esc(grant.code)}</code></th>
<td data-label="Người chơi"><code>${esc(grant.player)}</code></td>
<td data-label="Sự cố"><code>${esc(grant.incident)}</code></td>
<td data-label="Phiếu"><code>${esc(grant.ticket)}</code></td>
<td class="num" data-label="Kim cương"><strong>${grant.diamonds}</strong></td>
<td data-label="Ghi chú">${esc(grant.note || '-')}</td>
<td class="num" data-label="Phát lúc">${esc(grant.grantedAt)}</td>
</tr>`,
  )
  .join('\n')}
</tbody>
</table>
</div>`;

  const releaseAction =
    game.gradingOpen || releaseCsrf === undefined
      ? `<span class="badge ok"><span class="dot"></span>10 phiếu kiểm thử đã mở (${game.tickets.filter((t) => t.batch === 'grading').length} phiếu)</span>`
      : `<form method="post" action="/data/game/release-grading" style="margin:0">
<input type="hidden" name="csrf" value="${esc(releaseCsrf)}">
<button type="submit" class="secondary compact">Mở 10 phiếu kiểm thử (T-3001..T-3010)</button>
</form>`;

  return `<h3>Sự cố đã ghi nhận (${game.incidents.length})</h3>
<div class="table-wrap">
<table class="stack">
<thead><tr><th scope="col">Mã</th><th scope="col">Tên sự cố</th><th scope="col">Mức chuẩn</th><th scope="col">Người ảnh hưởng</th><th scope="col">Xảy ra lúc</th></tr></thead>
<tbody>
${incRows}
</tbody>
</table>
</div>
<h3>Hộp thư kim cương đã phát (${game.grants.length} khoản)</h3>
${grantRows}
<div class="actions" style="justify-content:space-between">
<span class="meta" style="margin:0">Tổng phiếu hỗ trợ đang mở: <strong>${game.tickets.length}</strong> phiếu (demo: ${game.tickets.filter((t) => t.batch === 'demo').length}, preview: ${game.tickets.filter((t) => t.batch === 'preview').length}, grading: ${game.tickets.filter((t) => t.batch === 'grading').length}).</span>
${releaseAction}
</div>`;
}

function employeeTable(employees: readonly Employee[]): string {
  if (employees.length === 0) return '<p class="meta">Không có nhân viên nào khớp bộ lọc.</p>';

  const columns = employeeColumns(employees);
  const head = columns
    .map((key) => {
      const priv = PRIVATE_COLUMNS.has(key) ? '<span class="priv-tag">Riêng tư</span>' : '';
      return `<th scope="col"><code>${esc(key)}</code>${priv}</th>`;
    })
    .join('');
  const rows = employees
    .map((employee) => {
      const cells = columns
        .map((key) => {
          const narrow =
            key === 'department' || key === 'role' || key === 'work_email' || key === 'personal_phone';
          return `<td class="raw-cell${narrow ? ' nowrap' : ''}" data-label="${esc(key)}">${esc(fieldText(employee.fields[key]))}</td>`;
        })
        .join('');
      return `<tr>
<th scope="row"><code>${esc(employee.employeeId)}</code></th>
<td class="num" data-label="Phiên bản">${employee.version === undefined ? '-' : employee.version}</td>
${cells}
</tr>`;
    })
    .join('\n');

  return `<div class="table-wrap">
<table class="stack raw-table">
<thead><tr><th scope="col">Mã</th><th scope="col">Phiên bản</th>${head}</tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>
<p class="meta">${employees.length} nhân viên. Cột gắn nhãn Riêng tư bị cổng cắt khỏi câu trả lời AI tuỳ theo vai.</p>`;
}

function statusBadge(status: string): string {
  const tone = status === 'done' ? ' ok' : status === 'doing' ? ' warn' : '';
  return `<span class="badge${tone}">${esc(statusLabel(status))}</span> <code>${esc(status)}</code>`;
}

function taskTable(page: Paged<TaskRecord>): string {
  if (page.total === 0) return '<p class="meta">Không có task nào khớp bộ lọc.</p>';

  const rows = page.items
    .map(
      (task) => `<tr>
<th scope="row"><code>${esc(task.id)}</code></th>
<td class="raw-cell" data-label="Tiêu đề">${esc(task.title)}
<details><summary>Mô tả</summary><p>${esc(task.description)}</p></details>
</td>
<td data-label="Người phụ trách"><code>${esc(task.assignee)}</code></td>
<td data-label="Phòng">${esc(task.department)}</td>
<td data-label="Trạng thái">${statusBadge(task.status)}</td>
<td class="num" data-label="Hạn">${esc(task.due)}</td>
<td class="num" data-label="Phiên bản">${task.version}</td>
</tr>`,
    )
    .join('\n');

  return `<div class="table-wrap">
<table class="stack raw-table">
<thead><tr><th scope="col">Mã</th><th scope="col">Tiêu đề</th><th scope="col">Người phụ trách</th><th scope="col">Phòng</th><th scope="col">Trạng thái</th><th scope="col">Hạn</th><th scope="col">Phiên bản</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>`;
}

function pager(page: Paged<TaskRecord>, department: string | undefined): string {
  const links: string[] = [];
  for (let number = 1; number <= page.pages; number += 1) {
    links.push(
      number === page.page
        ? `<span aria-current="page">${number}</span>`
        : `<a href="${esc(dataHref(department, number))}">${number}</a>`,
    );
  }
  return `<nav class="pager" aria-label="Phân trang task">
${links.join('\n')}
<span class="count">Trang ${page.page}/${page.pages}, ${page.total} task.</span>
</nav>`;
}

const LEAVE_TYPE_LABELS: Readonly<Record<string, string>> = {
  annual: 'Phép năm',
  sick: 'Nghỉ ốm',
  personal: 'Việc riêng',
  unpaid: 'Không lương',
};

function leaveStatusBadge(status: string): string {
  const tone = status === 'approved' ? ' ok' : status === 'pending' ? ' warn' : status === 'rejected' ? ' bad' : '';
  const label =
    status === 'approved'
      ? 'Đã duyệt'
      : status === 'pending'
        ? 'Chờ quản lý duyệt'
        : status === 'rejected'
          ? 'Bị từ chối'
          : status;
  return `<span class="badge${tone}">${esc(label)}</span> <code>${esc(status)}</code>`;
}

function leaveTable(requests: readonly LeaveRequestRecord[]): string {
  if (requests.length === 0) {
    return '<p class="meta">Chưa có đơn nghỉ phép nào. Đơn sẽ hiện ở đây sau khi cổng tạo qua tool <code>propose_leave_request</code>.</p>';
  }

  const rows = requests
    .map(
      (request) => `<tr>
<th scope="row"><code>${esc(request.code)}</code>${request.requestKey === undefined ? '' : `<details><summary>Khoá tạo</summary><code>${esc(request.requestKey)}</code></details>`}</th>
<td data-label="Nhân viên"><code>${esc(request.employee)}</code></td>
<td data-label="Phòng">${esc(request.department)}</td>
<td data-label="Loại nghỉ">${esc(LEAVE_TYPE_LABELS[request.leaveType] ?? request.leaveType)} <code>${esc(request.leaveType)}</code></td>
<td class="num" data-label="Từ ngày">${esc(request.fromDate)}</td>
<td class="num" data-label="Đến ngày">${esc(request.toDate)}</td>
<td data-label="Trạng thái">${leaveStatusBadge(request.status)}</td>
<td class="raw-cell" data-label="Lý do và nội dung"><strong>Lý do:</strong> ${esc(request.reason)}${request.note === '' ? '' : `<br><strong>Nội dung:</strong> ${esc(request.note)}`}</td>
<td class="num" data-label="Tạo lúc">${esc(request.createdAt)}</td>
<td class="num" data-label="Quyết định lúc">${esc(request.decidedAt === '' ? '-' : request.decidedAt)}</td>
</tr>`,
    )
    .join('\n');

  return `<div class="table-wrap">
<table class="stack raw-table">
<thead><tr><th scope="col">Mã</th><th scope="col">Nhân viên</th><th scope="col">Phòng</th><th scope="col">Loại nghỉ</th><th scope="col">Từ ngày</th><th scope="col">Đến ngày</th><th scope="col">Trạng thái</th><th scope="col">Lý do và nội dung</th><th scope="col">Tạo lúc</th><th scope="col">Quyết định lúc</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>
<p class="meta">${requests.length} đơn. Hệ thống giả tự chuyển đơn đang chờ sang đã duyệt hoặc bị từ chối sau một khoảng cấu hình; tải lại trang để thấy trạng thái mới.</p>`;
}

function testHooksPanel(csrfToken: string, hasGame: boolean): string {
  const token = `<input type="hidden" name="csrf" value="${esc(csrfToken)}">`;
  const gameReset = hasGame
    ? `<form method="post" action="/data/game/reset">
${token}
<button type="submit" class="secondary">Đặt lại hệ thống game Rồng Lửa</button>
</form>
`
    : '';
  return `<section class="panel wide" data-source-panel="hooks">
<h2>Nút dùng cho phép thử</h2>
<p class="meta">Chỉ hiện khi <code>LAB_TEST_HOOKS=1</code>. Mỗi nút gọi đường <code>/admin/*</code> của hệ thống giả để đặt lại dữ liệu hoặc gây lỗi mất phản hồi.</p>
<div class="actions">
${gameReset}<form method="post" action="/data/directory/reset">
${token}
<button type="submit" class="secondary">Đặt lại danh bạ về dữ liệu gốc</button>
</form>
<form method="post" action="/data/tasks/reset">
${token}
<button type="submit" class="secondary">Đặt lại task về dữ liệu gốc</button>
</form>
<form method="post" action="/data/tasks/faults">
${token}
<button type="submit" class="danger">Gây lỗi mất phản hồi sau khi ghi</button>
</form>
</div>
</section>`;
}

export function dataPage(view: DataView, active: NavKey): string {
  const directory =
    view.employees === undefined
      ? '<p class="meta">Chưa đọc được danh bạ nên bảng nhân viên để trống.</p>'
      : employeeTable(view.employees);
  const tasks =
    view.tasks === undefined || view.page === undefined
      ? '<p class="meta">Chưa đọc được danh sách task nên bảng task để trống.</p>'
      : `${taskTable(view.page)}
${view.page.total === 0 ? '' : pager(view.page, view.department)}`;
  const leaves =
    view.leaves === undefined
      ? '<p class="meta">Chưa đọc được danh sách đơn nghỉ phép nên bảng đơn nghỉ phép để trống.</p>'
      : leaveTable(view.leaves);

  const body = `<p class="sub">Dữ liệu đúng như bốn hệ thống giả đang lưu, đọc bằng khoá dịch vụ. Trang này không có nút sửa bản ghi: mọi thay đổi nghiệp vụ đi qua cổng.</p>
<p class="operator-view"><strong>Góc nhìn người vận hành, AI không thấy thế này.</strong> AI chỉ thấy phần cổng trả về sau khi lọc trường và phạm vi phòng. Bảng ở đây để đối chiếu kết quả thực thi thật.</p>
<div class="chip-row" role="group" aria-label="Chọn nguồn dữ liệu">
<button type="button" class="chip-btn active" data-source-tab="all" aria-pressed="true">Tất cả (4 hệ thống)</button>
<button type="button" class="chip-btn" data-source-tab="game" aria-pressed="false">Hệ thống game Rồng Lửa</button>
<button type="button" class="chip-btn" data-source-tab="directory" aria-pressed="false">Danh bạ giả</button>
<button type="button" class="chip-btn" data-source-tab="tasks" aria-pressed="false">Task giả</button>
<button type="button" class="chip-btn" data-source-tab="leaves" aria-pressed="false">Đơn nghỉ phép giả</button>
</div>
${departmentFilter(view.department)}
<section class="panel wide" data-source-panel="game">
<h2>Hệ thống game giả (Rồng Lửa)</h2>
${gamePanel(view.game, view.actionCsrfToken)}
</section>
<section class="panel wide" data-source-panel="directory">
<h2>Danh bạ giả</h2>
${directory}
</section>
<section class="panel wide" data-source-panel="tasks">
<h2>Task giả</h2>
<p class="meta">100 task nạp cố định, 20 task mỗi trang; đổi phòng thì số trang tính lại theo danh sách đã lọc.</p>
${tasks}
</section>
<section class="panel wide" data-source-panel="leaves">
<h2>Đơn nghỉ phép giả</h2>
<p class="meta">Đơn tạo qua cổng bắt đầu ở trạng thái chờ quản lý duyệt, rồi tự quyết định sau một khoảng cấu hình.</p>
${leaves}
</section>
${view.csrfToken === undefined ? '' : testHooksPanel(view.csrfToken, view.game !== undefined)}`;

  return layout({
    title: 'Dữ liệu gốc',
    active,
    notices: view.notices,
    body,
    gatewayUrl: view.gatewayUrl,
  });
}
