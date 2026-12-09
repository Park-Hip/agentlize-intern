import { esc, ROLE_VIETNAMESE_LABELS, type TraceRow } from '@lab/gateway';
import type { PersonaOption, PersonaRow, RuleView, ServiceStatus, ToolRow } from './data.js';
import { banner, layout, type NavKey, type Notice } from './layout.js';
import { GAME_SCENARIOS, SCENARIOS, type GameScenario, type Scenario } from './scenarios.js';
import { formFieldName, type FormField } from './schema-form.js';
import type { ServiceEndpoints, ToolCallResult, ToolEntry } from './upstream.js';
import type { ActiveDeclarationInfo } from './upstream-game.js';

export interface OverviewView {
  readonly services: readonly ServiceStatus[];
  readonly rule: RuleView;
  readonly personas: readonly PersonaRow[];
  readonly notices: readonly Notice[];
  readonly activeDeclaration?: ActiveDeclarationInfo | undefined;
  readonly gatewayUrl?: string | undefined;
}

const V01_GAME_TOOLS = new Set([
  'list_tickets',
  'get_ticket',
  'get_incident',
  'get_player',
  'propose_compensation',
  'propose_declaration',
  'get_declaration',
]);

function serviceRows(services: readonly ServiceStatus[]): string {
  return services
    .map(
      (service) => `<tr>
<th scope="row">${esc(service.label)}</th>
<td class="num" data-label="Cổng"><code>${service.port}</code></td>
<td data-label="Trạng thái"><span class="state ${service.ok ? 'ok' : 'bad'}"><span class="dot"></span>${service.ok ? 'Đang chạy' : 'Không chạy'}</span><span class="detail">${esc(service.detail)}</span></td>
</tr>`,
    )
    .join('\n');
}

function rulePanel(rule: RuleView): string {
  if (rule.ok) {
    return `<p class="version">Phiên bản ${rule.version}</p>
<p class="meta">Đọc từ <code>${esc(rule.file)}</code>. Cổng đọc lại file này ở mỗi lần quyết định, nên bản sửa áp dụng ngay ở lời gọi sau mà không cần khởi động lại.</p>`;
  }
  return `${banner(`${rule.detail}. Cổng từ chối mọi lời gọi với POLICY_UNAVAILABLE cho tới khi file luật đọc được.`, 'bad')}
<p class="meta">File đang đọc: <code>${esc(rule.file)}</code>.</p>`;
}

function declarationPanel(decl: ActiveDeclarationInfo | undefined): string {
  if (decl === undefined) {
    return `<section class="panel wide">
<h2>Lời khai giới hạn đang áp (bản đóng gói v0.1)</h2>
<p class="meta" style="margin:0">Chưa có lời khai bằng lời thường nào được xác nhận qua cổng; hệ thống đang áp bộ luật mặc định từ <code>rules.json</code>. Trưởng ca có thể xác nhận lời khai từ MausBot hoặc kiểm tra giới hạn tại <a href="/permissions">Quyền và trường</a>.</p>
</section>`;
  }
  const approver = ROLE_VIETNAMESE_LABELS[decl.approverRole] ?? decl.approverRole;
  const metaParts = [
    decl.appliedVersion === null ? undefined : `Áp ở phiên bản ${decl.appliedVersion}`,
    decl.confirmedBy === null ? undefined : `Xác nhận bởi ${decl.confirmedBy}`,
    decl.confirmedAt === null ? undefined : decl.confirmedAt,
  ].filter((part): part is string => part !== undefined);
  return `<section class="panel wide">
<h2>Lời khai giới hạn đang áp <span class="badge ok"><span class="dot"></span>Đã xác nhận</span></h2>
<blockquote class="decl-quote">${esc(decl.plainText)}</blockquote>
<div class="chips">
<span class="chip">Tự phát: <strong>dưới ${decl.approvalThreshold} kim cương</strong></span>
<span class="chip">Trần cộng dồn: <strong>${decl.amountLimit} kim cương</strong></span>
<span class="chip">Duyệt khoản lớn: <strong>${esc(approver)}</strong></span>
<span class="chip">Hàng loạt: <strong>Vận hành (khóa cứng)</strong></span>
</div>
<p class="meta">Mã lời khai <code>${esc(decl.declarationId)}</code>${metaParts.length === 0 ? '' : ` · ${esc(metaParts.join(' · '))}`}. <a href="/permissions">Xem trong Quyền và trường</a></p>
</section>`;
}

function personaRows(personas: readonly PersonaRow[]): string {
  const gamePeople = personas.filter((persona) => persona.employeeId.startsWith('NV-2'));
  const officePeople = personas.filter((persona) => !persona.employeeId.startsWith('NV-2'));
  const renderRow = (persona: PersonaRow): string => `<tr>
<td data-label="Tên"><strong>${esc(persona.name)}</strong>${persona.guest ? '<span class="guest">Không có trong danh bạ; khoá hợp lệ nhưng mọi lời gọi bị từ chối.</span>' : ''}</td>
<td class="num" data-label="Mã"><code>${esc(persona.employeeId)}</code></td>
<td data-label="Vai">${esc(persona.role)}</td>
<td data-label="Phòng">${esc(persona.department)}</td>
</tr>`;

  const blocks: string[] = [];
  if (gamePeople.length > 0) {
    blocks.push('<tr class="group-row"><td colspan="4">Ca hỗ trợ game (Rồng Lửa)</td></tr>');
    blocks.push(...gamePeople.map(renderRow));
  }
  if (officePeople.length > 0) {
    blocks.push('<tr class="group-row"><td colspan="4">Văn phòng và khách</td></tr>');
    blocks.push(...officePeople.map(renderRow));
  }
  return blocks.join('\n');
}

export function overviewPage(view: OverviewView, active: NavKey): string {
  const runningCount = view.services.filter((service) => service.ok).length;
  const totalCount = view.services.length;
  const body = `<p class="sub">Cổng và các hệ thống giả có sẵn sàng không, cổng đang áp phiên bản luật nào, và những ai có khoá gọi cổng.</p>
<div class="stat-strip">
<div class="stat-card">
<span class="stat-label">Dịch vụ nội bộ</span>
<span class="stat-val">${runningCount} / ${totalCount}</span>
<span class="stat-foot">${runningCount === totalCount ? 'Tất cả phản hồi /health trên 127.0.0.1' : `${totalCount - runningCount} dịch vụ chưa phản hồi`}</span>
</div>
<div class="stat-card">
<span class="stat-label">Luật đang áp</span>
<span class="stat-val">${view.rule.ok ? `Phiên bản ${view.rule.version}` : 'Lỗi file luật'}</span>
<span class="stat-foot"><a href="/permissions">Mở bảng Quyền và trường</a></span>
</div>
<div class="stat-card">
<span class="stat-label">Danh tính nhận khoá</span>
<span class="stat-val">${view.personas.length}</span>
<span class="stat-foot"><a href="/playground">Mở Sân chơi thử lệnh</a></span>
</div>
</div>
${declarationPanel(view.activeDeclaration)}
<div class="grid">
<section class="panel">
<h2>Dịch vụ</h2>
<div class="table-wrap">
<table class="stack">
<thead><tr><th scope="col">Dịch vụ</th><th scope="col">Cổng</th><th scope="col">Trạng thái</th></tr></thead>
<tbody>
${serviceRows(view.services)}
</tbody>
</table>
</div>
</section>
<section class="panel">
<h2>Luật đang áp</h2>
${rulePanel(view.rule)}
</section>
<section class="panel wide">
<h2>Nhân vật và khách</h2>
<p class="meta">Đọc từ danh bạ giả bằng khoá dịch vụ. Bảng giữ các nhân vật kịch bản (hỗ trợ game và văn phòng) cùng khách.</p>
<div class="table-wrap">
<table class="stack">
<thead><tr><th scope="col">Tên</th><th scope="col">Mã</th><th scope="col">Vai</th><th scope="col">Phòng</th></tr></thead>
<tbody>
${personaRows(view.personas)}
</tbody>
</table>
</div>
</section>
</div>`;

  return layout({ title: 'Tổng quan', active, notices: view.notices, body, gatewayUrl: view.gatewayUrl });
}

export interface ToolsView {
  readonly tools: readonly ToolRow[] | undefined;
  readonly endpoints: ServiceEndpoints;
  readonly notices: readonly Notice[];
  readonly gatewayUrl?: string | undefined;
}

function kindBadge(kind: ToolRow['kind']): string {
  return kind === 'propose'
    ? '<span class="badge warn"><span class="dot"></span>Soạn đề xuất</span>'
    : '<span class="badge ok"><span class="dot"></span>Chỉ đọc</span>';
}

function paramRows(tool: ToolRow): string {
  if (tool.params.length === 0) return '';
  const rows = tool.params
    .map(
      (param) => `<tr>
<th scope="row"${param.nested ? ' class="nested"' : ''}><code>${esc(param.name)}</code></th>
<td data-label="Kiểu"><code>${esc(param.type)}</code></td>
<td class="required" data-label="Bắt buộc">${param.required ? 'Có' : 'Không'}</td>
</tr>`,
    )
    .join('\n');
  return `<div class="table-wrap">
<table class="stack params">
<thead><tr><th scope="col">Tham số</th><th scope="col">Kiểu</th><th scope="col">Bắt buộc</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>`;
}

function toolCard(tool: ToolRow): string {
  const scopeTag = V01_GAME_TOOLS.has(tool.name) ? ' <span class="badge lock">v0.1 Game</span>' : '';
  return `<section class="panel tool" data-tool-card="${tool.kind}">
<h2><code>${esc(tool.name)}</code> ${kindBadge(tool.kind)}${scopeTag}</h2>
<p class="description">${esc(tool.description)}</p>
${tool.params.length === 0 ? '<p class="meta">Tool này không có tham số.</p>' : paramRows(tool)}
</section>`;
}

export function toolsPage(view: ToolsView, active: NavKey): string {
  let content = '';
  if (view.tools !== undefined) {
    const readCount = view.tools.filter((tool) => tool.kind === 'read').length;
    const proposeCount = view.tools.filter((tool) => tool.kind === 'propose').length;
    content = `<div class="chip-row" role="group" aria-label="Lọc loại tool">
<button type="button" class="chip-btn active" data-tool-filter="all" aria-pressed="true">Tất cả (${view.tools.length})</button>
<button type="button" class="chip-btn" data-tool-filter="read" aria-pressed="false">Chỉ đọc (${readCount})</button>
<button type="button" class="chip-btn" data-tool-filter="propose" aria-pressed="false">Soạn đề xuất (${proposeCount})</button>
</div>
<p class="meta" style="margin:0 0 1rem">${view.tools.length} tool. Tham số của object con được ghi dưới dạng <code>cha.con</code>.</p>
${view.tools.map(toolCard).join('\n')}`;
  }
  const body = `<p class="sub">Danh mục lấy từ <code>GET ${esc(view.endpoints.gateway.url)}/v1/tools</code>, cùng nguồn với cửa <code>/mcp</code>. Chỉ đọc không đổi dữ liệu; soạn đề xuất tạo một đề xuất chờ người bấm Gửi hoặc duyệt.</p>
${content}`;

  return layout({
    title: 'Tool',
    active,
    notices: view.notices,
    body,
    gatewayUrl: view.endpoints.gateway.url,
  });
}

export interface PlaygroundExtraStep {
  readonly label: string;
  readonly call: ToolCallResult;
  readonly link: string | null;
}

export interface PlaygroundResult {
  readonly personaLabel: string;
  readonly toolName: string;
  readonly call: ToolCallResult;
  readonly trace: TraceRow | null;
  readonly link: string | null;
  readonly extraSteps?: readonly PlaygroundExtraStep[] | undefined;
}

export interface PlaygroundView {
  readonly personas: readonly PersonaOption[];
  readonly tools: readonly ToolEntry[];
  readonly personaId: string;
  readonly tool: ToolEntry;
  readonly fields: readonly FormField[];
  readonly values: ReadonlyMap<string, string>;
  readonly csrfToken: string;
  readonly result: PlaygroundResult | null;
  readonly gatewayUrl?: string | undefined;
}

function option(value: string, label: string, selected: string): string {
  return `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`;
}

function fieldId(field: FormField): string {
  return `f-${field.path.replaceAll('.', '-')}`;
}

function labelOf(field: FormField): string {
  const required = field.required ? ' <span class="req">bắt buộc</span>' : '';
  return `<label for="${esc(fieldId(field))}">${esc(field.name)}${required}</label>`;
}

function controlOf(field: FormField, values: ReadonlyMap<string, string>): string {
  const id = esc(fieldId(field));
  const name = esc(formFieldName(field));
  const value = values.get(field.path) ?? '';
  const required = field.required ? ' required' : '';
  const maxLength = field.maxLength === null ? '' : ` maxlength="${field.maxLength}"`;

  if (field.kind === 'enum') {
    const blank = field.required ? '<option value="">(chọn)</option>' : '<option value="">(không gửi)</option>';
    const choices = field.enumValues.map((choice) => option(choice, choice, value)).join('');
    return `<select id="${id}" name="${name}"${required}>${blank}${choices}</select>`;
  }
  if (field.kind === 'boolean') {
    const blank = field.required ? '' : '<option value="">(không gửi)</option>';
    return `<select id="${id}" name="${name}"${required}>${blank}${option('true', 'true', value)}${option('false', 'false', value)}</select>`;
  }
  if (field.kind === 'integer') {
    return `<input id="${id}" name="${name}" type="number" step="1" value="${esc(value)}"${required}>`;
  }
  if (field.kind === 'number') {
    return `<input id="${id}" name="${name}" type="number" step="any" value="${esc(value)}"${required}>`;
  }
  if (field.date) {
    return `<input id="${id}" name="${name}" type="date" value="${esc(value)}"${required}>`;
  }
  if (field.long) {
    return `<textarea id="${id}" name="${name}" rows="3"${maxLength}${required}>${esc(value)}</textarea>`;
  }
  return `<input id="${id}" name="${name}" type="text" value="${esc(value)}"${maxLength}${required}>`;
}

function fieldOf(field: FormField, values: ReadonlyMap<string, string>): string {
  if (field.kind === 'object') {
    const required = field.required ? ' <span class="req">bắt buộc</span>' : '';
    return `<fieldset class="fieldset">
<legend>${esc(field.name)}${required}</legend>
<div class="form-grid">
${field.children.map((child) => fieldOf(child, values)).join('\n')}
</div>
</fieldset>`;
  }
  const hint = field.date
    ? '<span class="hint">Gửi dạng YYYY-MM-DD</span>'
    : field.kind === 'array'
      ? '<span class="hint">Nhiều giá trị, cách nhau bằng dấu phẩy</span>'
      : '';
  return `<div class="field">
${labelOf(field)}
${controlOf(field, values)}
${hint}
</div>`;
}

function scenarioCard(scenario: Scenario, csrfToken: string): string {
  return `<form class="scenario" method="post" action="/playground">
<input type="hidden" name="csrf" value="${esc(csrfToken)}">
<input type="hidden" name="scenario" value="${esc(scenario.key)}">
<h3>${esc(scenario.title)}</h3>
<p>${esc(scenario.summary)}</p>
<button type="submit" class="secondary compact" aria-label="Chạy: ${esc(scenario.title)}">Chạy</button>
</form>`;
}

function gameScenarioCard(scenario: GameScenario, csrfToken: string): string {
  return `<form class="scenario" method="post" action="/playground">
<input type="hidden" name="csrf" value="${esc(csrfToken)}">
<input type="hidden" name="game_scenario" value="${esc(scenario.key)}">
<span class="badge lock">${esc(scenario.ticket)}</span>
<h3>${esc(scenario.title)}</h3>
<p>${esc(scenario.summary)}</p>
<p class="meta" style="margin:0">Kỳ vọng: <strong>${esc(scenario.expected)}</strong></p>
<button type="submit" class="secondary compact" aria-label="Chạy: ${esc(scenario.title)}">Chạy ca này</button>
</form>`;
}

function scenariosPanel(csrfToken: string, hasGameTool: boolean): string {
  const gameBlock = hasGameTool
    ? `<div data-scen-pane="game">
<p class="meta" style="margin:0 0 .5rem">Năm tình huống kiểm chứng trong bản đóng gói v0.1 (tự mở 10 phiếu kiểm thử trên hệ thống game nếu chưa mở, gọi bằng vai Nhân viên trực ca NV-23).</p>
<div class="scenario-grid">
${GAME_SCENARIOS.map((scenario) => gameScenarioCard(scenario, csrfToken)).join('\n')}
</div>
</div>`
    : '';
  const tabBar = hasGameTool
    ? `<div class="chip-row" role="group" aria-label="Chọn bộ kịch bản mẫu">
<button type="button" class="chip-btn active" data-scen-tab="game" aria-pressed="true">Ca game v0.1 (${GAME_SCENARIOS.length})</button>
<button type="button" class="chip-btn" data-scen-tab="office" aria-pressed="false">Ca văn phòng gốc (${SCENARIOS.length})</button>
</div>`
    : '';
  return `<section class="panel">
<h2>Kịch bản mẫu (chạy 1 chạm)</h2>
${tabBar}
${gameBlock}
<div data-scen-pane="office"${hasGameTool ? ' style="display:none"' : ''}>
<p class="meta" style="margin:0 0 .5rem">Mỗi nút gọi đúng tool với đúng nhân vật và tham số đã cài. Kết quả hiện ngay phía trên cùng, kèm dòng vết và link xác nhận nếu có.</p>
<div class="scenario-grid">
${SCENARIOS.map((scenario) => scenarioCard(scenario, csrfToken)).join('\n')}
</div>
</div>
</section>`;
}

function chooserPanel(view: PlaygroundView): string {
  const personas = view.personas
    .map((persona) => option(persona.employeeId, persona.label, view.personaId))
    .join('\n');
  const tools = view.tools
    .map((tool) =>
      option(tool.name, `${tool.name} - ${tool.kind === 'propose' ? 'soạn đề xuất' : 'chỉ đọc'}`, view.tool.name),
    )
    .join('\n');
  return `<section class="panel">
<h2>Gọi thủ công: chọn nhân vật và tool</h2>
<form method="get" action="/playground">
<div class="form-grid">
<div class="field"><label for="persona">Nhân vật</label><select id="persona" name="persona">${personas}</select></div>
<div class="field"><label for="tool">Tool</label><select id="tool" name="tool">${tools}</select></div>
</div>
<div class="actions form-actions"><button type="submit" class="secondary">Mở form gọi</button></div>
</form>
</section>`;
}

function callPanel(view: PlaygroundView, personaLabel: string): string {
  const fields =
    view.fields.length === 0
      ? '<p class="meta">Tool này không có tham số; gửi đi là một object rỗng.</p>'
      : `<div class="form-grid">
${view.fields.map((field) => fieldOf(field, view.values)).join('\n')}
</div>`;
  return `<section class="panel">
<h2 class="plain">Gọi <code>${esc(view.tool.name)}</code> dưới tên ${esc(personaLabel)}</h2>
<p class="description">${esc(view.tool.description)}</p>
<form method="post" action="/playground">
<input type="hidden" name="csrf" value="${esc(view.csrfToken)}">
<input type="hidden" name="persona" value="${esc(view.personaId)}">
<input type="hidden" name="tool" value="${esc(view.tool.name)}">
${fields}
<div class="actions form-actions"><button type="submit">Gọi qua cổng</button></div>
</form>
</section>`;
}

function traceTable(trace: TraceRow | null, traceId: string | null): string {
  if (trace === null) {
    const which = traceId === null ? '' : ` <code>${esc(traceId)}</code>`;
    return `<p class="meta">Chưa đọc được dòng vết${which} trong bảng trace. Cổng có thể chưa ghi, hoặc mã vết không có trong cơ sở dữ liệu.</p>`;
  }
  const rows: readonly (readonly [string, string])[] = [
    ['Mã vết', trace.traceId],
    ['Thời điểm', trace.at],
    ['Nơi gọi', trace.caller ?? '-'],
    ['Cửa vào', trace.entry],
    ['Người hỏi', trace.requester ?? '-'],
    ['Tool', trace.tool],
    ['Đối tượng', trace.objectId ?? '-'],
    ['Kết quả', trace.outcome],
    ['Mã lý do', trace.reasonCode ?? '-'],
    ['Ngoài phạm vi', trace.outOfScope ? 'Có' : 'Không'],
    ['Mã luật', trace.ruleId ?? '-'],
    ['Phiên bản luật', trace.policyVersion === null ? '-' : `v${trace.policyVersion}`],
    ['Đề xuất', trace.proposalId ?? '-'],
    ['Thời gian cổng đo', `${trace.durationMs} ms`],
  ];
  return `<div class="table-wrap">
<table class="kv">
<tbody>
${rows.map(([label, value]) => `<tr><th scope="row">${esc(label)}</th><td>${esc(value)}</td></tr>`).join('\n')}
</tbody>
</table>
</div>`;
}

function resultPanel(result: PlaygroundResult): string {
  const { call } = result;
  const status =
    call.status === null
      ? '<span class="badge bad">Không gọi được</span>'
      : `<span class="badge ${call.status >= 200 && call.status < 300 ? 'ok' : 'bad'}">HTTP ${call.status}</span>`;
  const problem = call.problem === null ? '' : banner(call.problem, 'bad');
  const text =
    call.text === ''
      ? '<p class="meta">Cổng không trả nội dung nào.</p>'
      : `<pre class="verbatim">${esc(call.text)}</pre>`;
  const link =
    result.link === null
      ? ''
      : `<div class="actions form-actions"><a class="btn" href="${esc(result.link)}">Mở thẻ xác nhận</a></div>
<p class="link"><code>${esc(result.link)}</code></p>
<p class="meta">Link mở trang của cổng. Trong chế độ thử nhanh chỉ cần bấm chọn vai; ở chế độ thường cổng hỏi mật khẩu trang của nhân vật (mật khẩu <code>trang_</code> từ <code>npm run seed-keys</code>).</p>`;
  const extra =
    result.extraSteps === undefined || result.extraSteps.length === 0
      ? ''
      : result.extraSteps
          .map(
            (step) => `<h3>${esc(step.label)}</h3>
<div class="chips">
<span class="badge ${step.call.status !== null && step.call.status < 300 ? 'ok' : 'bad'}">${step.call.status === null ? 'Lỗi' : `HTTP ${step.call.status}`}</span>
<span class="chip">Mã lý do: <strong>${esc(step.call.reasonCode ?? '-')}</strong></span>
<span class="chip">Thời gian: <strong>${step.call.elapsedMs} ms</strong></span>
</div>
<pre class="verbatim">${esc(step.call.text)}</pre>
${step.link === null ? '' : `<div class="actions"><a class="btn secondary" href="${esc(step.link)}">Mở thẻ xác nhận</a></div>`}`,
          )
          .join('\n');

  return `<section class="panel call-result">
<h2>Kết quả</h2>
<p class="meta">${esc(result.personaLabel)} gọi <code>${esc(result.toolName)}</code>.</p>
<div class="chips">
${status}
<span class="chip">Mã lý do: <strong>${esc(call.reasonCode ?? '-')}</strong></span>
<span class="chip">Thời gian: <strong>${call.elapsedMs} ms</strong></span>
<span class="chip">Mã vết: <code>${esc(call.traceId ?? '-')}</code></span>
</div>
${problem}
<h3>Nguyên văn chữ AI nhận</h3>
${text}
${link}
${extra}
<details open><summary>Dòng vết của lời gọi này</summary>
${traceTable(result.trace, call.traceId)}
</details>
</section>`;
}

export function playgroundPage(view: PlaygroundView, active: NavKey): string {
  const personaLabel = view.personas.find((persona) => persona.employeeId === view.personaId)?.label ?? view.personaId;
  const hasGameTool = view.tools.some((tool) => tool.name === 'propose_compensation');
  const body = `<p class="sub">Mỗi lời gọi đi qua cổng bằng khoá riêng của nhân vật, nên kết quả đúng như AI nhận qua MCP. Sân chơi chỉ gọi khi bạn bấm.</p>
${view.result === null ? '' : resultPanel(view.result)}
${scenariosPanel(view.csrfToken, hasGameTool)}
${chooserPanel(view)}
${callPanel(view, personaLabel)}`;

  return layout({ title: 'Sân chơi', active, notices: [], body, gatewayUrl: view.gatewayUrl });
}

export function playgroundDownPage(text: string): string {
  return layout({
    title: 'Sân chơi',
    active: 'playground',
    notices: [{ text, tone: 'bad' }],
    body: '<p class="sub">Sân chơi cần cổng để đọc danh mục tool và gọi thử. Khi cổng chạy lại, tải lại trang này.</p>',
  });
}

export interface ErrorView {
  readonly text: string;
  readonly link?: { readonly href: string; readonly label: string };
}

export function errorPage(view: ErrorView, active: NavKey | null): string {
  const link =
    view.link === undefined ? '' : `<p><a href="${esc(view.link.href)}">${esc(view.link.label)}</a></p>`;
  return layout({ title: 'Lỗi', active, notices: [], body: `${banner(view.text, 'bad')}\n${link}` });
}
