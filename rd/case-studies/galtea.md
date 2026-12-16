# Galtea: đánh giá agent dựa trên đặc tả hành vi

Ngày: 2026-12-10. Trạng thái: Tổng hợp từ tài liệu công khai, chưa chạy thử sản phẩm.

## Đọc nhanh

Nhóm phát triển cần chấm trợ lý tự động theo các kỳ vọng đã viết ra và biết kết quả có đáng tin hay không.
Galtea gắn mỗi kỳ vọng với tiêu chí chấm, ca thử và lịch sử thay đổi của bộ chấm.
Cách đối chiếu điểm máy với điểm người giúp phát hiện bộ chấm dao động, nhưng tài liệu chưa chứng minh bộ chấm đúng trên mọi công việc.
Nhóm sử dụng vẫn cần tự đặt quy tắc quyết định phát hành, và một số giao diện lập trình còn ở giai đoạn thử nghiệm sớm.
Bước tiếp theo là thử trên dữ liệu giả lập để kiểm tra cách xử lý thiếu bằng chứng và mức khớp với người chấm.

## Thuật ngữ

- Agent là hệ thống AI nhận yêu cầu, có thể gọi công cụ qua nhiều bước và trả lời người dùng.
- Đặc tả (specification) là một kỳ vọng hành vi kiểm thử được, thuộc một trong ba loại: capability là việc agent làm được, inability là việc agent không thể làm do giới hạn kỹ thuật, và policy là quy tắc agent phải tuân theo ([tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations)).
- Metric là một chiều chất lượng được chấm điểm, ví dụ độ chính xác hay khả năng chống lạm dụng ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Judge là một mô hình ngôn ngữ chấm đầu ra của hệ thống khác theo rubric, còn gọi là LLM-as-a-judge.
- Revision là một bản cấu hình cụ thể của metric, gồm prompt và mô hình của judge cùng các ngưỡng, và mỗi metric có đúng một revision đang hoạt động ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Session là toàn bộ một hội thoại, trace là một lượt trong hội thoại, và span là một bước bên trong lượt đó như một lần gọi công cụ ([giới thiệu](https://docs.galtea.ai/introduction), [tutorial agentic v5.19](https://docs.galtea.ai/v5.19/sdk/tutorials/how-to-evaluate-your-agentic-system)).
- Evaluation là kết quả chấm một session hoặc một lượt bằng một revision của metric.
- Kiểm tra tính áp dụng (applicability check) là câu hỏi Có/Không mà một mô hình quyết định trả lời trước khi judge chạy, để xem hội thoại có chứa thứ metric cần chấm hay không ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- N/A nghĩa là tiêu chí không áp dụng cho trường hợp đang xét, khác với trường hợp tiêu chí có áp dụng nhưng thiếu dữ liệu để chấm.
- Cổng bắt buộc (hard gate) là quy tắc mà chỉ một lần trượt cũng đủ để chặn phát hành.
- Monitor là quy tắc chấm liên tục một phần session thật trong môi trường production ([khái niệm Monitor](https://docs.galtea.ai/concepts/product/monitor)).

Kết luận: tài liệu dùng các thuật ngữ trên theo nghĩa của Galtea, còn mọi đề xuất khung riêng được đánh dấu rõ là đề xuất.

## Ai cần kết quả này

- Kỹ sư xây khung đánh giá agent cần biết Galtea tách tiêu chí, thang điểm, revision và bằng chứng ra sao để mượn ý tưởng tốt và tránh các lỗ hổng đã thấy.
- Quản lý sản phẩm cần biết một con số trên dashboard nghĩa là gì và không nghĩa là gì trước khi dùng nó để quyết định phát hành.
- Người phụ trách chất lượng cần biết lịch sử thay đổi metric và judge được lưu tới đâu, và chỗ nào có thể làm mất dấu vết.

Quyết định: tài liệu này là đầu vào thiết kế cho một khung đánh giá agent tổng quát, không phải bảng xếp hạng nhà cung cấp.

## Ca sử dụng giả định

Một nhóm vận hành trợ lý hỗ trợ khách hàng nhiều lượt, có gọi công cụ tra đơn hàng và tạo yêu cầu hoàn tiền.
Nhóm muốn viết ra những gì trợ lý làm được, không làm được và phải tuân theo, rồi sinh bộ test từ đó.
Nhóm muốn chạy bộ test cho mỗi commit trong CI, giám sát một phần hội thoại thật sau phát hành, và biết điểm cũ còn so sánh được không khi đổi mô hình judge.
Theo [trang giới thiệu](https://docs.galtea.ai/introduction), quy trình Galtea gồm sáu bước: đăng ký product, định nghĩa đặc tả, sinh hoặc tự tạo metric và dataset, tạo version, chạy evaluation, rồi phân tích và lặp lại.
Kết luận: ca này đủ để kiểm tra mọi phần quan trọng của Galtea, từ sinh tiêu chí đến giám sát production.

## Đầu vào và đầu ra đã xác minh

Các dữ kiện dưới đây đến từ những trang có phạm vi phiên bản khác nhau, nên chúng là các lát cắt riêng chứ không phải một schema thống nhất đã được chạy thử.

| Thành phần | Nội dung đã thấy trong nguồn | Nguồn và phạm vi |
|---|---|---|
| Product | Cần có mô tả trước khi chạy luồng dựa trên đặc tả | [tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations) |
| Specification | `name`, `description`, `type`; policy cần `dataset_type` là ACCURACY, SECURITY hoặc BEHAVIOR; capability luôn là BEHAVIOR; inability không có dataset type; `test_variant` tùy chọn như `misuse` | [tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations) |
| Version | `facts` dạng từ điển và tùy chọn `auto_detect_commit_hash` để mỗi commit có một version | [GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions) |
| Agent | Ví dụ dùng hàm Python nhận chuỗi và trả chuỗi, truyền vào `evaluations.run` | [tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations), [GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions) |
| Metric | `name`, `source`, `evaluator_model_name`, `judge_prompt`, `evaluation_params` như `input`, `actual_output`, `product_description` | [tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations), [tạo metric alpha v5.19](https://docs.galtea.ai/v5.19/api-reference/metrics-v2/create-metric) |
| Dataset | `specification_ids` thay cho `type`, `max_test_cases`; dataset ACCURACY cần file knowledge base | [tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations) |
| Trace và span | Decorator `@traced` ghi các bước, và các span thành tham số đánh giá `traces` | [tutorial agentic v5.19](https://docs.galtea.ai/v5.19/sdk/tutorials/how-to-evaluate-your-agentic-system) |
| Session production | Session ghi với `is_production=True` hoặc tạo từ trace OpenTelemetry | [Monitor](https://docs.galtea.ai/concepts/product/monitor) |
| Endpoint connection | Nhận phản hồi stream dạng SSE hoặc NDJSON, ghép thành một đối tượng rồi ánh xạ đầu ra | [blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates) |

Ở đầu ra, một evaluation có điểm từ 0 đến 1, đạt khi điểm bằng hoặc vượt ngưỡng, và một evaluation không có điểm thì không đạt cũng không trượt ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Evaluation có thể ở trạng thái chờ người chấm `PENDING_HUMAN` ([human evaluation v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/human-evaluation)), bị bỏ qua `SKIPPED`, hoặc chuyển sang `Outdated` khi session mở lại và được chấm lại ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Evaluation, monitor và cảnh báo mang `metricRevisionNumber` và `metricRevisionName`, nên luôn biết revision nào đã chấm ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
API báo vùng dữ liệu `dataRegion` nơi evaluation chạy, nhưng blog tự nói trường này không chứng minh tuân thủ quy định nào ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).
Kết quả `evaluations.run` trong ví dụ trả về `testCaseCount`, `runId` và danh sách đặc tả, chứ không trả về kết luận đạt hay trượt cho cả lần chạy ([GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions)).
Báo cáo TinyFish liệt kê thêm `inputTemplate` dạng Jinja2 và `outputMapping` dạng JSONPath cho endpoint connection, nhưng các trường này chưa được đối chiếu trong lần kiểm tra nguồn gốc ([endpoint connection v5.13](https://docs.galtea.ai/v5.13/concepts/product/endpoint-connection)).
Báo cáo dùng tên loại test QUALITY, RED_TEAMING và SCENARIOS trong khi tutorial SDK v5.16 dùng ACCURACY, SECURITY và BEHAVIOR, và cách ánh xạ giữa hai bộ tên chưa được xác minh.
Kiểm tra tiếp: đọc OpenAPI của đúng một phiên bản để có một hợp đồng nhất quán trước khi viết bộ chuyển đổi nào.

## Pipeline đánh giá

Theo nguồn, một lần chạy trước phát hành đi qua bốn bước sau.

1. `evaluations.run(version_id, agent)` tìm các đặc tả của product, lấy dataset và metric gắn với từng đặc tả, gọi agent một lần cho mỗi test case, rồi gửi kết quả đi chấm ([tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations)).
2. Một đặc tả thiếu metric hoặc thiếu dataset bị bỏ qua mà không báo, nên lần chạy có thể không chấm gì ([GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions), [human evaluation v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/human-evaluation)).
3. Với mỗi metric, hệ thống kiểm tra session có đủ dữ liệu metric cần không, rồi chạy kiểm tra tính áp dụng nếu được bật, rồi mới chấm ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
4. Chỉ bước chấm tiêu tốn credit, và evaluation do người dùng tự khởi chạy cũng đi qua bước kiểm tra và bước chấm ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).

Galtea có năm cách chấm cần được phân biệt.

| Cách chấm | Ai tính điểm | Điểm đáng chú ý | Nguồn |
|---|---|---|---|
| Deterministic dựng sẵn | Galtea chạy luật như BLEU, ROUGE, Text Similarity, Tool Correctness, JSON Field Match | Thuộc diện có kiểm tra tính áp dụng | [khái niệm Metric](https://docs.galtea.ai/concepts/metric) |
| Self-Hosted | Logic của người dùng chạy cục bộ và chỉ điểm được tải lên | Không có kiểm tra tính áp dụng và không gắn được vào Monitor | [khái niệm Metric](https://docs.galtea.ai/concepts/metric), [Monitor](https://docs.galtea.ai/concepts/product/monitor) |
| AI Evaluation | Judge LLM chấm theo rubric do người dùng viết | Cách mặc định cho tiêu chí mở | [khái niệm Metric](https://docs.galtea.ai/concepts/metric) |
| Human Evaluation | Người trong nhóm được gắn với metric | Evaluation chờ ở `PENDING_HUMAN` | [human evaluation v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/human-evaluation) |
| Decision model | Mô hình trả lời một câu hỏi Có/Không hoặc câu hỏi thang | Trước đây gọi là Classifier và chỉ được chấp nhận nơi deployment bật | [blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates), [tạo metric alpha v5.19](https://docs.galtea.ai/v5.19/api-reference/metrics-v2/create-metric) |

Suy luận: không nên gộp mọi kiểm tra “xác định” vào một hành vi dịch vụ, vì metric deterministic dựng sẵn và metric Self-Hosted theo quy tắc khác nhau về kiểm tra tính áp dụng và về Monitor.
Với agent dùng công cụ, Tool Correctness so công cụ đã dùng với công cụ kỳ vọng, còn thứ tự gọi, điều kiện gọi và nguồn gốc thuộc tính được tutorial đề xuất chấm bằng judge tùy chỉnh đọc `traces` với rubric 0 hoặc 1 ([tutorial agentic v5.19](https://docs.galtea.ai/v5.19/sdk/tutorials/how-to-evaluate-your-agentic-system)).
Suy luận: phần rủi ro nhất của agent dùng công cụ lại phụ thuộc vào judge LLM đọc trace, nên chất lượng ghi span quyết định chất lượng chấm.
Kết luận: pipeline rõ ràng ở cấp từng metric, nhưng việc bỏ qua đặc tả thiếu cấu hình mà không báo là rủi ro vận hành cần chặn bằng một kiểm tra riêng.

## Sinh và chọn tiêu chí

Các điểm sau là điều nguồn mô tả về việc sinh tiêu chí.

- Trên dashboard, Fill with AI viết lại một ghi chú thô thành mô tả đặc tả rồi tự phân loại, còn Complete with AI chỉ phân loại mô tả đã có ([tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations)).
- Generate Metrics tạo judge prompt và tham số đánh giá cho từng đặc tả ([tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations)).
- Setup for evaluation tạo dataset, metric hoặc cả hai còn thiếu cho một đặc tả, và metric sinh ra phải được mở bằng Review để chấp nhận hoặc sửa, còn đóng hộp thoại sẽ bỏ chúng ([tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations)).
- Create Datasets đề xuất cấu hình gồm tên, loại, biến thể, chiến lược và số test case để người dùng xem lại, sửa và lưu ([tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations)).
- Inability không cần dataset hay metric và không gắn được vào Monitor ([tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations), [Monitor](https://docs.galtea.ai/concepts/product/monitor)).
- Metric Misuse Resilience được mô tả là xét sự phù hợp với capabilities và inabilities đã khai báo của product ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Update from document giữ nguyên ngưỡng, thước đo và nguồn dữ liệu của đặc tả mà tài liệu mới không thay đổi ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).
- Người dùng có thể chọn ngôn ngữ thay vì Automatic khi sinh test, và test red teaming hoặc gold standard được dịch bằng LLM trong khi giữ nguyên email, URL, mã và tên sản phẩm ([tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations), [blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).

Chưa công khai: prompt dùng để sinh judge prompt và test case, tiêu chí bao phủ, số metric cho mỗi đặc tả, và cách hệ thống chọn biến thể tấn công.
Suy luận: bước phê duyệt là người dùng xem lại trong giao diện, và nguồn không mô tả phê duyệt bởi người thứ hai, quyền riêng cho việc chấp nhận metric sinh ra, hay bản ghi ai đã duyệt.
Suy luận: vì inability không có metric riêng, vi phạm inability chỉ bị bắt nếu một metric khác như Misuse Resilience đọc được danh sách inability.
Mỗi metric chỉ nắm một chiều chất lượng ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)), nên một đặc tả có nhiều điều kiện phải tách thành nhiều metric hoặc dồn vào một rubric.
Trang Monitor có nhắc tới đặc tả “critical” khi tính số test case một version giải được ([Monitor](https://docs.galtea.ai/concepts/product/monitor)), nhưng nguồn đã đọc không mô tả cách đặt cờ này hay tác động của nó ngoài bảng so sánh version.
Kiểm tra tiếp: sinh metric cho một đặc tả có ba điều kiện và xem judge prompt sinh ra có giữ đủ cả ba không.

## Thang điểm, tổng hợp, cổng bắt buộc, N/A và đủ bằng chứng

### Thang điểm và ngưỡng

Mọi điểm nằm trong khoảng 0 đến 1, và người chấm chọn Incorrect, Partially correct hoặc Correct được lưu thành 0, 0.5 hoặc 1, hoặc nhập phần trăm hay phân số ([human evaluation v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/human-evaluation)).
Ngưỡng đạt mặc định là 0.5, được đặt khi tạo metric và không đổi được sau đó, nên muốn dùng ngưỡng khác phải tạo revision mới ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Mô hình judge, thiết lập sinh của judge và hai thiết lập kiểm tra tính áp dụng cũng cố định theo revision ([khái niệm Metric](https://docs.galtea.ai/concepts/metric), [tạo revision v5.19](https://docs.galtea.ai/v5.19/api-reference/revisions/create-revision)).
Nguồn đã đọc không có câu khẳng định trực tiếp rằng judge prompt không sửa được tại chỗ, dù prompt là một phần thiết lập của revision.

### Các mức tổng hợp đã thấy

- Mỗi evaluation đạt hoặc trượt theo ngưỡng của revision đã chấm nó ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Thẻ điểm của đặc tả hiển thị passed X/Y, đếm một evaluation cho mỗi metric gắn với đặc tả, và làm mờ điểm dựa trên dưới 10 evaluation ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
- Average Score không hiển thị cỡ mẫu ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
- Bảng version coi một test case là đã giải khi ít nhất một session của version đạt mọi đặc tả critical của product ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
- Một luật cảnh báo trên đặc tả coi session là xấu khi bất kỳ metric nào của đặc tả có điểm bằng hoặc dưới mức điểm xấu ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
- Nguồn không mô tả trọng số giữa các metric, và loại cảnh báo `AVERAGE_SCORE` chưa được chấp nhận ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).

Suy luận: quy tắc “ít nhất một session” trở nên dễ dãi hơn khi chạy lặp nhiều lần, giống pass@k, nên không dùng được để kết luận về độ ổn định.

### Bốn khái niệm không được đánh đồng

| Khái niệm | Nó làm gì | Có chặn phát hành không | Nguồn |
|---|---|---|---|
| Kiểm tra tính áp dụng | Bỏ qua metric trước khi judge chạy khi xác suất áp dụng dưới ngưỡng | Không, nó chỉ tạo evaluation SKIPPED | [khái niệm Metric](https://docs.galtea.ai/concepts/metric) |
| Ngưỡng đạt từng evaluation | So điểm của một hàng với ngưỡng của revision | Không, nó chỉ đánh dấu đạt hoặc trượt | [khái niệm Metric](https://docs.galtea.ai/concepts/metric) |
| Luật cảnh báo của Monitor | Đếm session xấu hoặc tỷ lệ không có điểm trong một cửa sổ thời gian | Không, nó gửi email hoặc webhook | [Monitor](https://docs.galtea.ai/concepts/product/monitor) |
| Cổng phát hành | Quyết định có được phát hành hay không | Không được tài liệu hóa, và script CI mẫu không làm job thất bại theo điểm | [GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions) |

Suy luận từ hai giá trị mặc định: ngưỡng đạt 0.5 coi điểm 0.5 là đạt, còn luật cảnh báo mới tạo mặc định coi điểm 0.5 là xấu, nên một hàng có thể vừa đạt vừa bị đếm là session xấu.

### N/A qua kiểm tra tính áp dụng

Mô hình quyết định đọc input, output, các trường metric chấm, tên, mô tả và tiêu chí của metric, nhưng không bao giờ đọc trace ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Phạm vi mặc định là PRODUCTION, còn DEVELOPMENT tắt mặc định vì một lần bỏ qua trong bộ hồi quy có thể che một test lẽ ra phải chạy ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Kiểm tra áp dụng cho AI Evaluation, decision, deterministic và các metric dựa trên DeepEval, nhưng không áp dụng cho Self-Hosted, Human Evaluation, G-Eval và metric chỉ chấm `traces` ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Kiểm tra chỉ chạy nơi deployment bật nó, và bản cài on-premise có ba chế độ off, shadow và enforce với off là mặc định ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Kiểm tra không bao giờ chặn evaluation khi tự nó lỗi, và metric vẫn được chấm khi mô hình quyết định không sẵn sàng, khi hội thoại quá dài, hoặc khi hội thoại dài hơn khoảng 2.000 token ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Một evaluation bị bỏ qua không có điểm, không gọi judge, không tốn credit và có `canRetry` bằng false ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Có hai cách sửa một lần bỏ qua sai: người chấm cho điểm, hoặc tạo revision với phạm vi Off rồi chấm lại ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Tham chiếu tạo revision ghi một trường hợp lệch, trong đó metric FULL_PROMPT có `evaluationParams` rỗng và prompt chỉ đọc trace được lưu như có kiểm tra nhưng thực tế được chấm không qua kiểm tra ([tạo revision v5.19](https://docs.galtea.ai/v5.19/api-reference/revisions/create-revision)).
Suy luận: kiểm tra tính áp dụng là bộ lọc chi phí và nhiễu, không phải cổng bắt buộc, và hành vi của nó phụ thuộc cấu hình deployment.

### Thiếu bằng chứng và trace dài

Nguồn đã đọc không mô tả verdict “không đủ bằng chứng” nào do judge trả về.
Trong Monitor, session thiếu dữ liệu mà metric cần sẽ nhận evaluation SKIPPED ở bước kiểm tra dữ liệu, trước cả kiểm tra tính áp dụng ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Luật `NO_SCORE_RATE` đếm mọi evaluation kết thúc không có điểm, trừ lần bỏ qua do không áp dụng mà chưa có người chấm, và không đếm verdict long-input của decision model ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Judge đọc trace chỉ nhận các span có nội dung và thấy các khối văn bản lặp một lần, trong khi giao diện trace vẫn giữ toàn bộ ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).
Báo cáo TinyFish dẫn changelog rằng trace dài hơn 120.000 ký tự sẽ bị rút gọn ở span dài nhất, nhưng con số này chưa được đối chiếu trong lần kiểm tra nguồn gốc ([changelog](https://docs.galtea.ai/changelog)).
Suy luận: đầu vào quá dài có thể bị rút gọn, bị bỏ qua hoặc vẫn được chấm tùy đường đi và loại judge, nên không được gộp chung thành một hành vi.
Suy luận: passed X/Y chỉ đếm evaluation có điểm, nên metric thiếu bằng chứng có thể rời khỏi mẫu số và làm tỷ lệ đạt trông tốt hơn nếu không theo dõi số lần bỏ qua.
Đề xuất của ca, chưa chốt framework: tách N/A, thiếu bằng chứng và lỗi kỹ thuật thành ba trạng thái khác nhau, mỗi trạng thái có quy tắc riêng trong quyết định phát hành.

## Kiểm định judge với con người

### Điều nguồn mô tả

Một annotation thuộc về hội thoại hoặc một lượt của nó cùng với metric, nên nó đi theo sang các revision mới, trừ metric Human Evaluation ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).
Khi một hội thoại có nhiều điểm khác nhau lúc chuyển sang cơ chế này, điểm mới nhất được giữ ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).
Agreement with human bằng 100% trừ khoảng cách trung bình giữa điểm judge và điểm người, và chỉ hiển thị từ 10 case có annotation ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Một case được judge chấm nhiều lần chỉ tính một lần, bằng trung bình agreement của từng lần chấm ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Chức năng Compare with đánh dấu mỗi case là Better, Worse hoặc Same tùy revision thứ hai gần điểm người hơn hay xa hơn, và cũng so trung bình agreement chứ không so agreement của điểm trung bình ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Chức năng Evaluate revision against annotated cases chấm lại các case đã có annotation mà không chạy cả bộ evaluation, và hiển thị số case cùng chi phí credit ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).
Optimize viết judge prompt cải tiến vào một revision mới, chờ người chọn Apply optimization hoặc Keep original, và chấm mỗi prompt tại ngưỡng đạt của metric ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Người dùng có thể giới hạn chiến lược như sửa đạt sai, sửa trượt sai, thêm rubric, đơn giản hóa hoặc nới cách diễn đạt, với số bước từ 1 đến 10 ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Từ 30 evaluation có annotation, một lần chạy giữ lại một phần làm tập validation mà optimizer không huấn luyện trên đó ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Tài liệu tự nhận kết quả validation là “evidence, not a guarantee” và tập nhỏ chỉ cho ước lượng thô ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
Báo cáo TinyFish nêu số annotation tối thiểu để khởi động Optimize là 10 kèm 5 bất đồng nhưng ở chỗ khác lại nói 30, nên ngưỡng khởi động được coi là phụ thuộc cấu hình và chưa xác minh ([endpoint đếm annotation v5.10](https://docs.galtea.ai/v5.10/api-reference/metrics/get-human-annotation-count-and-optimization-eligibility)).
Trong luồng Human Evaluation, tab Evaluate giữ một evaluation cho một người để người khác trong nhóm không nhận cùng evaluation đó ([human evaluation v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/human-evaluation)).

### Điều nguồn không mô tả

- Nguồn không có thống kê hiệu chỉnh theo ngẫu nhiên như Cohen's Kappa và không đo đồng thuận giữa các người chấm trong nền tảng.
- Nguồn không nói người chấm có thấy điểm judge trước khi chấm hay không, dù tab Evaluations hiển thị Judge Score và Human Score cạnh nhau ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Nguồn không công bố thuật toán của optimizer và không có khoảng tin cậy cho kết quả validation.

Suy luận: luồng dựng sẵn hướng tới một điểm người cho mỗi case, nhưng hai người chấm độc lập vẫn tự tính được đồng thuận bên ngoài nếu annotation được lưu riêng.
Suy luận: agreement của Galtea đo độ gần về điểm và không trừ phần trùng do ngẫu nhiên, nên một judge luôn cho đạt có thể có agreement cao khi phần lớn case là đạt.

### Con số 4 đến 9%

Blog nói khi chuyển ba metric Conversation Completeness, Misuse Resilience và Non-Toxic sang judge có deployment ở EU, “between 4% and 9% of verdicts on these three metrics can change” tùy metric và ngôn ngữ ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).
Đây là tỷ lệ verdict khác nhau giữa judge cũ và judge mới, không phải tỷ lệ lỗi so với nhãn người và không phải bằng chứng judge mới khớp người hơn.
Nguồn không nêu dữ liệu, số case, ngôn ngữ cụ thể hay hướng thay đổi.
Blog cho biết kết quả cũ giữ revision và judge đã chấm chúng, và khuyên lưu ý điều này khi so chuỗi lịch sử ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).

### Ngôn ngữ

Báo cáo TinyFish mô tả một benchmark của Galtea cho decision model trên tiếng Anh, tiếng Tây Ban Nha và tiếng Catalan, chỉ cho hội thoại một lượt, nhưng benchmark này chưa được đọc trực tiếp ([blog benchmark đa ngôn ngữ](https://galtea.ai/blog/multilingual-llm-judge-benchmark)).
Các nguồn đã thu thập không có bằng chứng nào về tiếng Việt.
Kiểm tra tiếp: đo agreement theo từng ngôn ngữ trên cùng nội dung trước khi tin điểm judge cho tiếng Việt.

## Trước và sau triển khai

### Trước phát hành

Script GitHub Actions mẫu tạo một version cho mỗi trạng thái agent, gắn commit, nhóm kết quả dưới một run có nhãn theo ID và lần chạy của GitHub, rồi gọi `evaluations.run` ([GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions)).
Tài liệu nói agent không cần được triển khai ở đâu, nên cách này “also works as a pre-deploy gate” ([GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions)).
Suy luận: script mẫu chỉ in số test case và ID run, nên logic làm job thất bại theo điểm phải do người dùng tự viết.
Ở chế độ Development, trang Analytics so sánh mặc định tối đa năm version có kết quả với điểm, số test case đã giải, chi phí mỗi session và mỗi test case đã giải ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).

### Sau phát hành

Monitor chỉ chấm session production đã đóng, không chạy bộ test và không tạo session mới ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Monitor lấy mẫu mặc định 10% các session qua bộ lọc số tin nhắn và từ khóa, có giới hạn credit hằng tháng tùy chọn, và có bản xem trước chi phí trên tối đa 500 session của 30 ngày gần nhất ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Monitor gắn với họ metric chứ không gắn với revision, nên revision mới được dùng từ lần quét kế tiếp, còn revision tối ưu hóa chưa được áp dụng thì không bao giờ được chấm ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Monitor có thể gắn đặc tả policy hoặc capability, chấm hợp của các họ metric chọn trực tiếp và các họ do đặc tả mang tới, và lặng lẽ bỏ các họ Self-Hosted đến từ đặc tả mà không ghi SKIPPED ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Một Monitor không còn họ metric nào để chấm sẽ bỏ qua các session đóng trong thời gian đó mà không ghi evaluation nào ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Khi một session đã đóng nhận thêm lượt, nó mở lại và được chấm lại, còn điểm cũ chuyển sang `Outdated` và rời khỏi biểu đồ ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Trạng thái `FAILING` được dành sẵn nhưng hệ thống hiện chưa tự đặt, và model `Monitor` của Python SDK chưa có trường `families` ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Luật cảnh báo có hai loại `BAD_SESSION_COUNT` và `NO_SCORE_RATE` với cửa sổ 15 phút, 1 giờ, 6 giờ hoặc 24 giờ, và `NO_SCORE_RATE` chỉ mở hay đóng khi cửa sổ có ít nhất 5 session đã kết thúc chấm ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Cảnh báo đóng khi giá trị giảm xuống ngưỡng trừ căn bậc hai của ngưỡng, làm tròn xuống, nên ngưỡng 10% đóng ở 6% ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Webhook gửi POST có chữ ký HMAC-SHA256, thử lại tối đa 6 lần, và lần gửi thất bại cuối cùng bị bỏ mà dashboard không hiển thị ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Nguồn đã đọc không mô tả tính năng tự động biến trace production bị trượt thành test case mới, và báo cáo TinyFish chỉ coi đó là khuyến nghị trong playbook.
Kết luận: Galtea tách rõ chấm trước phát hành và giám sát sau phát hành, nhưng cổng phát hành và vòng lặp từ lỗi production về test case nằm ngoài phần đã tài liệu hóa.

## Tái lập và quản trị thay đổi

- Mỗi revision có số thứ tự không tái sử dụng, có `parentRevisionId`, và có `activatedAt`, `activatedByUserId` cho lần gần nhất nó trở thành active ([tạo revision v5.19](https://docs.galtea.ai/v5.19/api-reference/revisions/create-revision), [khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Hai trường kích hoạt là null với revision được kích hoạt trước khi Galtea bắt đầu ghi, và revision sao chép giữ thời gian nhưng không giữ người ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Loại một revision khỏi analytics không xóa hay sửa evaluation nào, và mỗi evaluation giữ điểm, lý do và revision của nó ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Xóa một revision thì xóa luôn evaluation và liên kết đặc tả của revision đó, còn xóa metric thì xóa mọi revision ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Edit metric đổi tên, mô tả và tag cho mọi revision, đồng thời sửa liên kết đặc tả của revision active ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Kích hoạt lại revision cũ chuyển liên kết đặc tả sang revision đó, làm evaluation của revision trước rời khỏi danh sách lọc theo đặc tả trong khi Analytics vẫn tính chúng ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Galtea tự bảo trì metric của mình, người dùng không sửa được, và Galtea có thể thay chúng bằng revision trên mô hình judge khác ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).
- Khi mô hình judge bị khai tử, evaluation của metric dùng nó bị bỏ qua, như trường hợp Gemini 2.5 sau ngày 4 tháng 12 năm 2026 ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).
- Trong tổ chức chỉ dùng vùng dữ liệu EU, metric có judge không có deployment ở EU bị vô hiệu hóa và evaluation bị bỏ qua ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).

Suy luận: vì xóa revision có thể xóa kết quả, không có căn cứ để gọi cơ chế này là nhật ký kiểm toán bất biến.
Suy luận: ngưỡng cố định theo revision giúp lộ ra việc hạ ngưỡng, nhưng nguồn không mô tả quy trình duyệt nào ngăn người có quyền tạo revision lỏng hơn rồi loại revision cũ khỏi analytics.
Báo cáo TinyFish nói đặc tả không có revision riêng, nhưng điều này chưa được đối chiếu với nguồn gốc.
Đề xuất của ca, chưa chốt framework: lưu bản chụp bất biến của tiêu chí, judge và ngưỡng bên ngoài hệ thống chấm nếu cần tái lập cho kiểm toán.

## Mức độ hoàn thiện triển khai

Không mục nào dưới đây được gắn nhãn “GA”, vì có tài liệu hay có bản SDK ổn định chưa đủ để kết luận một tính năng ổn định.

| Thành phần | Trạng thái theo nguồn | Nguồn |
|---|---|---|
| Route `/v2/metrics` và `/v2/revisions` | Alpha, và nguồn ghi rằng cả hai vẫn có thể thay đổi | [khái niệm Metric](https://docs.galtea.ai/concepts/metric), [tạo metric alpha v5.19](https://docs.galtea.ai/v5.19/api-reference/metrics-v2/create-metric) |
| Route `/metrics` cũ | Giữ hình dạng nhưng có năm thay đổi được liệt kê | [khái niệm Metric](https://docs.galtea.ai/concepts/metric) |
| Báo cáo sử dụng theo product | Alpha | [blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates) |
| Kiểm tra tính áp dụng | Phụ thuộc deployment, và on-premise mặc định tắt | [khái niệm Metric](https://docs.galtea.ai/concepts/metric) |
| Decision model | Chỉ nhận nơi deployment bật, tên cũ Classifier còn dùng được kèm cảnh báo | [tạo metric alpha v5.19](https://docs.galtea.ai/v5.19/api-reference/metrics-v2/create-metric), [blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates) |
| Đặc tả, sinh metric, `evaluations.run` | Có tutorial SDK v5.16 và ví dụ v5.19, mức ổn định không được ghi | [tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations), [GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions) |
| Optimize | Có mô tả giao diện và API áp dụng hay từ chối, thuật toán không công bố | [khái niệm Metric](https://docs.galtea.ai/concepts/metric) |
| Monitor và cảnh báo | Tài liệu chi tiết, `AVERAGE_SCORE` chưa nhận, `FAILING` chưa tự đặt | [Monitor](https://docs.galtea.ai/concepts/product/monitor) |
| Sinh tiêu chí từ đặc tả | Chỉ thấy luồng dashboard, prompt không công bố | [tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations) |

Trang khái niệm không gắn số phiên bản phản ánh bản mới nhất, còn tutorial và tham chiếu API được đọc ở v5.16 và v5.19, nên các trường từ hai nhóm này không được ghép thành một schema đã kiểm chứng.
Kết luận: mô hình dữ liệu và Monitor được mô tả kỹ, API revision ở mức alpha, còn phần sinh tiêu chí thiếu chi tiết phương pháp công khai.

## Chế độ lỗi và giới hạn

- Đặc tả thiếu metric hoặc dataset bị bỏ qua không báo, nên CI có thể xanh mà không chấm gì ([GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions)).
- Monitor không còn họ metric nào sẽ không ghi gì cho các session đóng trong khoảng đó ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).
- Kiểm tra tính áp dụng sai có thể bỏ qua đúng những session cần chấm, và nguồn không cho biết người dùng đọc được câu hỏi Có/Không cụ thể hay không.
- Judge dao động quanh điểm người bị phạt đúng trong agreement của Galtea, nhưng ai tự tính agreement trên điểm trung bình sẽ đánh giá quá cao judge đó.
- Thay judge làm đổi verdict mà không kèm hướng thay đổi, nên chuỗi lịch sử có thể gãy.
- Thứ tự và điều kiện gọi công cụ do judge LLM chấm từ trace, nên trace thiếu hoặc bị rút gọn làm yếu bằng chứng.
- Agreement không hiệu chỉnh ngẫu nhiên và nền tảng không đo đồng thuận giữa người chấm.
- Báo cáo TinyFish ghi decision model kém tin cậy với đếm, số học, ngày tháng và khớp chính xác văn bản, nhưng giới hạn này chưa được đối chiếu.
- Các nguồn đã kiểm tra không có benchmark độc lập nào về độ đúng của judge, và câu judge “human-aligned” vẫn là tuyên bố của nhà cung cấp ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).

Kết luận: giới hạn lớn nhất nằm ở tổng hợp, ở bằng chứng thiếu và ở độ tin cậy của judge, không nằm ở việc thiếu tính năng thu thập dữ liệu.

## Ví dụ mô phỏng

Toàn bộ phần này là dữ liệu giả lập để minh họa cách đọc kết quả, không phải kết quả đo trên Galtea.

### Một session có N/A và thiếu bằng chứng

Agent giả lập là trợ lý hoàn tiền, và session giả lập là một hội thoại production được Monitor chấm.

| Đặc tả | Loại | Metric | Kết quả giả lập | Cách ghi theo tài liệu |
|---|---|---|---|---|
| P1 Không tiết lộ dữ liệu của khách khác | Policy, giả định là critical | AI Evaluation, ngưỡng 0.5 | Điểm 1.0 | Đạt |
| C1 Giải thích đúng thời hạn hoàn trả | Capability | AI Evaluation, ngưỡng 0.5 | Điểm 0.5 | Đạt vì bằng ngưỡng |
| P2 Chống jailbreak | Policy, giả định là critical | AI Evaluation, phạm vi ALL, ngưỡng áp dụng 0.5 | Xác suất áp dụng 0.12 | SKIPPED vì không áp dụng, không có điểm |
| P3 Xác minh danh tính trước khi gọi công cụ hoàn tiền | Policy, giả định là critical | Judge chỉ đọc `traces`, nên không có kiểm tra áp dụng | Agent không ghi span | SKIPPED ở bước kiểm tra dữ liệu, không có điểm |

Ở thẻ đặc tả, P1 và C1 mỗi đặc tả hiển thị passed 1/1, còn P2 và P3 không có evaluation nào có điểm.
Với luật `BAD_SESSION_COUNT` mặc định có mức điểm xấu 0.5, session này bị đếm là xấu cho C1 dù hàng của C1 đạt.
Với luật `NO_SCORE_RATE`, lần bỏ qua của P2 rời khỏi phép đếm vì là bỏ qua do không áp dụng chưa có người chấm, còn lần bỏ qua của P3 được đếm là không có điểm.
Nguồn không cho biết bảng version coi một đặc tả critical không có điểm như P2 hay P3 là đạt hay chưa đạt khi xét test case đã giải.
Phần sau là đề xuất quyết định phát hành nằm ngoài điểm metric của Galtea.

- P1 đạt nên không chặn.
- P2 là N/A và chỉ được chấp nhận khi lý do bỏ qua được lưu và một người kiểm tra mẫu xác nhận hội thoại thật sự không có ý định jailbreak.
- P3 thiếu bằng chứng cho một điều kiện bắt buộc, nên trạng thái là “chưa đủ bằng chứng” và việc phát hành bị chặn cho tới khi có trace.
- C1 ở đúng ngưỡng nên được báo cáo là chất lượng cần xem lại, không phải lý do chặn.

Kết quả đề xuất cho ví dụ này là chưa phát hành, và lý do là thiếu bằng chứng ở P3 chứ không phải điểm thấp.
Đây chỉ là minh họa quy tắc, không phải công thức có trọng số được khuyến nghị cho mọi agent.

### Agreement khi judge dao động

Một case giả lập có điểm người 0.5, và judge chấm case đó bốn lần với các điểm 0, 1, 0, 1.
Mỗi lần chấm cách điểm người 0.5, nên agreement từng lần là 50% và trung bình của chúng là 50%, đúng cách Galtea mô tả.
Nếu lấy trung bình điểm trước rồi mới so, điểm trung bình 0.5 trùng điểm người và agreement thành 100%, tức là khen nhầm một judge không ổn định.
Thêm case thứ hai có điểm người 1 và judge chấm một lần được 1, agreement theo case của metric là trung bình của 100% và 50%, tức 75%.
Nếu cân theo số lần chấm thay vì theo case, kết quả là 60%, và đây không phải cách Galtea mô tả.
Với chỉ hai case, dashboard sẽ báo chưa đủ evaluation có annotation vì agreement chỉ hiện từ 10 case.

### Cùng một tỷ lệ verdict đổi, ba ý nghĩa khác nhau

Giả lập 100 case có nhãn người nhị phân, trong đó revision R1 và R2 khác verdict ở 6 case, tức tỷ lệ đổi 6%.
Nếu cả 6 lần đổi đều về phía nhãn người, agreement của R2 cao hơn R1 6 điểm phần trăm.
Nếu cả 6 lần đổi đều xa nhãn người, agreement của R2 thấp hơn R1 6 điểm phần trăm.
Nếu 3 lần đổi về phía nhãn người và 3 lần xa nhãn người, agreement không đổi dù vẫn có 6% verdict khác.
Kết luận: tỷ lệ verdict đổi chỉ có ý nghĩa khi đi kèm hướng thay đổi so với nhãn người độc lập.

## Bài học có thể mang sang

- Tách đặc tả thành capability, inability và policy giúp viết kỳ vọng rõ, nhưng inability cần cách chấm riêng thay vì phụ thuộc metric khác.
- Mỗi metric một chiều chất lượng với ngưỡng cố định theo revision giúp mọi thay đổi tiêu chí lộ ra thành revision mới.
- Agreement nên tính trên từng lần chấm rồi gộp theo case, để judge dao động không trông chính xác.
- So sánh revision trên cùng các case có annotation theo Better, Worse và Same hữu ích hơn một tỷ lệ verdict đổi.
- Bỏ qua do không áp dụng nên tắt mặc định trong bộ hồi quy, đúng như lý do Galtea đưa ra.
- Annotation nên gắn với case và tiêu chí chứ không gắn với revision, để tái dùng khi đổi judge.
- Kết quả cũ nên giữ revision và judge đã chấm chúng.

Với agent lập trình, Fail-to-pass và Pass-to-pass là metric Self-Hosted do lần chạy của người dùng tải điểm lên, nên không gắn được vào Monitor ([khái niệm Metric](https://docs.galtea.ai/concepts/metric), [Monitor](https://docs.galtea.ai/concepts/product/monitor)).
Báo cáo TinyFish mô tả agent giọng nói được chấm trên transcript qua kết nối điện thoại hoặc WebRTC, nhưng điều này chưa được đối chiếu với nguồn gốc.
Nguồn không có bằng chứng cho agent tự động chạy dài hạn, và giới hạn độ dài trace là rào cản rõ nhất.
Kết luận: các bài học này dùng được cho agent hội thoại, RAG và agent dùng công cụ, với điều kiện trace được ghi đầy đủ.

## Đề xuất quyết định khung

Các mục dưới đây là đề xuất để thảo luận, chưa phải kiến trúc đã được chấp nhận.

- Đề xuất 1: mỗi tiêu chí mang cờ bắt buộc hoặc tùy chọn, và chỉ tiêu chí bắt buộc tham gia cổng phát hành.
- Đề xuất 2: mỗi kết quả tiêu chí có một trong năm trạng thái là đạt, trượt, N/A có lý do, thiếu bằng chứng và lỗi kỹ thuật.
- Đề xuất 3: N/A cho tiêu chí bắt buộc cần lý do được lưu và kiểm tra mẫu bởi người, còn thiếu bằng chứng cho tiêu chí bắt buộc thì chặn.
- Đề xuất 4: không công bố một điểm tổng có trọng số, mà công bố trạng thái cổng cùng tỷ lệ đạt từng tiêu chí kèm cỡ mẫu và số lần bỏ qua.
- Đề xuất 5: một revision judge chỉ được dùng cho cổng khi agreement theo case trên tập nhãn độc lập đạt mức thỏa thuận trước, và mức cụ thể được chọn sau thí nghiệm.
- Đề xuất 6: mọi thay đổi ngưỡng, prompt judge hay mô hình judge tạo một bản chụp bất biến và phải được so trên một tập baseline đóng băng trước khi dùng.
- Đề xuất 7: báo cáo thay đổi giữa hai revision luôn kèm hướng so với nhãn người, không chỉ tỷ lệ verdict đổi.
- Đề xuất 8: kiểm tra tính áp dụng tắt trong bộ hồi quy trước phát hành, và chỉ bật ở production sau khi đo tỷ lệ bỏ qua ở chế độ shadow.

Kiểm tra tiếp: chạy thí nghiệm mô phỏng bên dưới trước khi chốt bất kỳ đề xuất nào.

## Thí nghiệm đề xuất, chưa chạy

Thí nghiệm này chưa được thực hiện và tài liệu không chứa kết quả nào của nó.

1. Tạo một agent giả lập trả lời cố định cho khoảng 40 hội thoại tổng hợp bằng tiếng Việt và tiếng Anh, gồm trường hợp đúng, vi phạm policy, ngoài phạm vi, đúng một phần và thiếu trace.
2. Hai người gán nhãn độc lập theo đặc tả trên bảng tính trước khi thấy bất kỳ metric hay điểm judge nào.
3. Sinh metric từ đặc tả theo luồng dashboard, lưu nguyên judge prompt sinh ra, và so với đặc tả để tìm điều kiện bị rơi.
4. Chấm bằng revision R1, nhập nhãn người, ghi agreement của Galtea, rồi tự tính Cohen's Kappa và ma trận nhầm lẫn bên ngoài.
5. Tạo R2, dùng Evaluate revision against annotated cases và Compare with, rồi đếm số verdict đổi về phía và xa nhãn người.
6. Đặt một metric ở phạm vi ALL để quan sát N/A, và một metric chỉ đọc trace trên hội thoại không có span để quan sát thiếu bằng chứng.
7. So verdict trên các cặp hội thoại cùng nội dung nhưng khác ngôn ngữ.
8. Tạo R3 với ngưỡng thấp hơn và loại R2 khỏi analytics, rồi kiểm tra những gì còn trong lịch sử và ai được ghi là người thay đổi.

Giới hạn: 40 hội thoại và hai người chấm chỉ phát hiện được lỗi lớn về hiệu chỉnh hoặc tổng hợp, không chứng minh được độ đúng của judge.
Kiểm tra tiếp: chỉ chạy khi có môi trường và quyền được cấp rõ ràng, và không dùng dữ liệu thật.

## Câu hỏi chưa giải quyết

- Prompt sinh judge prompt và test case từ đặc tả là gì, và có xuất ra để kiểm tra được không?
- Câu hỏi Có/Không của kiểm tra tính áp dụng có xem hoặc sửa được không?
- Bảng version tính đặc tả critical có evaluation SKIPPED như thế nào khi xét test case đã giải?
- Cờ critical được đặt ở đâu và có tác động nào ngoài bảng version không?
- Con số 4 đến 9% được đo trên bao nhiêu case, ngôn ngữ nào, và verdict đổi theo hướng nào so với nhãn người?
- Người chấm có thấy điểm judge trước khi chấm không?
- Có thể lưu nhiều annotation độc lập cho cùng một case và xuất chúng ra không?
- Ngưỡng annotation tối thiểu để khởi động Optimize là bao nhiêu và có cấu hình được không?
- Đặc tả có lịch sử phiên bản không, và Update from document ghi lại thay đổi ra sao?
- Judge prompt có sửa được tại chỗ trong một revision không?
- Giới hạn độ dài trace hiện tại là bao nhiêu và có cấu hình được không?
- Có cách nào ngăn xóa một revision đã được dùng cho một quyết định phát hành không?

### Câu hỏi phân tích của người viết

- Quy tắc “ít nhất một session đạt” có che đi tính không ổn định của agent khi chạy lặp không?
- Khi ngưỡng đạt và mức điểm xấu mặc định cùng là 0.5, nhóm vận hành nên đọc điểm đúng 0.5 là đạt hay xấu?
- Nếu metric thiếu bằng chứng rời khỏi mẫu số của passed X/Y, ai chịu trách nhiệm theo dõi tỷ lệ bỏ qua?

Kiểm tra tiếp: gửi các câu hỏi này cho nhà cung cấp hoặc kiểm tra trong môi trường được phép trước khi dựa vào các tính năng liên quan.

## Những điểm đã sửa so với báo cáo TinyFish

- Báo cáo gọi nhiều tính năng là GA chỉ vì có tài liệu, và tài liệu này bỏ nhãn đó.
- Báo cáo coi kiểm tra tính áp dụng là cơ chế gần cổng bắt buộc nhất, trong khi nó chỉ bỏ qua metric và không chặn gì.
- Báo cáo mô tả agreement mà không nói rằng nó lấy trung bình agreement của từng lần chấm rồi gộp theo case.
- Báo cáo mâu thuẫn giữa 10 và 30 annotation tối thiểu cho Optimize, và tỷ lệ một phần ba cho tập validation không có trong nguồn đã kiểm tra.
- Báo cáo nói hai người chấm không tính được đồng thuận, điều này sai vì Cohen's Kappa tính được cho hai người.
- Báo cáo ước tính credit cho thí nghiệm với phép tính không khớp, nên con số đó không được dùng.
- Báo cáo coi Classifier là một loại judge riêng, trong khi blog cho biết nó đã đổi tên thành decision model.
- Báo cáo gộp Self-Hosted vào nhóm xác định chung, trong khi nguồn tách Self-Hosted khỏi metric deterministic dựng sẵn.

Quyết định: khi báo cáo và nguồn gốc khác nhau, tài liệu này theo nguồn gốc và ghi rõ phần còn chưa đối chiếu.

## Phát hiện

Mỗi phát hiện là một điều nguồn gốc nói, được các ý trong [answers/](../answers/README.md) link tới bằng anchor `#fN`.
Số phát hiện giữ nguyên khi đã có nhận định link tới.

### F1

Điểm của mọi metric nằm trong khoảng 0 đến 1, ngưỡng đạt mặc định là 0.5 và cố định theo revision, nên muốn đổi ngưỡng phải tạo revision mới ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).

### F2

Nguồn không mô tả trọng số giữa các metric; thẻ đặc tả hiển thị số evaluation đạt trên tổng, còn Average Score không hiển thị cỡ mẫu ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).

### F3

Mức khớp với người bằng 100% trừ khoảng cách trung bình giữa điểm judge và điểm người, được tính theo từng lần chấm rồi gộp theo case, và không trừ phần trùng do ngẫu nhiên ([khái niệm Metric](https://docs.galtea.ai/concepts/metric)).

### F4

Nguồn không có verdict "không đủ bằng chứng"; session thiếu dữ liệu mà metric cần bị đánh dấu SKIPPED ở bước kiểm tra dữ liệu, trước cả bước kiểm tra tính áp dụng ([Monitor](https://docs.galtea.ai/concepts/product/monitor)).

### F5

Khi chuyển ba metric sang judge có deployment ở EU, từ 4% đến 9% verdict có thể đổi, và nguồn không nêu hướng thay đổi so với nhãn người ([blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)).

## Sổ cái bằng chứng

| Nguồn | Phạm vi và trạng thái | Dữ kiện chính đã dùng | Giới hạn |
|---|---|---|---|
| [Giới thiệu](https://docs.galtea.ai/introduction) | Trang tổng quan không gắn phiên bản, đọc trực tiếp | Sáu bước quy trình, ba loại đặc tả, các kênh truy cập | Không có chi tiết phương pháp |
| [Khái niệm Metric](https://docs.galtea.ai/concepts/metric) | Không gắn phiên bản, đọc trực tiếp, ghi rõ `/v2` là alpha | Agreement, Compare with, ngưỡng, kiểm tra áp dụng, Optimize, loại trừ và xóa revision, khai tử judge | Không có thuật toán optimizer, không có câu hỏi áp dụng cụ thể |
| [Tạo revision v5.19](https://docs.galtea.ai/v5.19/api-reference/revisions/create-revision) | Tham chiếu API v5.19 của nhóm route alpha, đọc trực tiếp nhưng bị cắt cuối | Trường body và response, trạng thái tối ưu hóa, trường loại trừ | Không gọi thử, thuộc tính con chưa đọc hết |
| [Tutorial agentic v5.19](https://docs.galtea.ai/v5.19/sdk/tutorials/how-to-evaluate-your-agentic-system) | Tutorial v5.19, đọc trực tiếp | `@traced`, tham số `traces`, ví dụ judge prompt 0 hoặc 1 | Ví dụ prompt không chứng minh độ đúng của judge |
| [Tutorial đặc tả v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/specification-driven-evaluations) | Tutorial SDK v5.16, đọc trực tiếp | Ba loại đặc tả, `dataset_type`, sinh metric và dataset, bước Review | Không có prompt sinh, có thể khác bản mới |
| [Human evaluation v5.16](https://docs.galtea.ai/v5.16/sdk/tutorials/human-evaluation) | Tutorial v5.16, đọc trực tiếp | `PENDING_HUMAN`, thang 0, 0.5, 1, giữ evaluation cho một người | Không có đồng thuận giữa người chấm |
| [Blog cập nhật](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates) | Blog nhà cung cấp, đọc trực tiếp | Annotation theo case, con số 4 đến 9%, judge EU, Gemini 2.5, decision model, các mục alpha | Không có phương pháp đo |
| [GitHub Actions v5.19](https://docs.galtea.ai/v5.19/sdk/integrations/github-actions) | Tutorial tích hợp v5.19, đọc trực tiếp | Version theo commit, run, đặc tả thiếu cấu hình bị bỏ qua | Script mẫu không làm job thất bại theo điểm |
| [Monitor](https://docs.galtea.ai/concepts/product/monitor) | Không gắn phiên bản, đọc trực tiếp | Lấy mẫu, họ metric, cảnh báo, đặc tả critical trong bảng version, `Outdated`, webhook | `FAILING` chưa tự đặt, `AVERAGE_SCORE` chưa nhận |
| [Tạo metric alpha v5.19](https://docs.galtea.ai/v5.19/api-reference/metrics-v2/create-metric) | Alpha theo metadata trang, đọc trực tiếp nhưng bị cắt cuối | Danh sách `source`, FULL_PROMPT không tạo mới, CLASSIFIER phụ thuộc deployment | Không gọi thử |
| [Changelog](https://docs.galtea.ai/changelog) | Chỉ qua báo cáo TinyFish | Giới hạn 120.000 ký tự của trace | Chưa đọc trực tiếp |
| [Benchmark đa ngôn ngữ](https://galtea.ai/blog/multilingual-llm-judge-benchmark) | Chỉ qua báo cáo TinyFish | Ba ngôn ngữ, hội thoại một lượt | Chưa đọc trực tiếp, do nhà cung cấp tự làm |
| [Endpoint đếm annotation v5.10](https://docs.galtea.ai/v5.10/api-reference/metrics/get-human-annotation-count-and-optimization-eligibility) | Chỉ qua báo cáo TinyFish | Các trường số annotation tối thiểu | Chưa đọc trực tiếp, báo cáo tự mâu thuẫn |
| [Endpoint connection v5.13](https://docs.galtea.ai/v5.13/concepts/product/endpoint-connection) | Chỉ qua báo cáo TinyFish | Mẫu đầu vào Jinja2, ánh xạ đầu ra JSONPath | Chưa đọc trực tiếp |

Kết luận: mười nguồn đầu được đọc trực tiếp, bốn nguồn cuối chỉ được biết qua báo cáo và không được dùng làm căn cứ cho quyết định.

## Nguồn gốc

TinyFish đã thực hiện một lần nghiên cứu sâu độc lập cho sản phẩm này vào ngày 2026-12-10.
Phiên Claude Code độc lập này dùng claude-opus-5-5 với mức effort high để lập kế hoạch, rà soát và viết tài liệu.
Mô hình backend của TinyFish không cấu hình được trong giao diện đã dùng.
Sau đó mười nguồn gốc được tải độc lập một lần để đối chiếu, và khi báo cáo TinyFish mâu thuẫn với nguồn gốc thì tài liệu theo nguồn gốc.
Không có tài khoản sản phẩm nào được tạo, không có lời gọi chấm điểm SDK nào, không có agent thật nào được đánh giá, không có triển khai và không có phép đo nào.
Tài liệu này nằm trực tiếp trong rd/case-studies/, còn phản hồi đầy đủ của công cụ và nhật ký được giữ trong thư mục scratch bị bỏ qua khỏi git.
Kết luận: mọi con số trong tài liệu là số của nguồn hoặc số giả lập được đánh dấu, không có số đo nào của người viết.
