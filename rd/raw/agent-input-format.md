# Cách đưa một agent bất kỳ vào hệ thống chấm

Ngày: 2026-12-12. Trạng thái: chờ chọn; đề xuất và bằng chứng được giữ lại, chưa có quyết định được chấp nhận.

## Đọc nhanh

Hồ sơ này giữ các nguồn đã đọc cho câu hỏi đưa agent vào hệ thống bằng endpoint hội thoại, bản ghi OpenTelemetry, file log hay bản ghi riêng của ta.
Các nguồn cho thấy lời agent tự kể về công cụ đã dùng không đủ tin, còn chuẩn ghi hành trình chưa có chỗ cho trạng thái cuối của môi trường.
Phép thử nhỏ đổi bốn ca hoàn tiền thật sang một bản ghi chung rồi đổi ngược lại, và máy chấm cho đúng các ô như trước.
Báo cáo, bảng phương án và bước tiếp nằm trong [đề xuất chưa chốt](#báo-cáo) ở cuối ghi chú này.


## Cách thu

Dùng TinyFish Search và Fetch, không dùng deep research, tập dữ liệu hay điều khiển trình duyệt.
Kiểm bằng chứng cũ trước: [hồ sơ chọn nền máy chấm](evaluation-engine-selection.md#galtea-nối-agent-qua-endpoint-sdk-và-trace) đã có cách Galtea nối agent, và [thẻ học thu trace](../versions/v0.2/experiments/commandcode-trace.md#thẻ-học) đã cho thấy chấm lại được từ bản ghi đã lưu.
Điều kiện chạy được kiểm trước khi tìm nguồn: Inspect 0.3.297 trong môi trường thử có sẵn cầu nối agent và cầu nối sandbox; máy có Command Code, Claude Code và Codex; Docker có lệnh nhưng dịch vụ chưa chạy, nên không thử cầu nối sandbox.
Hai truy vấn: chuẩn OpenTelemetry cho lời gọi công cụ, và giao diện agent của tau2-bench.
Đã rà 29 URL khác nhau: 20 URL từ hai lượt tìm và 9 URL đọc thẳng; đọc toàn văn 12 trang; hai trang cũ của OpenTelemetry chỉ báo đã chuyển chỗ.
Đoạn trích trong kết quả tìm kiếm chỉ dùng để tìm trang, không dùng làm bằng chứng.
Danh sách URL và kết quả tải thô nằm trong `scratch/agent-input-format/`, được Git bỏ qua.
Kết luận: chỉ đọc nguồn có thể đổi một ô của bảng, và dùng lại hai bằng chứng đã có thay vì tìm lại.

## Tư liệu đã đọc

### Chuẩn OpenTelemetry cho công cụ còn đang phát triển

Nguồn: [OpenTelemetry GenAI, tool execution](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/execute-tool.md), tài liệu gốc, cấp bằng chứng B.
Vị trí: Span `gen_ai.execute_tool`, bảng Attributes và mục Command execution span.
Trích: "**Status**: Development"; `gen_ai.tool.call.arguments` và `gen_ai.tool.call.result` có mức "`Opt-In`".

OpenTelemetry là chuẩn mở để các chương trình gửi bản ghi hành trình (trace) theo cùng một cách; mỗi bước là một đoạn ghi (span).
Chuẩn cho AI có một loại đoạn ghi riêng cho mỗi lần gọi công cụ, với tên công cụ là bắt buộc.
Đầu vào và kết quả công cụ có tên thuộc tính chuẩn, nhưng chỉ được ghi khi người dùng bật, vì có thể chứa dữ liệu nhạy cảm.
Chuẩn có dạng riêng cho công cụ chạy lệnh, như shell của agent viết mã.
Chuẩn mô tả các thao tác, không có thuộc tính cho trạng thái cuối của môi trường như dữ liệu cửa hàng hay kết quả kiểm thử.
Kết luận: bản ghi OpenTelemetry giữ được hành động khi agent bật ghi nội dung, nhưng không thay được bằng chứng trạng thái cuối.

### Mười một thư viện agent đã ghi đầu vào và kết quả công cụ

Nguồn: [OpenTelemetry GenAI, báo cáo execute-tool span](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/reference/reports/execute-tool-span.md), tài liệu gốc, cấp bằng chứng B.
Vị trí: bảng Supporting Libraries.
Trích: "gen\_ai.tool.call.arguments | agent-framework, autogen, crewai, google-adk, google-genai, langchain, llamaindex, openai-agents, openai-assistants, pydantic-ai, vertexai".

Cùng mười một thư viện đó cũng ghi `gen_ai.tool.call.result`.
Đây là các thư viện để tự viết agent, không có công cụ dòng lệnh như Claude Code hay Codex.
Kết luận: agent viết bằng thư viện phổ biến có thể gửi bản ghi chuẩn mà gần như không phải sửa mã.

### Claude Code xuất OpenTelemetry theo tên riêng

Nguồn: [Claude Code, Monitoring](https://code.claude.com/docs/en/monitoring-usage), tài liệu gốc, cấp bằng chứng B.
Vị trí: bảng biến môi trường, sự kiện Tool result và mục Content attributes under detailed beta tracing.
Trích: "`OTEL_LOG_TOOL_DETAILS` | Enable logging of tool parameters and input arguments"; "They are not part of the stable span schema."

Claude Code là agent viết mã chạy bằng dòng lệnh; nó gửi được số đo, sự kiện và bản ghi hành trình qua OpenTelemetry.
Tên đoạn ghi và sự kiện là tên riêng như `claude_code.tool`; chỉ tên mô hình dùng thuộc tính chuẩn `gen_ai.*`.
Đầu vào công cụ cần bật `OTEL_LOG_TOOL_DETAILS`, kết quả công cụ cần bật `OTEL_LOG_TOOL_CONTENT`, và nội dung bị cắt ở 60 KB mặc định.
Kết luận: nhận bản ghi của một agent viết mã phổ biến vẫn cần bộ chuyển riêng, dù nó dùng OpenTelemetry.

### Codex chỉ ghi một đoạn kết quả công cụ

Nguồn: [Codex, Advanced configuration](https://developers.openai.com/codex/config-advanced), tài liệu gốc, cấp bằng chứng B.
Vị trí: mục What gets emitted.
Trích: "`codex.tool_result` (duration, success, output snippet)".

Codex gửi sự kiện theo tên riêng `codex.*`, và sự kiện kết quả công cụ chỉ có một đoạn đầu ra.
Kết luận: bản ghi OpenTelemetry của Codex không đủ để kiểm kết quả đầy đủ của từng hành động.

### OpenInference dùng tên thuộc tính khác

Nguồn: [OpenInference, Semantic Conventions](https://arize-ai.github.io/openinference/spec/semantic_conventions.html), tài liệu gốc, cấp bằng chứng B.
Vị trí: bảng Span Kind và bảng thuộc tính.
Trích: "`tool_call.function.arguments` | JSON string"; "`openinference.span.kind` attribute is required for all OpenInference spans".

OpenInference là bộ quy ước ghi hành trình của Phoenix, chạy trên OpenTelemetry nhưng đặt tên thuộc tính khác chuẩn `gen_ai.*`.
Đầu vào và đầu ra của một bước nằm ở `input.value` và `output.value`.
Kết luận: "nhận OpenTelemetry" thực tế là nhận ít nhất hai bộ tên khác nhau cho cùng một lời gọi công cụ.

### Langfuse đổi nhiều chuẩn về mô hình dữ liệu riêng

Nguồn: [Langfuse, OpenTelemetry](https://langfuse.com/integrations/native/opentelemetry), tài liệu gốc, cấp bằng chứng B.
Vị trí: mục Attribute Mapping.
Trích: "Langfuse maps the received OTel traces to the Langfuse data model"; đầu vào lấy từ "`langfuse.observation.input`", "`input.value` (OpenInference)", "`mlflow.spanInputs`" hoặc "`gen_ai.tool.call.arguments`".

Langfuse nhận bản ghi qua cổng OpenTelemetry, rồi đổi bốn bộ tên thuộc tính về một mô hình dữ liệu của chính nó.
Kết luận: một nền tảng nhận trace lớn cũng giữ định dạng lưu riêng và coi OpenTelemetry là một đường vào.

### Inspect chỉ tự ghi công cụ do nó chạy

Nguồn: [Inspect, Agent Bridge](https://inspect.aisi.org.uk/agent-bridge.html), tài liệu gốc, cấp bằng chứng B.
Vị trí: mục Sandbox Bridge, Bridged Tools, Transcript và Adversarial Models.
Trích: "The transcript is the agent’s own account of its tool use."; "Bridged tools run by Inspect are recorded as tool events".

Cầu nối của Inspect đòi agent gọi mô hình qua API OpenAI, Anthropic hoặc Google để Inspect chuyển lời gọi sang mô hình của nó.
Công cụ do agent tự chạy chỉ xuất hiện qua lời agent kể trong các lời gọi mô hình; công cụ do Inspect cấp qua MCP thì được ghi thành sự kiện riêng.
Kết luận: muốn có hành động đáng tin thì công cụ phải do môi trường thử cấp và tự ghi, như cửa hàng MCP của phép thử Command Code.

### Inspect SWE chạy agent viết mã trong sandbox

Nguồn: [Inspect SWE](https://meridianlabs-ai.github.io/inspect_swe/), tài liệu gốc, cấp bằng chứng B.
Vị trí: Overview và Adversarial Models.
Trích: "makes software engineering agents like Claude Code, Codex CLI, Gemini CLI, Kimi Code, OpenCode, and Mini SWE Agent available as standard Inspect agents".

Agent viết mã được chạy bằng dòng lệnh trong sandbox, tức một máy ảo hay container cô lập, chứ không qua endpoint hội thoại.
Ví dụ dùng `sandbox="docker"`, nên cần Docker đang chạy.
Kết luận: loại agent thứ hai phổ biến đi vào hệ thống bằng lệnh chạy và môi trường cô lập, không bằng endpoint hội thoại.

### A2A coi agent ở xa là hộp đen

Nguồn: [A2A, Core Concepts](https://a2a-protocol.org/latest/topics/key-concepts/), tài liệu gốc, cấp bằng chứng B.
Vị trí: Core Actors in A2A Interactions.
Trích: "To the client, the remote agent is an *opaque* (black-box) system: its internal workings, memory, and tools stay hidden."

A2A là giao thức để agent gọi agent qua HTTP; nó có tin nhắn nhiều lượt, mã ngữ cảnh và kết quả công việc.
Kết luận: một endpoint hội thoại chuẩn cho ta lời đáp nhưng không cho thấy công cụ agent đã gọi.

### Tau2 tách chính sách công cụ và ca thử theo miền

Nguồn: [tau2-bench](https://github.com/sierra-research/tau2-bench), mã nguồn và README của bên làm ra, cấp bằng chứng B.
Vị trí: mục Overview.
Trích: "Each domain specifies: A **policy** that the agent must follow, A set of **tools** that the agent can use, A set of **tasks**".

Mỗi miền nghiệp vụ của tau2 tự cấp chính sách, công cụ, ca thử và tùy chọn công cụ cho người dùng mô phỏng.
Kết luận: thông tin người dùng phải khai cho một agent gồm cả chính sách và công cụ, không chỉ địa chỉ gọi agent.

### Tau2 để môi trường giữ công cụ và dữ liệu

Nguồn: [tau2-bench, Agent Developer Guide](https://github.com/sierra-research/tau2-bench/blob/main/src/tau2/agent/README.md), tài liệu gốc, cấp bằng chứng B.
Vị trí: Shared constructor contract và HalfDuplexAgent.
Trích: "`tools` -- The environment tools (API endpoints) the agent can call."

Agent của tau2 nhận công cụ từ môi trường và trả từng tin nhắn theo lượt; bộ điều phối giữ người dùng mô phỏng và gọi công cụ trên môi trường.
Kết luận: mẫu này giống đường thu của ta: hệ thống điều khiển hội thoại, môi trường cấp công cụ và tự ghi dữ liệu.

### Tau2 chấm theo trạng thái cuối, không theo một chuỗi hành động

Nguồn: [tau2-bench, Task Schema and Evaluation](https://github.com/sierra-research/tau2-bench/blob/main/docs/evaluation.md), tài liệu gốc, cấp bằng chứng B.
Vị trí: TL;DR và bảng RewardType.
Trích: "any sequence of tool calls that produces an equivalent DB end state passes the DB check."

Kết quả của tau2 là tích của các phần chấm; mặc định là trạng thái dữ liệu cuối và thông tin đã báo cho khách.
Chuỗi hành động mẫu chỉ dùng để dựng trạng thái đích, trừ một số ít ca đòi đúng đường đi.
Kết luận: định dạng phải giữ trạng thái cuối do môi trường ghi, còn chuỗi hành động là bằng chứng phụ cho các tiêu chí về cách làm.

### Phép thử nhỏ trên bốn ca hoàn tiền

Nguồn: phép thử của ta, cấp bằng chứng A, chạy lại bằng `REFUND_OFFLINE_MODE=1 scratch/evaluation-engine/venv/Scripts/python.exe scratch/agent-input-format/probe.py` từ gốc repo.
Vị trí: `scratch/agent-input-format/out/summary.json`; mã phép thử nằm trong `scratch/` và chưa được commit.
Trích: "code_cells_identical_after_round_trip": true ở cả bốn ca.

Phép thử đổi bốn bản ghi đã chuẩn hóa của [phép thu Command Code](../versions/v0.2/experiments/commandcode-trace.md#kết-quả-đo) sang một bản ghi lần chạy chung, rồi đổi ngược lại.
Bản ghi chung có: agent, ca thử, các bước theo thứ tự với vai và nguồn ghi của từng bước, môi trường với trạng thái đầu, trạng thái cuối và sự kiện do môi trường ghi, lời đáp cuối và đường dẫn tới bản ghi gốc.
Năm ô chấm bằng mã giống hệt trước và sau khi đổi ở cả bốn ca, nên bộ chấm hoàn tiền không phải sửa.
Đổi sang các đoạn ghi OpenTelemetry chuẩn giữ đủ thứ tự, đầu vào và kết quả của 7 lời gọi công cụ nghiệp vụ, nhưng trạng thái cuối và lời đồng ý của khách không có thuộc tính chuẩn nào để đặt vào.
Đọc file log gốc của Command Code cho ra đúng các lời gọi nghiệp vụ như cửa hàng ghi ở cả bốn ca, kèm thêm 0 đến 2 lời gọi không thuộc nghiệp vụ mỗi ca, như lệnh tìm công cụ.
Một bản ghi agent viết mã dựng tay, không do agent thật tạo, qua cùng bộ kiểm khuôn và cùng hai phép kiểm chung: thứ tự hai công cụ và trạng thái cuối khớp đích.
Bộ kiểm khuôn từ chối bản ghi có trạng thái cuối do agent tự báo.
Kết luận: bản ghi chung giữ đủ dữ liệu cho bộ chấm hoàn tiền và chứa được dạng của agent viết mã; chưa có agent viết mã thật nào đi qua nó.

## Tóm tắt lượt nghiên cứu

Hệ thống chấm cần một cách nhận agent của người dùng, dù đó là trợ lý hoàn tiền hay một agent viết mã.
Trả lời tạm là lưu mọi lần chạy trong một bản ghi chung của ta, còn endpoint hội thoại, lệnh chạy, bản ghi OpenTelemetry và file log chỉ là các đường dẫn agent vào bản ghi đó.
Lý do chính là lời agent tự kể về việc đã làm không đủ tin, và chưa chuẩn nào có chỗ cho trạng thái cuối của môi trường, như dữ liệu cửa hàng hay kết quả kiểm thử.
Độ chắc vừa: bản ghi chung đã giữ đúng kết quả chấm của bốn ca hoàn tiền thật, nhưng agent viết mã mới được thử bằng một bản ghi dựng tay.
Bước đề nghị là chốt phương án này cho máy chấm thô của v0.2 và để phép thử agent viết mã thật sang v0.3.

## Câu hỏi

Câu hỏi: agent bất kỳ đưa vào hệ thống bằng endpoint hội thoại, bản ghi hành trình theo OpenTelemetry, file log, hay một bản ghi lần chạy do ta định nghĩa?
Phục vụ: Q-03 (khác biệt theo loại agent).
Hạn giờ: 3 giờ.
Thời gian: bắt đầu 2026-12-11 20:15; gửi báo cáo 2026-12-11 20:21 theo lệnh `date` của máy, trong hạn 3 giờ; không gia hạn.
Điều kiện dừng: có một định dạng mà agent hoàn tiền mẫu và ít nhất một loại agent khác cùng dùng được, kèm danh sách thông tin người dùng phải khai.
Phương án: A. endpoint hội thoại, tức hệ thống gửi tin nhắn tới một địa chỉ của agent và nhận câu trả lời; B. bản ghi hành trình theo OpenTelemetry, tức agent tự gửi các đoạn ghi theo chuẩn chung của ngành; C. file log riêng của từng agent, ta viết bộ chuyển cho mỗi loại; D. tự làm một bản ghi lần chạy chung, mở rộng từ bản ghi đã chuẩn hóa của phép thử Command Code, và nhận nó từ nhiều đường vào; E. chưa làm gì, giữ đường Command Code hiện có và quyết khi có agent thứ hai ở v0.3.
Tiêu chí: T1. giữ mỗi hành động của agent theo thứ tự, kèm đầu vào và kết quả; T2. có trạng thái môi trường đầu và cuối do môi trường ghi, không lấy từ lời agent; T3. hệ thống tự chạy được bộ ca, kể cả hội thoại nhiều lượt với người dùng mô phỏng, và chấm lại không cần gọi agent; T4. agent hoàn tiền và một agent viết mã cùng dùng được mà không đổi mã chấm chung hay hợp đồng báo cáo; T5. người dùng chỉ phải khai một danh sách ngắn và không phải sửa mã agent nhiều.
Đổi lựa chọn nếu: chuẩn OpenTelemetry cho AI có trường chuẩn cho đầu vào và kết quả công cụ mà một agent phổ biến đã tự xuất, thì B thành định dạng lưu thay cho bản ghi riêng; Inspect đã có sẵn bản ghi chứa hành động và trạng thái cuối cho agent bất kỳ, thì dùng bản ghi của Inspect thay cho D; một endpoint hội thoại không cho thấy công cụ đã gọi, thì A chỉ còn là một đường vào, không phải định dạng.

Ví dụ: trợ lý hoàn tiền phải cho thấy nó đã gọi tìm khách, đọc đơn, hỏi xác nhận rồi mới tạo yêu cầu hoàn, và cửa hàng phải tự ghi có đúng một yêu cầu hoàn 250.000 đồng.
Agent viết mã phải cho thấy nó đã đọc file, sửa file và chạy lệnh nào, và kho mã cuối phải qua bộ kiểm thử do môi trường chạy, không phải do agent kể.
Nguồn đã đọc nằm trong [hồ sơ nguồn](agent-input-format.md).

## Báo cáo

Trả lời tạm: chọn D, một bản ghi lần chạy chung của ta; hệ thống tự chạy agent qua endpoint hội thoại hoặc lệnh chạy với công cụ do môi trường thử cấp, còn bản ghi OpenTelemetry và file log chỉ được nhận thêm như lời agent tự kể.
Độ chắc: vừa, dựa trên tài liệu của OpenTelemetry, Inspect, A2A và tau2 cùng phép thử ta đã chạy trên bốn ca hoàn tiền; agent viết mã chưa chạy thật.

Bản ghi lần chạy (run record) là một file cho mỗi lần agent làm một ca: ca thử, các bước theo thứ tự với vai và nguồn ghi của từng bước, trạng thái môi trường đầu và cuối do môi trường ghi, lời đáp cuối và đường dẫn tới bản ghi gốc.
Đường vào là cách hệ thống lấy được bản ghi đó từ một agent cụ thể; mỗi đường vào là một bộ chuyển nhỏ, còn bộ chấm chỉ đọc bản ghi chung.

| Tiêu chí | A. Endpoint hội thoại | B. OpenTelemetry | C. File log riêng | D. Bản ghi chung của ta | E. Chưa làm gì |
| --- | --- | --- | --- | --- | --- |
| T1. Hành động theo thứ tự | Không, endpoint chuẩn giấu công cụ của agent ([A2A](agent-input-format.md#a2a-coi-agent-ở-xa-là-hộp-đen)) | Có, nếu agent bật ghi nội dung ([OpenTelemetry](agent-input-format.md#chuẩn-opentelemetry-cho-công-cụ-còn-đang-phát-triển)) | Có, mỗi agent một bộ đọc ([phép thử](agent-input-format.md#phép-thử-nhỏ-trên-bốn-ca-hoàn-tiền)) | Có, bốn ca giữ nguyên kết quả chấm ([phép thử](agent-input-format.md#phép-thử-nhỏ-trên-bốn-ca-hoàn-tiền)) | Có, chỉ cho Command Code |
| T2. Trạng thái cuối do môi trường ghi | Không, trừ khi môi trường của ta giữ dữ liệu ([tau2](agent-input-format.md#tau2-để-môi-trường-giữ-công-cụ-và-dữ-liệu)) | Không, chuẩn không có thuộc tính cho trạng thái ([phép thử](agent-input-format.md#phép-thử-nhỏ-trên-bốn-ca-hoàn-tiền)) | Không, log là lời agent tự kể ([Inspect](agent-input-format.md#inspect-chỉ-tự-ghi-công-cụ-do-nó-chạy)) | Có, khuôn từ chối trạng thái do agent tự báo ([phép thử](agent-input-format.md#phép-thử-nhỏ-trên-bốn-ca-hoàn-tiền)) | Có, chỉ cho cửa hàng hoàn tiền |
| T3. Tự chạy bộ ca và chấm lại | Có cho phần chạy, cần lưu thêm để chấm lại ([Galtea](evaluation-engine-selection.md#galtea-nối-agent-qua-endpoint-sdk-và-trace)) | Không, bản ghi chỉ có sau khi agent đã chạy ([Galtea](evaluation-engine-selection.md#galtea-nối-agent-qua-endpoint-sdk-và-trace)) | Không, cùng lý do với B, suy luận của ta | Có, thu rồi chấm lại không gọi mô hình ([thu trace](../versions/v0.2/experiments/commandcode-trace.md#thẻ-học)) | Có, chỉ cho Command Code ([thu trace](../versions/v0.2/experiments/commandcode-trace.md#thẻ-học)) |
| T4. Hoàn tiền và viết mã cùng dùng | Không, agent viết mã chạy bằng lệnh trong sandbox ([Inspect SWE](agent-input-format.md#inspect-swe-chạy-agent-viết-mã-trong-sandbox)) | Chưa rõ, hai agent viết mã phổ biến dùng tên riêng ([Claude Code](agent-input-format.md#claude-code-xuất-opentelemetry-theo-tên-riêng), [Codex](agent-input-format.md#codex-chỉ-ghi-một-đoạn-kết-quả-công-cụ)) | Không, mỗi agent một khuôn log, suy luận của ta | Có, nhưng bản ghi viết mã mới dựng tay ([phép thử](agent-input-format.md#phép-thử-nhỏ-trên-bốn-ca-hoàn-tiền)) | Không |
| T5. Người dùng khai ít | Có, một địa chỉ và cách xác thực ([A2A](agent-input-format.md#a2a-coi-agent-ở-xa-là-hộp-đen)) | Có với agent dựng trên thư viện phổ biến ([mười một thư viện](agent-input-format.md#mười-một-thư-viện-agent-đã-ghi-đầu-vào-và-kết-quả-công-cụ)) | Có cho người dùng, nặng cho ta, suy luận của ta | Có, khai một đường vào và môi trường thử, suy luận của ta | Không, chỉ một agent |

Đọc theo hàng: chỉ D đạt cả năm tiêu chí, nhưng ô T4 của D mới dựa trên một bản ghi dựng tay.
A, B và C không bị bỏ: A và lệnh chạy là đường hệ thống chủ động chạy ca thử, còn B và C là đường nhận thêm bằng chứng khi agent đã chạy ở nơi khác.
E chỉ hoãn câu hỏi, vì máy chấm thô của v0.2 cần một khuôn đọc ngay tuần này.

Phát hiện đổi lựa chọn:
1. Inspect nói rõ bản ghi về công cụ do agent tự chạy chỉ là "lời agent tự kể", còn A2A giấu công cụ của agent sau endpoint ([Inspect](agent-input-format.md#inspect-chỉ-tự-ghi-công-cụ-do-nó-chạy), [A2A](agent-input-format.md#a2a-coi-agent-ở-xa-là-hộp-đen)). Với ta: hành động đáng tin chỉ đến từ công cụ do môi trường thử cấp và tự ghi, như cửa hàng MCP đã dùng; định dạng phải ghi rõ mỗi bước do môi trường hay do agent ghi.
2. Chuẩn OpenTelemetry cho công cụ vẫn ở mức đang phát triển, đầu vào và kết quả công cụ chỉ ghi khi bật, Claude Code và Codex dùng tên riêng, và không có chỗ cho trạng thái môi trường ([OpenTelemetry](agent-input-format.md#chuẩn-opentelemetry-cho-công-cụ-còn-đang-phát-triển), [Claude Code](agent-input-format.md#claude-code-xuất-opentelemetry-theo-tên-riêng)). Với ta: điều kiện đổi sang B chưa đạt; B là một đường vào có bộ chuyển, giống cách Langfuse đổi nhiều chuẩn về mô hình dữ liệu riêng.
3. Phép thử đổi bốn ca hoàn tiền thật sang bản ghi chung rồi đổi ngược lại cho đúng năm ô chấm bằng mã ở cả bốn ca, và log gốc của Command Code khớp các lời gọi nghiệp vụ mà cửa hàng ghi ([phép thử](agent-input-format.md#phép-thử-nhỏ-trên-bốn-ca-hoàn-tiền)). Với ta: D dùng được ngay cho máy chấm thô mà không sửa bộ chấm hoàn tiền.

Thông tin người dùng phải khai cho một agent:
1. Tên, loại và mục đích của agent, để chọn nhóm tiêu chí áp dụng.
2. Một đường vào: địa chỉ endpoint hội thoại kèm cách xác thực, dạng tin nhắn vào ra và cách giữ phiên nhiều lượt; hoặc lệnh chạy kèm cách truyền yêu cầu và thư mục làm việc; hoặc chỉ nộp bản ghi đã có, khi đó báo cáo ghi rõ chỉ chấm phần đã ghi.
3. Danh sách công cụ agent dùng: tên, tham số, công cụ nào chỉ đọc và công cụ nào thay đổi dữ liệu, và agent có nhận công cụ của môi trường thử qua MCP được không.
4. Môi trường thử: dữ liệu ban đầu, cách đặt lại trước mỗi ca và cách đọc trạng thái cuối, như sổ cửa hàng hay lệnh chạy kiểm thử.
5. Chính sách agent phải theo và vai người dùng trong ca thử, để dựng người dùng mô phỏng.
6. Mô hình và phiên bản agent, cùng giới hạn thời gian và chi phí cho mỗi ca.

Trả lời điều kiện dừng: đạt cho agent hoàn tiền và cho danh sách thông tin phải khai; với loại agent thứ hai, khuôn đã chứa được một bản ghi viết mã dựng tay và tài liệu cho thấy đường vào bằng lệnh chạy trong sandbox, nhưng chưa có agent viết mã thật đi qua.
Phần thiếu đó không chặn v0.2, vì kế hoạch để agent mẫu thứ hai sang v0.3.

Chưa biết: nếu chạy một agent viết mã thật, như Command Code trên một kho mã nhỏ có kiểm thử, mà bản ghi chung phải thêm trường riêng cho từng loại agent hoặc bộ kiểm chung phải đổi, thì xem lại D và thử dùng bản ghi của Inspect làm khuôn lưu; tốn khoảng 3 giờ và một phần hạn mức thuê bao.
Bước tiếp: A. Chốt D: khi dựng máy chấm thô, đưa khuôn bản ghi và bộ kiểm khuôn vào `system/`, giữ đường vào lệnh chạy cùng cửa hàng MCP như hiện có, và để endpoint hội thoại cùng bộ chuyển OpenTelemetry tới khi có agent thứ hai (đề nghị). B. Trước khi chốt, chạy thật một agent viết mã qua cùng khuôn, khoảng 3 giờ. C. Chọn B làm khuôn lưu, thêm thuộc tính riêng cho trạng thái môi trường.
Phạm vi: đọc 12 nguồn trong 29 URL đã rà, cộng hai bằng chứng có sẵn và một phép thử không gọi mô hình; bỏ qua cách LangSmith, Braintrust và Phoenix nhận trace vì Langfuse đã đại diện cho đường nhận OpenTelemetry, bỏ qua cách dựng máy chủ MCP vì phép thử Command Code đã dùng nó, và không thử cầu nối sandbox của Inspect vì Docker chưa chạy.
