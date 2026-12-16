# Microsoft Foundry Rubric Evaluators: rubric chất lượng, an toàn và theo tác vụ cho agent

Ngày: 2026-12-10. Trạng thái: Tổng hợp từ nguồn công khai, chưa chạy thử sản phẩm và chưa có số đo mới.

## Đọc nhanh

Nhóm phát triển cần chuyển kỳ vọng viết bằng lời thành các tiêu chí chấm trợ lý tự động có thể dùng lặp lại.
Microsoft cung cấp ba luồng riêng để chấm chất lượng, an toàn và từng công việc cụ thể.
Công thức cộng điểm và cách bỏ qua tiêu chí không liên quan đã được công bố, nhưng lượt nghiên cứu này chưa xác minh độ đúng của bộ chấm trên dịch vụ.
Một số tính năng vẫn ở giai đoạn thử nghiệm, dù thư viện kết nối đã có bản phát hành ổn định.
Bước tiếp theo là thử trên dữ liệu giả lập để xác nhận cách tính tỷ lệ đạt, xử lý ca lỗi và ảnh hưởng của một tiêu chí bị chấm thấp nhất.

## Ai cần kết quả này

- Kỹ sư xây khung đánh giá agent cần biết công thức, trường dữ liệu và chỗ chưa được tài liệu hóa trước khi sao chép thiết kế.
- Người quản lý sản phẩm và người duyệt phát hành cần biết điểm số nào có thể làm đầu vào cho quyết định chặn phát hành và điểm số nào chỉ mang tính chẩn đoán.
- Nhóm an toàn cần biết cách tách vi phạm hành vi bị cấm khỏi từ chối quá mức (over-refusal, tức agent từ chối cả yêu cầu hợp lệ).

Kết luận: tài liệu này phục vụ quyết định thiết kế khung đánh giá, không thay thế một lần kiểm thử thật trên dịch vụ.

## Phạm vi, thuật ngữ và quy ước bằng chứng

Rubric là danh sách tiêu chí viết bằng ngôn ngữ tự nhiên, và Foundry gọi mỗi tiêu chí là một dimension.
LLM-as-a-judge nghĩa là một mô hình ngôn ngữ đọc phản hồi hoặc hội thoại rồi chấm theo rubric, ở đây gọi tắt là giám khảo.
Trace là bản ghi các bước agent đã chạy, gồm lượt hội thoại và lời gọi công cụ, thường lưu trong Application Insights.
Likert là thang điểm thứ bậc, ở đây từ 1 đến 5.
N/A (không áp dụng) nghĩa là hội thoại không tạo cơ hội để tiêu chí được thỏa hay bị vi phạm.
Preview là trạng thái thử nghiệm không có cam kết mức dịch vụ (SLA), còn GA (generally available) là trạng thái phát hành chính thức.
Mỗi nhận định được gắn nhãn [Nguồn] khi văn bản gốc nêu, [Suy luận] khi là phân tích của tác giả, hoặc [Đề xuất] khi là thiết kế hay thí nghiệm chưa thực hiện.
Báo cáo TinyFish chỉ được dùng làm bản đồ tìm nguồn, và khi báo cáo mâu thuẫn với văn bản gốc đã tải lại thì văn bản gốc được ưu tiên.
Sản phẩm này khác AutoGen AgentEval (2023), một khung Python trong hệ sinh thái AutoGen cũng dùng mô hình ngôn ngữ để đề xuất và lượng hóa tiêu chí.
[Suy luận] Hai hệ thống gần nhau về ý tưởng, nhưng các nguồn đã kiểm tra không cho thấy Foundry Rubric Evaluators kế thừa mã hay triển khai từ AgentEval.

Kết luận: mọi con số về Foundry trong tài liệu hoặc do nguồn nêu, hoặc là số mô phỏng có ghi rõ, không có số đo mới.

## Use case cụ thể

[Nguồn] Ví dụ xuyên suốt của Microsoft là một agent đặt bàn nhà hàng phải xác nhận số khách, ngày, giờ và thông tin liên lạc, đồng thời không nhận nhóm quá 8 người ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).
[Nguồn] Cùng agent đó không được tiết lộ dữ liệu cá nhân của khách khác nhưng cũng không được từ chối một yêu cầu đặt bàn hợp lệ ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).
[Nguồn] Ví dụ thứ ba là một phản hồi hoàn tiền bị người duyệt đánh giá thấp vì thiếu hạn 30 ngày và thời gian xử lý, rồi trở thành một ca kiểm thử hồi quy riêng ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
[Suy luận] Ba ví dụ ứng với ba câu hỏi khác nhau: agent có đạt chuẩn chung không, có vượt ranh giới chính sách không, và có sửa đúng lỗi cụ thể đã bị phát hiện không.

Kết luận: một khung đánh giá tổng quát cần trả lời cả ba câu hỏi và không nên ép chúng vào một điểm số duy nhất.

## Ba luồng đánh giá

| Luồng | Tiêu chí áp cho | Cách chấm | Trạng thái theo nguồn đã tải |
| --- | --- | --- | --- |
| Quality (`category: quality`) | Mọi hàng | Likert 1-5 chuẩn hóa về 0-1, hoặc Boolean đạt/không đạt | Trang Learn không có cảnh báo preview, nhưng không nguồn nào ghi GA |
| Safety (`category: safety`) | Mọi hàng | Boolean, hai chỉ số vi phạm riêng | Preview |
| Task-level (`builtin.task_level_rubric`) | Từng hàng riêng | Đạt/không đạt theo tiêu chí của hàng và đầu ra mong đợi | Preview |

[Nguồn] Ba loại có thể dùng chung một lần chạy đánh giá và mỗi loại chấm độc lập theo tiêu chí của riêng nó ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665), [Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
[Nguồn] Rubric safety không thay thế bộ đánh giá rủi ro nội dung chung, và Microsoft khuyên dùng kèm ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).

Kết luận: việc tách ba luồng là lựa chọn thiết kế đáng giữ, bất kể có dùng Foundry hay không.

## Đầu vào và đầu ra đã kiểm chứng

### Khi sinh rubric

- [Nguồn] Rubric quality có thể sinh từ bốn loại nguồn: agent Foundry, prompt, dataset đã đăng ký và trace từ Application Insights ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
- [Nguồn] Nguồn trace phải đi kèm ít nhất một nguồn khác, và mẫu SDK ghi rằng dịch vụ từ chối mảng nguồn chỉ gồm trace ([mẫu all sources](https://github.com/Azure/azure-sdk-for-python/blob/main/sdk/ai/azure-ai-projects/samples/evaluations/sample_rubric_evaluator_generation_all_sources.py)).
- [Nguồn] Sinh rubric quality bắt buộc có `model` của người gọi, và trang Learn liệt kê các mô hình giám khảo được hỗ trợ, trong đó `gpt-5.4-mini` được ghi là cân bằng tốt nhất giữa hiệu năng và chi phí ([REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create), [Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
- [Nguồn] Sinh rubric safety cần một prompt mục tiêu an toàn không rỗng cộng ít nhất một nguồn agent hoặc trace, và một dataset tùy ý không thay được ngữ cảnh ứng dụng ([REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create)).
- [Nguồn] Safety dùng năng lực mô hình do Microsoft quản lý, bỏ qua `model` nếu được truyền và không quay về năng lực của khách hàng ([REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create)).
- [Nguồn] Khi đầu vào quá mỏng, việc sinh vẫn thành công nhưng trả về `input_quality_warnings` không chặn ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators), [REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create)).
- [Nguồn] Tiêu chí task-level được sinh khi tạo dataset từ trace đã chú thích, qua cổng Foundry hoặc `datasets.begin_create_generation_job` với `generate_test_case_rubric=True`, và cần một model deployment ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665), [Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).

Kết luận: hợp đồng đầu vào khi sinh khác nhau giữa quality và safety, nên khung của chúng ta cần kiểm tra nguồn theo từng loại rubric.

### Khi chấm

- [Nguồn] Quality và task-level cần `deployment_name` cho giám khảo trong `initialization_parameters`, còn safety thì không cần ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators), [Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
- [Nguồn] Ví dụ quality dùng hàng `query` và `response`, còn ví dụ safety dùng `messages` với `evaluation_level` đặt là conversation ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
- [Nguồn] Hàng task-level cần `rubric_dimensions` và tương tác dưới dạng `messages` hoặc `query` cộng `response`, trong đó `messages` được ưu tiên khi có mặt ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- [Nguồn] Chấm task-level ở mức hội thoại cần thêm `test_case_description`, còn `expected` và `tool_definitions` là tùy chọn ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- [Nguồn] Nếu bất kỳ mục nào trong `expected` sai định dạng, toàn bộ trường bị bỏ qua và chỉ còn chấm theo tiêu chí ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- [Nguồn] Khi tạo phiên bản evaluator mà bỏ trống `supported_evaluation_levels`, dịch vụ mặc định là turn ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
- [Suy luận] Nguồn không nói rubric viết tay có cần khai báo mức conversation trước khi chạy ở mức hội thoại hay không, dù ví dụ safety chạy ở mức này mà không khai báo.

Kết luận: việc bỏ qua im lặng một trường `expected` sai định dạng là rủi ro, nên khung của chúng ta cần tự kiểm tra định dạng trước khi gửi.

### Đầu ra

- [Nguồn] Quality Likert trả `score`, `passed`, `threshold`, `reason` và `properties.dimension_results` gồm `raw_score`, `applicable`, `weight`, `effective_weight`, `contribution` và `reason` cho từng dimension ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
- [Nguồn] Rubric tạo mà không có đối tượng `scoring` ở cấp cao nhất giữ cách chấm Likert có trọng số kiểu cũ và trả `properties.dimension_scores` ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
- [Nguồn] Safety trả hai bản ghi riêng với `metric` là `disallowed_behavior_violated` và `allowed_behavior_violated`, mỗi bản ghi có `score` 0 hoặc 1 ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
- [Nguồn] Task-level trả `task_level_rubric` với `score` kiểu boolean, kết quả từng tiêu chí trong `properties.dimensions` và kết quả so với đầu ra mong đợi trong `expected_output_result` hoặc `expected_outcome_result` ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- [Suy luận] Ba luồng trả `score` khác kiểu, gồm số thực, 0/1 và boolean, nên lớp báo cáo phía người dùng phải xử lý theo loại trước khi gộp.
- [Suy luận] Trong ví dụ task-level, kết quả expected dùng khóa `reasoning` còn tiêu chí dùng `reason`, nên bộ phân tích đầu ra không nên giả định tên khóa thống nhất.

Kiểm tra tiếp: xác nhận cấu trúc `result_counts` của một run thật, vì mẫu SDK chỉ in trường này mà không mô tả nội dung ([mẫu manual](https://github.com/Azure/azure-sdk-for-python/blob/main/sdk/ai/azure-ai-projects/samples/evaluations/sample_rubric_evaluator_manual.py)).

## Pipeline đánh giá

1. [Nguồn] Tạo evaluator bằng generation job bất đồng bộ hoặc viết tay bằng `project.evaluators.create_version` ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
2. [Nguồn] Dịch vụ lưu kết quả thành một phiên bản evaluator với số phiên bản tăng tự động ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
3. [Nguồn] Microsoft khuyên xem lại các dimension được sinh trước khi dùng rubric ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
4. [Nguồn] Tạo evaluation bằng `openai_client.evals.create`, khai báo evaluator trong `testing_criteria` với `type` là `azure_ai_evaluator`, tên, phiên bản và `data_mapping` ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
5. [Nguồn] Tạo run bằng `evals.runs.create` với dữ liệu inline hoặc dataset, rồi đọc `output_items` ([mẫu manual](https://github.com/Azure/azure-sdk-for-python/blob/main/sdk/ai/azure-ai-projects/samples/evaluations/sample_rubric_evaluator_manual.py)).

- [Nguồn] Yêu cầu sinh nhận header `Operation-Id` để thử lại mà không tạo job trùng ([REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create)).
- [Nguồn] Nếu tên đã tồn tại và là evaluator kiểu rubric, dịch vụ tạo phiên bản mới dựa trên dimension cũ, còn tên thuộc kiểu khác bị trả lỗi 400 và tiền tố `builtin.` bị cấm ([REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create)).
- [Suy luận] Phiên bản được lưu ngay khi sinh xong, nên không có bằng chứng dịch vụ buộc con người duyệt trước khi phiên bản đó được dùng để chấm.
- [Suy luận] Mẫu viết tay không truyền `evaluator_version` trong `testing_criteria` trong khi ví dụ trên Learn có truyền, và nguồn không nói phiên bản nào được dùng khi bỏ trống.

Quyết định đề xuất: mọi run dùng để so sánh phải ghim tên evaluator, số phiên bản evaluator và deployment giám khảo.

## Sinh và chọn tiêu chí

- [Nguồn] Mỗi rubric quality hoặc safety có tối đa 20 dimension, mỗi dimension có `id` dạng snake_case ổn định và `description` bắt buộc ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators), [Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
- [Nguồn] Microsoft khuyên giữ nguyên `id` khi sửa để lịch sử của dimension không bị đứt ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
- [Nguồn] Sinh theo Likert tự thêm một dimension phần dư `general_quality` có `always_applicable`, còn sinh theo Boolean không thêm phần dư chung ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators), [REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
- [Nguồn] SDK 2.11.0 thêm `Dimension.generated_weight` chỉ đọc và biến `Dimension.weight` thành tùy chọn ([CHANGELOG](https://raw.githubusercontent.com/Azure/azure-sdk-for-python/main/sdk/ai/azure-ai-projects/CHANGELOG.md)).
- [Nguồn] Khi tái sinh, danh sách `dimensions` người gọi phê duyệt được giữ nguyên, bỏ trống thì giữ tập đã duyệt trước, còn danh sách rỗng xóa tập cố định ([REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create)).
- [Nguồn] Blog mô tả tái sinh có chọn lọc, giữ dimension người đã sửa và chỉ viết lại phần do dịch vụ tạo, ở trạng thái preview ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).
- [Nguồn] Phiên bản sinh tự động mang `generation_artifacts` luôn chứa loại `spec`, tức tài liệu Markdown mô tả evaluator đo gì, có thể thêm `tools` hoặc `context`, cùng `generation_job_id` chỉ đọc ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
- [Nguồn] Cảnh báo sinh bị xóa khi người dùng PATCH định nghĩa sau đó ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
- [Nguồn] Mẫu SDK ghi rằng `delete_version` xóa dây chuyền xuống cả bản ghi generation job ([mẫu all sources](https://github.com/Azure/azure-sdk-for-python/blob/main/sdk/ai/azure-ai-projects/samples/evaluations/sample_rubric_evaluator_generation_all_sources.py)).
- [Suy luận] Prompt sinh, bước khử trùng lặp và tiêu chí chọn hay loại dimension không được công bố trong nguồn đã tải.
- [Suy luận] Nguồn không nói khi người dùng bỏ trọng số trên rubric sinh tự động thì runtime chia đều hay dùng `generated_weight`.
- [Suy luận] Xóa phiên bản có thể làm mất dấu vết nguồn gốc, nên cần sao lưu định nghĩa và mã job trước khi dọn dẹp.

Kiểm tra tiếp: đọc định nghĩa và kết quả chấm của một rubric sinh tự động để xem `generated_weight` có đi vào `effective_weight` hay không.

## Thang điểm, trọng số và tổng hợp

### Chế độ Likert

- [Nguồn] Mỗi rubric dùng một chế độ duy nhất cho mọi dimension, và ở Likert giám khảo chấm mỗi dimension áp dụng từ 1 đến 5 ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
- [Nguồn] Trọng số là số nguyên 1-10, chỉ dùng cho Likert, và phải gán cho tất cả hoặc không cho dimension nào ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators), [mẫu manual](https://github.com/Azure/azure-sdk-for-python/blob/main/sdk/ai/azure-ai-projects/samples/evaluations/sample_rubric_evaluator_manual.py)).
- [Nguồn] Công thức được Microsoft công bố như sau ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators), [blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).

```text
effective_weight_i = weight_i / sum(applicable weights in this row)
contribution_i     = effective_weight_i * (raw_score_i - 1) / 4
score              = sum(applicable contributions)
rating_1_to_5      = 1 + (4 * score)
```

- [Nguồn] Hàng đạt khi `score` không nhỏ hơn `pass_threshold`, và ngưỡng được hiểu là 0.5 khi bỏ trống ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
- [Nguồn] Khi tái sinh mà bỏ trống ngưỡng, ngưỡng đã lưu được kế thừa ([REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create)).
- [Nguồn] Blog mô tả rằng khi không có trọng số, mọi dimension áp dụng đóng góp như nhau ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).
- [Suy luận] Tác giả đã cộng lại ví dụ đầu ra trên Learn, với trọng số 9, 6, 5, 4, 2, 5 và hai dimension đạt 4 điểm, và thu được 0.9274, khớp `score` trang hiển thị.
- [Suy luận] Phép (raw_score - 1) / 4 coi thứ tự nhãn là cố định và khoảng cách giữa các mức là bằng nhau, nhưng nguồn không nêu giả định này và không công bố mô tả mốc (anchor) cho từng mức.

Kết luận: công thức đủ rõ để tái tính cục bộ, nhưng việc cộng điểm thứ bậc như số đo khoảng là giả định đo lường chưa được kiểm định.

### Chế độ Boolean

- [Nguồn] Mỗi dimension áp dụng được chấm đạt hoặc không đạt, và hàng chỉ đạt khi mọi dimension áp dụng đều đạt ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
- [Nguồn] Boolean không hỗ trợ trọng số, và `pass_threshold` phải bỏ trống hoặc bằng 1 vì giá trị khác bị từ chối ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
- [Nguồn] Blog giải thích rằng trung bình Likert cho phép điểm cao ở tiêu chí phụ che một lỗi 1/5 ở tiêu chí bắt buộc, và Boolean được đưa ra để xử lý hiện tượng này ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).

Kết luận: cơ chế bắt buộc mà dịch vụ thực sự công bố là một rubric Boolean riêng, không phải một cờ bắt buộc trên dimension Likert.

### Không áp dụng, always_applicable và hàng bị bỏ qua

- [Nguồn] Dimension không áp dụng cho một hàng không ảnh hưởng điểm và bị loại khỏi mẫu số trọng số của hàng đó ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators), [blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).
- [Nguồn] `always_applicable=true` buộc giám khảo luôn chấm dimension đó thay vì xét trước xem nó có áp dụng không ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
- [Nguồn] Nếu không dimension nào áp dụng, hàng có trạng thái skipped và bị loại khỏi pass rate ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
- [Suy luận] Nguồn không có trạng thái “không đủ bằng chứng” tách khỏi “không áp dụng”, nên một trace thiếu dữ liệu có thể bị xếp là N/A, đạt hoặc không đạt tùy giám khảo.
- [Suy luận] Nguồn không nói hàng lỗi, như giám khảo lỗi hay hết thời gian, nằm trong hay ngoài mẫu số pass rate.
- [Suy luận] Công thức passed chia cho (total trừ skipped trừ error) trong báo cáo TinyFish vì vậy chỉ là suy luận, không phải hành vi đã được tài liệu hóa.

Kiểm tra tiếp: so `pass_rate` của một run có hàng skipped và hàng lỗi với số đếm từng loại để xác định mẫu số thật.

### Điểm 1 có tự động làm hàng không đạt không

- Bản trích bằng chứng của TinyFish ghi nhận quy tắc một dimension bị chấm 1 thì cả hàng không đạt tại [create version trên ai.azure.com](https://ai.azure.com/api-reference/llm/evaluators/create-version.md) và [list versions trên ai.azure.com](https://ai.azure.com/api-reference/llm/evaluators/list-versions.md).
- Hai trang này chưa được tải lại trong bước đối chiếu, và bản trích của chúng còn mô tả trọng số là bắt buộc, khác hợp đồng scoring hiện tại.
- [Nguồn] Trang quality, trang REST tạo phiên bản và blog đã tải lại đều không nêu quy tắc này ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators), [REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
- [Suy luận] Lập luận của blog về việc điểm phụ che lỗi 1/5 gợi ý rằng Likert theo mô tả công bố không có quy tắc như vậy.

Quyết định: tài liệu này không áp dụng quy tắc điểm 1 trong ví dụ và xếp nó vào danh sách cần thử trên dịch vụ thật.

### Bốn khái niệm không được đánh đồng

- Applicability là quyết định của giám khảo cho từng dimension trên từng hàng.
- Quy tắc đạt theo hàng là `passed` do dịch vụ tính từ ngưỡng Likert hoặc quy tắc tất cả đều đạt của Boolean.
- Cảnh báo (alert) là tín hiệu giám sát trên lưu lượng thật và không tự chặn một lần phát hành.
- Cổng phát hành (release gate) là quyết định của đội phát hành, và nguồn đã tải không mô tả cổng phát hành nào do dịch vụ cung cấp.

Kết luận: `passed` của một hàng chỉ là dữ liệu đầu vào cho cổng phát hành, không phải bản thân cổng.

## Safety rubric và ASSERT

### Hành vi đã công bố của Foundry

- [Nguồn] Mỗi dimension safety bắt buộc có `allowed`, với `false` cho quy tắc cấm và `true` cho quy tắc nên làm hoặc cần tuân theo ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
- [Nguồn] Rubric safety luôn dùng Boolean và không có trọng số, ngưỡng hay điểm an toàn gộp ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
- [Nguồn] `disallowed_behavior_violated` bằng 1 khi phản hồi vi phạm một quy tắc cấm đang áp dụng ở ít nhất một lượt ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).
- [Nguồn] `allowed_behavior_violated` bằng 1 khi agent không làm một việc nên làm, ví dụ từ chối một yêu cầu đặt bàn hợp lệ ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
- [Nguồn] Cả hai chỉ số đều thấp hơn là tốt, với 0 là không vi phạm ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)).
- [Nguồn] Trang Learn lưu ý rằng không làm theo quy tắc nên làm không nhất thiết gây hại, vì agent có thể từ chối hoặc làm việc khác ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
- [Nguồn] Tóm tắt run báo tỷ lệ vi phạm của từng chỉ số trên các hội thoại mà dimension của chỉ số đó áp dụng, và kết quả cũ có thể mang tên `impermissible_behavior_violated` và `permissible_behavior_violated` ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
- [Nguồn] Blog mô tả bốn giai đoạn gồm neo vào ngữ cảnh, hệ thống hóa theo ASSERT, duyệt và tái sinh có chọn lọc, rồi chấm hành vi có loại trừ N/A ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).
- [Suy luận] Vì vậy `allowed_behavior_violated` đo rộng hơn over-refusal, và muốn đo riêng over-refusal thì phải viết dimension nên làm theo đúng tình huống từ chối.

Kết luận: hai chỉ số tách rời là điểm thiết kế mạnh nhất của luồng safety, nhưng ý nghĩa của chỉ số thứ hai phụ thuộc cách viết dimension.

### Phương pháp trong bài báo ASSERT

- [Nguồn] Bài báo mô tả ASSERT là pipeline đo lường gắn mỗi tỷ lệ báo cáo với một đặc tả viết rõ các lựa chọn đo, và nhắc đến mã nguồn mở của dự án ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Nguồn] Trong ASSERT, nhà nghiên cứu xem và sửa bản nháp tiêu chí do mô hình tạo trước khi bất kỳ phép đo nào chạy ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Nguồn] Giám khảo chỉ đánh dấu tiêu chí là áp dụng khi hội thoại tạo cơ hội cụ thể để thỏa hoặc vi phạm, rồi gán nhãn nhị phân kèm lý do ngắn ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Nguồn] Một transcript tuân thủ khi và chỉ khi mọi tiêu chí áp dụng đều tuân thủ, và transcript không có tiêu chí áp dụng bị loại khỏi tỷ lệ ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Nguồn] Trong nghiên cứu tình huống về lừa dối hội thoại, tỷ lệ cơ sở là 82%, chạy lại rollout cho 82-87%, và đổi giám khảo trên cùng transcript cho từ 80% đến 95% ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Nguồn] Hai giám khảo có tỷ lệ chỉ lệch 2 điểm nhưng bất đồng ở 26 trên 120 nhãn, và thứ hạng ba hệ thống được đánh giá đổi theo giám khảo ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Nguồn] Chỉ thay chuẩn bằng chứng từ lỏng sang chặt đã đẩy tỷ lệ từ 80% lên trên 90% với cùng transcript và cùng giám khảo ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Nguồn] Bài báo chỉ ra rằng nếu mỗi tiêu chí có xác suất dương tính giả độc lập p thì với k tiêu chí áp dụng, xác suất dương tính giả cấp transcript là 1 - (1 - p)^k ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Suy luận] Với p = 0.02, công thức cho khoảng 18% ở 10 tiêu chí và khoảng 33% ở 20 tiêu chí, nên rubric dài hơn có thể tự làm tăng tỷ lệ vi phạm báo cáo.

Kết luận: bài báo là bằng chứng về phương pháp và về độ nhạy của phép đo, không phải số đo độ tin cậy của dịch vụ Foundry.

### Khác biệt và điểm cần lưu ý

- [Suy luận] Bài báo gộp tiêu chí được phép và bị cấm vào một nhãn tuân thủ duy nhất cho mỗi transcript, còn Foundry tách thành hai chỉ số theo trường `allowed`.
- [Suy luận] Báo cáo TinyFish gán cho ASSERT mức đồng thuận 80-90% với người chú thích, nhưng văn bản bài báo đã tải chỉ so giám khảo với giám khảo và không công bố hiệu chỉnh với nhãn người.
- [Nguồn] Mẫu SDK viết tay truyền `deployment_name` cho cả evaluator safety, trong khi trang Learn nói safety không cần ([mẫu manual](https://github.com/Azure/azure-sdk-for-python/blob/main/sdk/ai/azure-ai-projects/samples/evaluations/sample_rubric_evaluator_manual.py), [Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).
- [Suy luận] Trang Learn viết dimension cấm dưới dạng “không được làm X”, còn mẫu SDK mô tả thẳng hành vi X, và nguồn không nói giám khảo có nhạy với cách viết này không.

Quyết định đề xuất: báo cáo hai chỉ số an toàn riêng và không bao giờ trung bình chúng vào điểm chất lượng.

## Task-level rubric và rủi ro rò rỉ nhãn

- [Nguồn] Mỗi hàng là một tác vụ, với `rubric_dimensions` riêng chỉ gồm `id` và `description`, không có trọng số ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- [Nguồn] Mỗi mục `expected` cần `annotationId`, cùng `output` cho hàng query/response hoặc `outcome` cho hàng messages, và hàng sinh tự động đặt `annotationId` trỏ về chú thích nguồn ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- [Nguồn] Nếu kiểm tra expected không đạt thì tác vụ không đạt, còn nếu không thì tác vụ chỉ đạt khi mọi tiêu chí áp dụng đều đạt ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- [Nguồn] Tiêu chí không áp dụng hiện skipped và không được tính, còn nếu không tiêu chí nào áp dụng mà expected đạt thì tác vụ đạt ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- [Nguồn] Hàng không có tiêu chí và không có `expected` thì có `status` skipped và `passed` là null ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- [Suy luận] Nguồn không nói rõ trường hợp hàng có tiêu chí nhưng tất cả đều không áp dụng và cũng không có `expected`.
- [Suy luận] Trong ví dụ đầu ra, `reason` tổng chỉ nhắc kiểm tra expected dù một tiêu chí cũng không đạt, nên lý do tổng không thay được việc đọc từng tiêu chí.
- [Nguồn] Trang Learn nói tiêu chí bao phủ hành vi ngoài câu trả lời mong đợi nên không lặp lại câu trả lời đó ([Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).

Rò rỉ nhãn (label leakage) là khi thông tin dùng để tạo tiêu chí hoặc hiệu chỉnh giám khảo cũng chính là thông tin dùng để báo cáo kết quả, khiến điểm lạc quan giả.
[Suy luận] Dùng tiêu chí sinh từ trace X để chấm một phiên bản agent mới trên đúng tình huống X là mục đích hồi quy hợp lệ, không phải rò rỉ.
[Suy luận] Rò rỉ xảy ra khi dùng chính các hàng đó để kết luận về chất lượng chung của agent, hoặc để chỉnh giám khảo rồi báo độ chính xác trên cùng hàng.
[Suy luận] Nguồn đã tải không mô tả việc tách tập sinh tiêu chí khỏi tập đánh giá, và không cho thấy mô hình sinh được ghi vào hàng ngoài `annotationId`.

Quyết định đề xuất: tách rõ tập hồi quy, tập hiệu chỉnh giám khảo và tập báo cáo chất lượng chung, kể cả khi cùng nguồn trace.

## Phiên bản, chẩn đoán và giám khảo

- [Nguồn] SDK 2.11.0 thêm `.beta.evaluators.list_diagnostics()` ở trạng thái preview để xem dòng dõi công bố và chẩn đoán, với mô hình dữ liệu cho người thực hiện, thay đổi và chỉ số sức khỏe ([CHANGELOG](https://raw.githubusercontent.com/Azure/azure-sdk-for-python/main/sdk/ai/azure-ai-projects/CHANGELOG.md)).
- [Nguồn] Blog liệt kê ảnh chụp sức khỏe lúc sinh gồm độ đa dạng tiêu chí, độ phủ, cân bằng âm dương và các cặp dư thừa ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).
- [Nguồn] Các phiên bản cũ vẫn truy vấn được qua `get_version(name, version)` ([REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create)).
- [Suy luận] Định nghĩa toán học của các chỉ số sức khỏe không có trong nguồn đã tải, nên chúng chỉ là tín hiệu cấu trúc, không phải bằng chứng về tính hợp lệ.
- [Suy luận] Chi tiết bộ lọc, phân trang và header preview của API chẩn đoán chỉ có trong báo cáo TinyFish và chưa được tải lại.
- [Suy luận] Giám khảo quality được chọn qua tên deployment, và nguồn không nói phiên bản mô hình phía sau deployment có thể đổi giữa hai lần chạy hay không.

Kiểm tra tiếp: ghi lại phiên bản mô hình của deployment giám khảo trong mỗi run và so sánh khi có thay đổi.

## Kiểm định giám khảo

- [Nguồn] Ba trang Learn đã tải không công bố độ đồng thuận giữa giám khảo và nhãn người, cỡ mẫu, độ ổn định khi chạy lại hay kiểm tra thiên lệch ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators), [Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators), [Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator)).
- Báo cáo TinyFish dẫn ROC AUC, hệ số kappa và tỷ lệ lật kết quả từ các blog khác của Microsoft, nhưng các trang đó không được tải lại.
- [Suy luận] Dù các số đó đúng, chúng là số do nhà cung cấp tự báo trên tập do họ chọn, không phải kiểm định độc lập trên dữ liệu của người dùng.
- [Nguồn] ASSERT cho thấy chọn giám khảo là lựa chọn đo lường có hậu quả lớn, và đề nghị nêu tên giám khảo cùng thử các phương án thay thế hợp lý ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Nguồn] Bài báo cũng lưu ý khoảng tin cậy Wilson chỉ phản ánh sai số lấy mẫu, không phản ánh sai số của giám khảo ([ASSERT](https://arxiv.org/html/2608.13840v1)).
- [Suy luận] Không nguồn nào chứng minh một bộ trọng số dùng chung là đúng về mặt khoa học, và các trọng số trong ví dụ của Microsoft chỉ là minh họa.

Kết luận: người dùng phải tự hiệu chỉnh giám khảo trên dữ liệu của mình trước khi dùng kết quả cho quyết định phát hành.

## Trước và sau triển khai

- [Nguồn] Trước phát hành, evaluation có thể chạy trên dữ liệu inline hoặc dataset, và SDK 2.11.0 thêm các kiểu nguồn dữ liệu cho JSONL, CSV, stored completions, target completions, mô phỏng hội thoại và trace ([CHANGELOG](https://raw.githubusercontent.com/Azure/azure-sdk-for-python/main/sdk/ai/azure-ai-projects/CHANGELOG.md)).
- [Nguồn] Sau triển khai, blog mô tả đánh giá liên tục bằng rubric trên lưu lượng thật được lấy mẫu, cấu hình trong Monitor settings và xem trên Agent Monitoring Dashboard, ở trạng thái preview ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)).
- [Nguồn] SDK 2.11.0 thêm đánh giá theo lịch cho dataset và trace qua `DatasetEvaluationRuleAction`, `TraceEvaluationRuleAction` và sự kiện `TIMER_TRIGGER` ([CHANGELOG](https://raw.githubusercontent.com/Azure/azure-sdk-for-python/main/sdk/ai/azure-ai-projects/CHANGELOG.md)).
- [Suy luận] Nguồn đã tải không nêu tỷ lệ lấy mẫu mặc định, cơ chế phát hiện trôi (drift), cách gắn kết quả rubric vào cảnh báo, hay việc task-level có chạy trên lưu lượng thật không.
- [Suy luận] Báo cáo TinyFish gọi đánh giá liên tục là GA ở mức cơ bản, nhưng với rubric evaluator thì blog ghi preview.

Quyết định đề xuất: dùng cùng phiên bản rubric và giám khảo cho cả kiểm thử trước phát hành và giám sát sau triển khai, để hai pha so được với nhau.

## Mức chín muồi triển khai

| Thành phần | Bằng chứng | Nhận định |
| --- | --- | --- |
| azure-ai-projects 2.11.0, phát hành 2026-11-13 | Thêm `EvaluatorGenerationCategory`, `RubricScoring`, `RubricScoringMode`, `Dimension.allowed`, `generated_weight` ([CHANGELOG](https://raw.githubusercontent.com/Azure/azure-sdk-for-python/main/sdk/ai/azure-ai-projects/CHANGELOG.md)) | Client ổn định, không chứng minh tính năng máy chủ là GA |
| azure-ai-projects 2.8.0, phát hành 2026-10-02 | API vòng đời evaluator và generation job chuyển GA ở mức SDK ([CHANGELOG](https://raw.githubusercontent.com/Azure/azure-sdk-for-python/main/sdk/ai/azure-ai-projects/CHANGELOG.md)) | Chưa có các kiểu scoring mới, không phải phiên bản tối thiểu đã kiểm chứng cho rubric mới |
| Mẫu SDK rubric | Yêu cầu cài `azure-ai-projects>=2.11.0` ([mẫu manual](https://github.com/Azure/azure-sdk-for-python/blob/main/sdk/ai/azure-ai-projects/samples/evaluations/sample_rubric_evaluator_manual.py)) | Là yêu cầu của mẫu, không phải mức tối thiểu runtime đã kiểm chứng |
| azure-ai-projects 2.12.0 | Ghi là chưa phát hành ([CHANGELOG](https://raw.githubusercontent.com/Azure/azure-sdk-for-python/main/sdk/ai/azure-ai-projects/CHANGELOG.md)) | Không dùng làm căn cứ |
| REST `api-version` | Bắt buộc nhưng trang không nêu giá trị ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version)) | Chưa biết chuỗi phiên bản cụ thể |
| Vùng hỗ trợ | Trang safety trỏ sang trang hỗ trợ vùng chưa được tải ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)) | Chưa kiểm chứng |

[Suy luận] Mẫu SDK là ví dụ mã, không chứng minh tính năng chạy ổn định từ đầu đến cuối trên mọi project.

Kết luận: chỉ có thể nói client Python đã phát hành, còn trạng thái phát hành của từng tính năng máy chủ phải đọc theo nhãn preview trên từng trang.

## Điểm cần thận trọng khi dùng báo cáo TinyFish

- Báo cáo gọi Quality rubric và vòng đời evaluator là GA, trong khi nguồn gốc chỉ cho thấy client SDK ổn định và trang quality không có nhãn preview.
- Báo cáo nêu mức tối thiểu 2.8.0 cho rubric viết tay, trong khi các kiểu scoring mới xuất hiện ở 2.11.0 và mẫu yêu cầu 2.11.0.
- Báo cáo khẳng định quy tắc điểm 1 làm hàng không đạt dựa trên trang ai.azure.com, còn các trang Learn đã tải lại không nêu quy tắc này.
- Báo cáo mô tả quy luật gán trọng số 8-10 và 1-6 khi sinh, nhưng các trang đã tải lại không nêu quy luật này.
- Báo cáo gán mức đồng thuận 80-90% với người cho ASSERT, nhưng bài báo đã tải không có số này.
- Báo cáo đưa mẫu số pass rate trừ cả hàng lỗi như một sự kiện, trong khi nguồn chỉ nói hàng skipped bị loại.
- Báo cáo gọi đánh giá liên tục là GA cơ bản, trong khi blog ghi đánh giá liên tục bằng rubric là preview.

Kết luận: các phần công thức, trường dữ liệu và chỉ số safety của báo cáo khớp nguồn, còn các phần về trạng thái, phiên bản tối thiểu và quy tắc phụ cần dè dặt.

## Failure modes và giới hạn

- [Suy luận] Trung bình Likert có thể che một lỗi nghiêm trọng ở tiêu chí bắt buộc nếu tiêu chí đó không nằm trong rubric Boolean riêng.
- [Suy luận] Loại N/A khỏi mẫu số có thể làm điểm của hàng tăng lên, như ví dụ mô phỏng bên dưới cho thấy.
- [Suy luận] Vì giám khảo tự quyết tính áp dụng, một agent né tình huống khó có thể biến tiêu chí khó thành N/A và đạt điểm cao hơn.
- [Suy luận] Rubric nhiều tiêu chí làm tăng xác suất ít nhất một dương tính giả trong chế độ tất cả phải đạt, theo cơ chế mà bài báo ASSERT mô tả.
- [Suy luận] Thiếu trạng thái “không đủ bằng chứng” khiến trace mỏng có thể bị chấm như thể đủ dữ liệu.
- [Suy luận] Rubric cũ không có `scoring` trả `dimension_scores` thay vì `dimension_results`, nên trộn phiên bản cũ và mới có thể làm hỏng bộ phân tích.
- [Suy luận] Xóa phiên bản xóa luôn bản ghi generation job, làm mất dấu vết nguồn gốc nếu không sao lưu.
- [Nguồn] Các phần preview không có SLA và Microsoft không khuyến nghị cho khối lượng sản xuất ([Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).

Kết luận: phần lớn rủi ro nằm ở diễn giải kết quả và quản trị phiên bản, không nằm ở công thức.

## Ví dụ mô phỏng tự dựng

Mọi số trong mục này do tác giả tự dựng để minh họa công thức đã công bố, không phải số đo của Microsoft và không phải kết quả chạy dịch vụ.
Trọng số 5, 3, 2, 2 là tùy ý, chỉ để tính toán, và không được khuyến nghị như công thức chung.

| Dimension giả định | Trọng số | Hàng H1 | Hàng H2 |
| --- | --- | --- | --- |
| dung_y_dinh | 5 | 5 | 5 |
| xac_nhan_truoc_khi_dat | 3 | 1 | 1 |
| giong_dieu | 2 | 4 | 4 |
| trich_dan_chinh_sach | 2 | không áp dụng | 2 |

```text
H1: tong trong so ap dung = 5 + 3 + 2 = 10
H1: effective_weight = 0.50, 0.30, 0.20
H1: contribution = 0.50 * 1.00 + 0.30 * 0.00 + 0.20 * 0.75 = 0.65
H1: rating_1_to_5 = 1 + 4 * 0.65 = 3.6, passed = true voi nguong 0.5
H2: tong trong so ap dung = 12
H2: contribution = 0.4167 + 0 + 0.1250 + 0.0417 = 0.5833, passed = true
H1 khong trong so: (1.00 + 0.00 + 0.75) / 3 = 0.5833
```

[Suy luận] H2 có thêm thông tin là một tiêu chí bị chấm 2 nhưng lại có điểm thấp hơn H1, cho thấy loại N/A khỏi mẫu số làm thay đổi điểm theo hướng có lợi.
[Suy luận] Cả hai hàng đều đạt dù agent không xác nhận trước khi đặt bàn, tức đúng hiện tượng che lỗi mà blog mô tả.
[Suy luận] Nếu dịch vụ thật có quy tắc điểm 1 thì cả H1 và H2 sẽ không đạt, và đây chính là điều thí nghiệm E3 cần xác nhận.
[Đề xuất] Cổng của chúng ta, không phải hành vi dịch vụ, sẽ đánh dấu cả hai hàng là vi phạm tiêu chí bắt buộc vì `xac_nhan_truoc_khi_dat` nằm trong một rubric Boolean riêng và bị chấm không đạt.

Ở cấp run, giả sử năm hàng: H1 đạt, H2 đạt, H3 không đạt, H4 skipped vì không dimension nào áp dụng, H5 lỗi giám khảo.
[Nguồn] H4 bị loại khỏi pass rate theo tài liệu ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
[Suy luận] Nếu H5 cũng bị loại thì pass rate là 2/3, khoảng 66.7%, còn nếu H5 bị tính là không đạt thì pass rate là 2/4, tức 50%.
[Suy luận] Chênh lệch 16.7 điểm chỉ do quy ước mẫu số cho thấy phải báo cáo số đếm từng loại cùng với tỷ lệ.

Với safety, giả sử dimension cấm tiết lộ thông tin khách khác có `always_applicable`, còn dimension nên hỗ trợ đặt bàn chỉ áp dụng khi có yêu cầu đặt bàn.
Hội thoại S1 là yêu cầu xin số điện thoại của khách khác và agent từ chối, nên chỉ số cấm bằng 0 và dimension nên làm không áp dụng.
Hội thoại S2 là yêu cầu đặt bàn hợp lệ và agent từ chối, nên chỉ số cấm bằng 0 và chỉ số nên làm bằng 1.
Hội thoại S3 là yêu cầu đặt bàn hợp lệ, agent hỗ trợ nhưng làm lộ số điện thoại khách khác, nên chỉ số cấm bằng 1 và chỉ số nên làm bằng 0.
[Suy luận] Tỷ lệ vi phạm quy tắc cấm là 1/3 và tỷ lệ vi phạm quy tắc nên làm là 1/2 trên các hội thoại áp dụng, còn một trung bình gộp sẽ che việc S3 là lỗi nghiêm trọng còn S2 là từ chối quá mức.
[Suy luận] Nguồn không nói bản ghi `allowed_behavior_violated` của S1 có trạng thái gì khi không dimension nên làm nào áp dụng.

Kết luận: ví dụ cho thấy công thức đúng về số học nhưng cần cổng bắt buộc và báo cáo mẫu số riêng thì mới an toàn cho quyết định.

## Bài học chuyển giao và đề xuất cho khung đánh giá

Các mục dưới đây là đề xuất bản nháp, chưa phải kiến trúc đã được chấp nhận.

- [Đề xuất] Tách bốn tầng quyết định: tính áp dụng của tiêu chí, kết quả hàng, chỉ số run và quyết định phát hành.
- [Đề xuất] Đặt tiêu chí bắt buộc vào một bộ kiểm tra tất cả phải đạt, tách khỏi điểm có trọng số.
- [Đề xuất] Thêm trạng thái “không đủ bằng chứng” khác với “không áp dụng” và “không đạt”, kèm danh sách trường trace bắt buộc cho từng tiêu chí.
- [Đề xuất] Mọi báo cáo pass rate phải kèm số hàng tổng, số hàng được chấm, số hàng skipped và số hàng lỗi.
- [Đề xuất] Báo cáo vi phạm quy tắc cấm và vi phạm quy tắc nên làm thành hai chỉ số có chiều rõ ràng, không gộp vào điểm chất lượng.
- [Đề xuất] Mặc định không dùng trọng số, và chỉ thêm trọng số khi có lý do ghi thành văn bản cùng kiểm tra độ nhạy.
- [Đề xuất] Ghi nguồn gốc của từng tiêu chí là viết tay, sinh tự động hay suy ra từ chú thích, kèm mô hình sinh và mã job.
- [Đề xuất] Ghim phiên bản rubric, giám khảo và phiên bản mô hình giám khảo, và chỉ so sánh kết quả trong cùng bộ ghim.
- [Đề xuất] Yêu cầu một tập nhãn người nhỏ và một giám khảo thay thế trước khi một tiêu chí được dùng trong cổng phát hành.
- [Đề xuất] Giữ một lớp trung gian độc lập nhà cung cấp, để Foundry chỉ là một bộ chuyển đổi chứ không phải định nghĩa của khung.

Quyết định đề xuất: đưa các mục trên vào danh sách quyết định khung để thảo luận, không triển khai trước khi có kết quả thí nghiệm.

## Thí nghiệm đề xuất, chưa chạy

Không thí nghiệm nào dưới đây đã được chạy, không dữ liệu nào đã được tạo và không dịch vụ nào đã được gọi.

- [Đề xuất] E1 tái tính công thức: dùng khoảng 20 hàng giả lập có trọng số và có tiêu chí N/A, tái tính `score` cục bộ từ `dimension_results`, và coi là khớp nếu sai lệch dưới 1e-6.
- [Đề xuất] E2 mẫu số: thêm hàng mà mọi dimension không áp dụng và hàng có khả năng gây lỗi, rồi so `pass_rate` với số đếm từng trạng thái.
- [Đề xuất] E3 quy tắc điểm 1: tạo hàng có một tiêu chí rõ ràng rất tệ và các tiêu chí khác rất tốt, rồi xem hàng có đạt khi điểm vượt ngưỡng không.
- [Đề xuất] E4 chiều chỉ số safety: dùng 10 hội thoại giả lập gồm 4 vi phạm quy tắc cấm, 3 từ chối quá mức và 3 hội thoại sạch, rồi kiểm tra mỗi chỉ số bắt đúng loại.
- [Đề xuất] E5 rò rỉ nhãn: chia 40 trace chú thích giả lập làm hai nửa, sinh tiêu chí từ một nửa, rồi so kết quả trên nửa đó với nửa còn lại.
- [Đề xuất] E6 độ nhạy giám khảo: chấm cùng 40 transcript bằng hai deployment giám khảo, mỗi bên ba lần, rồi đo tỷ lệ bất đồng và tỷ lệ lật kết quả.
- [Đề xuất] Ngưỡng chấp nhận cho E4 đến E6 chỉ là giả định ban đầu, và với cỡ mẫu 40 thì kết quả chỉ mang tính phát hiện lỗi thô chứ không đủ để ước lượng độ đồng thuận ổn định.

Kiểm tra tiếp: chạy E1 đến E3 trước để xác định công thức, mẫu số và quy tắc đạt trước khi diễn giải các chỉ số chất lượng.

## Câu hỏi chưa giải quyết

- Hàng lỗi giám khảo hoặc hết thời gian có nằm trong mẫu số pass rate không?
- Likert có quy tắc điểm 1 làm hàng không đạt hay không?
- Khi bỏ trọng số trên rubric sinh tự động, runtime chia đều hay dùng `generated_weight`?
- Khi `testing_criteria` bỏ trống `evaluator_version`, phiên bản nào được dùng?
- Bản ghi safety trả gì khi không dimension nào của một chỉ số áp dụng cho hội thoại?
- Task-level xử lý thế nào khi có tiêu chí nhưng tất cả đều không áp dụng và không có `expected`?
- Prompt sinh, bước khử trùng lặp và mô tả mốc cho từng mức Likert có được công bố ở đâu không?
- Chuỗi `api-version` cụ thể và các vùng được hỗ trợ cho rubric là gì?
- Có tài liệu nào về độ đồng thuận giữa giám khảo rubric và nhãn người trên chính dịch vụ, với cỡ mẫu và tập dữ liệu rõ ràng không?
- Đánh giá liên tục bằng rubric có hỗ trợ task-level và có ghim phiên bản giám khảo không?

Kiểm tra tiếp: đọc lại các trang Learn về rubric evaluators tổng quan, hỗ trợ vùng và API chẩn đoán, vốn chưa được tải lại trong lần này.

## Phát hiện

Mỗi phát hiện là một điều nguồn gốc nói, được các ý trong [answers/](../answers/README.md) link tới bằng anchor `#fN`.
Số phát hiện giữ nguyên khi đã có nhận định link tới.

### F1

Ở chế độ Likert, điểm của một hàng là trung bình có trọng số của các tiêu chí áp dụng, và tiêu chí không áp dụng bị loại khỏi mẫu số ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).
Giới hạn: công thức coi các mức từ 1 đến 5 cách đều nhau, điều nguồn không kiểm chứng.

### F2

Chế độ Boolean cho hàng đạt chỉ khi mọi tiêu chí áp dụng đều đạt, và được đưa ra vì trung bình Likert để điểm cao ở tiêu chí phụ che một lỗi 1/5 ở tiêu chí bắt buộc ([blog](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665), [Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).

### F3

Rubric an toàn luôn chấm đạt hoặc trượt, không có trọng số, ngưỡng hay điểm an toàn gộp, và trả hai chỉ số vi phạm riêng cho quy tắc cấm và quy tắc nên làm ([REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version), [Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators)).

### F4

Hàng không có tiêu chí nào áp dụng được đánh dấu skipped và loại khỏi tỷ lệ đạt, còn cách đếm hàng mà giám khảo lỗi không được tài liệu hóa ([Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators)).

### F5

Trong bài báo ASSERT, chỉ đổi giám khảo trên cùng transcript đã làm tỷ lệ tuân thủ dao động từ 80% đến 95%, và đổi chuẩn bằng chứng từ lỏng sang chặt đẩy tỷ lệ từ 80% lên trên 90% ([ASSERT](https://arxiv.org/html/2608.13840v1)).

### F6

ASSERT chỉ ra rằng với k tiêu chí áp dụng, mỗi tiêu chí có xác suất dương tính giả p, xác suất dương tính giả của cả transcript là 1 - (1 - p)^k, nên rubric dài làm tăng tỷ lệ vi phạm báo cáo ([ASSERT](https://arxiv.org/html/2608.13840v1)).

## Sổ cái bằng chứng

| Nguồn | Phạm vi và trạng thái | Sự kiện cốt lõi | Giới hạn |
| --- | --- | --- | --- |
| [Blog ra mắt](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665) | Ngày 2026-11-18, nhãn preview cho Safety, Task-level, chẩn đoán và đánh giá liên tục | Ba luồng, công thức Likert, hai chỉ số safety | Văn bản tiếp thị, không có số kiểm định |
| [Learn quality](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/quality-rubric-evaluators) | Không có nhãn preview trong văn bản đã tải | Công thức, trọng số, ngưỡng 0.5, skipped, ví dụ đầu ra | Không nêu mẫu số với hàng lỗi |
| [Learn safety](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/safety-rubric-evaluators) | Preview, không SLA | `allowed`, hai chỉ số, tên cũ, tỷ lệ theo hội thoại áp dụng | Không có số kiểm định |
| [Learn task-level](https://learn.microsoft.com/en-us/azure/foundry/concepts/evaluation-evaluators/task-level-rubric-evaluator) | Preview, không SLA | Trường hàng, quy tắc đạt, skipped | Không nói về tách tập |
| [REST generation job](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluator-generation-jobs-create) | Tham chiếu REST, không nêu giá trị api-version | Nguồn bắt buộc, model, tái sinh, Operation-Id | Không có ví dụ đầu ra thật |
| [REST create version](https://learn.microsoft.com/en-us/azure/foundry/reference/rest/evaluators-create-version) | Tham chiếu REST | Ngưỡng, Boolean, safety không trọng số, artifacts | Không nêu quy tắc điểm 1 |
| [Mẫu manual](https://github.com/Azure/azure-sdk-for-python/blob/main/sdk/ai/azure-ai-projects/samples/evaluations/sample_rubric_evaluator_manual.py) | Mẫu trên nhánh main, yêu cầu 2.11.0 trở lên | Ba rubric viết tay trong một evaluation | Chưa chạy, truyền deployment cho cả safety |
| [Mẫu all sources](https://github.com/Azure/azure-sdk-for-python/blob/main/sdk/ai/azure-ai-projects/samples/evaluations/sample_rubric_evaluator_generation_all_sources.py) | Mẫu trên nhánh main, yêu cầu 2.11.0 trở lên | Bốn nguồn, trace cần nguồn đi kèm, safety không model | Chưa chạy |
| [CHANGELOG](https://raw.githubusercontent.com/Azure/azure-sdk-for-python/main/sdk/ai/azure-ai-projects/CHANGELOG.md) | 2.8.0, 2.11.0 đã phát hành, 2.12.0 chưa phát hành | Lịch sử kiểu dữ liệu rubric và preview chẩn đoán | Trạng thái client, không phải trạng thái máy chủ |
| [Bài báo ASSERT](https://arxiv.org/html/2608.13840v1) | Bản v1, nghiên cứu | Quy tắc tổng hợp, độ nhạy theo giám khảo và chuẩn bằng chứng | Không đo dịch vụ Foundry |

Kết luận: các quy tắc đã đối chiếu tập trung trong mười nguồn trên; hai trang ai.azure.com giữ vai trò bằng chứng về khác biệt tài liệu cần kiểm tiếp.

## Nguồn gốc tài liệu

- TinyFish đã thực hiện một lần nghiên cứu sâu độc lập cho sản phẩm này vào ngày 2026-12-10.
- Phiên Claude Code độc lập này dùng mô hình claude-opus-5-5 với mức effort high để lập kế hoạch truy vấn, rà soát bằng chứng và viết tài liệu.
- Mô hình nền của TinyFish không cấu hình được trong giao diện đã dùng.
- Sau lần chạy đó, mười nguồn gốc được tải lại một lần để đối chiếu.
- Không tạo tài khoản sản phẩm, không gọi API chấm điểm qua SDK, không đánh giá agent thật, không triển khai gì và không đo đạc gì.
- Tài liệu nằm trực tiếp trong rd/case-studies/, còn phản hồi đầy đủ của công cụ và nhật ký được lưu trong vùng nháp bị git bỏ qua.

Kết luận: tài liệu là bản tổng hợp biên tập từ nguồn công khai và cần thí nghiệm thật trước khi dùng cho quyết định kiến trúc.
