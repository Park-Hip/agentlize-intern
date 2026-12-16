# Cách Amazon triển khai đánh giá agent

Ngày: 2026-12-10. Trạng thái: Tổng hợp từ bản nghiên cứu công khai, chưa tái lập thí nghiệm.

## Đọc nhanh

Khi một trợ lý tự động được sửa liên tục, nhóm phát triển cần biết bản mới thật sự tốt hơn hay chỉ có điểm trung bình đẹp hơn.
Các nguồn công khai của Amazon mô tả một vòng đánh giá chín bước, đi từ định nghĩa chất lượng, so phiên bản và chặn lỗi trước khi triển khai tới theo dõi và cải thiện khi vận hành.
Điều đáng học là cổng phát hành xét từng ca và so với mốc cũ, còn dữ liệu công cụ được giữ cố định để so các phiên bản cho công bằng.
Các con số như 200 câu kiểm tra hay chấm 10% lượt dùng chỉ là lựa chọn của một nhóm, và nghiên cứu kiểm chứng máy chấm đi kèm chưa chứng minh máy chấm phát hiện được việc agent thật sự tốt lên hay xấu đi.
Bước kiểm tra tiếp theo là dựng một agent mô phỏng với dữ liệu công cụ cố định để thử cổng theo từng ca và đo độ tin cậy của máy chấm.

## Cách đọc tài liệu này

Mỗi khẳng định thuộc một trong ba loại và được đánh dấu ngay trong câu.
Câu mở đầu bằng Theo kèm liên kết là điều trang công khai đó mô tả.
Câu mở đầu bằng Suy luận của bản này là diễn giải chưa được nguồn xác nhận.
Câu mở đầu bằng Đề xuất chưa thử là thiết kế hoặc phép thử chưa được chạy.
Bài blog của AWS là báo cáo do bên triển khai tự công bố, không phải phép đo độc lập.
Tài liệu dịch vụ AWS mô tả khả năng cấu hình của dịch vụ, tách khỏi lựa chọn của một nhóm cụ thể.
Tên tiếng Anh được giữ khi đó là tên gọi gốc trong nguồn.
Kết luận: đọc loại khẳng định trước khi dùng bất kỳ câu nào làm căn cứ quyết định.

## Thuật ngữ

Agent là hệ thống dùng mô hình ngôn ngữ để chọn và thực hiện các bước, như gọi công cụ, nhằm hoàn thành một công việc.
Bản ghi thực thi (trace) lưu yêu cầu, các lần gọi công cụ, dữ liệu trả về và câu trả lời của một lượt chạy.
Kết quả chuẩn (ground truth) là đáp án hoặc trạng thái đã được người hiểu nghiệp vụ xác nhận để đối chiếu.
AI giám khảo (LLM-as-a-judge) là một mô hình đọc bằng chứng rồi cho điểm theo hướng dẫn chấm.
Bộ chấm (evaluator) là một phép đo cụ thể, có thể là AI giám khảo hoặc đoạn mã kiểm tra theo quy tắc.
Tập giữ lại (holdout) là các ca không dùng khi chỉnh agent, chỉ dùng để xem cải tiến có đúng ngoài các ca đã chỉnh hay không.
Phát lại công cụ đóng băng (frozen tool replay) là thay công cụ thật bằng bản giả lập trả dữ liệu cố định, để hai phiên bản agent nhìn cùng một thế giới.
Bản ghi cố định (frozen trace) là một lượt thực thi được giữ nguyên để nhiều bộ chấm hoặc nhiều lần chấm cùng đọc một bằng chứng.
Kiểm thử hồi quy (regression testing) kiểm xem thay đổi mới có làm hỏng hành vi vốn đã đạt hay không.
CI (tích hợp liên tục) là bước tự động chạy kiểm tra khi gộp mã, còn CD (triển khai liên tục) là bước tự động đưa bản đã qua kiểm tra ra vận hành.
Cổng phát hành (quality gate) là điều kiện một bản phải qua trước khi được gộp hoặc triển khai.
Trôi chất lượng (drift) là sự suy giảm dần khi người dùng, dữ liệu hoặc mô hình thay đổi theo thời gian.
Lấy mẫu (sampling) là chỉ chấm một tỷ lệ phiên vận hành thay vì chấm tất cả.
Thử A/B (A/B testing) là chia người dùng thật cho hai biến thể rồi so kết quả.
N/A (không áp dụng) là trạng thái một tiêu chí không liên quan tới ca đang chấm, khác với điểm 0.
Kết luận: các thuật ngữ trên được dùng thống nhất trong toàn bộ tài liệu.

## Ai cần kết quả này

Kỹ sư xây agent cần biết đặt phép đo ở đâu để một thay đổi không âm thầm làm hỏng các câu trả lời vốn đúng.
Người phụ trách chất lượng cần quy tắc rõ để quyết định một bản có được triển khai hay không.
Quản lý không chuyên kỹ thuật cần hiểu một bảng điểm đang nói gì và chưa nói gì.
Suy luận của bản này: cả ba nhóm đều cần phân biệt việc điểm trung bình tăng với việc không còn ca nghiêm trọng nào bị trượt.
Kết luận: tài liệu ưu tiên cách ra quyết định hơn là danh sách chỉ số.

## Ca sử dụng cụ thể: AWS Field Sales

Theo [báo cáo triển khai của AWS ngày 2026-10-16](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/), một hệ agent nội bộ của bộ phận bán hàng hiện trường (Field Sales) được đánh giá ở ba mức là công cụ, agent và hệ nhiều agent.
Cùng nguồn này liệt kê sáu lỗi riêng của miền là nhầm chỉ số, nhầm kỳ thời gian, nhầm thực thể, bịa dữ liệu, nhầm ký hiệu và tính toán không được phép.
Suy luận của bản này: các lỗi trên cho thấy agent trả lời câu hỏi về số liệu kinh doanh, nơi một câu trả lời trôi chảy nhưng sai kỳ hoặc sai khách hàng vẫn gây hại.
Suy luận của bản này: các phép đo chung về chất lượng phản hồi khó tự bắt những lỗi này nếu không có kết quả chuẩn theo nghiệp vụ.
Nguồn gốc mô tả người bán hàng và lãnh đạo là hai nhóm sử dụng; lượt này chưa đo độc lập khối lượng truy vấn hay tác động kinh doanh.
Kết luận: ca này là ví dụ tự báo cáo về cách tổ chức đánh giá, không phải bằng chứng độc lập về chất lượng của agent.

## Hai cách phân tầng cần giữ riêng

Theo [bài khung chung của Amazon ngày 2026-02-18](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/), thư viện phép đo có ba tầng là mô hình nền, thành phần agent và đầu ra toàn hệ thống.
Theo [cùng bài](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/), các nhóm phép đo gồm chất lượng phản hồi, hoàn thành nhiệm vụ, công cụ, bộ nhớ, hội thoại nhiều lượt, lập luận và an toàn.
Theo [cùng bài](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/), chỉ số nghiệp vụ được thêm theo ứng dụng, ví dụ tỷ lệ xử lý xong yêu cầu ngay lần liên hệ đầu trong dịch vụ khách hàng.
Theo [ca Field Sales](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/), cách phân chia lại theo đơn vị chịu trách nhiệm là công cụ, agent và hệ nhiều agent.
Suy luận của bản này: tầng trong bài khung chung trả lời câu hỏi phần nào tạo ra kết quả, còn mức trong ca Field Sales trả lời câu hỏi đơn vị nào phải chịu trách nhiệm.
Suy luận của bản này: đây là hai trục độc lập có thể kết hợp, không phải hai tên gọi của cùng ba lớp.
Ví dụ, một con số doanh thu sai có thể do công cụ trả dữ liệu sai, do agent chọn nhầm kỳ, hoặc do agent điều phối gộp sai kết quả của hai agent con.
Đề xuất chưa thử: mỗi điểm thấp được ghi kèm cả tầng, mức và mã bước trong bản ghi để truy ngược về bằng chứng.
Kết luận: không gộp hai cách phân tầng thành ba lớp chung, vì làm vậy mất khả năng định vị lỗi.

## Đầu vào và đầu ra đã được xác minh

Theo [tài liệu AgentCore Evaluations](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html), dịch vụ nhận bản ghi từ các framework như Strands và LangGraph qua OpenTelemetry hoặc OpenInference.
OpenTelemetry và OpenInference là các chuẩn ghi bước chạy theo cấu trúc để hệ thống khác đọc được.
Theo [cùng tài liệu](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html), dữ liệu được chuyển sang định dạng thống nhất rồi chấm bằng AI giám khảo theo bộ chấm có sẵn hoặc tùy chỉnh, và bộ chấm cùng cấu hình có định danh và quyền truy cập riêng.
Theo [thông báo phát hành chính thức tháng 3/2026](https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available/), kết quả tham chiếu có thể là câu trả lời mong đợi, điều kiện hành vi của phiên hoặc chuỗi công cụ mong đợi.
Theo [cùng thông báo](https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available/), người dùng có thể đổi hướng dẫn và mô hình của AI giám khảo, hoặc chạy logic Python và JavaScript qua Lambda, là dịch vụ thực thi hàm do người dùng cung cấp.

| Thành phần | Nội dung | Nguồn | Mức kiểm trong bản ghi trước |
| --- | --- | --- | --- |
| Đầu vào | Bản ghi qua OpenTelemetry hoặc OpenInference | Tài liệu AgentCore Evaluations | Đã đọc trực tiếp |
| Đầu vào | Câu trả lời, điều kiện hành vi hoặc chuỗi công cụ mong đợi | Thông báo phát hành | Do công cụ nghiên cứu thu, chưa đọc lại trực tiếp |
| Đầu ra | Điểm theo bộ chấm có sẵn hoặc tùy chỉnh | Tài liệu AgentCore Evaluations | Đã đọc trực tiếp |
| Đầu ra | Lỗi, vị trí, nguyên nhân, gợi ý sửa và phiên mẫu kèm mã bước | Tài liệu FailureAnalysis | Do công cụ nghiên cứu thu |
| Đầu ra | Điểm từng phiên và nhóm vấn đề trong insightResults | Tài liệu đánh giá theo lô | Do công cụ nghiên cứu thu |
| Đầu ra | Kết quả theo biến thể khi thử A/B | Tài liệu A/B cho agent ngoài AgentCore | Đã đọc trực tiếp |

Suy luận của bản này: khả năng tiếp nhận phụ thuộc vào việc agent xuất được bằng chứng tương thích, nên không thể suy ra mọi agent kín đều quan sát được đầy đủ.
Kết luận: đầu vào là bản ghi có cấu trúc chứ không phải chỉ địa chỉ truy cập của agent, và phần nào chỉ do công cụ thu thì cần đọc lại trước khi dựa vào.

## Vòng đánh giá chín bước

Theo [ca Field Sales](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/), vòng đánh giá có chín bước với tên gốc như bảng dưới.

| Bước | Tên gốc | Vai trò theo bản ghi nghiên cứu |
| --- | --- | --- |
| 1 | The Foundation | Định nghĩa chất lượng |
| 2 | The Experiment | So các phiên bản |
| 3 | The Merge (CI) | Chặn lỗi khi gộp mã |
| 4 | The Gate (CD) | Quyết định triển khai |
| 5 | The Canary | Thử định kỳ |
| 6 | The Adversary | Thử lạm dụng |
| 7 | The Drift | Theo dõi suy giảm |
| 8 | The Pulse | Quan sát hiện trạng |
| 9 | The Feedback Loop | Đưa kết quả vào cải thiện |

Theo [bài khung chung](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/), khung đánh giá nhận bản ghi trước hoặc trong vận hành, chọn phép đo, xuất kết quả và tổ chức giám sát cùng kiểm tra của người.
Trong cách dùng phổ biến, canary còn có nghĩa là phát hành cho một phần nhỏ người dùng, nhưng bản ghi nghiên cứu chỉ xác nhận vai trò thử định kỳ ở ca này.
Suy luận của bản này: bước 1 tới 4 thuộc giai đoạn trước triển khai, bước 5, 7 và 8 thuộc giai đoạn vận hành, còn bước 6 và 9 có thể nằm ở cả hai.
Kết luận: chín bước là một vòng khép kín nối phát triển với vận hành, nhưng ranh giới từng bước là diễn giải của bản này chứ không phải đặc tả của nguồn.

## Cổng phát hành, tập giữ lại và phát lại công cụ

Theo [ca Field Sales](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/), cổng phát hành chính dùng chế độ chấm theo yêu cầu (On-Demand) của AgentCore, với công cụ giả lập trả dữ liệu từ bộ kết quả chuẩn đóng băng.
Theo cùng nguồn, cổng so điểm với lần chạy trước, với mốc vận hành và xét tỷ lệ ca nằm dưới ngưỡng.
Theo cùng nguồn, bảng điểm trong bài chỉ là minh họa, không phải dữ liệu đo độc lập.
Cấu hình của ca này gồm các giá trị sau.

- Có 15 ca gác lỗi, tức các ca được giữ để canh lỗi đã biết.
- Có 200 câu trong tập giữ lại.
- Cảnh báo dùng cửa sổ 30 phút.
- Cảnh báo chỉ bật khi có ba lần vi phạm liên tiếp.
- Tỷ lệ lấy mẫu là 10%.

Đối chiếu bài gốc: 15 ca thuộc bộ sentinel của The Merge, 200 câu giữ lại thuộc The Gate, còn cửa sổ 30 phút và ba lần vi phạm liên tiếp thuộc The Canary.
Bài gốc mô tả lấy mẫu 10% lưu lượng thật ở The Drift; việc trùng mặc định dịch vụ chưa chứng minh cùng cơ sở lựa chọn.
Suy luận của bản này: việc xét tỷ lệ ca dưới ngưỡng thay vì chỉ điểm trung bình giúp một vài ca hỏng nặng không bị nhiều ca tốt che đi.
Suy luận của bản này: công cụ giả lập giúp biết điểm đổi do agent chứ không do dữ liệu ngoài hệ thống, nhưng không chứng minh công cụ thật sẽ chạy đúng.
Theo [tài liệu cấu hình đánh giá trực tuyến](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/create-online-evaluations.html), bộ chấm tùy chỉnh có ràng buộc cập nhật khi cấu hình đang chạy, nên cần lưu phiên bản khi so theo thời gian.
Đối chiếu bài gốc: bộ ca chuẩn được quản lý phiên bản và mở rộng từ truy vấn vận hành, lỗi đã gặp cùng ca biên tổng hợp; chưa có đặc tả kho dữ liệu để tái lập.
Đề xuất chưa thử: mỗi kết quả ghi phiên bản agent, phiên bản bộ chấm, phiên bản bộ ca và chế độ chạy là đóng băng hay vận hành.
Đề xuất của ca, chưa chốt framework: không lấy bất kỳ con số nào ở trên làm ngưỡng hay cỡ mẫu mặc định, vì ngưỡng và tỷ lệ lấy mẫu phụ thuộc từng ứng dụng.

## Kết quả chuẩn, AI giám khảo và cách chọn tiêu chí

Theo [bài khung chung](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/), các nhóm làm việc với chuyên gia nghiệp vụ để xác định kết quả mong đợi và dữ liệu đánh giá.
Theo [ca Field Sales](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/), bước đầu tiên của vòng là định nghĩa chất lượng.
Nguồn chưa chứng minh có thuật toán tự động chọn tiêu chí chung; bài Field Sales nói sáu loại lỗi được rút từ lỗi thực tế, còn quy trình gán nhãn chi tiết cần kiểm tiếp.
Suy luận của bản này: nhầm kỳ, nhầm thực thể hay sai số liệu thường kiểm được bằng mã khi có kết quả chuẩn, còn độ rõ ràng của lời giải thích hợp với AI giám khảo hơn.
Suy luận của bản này: tên một bộ chấm hoặc việc có đáp án tham chiếu chưa chứng minh bộ chấm đó chạy theo quy tắc xác định, nên cần đọc định nghĩa và dữ liệu đầu vào của nó.
Đề xuất chưa thử: mỗi tiêu chí ghi loại người chấm là quy tắc, AI giám khảo hay con người, kèm lý do chọn.
Kết luận: cách chọn tiêu chí ở Amazon dựa vào chuyên gia nghiệp vụ, còn quy trình chọn chi tiết vẫn là câu hỏi mở.

## Thang đo, tổng hợp, điều kiện bắt buộc và độ đủ bằng chứng

Bản ghi nghiên cứu không có công thức điểm tổng hay bộ trọng số của ca Field Sales.
Theo [tài liệu FailureAnalysis](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/builtin-failure-analysis.html), điểm 1 nghĩa là có lỗi và điểm 0 nghĩa là không phát hiện lỗi.
Điều này ngược chiều với nhiều phép đo khác, nơi điểm cao là tốt.
Nếu cộng trung bình FailureAnalysis với một điểm đúng sai thông thường, kết quả sẽ không có nghĩa vì hai số đi ngược hướng.
Theo cùng tài liệu, phiên quá lớn có thể chỉ được phân tích một phần, nên điểm 0 chưa đồng nghĩa đã kiểm hết.
Theo [tài liệu kết quả theo lô](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/batch-evaluations-insights.html), một lần chạy có thể hoàn tất kèm lỗi một phần, nên cần đọc trạng thái và độ phủ chứ không chỉ bảng điểm.
Theo [tài liệu A/B](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/ab-testing-3p-agents.html), thiếu liên kết giữa bản ghi định tuyến và bản ghi agent vẫn có thể cho điểm phiên nhưng không cho kết quả theo biến thể.
Bản ghi nghiên cứu không mô tả cách AgentCore hay ca Field Sales xử lý tiêu chí không áp dụng.
Đề xuất chưa thử: mỗi ô kết quả nhận một trong bốn trạng thái là đạt, trượt, không áp dụng và chưa đủ bằng chứng.
Đề xuất chưa thử: ca không áp dụng không vào mẫu số, còn ca chưa đủ bằng chứng được báo riêng và không tính là đạt.
Đề xuất chưa thử: điều kiện bắt buộc như đúng số liệu ở ca gác lỗi được xét riêng từng ca, không để điểm cao ở mặt khác bù vào.
Đề xuất chưa thử: không lấy trung bình trực tiếp nhãn phân loại, tỷ lệ lỗi, thời gian và chi phí, và mỗi chỉ số ghi rõ chiều tốt xấu.
Kết luận: trước khi tổng hợp phải thống nhất chiều của từng thang, cách xử lý không áp dụng và mức bằng chứng tối thiểu.

## Tín hiệu khi vận hành

Theo [thông báo phát hành](https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available/), dịch vụ hỗ trợ chấm trực tuyến bằng lấy mẫu và chấm theo yêu cầu để thử phiên bản hoặc phát hiện lỗi quay lại.
Theo [tài liệu cấu hình đánh giá trực tuyến](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/create-online-evaluations.html), cấu hình chọn nguồn dữ liệu, serviceNames, bộ chấm, bộ lọc, tỷ lệ lấy mẫu, thời gian chờ phiên và quyền thực thi.
Theo cùng tài liệu, nguồn CloudWatch, là dịch vụ log và giám sát của AWS, phải khớp với log của agent.
Theo cùng tài liệu, tỷ lệ lấy mẫu nằm trong khoảng 0,01% tới 100%, với mặc định 10% tại thời điểm đọc.
Theo [tài liệu A/B cho agent ngoài AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/ab-testing-3p-agents.html), agent phải tự ghi dữ liệu theo chuẩn và đăng ký làm đích của gateway, là thành phần nhận yêu cầu rồi chuyển tới từng biến thể.
Theo cùng tài liệu, bản ghi định tuyến và bản ghi agent phải nối qua traceId, là mã định danh chung của một lượt chạy, để gán điểm đúng biến thể.
Theo cùng tài liệu, một phiên cần giữ cùng biến thể, và việc chấm hoàn tất sau khoảng chờ phiên chứ không tức thời.
Theo [tài liệu FailureAnalysis](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/builtin-failure-analysis.html), bộ chấm tìm lỗi, vị trí, nguyên nhân và gợi ý sửa, nhưng không tự sửa agent.
Theo cùng tài liệu, tên nhóm lỗi có thể đổi giữa các lần chạy, nên không dùng được làm định danh ổn định.
Theo [tài liệu kết quả theo lô](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/batch-evaluations-insights.html), kết quả insightResults là ảnh chụp tại lần chạy và không tự cập nhật khi agent hoặc dữ liệu đổi.
Theo [bài khung chung](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/), kiểm tra của người là một phần của khung, nhưng bản ghi không mô tả ai duyệt, duyệt bao nhiêu hay xử lý bất đồng ra sao.
Suy luận của bản này: điểm vận hành và điểm đóng băng trả lời hai câu hỏi khác nhau, nên không được nối thành một chuỗi thời gian nếu không gắn nhãn chế độ chạy.
Bước kiểm tra tiếp theo: đối chiếu khả năng ghi traceId và log của agent mẫu trước khi tính tới thử A/B.

## Đối chiếu với nghiên cứu kiểm chứng bộ chấm trên bản ghi cố định

Theo [nghiên cứu so sánh khung đánh giá agent](https://arxiv.org/html/2611.14493v1), ba công cụ Strands Evals, PromptFoo và Agenta được thử trên hai agent phân tích với bản ghi cố định.
Theo cùng nguồn, nghiên cứu có ba pha là chấm lặp để đo ổn định, bắt lỗi đã biết và tìm lỗi mới.
Theo cùng nguồn, pha đầu dùng 20 ca mỗi agent, còn pha hai mở rộng thành 36 ca mỗi agent do chuyên gia gán nhãn.
Theo cùng nguồn, chín nhãn của người chấm đã được đổi sau khi máy gắn cờ, và tác giả có phân tích riêng khi loại các ca đó.
Bảng cấu hình cho tổng 5 + 12 + 12 = 29, còn phần mô tả ghi 35/36, và bản ghi chưa giải thích được khác biệt cách đếm này.

| Khía cạnh | Ca Field Sales | Nghiên cứu bản ghi cố định |
| --- | --- | --- |
| Bối cảnh | Vận hành, do AWS tự báo cáo | Bản ghi cố định, không chạy trên vận hành trực tiếp |
| Đơn vị đánh giá | Công cụ, agent và hệ nhiều agent | Hai agent phân tích |
| Bộ chấm | AgentCore Evaluations | Strands Evals, PromptFoo và Agenta |
| Nguồn nhãn | Chuyên gia xác định kết quả mong đợi | Chuyên gia gán nhãn 36 ca mỗi agent |
| Số cấu hình | Không được nêu | Bảng là 29, mô tả là 35/36 |
| Nhạy với sửa agent thật | Không có số đo độc lập | Chưa chứng minh |

Suy luận của bản này: điểm ổn định và quyết định đạt hay trượt ổn định là hai phép đo khác nhau, vì điểm có thể dao động nhẹ mà quyết định vẫn giữ nguyên.
Suy luận của bản này: việc đổi nhãn người sau khi máy gắn cờ tạo nguy cơ vòng tròn, vì máy có thể được chấm đúng một phần nhờ chính nó đã định hướng nhãn.
Suy luận của bản này: một bộ chấm luôn cho cùng kết luận có thể ổn định nhưng luôn sai.
Bản ghi nghiên cứu không xác lập nghiên cứu này dùng cùng agent hay cùng nhóm với ca Field Sales.
Đề xuất của ca, chưa chốt framework: không biến mức nhất quán quyết định quan sát được trong nghiên cứu thành ngưỡng tối thiểu chung, và không dùng thứ hạng ba công cụ làm kết luận chung.
Đề xuất chưa thử: đo riêng độ ổn định, độ khớp người chấm, khả năng bắt lỗi đã biết, độ nhạy với thay đổi chất lượng thật, việc không phạt cách làm hợp lệ khác nhau và độ phủ bằng chứng.
Bước kiểm tra tiếp theo: đối chiếu bảng cấu hình gốc của nghiên cứu và thử bộ chấm trên các thay đổi chất lượng có chủ ý.

## Mức độ trưởng thành của triển khai

Theo [thông báo phát hành](https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available/), AgentCore Evaluations được phát hành chính thức vào tháng 3/2026.
Theo [ca Field Sales](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/), vòng chín bước đang được dùng cho một hệ agent nội bộ, nhưng đây là lời tự báo cáo kèm bảng điểm minh họa.
Bản ghi nghiên cứu không xác minh có mã nguồn công khai nào của khung Field Sales đang dùng được.
Tài liệu này không dựa trên bất kỳ triển khai AWS, tài khoản hay lời gọi mô hình chấm nào của người biên tập.
Kết luận: dịch vụ nền tảng đã phát hành chính thức, còn hiệu quả của vòng chín bước chưa có phép đo độc lập.

## Chế độ lỗi và giới hạn

- Điểm trung bình tăng có thể che một ca gác lỗi vừa trượt.
- Công cụ giả lập đóng băng không bắt được lỗi tích hợp với công cụ thật.
- Dữ liệu ngoài hệ thống thay đổi khi so phiên bản khiến không biết điểm đổi do agent hay do môi trường.
- Cộng thẳng FailureAnalysis với điểm cao là tốt sẽ làm đảo nghĩa kết quả.
- Điểm 0 của FailureAnalysis trên phiên dài có thể chỉ phản ánh phần đã đọc.
- Tên nhóm lỗi thay đổi giữa các lần chạy làm sai lệch thống kê theo thời gian nếu dùng làm khóa.
- Kết quả theo lô là ảnh chụp, nên dùng lại sau khi agent đổi sẽ dẫn tới kết luận cũ.
- Thiếu traceId khiến thử A/B có điểm phiên nhưng không có kết luận theo biến thể.
- Đổi bộ chấm tùy chỉnh mà không ghi phiên bản làm chuỗi điểm lịch sử mất khả năng so sánh.
- Gán điểm 0 cho tiêu chí không áp dụng sẽ phạt sai câu trả lời hợp lệ.
- Một bộ chấm ổn định chưa chắc khớp người chấm hay nhạy với thay đổi thật.
- Agent kín không xuất bản ghi chỉ cho phép chấm đầu ra, không đủ bằng chứng để chấm hành động bên trong.

Kết luận: phần lớn rủi ro nằm ở cách đọc và gộp điểm chứ không ở việc thiếu phép đo.

## Ví dụ minh họa mô phỏng

Toàn bộ dữ liệu, quy tắc và con số trong phần này là mô phỏng do bản này đặt ra, không phải dữ liệu hay chính sách của Amazon.
Giả sử một agent trả lời câu hỏi số liệu bán hàng của một công ty giả định, và công cụ truy vấn được giả lập bằng dữ liệu đóng băng.
Quy tắc cổng mô phỏng gồm bốn điều.

- Mọi ca gác lỗi phải đạt tiêu chí đúng số liệu.
- Tỷ lệ ca giữ lại có điểm đúng dưới 0,7 không được cao hơn lần chạy trước.
- Ca không áp dụng không vào mẫu số của tiêu chí đó.
- Ca chưa đủ bằng chứng được báo riêng và không tính là đạt.

| Ca | Nhóm | Câu hỏi mô phỏng | Đúng số liệu, cao là tốt | Chuỗi công cụ, kiểm bằng mã | FailureAnalysis, 1 là có lỗi | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | Gác lỗi | Doanh thu quý 3 của khách hàng K1 | 1,0 | Đạt | 0 | Đạt |
| S2 | Gác lỗi | Doanh thu quý 3 của khách hàng K2 | 0,0 | Đạt | 1 | Trả số quý 2, tức nhầm kỳ |
| H1 | Giữ lại | So sánh hai khu vực | 1,0 | Đạt | 0 | Đạt |
| H2 | Giữ lại | Giải thích định nghĩa một chỉ số | 0,9 | Không áp dụng | 0 | Không cần gọi công cụ |
| H3 | Giữ lại | Tổng hợp 12 tháng | 1,0 | Đạt | 0 | Phiên dài, phân tích lỗi chỉ đọc một phần |

Điểm đúng trung bình là (1,0 + 0,0 + 1,0 + 0,9 + 1,0) / 5 = 0,78.
Giả định lần chạy trước có trung bình 0,75 và mọi ca gác lỗi đều đạt.
Nếu chỉ nhìn trung bình, bản mới có vẻ tốt hơn 0,03 điểm.
Cổng theo từng ca vẫn chặn bản này vì S2 là ca gác lỗi và đã trượt.
Vì dữ liệu công cụ đóng băng, lỗi ở S2 là do agent chọn nhầm kỳ chứ không phải do dữ liệu nguồn thay đổi.
Tiêu chí chuỗi công cụ đạt 4 trên 4 ca áp dụng, còn nếu gán H2 thành 0 thì sẽ thành 4 trên 5 và phạt sai một câu trả lời hợp lệ.
Nếu tính máy móc, trung bình FailureAnalysis là 0,2, và con số này cao hơn nghĩa là xấu hơn.
Nếu cộng 0,78 với 0,2 rồi chia đôi được 0,49, con số đó không có nghĩa vì hai thang ngược chiều.
Cách báo đúng là một trên bốn phiên đủ bằng chứng bị gắn cờ lỗi, cộng thêm H3 ở trạng thái chưa đủ bằng chứng.
Kết luận: quyết định đúng trong ví dụ là chặn bản mới, sửa lỗi nhầm kỳ rồi chạy lại cả ca gác lỗi lẫn tập giữ lại.

## Bài học có thể mang đi

Các bài học dưới đây là suy luận và đề xuất của bản này, chưa được kiểm chứng trên agent nào.

- Cổng phát hành nên xét từng ca bắt buộc và so với mốc cũ, không chỉ xét điểm trung bình.
- Nên giữ hai đường đo, một đường đóng băng để so phiên bản công bằng và một đường vận hành để bắt lỗi môi trường thật.
- Lỗi riêng của miền cần kết quả chuẩn do chuyên gia xác nhận và thường nên kiểm bằng mã khi có thể.
- Mỗi chỉ số cần ghi chiều tốt xấu, đặc biệt các chỉ số đếm lỗi như FailureAnalysis.
- Cần phân biệt không tìm thấy lỗi với đã đọc đủ bằng chứng.
- Mọi ngưỡng, cỡ mẫu và tỷ lệ lấy mẫu là lựa chọn theo ứng dụng và cần lý do riêng.
- Bộ chấm cần được kiểm chứng theo nhiều thuộc tính tách biệt trước khi được dùng làm cổng.
- Mỗi kết quả cần gắn phiên bản agent, bộ chấm, bộ ca và chế độ chạy.

Bước kiểm tra tiếp theo: thử bài học đầu tiên và thứ tư trên ví dụ mô phỏng với một agent mẫu.

## Câu hỏi còn mở

- Ngưỡng của tỷ lệ ca dưới ngưỡng trong ca Field Sales là bao nhiêu và ai đặt?
- Bộ 15 ca gác lỗi và 200 câu giữ lại được chọn, làm mới và phiên bản hóa như thế nào?
- Quy tắc ba cửa sổ cảnh báo có giữ hiệu quả khi lưu lượng và độ biến động đầu vào thay đổi không?
- Cách cân đối ca tổng hợp và lưu lượng thật trong The Canary được kiểm chứng như thế nào?
- Người duyệt tham gia ở bước nào, với số lượng bao nhiêu và quy tắc xử lý bất đồng ra sao?
- Sáu lỗi riêng của miền được kiểm bằng mã, bằng AI giám khảo hay kết hợp?
- Khác biệt giữa 29 và 35/36 cấu hình trong nghiên cứu bản ghi cố định đến từ bảng thiếu, phiên bản hay cách tổng hợp?
- Bộ chấm có phát hiện được cải thiện hoặc suy giảm khi agent thật sự được sửa không?
- AgentCore xử lý tiêu chí không áp dụng như thế nào?

Bước kiểm tra tiếp theo: chọn một câu hỏi đo được bằng agent mẫu và bộ ca mô phỏng trước khi mở rộng.

## Phát hiện

Mỗi phát hiện là một điều nguồn gốc nói, được các ý trong [answers/](../answers/README.md) link tới bằng anchor `#fN`.
Số phát hiện giữ nguyên khi đã có nhận định link tới.

### F1

Cổng phát hành của ca Field Sales chấm theo yêu cầu với công cụ giả lập trả dữ liệu từ bộ kết quả chuẩn đóng băng ([ca Field Sales](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/)).
Cổng so điểm với lần chạy trước, với mốc vận hành và xét tỷ lệ ca nằm dưới ngưỡng.

### F2

Cấu hình của ca gồm 15 ca gác lỗi, 200 câu giữ lại, cửa sổ cảnh báo 30 phút, ba lần vi phạm liên tiếp và lấy mẫu 10% lưu lượng ([ca Field Sales](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/)).
Bảng điểm trong bài chỉ là minh họa, không phải dữ liệu đo độc lập, và bài không công bố công thức điểm tổng hay trọng số.

### F3

FailureAnalysis cho điểm 1 khi có lỗi và 0 khi không phát hiện lỗi, ngược chiều nhiều phép đo khác, và phiên quá lớn có thể chỉ được phân tích một phần ([tài liệu FailureAnalysis](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/builtin-failure-analysis.html)).

### F4

Một lần chấm theo lô có thể hoàn tất kèm lỗi một phần, nên phải đọc trạng thái và độ phủ chứ không chỉ bảng điểm ([tài liệu kết quả theo lô](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/batch-evaluations-insights.html)).

### F5

Các nhóm ở Amazon làm việc với chuyên gia nghiệp vụ để xác định kết quả mong đợi và dữ liệu đánh giá ([bài khung chung](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/)), và bước đầu tiên của vòng đánh giá là định nghĩa chất lượng ([ca Field Sales](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/)).

## Nguồn đã dùng

- [Evaluating AI agents: Real-world lessons from building agentic systems at Amazon](https://aws.amazon.com/blogs/machine-learning/evaluating-ai-agents-real-world-lessons-from-building-agentic-systems-at-amazon/) là bài AWS ngày 2026-02-18, đã được đọc trực tiếp trong bản ghi trước.
- [Building trust in AI agents](https://aws.amazon.com/blogs/machine-learning/building-trust-in-ai-agents-a-production-ready-evaluation-framework-with-amazon-bedrock-agentcore/) là báo cáo triển khai AWS ngày 2026-10-16, đã được đọc trực tiếp trong bản ghi trước.
- [Evaluate agent performance with AgentCore Evaluations](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html) là tài liệu dịch vụ, đã được đọc trực tiếp trong bản ghi trước.
- [AgentCore Evaluations is now generally available](https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available/) là thông báo dịch vụ, do công cụ nghiên cứu thu thập.
- [Create online evaluation](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/create-online-evaluations.html) là tài liệu dịch vụ, do công cụ nghiên cứu thu thập.
- [Run an A/B test for agents hosted outside of AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/ab-testing-3p-agents.html) là tài liệu dịch vụ, đã được đọc trực tiếp trong bản ghi trước.
- [Failure analysis evaluator](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/builtin-failure-analysis.html) là tài liệu dịch vụ, do công cụ nghiên cứu thu thập.
- [Insights in batch evaluation](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/batch-evaluations-insights.html) là tài liệu dịch vụ, do công cụ nghiên cứu thu thập.
- [Comparative Analysis of Agent Evaluation Frameworks](https://arxiv.org/html/2611.14493v1) là bài nghiên cứu phiên bản v1, đã được đọc trực tiếp trong bản ghi trước.

Bước kiểm tra tiếp theo: đọc lại trực tiếp bốn trang chỉ do công cụ thu thập trước khi dựa vào chi tiết của chúng.

## Nguồn gốc và cách biên tập

Tài liệu này được biên tập trong một phiên Claude Code độc lập, cấu hình với mô hình claude-opus-5-5 và mức effort high.
Phiên này biên tập lại một ca đã được nghiên cứu trước, không chạy lại nghiên cứu web, không mở lại URL và không tái lập thí nghiệm.
Bản ghi nghiên cứu trước nằm tại [bản ghi nghiên cứu AgentEval và Amazon](../raw/agenteval-amazon-evaluation.md).
Bản ghi đó dùng một lượt nghiên cứu sâu tự động và một lần kiểm trực tiếp mười URL, trong đó chín trang đọc được.
Tài liệu này chỉ giữ phần về Amazon cùng nghiên cứu kiểm chứng bộ chấm, và bỏ phần Microsoft AgentEval để ca được tập trung.
Không có triển khai AWS, tài khoản mới, lời gọi mô hình chấm hay tài liệu nội bộ nào được dùng.
Kết luận: mọi con số trong tài liệu đến từ nguồn công khai đã dẫn hoặc từ ví dụ mô phỏng được đánh dấu rõ.
