# Nghiên cứu thị trường đánh giá AI agent

Ngày: 2026-12-10. Trạng thái: đóng băng; bản nghiên cứu thô bằng TinyFish về framework và sản phẩm; chưa chạy thử hoặc chốt tiêu chí.

## Đọc nhanh

Lượt nghiên cứu này tìm hiểu các sản phẩm đang đo chất lượng và hỗ trợ cải thiện trợ lý tự động như thế nào.
Các tài liệu được đọc mô tả cách lưu hoạt động, chạy bài thử, chấm điểm và theo dõi sau khi sửa.
Chưa xác định được bộ tiêu chí cùng trọng số đã được chứng minh dùng chung cho mọi loại trợ lý.
Bước tiếp theo là đối chiếu với cách các công ty tự đánh giá sản phẩm và kiểm chứng trên một công việc cụ thể.

## Câu hỏi và cách thu

Yêu cầu của lượt là dùng TinyFish nghiên cứu AI Agent Evaluation Framework và các sản phẩm trên thị trường.
Khung đánh giá (evaluation framework) là cách xác định chất lượng cần có, bằng chứng cần thu và cách kết luận từ bằng chứng.
Lượt này hỗ trợ Q-01 (tiêu chí chất lượng), Q-02 (cách đo và trọng số) và Q-06 (độ tin cậy của hệ thống chấm) trong [danh mục câu hỏi](../questions.md).
Dùng TinyFish CLI để tìm kiếm và đọc tài liệu chính thức qua ba nhóm câu hỏi, sau đó kiểm tra lại trạng thái sản phẩm.
Danh sách thu được có 135 URL khác nhau; đã đọc trực tiếp 19 trang, còn liên kết chỉ xuất hiện trong tìm kiếm được giữ làm đầu mối.
Một trang có thể xuất hiện dưới URL yêu cầu và URL sau chuyển hướng.
Chưa cài sản phẩm, chạy bài thử, xác minh độc lập hiệu quả hoặc so sánh giá.

TinyFish ban đầu trả lỗi xác thực do khóa trong biến môi trường đã hết hiệu lực.
Thông tin đăng nhập lưu trong CLI vẫn hoạt động; các lệnh tra cứu dùng thông tin này trong tiến trình riêng và không sửa cấu hình đăng nhập.
Không lưu khóa hoặc giá trị thông tin đăng nhập vào bản nghiên cứu.

Các truy vấn đã chạy:

- AI agent evaluation framework LangSmith Braintrust Langfuse Phoenix
- LangSmith evaluation agents trajectory offline online datasets evaluators documentation
- Braintrust agent evaluation scorers experiments production traces documentation
- Langfuse evaluation agents datasets experiments LLM judge human annotation documentation
- Arize Phoenix agent evaluation tool calling trajectory experiments documentation
- DeepEval AI agent evaluation tool correctness task completion metrics documentation
- Ragas agent evaluation tool call accuracy agent goal accuracy metrics documentation
- promptfoo agent evaluation multi turn red teaming assertions documentation
- Patronus Galileo Maxim AI agent evaluation simulation documentation
- OpenAI agent evals trace grading datasets documentation
- Google Vertex AI agent evaluation trajectory final response metrics documentation
- tau2 benchmark agent evaluation database state pass k reliability SWE bench verified
- Maxim simulation scenarios personas documentation Opik agent evaluation metrics

Bước kiểm tra tiếp theo là xác nhận tính năng bằng tài liệu gốc trước khi chọn công cụ để thử.

## Kết quả theo sản phẩm

Bản ghi thực thi (trace) lưu các bước gọi mô hình, công cụ, kết quả trung gian và thời gian xử lý.
Chuỗi hành động (trajectory) cho biết agent đã chọn công cụ nào, theo thứ tự nào và truyền tham số gì.
AI giám khảo (LLM-as-a-judge) là mô hình đọc bằng chứng rồi cho điểm theo hướng dẫn chấm.
Mô phỏng (simulation) dùng tình huống và người dùng giả lập để thử hành vi trước khi có dữ liệu thật.

| Sản phẩm hoặc framework | Nội dung tìm được | Tư liệu trong lượt |
| --- | --- | --- |
| LangSmith và AgentEvals | Kiểm thử trước triển khai, chấm khi vận hành, so sánh phiên bản và kiểm tra chuỗi hành động | [LangSmith](#khái-niệm-đánh-giá-của-langsmith), [AgentEvals](#đánh-giá-chuỗi-hành-động-của-langsmith) |
| Braintrust | Bộ chấm, phân loại tương tác, tìm nhóm lỗi và đưa dữ liệu vận hành vào thí nghiệm | [Bộ đánh giá](#các-bộ-đánh-giá-của-braintrust), [chấm vận hành](#chấm-dữ-liệu-vận-hành-của-braintrust) |
| Langfuse | Bản ghi, bộ ca thử, thí nghiệm, chấm bằng người hoặc AI và đối chiếu mức đồng thuận | [Quy trình](#quy-trình-đánh-giá-của-langfuse), [người chấm](#đánh-giá-thủ-công-của-langfuse) |
| Arize Phoenix | Câu trả lời cuối, đường đi qua công cụ và căn cứ từ kết quả công cụ | [Phoenix](#đánh-giá-bản-ghi-thực-thi-của-phoenix) |
| DeepEval | Hoàn thành nhiệm vụ, gọi đúng công cụ, tham số và thứ tự | [Công cụ](#phép-đo-gọi-công-cụ-của-deepeval), [nhiệm vụ](#phép-đo-hoàn-thành-nhiệm-vụ-của-deepeval) |
| Ragas | Bám chủ đề, gọi đúng công cụ, gọi thừa hoặc thiếu và đạt mục tiêu | [Ragas](#các-phép-đo-agent-của-ragas) |
| Promptfoo | Vượt quyền, lấy dữ liệu ngoài phạm vi, đầu độc ngữ cảnh và lưu ca lỗi thành kiểm thử | [Promptfoo](#kiểm-thử-tấn-công-agent-của-promptfoo) |
| Maxim | Hội thoại nhiều lượt với người dùng mô phỏng theo tình huống và kiểu hành vi | [Mô phỏng](#mô-phỏng-agent-của-maxim), [bộ công cụ lập trình](#mô-phỏng-qua-bộ-công-cụ-lập-trình-của-maxim) |
| Google Gemini Enterprise Agent Platform | Phép đo dùng lại, chất lượng câu trả lời, công cụ, an toàn và hội thoại nhiều lượt | [Google](#các-phép-đo-agent-hiện-hành-của-google) |

Mẫu chung tìm được là lưu hoạt động, chấm theo yêu cầu ứng dụng, chọn ca lỗi và kiểm tra lại sau khi sửa.
Đây là diễn giải bước đầu của lượt nghiên cứu, chưa phải kết luận framework.

## Thay đổi trạng thái cần giữ lại

[Patronus](#thông-báo-trạng-thái-nền-tảng-patronus) hiện thông báo nền tảng đánh giá và các sản phẩm liên quan đã ngừng cung cấp.
[OpenAI](#thông-báo-trạng-thái-chấm-bản-ghi-của-openai) thông báo quy trình chấm qua Evals dashboard đóng ngày 2026-11-30, trong khi việc xem bản ghi Agents SDK vẫn được mô tả là sử dụng được.
[Tài liệu Vertex AI cũ](#tài-liệu-đánh-giá-agent-của-vertex-ai) chuyển người đọc sang Gemini Enterprise Agent Platform.
Các thay đổi được ghi theo nội dung trang đã đọc ngày 2026-12-10; không suy rộng thành việc mọi dịch vụ của các công ty đó đều dừng.

Cần kiểm tra lại tài liệu hiện hành khi chọn một sản phẩm để chạy thử.

## Tư liệu đã đọc

Mỗi mục giữ ghi nhận của lượt nghiên cứu và một trích đoạn ngắn để đối chiếu.
Phần ghi nhận là diễn giải bằng tiếng Việt; khối trích dẫn giữ chữ của nguồn.

### Khái niệm đánh giá của LangSmith

Nguồn: [tài liệu gốc](https://docs.langchain.com/langsmith/evaluation-concepts).
Vị trí trích: `What to evaluate`.

LangSmith tổ chức đánh giá trước triển khai trên bộ ca thử và đánh giá khi vận hành trên các lượt chạy thực tế.
Bộ ca thử (dataset) là tập đầu vào, kết quả tham chiếu nếu có và thông tin bổ sung để chạy lại phép đo.
Một thí nghiệm lưu đầu ra, điểm và bản ghi thực thi của một cấu hình ứng dụng trên bộ ca thử.
Tài liệu hỗ trợ người chấm, quy tắc lập trình, AI chấm và so sánh hai đầu ra.
Cần định nghĩa chất lượng theo ứng dụng trước khi chọn phép đo.

> Before building evaluations, identify what matters for your application.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Đánh giá chuỗi hành động của LangSmith

Nguồn: [tài liệu gốc](https://docs.langchain.com/langsmith/trajectory-evals).
Vị trí trích: `Trajectory match`.

Chuỗi hành động (trajectory) là trình tự thông điệp và các lần gọi công cụ của agent.
AgentEvals hỗ trợ so khớp nghiêm ngặt, bỏ qua thứ tự, chỉ cho phép công cụ thuộc tập mẫu hoặc yêu cầu tối thiểu các công cụ trong mẫu.
Có thể dùng AI để đánh giá chuỗi hành động khi có nhiều đường đi hợp lệ.
So khớp chính xác phù hợp với quy trình có bước bắt buộc; chấm bằng AI linh hoạt hơn nhưng có biến động giữa các lần chấm.

> Hard-code a reference trajectory for a given input and validate the run via a step-by-step comparison.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Các bộ đánh giá của Braintrust

Nguồn: [tài liệu gốc](https://docs.braintrust.dev/evaluate/write-scorers).
Vị trí trích: `Scorers`.

Bộ chấm (scorer) trả điểm theo yêu cầu do người dùng định nghĩa, thường trong khoảng từ 0 đến 1.
Bộ phân loại (classifier) gán nhóm tương tác, còn phần rút nội dung (facet) mô tả nhiệm vụ, cảm xúc hoặc vấn đề để tìm mẫu lỗi lặp lại.
Có thể chấm bằng quy tắc lập trình hoặc AI trên ca thử và dữ liệu vận hành.
Một hướng sử dụng là tìm nhóm lỗi từ dữ liệu thật, chọn ví dụ đại diện rồi bổ sung phép đo và bộ kiểm thử.

> A scorer measures whether an output or interaction meets criteria you define.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Chấm dữ liệu vận hành của Braintrust

Nguồn: [tài liệu gốc](https://docs.braintrust.dev/evaluate/score-online).
Vị trí trích: `Next steps`.

Braintrust áp dụng bộ chấm lên bản ghi thực thi từ môi trường vận hành và dùng kết quả để theo dõi chất lượng.
Các bản ghi đã chấm có thể trở thành dữ liệu kiểm thử, sau đó dùng thí nghiệm để xác nhận lại tiêu chí chấm.
Với hội thoại nhiều lượt, quy tắc nhóm và vị trí ghi điểm ảnh hưởng tới cách đọc kết quả.
Cần xem rõ đơn vị được chấm là một lượt chạy hay cả nhóm hội thoại.

> * Build datasets from scored production traces
> * Run experiments to validate scoring criteria

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Quy trình đánh giá của Langfuse

Nguồn: [tài liệu gốc](https://langfuse.com/docs/evaluation/overview).
Vị trí trích: `Evaluation Overview`.

Langfuse kết hợp chấm dữ liệu vận hành, tạo bộ ca thử, so sánh thí nghiệm và đánh giá thủ công.
Bản ghi thực thi (trace) lưu các bước như gọi mô hình, gọi công cụ và thời gian xử lý để đối chiếu kết quả.
Tài liệu có quy trình chạy thí nghiệm trong kiểm tra tự động trước khi phát hành, áp dụng với dịch vụ đám mây và bản tự vận hành.
Có thể đặt ngưỡng để phát hiện chất lượng suy giảm sau khi sửa.

> It happens both online, on live production traces, and offline, before you ship a change.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Đánh giá bản ghi thực thi của Phoenix

Nguồn: [tài liệu gốc](https://arize.com/docs/phoenix/cookbook/evaluation/trace-level-evaluation).
Vị trí trích: `This cookbook shows examples of`.

Phoenix minh họa ba cách nhìn trên cùng lượt chạy: câu trả lời có liên quan, chuỗi gọi công cụ có hợp lý và thông tin trả lời có được công cụ hỗ trợ hay không.
Tài liệu dựng lại tên công cụ, thứ tự, tham số và kết quả từ bản ghi thực thi.
Ví dụ có câu trả lời nhìn đúng nhưng gọi công cụ sai thứ tự, hoặc đưa thông tin không có trong kết quả công cụ.
Cần giữ riêng câu trả lời người dùng thấy và dữ liệu trung gian để bộ chấm không nhầm hai loại bằng chứng.

> * Reconstructing an agent’s **decision path** (`tool_path`) and **tool I/O** (`tool_io`) from its spans
> * Logging trace-level evaluations back to Phoenix

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Phép đo gọi công cụ của DeepEval

Nguồn: [tài liệu gốc](https://deepeval.com/docs/metrics-tool-correctness).
Vị trí trích: `Required Arguments`.

DeepEval so danh sách công cụ đã gọi với danh sách mong đợi bằng phép tính xác định.
Có thể tăng độ chặt khi so tham số, đầu ra, thứ tự hoặc toàn bộ danh sách.
Nếu cung cấp danh sách công cụ khả dụng, hệ thống bổ sung bước AI đánh giá việc chọn công cụ và lấy điểm thấp hơn của hai phần.
Tên phép đo hoặc nhãn trên trang chưa đủ để biết cách chấm; cần đọc công thức và dữ liệu bắt buộc.

> * `input`
> * `actual_output`
> * `tools_called`
> * `expected_tools`

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Phép đo hoàn thành nhiệm vụ của DeepEval

Nguồn: [tài liệu gốc](https://deepeval.com/docs/metrics-task-completion).
Vị trí trích: `Task Completion`.

Phép đo hoàn thành nhiệm vụ (task completion) đánh giá mức kết quả cuối đáp ứng mục tiêu.
Theo tài liệu, AI có thể suy ra nhiệm vụ và kết quả từ bản ghi thực thi; người dùng cũng có thể chỉ định mục tiêu.
Điểm đi kèm giải thích và có thể đặt ngưỡng đạt.
Điểm suy ra từ bản ghi chưa tự chứng minh trạng thái ngoài hệ thống đã thay đổi đúng, nên vẫn cần bằng chứng phù hợp với nghiệp vụ.

> The task completion metric uses LLM-as-a-judge to evaluate how effectively an **AI agent accomplishes a task**.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Các phép đo agent của Ragas

Nguồn: [tài liệu gốc](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/agents/).
Vị trí trích: `Tool call Accuracy`.

Ragas có phép đo bám chủ đề, gọi đúng công cụ và đạt mục tiêu của người dùng.
Phép đo công cụ yêu cầu hội thoại và danh sách lần gọi mong đợi, hỗ trợ kiểm tra thứ tự chặt hoặc linh hoạt.
Phép đo gọi công cụ theo độ chính xác và độ bao phủ giúp phân biệt gọi thừa với gọi thiếu.
Phép đo đạt mục tiêu có dạng dùng kết quả tham chiếu hoặc suy ra từ hội thoại khi không có tham chiếu.
Tài liệu cũng thông báo các giao diện cũ đang bị thay thế; cần cố định phiên bản khi thử nghiệm.

> The metric requires `user_input` (conversation messages) and `reference_tool_calls` (expected tool calls).

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Kiểm thử tấn công agent của Promptfoo

Nguồn: [tài liệu gốc](https://www.promptfoo.dev/docs/red-team/agents/).
Vị trí trích: `How to red team LLM Agents`.

Kiểm thử tấn công có chủ đích (red teaming) tạo tình huống nhằm làm agent vi phạm giới hạn dự kiến.
Promptfoo mô tả các ca vượt quyền, lấy dữ liệu ngoài phạm vi, đầu độc ngữ cảnh hoặc bộ nhớ và thao túng công cụ.
Một ca lỗi quan trọng có thể được giữ thành kiểm thử để phát hiện lỗi quay lại sau khi sửa.
Muốn kiểm tra hành động bên trong, agent cần cung cấp bản ghi có đủ thông tin về công cụ và các bước thực thi.

> This guide outlines strategies for red teaming LLM agents, with a focus on technical vulnerabilities and security implications.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Thông báo trạng thái nền tảng Patronus

Nguồn: [tài liệu gốc](https://docs.patronus.ai/docs).
Vị trí trích: `This documentation is retired`.

Trang yêu cầu ban đầu là hướng dẫn đánh giá agent nhưng chuyển tới trang tài liệu thông báo ngừng cung cấp nền tảng.
Thông báo nêu API đánh giá, bộ công cụ lập trình, các bộ chấm và sản phẩm Lynx, GLIDER, Percival đều đã ngừng cung cấp.
Các công trình nghiên cứu công khai vẫn được dẫn lại.
Không dùng các bài tổng hợp cũ để xác nhận tính năng thương mại còn hoạt động.

> The LLM evaluation platform documented on this site is retired and no longer offered.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Mô phỏng agent của Maxim

Nguồn: [tài liệu gốc](https://www.getmaxim.ai/articles/ai-agent-simulation-how-to-design-evaluate-and-ship-reliable-agents-at-scale.md).
Vị trí trích: `What is AI Agent Simulation?`.

Mô phỏng (simulation) tạo hội thoại thử theo tình huống, kiểu người dùng, công cụ, ngữ cảnh và điều kiện thành công.
Bài viết của Maxim trình bày kiểm tra việc hiểu mục tiêu, giữ ngữ cảnh, chọn công cụ và hoàn thành trong giới hạn thời gian, chi phí hoặc số lượt.
Đây là mô tả từ bên cung cấp sản phẩm, chưa phải kết quả chạy thử độc lập.
Cần kiểm tra mức đại diện của người dùng mô phỏng trước khi coi kết quả là dự báo hành vi thật.

> Agent simulation is the practice of creating controlled, repeatable, multi-turn conversations that mirror real user behavior, domain context, and operational constraints.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Hướng dẫn đánh giá agent hiện hành của OpenAI

Nguồn: [tài liệu gốc](https://developers.openai.com/api/docs/guides/agent-evals).
Vị trí trích: `Evaluate agent workflows`.

Hướng dẫn hiện hành của OpenAI dùng bản ghi Agents SDK để tìm bước hành vi lệch khỏi mong đợi.
Các ví dụ kiểm tra gồm chọn đúng công cụ, truyền đúng tham số và xin phép trước hành động cần phê duyệt.
Tài liệu hướng dẫn chọn đầu vào đại diện, kiểm tra kết quả và hành động trung gian, rồi chạy cùng ca trước và sau thay đổi.
Trang dẫn Promptfoo để thiết lập bài thử và điều kiện kiểm tra.

> Use traces to diagnose failures in individual runs.
> Get started with Promptfoo to set up test cases and assertions.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Thông báo trạng thái chấm bản ghi của OpenAI

Nguồn: [tài liệu gốc](https://developers.openai.com/api/docs/guides/trace-grading).
Vị trí trích: `Evaluate agent traces`.

Tài liệu thông báo quy trình chấm qua OpenAI Evals dashboard đã đóng ngày 2026-11-30.
Việc xem bản ghi Agents SDK vẫn được mô tả là còn sử dụng được.
Thông báo áp dụng cho quy trình được nêu trên trang, không phải bằng chứng mọi khả năng đánh giá của OpenAI đều ngừng hoạt động.

> The grading workflow that ran through the OpenAI Evals dashboard shut down on November 30, 2026.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Tài liệu đánh giá agent của Vertex AI

Nguồn: [tài liệu gốc](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/evaluation-agents).
Vị trí trích: `Vertex AI documentation is no longer being updated`.

Trang Vertex AI cũ mô tả đánh giá câu trả lời cuối và chuỗi gọi công cụ, gồm so khớp đúng thứ tự, bỏ qua thứ tự và đo gọi thừa hoặc thiếu.
Trang hiện thông báo dịch vụ thuộc Gemini Enterprise Agent Platform và dẫn sang tài liệu mới.
Khi xác nhận tính năng hiện hành, cần dùng tài liệu mới ở mục các phép đo agent của Google trong bản nghiên cứu này.

> Vertex AI's services are now part of Gemini Enterprise Agent Platform.
> See the most up-to-date information in the Agent Platform documentation.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Cách kiểm kết quả nhiệm vụ của tau-bench

Nguồn: [tài liệu gốc](https://taubench.com/).
Vị trí trích: `The original benchmark for tool-agent-user interaction`.

Bộ bài thử chuẩn (benchmark) là tập nhiệm vụ có điều kiện thử và cách xác định thành công rõ ràng.
Trang tau-bench mô tả người dùng mô phỏng, công cụ và kết quả được xác minh trong cơ sở dữ liệu.
Cách này giúp phân biệt việc agent nói đã thực hiện với việc công việc thật sự hoàn tất trong môi trường thử.
Đây là thiết kế bộ bài thử, không phải một nền tảng chấm chung cho mọi agent.

> Agents converse with a simulated user and call tools, scored against verifiable database outcomes with the passk reliability metric.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Mô phỏng qua bộ công cụ lập trình của Maxim

Nguồn: [tài liệu gốc](https://www.getmaxim.ai/docs/offline-evals/via-sdk/simulation).
Vị trí trích: `What is simulation?`.

Bộ công cụ lập trình của Maxim cho phép AI đóng vai người dùng và sinh câu hỏi tiếp theo theo tình huống, tính cách cùng lịch sử hội thoại.
Có thể đặt giới hạn số lượt và chạy mô phỏng với hàm đầu ra cục bộ mà không cần mã phiên bản câu lệnh hoặc luồng trên nền tảng.
Thông tin ngữ cảnh gồm lịch sử, lượt hiện tại, chi phí và lượng sử dụng tích lũy.
Dùng mô phỏng để thử trước khi có dữ liệu thật cần kèm bước kiểm chứng với người dùng hoặc chuyên gia.

> An AI user generates follow-up messages based on your scenario and persona; your prompt, workflow, or output function responds each turn.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Các phép đo agent hiện hành của Google

Nguồn: [tài liệu gốc](https://docs.cloud.google.com/gemini-enterprise-agent-platform/optimize/evaluation/manage-metrics).
Vị trí trích: `Metric types`.

Tài liệu Google hiện hành mô tả nơi quản lý các phép đo để dùng lại trước triển khai và khi theo dõi vận hành.
Có phép đo sẵn, tiêu chí chấm bằng AI do người dùng định nghĩa và hàm Python kiểm tra hành vi.
Các nhóm gồm chất lượng câu trả lời, thông tin không có căn cứ, sử dụng công cụ, an toàn, hoàn thành hội thoại nhiều lượt và chất lượng chuỗi hành động.
Trang ghi cập nhật ngày 2026-12-09; danh mục này là thông tin công bố, chưa được chạy thử trong repo.

> **Custom Code Metrics:** Python functions that programmatically validate agent behavior, such as checking for a specific output format or verifying a tool response.

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

### Đánh giá thủ công của Langfuse

Nguồn: [tài liệu gốc](https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues).
Vị trí trích: `Why use Annotation Queues?`.

Langfuse có hàng đợi để chuyên gia chấm điểm và nhận xét bản ghi, bước xử lý hoặc cả phiên hội thoại.
Có thể lưu câu trả lời sửa đúng và dùng nhãn của người chấm để đối chiếu AI giám khảo.
Tài liệu hướng dẫn đo mức đồng thuận và hiệu chỉnh giám khảo theo nhãn chuyên gia.
Đây là đầu mối cho Q-06 (độ tin cậy của hệ thống chấm), chưa phải bằng chứng máy chấm đã đủ tin cậy.

> Align your LLM-as-a-Judge evaluation with human annotation: measure agreement in Score Analytics and calibrate the judge against your reviewers' labels

Đối chiếu mục này với tài liệu gốc trước khi lập ghi chú nguồn.

## Nhận định sơ bộ và hướng thử

Chất lượng câu trả lời cuối và chất lượng thực hiện công việc cần được kiểm tra riêng.
Ví dụ, với yêu cầu hủy đơn, việc agent nói đã hủy chưa chứng minh trạng thái đơn hàng đã đổi.
Cách kiểm trạng thái trong [tau-bench](#cách-kiểm-kết-quả-nhiệm-vụ-của-tau-bench) là một đầu mối cho loại phép đo này.

Cần lựa chọn độ chặt của kiểm tra quy trình theo nghiệp vụ.
[LangSmith](#đánh-giá-chuỗi-hành-động-của-langsmith) và [Ragas](#các-phép-đo-agent-của-ragas) cho phép cách so khớp khác nhau vì có nhiệm vụ yêu cầu đúng thứ tự, còn nhiệm vụ khác cho phép nhiều cách hoàn thành hợp lệ.

Độ tin cậy của người chấm bằng AI cần được đối chiếu với chuyên gia.
[Langfuse](#đánh-giá-thủ-công-của-langfuse) có quy trình đo đồng thuận, còn [Braintrust](#các-bộ-đánh-giá-của-braintrust) yêu cầu định nghĩa tiêu chí và kiểm tra bộ chấm trên ví dụ đại diện.
Việc có công cụ cho điểm chưa tự giải quyết phần định nghĩa chất lượng của công việc.

Đề xuất chưa kiểm chứng cho v0.1 là chọn một loại agent và xem riêng năm nhóm: hoàn thành nhiệm vụ, tính đúng và có căn cứ, sử dụng công cụ, an toàn, thời gian cùng chi phí.
Cho người và hệ thống chấm cùng bộ ca, tìm nguyên nhân bất đồng rồi mới cân nhắc trọng số và điểm tổng.
Chưa chọn công cụ hoặc thông qua quyết định framework trong lượt này.

## Giới hạn và câu hỏi còn mở

Các tính năng là thông tin công bố của bên cung cấp, chưa được chạy thử độc lập.
Mô phỏng chưa được kiểm chứng là đại diện cho người dùng thật của bài toán.
Chưa có dữ liệu để chốt ngưỡng đạt, trọng số hoặc mức đồng thuận cần thiết.
Cần xác định loại công việc, người dùng kết quả, bằng chứng đầu vào và cách quan sát kết quả thực tế.

Bước tiếp theo là đọc [cách các công ty lớn tự đánh giá agent](company-agent-evaluation.md), rồi chọn một công việc để kiểm chứng.

## Danh sách liên kết đã rà

Danh sách dưới đây gồm cả trang đã đọc và đầu mối chỉ xuất hiện trong kết quả tìm kiếm.
Chỉ các mục ở phần tư liệu đã đọc mới được dùng làm bằng chứng nội dung.
Kết quả tìm kiếm để nguyên được giữ trong thư mục làm việc `scratch/agent-evaluation-market/` và không được Git theo dõi.

- [Evaluation concepts](https://docs.langchain.com/langsmith/evaluation-concepts)
- [LangSmith: AI Agent & LLM Model Evaluation Platform](https://www.langchain.com/langsmith/evaluation)
- [Evaluation types](https://docs.langchain.com/langsmith/evaluation-types)
- [Evaluation concepts - Docs by LangChain](https://langchain-5e9cc07a.mintlify.app/langsmith/evaluation-concepts)
- [Set up LLM-as-a-judge online evaluators](https://docs.langchain.com/langsmith/online-evaluations-llm-as-judge)
- [Application-specific evaluation approaches](https://docs.langchain.com/langsmith/evaluation-approaches)
- [Manage evaluators](https://docs.langchain.com/langsmith/evaluators)
- [LangSmith Evaluation](https://docs.langchain.com/langsmith/evaluation)
- [Set up multi-turn online evaluators](https://docs.langchain.com/langsmith/online-evaluations-multi-turn)
- [How to evaluate your agent with trajectory evaluations](https://docs.langchain.com/langsmith/trajectory-evals)
- [AI agent evaluation platform - Braintrust](https://www.braintrust.dev/learn/ai-agent-evaluation/v0)
- [Braintrust for AI Agents: Setup, Limits, and Alternatives | AgentsUse](https://agentsuse.com/tools/braintrust)
- [How to evaluate LLMs and AI agents in production: The Braintrust way](https://braintrust.dev/articles/how-to-eval)
- [How to build continuous evaluation for AI agents with trace classifications (2026) - Braintrust](https://www.braintrust.dev/articles/continuous-evaluation-ai-agents-trace-classifications-2026)
- [Evaluate output quality with scorers and classifiers](https://docs.braintrust.dev/evaluate/write-scorers)
- [Score production traces](https://docs.braintrust.dev/evaluate/score-online)
- [Examine traces](https://docs.braintrust.dev/observe/examine-traces)
- [Interpret evaluation results](https://braintrust.dev/docs/evaluate/interpret-results)
- [Evaluate systematically](https://docs.braintrust.dev/evaluate)
- [The six generations of AI agents and how to eval them - Blog - Braintrust](https://www.braintrust.dev/blog/six-generations-ai-agents)
- [langfuse.com/resources/engineering/ai-agent-evaluation](https://langfuse.com/resources/engineering/ai-agent-evaluation)
- [langfuse.com/docs/evaluation/evaluation-methods/annotation-queues](https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues)
- [langfuse.com/guides/llm-as-a-judge-calibration-skill](https://langfuse.com/guides/llm-as-a-judge-calibration-skill)
- [Evaluation of LLM Applications](https://langfuse.com/docs/evaluation/overview)
- [Langfuse Overview](https://langfuse.com/docs)
- [LLM-as-a-Judge](https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge)
- [Designing datasets](https://langfuse.com/academy/datasets/designing-great-datasets)
- [langfuse-docs/content/docs/evaluation/evaluation-methods/llm-as-a-judge.mdx at main · langfuse/langfuse-docs](https://github.com/langfuse/langfuse-docs/blob/main/content/docs/evaluation/evaluation-methods/llm-as-a-judge.mdx)
- [langfuse.com/resources/engineering/user-feedback-to-evaluation-datasets](https://langfuse.com/resources/engineering/user-feedback-to-evaluation-datasets)
- [langfuse.com/changelog/2024-11-21-all-new-datasets-and-evals-documentation](https://langfuse.com/changelog/2024-11-21-all-new-datasets-and-evals-documentation)
- [Trace-level Evaluation: Beyond Input/Output Checks](https://arize.com/docs/phoenix/cookbook/evaluation/trace-level-evaluation)
- [Harbor](https://arize.com/docs/phoenix/integrations/evaluation-integrations/harbor)
- [Evaluation - Phoenix](https://arize.com/docs/phoenix/evaluation/llm-evals)
- [Arize Phoenix / Arize AX - Agent Patterns Catalog](https://www.agentpatternscatalog.org/compositions/arize-phoenix/)
- [Agent Trajectory Evaluations](https://arize.com/docs/ax/evaluate/evaluators/trace-and-session-evals/trace-level-evaluations/agent-trajectory-evaluations)
- [How to Evaluate Tool-Calling Agents - Arize AI](https://arize.com/blog/how-to-evaluate-tool-calling-agents)
- [Evaluate a Talk-to-Your-Data Agent](https://arize-com.nproxy.org/docs/phoenix/cookbook/evaluation/evaluate-an-agent)
- [phoenix/packages/phoenix-client/examples/experiments/experiment_trace_evaluator.py at 49cf5a722c77ee4569ee01c8f30c39f6b6779bec · Arize-ai/phoenix](https://github.com/Arize-ai/phoenix/blob/49cf5a72/packages/phoenix-client/examples/experiments/experiment_trace_evaluator.py)
- [Evaluation](https://arize.com/docs/phoenix/evaluation/evals)
- [Tool Selection](https://arize.com/docs/phoenix/evaluation/running-pre-tested-evals/tool-calling-eval)
- [deepeval.com/docs/metrics-introduction](https://deepeval.com/docs/metrics-introduction)
- [deepeval.com/guides/guides-ai-agent-evaluation](https://deepeval.com/guides/guides-ai-agent-evaluation)
- [deepeval.com/docs/metrics-tool-correctness](https://deepeval.com/docs/metrics-tool-correctness)
- [deepeval.com/docs/getting-started-agents](https://deepeval.com/docs/getting-started-agents)
- [deepeval.com/guides/guides-ai-agent-evaluation-metrics](https://deepeval.com/guides/guides-ai-agent-evaluation-metrics)
- [DeepEval 5-min Quickstart (/docs/getting-started)](https://deepeval.com/docs/getting-started)
- [deepeval.com/docs/metrics-task-completion](https://deepeval.com/docs/metrics-task-completion)
- [Conversation Tool Correctness | DeepEval - The LLM Evaluation Framework](https://deepeval.com/docs/metrics-conversation-tool-correctness)
- [GitHub - confident-ai/deepeval: The LLM Evaluation Framework](https://github.com/confident-ai/deepeval?tab=readme-ov-file)
- [confident-ai/deepeval: The LLM Evaluation Framework](https://github.com/confident-ai/deepeval)
- [Agentic or Tool use](https://docs.ragas.io/en/v0.3.4/concepts/metrics/available_metrics/agents/)
- [List of available metrics - Ragas](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics)
- [AG-UI - Ragas](https://docs.ragas.io/en/stable/howtos/integrations/ag_ui)
- [Agentic or Tool use](https://docs.ragas.io/en/v0.3.0/concepts/metrics/available_metrics/agents)
- [AG-UI Integration - Ragas](https://docs.ragas.io/en/latest/howtos/integrations/_ag_ui)
- [Evaluate an AI Agent](https://docs.ragas.io/en/stable/tutorials/agent/)
- [LlamaIndex Agent Evaluation Quickstart - Ragas](https://docs.ragas.io/en/stable/howtos/cli/llamaIndex_agent_evals)
- [Agentic Evaluation Metrics](https://docs.nvidia.com/nemo-helix/documentation/evaluate-models/metrics/agentic-metrics)
- [Ragas](https://arize.com/docs/phoenix/cookbook/evaluation/using-ragas-to-evaluate-a-math-problem-solving-agent)
- [Agentic or Tool use - Ragas](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/agents)
- [Red Teaming a CrewAI Agent | Promptfoo](https://promptfoo.dev/docs/guides/evaluate-crewai)
- [Evaluate LangGraph: Red Teaming and Testing Stateful Agents](https://www.promptfoo.dev/docs/guides/evaluate-langgraph/)
- [Evaluate Coding Agents | Promptfoo](https://promptfoo.dev/docs/guides/evaluate-coding-agents)
- [Eval Guides](https://www.promptfoo.dev/docs/guides/)
- [How to red team LLM Agents | Promptfoo](https://promptfoo.dev/docs/red-team/agents)
- [Agent Skills for Evals and Red Teaming](https://www.promptfoo.dev/docs/integrations/agent-skill/)
- [Red Teaming Guides](https://www.promptfoo.dev/docs/red-team/guides/)
- [Hydra Multi-turn Strategy | Promptfoo](https://promptfoo.dev/docs/red-team/strategies/hydra)
- [promptfoo/site/docs/red-team/quickstart.md at main](https://github.com/promptfoo/promptfoo/blob/main/site/docs/red-team/quickstart.md)
- [Best Practices for Configuring AI Red Teaming | Promptfoo](https://promptfoo.dev/docs/red-team/troubleshooting/best-practices)
- [Agent Evaluation](https://docs.patronus.ai/docs/agent-evaluation)
- [Unit Testing Agents](https://docs.patronus.ai/docs/agent_evals/unit_testing)
- [AI Agent Development, Evaluation, and Optimization](https://www.patronus.ai/ai-agent-development)
- [Patronus documentation | Patronus](https://docs.patronus.studio/)
- [Patronus AI: Docs](https://docs.patronus.ai/docs)
- [Quickstart - PatronusAI SDK](https://patronus-ai.github.io/patronus-py/getting-started/quickstart/)
- [Patronus AI Evaluation](https://docs.crewai.com/v1.14.3/en/observability/patronus-evaluation)
- [getmaxim.ai/articles/ai-agent-simulation-how-to-design-evaluate-and-ship-reliable-agents-at-scale.md](https://getmaxim.ai/articles/ai-agent-simulation-how-to-design-evaluate-and-ship-reliable-agents-at-scale.md)
- [getmaxim.ai/articles/agent-simulation-a-technical-guide-to-evaluating-ai-agents-in-realistic-conditions.md](https://getmaxim.ai/articles/agent-simulation-a-technical-guide-to-evaluating-ai-agents-in-realistic-conditions.md)
- [Complete Mastering Gen-AI Series - Galileo Docs](https://docs.galileo.ai/learn/mastering-gen-ai-series)
- [developers.openai.com/api/docs/guides/agent-evals](https://developers.openai.com/api/docs/guides/agent-evals)
- [developers.openai.com/api/docs/guides/trace-grading](https://developers.openai.com/api/docs/guides/trace-grading)
- [Introducing AgentKit, new Evals, and RFT for agents](https://openai.com/index/introducing-agentkit?Sid=1)
- [Evaluating Model Performance](https://docs.avalai.ir/en/guides/evals)
- [developers.openai.com/blog/eval-skills](https://developers.openai.com/blog/eval-skills)
- [developers.openai.com/cookbook/examples/agentkit/agentkit_walkthrough](https://developers.openai.com/cookbook/examples/agentkit/agentkit_walkthrough)
- [developers.openai.com/api/docs/guides/evaluation-getting-started](https://developers.openai.com/api/docs/guides/evaluation-getting-started)
- [Tracing - Eval AI Library - Documentation](https://library.eval-ai.com/advanced/tracing/)
- [developers.openai.com/cookbook/examples/agents_sdk/evaluate_agents](https://developers.openai.com/cookbook/examples/agents_sdk/evaluate_agents)
- [developers.openai.com/cookbook/examples/partners/macro_evals_for_agentic_systems/macro_evals_for_agentic_systems](https://developers.openai.com/cookbook/examples/partners/macro_evals_for_agentic_systems/macro_evals_for_agentic_systems)
- [Evaluate Gen AI agents](https://cloud.google.com/vertex-ai/generative-ai/docs/models/evaluation-agents)
- [Evaluate your AI agents with Vertex Gen AI evaluation service](https://cloud.google.com/blog/products/ai-machine-learning/introducing-agent-evaluation-in-vertex-ai-gen-ai-evaluation-service)
- [End-to-end evaluation of multi-agent systems on Vertex AI with Cloud Run deployment for A2A agents](https://discuss.google.dev/t/end-to-end-evaluation-of-multi-agent-systems-on-vertex-ai-with-cloud-run-deployment-for-a2a-agents/250552)
- [Generative AI Agents Retrieval Evaluation using Vertex AI](https://medium.com/google-cloud/generative-ai-agents-retrieval-evaluation-using-vertex-ai-0e0702e1097e)
- [Agent Development Kit (ADK)](https://google.github.io/adk-docs/evaluate/criteria)
- [A methodical approach to agent evaluation](https://cloud.google.com/blog/topics/developers-practitioners/a-methodical-approach-to-agent-evaluation)
- [From vibe checks to data-driven Agent Evaluation | Google Codelabs](https://codelabs.developers.google.com/codelabs/production-ready-ai-roadshow/2-evaluating-multi-agent-systems/evaluating-multi-agent-systems)
- [Vertex AI Gen AI evaluation service](https://learnetto.com/ai-resources/vertex-ai-gen-ai-evaluation-service-af329272)
- [Manage evaluation metrics](https://docs.cloud.google.com/gemini-enterprise-agent-platform/optimize/evaluation/manage-metrics?authuser=82)
- [From "Vibe Checks" to Continuous Evaluation: Engineering Reliable AI Agents](https://cloud.google.com/blog/topics/developers-practitioners/from-vibe-checks-to-continuous-evaluation-engineering-reliable-ai-agents)
- [Agent evaluation step by step: trajectory matching, LLM judges, pass^k and benchmark maths](https://ozercemkelahmet.com/articles/agent-evaluation-trajectories-judges-benchmarks)
- [tau-bench and tau2-bench explained: pass^k, domains and scoring](https://evalbox.dev/articles/what-is-tau-bench)
- [How Are Agents Benchmarked? Task-Completion Evals Explained - AI/TLDR](https://ai-tldr.dev/learn/evaluation-safety/benchmarks-leaderboards/agent-benchmarks-explained/)
- [Evaluation sets for agents: building questions with known answers](https://rillor.com/insights/evaluation-sets-for-agents)
- [When Evaluators of AI Agents Disagree: An Empirical Study of Native Scoring, LLM Judges, and Commit-Boundary Checks on tau2-bench](https://arxiv.org/html/2611.14581)
- [τ-bench (tau-bench) Agent Evaluation Guide (2026)](https://qaskills.sh/blog/tau-bench-agent-evaluation-guide-2026)
- [AI agent benchmarks vs production evals: what SWE-bench, tau-bench, GAIA and WebArena measure, and what they can't tell you](https://dev.to/shubhampalriwala/ai-agent-benchmarks-vs-production-evals-what-swe-bench-tau-bench-gaia-and-webarena-measure-and-4n63)
- [What agent benchmarks measure, and what they miss](https://rillor.com/insights/what-agent-benchmarks-measure)
- [Tau-bench explained: tau2, tau3 and pass^k scoring](https://www.honeyhive.ai/learn/tau-bench)
- [τ-bench - Benchmarking AI Agents on Real-World Tasks](https://taubench.com/)
- [Agent Simulation: A Technical Guide To Evaluating AI Agents In Realistic Conditions](https://getmaxim.ai/articles/agent-simulation-a-technical-guide-to-evaluating-ai-agents-in-realistic-conditions)
- [Scenario-Based Simulation: The Missing Layer in AI Reliability for 2026](https://getmaxim.ai/articles/scenario-based-simulation-the-missing-layer-in-ai-reliability-for-2026)
- [Reliability at Scale: How Simulation-Based Evaluation Accelerates AI Agent Deployment](https://getmaxim.ai/articles/reliability-at-scale-how-simulation-based-evaluation-accelerates-ai-agent-deployment)
- [Simulation](https://getmaxim.ai/docs/offline-evals/via-sdk/simulation)
- [maxim-cookbooks/python/simulation/simulation-workflow.md at main · maximhq/maxim-cookbooks](https://github.com/maximhq/maxim-cookbooks/blob/main/python/simulation/simulation-workflow.md)
- [Online Evaluation Overview - Maxim Docs](https://www.getmaxim.ai/docs/online-evals/overview)
- [getmaxim.ai/articles/how-to-simulate-multi-turn-conversations-to-build-reliable-ai-agents.md](https://getmaxim.ai/articles/how-to-simulate-multi-turn-conversations-to-build-reliable-ai-agents.md)
- [AI Agent Simulation: How To Design, Evaluate, and Ship Reliable Agents at Scale](https://getmaxim.ai/articles/ai-agent-simulation-how-to-design-evaluate-and-ship-reliable-agents-at-scale)
- [How to Simulate Multi-Turn Conversations to Build Reliable AI Agents](https://getmaxim.ai/articles/how-to-simulate-multi-turn-conversations-to-build-reliable-ai-agents)
- [AI Agent Simulation: The Practical Playbook to Ship Reliable Agents](https://getmaxim.ai/articles/ai-agent-simulation-the-practical-playbook-to-ship-reliable-agents)
- [www.reactify-solutions.com/articles/agent-evaluation-observability-2026](https://www.reactify-solutions.com/articles/agent-evaluation-observability-2026)
- [spiritt.ai/resources/guides/ai-agent-evaluation](https://spiritt.ai/resources/guides/ai-agent-evaluation)
- [www.sim.ai/library/best-ai-agent-evaluation-platforms-2026](https://www.sim.ai/library/best-ai-agent-evaluation-platforms-2026)
- [langfuse.com/blog/2024-07-ai-agent-observability-with-langfuse](https://langfuse.com/blog/2024-07-ai-agent-observability-with-langfuse)
- [potatoannotator.com/docs/guides/agent-evaluation-tools-compared](https://potatoannotator.com/docs/guides/agent-evaluation-tools-compared)
- [www.reddit.com/r/AI_Agents/comments/1pa02zc/top_llm_evaluation_platforms_in_depth_comparison/](https://www.reddit.com/r/AI_Agents/comments/1pa02zc/top_llm_evaluation_platforms_in_depth_comparison/)
- [langfuse.com/guides/cookbook/example_pydantic_ai_mcp_agent_evaluation](https://langfuse.com/guides/cookbook/example_pydantic_ai_mcp_agent_evaluation)
- [trigger.dev/ai-agent-observability-tools-comparison](https://trigger.dev/ai-agent-observability-tools-comparison)
- [agentopsguide.com/ai-agent-evaluation-tools](https://agentopsguide.com/ai-agent-evaluation-tools)
- [docs.ragas.io/en/stable/concepts/metrics/available_metrics/agents/](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/agents/)
- [www.promptfoo.dev/docs/red-team/agents/](https://www.promptfoo.dev/docs/red-team/agents/)
- [www.getmaxim.ai/articles/ai-agent-simulation-how-to-design-evaluate-and-ship-reliable-agents-at-scale.md](https://www.getmaxim.ai/articles/ai-agent-simulation-how-to-design-evaluate-and-ship-reliable-agents-at-scale.md)
- [docs.cloud.google.com/vertex-ai/generative-ai/docs/models/evaluation-agents](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/evaluation-agents)
- [www.getmaxim.ai/docs/offline-evals/via-sdk/simulation](https://www.getmaxim.ai/docs/offline-evals/via-sdk/simulation)
- [docs.cloud.google.com/gemini-enterprise-agent-platform/optimize/evaluation/manage-metrics](https://docs.cloud.google.com/gemini-enterprise-agent-platform/optimize/evaluation/manage-metrics)

Khi mở lại lượt nghiên cứu, ưu tiên các nguồn gốc ở phần tư liệu đã đọc và xác nhận trạng thái hiện hành.
