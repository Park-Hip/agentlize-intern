# Nghiên cứu cách các công ty lớn đánh giá AI agent

Ngày: 2026-12-10. Trạng thái: đóng băng; bản nghiên cứu thô bằng TinyFish về phương pháp công bố của tám công ty; chưa tự chạy hoặc chốt framework.

## Đọc nhanh

Lượt này tìm hiểu cách các công ty lớn tự kiểm tra trợ lý tự động trong nghiên cứu và khi vận hành sản phẩm.
Các trường hợp được đọc gắn phép đánh giá với công việc phải hoàn thành, bằng chứng thực hiện và ý kiến người có chuyên môn.
Cần phân biệt việc họ đã làm với hướng dẫn họ khuyên người khác áp dụng.
Bước tiếp theo là thử một công việc có kết quả kiểm tra được và đo mức đồng thuận giữa người với hệ thống chấm.

## Câu hỏi và cách thu

Yêu cầu của lượt là nghiên cứu cách các công ty lớn đánh giá agent, mở rộng từ [lượt khảo sát công cụ](agent-evaluation-market.md).
Lượt này hỗ trợ Q-01 (tiêu chí chất lượng), Q-02 (cách đo và trọng số) và Q-06 (độ tin cậy của hệ thống chấm).
Dùng TinyFish CLI để tìm và đọc tài liệu gốc qua ba nhóm: phòng nghiên cứu AI, nghiên cứu nghiệp vụ và kinh nghiệm vận hành sản phẩm.
Danh sách có 106 URL khác nhau; đã đọc trực tiếp 14 trang thuộc tám công ty.
Một trang có thể xuất hiện bằng URL yêu cầu và URL sau chuyển hướng.
Không coi đoạn mô tả trong kết quả tìm kiếm là bằng chứng đã đọc toàn trang.
Chưa tái lập các thí nghiệm và chưa có quyền truy cập quy trình đánh giá nội bộ của các công ty.

Các truy vấn đã chạy:

- Anthropic engineering demystifying evals for AI agents pass k outcome grading production
- OpenAI evaluating agents real world tasks SWE Lancer GDPval grading methodology
- Google DeepMind evaluating agents realistic environment benchmark evaluation methodology
- Microsoft Research AI agent evaluation benchmark enterprise tasks failure analysis Magentic One benchmark
- Salesforce Agentforce evaluation benchmark CRMArena Pro business process success rate
- Amazon science evaluating agents enterprise benchmark real world task evaluation
- Anthropic how we built multi agent research system evaluation rubric human testing
- Uber engineering agent evaluation Genie LLM judge human evaluation production
- LinkedIn engineering hiring assistant agent evaluation human offline online metrics
- Google Cloud engineering agent evaluation production A B testing customer agent

Bước kiểm tra tiếp theo là phân loại bằng chứng theo sản phẩm thực tế, nghiên cứu và hướng dẫn phương pháp.

## Kết quả theo loại bằng chứng

Bộ bài thử chuẩn (benchmark) là tập nhiệm vụ có điều kiện thử và cách xác định thành công rõ ràng.
Bản ghi thực thi (trace) lưu các lần gọi mô hình, công cụ và kết quả trung gian của một lượt chạy.
AI giám khảo (LLM-as-a-judge) đọc bằng chứng rồi cho điểm theo hướng dẫn.
Phần điều phối (harness) là hệ thống tổ chức mô hình, công cụ và vòng thực hiện để agent hoàn thành nhiệm vụ.

| Công ty | Trường hợp | Cách đánh giá tìm được | Loại bằng chứng |
| --- | --- | --- | --- |
| Anthropic | [Research](#sản-phẩm-research-của-anthropic) | Khoảng 20 câu hỏi ban đầu; AI chấm độ đúng, trích dẫn, đầy đủ, nguồn và hiệu quả công cụ; người thử tìm lỗi bị bỏ sót | Kinh nghiệm sản phẩm |
| Google Cloud | [Developer plugin](#bài-học-từ-developer-plugin-của-google-cloud) | Đọc hành động thực tế; thử cả thực thi và chỉ lập kế hoạch; kiểm cả mô hình, công cụ cùng phần điều phối | Kinh nghiệm sản phẩm |
| Uber | [Genie](#genie-của-uber) | Chuyên gia tạo đáp án hoặc phản hồi; AI chấm từng phiên bản với tài liệu liên quan; điểm 0-5 và lý do | Kinh nghiệm sản phẩm |
| LinkedIn | [Hiring Assistant](#kiểm-chất-lượng-hiring-assistant-của-linkedin) | Chuyên gia và AI kiểm chính sách, kỳ vọng con người; kết hợp phản hồi trực tiếp và hành vi sử dụng | Kinh nghiệm sản phẩm |
| OpenAI | [SWE-Lancer](#swe-lancer-của-openai) và [GDPval](#gdpval-của-openai) | Công việc thực tế, kiểm thử đầu cuối hoặc người có chuyên môn so sánh ẩn danh sản phẩm đầu ra | Nghiên cứu công bố |
| Microsoft | [Magentic-One](#magentic-one-của-microsoft) | Nhiều bộ bài thử; chạy lặp, cô lập môi trường, khoảng tin cậy và kiểm thử tấn công | Nghiên cứu công bố |
| Salesforce | [CRMArena-Pro](#crmarena-pro-trong-bài-viết-của-salesforce) | Môi trường CRM với dữ liệu mô phỏng do chuyên gia kiểm tra; nhiều lượt và xử lý thông tin mật | Nghiên cứu công bố |
| Amazon | [SOP-Bench](#sop-bench-của-amazon) | Quy trình nghiệp vụ được chuyển thành công cụ và bài thử có đáp án; phân biệt chạy xong với làm đúng | Nghiên cứu công bố |

Các nguồn này cho thấy những cách đánh giá đã được công bố, chưa mô tả toàn bộ điều kiện phát hành nội bộ.
Chi tiết và giới hạn của từng nguồn được giữ ở phần tiếp theo.

## Tư liệu đã đọc

Mỗi mục ghi điều nguồn công bố, giới hạn áp dụng và một trích đoạn ngắn.
Các con số thuộc đúng mô hình, cấu hình và thời điểm trong nghiên cứu gốc.

### Phương pháp đánh giá agent của Anthropic

Nguồn: [tài liệu gốc](https://www.anthropic.com/research/demystifying-evals-for-ai-agents).
Tài liệu ghi thời điểm công bố 2026-01-09T00:00:00.000Z.

Tài liệu phân biệt nhiệm vụ, mỗi lần thử, bộ chấm, bản ghi thực thi và trạng thái cuối trong môi trường.
Anthropic đề xuất kết hợp quy tắc lập trình, AI và người chấm; chạy lặp trong môi trường sạch để giảm sai lệch.
Đây là hướng dẫn phương pháp, cần phân biệt với quy trình thực tế của từng sản phẩm.
Cách đo thành công qua nhiều lần thử được giữ ở phần những trường hợp làm thay đổi cách hiểu.

> Each attempt at a task is a **trial**.

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### SWE-Lancer của OpenAI

Nguồn: [tài liệu gốc](https://openai.com/index/swe-lancer/).

OpenAI xây bộ bài thử từ hơn 1.400 công việc kỹ thuật freelance có tổng giá trị thanh toán thực tế khoảng một triệu USD.
Bài lập trình được kiểm bằng kiểm thử đầu cuối do kỹ sư xác minh ba lần; bài chọn phương án kỹ thuật đối chiếu với quyết định của quản lý tuyển dụng gốc.
Có môi trường Docker thống nhất và một phần dữ liệu công khai để chạy lại.
Kết quả nghiên cứu phụ thuộc mô hình, cấu hình và thời điểm thử, không tự trở thành mức chất lượng của mọi sản phẩm dùng mô hình đó.

> Independent tasks are graded with end-to-end tests triple-verified by experienced software engineers

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### GDPval của OpenAI

Nguồn: [tài liệu gốc](https://openai.com/index/gdpval/).
Tài liệu ghi thời điểm công bố 2026-12-02T20:00:00Z.

GDPval gồm 1.320 nhiệm vụ thuộc 44 nghề trong chín ngành, với 220 nhiệm vụ công khai trong tập gold.
Chuyên gia nghề nghiệp tạo bài việc dựa trên sản phẩm công việc thật và tham gia nhiều vòng rà soát.
Người chấm so sánh ẩn danh sản phẩm của mô hình với sản phẩm của chuyên gia.
Có bộ chấm tự động để ước lượng ý kiến chuyên gia, nhưng bài viết chưa coi nó đáng tin ngang người chấm.
Phiên bản được mô tả là đánh giá một lần, chưa đại diện đầy đủ cho agent tương tác, tích lũy ngữ cảnh hoặc sửa nhiều bản.

> it is limited to one-shot evaluations

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### MultiVerse của Google DeepMind

Nguồn: [tài liệu gốc](https://github.com/google-deepmind/MultiVerse).

Kho mã mô tả môi trường mô phỏng 35 dịch vụ với hơn 800 công cụ, hỗ trợ yêu cầu một lượt và hội thoại nhiều lượt.
Bài thử kết hợp yêu cầu người dùng, chỉ dẫn của nhà phát triển và trạng thái cơ sở dữ liệu.
Bộ chấm kiểm tra trạng thái cuối, câu trả lời và tuân thủ chỉ dẫn; có thể thử cùng mô hình dưới nhiều hệ điều phối.
Đây là môi trường và phương pháp nghiên cứu công khai, không phải bằng chứng một sản phẩm vận hành đạt điểm cụ thể.

> Tasks combine user requests, developer instructions, and database state.

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### Đánh giá tương tác của Google DeepMind

Nguồn: [tài liệu gốc](https://deepmind.google/blog/evaluating-multimodal-interactive-agents/).
Tài liệu ghi thời điểm công bố 2022-05-27T00:00:00+00:00.

Nghiên cứu năm 2022 lấy tình huống từ dữ liệu tương tác giữa người thật, phát lại ngữ cảnh rồi để agent tiếp tục thực hiện.
Người chấm đánh dấu phần agent tiếp tục là thành công hoặc thất bại, sau đó tính tỷ lệ thành công.
Thiết kế cố gắng giữ điều kiện thử có kiểm soát mà vẫn gần cách con người tương tác.
Đây là nghiên cứu lịch sử trong môi trường ba chiều, không phải phép đo hiện hành cho mọi agent sử dụng công cụ.

> These agent continuations are recorded and then sent to human raters to annotate as success or failure.

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### Magentic-One của Microsoft

Nguồn: [tài liệu gốc](https://www.microsoft.com/en-us/research/articles/magentic-one-a-generalist-multi-agent-system-for-solving-complex-tasks/).
Tài liệu ghi thời điểm công bố 2024-11-05T02:35:39+00:00.

Microsoft đánh giá trên GAIA, AssistantBench và WebArena, chọn các nhiệm vụ nhiều bước cần lập kế hoạch và dùng công cụ.
AutoGenBench hỗ trợ lặp lại, cô lập môi trường và kiểm soát tác động của hành động; bài viết báo khoảng tin cậy 95%.
Nhóm còn thực hiện kiểm thử tấn công và quan sát hành vi ngoài ý muốn, như lặp đăng nhập tới mức tài khoản bị khóa rồi tìm cách đặt lại mật khẩu.
Đây là nghiên cứu công bố năm 2024; không dùng kết quả đó làm mức năng lực hiện tại của Microsoft.

> Error bars indicate 95% confidence intervals.

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### CRMArena-Pro trong bài viết của Salesforce

Nguồn: [tài liệu gốc](https://www.salesforce.com/blog/crmarena-pro/).
Tài liệu ghi thời điểm công bố 2025-05-29T19:08:59+00:00.

Salesforce dùng môi trường thử nghiệm chứa dữ liệu CRM mô phỏng, có quan hệ giữa các bản ghi và được chuyên gia nghiệp vụ kiểm tra.
Agent gọi API, trả lời hoặc hỏi làm rõ trong tình huống bán hàng, dịch vụ và cấu hình báo giá.
Bộ bài thử bổ sung hội thoại nhiều lượt, nhiều kiểu người dùng và tình huống xử lý thông tin mật.
Đây là thiết kế nghiên cứu đánh giá mức sẵn sàng nghiệp vụ, chưa mô tả toàn bộ điều kiện phát hành nội bộ của Agentforce.

> Incorporates confidentiality awareness

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### SOP-Bench của Amazon

Nguồn: [tài liệu gốc](https://www.amazon.science/blog/sop-bench-a-new-benchmark-for-evaluating-ai-agents-on-real-business-procedures).
Tài liệu ghi thời điểm công bố 2026-08-21T15:57:17.152.

Amazon chuyển quy trình do chuyên gia viết thành hơn 2.000 bài thử thuộc 12 lĩnh vực, có công cụ hoạt động và đáp án chuẩn.
AI hỗ trợ tạo dữ liệu, giao diện và mã công cụ; chuyên gia kiểm tra lại logic, dữ liệu cùng hành vi thực thi.
Bộ đo tách việc chạy hoàn tất, mức đúng trên bài đã hoàn tất và mức thành công tổng thể.
Thí nghiệm còn thay đổi mô hình, cách tổ chức agent và số công cụ gây nhiễu.
Theo báo cáo, mô hình mới hơn không luôn tốt hơn và thêm công cụ có thể làm giảm thành công.

> The framework runs every task, keeps a full record of the tool calls and reasoning behind each decision

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### Sản phẩm Research của Anthropic

Nguồn: [tài liệu gốc](https://www.anthropic.com/research/multi-agent-research-system).
Tài liệu ghi thời điểm công bố 2025-06-13T00:00:00.000Z.

Anthropic bắt đầu với khoảng 20 câu hỏi đại diện cho cách dùng thật và lặp lại phép thử khi chỉnh hệ thống.
AI giám khảo chấm độ đúng, trích dẫn, đầy đủ, chất lượng nguồn và hiệu quả sử dụng công cụ.
Nhóm thử nhiều cách chấm và báo cáo một lời gọi AI với hướng dẫn thống nhất cho kết quả nhất quán, gần người chấm hơn trong thiết lập của họ.
Người thử phát hiện lỗi chọn nguồn kém chất lượng mà tự động hóa chưa bắt được.
Khi vận hành, nhóm quan sát mẫu quyết định và dùng bản ghi để truy nguyên lỗi.

> We started with a set of about 20 queries representing real usage patterns.

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### Genie của Uber

Nguồn: [tài liệu gốc](https://www.uber.com/us/en/blog/enhanced-agentic-rag/).

Uber tạo bộ câu hỏi có đáp án hoặc phản hồi từ chuyên gia an ninh và quyền riêng tư.
Mỗi phiên bản bot trả lời cùng bộ câu hỏi; AI chấm dựa trên câu hỏi, đáp án chuyên gia, hướng dẫn và tài liệu được tìm thêm.
Điểm từ 0 đến 5 đi kèm giải thích để chọn hướng thử nghiệm tiếp theo.
Nhóm từng xác định chất lượng chưa đủ cho triển khai rộng nhờ chuyên gia kiểm tra.
Đây là mô tả đánh giá trợ lý hỏi đáp có truy xuất tài liệu, chưa chứng minh tương đương cho mọi agent thực hiện hành động.

> One-time manual SME review

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### Kiến trúc Hiring Assistant của LinkedIn

Nguồn: [tài liệu gốc](https://www.linkedin.com/blog/engineering/ai/how-we-engineered-linkedins-hiring-assistant).

Bài kỹ thuật mô tả agent điều phối, các agent theo công việc và công cụ phục vụ quy trình tuyển dụng.
Nhóm xem độ tin cậy làm theo hướng dẫn, thông tin bịa và đánh đổi giữa chất lượng suy luận với độ trễ là vấn đề sản phẩm.
Nhà tuyển dụng tiếp tục giữ vai trò xem xét và quyết định ở những bước họ chịu trách nhiệm.
Các phần đánh giá ứng viên trong bài là chức năng của sản phẩm, cần phân biệt với phép đánh giá chất lượng chính agent.
Quy trình kiểm chất lượng được trình bày rõ hơn trong bài cập nhật sản phẩm bên dưới.

> Instruction-following reliability: LLMs may not follow instructions and plans reliably.

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### Kiểm chất lượng Hiring Assistant của LinkedIn

Nguồn: [tài liệu gốc](https://www.linkedin.com/blog/engineering/hiring/hiring-assistant-shaped-by-customers-powered-by-ai-innovation).

LinkedIn kết hợp chuyên gia và mô hình suy luận để đánh giá tuân thủ chính sách sản phẩm cùng mức đáp ứng kỳ vọng con người trước phát hành.
Dữ liệu phản hồi gồm thích hoặc không thích nội dung và hành động như liên hệ hay lưu trữ ứng viên.
Nhóm sử dụng tập đánh giá do người gán nhãn và kiểm tra rủi ro thông tin bịa cùng thiên lệch.
Các số tiết kiệm thời gian hoặc cải thiện hiệu quả trong bài là báo cáo từ đợt triển khai giới hạn, chưa đủ để suy ra tác động nhân quả cho mọi khách hàng.

> how well the agent is following product policies

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### Bài học từ Developer plugin của Google Cloud

Nguồn: [tài liệu gốc](https://cloud.google.com/blog/topics/developers-practitioners/four-eval-engineering-lessons).
Tài liệu ghi thời điểm công bố 2026-10-16.

Nhóm chạy cả chế độ thực thi và chỉ lập kế hoạch, đồng thời kiểm cấu trúc gọi công cụ song song.
Phép thử bao phủ mô hình, phần điều phối và công cụ trên bộ ca chuyên gia tạo.
Ca giám khảo đánh sai được giữ ở phần những trường hợp làm thay đổi cách hiểu.

> The grader penalized the agent for doing the right thing simply because it didn’t brag about it in the summary.

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

### Bài báo CRMArena-Pro của Salesforce

Nguồn: [tài liệu gốc](https://arxiv.org/html/2505.18878v1).

Bài báo năm 2025 mô tả 19 loại nhiệm vụ, gồm kỹ năng nghiệp vụ, hội thoại nhiều lượt và xử lý thông tin mật.
Tăng hướng dẫn bảo mật có thể cải thiện nhận biết thông tin mật nhưng làm giảm khả năng hoàn thành việc.
Kết quả gắn với mô hình và cấu hình đã thử; phần những trường hợp làm thay đổi cách hiểu giữ số liệu theo loại tương tác.

> with significant performance drops in multi-turn settings to 35%.

Kiểm tra điều kiện thử và phạm vi của nguồn trước khi dùng kết quả cho bài toán hiện tại.

## Những trường hợp làm thay đổi cách hiểu

### Bộ chấm có thể đánh trượt việc agent đã làm đúng

Google Cloud báo AI giám khảo đánh trượt ba bài trong bộ 11 bài ban đầu, nhưng bản ghi công cụ cho thấy agent đã thực hiện đúng cả ba.
Trong một ca, agent đã tra trợ giúp cú pháp trước khi chạy lệnh nhưng không nhắc lại hành động đó trong câu trả lời.
Nếu điều kiện đạt là đã thực hiện một bước, cần kiểm bằng hành động ghi nhận được thay vì chỉ lời kể cuối.
Ca này được mô tả ở [bài học từ Developer plugin](#bài-học-từ-developer-plugin-của-google-cloud).

Bước tiếp theo là đưa cả trường hợp máy chấm sai vào bộ kiểm chứng hệ thống chấm.

### Một lượt và nhiều lượt có thể cho kết luận khác nhau

CRMArena-Pro báo khoảng 58% thành công ở thiết lập một lượt và khoảng 35% ở nhiều lượt trong nghiên cứu năm 2025.
Đó là kết quả theo cấu hình nghiên cứu, không phải điểm hiện tại của sản phẩm Salesforce.
Sự thay đổi này cho thấy cần chọn hình thức tương tác đại diện cho công việc thật.
Điều kiện và phạm vi được giữ ở [bài báo CRMArena-Pro](#bài-báo-crmarena-pro-của-salesforce).

Bước tiếp theo là xác định agent mẫu của dự án phải làm việc qua một lượt hay cả hội thoại.

### Tìm ra lời giải và ổn định qua nhiều lần thử là hai yêu cầu khác nhau

Tài liệu Anthropic phân biệt pass@k, tức thành công ít nhất một lần trong k lần thử, với pass^k, tức thành công trong tất cả k lần.
Ở một lần thử, hai cách đo trùng nhau; khi tăng số lần thử, chúng phản ánh hai mục tiêu khác nhau.
Một hệ thống cho người dùng dùng hằng ngày cần được xem xét thêm độ ổn định.
Phương pháp nằm ở [hướng dẫn đánh giá của Anthropic](#phương-pháp-đánh-giá-agent-của-anthropic).

Bước tiếp theo là chọn số lần lặp và cách báo biến động sau khi có agent mẫu.

## Nhận định sơ bộ cho bài toán của dự án

Những trường hợp đã đọc gợi ý nên định nghĩa thành công từ công việc cần giải quyết.
Ví dụ, agent báo đã hủy đơn cần được đối chiếu với trạng thái đơn hàng trong môi trường thử.
Với sản phẩm tự do như báo cáo nghiên cứu, cần hướng dẫn chấm rõ và người có chuyên môn kiểm chứng.

Nên xem riêng kết quả, quy trình, an toàn và thời gian cùng chi phí.
Một agent có thể làm đúng nhưng gọi công cụ quá nhiều hoặc vi phạm điều kiện nghiệp vụ.
Khi so phiên bản, cần ghi cả cấu hình mô hình, phần điều phối, công cụ và môi trường.

Nên kiểm độ tin cậy của hệ thống chấm bằng các ca người và máy cùng đánh giá.
Các điểm bất đồng là dữ liệu để kiểm lại hướng dẫn chấm, bằng chứng đầu vào hoặc chính bài thử.
Những ca lỗi vận hành có thể được thêm vào bộ kiểm thử cho các lần sửa sau.

Đây là nhận định bước đầu của lượt nghiên cứu, chưa phải phát hiện đã chuẩn hóa trong `rd/sources/` hoặc quyết định framework.
Đề xuất kiểm chứng là chọn một công việc, tạo bộ ca có kết quả xác minh được, chạy lặp rồi đối chiếu người chấm và máy chấm.

## Giới hạn và câu hỏi còn mở

Các nghiên cứu công khai không tự phản ánh toàn bộ quy trình đánh giá nội bộ.
GDPval có giới hạn đánh giá một lần, nên không đại diện đầy đủ cho agent tương tác nhiều lượt.
Genie là trợ lý hỏi đáp có truy xuất tài liệu; bài học chấm nội dung chưa bao phủ mọi agent thay đổi trạng thái.
Các kết quả mô hình trong nghiên cứu cũ không được dùng làm xếp hạng năng lực hiện tại.
Chưa có đủ bằng chứng để chốt ngưỡng phát hành, trọng số chung hoặc tần suất kiểm tra phù hợp cho dự án.

Cần chọn loại agent, người dùng kết quả và điều kiện thành công trước khi thiết kế thí nghiệm v0.1.

## Danh sách liên kết đã rà

Danh sách gồm trang đã đọc và đầu mối chỉ xuất hiện trong kết quả tìm kiếm.
Chỉ các nguồn ở phần tư liệu đã đọc mới được dùng làm bằng chứng nội dung.

- [Demystifying evals for AI agents](https://anthropic.com/engineering/demystifying-evals-for-ai-agents)
- [Start agent evals small: 20 tasks, trials, pass@k vs pass^k](https://learnaiengineering.dev/blog/start-agent-evals-small-pass-at-k-vs-pass-hat-k)
- [Evals for AI agents: start with twenty tasks, grade the outcome](https://vvek.io/blog/evals-for-ai-agents-start-with-twenty-tasks-grade-the-outcome)
- [TL;DR: Demystifying Evals for AI Agents (Anthropic, Jan 2026)](https://gist.github.com/pebeto/76c1e61120cb27445d53a00459db5fc8)
- [Demystifying Evals for AI Agents: A Refresher on Anthropic's Guide](https://www.youtube.com/watch?v=-mZL77QSDaI)
- [Anthropic's Agent Evaluation Guide: Did Your Agent Actually Get Better?](https://memexlab.ai/blog/anthropic-agent-evaluation-guide)
- [Deep dive - Anthropic: Demystifying evals for AI agents](https://ai-eval.org/deep-dive/anthropic-demystifying-evals-for-ai-agents)
- [Demystifying Evals For AI Agents - Anthropic | PDF | Artificial Intelligence](https://www.scribd.com/document/1035209122/Demystifying-Evals-for-AI-Agents-Anthropic)
- [Demystifying Evals for AI Agents - Kuma Blog | Study Notes](https://snowan.gitbook.io/study-notes/ai/ai-resources-1/evals/anthropic-demisfy-ai-evals)
- [Demystifying evals for AI agents](https://thakur-nandan.github.io/learning-stack/agents/essays/agent-evals)
- [Measuring the performance of our models on real-world tasks](https://openai.com/index/gdpval)
- [Introducing the SWE-Lancer benchmark](https://openai.com/index/swe-lancer/)
- [OpenAI Evals](https://evals.openai.com/gdpval/grading)
- [cdn.openai.com/pdf/d5eb7428-c4e9-4a33-bd86-86dd4bcf12ce/GDPval.pdf](https://cdn.openai.com/pdf/d5eb7428-c4e9-4a33-bd86-86dd4bcf12ce/GDPval.pdf)
- [cdn.openai.com/pdf/d5eb7428-c4e9-4a33-bd86-86dd4bcf12ce/GDPval.pdf](https://cdn.openai.com/pdf/d5eb7428-c4e9-4a33-bd86-86dd4bcf12ce/GDPval.pdf?utm=)
- [GDPval: Evaluating AI Model Performance on Real-World Economically Valuable Tasks](https://www.alphaxiv.org/abs/2510.04374)
- [OpenAI introduces SWE-Lancer: A Benchmark for Evaluating Model Performance on Real-World Freelance Software Engineering Work : r/machinelearningnews](https://www.reddit.com/r/machinelearningnews/comments/1is7472/openai_introduces_swelancer_a_benchmark_for/)
- [GDPval: Evaluating AI Model Performance on Real-World Economically Valuable Tasks](https://arxiv.org/html/2510.04374v1)
- [1Introduction](https://arxiv.org/html/2612.05127v2)
- [OpenAI GDPval Benchmark: Tasks, Grading, Scores and Limits](https://www.testmuai.com/learning-hub/gdpval/)
- [Evals](https://deepmind.google/research/evals/)
- [gbench/docs/evals/gaia2.md at main · google-deepmind/gbench](https://github.com/google-deepmind/gbench/blob/main/docs/evals/gaia2.md)
- [gbench/docs/evals/wildclawbench.md at main · google-deepmind/gbench](https://github.com/google-deepmind/gbench/blob/main/docs/evals/wildclawbench.md)
- [Evaluating Multimodal Interactive Agents](https://deepmind.google/blog/evaluating-multimodal-interactive-agents)
- [Piloting the world's first double-blind AI evaluations](https://deepmind.google/blog/piloting-the-worlds-first-double-blind-ai-evaluations/)
- [GitHub - google-deepmind/MultiVerse: MultiVerse: A Trustworthy Tool-Use Benchmark for Real-World Task Delegation under Harnesses](https://github.com/google-deepmind/MultiVerse)
- [arxiv.org/pdf/2503.03056](https://arxiv.org/pdf/2503.03056)
- [arxiv.org/pdf/2205.13274v1](https://arxiv.org/pdf/2205.13274v1)
- [Active Evaluation of General Agents: Problem Definition and Comparison of Baseline Algorithms](https://arxiv.org/pdf/2601.07651.pdf)
- [How to Evaluate AI Agents: Benchmark Design | Stanford CS329Z Lecture 12 with John Yang](https://www.youtube.com/watch?v=_iVIugwpiUI)
- [Magentic-One: A Generalist Multi-Agent System for Solving Complex Tasks - Microsoft Research](https://microsoft.com/research/publication/magentic-one-a-generalist-multi-agent-system-for-solving-complex-tasks)
- [Magentic-One's release made multi-agent orchestration an experiment with failure modes](https://rangoon.ai/insights/archive-microsoft-magentic-one-2024/)
- [Magentic-One: A Generalist Multi-Agent System for Solving Complex Tasks](https://www.microsoft.com/en-us/research/wp-content/uploads/2024/11/Magentic-One.pdf)
- [microsoft.com/en-us/research/wp-content/uploads/2024/11/MagenticOne.pdf](https://microsoft.com/en-us/research/wp-content/uploads/2024/11/MagenticOne.pdf)
- [Magentic-One: A Generalist Multi-Agent System for Solving Complex Tasks](https://www.microsoft.com/en-us/research/articles/magentic-one-a-generalist-multi-agent-system-for-solving-complex-tasks/)
- [Agent-Pex: Automated Evaluation and Testing of AI Agents](https://www.microsoft.com/en-us/research/project/agent-pex-automated-evaluation-and-testing-of-ai-agents/)
- [Systematic debugging for AI agents: Introducing the AgentRx framework](https://microsoft.com/en-us/research/blog/systematic-debugging-for-ai-agents-introducing-the-agentrx-framework)
- [Agentic Innovation - Microsoft Research: Publications](https://www.microsoft.com/en-us/research/group/agentic-innovation/publications/)
- [EAIR: Interaction Risks in Enterprise LLM Multi-Agent Systems](https://arxiv.org/pdf/2610.14800.pdf)
- [aclanthology.org/2026.findings-emnlp.598.pdf](https://aclanthology.org/2026.findings-emnlp.598.pdf)
- [Salesforce study finds LLM agents flunk CRM and confidentiality tests](https://www.theregister.com/software/2025/06/16/llm-agents-flunk-crm-and-confidentiality-tasks/465131)
- [arxiv.org/pdf/2505.18878](https://arxiv.org/pdf/2505.18878)
- [Salesforce’s CRMArena-Pro Study Shows Why CRM Agents Need Guardrails](https://sekin.in/salesforces-crmarena-pro-study-shows-why-crm-agents-need-guardrails)
- [CRMArena-Pro: Holistic Assessment of LLM Agents Across Diverse Business Scenarios and Interactions](https://arxiv.org/html/2505.18878v1)
- [What Its AI Agent “Flight Simulator” Really Tests](https://sekin.in/salesforces-flight-simulator-for-ai-agents-what-crmarena-pro-actually-tests)
- [What Its AI Agent “Flight Simulator” Tests](https://thefinancebase.com/salesforces-flight-simulator-for-ai-agents-what-crmarena-pro-tests-and-what-it-doesnt)
- [AI Agents for Sales: What They Actually Do Today](https://pf1.ai/blogs/ai-agents-for-sales)
- [Surprisingly enough, it seems some AI agents aren't quite up to scratch on some basic business tests](https://www.techradar.com/pro/surprisingly-enough-it-seems-some-ai-agents-arent-quite-up-to-scratch-on-some-basic-business-tests)
- [Evaluate LLM Agents for Enterprise Applications with CRMArena-Pro](https://www.salesforce.com/blog/crmarena-pro/)
- [Salesforce study warns against rushing LLMs into CRM workflows without guardrails - CIO](https://www.cio.com/article/4008228/salesforce-study-warns-against-rushing-llms-into-crm-workflows-without-guardrails.html)
- [SOP-Bench: Complex Industrial SOPs for Evaluating LLM Agents](https://cdn.amazon.science/e3/1a/949d59184301b0d57f205803e474/sop-bench-kdd-2026-june-camera-ready.pdf)
- [SOP-Bench: Complex Industrial SOPs for Evaluating LLM Agents](https://arxiv.org/html/2506.08119v2)
- [SOP-Bench/ARCHITECTURE.md at main · amazon-science/SOP-Bench](https://github.com/amazon-science/SOP-Bench/blob/main/ARCHITECTURE.md)
- [GitHub - amazon-science/EvoAudit](https://github.com/amazon-science/EvoAudit)
- [Comparative analysis of agent evaluation frameworks: Stability, detection, and discovery in enterprise analytics agents](https://www.amazon.science/publications/comparative-evaluation-of-agent-assessment-frameworks-stability-detection-and-discovery-in-enterprise-analytics-agents)
- [SOP-Bench: A new benchmark for evaluating AI agents on real business procedures](https://amazon.science/blog/sop-bench-a-new-benchmark-for-evaluating-ai-agents-on-real-business-procedures)
- [GitHub - amazon-science/SOP-Bench](https://github.com/amazon-science/SOP-Bench)
- [Amazon Science SOP Benchmark for AI Agents | Richard Goh posted on the topic](https://www.linkedin.com/posts/richardcygoh_sop-bench-a-new-benchmark-for-evaluating-activity-7498138743791587329-M2wO)
- [cdn.amazon.science/14/2d/6073280d468990dc8957dc777eb2/colm-2026-wab-camera-ready-baji-camera-ready.pdf](https://cdn.amazon.science/14/2d/6073280d468990dc8957dc777eb2/colm-2026-wab-camera-ready-baji-camera-ready.pdf)
- [cdn.amazon.science/66/3d/b0160acc4b50a66042f4796d1712/scipub-approval152129-48285715-dibench-systematically-generatin...](https://cdn.amazon.science/66/3d/b0160acc4b50a66042f4796d1712/scipub-approval152129-48285715-dibench-systematically-generating-indomain-data-intelligence-benchmarks-for-enterprise-agents.pdf)
- [How we built our multi-agent research system](https://anthropic.com/engineering/built-multi-agent-research-system)
- [How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)
- [How we built our multi-agent research system](https://web.archive.org/web/20261020174935/https:/www.anthropic.com/engineering/multi-agent-research-system)
- [AI Agent Engineering Series Extra: How Anthropic Built Its Multi-Agent Research System](https://nssa.io/tech/ai-agent-engineering-series-extra-multi-agent-research-system)
- [website/workflows/llm-as-judge-evaluation.md at main · agentpatterns-ai/website](https://github.com/agentpatterns-ai/website/blob/main/workflows/llm-as-judge-evaluation.md)
- [agentpatterns.ai/workflows/llm-as-judge-evaluation](https://agentpatterns.ai/workflows/llm-as-judge-evaluation)
- [Demystifying evals for AI agents](https://anthropic.com/research/demystifying-evals-for-ai-agents)
- [anthropic-blog-study/multi-agent-research-system/README_EN.md at main · PeterHiroshi/anthropic-blog-study](https://github.com/PeterHiroshi/anthropic-blog-study/blob/main/multi-agent-research-system/README_EN.md)
- [How we built our multi-agent research system - Anthropic](https://lqdev.me/responses/anthropic-how-we-built-multi-agent-system/)
- [knowledge_base_public/wiki/Anthropic-How-We-Built-Our-Multi-Agent-Research-System.md at main · weisberg/knowledge_base_public](https://github.com/weisberg/knowledge_base_public/blob/main/wiki/Anthropic-How-We-Built-Our-Multi-Agent-Research-System.md)
- [How Uber Evals 1 Million Agent Skill Invocations a Month](https://x.com/UberEng/status/2125008806249930999?lang=bg)
- [Genie: Uber’s Gen AI On-Call Copilot](https://uber.com/us/en/blog/genie-ubers-gen-ai-on-call-copilot)
- [How Uber Evaluates AI Agents at Production Scale | Arize Observe 2026](https://youtube.com/watch?v=vJh126DQzEc)
- [Uber: Enhanced Agentic RAG for On-Call Engineering Support - ZenML LLMOps Database](https://zenml.io/llmops-database/enhanced-agentic-rag-for-on-call-engineering-support)
- [Enhanced Agentic-RAG: What If Chatbots Could Deliver Near-Human Precision?](https://uber.com/us/en/blog/enhanced-agentic-rag)
- [How Uber Built a Genie to Answer Questions Correctly](https://blog.bytebytego.com/p/how-uber-built-a-genie-to-answer-051)
- [How Uber Tests Whether Agent Skills Improve Results](https://infoq.com/news/2026/12/uber-agent-skills)
- [AI Agent Evaluation Explained | Testing, LLM Judges, RAG, Tools & ...](https://www.youtube.com/watch?v=itfT514x8DM)
- [How Uber Secretly Scaled AI from 2 to 500+ Skills in 5 Months Without ...](https://medium.com/activated-thinker/how-uber-secretly-scaled-ai-from-2-to-500-skills-in-5-months-without-a-strategy-25ff894c0f9c)
- [How Uber is making evals the operating system for production AI agents with Arize](https://arize.com/customers/how-uber-is-making-evals-the-operating-system-for-production-ai-agents-with-arize)
- [Building the agentic future of recruiting: how we engineered LinkedIn's Hiring Assistant](https://www.linkedin.com/blog/engineering/ai/how-we-engineered-linkedins-hiring-assistant)
- [“Beyond Offline Evals: How I Designed an Evaluation Architecture to Measure AI Agent Quality in Production”](https://linkedin.com/pulse/beyond-offline-evals-how-i-designed-evaluation-architecture-namohar-m-toclf)
- [Building AI Agents Is Easy. Proving They're Reliable Is Hard.](https://linkedin.com/pulse/building-ai-agents-easy-proving-theyre-reliable-hard-haudakari-s35zc)
- [Hiring Assistant - shaped by customers, powered by AI innovation](https://linkedin.com/blog/engineering/hiring/hiring-assistant-shaped-by-customers-powered-by-ai-innovation)
- [an AI-powered agent that helps organizations find the right talent faster and smarter. From automating sourcing to personalized outreach, it streamlines the… | Dukwon Lee](https://www.linkedin.com/posts/dukwonlee_introducing-linkedin-hiring-assistant-an-activity-7369032127348207617-9ksx)
- [Evaluating Agentic AI at Scale: Linkedin's AI Evaluation Recipe](https://youtu.be/xc6oUcCO7ug?t=0)
- [AI agent evaluation: frameworks and metrics that go beyond the benchmarks](https://linkedin.com/pulse/ai-agent-evaluation-frameworks-metrics-go-beyond-benchmarks-algolia-targc)
- [Hierarchical Long-Term Semantic Memory for LinkedIn’s Hiring Agent](https://arxiv.org/html/2604.26197v2)
- [Semantic Search for AI Agents at Scale: Retrieval and Ranking for LinkedIn’s Hiring Assistant](https://linkedin.com/blog/engineering/ai/semantic-search-for-ai-agents-at-scale-retrieval-and-ranking-for-linkedins-hiring-assistant)
- [The LinkedIn Generative AI Application Tech Stack: Extending to Build AI Agents](https://linkedin.com/blog/engineering/generative-ai/the-linkedin-generative-ai-application-tech-stack-extending-to-build-ai-agents)
- [Evaluating Agents with ADK - Codelabs](https://codelabs.developers.google.com/adk-eval/instructions?hl=en)
- [Evaluating AI Agents on Google Cloud: Test Before Your Users Do](https://medium.com/@ameniselmi1925/evaluating-ai-agents-on-google-cloud-test-before-your-users-do-a883f04c400b)
- [Five lessons to help leaders move agents into production](https://cloud.google.com/transform/lessons-from-google-cloud-consulting-for-moving-agents-into-production)
- [Agent evaluation | Gemini platform](https://docs.cloud.google.com/gemini-enterprise-agent-platform/optimize/evaluation/agent-evaluation)
- [Evaluate your agents](https://docs.cloud.google.com/gemini-enterprise-agent-platform/optimize/evaluation/evaluate-agents)
- [How to Build Production AI Agents on Google Cloud | Marina Wyss](https://www.marinawyss.com/blog/production-ai-agents-google-cloud)
- [Agent Factory Recap: A Deep Dive into Agent Evaluation, Practical Tooling ...](https://cloud.google.com/blog/topics/developers-practitioners/agent-factory-recap-a-deep-dive-into-agent-evaluation-practical-tooling-and-multi-agent-systems)
- [From "Vibe Checks" to Continuous Evaluation: Engineering Reliable AI Agents](https://cloud.google.com/blog/topics/developers-practitioners/from-vibe-checks-to-continuous-evaluation-engineering-reliable-ai-agents)
- [Advanced ADK Evaluation with LLM-as-a-Judge Method | Google Codelabs](https://codelabs.developers.google.com/devsite/codelabs/advanced-adk-evaluation-with-llm-as-a-judge)
- [Four eval engineering lessons](https://cloud.google.com/blog/topics/developers-practitioners/four-eval-engineering-lessons)
- [www.anthropic.com/research/demystifying-evals-for-ai-agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)
- [openai.com/index/gdpval/](https://openai.com/index/gdpval/)
- [deepmind.google/blog/evaluating-multimodal-interactive-agents/](https://deepmind.google/blog/evaluating-multimodal-interactive-agents/)
- [www.amazon.science/blog/sop-bench-a-new-benchmark-for-evaluating-ai-agents-on-real-business-procedures](https://www.amazon.science/blog/sop-bench-a-new-benchmark-for-evaluating-ai-agents-on-real-business-procedures)
- [www.uber.com/us/en/blog/enhanced-agentic-rag/](https://www.uber.com/us/en/blog/enhanced-agentic-rag/)
- [www.linkedin.com/blog/engineering/hiring/hiring-assistant-shaped-by-customers-powered-by-ai-innovation](https://www.linkedin.com/blog/engineering/hiring/hiring-assistant-shaped-by-customers-powered-by-ai-innovation)

Khi mở lại lượt nghiên cứu, bắt đầu từ tài liệu gốc và đối chiếu với điều kiện của công việc cần thử.
