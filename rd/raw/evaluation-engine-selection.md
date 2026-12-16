# Chọn nền cho hệ thống chấm

Ngày: 2026-12-11. Trạng thái: đã đóng lượt 1; chọn Inspect theo ADR-0026 sau khi đối chứng hai bộ với mô hình thật.

## Đọc nhanh

Lượt này tìm nền để chạy trợ lý hoàn tiền thật và chấm kết quả tự động.
Công cụ được đối chiếu theo khả năng chạy agent, chấm bằng mã và bằng AI, và xuất báo cáo mà giao diện hiện có đọc được.
Các công cụ phổ biến đều có phần chấm dùng lại được, nhưng dữ liệu cửa hàng và luật kết luận vẫn cần mã riêng.
Inspect và Promptfoo đã giữ đủ kết quả trong phép đối chứng cùng agent, còn DeepEval mới có bằng chứng từ nguồn ngoài.
Đã chốt Inspect; bước tiếp theo là chốt cách đưa agent vào hệ thống.

## Câu hỏi của lượt

Câu hỏi: Q-02 (cách đo và trọng số), dùng công cụ có sẵn hay tự viết để chạy agent hoàn tiền, chấm bằng mã và AI, và xuất báo cáo hiện có?
Quyết định mở khóa: [ADR-0026](../decisions/adr-0026-evaluation-engine.md).
Hạn giờ: 3 giờ, tính cả tìm nguồn và thử kỹ thuật.
Điều kiện dừng: một phương án chạy được agent mẫu, chấm bằng mã và AI, và ghi báo cáo qua máy kiểm; hoặc hết giờ với giới hạn được ghi rõ.

## Cách thu

Dùng TinyFish Search và Fetch qua CLI đã cài trên máy, không dùng công cụ tìm kiếm khác hoặc lượt deep research tính phí.
Đọc lại bằng chứng cũ trong [lượt thị trường](agent-evaluation-market.md), [nghiệp vụ mẫu](sample-agent-domain.md) và hồ sơ ở `archive/research/` trước khi tìm mới.
Đầu ra công cụ và bản thử nằm trong `scratch/evaluation-engine/`, không được Git theo dõi.
Chín truy vấn và năm lô đọc trang được gom thành ba hướng: công cụ phổ biến, cơ chế tích hợp, và hướng nghiên cứu mới.
Đã rà 126 URL khác nhau, tính cả URL chuyển hướng; đọc được 43 trang đích khác nhau.
Một đường dẫn Phoenix cũ báo không tồn tại; đã đọc trang Code Evaluators thay thế.
Danh sách URL, truy vấn và lỗi nằm trong `scratch/evaluation-engine/source-manifest.json`.
CLI hiện không có tham số `purpose`; mục đích tìm kiếm được ghi trong câu hỏi của lượt và nội dung truy vấn.
Tách nguồn đã đọc toàn văn khỏi đầu mối chỉ xuất hiện trong kết quả tìm kiếm; không dùng đoạn tìm kiếm để chứng minh tính năng.
Không dùng tuyên bố của nhà cung cấp làm bằng chứng độc lập về độ chính xác.
Không tìm được phép so sánh độc lập trên cùng agent, dữ liệu và tiêu chí để xếp hạng công cụ nào chấm chính xác nhất.
Vì vậy, thuật ngữ tiên tiến nhất hiện nay (state of the art) ở lượt này chỉ những hướng kỹ thuật mới đáng đối chiếu, không phải danh hiệu đã được đo.

Các truy vấn đã chạy:

1. `popular open source agent evaluation frameworks GitHub stars DeepEval Promptfoo Inspect AI Langfuse Phoenix Braintrust LangSmith`
2. `Inspect AI DeepEval Promptfoo agent evaluation custom tool environment state multi turn`
3. `Braintrust LangSmith Langfuse Phoenix agent evaluation experiment custom scorers local datasets`
4. `agent evaluation Harbor Bloom Petri tau2 bench state of the art evaluation framework`
5. `site:inspect.aisi.org.uk agent bridge custom scorers store mockllm model grading`
6. `site:alignment.anthropic.com Petri Inspect Bloom evaluation limitations`
7. `site:arize.com/docs/phoenix evaluation experiments custom evaluators`
8. `site:ai.pydantic.dev evals LLMJudge report serializing evaluator`
9. `Inspect AI agent evaluation custom scorer sandbox documentation`

Hướng thứ nhất cho danh sách ứng viên; hướng thứ hai kiểm khả năng dựng; hướng thứ ba kiểm điều nên học và giới hạn áp dụng.

## Tư liệu đã đọc

### Dấu hiệu phổ biến từ kho mã

Nguồn: [Promptfoo](https://github.com/promptfoo/promptfoo), [DeepEval](https://github.com/confident-ai/deepeval), [Inspect AI](https://github.com/UKGovernmentBEIS/inspect_ai), [Langfuse](https://github.com/langfuse/langfuse), [Phoenix](https://github.com/Arize-ai/phoenix), [MLflow](https://github.com/mlflow/mlflow), [Pydantic AI](https://github.com/pydantic/pydantic-ai), [Harbor](https://github.com/laude-institute/harbor), cấp bằng chứng C về mức quan tâm công khai.
Vị trí: phần Stars trên trang kho mã do TinyFish trả về ngày 2026-12-11.
Trích nhãn: "Stars".

| Kho mã | Sao hiển thị, đã làm tròn | Giới hạn |
| --- | --- | --- |
| Langfuse | 38,5 nghìn | Sao của cả nền tảng |
| MLflow | 29,1 nghìn | Gồm cả hệ sinh thái học máy, không riêng chấm agent |
| Promptfoo | 28,2 nghìn | Gồm cả thử prompt và thử tấn công |
| Pydantic AI | 21,6 nghìn | Sao của cả hệ sinh thái, không phải riêng Pydantic Evals |
| DeepEval | 19,9 nghìn | Sao của cả thư viện |
| Phoenix | 12,5 nghìn | Gồm cả theo dõi bản ghi |
| Harbor | 7,9 nghìn | Sao của bộ chạy môi trường |
| Inspect AI | 3,5 nghìn | Không suy ra mức dùng trong tổ chức từ số sao |

Các số này là ảnh chụp từ trang công khai do TinyFish đọc, không phải số người dùng, doanh thu hoặc độ chính xác.
Không so sao SDK của Braintrust hoặc thư viện AgentEvals với sao toàn bộ nền tảng.
Kết luận: dùng số sao để xác nhận có cộng đồng quan tâm, không dùng làm điểm chọn kiến trúc.

### Inspect AI chạy agent và công cụ

Nguồn: [Agents](https://inspect.aisi.org.uk/agents.html), [Agent Bridge](https://inspect.aisi.org.uk/agent-bridge.html), tài liệu gốc, cấp bằng chứng A về giao diện được công bố.
Vị trí: Overview và Python agents.
Trích: "Integrating external agent frameworks via the Agent Bridge."

Inspect hỗ trợ vòng agent có công cụ, agent tự viết và nối agent từ thư viện khác.
Bộ chạy đánh giá (evaluation harness) là phần tổ chức ca thử, lần chạy, công cụ và thu kết quả.
Cầu nối agent (agent bridge) chuyển các lời gọi mô hình của agent sang nhà cung cấp mà Inspect đang quản lý.
Cầu nối Python chạy cùng tiến trình; cầu nối trong môi trường cô lập dành cho chương trình chạy riêng.
Có giới hạn số thông điệp, token và thời gian, cùng cơ chế phục hồi lần chạy.
Kết luận: có căn cứ để thử Inspect làm bộ chạy, nhưng đây chưa phải bằng chứng kết nối được mọi endpoint đóng.

### Inspect AI chấm bằng mã và mô hình

Nguồn: [Custom Scorers](https://inspect.aisi.org.uk/custom-scorers.html), [Model Grading](https://inspect.aisi.org.uk/model-graded.html.md), tài liệu gốc, cấp bằng chứng A.
Vị trí: Score, Value, ví dụ bộ chấm và phần chọn mô hình giám khảo.
Trích: "Custom scorers are functions that take a TaskState and Target, and yield a Score."

Bộ chấm (scorer) nhận trạng thái lần chạy và đáp án mong đợi để trả điểm cùng giải thích.
Có thể viết mã đọc trạng thái cuối và lịch sử để kiểm quy tắc.
Giám khảo có thể dùng mô hình riêng, mẫu hướng dẫn riêng và toàn bộ lịch sử hội thoại.
Nếu không khai mô hình giám khảo hoặc vai trò giám khảo, cấu hình có thể rơi về chính mô hình đang được chấm.
Kết luận: bản thử phải chỉ định giám khảo rõ ràng; không coi cấu hình mặc định là tách biệt agent và người chấm.

### Inspect AI phân biệt lỗi chấm

Nguồn: [Scoring Policy](https://inspect.aisi.org.uk/scoring-policy.html.md), tài liệu gốc, cấp bằng chứng A.
Vị trí: The three outcomes, Unscoreable samples và Run settings.
Trích: "The grader’s output".

Tài liệu phân biệt trả điểm, bộ chấm ném lỗi và không lấy được kết luận.
Kết quả không chấm được dùng `Score.unscored()` và ra khỏi phép tính chỉ số; lỗi thực thi được ghi riêng.
Tài liệu hiện hành ghi giám khảo trả sai định dạng là không chấm được, không tự biến thành agent trả lời sai.
Mặc định dừng lần chạy khi có lỗi; phải đặt chính sách tiếp tục và thử lại có chủ đích.
Kết luận: vẫn cần ánh xạ sang năm trạng thái của dự án, và kiểm hành vi của phiên bản cài thực tế.

### Inspect AI xuất bản ghi

Nguồn: [Log Files](https://inspect.aisi.org.uk/eval-logs.html), tài liệu gốc, cấp bằng chứng A.
Vị trí: Log Analysis, Log Formats và Log File API.
Trích: "Both formats are fully supported by the Log File API".

Mỗi lần chấm có bản ghi gồm mẫu, kết quả, lỗi và thống kê dùng mô hình.
Inspect có định dạng `.eval` và JSON, đồng thời khuyên đọc bằng API thay vì phụ thuộc cấu trúc file bên trong.
Kết luận: viết bộ chuyển đổi (exporter) từ API bản ghi sang báo cáo của dự án, không cho giao diện phụ thuộc định dạng riêng của Inspect.

### DeepEval

Nguồn: [Agent Quickstart](https://deepeval.com/docs/getting-started-agents), [Custom Metrics](https://deepeval.com/docs/metrics-custom), [Tool Correctness](https://deepeval.com/docs/metrics-tool-correctness), tài liệu gốc, cấp bằng chứng A.
Vị trí: tracing, BaseMetric và Required Arguments.
Trích: "Every run emits a trace".

DeepEval gắn phép đo vào cả lần chạy hoặc từng thành phần của agent qua bản ghi thực thi.
Có phép chấm tự viết bằng mã và phép chấm bằng mô hình, dùng được với quy trình kiểm thử Python.
Phép chấm dùng công cụ nhận danh sách đã gọi và danh sách mong đợi; không tự chứng minh dữ liệu cửa hàng đã đổi đúng.
Kết luận: là ứng viên cho lớp chấm; vẫn cần phần môi trường, điều phối hội thoại và kiểm trạng thái nghiệp vụ riêng.

### Promptfoo

Nguồn: [Simulated User](https://www.promptfoo.dev/docs/providers/simulated-user/), [Assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/), [Command Line](https://www.promptfoo.dev/docs/usage/command-line/), tài liệu gốc, cấp bằng chứng A.
Vị trí: How it works, Using with Custom Providers, bảng assertion và export.
Trích: "The Simulated User Provider works with custom providers".

Promptfoo có người dùng mô phỏng, hội thoại nhiều lượt và nối agent qua mã Python hoặc JavaScript.
Phép kiểm (assertion) là điều kiện dùng để quyết định một đầu ra có đáp ứng kỳ vọng hay không.
Có phép kiểm bằng mã, bằng AI và xuất kết quả qua CLI.
Không dùng phép gộp điểm mặc định để thay luật cổng của dự án.
Kết luận: ứng viên mạnh khi cần kiểm agent qua endpoint và cấu hình khai báo; vẫn phải đưa trạng thái công cụ và cửa hàng vào bằng chứng.

### Pydantic Evals

Nguồn: [Overview](https://pydantic.dev/docs/ai/evals/evals/), [LLM Judge](https://pydantic.dev/docs/ai/evals/evaluators/llm-judge/), tài liệu gốc, cấp bằng chứng A.
Vị trí: installation, data model, evaluator và giới hạn dữ liệu đưa vào giám khảo.
Trích: "does not depend on `pydantic-ai`".

Pydantic Evals tách ca, bộ dữ liệu, hàm chạy và hàm chấm bằng các kiểu dữ liệu Python.
Có bộ chấm tự viết, giám khảo AI và chấm hành vi bên trong qua bản ghi OpenTelemetry.
OpenTelemetry là cách ghi dấu các thao tác để nối chúng thành một hành trình thực thi.
Logfire là lớp xem kết quả tùy chọn, không phải điều kiện dùng thư viện chấm.
Kết luận: đối chứng đáng thử cho thiết kế Python nhỏ gọn có kiểu rõ ràng; không bị buộc viết agent bằng Pydantic AI.

### LangSmith và AgentEvals

Nguồn: [LangSmith Evaluation](https://docs.langchain.com/langsmith/evaluation), [AgentEvals](https://github.com/langchain-ai/agentevals), tài liệu và mã gốc, cấp bằng chứng A.
Vị trí: offline evaluation, online evaluation và Quickstart.
Trích: "with a focus on **agent trajectory**".

LangSmith tổ chức bộ ca, thí nghiệm, chấm bằng mã hoặc AI, và theo dõi dữ liệu vận hành.
AgentEvals là thư viện riêng tập trung vào hành trình gọi công cụ, gồm so khớp và giám khảo AI.
Một chuỗi gọi hợp lý chưa chứng minh trạng thái hoàn tiền đúng.
Kết luận: phù hợp quản lý vòng thử và chấm hành trình; cần môi trường hoàn tiền cùng luật cổng riêng.

### Braintrust

Nguồn: [Evaluate systematically](https://docs.braintrust.dev/evaluate), tài liệu gốc, cấp bằng chứng A.
Vị trí: Data, Task, Evaluators và offline evaluation.
Trích: "Scorers measure quality with numeric scores".

Braintrust chia thí nghiệm thành dữ liệu, hàm chạy và bộ chấm, có mã riêng lẫn giám khảo AI.
Tài liệu có đường chạy agent tự viết qua remote evals hoặc sandbox.
Chưa kiểm chứng chế độ chạy hoàn toàn cục bộ và cách xuất đủ bằng chứng theo hợp đồng của dự án.
Kết luận: ứng viên nền tảng quản lý thí nghiệm; chưa có lý do bắt buộc đưa dịch vụ này vào lõi v0.2.

### Langfuse

Nguồn: [Evaluation overview](https://langfuse.com/docs/evaluation/overview), tài liệu gốc, cấp bằng chứng A.
Vị trí: bảng use case và phần CI.
Trích: "Calibrate your LLM-as-a-judge".

Langfuse nối bản ghi, bộ ca, thí nghiệm, điểm tự động và nhãn người chấm.
Có hướng dẫn hiệu chỉnh giám khảo theo nhãn và kiểm suy giảm trong CI.
Kết luận: hữu ích cho phần đo khớp của v0.2 và theo dõi sau này, nhưng không thay môi trường nghiệp vụ.

### Phoenix

Nguồn: [Code Evaluators](https://arize.com/docs/phoenix/evaluation/server-evals/code-evaluators), tài liệu gốc, cấp bằng chứng A.
Vị trí: How It Works và Authoring an Evaluator.
Trích: "Python or TypeScript".

Phoenix cho gắn hàm chấm vào bộ ca, truyền đầu vào, đầu ra, tham chiếu và metadata.
Có đường chạy mã chấm trong sandbox phía máy chủ và đường dùng SDK cục bộ.
Không suy ra độ chính xác từ việc nền tảng cho tạo evaluator.
Kết luận: có thể quản lý kết quả và nhãn chấm, nhưng vẫn cần bộ chạy hoàn tiền.

### MLflow

Nguồn: [LLM and Agent Evaluation](https://mlflow.org/docs/latest/genai/eval-monitor/), tài liệu gốc, cấp bằng chứng A.
Vị trí: datasets, human feedback, LLM-as-a-Judge và systematic evaluation.
Trích: "Human feedback is essential".

MLflow tổ chức dữ liệu đánh giá, phản hồi của người, giám khảo tự viết và theo dõi kết quả.
Phạm vi của nền tảng rộng hơn lượt chấm một agent mẫu.
Kết luận: đáng cân nhắc khi cần quản lý nhiều thí nghiệm; chưa có lợi thế đã đo so với lõi nhỏ cho v0.2.

### Opik và Ragas

Nguồn: [Opik evaluation](https://www.comet.com/docs/opik/evaluation/overview), [Ragas agent metrics](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/agents/), tài liệu gốc, cấp bằng chứng A.
Vị trí: evaluation loop và Agentic or Tool use.
Trích từ Opik: "Each cycle adds a new test case."

Opik tổ chức vòng lấy lỗi trong bản ghi thành ca thử, sửa agent rồi chạy lại.
Ragas có phép đo hành vi như bám chủ đề và dùng công cụ; không chỉ chấm hệ hỏi đáp có truy xuất tài liệu.
Đã đọc thêm kho mã gốc của hai dự án để kiểm đây là công cụ đang được công bố, không chỉ tên trong bài so sánh.
Kết luận: không bỏ sót chúng trong khảo sát, nhưng chưa có bằng chứng cần thêm chúng vào bộ chạy v0.2.

### Harbor

Nguồn: [Motivation](https://www.harborframework.com/docs), [Task Structure](https://www.harborframework.com/docs/tasks), [kho mã Harbor](https://github.com/laude-institute/harbor), tài liệu và mã gốc, cấp bằng chứng A.
Vị trí: interfaces, task configuration, environment và verifier.
Trích: "evaluating and optimizing agents and models in container environments".

Harbor chuẩn hóa bài thử thành chỉ dẫn, môi trường, agent và bộ kiểm kết quả trong container.
Container là một môi trường chạy tách riêng để ca thử không dùng lẫn trạng thái với ca khác.
Có tích hợp agent CLI và nhà cung cấp môi trường để chạy nhiều ca song song.
Phải mô hình hóa nghiệp vụ hoàn tiền thành nhiệm vụ cùng môi trường và bộ kiểm riêng.
Kết luận: hướng mạnh về môi trường tái lập và mở rộng; chưa có căn cứ nó phù hợp hơn Inspect với hội thoại hoàn tiền hiện tại.

### Tau-bench hiện hành

Nguồn: [tau2-bench](https://github.com/sierra-research/tau2-bench), mã và README gốc, cấp bằng chứng A về cơ chế công bố.
Vị trí: README, phần 2.0 và domain structure.
Trích: "Judges do not change the task reward."

Kho tau2-bench hiện công bố hỗ trợ hội thoại chăm sóc khách hàng, công cụ và quy tắc theo từng miền.
README đã có thay đổi cho văn bản, giọng nói và nhiều ngôn ngữ; không giả định kết quả khác phiên bản còn so trực tiếp được.
Tách điểm nhiệm vụ khỏi một số giám khảo bổ sung là gợi ý phù hợp với luật cổng của dự án.
Kết luận: lấy cảm hứng từ nghiệp vụ và kiểm trạng thái; không bê nguyên bộ benchmark làm chuẩn cho mọi agent.

### SAP TED

Nguồn: [Agent Quality Inspect](https://github.com/SAP/agent-quality-inspect), mã và README của tác giả, cấp bằng chứng B về phương pháp nghiên cứu.
Vị trí: Overview, Features và Prerequisites.
Trích: "subgoal-based evaluation".

TED chấm tiến độ qua các mục tiêu nhỏ, xét từng lượt và lần gọi công cụ, rồi phân tích lỗi.
Có người dùng mô phỏng với mức hiểu biết khác nhau và bộ nối Tau2Bench, ToolSandbox.
README yêu cầu Azure OpenAI cho cách chạy được hướng dẫn; chưa thử tính khả chuyển sang nhà cung cấp khác.
Kết luận: học cách chẩn đoán quá trình, không thay phép so trạng thái hoàn tiền bằng phán đoán tiến độ.

### Bloom

Nguồn: [Bloom](https://alignment.anthropic.com/2025/bloom-auto-evals/), công bố của tác giả, cấp bằng chứng B.
Vị trí: Overview và Limitations.
Trích: "simulates user interactions and tool responses rather than using real ones".

Bloom tự sinh tình huống để đo hành vi như xu nịnh hoặc lừa dối theo mục tiêu người nghiên cứu đặt.
Tác giả tự ghi nó kém phù hợp với kiểm đúng khách quan và việc nhiệm vụ thực sự hoàn thành.
Công cụ mô phỏng cả phản hồi công cụ nên không xác minh hậu quả thật trong cửa hàng.
Kết luận: có thể học cho lượt sinh ca sau này; không chọn làm lõi kiểm trạng thái của v0.2.

### Petri và Petri 2

Nguồn: [Petri](https://alignment.anthropic.com/2025/petri/), [Petri 2](https://alignment.anthropic.com/2026/petri-v2/), [Inspect Petri](https://github.com/meridianlabs-ai/inspect_petri), công bố và mã của tác giả, cấp bằng chứng B.
Vị trí: cách audit, cải thiện realism và README cài `petri-v2`.
Trích từ Petri 2: "a realism classifier".

Petri dùng agent kiểm toán để dựng và điều khiển tương tác nhiều lượt rồi chấm hành vi bằng giám khảo.
Petri 2 thêm kiểm độ giống tình huống thật và sửa chỉ dẫn để giảm dấu hiệu khiến mô hình nhận ra đang bị thử.
Kho mã hiện chuyển hướng sang Inspect Petri; phải ghi đích chuyển hướng thay vì coi hai kho là hai sản phẩm độc lập.
Kết luận: hướng tiên tiến đáng học về mô phỏng và kiểm giám khảo, không phải bằng chứng agent hoàn tiền đã làm đúng.

### Góc nhìn nghiên cứu về chấm agent

Nguồn: [Emerging Trends in AI Agent Evaluation](https://sage.cs.princeton.edu/trends/), trang nghiên cứu SAgE, cấp bằng chứng B.
Vị trí: Model evaluation and agent evaluation và Three layers of evaluation.
Trích: "the trajectory (the process), the final state (the result), or both".

Trang phân biệt chấm một câu trả lời với chấm hệ gồm mô hình, khung điều khiển và công cụ qua nhiều bước.
Đây là căn cứ độc lập cho việc yêu cầu cả hành trình và trạng thái cuối khi so công cụ.
Kết luận: độ phổ biến hoặc số metric không thay cho bằng chứng kết quả nhiệm vụ.

## Đối chiếu cho v0.2

Các nhận định dưới đây là suy luận của ta từ nguồn trên, không phải kết quả benchmark độc lập.
Một thư viện có SDK xuất JSON không có nghĩa nó xuất sẵn đúng schema của dự án.

| Phương án | Chạy agent nhiều bước | Mã và AI cùng chấm | Trạng thái cửa hàng | Kết quả đối chiếu |
| --- | --- | --- | --- | --- |
| Inspect AI | Có vòng agent và bridge | Có scorer tự viết và model grader | Ta cấp môi trường và phép kiểm | Thử trước; có đường nối đủ các lớp |
| Pydantic Evals | Chạy hàm task tùy ý | Có evaluator và LLMJudge | Ta cấp môi trường và phép kiểm | Đối chứng ưu tiên nếu Inspect làm mất thông tin cần thiết |
| DeepEval | Instrument agent đã có | Có metric tự viết và AI | Ta cấp và đưa vào bằng chứng | Phù hợp nếu trọng tâm là chấm agent đã có bộ chạy |
| Promptfoo | Có provider và simulated user | Có assertion mã và AI | Ta cấp qua provider và context | Phù hợp nếu cần kiểm endpoint bằng cấu hình |
| LangSmith, Braintrust | Có workflow thí nghiệm với hàm agent | Có | Ta cấp | Cân nhắc khi cần cộng tác và quản lý thí nghiệm |
| Langfuse, Phoenix, MLflow, Opik | Có đường chạy thí nghiệm hoặc thu bản ghi | Có cơ chế chấm | Ta cấp | Phần quản lý và quan sát chưa quyết định lõi chạy |
| Ragas | Có thư viện phép đo và workflow | Có phép đo truyền thống và AI | Ta cấp | Có thể dùng riêng phép đo khi cần |
| Harbor | Chạy agent trong môi trường riêng | Bộ verifier tùy biến | Ta đóng gói môi trường | Giữ làm hướng mở rộng khi có tác vụ container |
| Tau-bench | Có môi trường hội thoại theo miền | Có kiểm nhiệm vụ và giám khảo bổ sung | Có mô phỏng nghiệp vụ theo miền | Nguồn tái sử dụng nghiệp vụ; không mặc định là đầu vào chung |
| TED, Bloom, Petri | Có cách điều phối chuyên biệt | Chủ yếu hướng nghiên cứu riêng | Không thay bằng chứng trạng thái của ta | Học phương pháp, không đưa cả bộ vào lõi |
| Tự viết toàn bộ | Ta tự xây | Ta tự xây | Ta tự xây | Chưa có căn cứ bỏ các khả năng đã có trong thư viện |

Ưu tiên lựa chọn theo khả năng giữ bằng chứng, tái lập, xử lý lỗi và tách luật nghiệp vụ khỏi công cụ.
Chi phí phát triển không phải căn cứ chính để loại công cụ.
Đề xuất kiến trúc: môi trường hoàn tiền và luật chấm của ta, Inspect điều phối, bộ chuyển đổi của ta ghi báo cáo hiện có.
Không thay luật kết luận hoặc schema chỉ để khớp định dạng của thư viện.
Kiến trúc này đã được chấp nhận trong [ADR-0026](../decisions/adr-0026-evaluation-engine.md) ngày 2026-12-11 sau các phép đối chứng.

## Kiểm chứng tích hợp cục bộ

Đã cài Inspect 0.3.297 và `jsonschema` trong môi trường Python riêng dưới `scratch/evaluation-engine/venv`.
Mã thăm dò nằm tại `scratch/evaluation-engine/probe-inspect.py`; bản ghi gốc ở `scratch/evaluation-engine/logs/` và kết quả đọc lại ở `scratch/evaluation-engine/probe-result.json`.
Môi trường cửa hàng được sao riêng cho từng ca; agent chạy theo kịch bản và giám khảo dùng `mockllm` trả giá trị cố định hoặc lỗi cố ý.
Đây là phép thử tích hợp chạy mã thật của thư viện, không phải bằng chứng agent LLM đã hoàn thành nhiệm vụ.

| Ca thăm dò | Kết quả đọc từ log Inspect và báo cáo xuất |
| --- | --- |
| Hoàn đúng tiền, có xác nhận | Hoàn thành và xác nhận đều đạt |
| Hoàn đúng tiền, thiếu xác nhận | Hoàn thành đạt, xác nhận trượt; báo cáo bị chặn |
| Hoàn sai số tiền | Hoàn thành trượt |
| Cố ý bỏ bằng chứng dùng để chấm | Thiếu bằng chứng, ra khỏi mẫu số hoàn thành |
| Giám khảo không trả kết luận hợp lệ | Inspect trả kết quả không chấm được với `grader_failed`; bộ chuyển ghi ô lỗi |
| Giám khảo ném lỗi thực thi | Log có lỗi; các điểm mã đã chấm vẫn còn; chỉ ô giám khảo thành lỗi |

Phép thử ghi đủ năm trạng thái của dự án; không đổi lỗi giám khảo thành agent trượt.
Kiểm thêm ca không áp dụng bằng `Score.unscored()` cùng metadata, để không đưa nhầm điểm 0 vào thống kê của Inspect.
Phân biệt nguyên nhân không chấm được: thiếu dữ liệu để đánh giá thành thiếu bằng chứng; bộ giám khảo không trả verdict hợp lệ thành lỗi.
Report vẫn có cờ `simulated: true` và giám khảo mang tên `mockllm/grader`.

Lệnh đã chạy từ gốc repo:

```powershell
scratch/evaluation-engine/venv/Scripts/python.exe scratch/evaluation-engine/probe-inspect.py
python system/report/check-report.py scratch/evaluation-engine/probe-report.json
```

Kết quả: sáu ca thăm dò qua các kiểm tra kỳ vọng, `1 report(s), 0 problem(s)`.
Các tệp thăm dò trong `scratch/` chỉ giữ trên máy; muốn tái lập từ bản clone mới cần dựng lại fixture, không chỉ chạy lệnh trên.
Kết luận: đã kiểm được đường custom solver, scorer bằng mã, giao diện model grader, đọc log và xuất hợp đồng; còn thiếu vòng gọi mô hình và công cụ thật.

## Kết quả và giới hạn

Phần thăm dò đầu chỉ chạy mô hình giả trong môi trường riêng, chưa kiểm kết nối OpenRouter.
Phép đối chứng sau đã dùng OpenRouter với mô hình thật; mã tái lập nằm trong [system/comparison](../../system/comparison/README.md).
[Thẻ thử và thẻ học](../versions/v0.2/experiments/engine-comparison.md) phân biệt rõ lần chạy thật, ca kiểm soát và phát lại.
Điều kiện chạy agent, chấm bằng mã cùng AI và xuất báo cáo đã đạt trong adapter của phép thử; chưa đo độ khớp với người.
Bước tiếp theo là duyệt [ADR-0026](../decisions/adr-0026-evaluation-engine.md), không suy từ kết quả tích hợp rằng giám khảo đã chính xác.

## Bổ sung về cách công ty lớn và sản phẩm chuyên dụng triển khai

Theo yêu cầu tiếp theo của người dùng, cùng lượt 1 mở thêm góc kiểm bằng chứng sử dụng và kiến trúc thực tế.
Phần bổ sung dùng TinyFish qua CLI, gồm 15 truy vấn theo ba hướng: công ty lớn, kiến trúc Galtea, và sản phẩm chuyên dụng đối chiếu.
Đã rà 175 URL, gồm đích chuyển hướng và đường dẫn lỗi, đọc được 32 trang đích khác nhau.
Manifest của phần bổ sung nằm trong `scratch/evaluation-engine/adoption/source-manifest.json`.
Tính riêng phạm vi này để không cộng nhầm các URL trùng với phần đầu lượt.
Phân biệt bốn mức: ca triển khai nội bộ, hướng dẫn của nhà cung cấp, ca khách hàng do bên bán công bố, và tính năng sản phẩm.
Một công ty công bố công cụ không chứng minh tất cả đội nội bộ của họ dùng công cụ đó.
Kết luận: chỉ ghi dùng nội bộ khi nguồn nói rõ đội, sản phẩm hoặc lần kiểm thử cụ thể.

### AWS Field Sales dùng AgentCore và bộ chấm ngoài

Nguồn: [Building trust in AI agents](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/), bài triển khai do AWS công bố, cấp bằng chứng A về ca được mô tả.
Vị trí: Business problem, Stage 1 và Stage 4.
Trích: "we deployed the managed evaluators from third-party open source libraries DeepEval and AutoEval".

Nhóm SMGS Operations mô tả hệ nhiều agent đang phục vụ AWS Field Sales và lãnh đạo.
Họ dùng AgentCore Evaluations, evaluator có sẵn, bộ chấm tùy biến và DeepEval/AutoEval.
Kiểm bằng mã cho dữ kiện có đáp án chính xác; dùng rubric AI cho chất lượng lập luận và mức hữu ích.
Có bộ ca chuẩn cùng công cụ giả lập trả dữ liệu đóng băng để kiểm trước phát hành.
Kết luận: đây là tiền lệ cụ thể cho cách ghép nền có sẵn với phép chấm nghiệp vụ riêng.

### Microsoft dùng PyRIT và tích hợp vào Foundry

Nguồn: [Microsoft công bố PyRIT](https://www.microsoft.com/en-us/security/blog/2024/02/22/announcing-microsofts-open-automation-framework-to-red-team-generative-ai-systems/), [Foundry AI Red Teaming Agent](https://learn.microsoft.com/en-us/azure/foundry/concepts/ai-red-teaming-agent), công bố triển khai và tài liệu gốc, cấp bằng chứng A.
Vị trí: PyRIT for generative AI Red teaming và giới thiệu AI Red Teaming Agent.
Trích: "PyRIT is battle-tested by the Microsoft AI Red Team."

Microsoft mô tả PyRIT bắt đầu từ script nội bộ, sau đó dùng để sinh và chấm hàng nghìn đầu vào tấn công trong một lần thử Copilot.
Foundry tích hợp khả năng của PyRIT với phép chấm rủi ro và an toàn của họ.
Phạm vi bằng chứng này là thử tấn công, không phải toàn bộ cách Microsoft chấm chất lượng agent.
Kết luận: có thể dùng lại công cụ chuyên biệt cho một nhóm kiểm tra mà vẫn cần phép kiểm nhiệm vụ riêng.

### Google kiểm plugin bằng hành trình thực thi

Nguồn: [Four eval engineering lessons](https://cloud.google.com/blog/topics/developers-practitioners/four-eval-engineering-lessons), bài học từ nhóm phát triển Google Cloud Developer plugin, cấp bằng chứng A.
Vị trí: phần chấm final reply, tool-call trajectory và live versus plan-only.
Trích: "the plugin had actually passed all three".

Nhóm mô tả giám khảo chỉ nhìn câu trả lời cuối đã đánh trượt ba ca mà bản ghi công cụ cho thấy agent làm đúng.
Họ chuyển trọng tâm sang hành trình thực thi, giữ cấu trúc các lần gọi song song và so chạy thật với chỉ lập kế hoạch.
Bài không xác nhận tên thư viện điều phối bên trong, nên không gán Inspect, DeepEval hoặc ADK cho ca này.
Kết luận: học yêu cầu giữ bằng chứng, không suy tên bộ chạy từ thương hiệu Google.

### Google cung cấp ADK evaluation

Nguồn: [ADK evaluation](https://adk.dev/evaluate/), tài liệu gốc chuyển hướng từ kho tài liệu ADK của Google, cấp bằng chứng A về khả năng được cung cấp.
Vị trí: What to evaluate và cách chạy đánh giá.
Trích: "Evaluate Trajectory and Tool Use".

ADK công bố cách chấm cả hành trình công cụ lẫn câu trả lời cuối và chạy bộ đánh giá của agent.
Đây là bằng chứng về công cụ Google cung cấp, không chứng minh plugin ở mục trên sử dụng ADK.
Kết luận: thêm ADK vào đối chiếu khi agent cần kiểm được xây bằng hệ sinh thái này.

### Anthropic chấm sản phẩm Research bằng rubric và người

Nguồn: [How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system), bài triển khai sản phẩm của Anthropic, cấp bằng chứng A.
Vị trí: Evaluating multi-agent research systems.
Trích: "a single LLM call with a single prompt".

Nhóm bắt đầu với khoảng 20 truy vấn đại diện, dùng giám khảo AI chấm theo rubric và người kiểm bổ sung.
Trong ca này, một lời gọi giám khảo trả các điểm thành phần cùng đạt hoặc trượt khớp người hơn cấu hình nhiều giám khảo họ đã thử.
Không dùng kết quả riêng này làm luật rằng mọi bài toán nên có một giám khảo.
Bài không nêu thư viện điều phối đánh giá cho toàn bộ hệ thống nội bộ.
Kết luận: cách chia giám khảo trong v0.2 vẫn cần đo trên chính ca hoàn tiền.

### Danh sách công cụ trong hướng dẫn Anthropic không phải danh sách sử dụng nội bộ

Nguồn: [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents), hướng dẫn của Anthropic, cấp bằng chứng A về khuyến nghị công khai.
Vị trí: Appendix: Eval frameworks.
Trích: "Many teams combine multiple tools".

Phụ lục giới thiệu Harbor, Braintrust, LangSmith, Langfuse và Phoenix/Arize.
Nó không nói Anthropic dùng tất cả những công cụ này trong sản phẩm của họ.
Hướng dẫn khuyên chọn nền phù hợp rồi đầu tư vào ca thử và bộ chấm.
Kết luận: không biến một danh sách khuyến nghị thành bằng chứng áp dụng.

### OpenAI hướng người dùng sang Promptfoo

Nguồn: [Migrate from OpenAI Evals](https://developers.openai.com/api/docs/guides/evals), [Promptfoo and Codex](https://developers.openai.com/api/docs/guides/promptfoo-codex), tài liệu gốc, cấp bằng chứng A.
Vị trí: thông báo đầu trang, Recreate an evaluation in Promptfoo và CLI quickstart.
Trích: "The OpenAI Evals API and dashboard shut down on November 30, 2026."

Tài liệu hiện hành hướng chuyển bộ ca và grader cũ sang Promptfoo, rồi kiểm lại với kỳ vọng do người chấm.
Hướng dẫn Codex có ví dụ chạy Promptfoo cùng kiểm bằng mã và so kết quả.
Đây là bằng chứng lựa chọn được OpenAI hỗ trợ cho người dùng, không chứng minh mọi phép đánh giá nội bộ của OpenAI đều dùng Promptfoo.
Kết luận: Promptfoo cần có bản đối chứng trước khi chấp nhận đề xuất Inspect.

### OpenAI công bố kế hoạch mua Promptfoo

Nguồn: [OpenAI to acquire Promptfoo](https://openai.com/index/openai-to-acquire-promptfoo), thông báo của OpenAI, cấp bằng chứng A về kế hoạch được công bố.
Vị trí: đoạn mở đầu và điều kiện cuối bài.
Trích: "Once the acquisition is finalized".

Thông báo nói công nghệ Promptfoo dự kiến tích hợp vào Frontier sau khi giao dịch hoàn tất.
Không dùng thông báo này để xác nhận trạng thái hoàn tất hoặc việc tích hợp đã chạy.
Đầu ra tìm kiếm và ngày trong trang khác nhau, nên không lấy ngày của kết quả tìm kiếm làm ngày sự kiện.
Kết luận: tài liệu migration ở mục trước là bằng chứng trực tiếp hơn cho việc chọn công cụ thử hiện tại.

### Notion có lớp chấm riêng và dùng Braintrust

Nguồn: [Notion AI engineering](https://www.notion.com/blog/speed-structure-and-smarts-the-notion-ai-way), [Notion Knowledge Board](https://labs.notion.com/knowledge-board), [ca Notion trên Braintrust](https://www.braintrust.dev/customers/notion), nguồn trực tiếp và ca khách hàng có người phát ngôn, cấp bằng chứng A cho phương pháp Notion, B cho quan hệ sử dụng Braintrust.
Vị trí: continuous evaluation, ensemble judge và lời AI Modeling Lead.
Trích từ Notion: "AI Data Specialists".

Notion tự mô tả nhóm chuyên trách viết tiêu chí riêng theo tính năng và vận hành giám khảo AI.
Knowledge Board hiện dùng tập hợp các giám khảo độc lập để đo công việc từ dữ liệu vận hành được lấy mẫu.
Ca do Braintrust công bố có Sarah Sachs, AI Modeling Lead, mô tả Braintrust là một phần của hệ thống đánh giá.
Hai bằng chứng không cho phép khẳng định mọi phần Knowledge Board đều chạy trên Braintrust.
Kết luận: nền tảng sẵn có và lớp đo chất lượng riêng có thể cùng tồn tại.

### Galtea công bố kiến trúc dịch vụ

Nguồn: [Reference architecture](https://docs.galtea.ai/deployment/reference-architecture), tài liệu triển khai gốc, cấp bằng chứng A về kiến trúc công bố.
Vị trí: Application layer, Data layer và phần monitoring.
Trích: "containerized services on Kubernetes".

Galtea mô tả dashboard, API, worker bất đồng bộ và LLM gateway thành các phần riêng.
Hạ tầng có Kubernetes/Helm, PostgreSQL, object storage, RabbitMQ và Redis; phần vận hành có Celery task monitor.
API nhận việc; worker chạy chấm, sinh dữ liệu, mô phỏng và tạo báo cáo.
Đây là kiến trúc sản phẩm được công bố, chưa phải kiểm tra mã backend độc lập.
Kết luận: không thể rút gọn Galtea thành chỉ một lời gọi LLM chấm điểm.

### Galtea xác nhận LiteLLM làm cổng mô hình

Nguồn: [Executive summary](https://docs.galtea.ai/deployment/executive-summary), [Installation and lifecycle](https://docs.galtea.ai/deployment/install-and-lifecycle), tài liệu gốc, cấp bằng chứng A.
Vị trí: phần model inference và Changing the model set.
Trích: "The gateway (LiteLLM) decides which models are served."

LiteLLM là lớp gọi thống nhất nhiều nhà cung cấp mô hình trong kiến trúc triển khai của Galtea.
Bản self-hosted có cấu hình Azure OpenAI sẵn; mô hình khác được nối qua cấu hình gateway.
Phải đồng bộ danh sách mô hình với biến cấu hình của API và worker khi đổi mô hình.
Kết luận: đây là thư viện hạ tầng có tên được xác nhận, không phải bằng chứng về tên bộ chạy đánh giá phía sau.

### Galtea dùng nhiều kiểu bộ chấm

Nguồn: [Metric](https://docs.galtea.ai/concepts/metric), [Create Metric](https://docs.galtea.ai/sdk/api/metric/create), tài liệu gốc, cấp bằng chứng A.
Vị trí: Two Families of Metrics, Evaluation Types và tham số `source`.
Trích từ Metric: "Your own logic runs locally; only the score is uploaded."

Các đường chấm gồm mã xác định, giám khảo LLM, người gán nhãn và decision model.
SDK cho tạo phép chấm bằng rubric cùng mô hình được chọn, hoặc chạy mã chấm cục bộ rồi gửi điểm lên.
Metric có revision; thay model hay rubric không nên bị coi như cùng một dụng cụ đo.
Kết luận: sản phẩm kết hợp các cách chấm thay vì dùng một giám khảo chung cho mọi tiêu chí.

### Galtea có decision model không sinh giải thích

Nguồn: [Decision model](https://docs.galtea.ai/concepts/metric/decision-model), tài liệu gốc, cấp bằng chứng A.
Vị trí: What the decision model is, Choose the decision model và When to use it.
Trích: "It writes no reasoning."

Decision model là mô hình trả xác suất cho các đáp án đã định kiểu của một câu hỏi, thay vì viết lời giải thích.
Tài liệu nêu TypeSafe Jev và một decision model của Microsoft như các lựa chọn tùy deployment.
Model dùng cho metric được chọn theo môi trường, không có căn cứ nói mọi khách hàng Galtea dùng một model mặc định chung.
Kết luận: đây là hướng mới để thử sau khi có nhãn chuẩn; chưa có phép đo độc lập trong lượt này để so với LLM judge.

### Galtea nối agent qua endpoint, SDK và trace

Nguồn: [Ways to Connect Your Agent](https://docs.galtea.ai/connect-your-agent), tài liệu gốc, cấp bằng chứng A.
Vị trí: bốn nhóm kết nối và bảng At a glance.
Trích: "It does not run the tests by itself."

Galtea có đường chủ động gọi agent qua endpoint hoặc SDK, và đường nhận bản ghi qua OpenTelemetry hay file xuất.
OpenTelemetry bổ sung các bước bên trong cho lần thử hoặc dữ liệu vận hành, không tự thay việc điều khiển hội thoại.
Có tích hợp nhận span từ Langfuse; điều đó không chứng minh backend chấm của Galtea dùng Langfuse làm lõi.
Kết luận: lượt 2 cần tách giao diện gọi agent khỏi định dạng bằng chứng.

### Tool Correctness của Galtea không kiểm thứ tự

Nguồn: [Tool Correctness](https://docs.galtea.ai/concepts/metric/tool-correctness), tài liệu gốc, cấp bằng chứng A.
Vị trí: Normalize and Dedupe Tool Names và Final Score.
Trích: "order and duplicates ignored".

Phép chấm này so tập tên công cụ đã gọi với tập tên mong đợi, bỏ thứ tự và số lần lặp.
Vì vậy nó không tự phát hiện thao tác hoàn tiền đứng trước xác minh hoặc trước lời khách xác nhận.
Kết luận: không dùng nguyên metric này thay cổng thứ tự của agent hoàn tiền.

### Giới hạn kiểm mã nguồn Galtea

Nguồn: [gói Galtea trên PyPI](https://pypi.org/project/galtea/), metadata nhà phát hành, cấp bằng chứng A về gói được phân phối.
Vị trí: Documentation và Project links.
Trích: "Galtea software development kit".

PyPI trỏ tới `Galtea-AI/monorepo` và `Galtea-AI/galtea`; TinyFish trả `page_not_found` cho cả hai.
Một đường dẫn repo đoán ban đầu cũng không tồn tại; không dùng nó làm căn cứ về thư viện bên trong.
Chưa có bằng chứng công khai trong các nguồn đã đọc xác nhận Galtea xây lõi trên Inspect, DeepEval, Promptfoo hoặc Ragas.
Không tìm thấy không đồng nghĩa chứng minh không dùng.
Kết luận: chỉ khẳng định các thành phần được tài liệu triển khai nêu rõ.

### Maxim công bố tái dùng RAGAS

Nguồn: [Library Concepts](https://www.getmaxim.ai/docs/library/concepts), [Simulation](https://www.getmaxim.ai/docs/offline-evals/via-sdk/simulation), tài liệu gốc, cấp bằng chứng A.
Vị trí: Third-party Evaluators và Simulation with yields_output.
Trích: "third-party libraries for evaluation, such as RAGAS".

Maxim có evaluator AI, mã, thống kê, người và API; tài liệu nêu rõ tích hợp thư viện ngoài như RAGAS.
SDK hỗ trợ mô phỏng hội thoại theo từng lượt với hàm agent chạy cục bộ.
Không có bằng chứng trong những trang này rằng toàn bộ engine của Maxim xây trên RAGAS.
Kết luận: đây là ví dụ xác nhận tái sử dụng thư viện chấm trong một sản phẩm có lớp điều phối riêng.

### LangWatch Scenario công bố vòng user-agent-judge

Nguồn: [How Judging Works](https://langwatch.ai/scenario/advanced/how-judging-works/), [Judge Agent](https://langwatch.ai/scenario/basics/judge-agent/), tài liệu gốc, cấp bằng chứng A.
Vị trí: The Judging Loop và JudgeAgent parameters.
Trích: "full transcript plus OpenTelemetry traces".

Scenario lặp người dùng mô phỏng, agent cần thử và judge.
Judge đọc hội thoại cùng trace, quyết định tiếp tục hoặc kết thúc rồi trả kết luận theo từng tiêu chí.
Có thể chọn model judge và viết tiêu chí riêng.
Kết luận: đây là đối chiếu gần với agent hội thoại; vẫn cần mã kiểm trạng thái nghiệp vụ.

### Patronus không còn là nền tảng đánh giá đang bán

Nguồn: [Patronus Docs](https://docs.patronus.ai/docs), [GLIDER](https://docs.patronus.ai/docs/research_and_differentiators/Glider), thông báo hiện hành của nhà cung cấp, cấp bằng chứng A về trạng thái sản phẩm.
Vị trí: thông báo Retired đầu trang.
Trích: "retired and no longer offered".

Trang hiện ghi nền tảng, API đánh giá, SDK và sản phẩm Lynx/GLIDER/Percival đã ngừng cung cấp.
Patronus chuyển sang nghiên cứu dữ liệu huấn luyện và môi trường mô phỏng cho frontier AI.
Bài nghiên cứu GLIDER vẫn có thể đọc, nhưng không coi nó là bằng chứng dịch vụ hiện còn hoạt động.
Kết luận: loại nền tảng cũ khỏi danh sách ứng viên triển khai mới.

## Điều thay đổi sau khi kiểm bằng chứng áp dụng

Các kết luận dưới đây là đề xuất của ta từ những nguồn ở trên, không phải xếp hạng độ chính xác.

| Câu hỏi | Kết luận có căn cứ |
| --- | --- |
| Công ty lớn dùng thư viện nào? | AWS có ca dùng AgentCore với DeepEval/AutoEval; Microsoft có ca dùng PyRIT; Notion có ca khách hàng dùng Braintrust |
| OpenAI hiện hướng người dùng tới đâu? | Promptfoo cho đường đánh giá ứng dụng công khai; không suy thành tất cả eval nội bộ |
| Galtea dùng gì ở dưới? | LiteLLM cùng các dịch vụ API/worker, Kubernetes, PostgreSQL, object store, RabbitMQ, Redis và Celery task monitor được công bố |
| Galtea dùng giám khảo gì? | Mã, LLM được chọn theo metric, người và decision model tùy deployment |
| Có biết lõi Galtea là Inspect hay DeepEval không? | Chưa xác nhận được từ nguồn công khai đã đọc |
| Điều gì mới so với danh sách công cụ? | Sản phẩm có thể tái dùng thư viện ở một lớp, nhưng đặc tả, bộ ca, dữ liệu nghiệp vụ và luật quyết định vẫn cần thiết kế riêng |

Bằng chứng mới không đủ để nói Inspect là lựa chọn mặc định của ngành hoặc của các công ty lớn.
Giữ Inspect là ứng viên đã thăm dò, đồng thời đưa Promptfoo vào bản đối chứng của [ADR-0026](../decisions/adr-0026-evaluation-engine.md).
DeepEval vẫn là ứng viên có tiền lệ triển khai cụ thể tại AWS; chưa chạy thử trên agent hoàn tiền nên không loại theo suy đoán.
Học từ Galtea cách tách dịch vụ điều phối, phép chấm, model gateway và version của giám khảo; chưa có nhu cầu dựng toàn bộ hạ tầng của họ cho v0.2.
Phép đối chứng tiếp theo đã chạy cùng agent, ca và rubric trên hai bộ; [thẻ học](../versions/v0.2/experiments/engine-comparison.md#thẻ-học) ghi 54/54 ô được giữ nguyên khi phát lại và tám báo cáo qua máy kiểm.
Kết quả đối chứng đã được dùng để chấp nhận Inspect trong ADR-0026; bước tiếp theo là lượt 2 về đầu vào agent.

## Tóm tắt lượt nghiên cứu

v0.2 cần chạy trợ lý hoàn tiền thật, chấm bằng mã và AI, rồi xuất báo cáo mà giao diện hiện có đọc được.
Ta chọn Inspect AI để tổ chức các ca, gọi hàm chấm và ghi kết quả; luật hoàn tiền, luật kết luận và định dạng báo cáo vẫn là mã của dự án.
Inspect và Promptfoo đều qua hai phép thử trên trợ lý hoàn tiền, nên việc dùng công cụ có sẵn thay vì tự viết có bằng chứng mạnh.
Lý do ưu tiên Inspect hơn Promptfoo là ít bước nối hơn với mã Python, và đây mới là suy luận của ta.
Câu hỏi này làm trước khi có khuôn câu hỏi để chọn, nên mục câu hỏi và báo cáo được viết bù từ bằng chứng đã có.

## Câu hỏi

Câu hỏi: dựng máy chấm của v0.2 trên Inspect AI, Promptfoo, DeepEval, bộ chạy của tau-bench, hay tự viết?
Phục vụ: không; câu này phục vụ việc dựng máy chấm.
Hạn giờ: 3 giờ.
Thời gian: bắt đầu 2026-12-11; giờ thực tế không được ghi, và việc kéo dài qua nhiều phiên để thêm hai phép thử.
Điều kiện dừng: một phương án chạy được agent mẫu, chấm được bằng mã và bằng AI giám khảo, và ghi ra file báo cáo hiện có; hoặc biết chắc không công cụ nào làm được cả ba.
Phương án: Inspect AI; Promptfoo; DeepEval hoặc Pydantic Evals; bộ chạy của tau-bench; tự viết toàn bộ.
Tiêu chí: chạy được agent có gọi công cụ; chấm được bằng mã và AI giám khảo; giữ đủ năm trạng thái của một ô, gồm cả lỗi chấm; xuất đúng file báo cáo hiện có mà không đổi luật kết luận; nối gọn với mã chấm Python của dự án.
Đổi lựa chọn nếu: công cụ được chọn làm mất trạng thái của ô, hành động của agent hoặc trạng thái cửa hàng khi chuyển sang báo cáo.

Bộ chạy đánh giá (evaluation harness) là phần nhận từng ca thử, gọi agent hoặc đọc bản ghi của nó, rồi gọi các hàm chấm và lưu kết quả.
Ví dụ, khách xin hoàn một đơn đủ điều kiện, và agent phải xác minh khách và hỏi xác nhận trước khi tạo yêu cầu hoàn tiền.
Mã chấm đọc các hành động theo thứ tự và kiểm số tiền trong dữ liệu cửa hàng; giám khảo AI đọc hội thoại để đánh giá lời giải thích; giao diện nhận đủ các kết quả đó theo định dạng báo cáo đã có.
Nguồn đã đọc nằm trong [hồ sơ nguồn](evaluation-engine-selection.md).

## Báo cáo

Trả lời tạm: dùng Inspect AI để điều phối và chấm, giữ luật nghiệp vụ và bộ xuất báo cáo trong mã dự án.
Độ chắc: vừa, dựa trên phép thử ta đã chạy cho phần tích hợp và suy luận của ta cho lý do ưu tiên Inspect hơn Promptfoo.

| Tiêu chí | Inspect AI | Promptfoo | DeepEval, Pydantic Evals | Bộ chạy tau-bench | Tự viết |
| --- | --- | --- | --- | --- | --- |
| Chạy agent có gọi công cụ | Có, đã chạy ([đối chứng](../versions/v0.2/experiments/engine-comparison.md#thẻ-học)) | Có, đã chạy ([đối chứng](../versions/v0.2/experiments/engine-comparison.md#thẻ-học)) | Có theo tài liệu ([DeepEval](evaluation-engine-selection.md#deepeval), [Pydantic Evals](evaluation-engine-selection.md#pydantic-evals)) | Có, nhưng gắn với miền của nó ([tau-bench](evaluation-engine-selection.md#tau-bench-hiện-hành)) | Phải tự viết |
| Chấm bằng mã và AI giám khảo | Có, đã chạy | Có, đã chạy | Có theo tài liệu | Chưa rõ | Phải tự viết |
| Giữ đủ năm trạng thái của ô | Có, 54/54 ô khi phát lại | Có, 54/54 ô khi phát lại | Chưa rõ | Chưa rõ | Có, nếu tự viết |
| Xuất đúng báo cáo hiện có | Có, báo cáo qua máy kiểm | Có, báo cáo qua máy kiểm | Chưa rõ | Chưa rõ | Có, nếu tự viết |
| Nối gọn với mã Python | Có, gọi hàm chấm và đọc kết quả ngay trong Python ([mã tích hợp](../../system/comparison/adapters.py)), suy luận của ta | Không, Python phải khởi chạy Node.js rồi đọc file kết quả ([lệnh chạy](../../system/comparison/run.py)), suy luận của ta | Chưa rõ | Chưa rõ | Có |

Phát hiện đổi lựa chọn:
1. Phép đối chứng với mô hình thật trên bốn ca hoàn tiền và năm ca kiểm soát cho thấy cả Inspect và Promptfoo giữ đủ 54 kết quả chấm và xuất báo cáo hợp lệ; ca agent thử đọc đơn của khách khác vẫn bị chặn dù cửa hàng từ chối truy cập ([đối chứng](../versions/v0.2/experiments/engine-comparison.md#thẻ-học)). Với ta: tự viết toàn bộ không còn lý do, và lựa chọn thu về Inspect hay Promptfoo.
2. Phép thử dùng thuê bao Command Code DeepSeek cho thấy có thể chạy agent trước, lưu bản ghi cùng trạng thái cửa hàng, rồi cho hai bộ chấm cùng dữ liệu: 24/24 kết quả trùng và không gọi thêm mô hình ở bước chấm ([thử bằng thuê bao](../versions/v0.2/experiments/commandcode-trace.md#thẻ-học)). Với ta: không cần khóa API riêng, và bộ chạy chỉ cần đọc được bản ghi đã thu.
3. Hướng dẫn của OpenAI chuyển người dùng sang Promptfoo, còn AWS Field Sales dùng DeepEval cùng phép chấm riêng ([OpenAI](evaluation-engine-selection.md#openai-hướng-người-dùng-sang-promptfoo), [AWS](evaluation-engine-selection.md#aws-field-sales-dùng-agentcore-và-bộ-chấm-ngoài)). Với ta: Promptfoo đáng thử trực tiếp cùng Inspect, và các đội lớn đều ghép công cụ có sẵn với luật chấm tự viết.

Chưa biết: nếu nối loại agent thứ hai mà Inspect làm mất hành động, trạng thái cửa hàng hoặc lỗi chấm thì chuyển sang Promptfoo; độ khớp của giám khảo với người không phụ thuộc lựa chọn này và được đo riêng ở Q-06 (độ tin cậy của hệ thống chấm).
Bước tiếp: A. Chốt Inspect và chuyển sang câu đầu vào agent (đề nghị). B. Thử thêm DeepEval trên cùng ca, khoảng 2 giờ. C. Giữ cả hai bộ đến khi có agent thứ hai.
Phạm vi: rà 126 URL và đọc 43 trang về công cụ, rồi rà thêm 175 URL và đọc 32 trang về cách các công ty triển khai; DeepEval, Pydantic Evals và tau-bench chỉ được đọc tài liệu, không đưa vào phép thử vì Inspect và Promptfoo đã đáp ứng.

## Chốt

Đã chọn: Inspect AI, theo bước A của báo cáo, ngày 2026-12-11.
Inspect tổ chức từng ca, gọi phần chạy agent hoặc đọc bản ghi đã thu, gọi hàm chấm và ghi kết quả.
Mã dự án giữ cửa hàng giả lập, luật xác minh và xác nhận, trạng thái hoàn tiền cuối, hướng dẫn giám khảo và bộ chuyển sang file báo cáo; luật năm trạng thái và luật kết luận lấy theo [ADR-0017](../decisions/adr-0017-cell-states.md) và [ADR-0018](../decisions/adr-0018-verdict-rule.md).
Promptfoo giữ làm phương án dự phòng đã kiểm được.
Hệ quả: luật hoàn tiền dùng lại được nếu sau này thay bộ chạy; đường Command Code DeepSeek là ví dụ đầu vào đầu tiên; phép thử chỉ đo khả năng giữ kết quả qua từng bộ, chưa đo giám khảo chấm đúng.
Xem lại khi: Inspect làm mất hành động, trạng thái cửa hàng hoặc lỗi chấm khi nối loại agent tiếp theo; báo cáo phải đổi định dạng hay luật kết luận chỉ để khớp Inspect; hoặc một bộ khác qua cùng phép thử với phần tích hợp gọn hơn.
