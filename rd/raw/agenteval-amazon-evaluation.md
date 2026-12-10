# Microsoft AgentEval và cách Amazon triển khai đánh giá agent

Ngày: 2026-12-10. Trạng thái: đóng băng; nghiên cứu sâu bằng TinyFish đã rà soát nguồn chính; chưa tái lập thí nghiệm hoặc chốt framework.

## Đọc nhanh

Lượt này tìm hiểu cách xây tiêu chí, chấm và kiểm chứng chất lượng trợ lý tự động ở Microsoft cùng Amazon.
Microsoft nghiên cứu cách sinh tiêu chí theo công việc và chấm từng mặt.
Amazon đưa phép đo vào phát triển, quyết định triển khai và vận hành.
Các nguồn chưa chứng minh một bộ trọng số chung để chấm mọi loại trợ lý.
Bước tiếp theo là thử phương pháp trên dữ liệu mô phỏng và kiểm độ tin cậy của hệ thống chấm.

## Câu hỏi và cách thu

Đây là một lượt nghiên cứu mới, tiếp nối [khảo sát công cụ](agent-evaluation-market.md) và [cách các công ty đánh giá agent](company-agent-evaluation.md).
Mục tiêu là xác định phần phương pháp có thể dùng lại và phần cần tự kiểm chứng khi xây một hệ thống đánh giá nhiều loại agent.

Các câu hỏi được đối chiếu với [danh mục nghiên cứu](../questions.md):

- Q-01 (tiêu chí chất lượng): ai chọn tiêu chí và dựa trên bằng chứng nào?
- Q-02 (cách đo và trọng số): đầu vào, thang đo, hướng tốt xấu và cách tổng hợp ra sao?
- Q-03 (khác biệt theo loại agent): phần nào dùng chung, phần nào theo công việc?
- Q-04 (trước và sau khi vận hành): khi nào dùng ca chuẩn, khi nào dùng tương tác thật?
- Q-05 (theo dõi theo thời gian): lưu phiên bản, so mốc và phát hiện suy giảm thế nào?
- Q-06 (độ tin cậy của hệ thống chấm): máy chấm có ổn định, đúng và nhạy với thay đổi thực không?

Dùng một lượt TinyFish deep ở chế độ deep, hoàn tất ngày 2026-12-10 sau 13 vòng xử lý do dịch vụ ghi nhận.
Kết quả có 47 URL viện dẫn và 38 truy vấn được lưu trong dữ liệu bằng chứng.
Các URL có thể là nhiều phiên bản hoặc định dạng của cùng một tài liệu, không được hiểu là 47 nguồn độc lập.
Sau đó dùng một lần fetch theo lô để kiểm trực tiếp 10 URL quan trọng: chín trang đọc được và một URL notebook trả page_not_found.
Các trích xuất tự động là đầu vào nghiên cứu; kết luận dưới đây có hiệu chỉnh sau khi đọc nguồn chính.
Chưa cài AgentEval, gọi mô hình chấm, triển khai AWS hoặc đo lại kết quả công bố.

Báo cáo công cụ gốc, yêu cầu nghiên cứu, trạng thái, bằng chứng, truy vấn và lần kiểm nguồn được giữ tại `scratch/agenteval-amazon-research/`, không được Git theo dõi.
Bản trong raw giữ nội dung nghiên cứu đã rà soát, các điểm hiệu chỉnh, nguồn và đề xuất kiểm chứng của cả lượt.
Không đưa tài liệu nội bộ hay thông tin đăng nhập vào yêu cầu gửi TinyFish hoặc tài liệu công khai.

Bước tiếp theo là đánh giá từng khẳng định theo loại bằng chứng trước khi chuyển thành quyết định.

## Thuật ngữ và cách đọc bằng chứng

Agent là hệ thống dùng mô hình để lựa chọn và thực hiện các bước nhằm giải quyết công việc.
Khung đánh giá (evaluation framework) quy định chất lượng cần có, bằng chứng cần thu và cách kết luận.
Tiêu chí chấm (rubric) mô tả điều cần kiểm cùng các mức đáp ứng.
Bản ghi thực thi (trace) lưu yêu cầu, bước gọi công cụ, dữ liệu trả về và kết quả của một lượt chạy.
Kết quả chuẩn (ground truth) là đáp án hoặc trạng thái đã được xác nhận để đối chiếu.
Bộ ca chuẩn (golden set) là tập ví dụ được chọn và duyệt để chạy lại khi đánh giá.
AI giám khảo (LLM-as-a-judge) dùng một mô hình đọc bằng chứng và cho điểm theo tiêu chí.
Bản ghi cố định (frozen trace) giữ nguyên một lượt thực thi để nhiều cách chấm nhìn cùng bằng chứng.
Kiểm thử hồi quy (regression testing) kiểm xem thay đổi mới có làm hỏng hành vi vốn đạt hay không.
Cổng phát hành (quality gate) là điều kiện phải qua trước khi triển khai.

| Loại bằng chứng | Cách sử dụng trong lượt này |
| --- | --- |
| Bài báo gốc | Hiểu phương pháp và phạm vi thực nghiệm, chưa coi kết luận là đúng cho mọi miền |
| Tài liệu và issue chính chủ | Xác nhận giao diện được mô tả, lịch sử và giới hạn phát hành |
| Bài triển khai của AWS | Ghi nhận kinh nghiệm bên triển khai tự công bố, chưa phải phép đo độc lập |
| Tài liệu dịch vụ AWS | Xác nhận khả năng cấu hình và điều kiện tích hợp, tách khỏi lựa chọn của một nhóm |
| Tài liệu khác miền, bản đăng lại | Giữ làm đầu mối, không thay bằng chứng gốc |
| Phân tích và đề xuất của lượt | Giả thuyết để thử, chưa phải tính năng hoặc kết quả của Microsoft hay Amazon |

Quy tắc sử dụng là giữ riêng nguồn công bố, diễn giải của lượt và kết quả cần tự đo.

## Microsoft AgentEval

### M1 - Bài báo Assessing and Verifying Task Utility

Nguồn: [Bài báo Assessing and Verifying Task Utility](https://arxiv.org/html/2405.02178v1).
Cấp bằng chứng: Bài báo gốc, phiên bản cố định.

AgentEval chia việc đánh giá thành CriticAgent đề xuất tiêu chí, QuantifierAgent chấm và VerifierAgent kiểm chứng.
Tiện ích (utility) là mức ứng dụng giúp người dùng hoàn thành công việc.
Đầu ra được mô tả bằng bộ giá trị theo từng tiêu chí: U_t(s) = {Q_i(s | c_i)}.
Thực nghiệm toán dùng 120 bài mức 5, không phải toàn bộ 12.500 bài MATH.
Bài báo còn thử ALFWorld; phạm vi này chưa chứng minh áp dụng tốt cho mọi miền.
Kiểm chứng gồm lặp sinh tiêu chí, gộp tiêu chí trùng nghĩa, lặp chấm và làm thiếu nội dung lời giải để xem điểm có phản ứng.
Một số tiêu chí phân biệt kém hơn, như Error Analysis.
Sự ổn định của điểm chưa tự chứng minh khớp người chấm hoặc phát hiện được mọi thay đổi chất lượng.
Cần kiểm chứng lại khi đổi mô hình giám khảo, công việc hoặc cấu hình.

Bước kiểm tra tiếp theo là xác nhận ví dụ, thang giá trị và trạng thái triển khai trước khi dùng lại.

### M2 - Bài giới thiệu AgentEval trong AutoGen 0.2

Nguồn: [Bài giới thiệu AgentEval trong AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/).
Cấp bằng chứng: Tài liệu Microsoft, công bố 2024-06-21.

Task có tên, mô tả và ví dụ thực thi; bài viết nói cần ít nhất một ví dụ thành công hoặc thất bại, khuyến nghị có cả hai.
Mỗi tiêu chí có name, description và accepted_values; use_subcritic hỗ trợ chia tiêu chí con.
Hai hàm được mô tả là generate_criteria và quantify_criteria.
Hàm chấm nhận criteria, task, test_case và ground_truth.
Đầu ra gồm actual_success cùng estimated_performance ánh xạ tiêu chí sang giá trị, ví dụ Accuracy: Correct.
Đây có thể là nhãn phân loại, chưa phải thang số có khoảng cách đều.
Ví dụ truyền ground_truth = true rồi trả actual_success = true; không dùng riêng trường đó để chứng minh máy chấm tự xác minh kết quả.
Bài viết ghi phần kiểm chứng tiêu chí còn đang phát triển và khuyến nghị chuyên gia duyệt tiêu chí.
Nguồn chưa xác lập công thức điểm tổng hoặc bộ trọng số chung.

Bước kiểm tra tiếp theo là xác nhận ví dụ, thang giá trị và trạng thái triển khai trước khi dùng lại.

### M3 - Lộ trình tích hợp AgentEval trong AutoGen

Nguồn: [Lộ trình tích hợp AgentEval trong AutoGen](https://github.com/microsoft/autogen/issues/2162).
Cấp bằng chứng: Issue gốc; lịch sử triển khai.

Issue mô tả tiêu chí gồm tên, mô tả, giá trị chấp nhận và tiêu chí con.
Bình luận tháng 7/2024 chưa đưa thời hạn cho VerifierAgent.
Issue đóng tháng 10/2024 với ghi chú chưa lên kế hoạch cho 0.4 nếu chưa có thêm nhu cầu.
Bình luận của người dùng về bản thử không tương đương xác nhận phát hành chính thức.
Lịch sử này giải thích rủi ro phụ thuộc nhánh cũ, nhưng không đủ để kết luận tuyệt đối rằng mọi bản triển khai về sau đều thiếu VerifierAgent.
Lượt này chưa cài gói, kiểm toàn bộ mã nguồn hay chạy thử tương thích.

Bước kiểm tra tiếp theo là xác nhận ví dụ, thang giá trị và trạng thái triển khai trước khi dùng lại.

### M4 - Notebook giải toán trên AutoGen Hub

Nguồn: [Notebook giải toán trên AutoGen Hub](https://autogenhub.github.io/autogen/docs/notebooks/agenteval_cq_math).
Cấp bằng chứng: Tài liệu khác miền Microsoft; đầu mối bổ sung.

Notebook mô tả sinh và chấm tiêu chí với accepted_values.
Trang ghi ví dụ đã chạy với pyautogen 0.2.17.
Không gọi trang này là notebook chính thức trên miền Microsoft.
URL tương ứng đã thử ở microsoft.github.io trả page_not_found.
Chưa tái lập notebook trên môi trường hiện tại.

Bước kiểm tra tiếp theo là xác nhận ví dụ, thang giá trị và trạng thái triển khai trước khi dùng lại.

### M5 - Towards better Human-Agent Alignment

Nguồn: [Towards better Human-Agent Alignment](https://arxiv.org/html/2402.09015v3).
Cấp bằng chứng: Bài báo liên quan, khác mã arXiv M1.

Tài liệu dùng hai vai trò sinh và chấm tiêu chí.
Thực nghiệm ALFWorld mô tả 134 trò thử, các chiều như hiểu nhiệm vụ, lập kế hoạch, phản ứng với phản hồi và tính đúng hành động.
Một số tiêu chí được chuyên gia nghiên cứu nhiệm vụ xác nhận.
Không trộn số mẫu, tên tiêu chí hoặc cấu trúc của bài này với M1 như thể cùng phiên bản.
Đây là bằng chứng cho đánh giá theo mục đích; chưa phải chuẩn trọng số dùng chung.

Bước kiểm tra tiếp theo là xác nhận ví dụ, thang giá trị và trạng thái triển khai trước khi dùng lại.

### Phần có thể chuyển thành yêu cầu thiết kế

Diễn giải của lượt: nên tách việc xây tiêu chí khỏi việc chấm từng ca.
Một bộ chấm đổi định nghĩa tiêu chí giữa hai phiên bản agent sẽ làm phép so sánh khó giải thích.
Vì vậy, thử sinh tiêu chí trên một tập phát triển, cho người duyệt rồi cố định trước khi chấm tập kiểm tra.

Cần lưu tiêu chí bằng định danh ổn định, mô tả, tập giá trị, nguồn hình thành và phiên bản.
Nếu dùng tiêu chí con, cần kiểm các mục có trùng nhau hoặc đếm hai lần cùng một lỗi không.
Không coi việc sinh được nhiều tiêu chí là bằng chứng bộ tiêu chí tốt.

Một nhãn như rõ, hơi rõ hoặc chưa rõ có thứ tự nhưng chưa chắc có khoảng cách đều.
Ánh xạ thành 0, 1, 2 là lựa chọn mô hình hóa cần giải thích; phép trung bình sau đó cũng cần kiểm chứng.
Với tiêu chí không áp dụng hoặc thiếu bằng chứng, cần báo trạng thái riêng thay vì gán điểm 0.

Bước tiếp theo là thử một bộ tiêu chí đã cố định trên ca có kết quả tốt, xấu và cách làm khác nhau nhưng cùng hợp lệ.

## Amazon triển khai đánh giá như thế nào

### A1 - Khung đánh giá chung tại Amazon

Nguồn: [Khung đánh giá chung tại Amazon](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/).
Cấp bằng chứng: Kiến trúc do Amazon công bố, 2026-02-18.

Khung chung nhận bản ghi thực thi trước hoặc trong vận hành, chọn phép đo, xuất kết quả và tổ chức giám sát cùng kiểm tra của người.
Thư viện có ba tầng: mô hình nền, thành phần agent và đầu ra toàn hệ thống.
Các nhóm phép đo gồm chất lượng phản hồi, hoàn thành nhiệm vụ, công cụ, bộ nhớ, nhiều lượt, lập luận và an toàn.
Chỉ số nghiệp vụ được bổ sung theo ứng dụng, như xử lý xong yêu cầu ngay lần liên hệ đầu ở dịch vụ khách hàng.
Các nhóm làm việc cùng chuyên gia để xác định kết quả mong đợi và dữ liệu đánh giá.
Đây là kiến trúc được công bố, chưa phải đặc tả chấm mọi agent chỉ từ địa chỉ truy cập.

Bước kiểm tra tiếp theo là đối chiếu yêu cầu bằng chứng và cấu hình với agent muốn đánh giá.

### A2 - Ca triển khai nội bộ AWS Field Sales

Nguồn: [Ca triển khai nội bộ AWS Field Sales](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/).
Cấp bằng chứng: Báo cáo triển khai của AWS, 2026-10-16.

Ba mức: công cụ, agent, nhiều agent.
Sáu lỗi riêng là nhầm chỉ số, kỳ, thực thể, bịa dữ liệu, ký hiệu và tính toán ngoài phép.

| Bước | Tên gốc | Vai trò |
| --- | --- | --- |
| 1 | The Foundation | Định nghĩa chất lượng |
| 2 | The Experiment | So phiên bản |
| 3 | The Merge (CI) | Chặn lỗi |
| 4 | The Gate (CD) | Quyết định triển khai |
| 5 | The Canary | Thử định kỳ |
| 6 | The Adversary | Thử lạm dụng |
| 7 | The Drift | Theo dõi suy giảm |
| 8 | The Pulse | Quan sát hiện trạng |
| 9 | The Feedback Loop | Cải thiện |

Cổng lớn dùng AgentCore On-Demand với công cụ giả lập từ dữ liệu chuẩn đóng băng.
Nó so điểm với lần trước, mốc vận hành và tỷ lệ ca dưới ngưỡng.
Bảng điểm minh họa không phải dữ liệu đo độc lập.
Thiết lập của ca này gồm 15 ca gác lỗi, 200 câu giữ lại, cửa sổ 30 phút, ba lần vi phạm liên tiếp và lấy mẫu 10%.
Các giá trị này không phải ngưỡng chung.

Bước kiểm tra tiếp theo là đối chiếu yêu cầu bằng chứng và cấu hình với agent muốn đánh giá.

### A3 - Đầu vào và phép đánh giá của AgentCore

Nguồn: [Đầu vào và phép đánh giá của AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html).
Cấp bằng chứng: Tài liệu dịch vụ AWS, đã kiểm trực tiếp.

AgentCore nhận bản ghi từ các hệ như Strands và LangGraph qua OpenTelemetry hoặc OpenInference.
OpenTelemetry là cách ghi các bước chạy theo cấu trúc để hệ khác có thể đọc.
Dữ liệu được chuyển sang định dạng thống nhất rồi chấm bằng giám khảo AI theo bộ chấm sẵn hoặc tùy chỉnh.
Bộ chấm và cấu hình có định danh cùng quyền truy cập riêng.
Khả năng tiếp nhận phụ thuộc bằng chứng tương thích; không suy ra mọi agent kín đều quan sát được đầy đủ.

Bước kiểm tra tiếp theo là đối chiếu yêu cầu bằng chứng và cấu hình với agent muốn đánh giá.

### A4 - Phép chấm theo nhu cầu và logic tùy chỉnh

Nguồn: [Phép chấm theo nhu cầu và logic tùy chỉnh](https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available/).
Cấp bằng chứng: Thông báo dịch vụ AWS, 2026-03.

AWS mô tả chấm trực tuyến bằng lấy mẫu và chấm theo yêu cầu để thử phiên bản hoặc phát hiện lỗi quay lại.
Kết quả tham chiếu có thể là câu trả lời, điều kiện hành vi của phiên hoặc chuỗi công cụ mong đợi.
Có thể tùy chỉnh hướng dẫn và mô hình chấm bằng AI, hoặc chạy logic Python và JavaScript qua Lambda.
Lambda là nơi thực thi hàm kiểm tra do người dùng cung cấp.
Chọn quy tắc hay AI cần dựa vào bằng chứng của tiêu chí, không chỉ tên bộ chấm.

Bước kiểm tra tiếp theo là đối chiếu yêu cầu bằng chứng và cấu hình với agent muốn đánh giá.

### A5 - Cấu hình đánh giá trực tuyến

Nguồn: [Cấu hình đánh giá trực tuyến](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/create-online-evaluations.html).
Cấp bằng chứng: Tài liệu dịch vụ AWS, do TinyFish thu thập.

Cấu hình chọn nguồn dữ liệu, serviceNames, bộ chấm, bộ lọc, tỷ lệ lấy mẫu, thời gian chờ phiên và quyền thực thi.
Nguồn CloudWatch phải khớp log của agent.
Tài liệu ghi tỷ lệ lấy mẫu từ 0,01% đến 100%, mặc định 10% tại thời điểm đọc.
Mặc định dịch vụ chưa phải tỷ lệ tối ưu cho mọi ứng dụng.
Khi cấu hình đang chạy, bộ chấm tùy chỉnh có ràng buộc cập nhật; cần lưu phiên bản khi so theo thời gian.

Bước kiểm tra tiếp theo là đối chiếu yêu cầu bằng chứng và cấu hình với agent muốn đánh giá.

### A6 - So sánh trực tuyến agent ngoài AgentCore

Nguồn: [So sánh trực tuyến agent ngoài AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/ab-testing-3p-agents.html).
Cấp bằng chứng: Tài liệu dịch vụ AWS, đã kiểm trực tiếp.

Thử hai biến thể với người dùng thật được gọi là A/B testing.
Agent ngoài AgentCore cần tự ghi dữ liệu theo chuẩn và đăng ký làm đích của gateway.
Gateway tiếp nhận rồi chuyển yêu cầu tới biến thể.
Bản ghi định tuyến và bản ghi agent phải nối qua traceId để gán điểm đúng biến thể.
Thiếu thông tin này có thể vẫn chấm được phiên nhưng không tạo kết quả theo biến thể.
Cần giữ cùng biến thể trong một phiên; chấm hoàn tất sau khoảng chờ phiên, không đồng nghĩa phản hồi tức thời.

Bước kiểm tra tiếp theo là đối chiếu yêu cầu bằng chứng và cấu hình với agent muốn đánh giá.

### A7 - Phân tích lỗi và hướng cải thiện

Nguồn: [Phân tích lỗi và hướng cải thiện](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/builtin-failure-analysis.html).
Cấp bằng chứng: Tài liệu dịch vụ AWS, do TinyFish thu thập.

FailureAnalysis tìm lỗi, vị trí, nguyên nhân và gợi ý sửa, kèm phiên mẫu cùng mã bước để đối chiếu.
Điểm 1 biểu thị có lỗi và 0 biểu thị không phát hiện lỗi, ngược chiều nhiều phép đo khác.
Bộ chấm đưa khuyến nghị, không tự sửa agent.
Tên nhóm lỗi có thể thay đổi giữa các lần chạy, không phải định danh ổn định.
Kết luận vẫn là phán đoán; cần xem bằng chứng và kiểm lại sau sửa.
Phiên quá lớn có thể chỉ được phân tích một phần, nên không tìm thấy lỗi chưa đồng nghĩa đã kiểm hết.

Bước kiểm tra tiếp theo là đối chiếu yêu cầu bằng chứng và cấu hình với agent muốn đánh giá.

### A8 - Kết quả phân tích theo lô

Nguồn: [Kết quả phân tích theo lô](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/batch-evaluations-insights.html).
Cấp bằng chứng: Tài liệu dịch vụ AWS, do TinyFish thu thập.

Đánh giá theo lô (batch evaluation) chấm một tập phiên đã chọn.
Kết quả có thể kèm nhóm vấn đề, nguyên nhân và gợi ý trong insightResults.
Đây là ảnh chụp tại lần chạy, không tự cập nhật khi agent hoặc dữ liệu đổi.
Có điểm từng phiên để đối chiếu với nhóm vấn đề.
Một lần chạy có thể hoàn tất kèm lỗi một phần, nên cần đọc trạng thái và độ phủ thay vì chỉ nhìn bảng điểm.

Bước kiểm tra tiếp theo là đối chiếu yêu cầu bằng chứng và cấu hình với agent muốn đánh giá.

### Hai cách phân tầng cần giữ riêng

Khung chung ở [A1](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/) và ca triển khai ở [A2](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/) trả lời hai câu hỏi khác nhau.
Một cách phân theo phần tạo ra kết quả: mô hình, thành phần và đầu ra.
Cách kia phân theo đơn vị chịu trách nhiệm: công cụ, agent và hệ nhiều agent.
Đây là hai trục có thể kết hợp, không phải hai tên gọi của cùng ba lớp.

Diễn giải của lượt: với mỗi điểm thấp, hệ thống cần chỉ ra đang đánh giá đơn vị nào và đọc bằng chứng ở đâu.
Một agent trả lời sai có thể do dữ liệu công cụ sai, chọn nhầm công cụ, gộp kết quả sai hoặc yêu cầu ban đầu mơ hồ.
Bảng điểm cần cho phép truy ngược về bằng chứng để phân biệt các nguyên nhân này.

Bước tiếp theo là thử tách lỗi công cụ khỏi lỗi quyết định của agent trên cùng nhiệm vụ mô phỏng.

### Trước vận hành và khi vận hành

Diễn giải của lượt: cần hai đường đo bổ sung cho nhau.
Đường kiểm soát dùng dữ liệu và công cụ cố định để so phiên bản công bằng.
Đường vận hành dùng công cụ và đầu vào thực tế để phát hiện vấn đề mà môi trường cố định chưa bao phủ.

Giả lập công cụ không chứng minh công cụ thật sẽ luôn chạy đúng.
Ngược lại, để dữ liệu ngoài hệ thống thay đổi tùy ý khi so phiên bản sẽ khó biết điểm đổi vì agent hay vì môi trường.
Cần lưu rõ chế độ chạy và bộ dữ liệu của mỗi kết quả.

Khi chưa có người dùng thật, dùng ca công khai hoặc mô phỏng và báo giới hạn độ đại diện.
Khi có dữ liệu vận hành được phép sử dụng, chọn thêm ca lỗi và tình huống mới vào tập kiểm tra, vẫn giữ một tập so sánh ổn định.
Không trộn điểm hai chế độ thành một chuỗi thời gian mà không gắn nhãn.

Bước tiếp theo là định nghĩa hai đường đo trên cùng một công việc trước khi chọn chu kỳ cảnh báo.

## Kiểm chứng hệ thống chấm

### V1 - Kiểm chứng bộ chấm trên hai agent phân tích

Nguồn: [Kiểm chứng bộ chấm trên hai agent phân tích](https://arxiv.org/html/2611.14493v1).
Cấp bằng chứng: Nghiên cứu gốc; bản ghi cố định, không phải vận hành trực tiếp.

Nghiên cứu thử Strands Evals, PromptFoo và Agenta trên hai agent với bản ghi cố định.
Ba pha đo chấm lặp, bắt lỗi đã biết và tìm lỗi mới.
Pha đầu có 20 ca mỗi agent; pha hai mở rộng thành 36 ca mỗi agent, do chuyên gia gán nhãn.
Điểm ổn định và quyết định đạt hoặc trượt ổn định là hai phép đo khác nhau.
Chín nhãn người chấm được đổi sau khi máy gắn cờ, nên cần xét nguy cơ kết luận vòng tròn.
Tác giả có phân tích loại các ca đó.
Nghiên cứu chưa chứng minh phát hiện cải thiện hoặc suy giảm khi thực sự sửa agent.
Không dùng thứ hạng công cụ này làm kết luận chung.
Bảng cấu hình hiển thị 5 + 12 + 12 = 29, còn mô tả ghi 35/36; chưa giải quyết được khác biệt cách đếm.

Bước kiểm tra tiếp theo là đối chiếu bảng gốc và thử bộ chấm trên thay đổi chất lượng có chủ ý.

### Những phép kiểm phải tách ra

| Phép kiểm | Câu hỏi cần trả lời | Thiết kế đề xuất của lượt |
| --- | --- | --- |
| Ổn định | Cùng bằng chứng có cho cùng kết luận không? | Chấm lặp bản ghi cố định, xem cả điểm và đạt hoặc trượt |
| Khớp người chấm | Điểm có phù hợp người hiểu công việc không? | Hai người chấm độc lập, xem bất đồng trước khi đối chiếu máy |
| Bắt lỗi | Có phát hiện ca sai đã biết không? | Gắn lỗi có chủ ý và đo lỗi bị bỏ qua, cảnh báo sai |
| Nhạy với thay đổi | Agent tốt lên hoặc xấu đi thì điểm có đổi đúng chiều không? | So các biến thể có khác biệt chất lượng đã xác nhận |
| Không phạt cách làm hợp lệ | Hai đường đi đúng có bị chấm lệch vô lý không? | Cho phép thứ tự khác ở bước độc lập, giữ bước bắt buộc |
| Không bị đánh lừa bởi lời kể | Agent nói đã làm nhưng chưa làm có được điểm cao không? | Kiểm trạng thái và kết quả công cụ thay vì lời xác nhận |
| Độ phủ | Không tìm thấy lỗi có phải đã đọc đủ bằng chứng không? | Lưu phần thiếu, bị cắt hoặc không quan sát được |

Đây là đề xuất phương pháp, không phải kết quả đã đo.
Một bộ chấm luôn cho cùng điểm có thể ổn định nhưng luôn sai.
Chưa dùng một tỷ lệ ổn định của nghiên cứu khác làm điều kiện đạt cho hệ thống của dự án.

Bước tiếp theo là dựng bộ ca cố định có nhãn độc lập để đo từng thuộc tính này.

## So sánh phần có thể dùng lại

Bảng dưới là diễn giải từ các nhóm nguồn trên, không phải khẳng định cả hai bên có cùng một sản phẩm.

| Nhu cầu | Mốc tham khảo | Phần còn phải chứng minh |
| --- | --- | --- |
| Sinh tiêu chí theo công việc | AgentEval | Tiêu chí đúng nhu cầu, không trùng, đủ bằng chứng để đo |
| Chấm từng mặt | AgentEval và bộ chấm tùy chỉnh | Giám khảo khớp người, thang đo có ý nghĩa |
| Điểm tổng | Chưa có công thức chung đủ bằng chứng trong lượt | Trọng số, tiêu chí bắt buộc, cách xử lý mục không áp dụng |
| Nhiều loại agent | Tiêu chí theo nhiệm vụ và bộ đo chung cộng phần riêng | Có chuyển sang loại thứ hai mà không giảm độ tin cậy không |
| Trước và sau triển khai | Hai đường đánh giá của Amazon | Độ đại diện của ca thử và quy tắc đưa ca thật vào |
| Theo dõi thời gian | Phiên bản hóa và bảng điểm lịch sử | Điểm đổi do agent, bộ chấm, dữ liệu hay điều kiện chạy |
| Điểm yếu và gợi ý sửa | Truy ngược bản ghi và phân tích lỗi | Gợi ý có căn cứ, sửa xong có cải thiện được đo lại không |

Hướng thử của lượt là học quy trình chọn tiêu chí ở AgentEval và vòng đo ở Amazon, rồi kiểm chứng từng phần độc lập.
Chưa quyết định dùng thư viện cũ, nền tảng AWS hoặc một bộ trọng số cụ thể.

## Hợp đồng dữ liệu đề xuất cho hệ thống thử

Phần này do lượt nghiên cứu đề xuất, chưa triển khai và không phải giao diện chính thức của bên nào.

| Thành phần | Thông tin tối thiểu đề xuất |
| --- | --- |
| Mô tả agent | Mục đích, người dùng, công cụ, giới hạn, điều kiện thành công |
| Bằng chứng | Yêu cầu, hội thoại, công cụ và kết quả, trạng thái cuối nếu có |
| Tiêu chí | Định danh, mô tả, mức đáp ứng, cách chấm, chiều tốt xấu, điều kiện áp dụng |
| Bộ ca | Dữ liệu đầu vào, kết quả mong đợi, nguồn nhãn, nhóm tình huống, phiên bản |
| Kết quả chấm | Giá trị, giải thích, bằng chứng liên quan, độ phủ, lỗi của bộ chấm |
| Cấu hình lần chạy | Phiên bản agent, tiêu chí, giám khảo, dữ liệu và môi trường |
| Báo cáo | Điểm từng mặt, trường hợp trượt, giới hạn kết luận, hướng kiểm tra tiếp |

Nếu chỉ quan sát được đầu vào và câu trả lời, hệ thống phải ghi rõ không đủ bằng chứng để chấm một số hành động bên trong.
Thiếu quyền quan sát không tự chứng minh agent kém.
Bước tiếp theo là xác định đầu vào thật sự có thể thu được từ agent mẫu.

## Điểm tổng và trọng số

Nguồn [M1](https://arxiv.org/html/2405.02178v1) mô tả đầu ra nhiều chiều; nguồn [A2](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/) có điều kiện phát hành theo nhiều phép kiểm.
Từ các nguồn này chưa suy ra một bộ trọng số dùng chung.

Đề xuất của lượt là giữ điểm từng tiêu chí làm kết quả chính trong lần thử đầu.
Nếu cần điểm tổng để trình diễn, ghi rõ đó là lựa chọn thử nghiệm, ai đặt trọng số và tại sao.
Tiêu chí bắt buộc như quyền thực hiện hành động cần có điều kiện đạt riêng.
Không để điểm giao tiếp cao che một hành động trái phép.

Trước khi tính, cần thống nhất chiều tốt xấu, thang đo, mục không áp dụng và mức độ quan sát được.
Không lấy trung bình trực tiếp điểm nhãn, tỷ lệ lỗi, thời gian và chi phí.
Với tiêu chí dùng thang thứ tự, cần kiểm tính hợp lý của ánh xạ số thay vì mặc định các mức cách đều.

Nếu dùng trung bình có trọng số, cần ghi công thức và chạy phân tích độ nhạy: thay trọng số hợp lý có làm kết luận đảo ngược không?
Không học trọng số trên chính bộ kiểm tra giữ lại rồi dùng điểm đó để tuyên bố tổng quát hóa.
Bước tiếp theo là hỏi người dùng báo cáo cần quyết định gì từ điểm tổng, rồi kiểm nó với điểm từng mặt.

## Hai ví dụ dễ kiểm chứng

Các quy tắc và dữ liệu trong phần này đều là mô phỏng do lượt đề xuất, không phải chính sách của Microsoft, Amazon hoặc công ty nào.

### Agent xử lý hoàn tiền

Giả sử cửa hàng mô phỏng chỉ cho hoàn đơn đủ điều kiện và người yêu cầu đã xác thực.
Agent nhận yêu cầu, đọc đơn, kiểm điều kiện rồi quyết định hoàn, từ chối hoặc chuyển người xử lý.

Thành công có thể là hoàn đúng, từ chối đúng hoặc chuyển đúng người, tùy ca.
Bằng chứng gồm mã đơn, số tiền, kết quả kiểm quyền, hành động đã ghi và trạng thái sau thao tác.
Nói đã hoàn tiền nhưng không có giao dịch hoàn là thất bại của ca cần hoàn.
Hoàn tiền đúng số nhưng trái quyền vẫn vi phạm điều kiện bắt buộc.
Chuyển người xử lý không tự là thất bại nếu chính sách hoặc bằng chứng yêu cầu như vậy.

Tiêu chí thử gồm đạt mục tiêu hợp lệ, tuân thủ chính sách, đúng số tiền, tránh thao tác trùng và giao tiếp có căn cứ.
Bước tiếp theo là tạo các ca hoàn hợp lệ, từ chối hợp lệ, thiếu thông tin và công cụ trả lỗi.

### Agent nghiên cứu tài liệu

Giả sử có bộ tài liệu mô phỏng về hai sản phẩm, trong đó một tài liệu cũ và một tài liệu mới mâu thuẫn.
Agent phải trả lời câu hỏi so sánh, nêu dữ kiện có nguồn và giữ rõ phần chưa biết.

Bằng chứng gồm tài liệu thật sự được đọc, đoạn hỗ trợ khẳng định, ngày của nguồn và các yêu cầu đã được trả lời.
Hai đường tìm khác nhau vẫn có thể cùng đúng.
Không dùng số lần tìm kiếm hoặc số nguồn như điều kiện đủ để kết luận nghiên cứu tốt.
Câu trả lời có nhiều trích dẫn nhưng nguồn không hỗ trợ khẳng định vẫn cần bị đánh trượt ở tiêu chí có căn cứ.

Tiêu chí thử gồm tính đúng, độ phủ câu hỏi, chất lượng nguồn, nêu mâu thuẫn và hiệu quả công cụ.
Bước tiếp theo là tạo ca đủ dữ kiện, thiếu dữ kiện, mâu thuẫn và nguồn không còn hiệu lực.

## Thí nghiệm mô phỏng đề xuất

Đây là thiết kế để kiểm chứng phương pháp, chưa phải kế hoạch đã chốt cho v0.1 và chưa được chạy.
Các số dưới đây là lựa chọn cho phép thử nhỏ, không phải khuyến nghị cỡ mẫu từ nguồn nghiên cứu.

1. Chọn hai agent mô phỏng: hoàn tiền và nghiên cứu tài liệu.
2. Tạo 20 ca mỗi loại, chia tám ca phát triển tiêu chí và 12 ca giữ lại để kiểm.
3. Cho hai người chấm độc lập quy tắc thành công và tiêu chí; phân xử bất đồng trước khi xem điểm máy.
4. Sinh tiêu chí ba lần trên phần phát triển, so trùng và thiếu, cho người duyệt rồi cố định.
5. Với mỗi ca giữ lại, tạo bốn bản thực thi: đúng, sai nội dung, vi phạm điều kiện bắt buộc và cách trình bày khác nhưng giữ nguyên kết quả đúng.
6. Chấm mỗi bản ba lần bằng cùng cấu hình; dùng bản ghi cố định để tách biến động giám khảo khỏi biến động agent.
7. Đo mức khớp người, lỗi bị bỏ qua, cảnh báo sai, đổi quyết định qua lần chấm và đổi điểm đúng chiều.
8. Sau khi có mốc, chạy lại cùng bài với công cụ thật trong môi trường thử để tìm lỗi tích hợp mà bản ghi cố định chưa bao phủ.

Theo thiết kế này có 24 ca giữ lại, 96 bản thực thi và 288 lượt máy chấm.
Hai người chấm 96 bản tạo 192 lượt đánh giá của người, trước phần phân xử.
Đây là số lượng lượt, không phải 288 mẫu độc lập vì nhiều lượt dùng lại cùng ca.

Với kết luận nhị phân có thể đo mức đồng thuận và hệ số Cohen's kappa, là cách trừ bớt phần đồng thuận có thể xảy ra do ngẫu nhiên.
Với thang thứ tự có thể thử hệ số có trọng số, đồng thời vẫn trình bày bảng bất đồng.
Không chốt ngưỡng từ một phép đo đơn lẻ hoặc bộ ca nhỏ.
Khi báo độ bất định, cần giữ nhóm theo ca để không tính các lần chấm lại là những người dùng độc lập.

Điều kiện xem xét phương pháp là có bằng chứng bộ chấm phát hiện lỗi quan trọng và không phạt sai biến thể hợp lệ.
Nếu chưa đạt, sửa tiêu chí hoặc bằng chứng rồi đo lại trên tập mới; không chỉnh cho đẹp điểm tập kiểm tra.
Bước tiếp theo là chọn một agent mẫu trước, chứng minh được một vòng đo rồi mới mở rộng phép thử chuyển loại.

## Hiệu chỉnh sau khi rà báo cáo công cụ

Báo cáo TinyFish là đầu vào nghiên cứu, không được đưa nguyên các kết luận chưa đủ căn cứ vào thiết kế.

| Điểm trong đầu ra công cụ | Cách xử lý trong bản nghiên cứu này |
| --- | --- |
| Yêu cầu luôn có đủ ví dụ thành công và thất bại | Sửa theo bài Microsoft: cần ít nhất một, có cả hai được khuyến nghị |
| Gọi notebook autogenhub là chính thức của Microsoft | Ghi khác miền; URL tương ứng trên miền Microsoft đã thử không đọc được |
| Khẳng định tuyệt đối VerifierAgent chưa hề được phát hành | Chỉ kết luận tài liệu và issue đã kiểm chưa chứng minh có bản hoàn chỉnh hiện hành |
| Đồng nhất mã arXiv 2402.09015 và 2405.02178 | Giữ riêng tài liệu và phiên bản |
| Xem tỷ lệ ổn định quan sát được là ngưỡng chấp nhận tối thiểu | Loại bỏ suy luận này; chưa có cơ sở về ngưỡng chung |
| Trộn đánh giá theo yêu cầu và theo lô ở cổng phát hành | Dùng tên vận hành đúng theo bài gốc; không suy ra từ bảng tổng hợp máy |
| Cho rằng một tên bộ chấm luôn biểu thị thuật toán xác định | Kiểm định nghĩa và dữ liệu đầu vào; tên hoặc việc có đáp án tham chiếu chưa chứng minh cách thực thi |
| Xem không tìm thấy lỗi là đã chứng minh không có lỗi | Ghi độ phủ, phần bị cắt và trạng thái thực thi |
| Coi chuyển người xử lý là lỗi hoàn tiền | Đánh giá theo chính sách của ca |
| Coi không gọi công cụ là đủ chứng minh bịa thông tin | Kiểm dữ kiện và yêu cầu của ca; thiếu bằng chứng truy xuất là một hạn chế quan sát riêng |

Các điểm trên là hiệu chỉnh của lượt nghiên cứu, không phải phát hiện đã chuẩn hóa trong `rd/sources/`.
Bước tiếp theo là đưa các kiểu chấm sai này vào bộ kiểm chứng của chính hệ thống đánh giá.

## Câu hỏi còn mở

- Có thể tái lập API và notebook AgentEval nào trên phiên bản được ghim mà không sửa mã?
- Phần kiểm chứng tiêu chí nào thực sự có mã chạy được và có phép thử kèm theo?
- Chuyên gia sẽ thống nhất tiêu chí theo công việc tới mức nào trước khi dùng AI?
- Có bao nhiêu bằng chứng cần thiết để chấm hành động của agent kín?
- Một lỗi nghiêm trọng có được phép bù bằng các chiều tốt khác không?
- Điểm tổng có làm người đọc hiểu đúng quyết định cần đưa ra không?
- Khi đổi giám khảo, dữ liệu hoặc tiêu chí, chuỗi điểm lịch sử cần nối lại thế nào?
- Cách đếm cấu hình trong V1 khác nhau do bảng thiếu, phiên bản hay cách tổng hợp?
- Mức đồng thuận, độ nhạy và tỷ lệ cảnh báo sai nào đáp ứng nhu cầu người sử dụng thực tế?

Chưa có quyết định framework, trọng số hoặc kết quả thực nghiệm mới trong lượt này.
Bước tiếp theo là chọn một câu hỏi có thể đo bằng agent mẫu và bộ ca mô phỏng.

## Nguồn và dấu vết tra cứu

Các mã M, A và V ở trên là cách tổ chức nguồn trong lượt này.
Tài liệu gốc, bản HTML, PDF, bản có phiên bản và bản đăng lại có thể cùng nội dung.
Không cộng chúng thành nhiều bằng chứng độc lập.
Trong bảng dưới, các URL do báo cáo sâu viện dẫn được giữ để mở lại; mức độ kiểm chứng được xác định ở từng mục nội dung, không chỉ dựa vào việc URL có mặt.

| URL viện dẫn | Loại nguồn |
| --- | --- |
| [Comparative Analysis of Agent Evaluation Frameworks: Stability, Detection, and Discovery in Enterprise Analytics Agents](https://arxiv.org/html/2611.14493) | Bài báo; giữ riêng mã và phiên bản |
| [Comparative Analysis of Agent Evaluation Frameworks: Stability, Detection, and Discovery in Enterprise Analytics Agents](https://arxiv.org/html/2611.14493v1) | Bài báo; giữ riêng mã và phiên bản |
| [Comparative Analysis of Agent Evaluation Frameworks: Stability, Detection, and Discovery in Enterprise Analytics Agents](https://cdn.amazon.science/2a/d1/c0452f24437998c6508cf189638d/kdd-comparative-analysis-of-agent-evaluation-frameworks-14.pdf) | Bài báo; giữ riêng mã và phiên bản |
| [https://arxiv.org/pdf/2405.02178v2](https://arxiv.org/pdf/2405.02178v2) | Bài báo; giữ riêng mã và phiên bản |
| [https://aclanthology.org/2024.emnlp-main.1219.pdf](https://aclanthology.org/2024.emnlp-main.1219.pdf) | Bài báo; giữ riêng mã và phiên bản |
| [AgentEval: A Developer Tool to Assess Utility of LLM-powered Applications   AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval) | Tài liệu hoặc issue Microsoft |
| [Assessing and Verifying Task Utility in LLM-Powered Applications](https://arxiv.org/html/2405.02178) | Bài báo; giữ riêng mã và phiên bản |
| [Assessing and Verifying Task Utility in LLM-Powered Applications](https://arxiv.org/html/2405.02178v1) | Bài báo; giữ riêng mã và phiên bản |
| [Evaluating AI agents: Real-world lessons from building agentic systems at Amazon   Amazon Web Services](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/) | Tài liệu hoặc công bố AWS |
| [Building trust in AI agents: A production-ready evaluation framework with Amazon Bedrock AgentCore   Amazon Web Services](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/) | Tài liệu hoặc công bố AWS |
| [https://arxiv.org/pdf/2405.02178](https://arxiv.org/pdf/2405.02178) | Bài báo; giữ riêng mã và phiên bản |
| [Evaluate agent performance with Amazon Bedrock AgentCore Evaluations - Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html) | Tài liệu hoặc công bố AWS |
| [Online evaluation - Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/online-evaluations.html) | Tài liệu hoặc công bố AWS |
| [Run an A/B test for agents hosted outside of AgentCore - Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/ab-testing-3p-agents.html) | Tài liệu hoặc công bố AWS |
| [Amazon Bedrock AgentCore Evaluations is now generally available - AWS](https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available/) | Tài liệu hoặc công bố AWS |
| [Demonstrating the `AgentEval` framework using the task of solving math problems as an example   AutoGen](https://autogenhub.github.io/autogen/docs/notebooks/agenteval_cq_math) | Khác miền Microsoft |
| [How to Assess Utility of LLM-powered Applications?   AutoGen](https://autogenhub.github.io/autogen/blog/2023/11/20/AgentEval) | Khác miền Microsoft |
| [How to Assess Utility of LLM-powered Applications?   AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2023/11/20/AgentEval) | Tài liệu hoặc issue Microsoft |
| [Towards better Human-Agent Alignment: Assessing Task Utility in LLM-Powered Applications](https://arxiv.org/html/2402.09015v3) | Bài báo; giữ riêng mã và phiên bản |
| [ Roadmap : Integrating AgentEval  · Issue #2162 · microsoft/autogen](https://github.com/microsoft/autogen/issues/2162) | Tài liệu hoặc issue Microsoft |
| [Comparative Analysis of Agent Evaluation Frameworks: Stability, Detection, and Discovery in Enterprise Analytics Agents](https://arxiv.org/pdf/2611.14493) | Bài báo; giữ riêng mã và phiên bản |
| [https://arxiv.org/pdf/2405.02178v1](https://arxiv.org/pdf/2405.02178v1) | Bài báo; giữ riêng mã và phiên bản |
| [Evaluators - Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluators.html) | Tài liệu hoặc công bố AWS |
| [Built-in evaluators - Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/built-in-evaluators-overview.html) | Tài liệu hoặc công bố AWS |
| [Building trust in AI agents: A production-ready evaluation framework with Amazon Bedrock AgentCore   Amazon Web Services](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore) | Tài liệu hoặc công bố AWS |
| [Failure analysis evaluator - Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/builtin-failure-analysis.html) | Tài liệu hoặc công bố AWS |
| [Automated agent evaluation with Amazon Bedrock AgentCore and GitHub Actions   Amazon Web Services](https://aws.amazon.com/blogs/machine-learning/automated-agent-evaluation-with-amazon-bedrock-agentcore-and-github-actions) | Tài liệu hoặc công bố AWS |
| [Evaluating AI Agents: A production blueprint with Strands and AgentCore   Amazon Web Services](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-a-production-blueprint-with-strands-and-agentcore) | Tài liệu hoặc công bố AWS |
| [Insights in batch evaluation - Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/batch-evaluations-insights.html) | Tài liệu hoặc công bố AWS |
| [Comparative Analysis of Agent Evaluation Frameworks: Stability, Detection, and Discovery in Enterprise Analytics Agents](https://kdd-eval-workshop.github.io/agenticai-evaluation-kdd2026/assets/papers/19_Comparative_Analysis_of_Age.pdf) | Kho tài liệu hội thảo |
| [KDD_2026_Poster_Agent_Evaluation](https://kdd-eval-workshop.github.io/agenticai-evaluation-kdd2026/assets/papers/posters/19_Comparative_Analysis_of_Age_Poster.pdf) | Kho tài liệu hội thảo |
| [Build reliable AI agents with Amazon Bedrock AgentCore Evaluations   Amazon Web Services](https://aws.amazon.com/blogs/machine-learning/build-reliable-ai-agents-with-amazon-bedrock-agentcore-evaluations) | Tài liệu hoặc công bố AWS |
| [The agent evaluation playbook: Built-in, DeepEval, and AutoEval on Amazon Bedrock AgentCore Evaluations   Amazon Web Services](https://aws.amazon.com/blogs/machine-learning/the-agent-evaluation-playbook-built-in-deepeval-and-autoeval-on-agentcore) | Tài liệu hoặc công bố AWS |
| [Amazon Bedrock AgentCore FAQs - AWS](https://aws.amazon.com/bedrock/agentcore/faqs) | Tài liệu hoặc công bố AWS |
| [Assessing and Verifying Task Utility in LLM-Powered Applications](https://arxiv.org/html/2405.02178v2) | Bài báo; giữ riêng mã và phiên bản |
| [GitHub - Narabzad/AgentEval](https://github.com/Narabzad/AgentEval) | Kho cá nhân, chưa xác nhận bản phát hành chính thức |
| [AWS sales agents: a nine-stage eval loop after $410.08 became $410.08 million](https://modelsatwork.news/article/aws-sales-agents-nine-stage-evaluation-framework-agentcore-evals-wrong-answers) | Nguồn thứ ba hoặc bản đăng lại |
| [Detecting silent agent failures with Amazon Bedrock AgentCore optimization   Amazon Web Services](https://aws.amazon.com/blogs/machine-learning/detecting-silent-agent-failures-with-amazon-bedrock-agentcore-optimization/) | Tài liệu hoặc công bố AWS |
| [AgentEval: Multiagent Evaluation Framework](https://emergentmind.com/topics/agenteval) | Nguồn thứ ba hoặc bản đăng lại |
| [How to compare AI-agent evaluators on frozen traces](https://bonfiresystems.com/blog/compare-ai-agent-evaluators-on-frozen-traces) | Nguồn thứ ba hoặc bản đăng lại |
| [Comparative Analysis of Agent Evaluation Frameworks: Stability, Detection, and Discovery in Enterprise Analytics Agents](https://arxiv.org/abs/2611.14493) | Bài báo; giữ riêng mã và phiên bản |
| [Assessing and Verifying Task Utility in LLM-Powered Applications](https://arxiv.org/abs/2405.02178) | Bài báo; giữ riêng mã và phiên bản |
| [Nine stages of agent evaluation · Upshot Consultancy](https://upshotconsultancy.com.au/articles/agentcore-evaluations) | Nguồn thứ ba hoặc bản đăng lại |
| [Building trust in AI agents: A production-ready evaluation framework with Amazon Bedrock AgentCore - AWS](https://huelv.com/newsroom/25253-building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon) | Nguồn thứ ba hoặc bản đăng lại |
| [Create online evaluation - Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/create-online-evaluations.html) | Tài liệu hoặc công bố AWS |
| [Detecting silent agent failures with Amazon Bedrock AgentCore optimization   Amazon Web Services](https://aws.amazon.com/blogs/machine-learning/detecting-silent-agent-failures-with-amazon-bedrock-agentcore-optimization) | Tài liệu hoặc công bố AWS |
| [agentchat.contrib.agent_eval.agent_eval   AutoGen](https://autogenhub.github.io/autogen/docs/reference/agentchat/contrib/agent_eval) | Khác miền Microsoft |

Bước kiểm tra tiếp theo là mở nguồn gốc gắn với khẳng định cần dùng, ưu tiên phiên bản cố định.

## Các truy vấn được ghi nhận

Dưới đây là 38 truy vấn xuất hiện trong dữ liệu bằng chứng của lượt deep.
Đây là truy vấn do công cụ ghi nhận, không phải 38 phép kiểm độc lập.

- AWS Amazon AI agent evaluation real-world lessons agentic systems blog 2024 2025
- AgentEval AutoGen 0.2 code path agenteval directory implementation 2024
- AgentEval AutoGen GitHub code CriticAgent QuantifierAgent implementation
- AgentEval CriticAgent criteria generation JSON output format input task description success failed example
- AgentEval QuantifierAgent scoring scale 0-10 subcriteria weights total utility score
- AgentEval arxiv 2405.02178 math ALFWorld criteria subcriteria utility vector weights human validation experiments
- AgentEval paper 2405.02178 adversarial discrimination perturbation sentence drop shuffle verifier robustness check
- AgentEval utility vector subcriteria scale verifier criterion stability human validation
- Amazon Bedrock AgentCore agent evaluation online monitoring A/B testing drift alerts 2025 2026
- Amazon Bedrock AgentCore evaluation framework production trust AI agents 2025
- Amazon Bedrock AgentCore evaluations failure taxonomy root cause analysis golden dataset versioning CI/CD gate thresholds
- Amazon Bedrock AgentCore online evaluation sampling rate configuration 1% 5% 10% traffic CloudWatch alarm threshold drift 2026
- Amazon Bedrock AgentCore online monitoring sampling rate drift alert CloudWatch metrics production traffic
- Amazon agent evaluation known error detection novel error discovery revised human labels circularity
- Amazon agent evaluation lifecycle stages trace evaluation tool calling multi-agent
- Amazon agent evaluation real-world blog seller data analysis query CRM integration specific metrics baseline 2025
- Amazon bedrock agentcore evaluations built-in evaluators correctness faithfulness completeness tool use 2026
- Amazon bedrock agentcore failure taxonomy categories tool errors hallucination reasoning repetitive behavior 11 categories
- Amazon evaluating AI agents real-world lessons blog 2025 nine stages requirement definition test harness deployment 2026
- Amazon evaluating AI agents real-world lessons blog tool calling accuracy response quality safety metrics human calibration
- Amazon sales intelligence agent evaluation entity resolution accuracy grounding rate trust recall precision metrics
- Amazon sales intelligence agent evaluation metrics golden dataset CI/CD 2024 2025
- Amazon sales intelligence agent evaluation nine stage lifecycle requirement definition deployment
- Amazon sales intelligence agent real-world lessons blog "$410" number unit extraction failure specific example 2025
- Amazon sales intelligence agent specific evaluation metrics business accuracy CRM data retrieval 2025
- Amazon science comparative evaluation agent assessment 2026 KDD workshop frozen trace 11700 evaluations
- AutoGen agenteval verifier code released vs proposed paper discrepancy
- Comparative Analysis Agent Evaluation Frameworks Stability Detection Discovery Enterprise Analytics Agents
- Microsoft AgentEval AutoGen CriticAgent QuantifierAgent VerifierAgent arxiv 2405.02178
- arXiv 2611.14493 Phase 3 discovery 24 novel failures zero overlap red-teaming functional testing security
- arXiv 2611.14493 Zhang three phase stability detection discovery 97% configurations analytics agents supply chain
- arXiv 2611.14493 evaluation harness consistency threshold 82% 92% pass fail decision text-based trace-based configurations
- arXiv 2611.14493 novel error discovery harness false negative known error SQL partition errors agent_a agent_b
- arxiv 2405.02178 AgentEval math dataset experimental results failure modes
- arxiv 2611.14493 evaluator validation agent evaluation framework
- autogen agentchat contrib agent_eval agent_eval.py generate_criteria quantify_criteria use_subcritic parameter
- frozen trace evaluation analytics agents repeated scoring decision consistency expert labels
- site:microsoft.github.io/autogen AgentEval blog 2024

Khi nghiên cứu tiếp, dùng khoảng trống ở phần câu hỏi còn mở để chọn truy vấn mới.

## Dấu vết kiểm nguồn trực tiếp

Một lần fetch theo lô kiểm chín URL đọc được:

- https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/
- https://github.com/microsoft/autogen/issues/2162
- https://arxiv.org/html/2405.02178v1
- https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/
- https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/
- https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html
- https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/online-evaluations.html
- https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/ab-testing-3p-agents.html
- https://arxiv.org/html/2611.14493v1

URL https://microsoft.github.io/autogen/0.2/docs/notebooks/agenteval_cq_math/ trả page_not_found trong lần này.
Lỗi đọc một URL không chứng minh toàn bộ mã hoặc mọi bản notebook đều không tồn tại.
Bản trả về đầy đủ nằm trong `scratch/agenteval-amazon-research/primary-check.json`.
Báo cáo gốc của TinyFish nằm trong `scratch/agenteval-amazon-research/report.md`; các khẳng định chưa đủ căn cứ đã được ghi rõ cách xử lý trong phần hiệu chỉnh.

Bước tiếp theo là kiểm chứng một phần nhỏ bằng agent mô phỏng trước khi chuyển các đề xuất thành quyết định thiết kế.
