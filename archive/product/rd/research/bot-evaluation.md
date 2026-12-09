# Đánh giá bot trước khi giao việc tự động

Ngày: 2026-12-09. Trạng thái: đã đối chiếu tài liệu năm hãng; đề xuất trọng tâm kiểm chứng, chưa xác nhận khoảng trống thị trường bằng người dùng.

## Đọc nhanh

- Nhân sự cần biết bot có làm đúng công việc được giao trước khi cho chạy tự động.
- Các hãng đã có sinh ca thử, chấm kết quả, kiểm thao tác và mô phỏng nhiều lượt.
- Chưa đủ bằng chứng để coi đánh giá là phần còn thiếu nhiều nhất trên thị trường.
- Hướng đáng thử là giúp nhân sự xác nhận tiêu chí đúng, hiểu lỗi và quyết định mức tự động phù hợp.
- Bản mẫu dùng kỹ năng có sẵn; bước tiếp theo là thử cách người tạo hiểu và sửa tiêu chí đánh giá.

## Câu hỏi, phạm vi và cách làm

Câu hỏi là phần thử và đánh giá còn cơ hội gì cho người tạo bot không chuyên kỹ thuật.
Quyết định đang chờ là chọn nội dung của chặng đánh giá trong luồng tạo bot tổng quát.
Theo yêu cầu ngày 2026-12-09, bản mẫu giả định đã có kỹ năng phù hợp trên chợ.
Việc tạo kỹ năng nằm ngoài phạm vi; nghiệp vụ cụ thể và mô hình cấp quyền chưa được chốt.
Giai đoạn dựng giao diện chỉ xét luồng lý tưởng, theo phạm vi được xác nhận trong trao đổi.
Các tình huống ngoại lệ được ghi nhận để nghiên cứu sau, không là điều kiện chặn việc dựng luồng này.
Bot thực hiện một công việc theo lịch hoặc sự kiện sau khi được thiết lập, thay cho việc người dùng nhập yêu cầu mỗi lần.

Giới hạn lượt này là một phiên tối đa 60 phút, khảo sát bốn hãng lớn và Glean để đối chiếu góc người dùng doanh nghiệp.
Dùng TinyFish CLI tìm kiếm và đọc trang thông thường, không chạy nghiên cứu sâu hoặc đăng nhập dùng thử sản phẩm.
Sáu truy vấn trả một tập sàng lọc 61 URL duy nhất; đọc toàn văn 11 trang chính thức qua các lượt đọc chính và bổ sung.
Hai trang Salesforce Help không tải được, nên chuyển sang Trailhead và tài liệu nhà phát triển của chính Salesforce.
Không dùng đoạn kết quả tìm kiếm làm bằng chứng thay cho trang đã đọc.

Các nhóm truy vấn:

```text
site:learn.microsoft.com microsoft copilot studio agent evaluation test sets tools expected response
site:docs.cloud.google.com gemini enterprise agent designer test evaluate agents
site:docs.aws.amazon.com bedrock agents evaluations test agent simulation
site:help.salesforce.com Agentforce testing center test scenarios actions evaluation
site:developer.salesforce.com Agentforce Testing Center test generation actions sandbox
site:trailhead.salesforce.com Agentforce Testing Center test expected actions
```

Bằng chứng thuộc cấp B theo [quy ước](../README.md#cấp-bằng-chứng), đọc ngày 2026-12-09.
Bản thu thô và danh mục URL nằm trong `scratch/bot-evaluation/evidence.json`, được Git bỏ qua.
Các tính năng có thể khác nhau theo phiên bản và tài khoản; mô tả hãng chưa chứng minh người không chuyên dùng được.
Kết quả đủ để chọn giả thuyết bản mẫu, chưa đủ để xếp hạng khoảng trống thị trường.

## Các hãng đã làm gì

| Hãng và nơi sử dụng | Khả năng được tài liệu xác nhận | Điều người tạo hoặc đội triển khai vẫn phải quyết định |
| --- | --- | --- |
| [Microsoft Copilot Studio](https://learn.microsoft.com/en-us/microsoft-copilot-studio/analytics-agent-evaluation-create), giao diện tạo bot | Sinh ca từ thiết kế, nguồn kiến thức, cuộc thử hoặc dữ liệu sử dụng; nhập ca thủ công | Nguồn nào đại diện công việc và kết quả nào được coi là đúng |
| [Salesforce Agentforce Studio](https://trailhead.salesforce.com/content/learn/modules/agentforce-agent-testing/use-ai-to-generate-tests), giao diện tạo bộ thử | Sinh tình huống từ các nhóm xử lý và thao tác đã gắn; chạy hàng loạt | Độ đa dạng của ca, trường hợp thuận lợi và bất lợi, chuẩn mong đợi |
| [Google Cloud](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/evaluation-agents), dịch vụ và bộ công cụ phát triển | Chấm kết quả cuối và đường đi qua các tool; có nhiều kiểu đối chiếu chuỗi thao tác | Bộ dữ liệu chuẩn, chuỗi thao tác đúng và kiểu so khớp phù hợp |
| [Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html), hạ tầng phát triển | Chấm dấu vết chạy bằng mô hình AI, có bộ chấm sẵn và tùy chỉnh | Gắn ghi vết cho agent và chọn hoặc định nghĩa cách chấm |
| [Glean](https://docs.glean.com/agents/agent-development-lifecycle/evaluate-agent-quality), hướng dẫn vòng đời bot | Yêu cầu bộ ca có kết quả chuẩn, tình huống thiếu dữ liệu, vượt phạm vi và kiểm quyền | Ngưỡng chất lượng, lỗi không thể chấp nhận và vai trò phải thử |

Google còn có [sinh tình huống và mô phỏng người dùng nhiều lượt](https://docs.cloud.google.com/gemini-enterprise-agent-platform/optimize/evaluation/evaluate-simulated), qua giao diện quản trị hoặc bộ công cụ phát triển.
AWS có [tác nhân mô phỏng người dùng](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/simulation.html) với mục tiêu và đặc điểm được định nghĩa trước.
Không được suy ra rằng toàn bộ tính năng hạ tầng này đã nằm trong luồng tạo bot cho nhân sự thông thường.
Vì vậy, sinh ca thử và mô phỏng tự động là khả năng đã có, không đủ để tự tạo điểm khác biệt.

## Những giới hạn có bằng chứng cụ thể

### Sinh ca từ cấu hình chưa kiểm được mọi điều người giao việc mong muốn

[Microsoft](https://learn.microsoft.com/en-us/microsoft-copilot-studio/analytics-agent-evaluation-create) nói cách sinh câu hỏi từ kiến thức hoặc chủ đề không phù hợp để kiểm khoảng thiếu thông tin.
Đó là giới hạn của phương pháp này, không phải kết luận mọi cách sinh ca tự động đều thiếu như nhau.
Nếu hệ thống hiểu sai mục tiêu rồi tạo ca từ chính cấu hình đó, người giao việc vẫn cần đối chiếu chuẩn mong muốn.
Đây là suy luận cho dự án, chưa được thử với người dùng.
Bản mẫu nên cho người tạo xem và sửa điều kiện đạt trước khi chạy thử.

### Điểm câu trả lời và kết quả thao tác cần đọc riêng

[Microsoft](https://learn.microsoft.com/en-us/microsoft-copilot-studio/analytics-agent-evaluation-overview) tách cách chấm ý nghĩa, từ khóa, tool và tiêu chí tùy chỉnh.
[Salesforce](https://trailhead.salesforce.com/content/learn/modules/agentforce-agent-testing/view-test-results) đưa ví dụ một ca đạt phần câu trả lời nhưng trượt phần thao tác.
Ví dụ đó còn cho thấy kỳ vọng của ca thử có thể cần sửa, không chỉ cấu hình bot.
Do đó, một tỷ lệ đạt chung không đủ giải thích bot đã hoàn thành công việc gì.
Bản mẫu nên nối từng tiêu chí với bằng chứng chạy và phân biệt lỗi của bot với chuẩn đánh giá sai.

### Đánh giá chưa phải cơ chế chặn thao tác vượt quyền

[Glean](https://docs.glean.com/agents/agent-development-lifecycle/evaluate-agent-quality) yêu cầu thử quyền theo nhiều vai trò trước khi chia sẻ.
[Microsoft](https://learn.microsoft.com/en-us/microsoft-copilot-studio/analytics-agent-evaluation-results) ghi rõ cảnh báo thiếu đánh giá hoặc đổi mô hình chưa chặn công bố.
[Salesforce](https://developer.salesforce.com/docs/ai/agentforce/guide/testing-api-get-started.html) ghi việc chạy test có thể thay đổi dữ liệu và chỉ hỗ trợ thử trong môi trường thử nghiệm.
Vượt một bộ ca là bằng chứng quan sát trên bộ ca đó, chưa bảo đảm mọi lần chạy sau đều đúng quyền.
Giới hạn bắt buộc vẫn cần được kiểm trước khi thao tác thật xảy ra.
Không gắn nhãn thử an toàn chỉ vì giao diện có nút chạy thử.

## Cơ hội cho dự án và điều chưa thể kết luận

Giả thuyết đáng thử là giúp người không chuyên đi từ mong muốn công việc tới bằng chứng đủ hiểu để giao quyền tự động.
Trong 11 trang đã đọc, có nhiều cách chấm và mô phỏng; chưa có dữ liệu so sánh độ dễ dùng với nhân sự của dự án.
Vì vậy, chưa thể nói đây là khoảng trống lớn nhất hoặc hãng khác chưa giải quyết được trải nghiệm tương tự.

Các câu hỏi cần kiểm bằng người dùng:

| Câu hỏi | Điều cần quan sát |
| --- | --- |
| Người tạo có xác nhận được chuẩn đúng không? | Họ phát hiện và sửa tiêu chí mà hệ thống hiểu sai |
| Họ có hiểu vì sao bot trượt không? | Họ chỉ được bước sai, dữ liệu sai hoặc kỳ vọng sai từ bằng chứng |
| Họ có phân biệt chất lượng và quyền không? | Họ biết ca trả lời tốt vẫn có thể dùng sai tài khoản, đích hoặc thao tác |
| Họ có nhận ra điều chưa được thử không? | Họ không hiểu một bộ ca đạt là bảo đảm mọi tình huống tương lai |

Đây là câu hỏi chẩn đoán, không thay [bộ chỉ số dự án](../problem/problem-statement.md#7-đo-gì).
Kết quả cần thể hiện ở tự hoàn thành, thời gian, lỗi khai báo và mức tin tưởng; dùng thêm chỉ số thao tác khi có thực thi.
Chỉ ưu tiên phần đánh giá nếu quan sát cho thấy nó thật sự cản việc giao bot chạy tự động.

## Chặng đánh giá nên thử trong bản mẫu

Đây là đề xuất sản phẩm; chưa triển khai giao diện hoặc chốt nghiệp vụ.
Giả định đã có kỹ năng phù hợp, nhưng chuẩn công việc và quyền chạy vẫn phải được xác nhận.

1. Hệ thống đọc mục tiêu, cấu hình, kỹ năng và giới hạn để đề xuất các điều kiện hoàn thành.
2. Người tạo xem, sửa và xác nhận điều kiện đúng trước khi hệ thống chấm.
3. Hệ thống đề xuất ca thường gặp, thiếu dữ liệu, vượt giới hạn và lỗi kết nối; người tạo kiểm ca có liên quan.
4. Bot chạy với dữ liệu mô phỏng hoặc đích thử được xác nhận; giao diện ghi rõ phần nào được mô phỏng.
5. Mỗi ca hiện kết quả mong đợi, kết quả thực tế, thao tác, tài khoản thực hiện và giới hạn đã kiểm.
6. Người tạo sửa cấu hình hoặc chuẩn sai rồi chạy lại cùng bộ ca; giữ lịch sử so sánh.
7. Trước khi kích hoạt, hệ thống tóm tắt phạm vi đã thử, phần chưa thử và cách dừng hoặc chuyển người xử lý.

Với bot chạy theo lịch hoặc sự kiện, phải thử trong điều kiện không có người dùng chat cùng.
Cần kiểm danh tính lúc chạy, nguồn đầu vào, lỗi kết nối và việc chờ duyệt khi người duyệt chưa có mặt.
Đây là yêu cầu dự án cần kiểm tiếp, không phải tuyên bố các hãng đang thiếu khả năng đó.
Giai đoạn sinh ca và chấm điểm không tự thay thế các điều kiện bắt buộc về quyền.
Bước tiếp theo là kiểm xem người tạo có sửa được một tiêu chí sai và giải thích được một ca trượt từ bằng chứng.

## Đánh giá tại mốc và thử cách làm khác

Đây là giả thuyết từ trao đổi ngày 2026-12-09, chưa là kết luận nghiên cứu thị trường hoặc thiết kế đã chốt.
Câu hỏi tương ứng là Q-07 (đánh giá tại mốc) và Q-08 (hiệu lực của phản hồi) trong [danh mục câu hỏi](../questions.md).
Đã xác nhận hệ thống đề xuất mốc và có khả năng áp dụng phản hồi cho các lần chạy sau.
Người dùng chọn mốc cần điểm dừng và có thể góp ý hoặc sửa trực tiếp kết quả trung gian.
Phản hồi áp dụng theo điều kiện; bot phải tự chạy lại các ca liên quan mà không nhận trợ giúp rồi người tạo xác nhận.
Chưa chốt kịch bản minh họa, nội dung kết quả được sửa và điểm dừng còn giữ khi vận hành.
Để dựng luồng lý tưởng, có thể chuẩn bị sẵn ca thử và phản hồi có điều kiện rõ ràng.
Đây là cách minh họa tương tác; chưa chứng minh khả năng tự sinh ca hoặc tự hiểu phản hồi bất kỳ.

Mốc là trạng thái có thể kiểm tra, còn sự kiện là bằng chứng hệ thống ghi nhận khi chạy.
Một bước là hoạt động để đi tới mốc; nhiều cách làm có thể đạt cùng mốc nếu không vi phạm thứ tự bắt buộc.
Lần chạy chỉ đạt khi kết quả cuối và các điều kiện bắt buộc đều đạt, đồng thời không vi phạm giới hạn đã khai.
Một điểm đang chờ người xem chưa phải bằng chứng lần chạy đã hoàn thành.

Luồng đánh giá đề xuất:

1. Hệ thống đề xuất kết quả mong muốn, các mốc và bằng chứng cần có để người tạo đối chiếu.
2. Chọn mốc cần người xem trước khi thử, hoặc gắn điểm dừng cho lần thử tiếp theo từ lịch sử đã quan sát.
3. Chạy tới mốc và giữ kết quả trung gian, đầu vào, thao tác cùng điều kiện đạt để đối chiếu.
4. Người xem cho tiếp tục, góp ý để bot làm lại, sửa trực tiếp kết quả hoặc dừng và đánh dấu chưa đạt.
   Giữ bằng chứng về phần người sửa; kết quả có trợ giúp chưa thay cho lần kiểm tra bot tự làm.
5. Thử cách khác trên trạng thái hoặc dữ liệu có thể tái tạo an toàn; giữ bản gốc để so sánh.
6. Nếu muốn dùng phản hồi cho các lần sau, làm rõ điều kiện áp dụng và tạo đề xuất sửa cấu hình bot.
7. Bot tự chạy lại các ca liên quan mà không nhận trợ giúp; sau khi đạt, người tạo xác nhận.

Không tự sửa kỹ năng trên chợ hoặc coi một nhận xét là lệnh thay đổi vĩnh viễn.
Nhận xét để cải thiện, cho ca thử tiếp tục và cho phép thao tác thật là các quyết định cần phân biệt.
Gate bảo vệ thao tác phải dừng trước khi gửi lệnh; nếu thao tác đề xuất thay đổi thì phải được xét duyệt lại.
Chưa quyết định điểm dừng trong thử nghiệm nào sẽ được giữ khi bot vận hành tự động.
Bước tiếp theo là chọn kịch bản, xác định kết quả được sửa và chốt hiệu lực điểm dừng sau khi kích hoạt.
Phương án cụ thể cho bốn lựa chọn đó nằm trong chặng 2 tới 4 của [kịch bản bot tóm tắt cuộc họp](../design/bot-syncup-tutorial.md#chặng-2-thử-và-tự-nhận-ra-chỗ-sai).
Đây là đề xuất để dựng tương tác, chưa là kết quả kiểm chứng hoặc quyết định đã xác nhận.

## Nguồn và đoạn đối chiếu

Ngày đọc chung là 2026-12-09; ngày nguồn ghi dưới đây chỉ khi trang cung cấp.
Một số trang Microsoft kèm thông báo quyền truy cập nhưng vẫn trả nội dung hướng dẫn đầy đủ.
Các đoạn ngắn được kiểm lại bằng [kịch bản nguồn](../checks/bot-evaluation.sh).

| Nguồn | Ngày nguồn | Đoạn đối chiếu ngắn |
| --- | --- | --- |
| [Microsoft: Choose methods](https://learn.microsoft.com/en-us/microsoft-copilot-studio/analytics-agent-evaluation-overview) | Chưa rõ | `Tool use tests if the agent used specific tools` |
| [Microsoft: Create tests](https://learn.microsoft.com/en-us/microsoft-copilot-studio/analytics-agent-evaluation-create) | Chưa rõ | `it isn't good for testing information gaps` |
| [Microsoft: View results](https://learn.microsoft.com/en-us/microsoft-copilot-studio/analytics-agent-evaluation-results) | Chưa rõ | `These warnings don't block you from publishing.` |
| [Salesforce: Generate tests](https://trailhead.salesforce.com/content/learn/modules/agentforce-agent-testing/use-ai-to-generate-tests) | Chưa rõ | `Testing agents can modify CRM data.` |
| [Salesforce: View results](https://trailhead.salesforce.com/content/learn/modules/agentforce-agent-testing/view-test-results) | Chưa rõ | `The failure is due to the wrong expectation.` |
| [Salesforce: Testing API](https://developer.salesforce.com/docs/ai/agentforce/guide/testing-api-get-started.html) | Chưa rõ | `Agent testing is available only in sandboxes.` |
| [Google: Evaluate agents](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/evaluation-agents) | Trang ghi 2026-11-04 | `sequence of tool calls` |
| [Google: Simulate behavior](https://docs.cloud.google.com/gemini-enterprise-agent-platform/optimize/evaluation/evaluate-simulated) | Trang ghi 2026-09-22 | `Generate Scenarios:` |
| [AWS: Evaluations](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/evaluations.html) | Chưa rõ | `both built-in and custom evaluators` |
| [AWS: Simulation](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/simulation.html) | Chưa rõ | `An LLM-backed actor plays the role of an end user` |
| [Glean: Evaluate quality](https://docs.glean.com/agents/agent-development-lifecycle/evaluate-agent-quality) | TinyFish trả 2026-11-16 | `Permission testing is mandatory` |

Kết quả cập nhật Q-05 (đánh giá có phải phần thiếu nhất), Q-06 (xác nhận chuẩn đánh giá) và Q-11 (danh tính khi bot tự chạy) trong [danh mục câu hỏi](../questions.md).
Muốn khẳng định giá trị với nhân sự, cần phép thử người dùng thay cho việc chỉ bổ sung tính năng đánh giá.
