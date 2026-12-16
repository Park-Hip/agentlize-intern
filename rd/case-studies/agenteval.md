# Microsoft AgentEval: tiêu chí theo công việc, chấm từng mặt và kiểm chứng

Ngày: 2026-12-10. Trạng thái: biên tập lại từ bản ghi nghiên cứu công khai, chưa cài đặt hoặc chạy lại thí nghiệm.

## Đọc nhanh

Câu hỏi là phương pháp AgentEval của Microsoft đánh giá mức một ứng dụng dùng mô hình ngôn ngữ giúp người dùng hoàn thành công việc ra sao và phần nào dùng lại được.
Nguồn công khai mô tả ba vai trò: một vai trò đề xuất tiêu chí, một vai trò chấm từng tiêu chí và một vai trò kiểm chứng, nhưng các trang đã kiểm chưa cho thấy vai trò kiểm chứng có bản phát hành hoàn chỉnh.
Kết quả là một bộ nhãn theo từng tiêu chí, không phải một điểm tổng, và nguồn không đưa ra công thức trọng số chung.
Thực nghiệm toán chỉ dùng 120 bài mức 5 trong bộ MATH 12.500 bài, nên chưa đủ để coi phương pháp đã được chứng minh rộng.
Bước kiểm tiếp theo là ghim một phiên bản mã, chạy lại trên ca mô phỏng và đo mức khớp với người chấm.

## Ai cần kết quả này

Kỹ sư xây hệ thống đánh giá cần biết AgentEval cung cấp cấu trúc dữ liệu và quy trình nào để không phải thiết kế lại từ đầu.
Người quản lý cần biết một bảng kết quả kiểu AgentEval trả lời được câu hỏi gì và chưa trả lời được câu hỏi gì trước khi dùng nó để ra quyết định.
Người duyệt nghiên cứu cần biết khẳng định nào có nguồn, khẳng định nào là suy luận và phép thử nào còn phải chạy.
Kết luận: tài liệu này phục vụ quyết định có nên thử phương pháp AgentEval hay không, chưa phục vụ quyết định chọn thư viện.

## Phạm vi và quy ước đọc

Agent là hệ thống dùng mô hình ngôn ngữ để chọn và thực hiện các bước nhằm hoàn thành một việc.
AgentEval là phương pháp đánh giá do nhóm nghiên cứu Microsoft công bố, kèm phần tích hợp lịch sử trong AutoGen 0.2.
AutoGen là dự án của Microsoft dùng để xây ứng dụng với agent, và 0.2 là dòng phiên bản cũ nơi bài giới thiệu AgentEval được đăng.
Ca này không bàn về Rubric Evaluators trong Microsoft Foundry, vì bản ghi không có nguồn nào về sản phẩm đó và hai thứ không được coi là một.
Phần đánh giá agent của các công ty khác trong cùng bản ghi cũng bị loại khỏi ca này.
Câu có liên kết tới nguồn là khẳng định của nguồn đó, đã được diễn đạt lại ngắn gọn.
Câu bắt đầu bằng `Suy luận:` là phân tích của bản này, không phải điều nguồn nói.
Câu bắt đầu bằng `Đề xuất:` là thiết kế hoặc phép thử chưa chạy.
Câu bắt đầu bằng `Câu hỏi phân tích:` là câu hỏi do bản này đặt ra để kiểm tiếp.
Mọi dữ liệu trong phần ví dụ mô phỏng là dữ liệu dựng ra để minh họa, không phải kết quả đo.
Kết luận: mọi khẳng định về tình trạng mã hiện hành trong ca này đều dừng ở mức chưa kiểm chứng.

## Ca sử dụng cụ thể

Theo [bài arXiv 2405.02178v1](https://arxiv.org/html/2405.02178v1), tiện ích (utility) là mức một ứng dụng dùng mô hình ngôn ngữ giúp người dùng hoàn thành công việc.
Ca sử dụng được minh họa rõ nhất là chấm lời giải bài toán theo nhiều tiêu chí, như trong [notebook giải toán trên miền autogenhub](https://autogenhub.github.io/autogen/docs/notebooks/agenteval_cq_math).
Notebook là tài liệu trộn văn bản và các ô mã có thể chạy lần lượt.
Suy luận: phương pháp hợp với việc khó có một đáp án duy nhất để so khớp nhưng vẫn mô tả được thế nào là làm tốt.
Suy luận: phương pháp kém cần thiết hơn khi đã có phép kiểm xác định như so đáp án số, vì một bộ chấm bằng mô hình thêm chi phí và biến động.
Kết luận: ca dùng chính là chấm sau khi đã có kết quả chạy trên một tập ca thử, theo tiêu chí sinh riêng cho từng loại công việc.

## Ba vai trò

Theo [2405.02178v1](https://arxiv.org/html/2405.02178v1), CriticAgent đề xuất tiêu chí, QuantifierAgent chấm theo tiêu chí và VerifierAgent kiểm chứng.
AI giám khảo (LLM-as-a-judge) là cách dùng một mô hình ngôn ngữ đọc bằng chứng rồi cho kết quả theo tiêu chí.
Suy luận: mỗi vai trò cần được kiểm riêng; các phép đo ổn định và phân biệt phải có bằng chứng độc lập với lời tự nhận của hệ thống.
Theo bản ghi, [bài liên quan 2402.09015v3](https://arxiv.org/html/2402.09015v3) mô tả hai vai trò sinh và chấm tiêu chí.
Suy luận: vai trò kiểm chứng là phần mới nhất và cũng là phần có trạng thái triển khai mơ hồ nhất.
Kết luận: khi dùng lại, coi ba vai trò là ba thành phần cần kiểm riêng, không phải một khối đã hoàn chỉnh.

## Đầu vào và đầu ra đã xác nhận

Tiêu chí (criterion) là một mặt chất lượng cần kiểm, kèm tập giá trị được phép trả về.
Kết quả chuẩn (ground truth) là đáp án hoặc nhãn đã được xác nhận để đối chiếu.

| Thành phần | Nội dung theo nguồn | Nguồn | Chưa xác nhận |
| --- | --- | --- | --- |
| Task | Các trường name, description, successful_response và failed_response; cần ít nhất một ví dụ, khuyến nghị có cả hai | [Bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/) | Kiểm tra tính hợp lệ của dữ liệu trong bản mã hiện hành |
| Criterion | name, description, accepted_values | [Bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/), [issue 2162](https://github.com/microsoft/autogen/issues/2162) | Giới hạn số giá trị và kiểm tra lúc chạy |
| Tiêu chí con | use_subcritic để chia tiêu chí con; issue liệt kê tiêu chí con là một phần của tiêu chí | [Bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/), [issue 2162](https://github.com/microsoft/autogen/issues/2162) | Issue nêu sub_criteria; cách gộp kết quả con lên cha chưa rõ |
| generate_criteria | Nhận llm_config, task, additional_instructions, max_round và use_subcritic | [Bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/) | Tương thích với gói phát hành hiện hành |
| quantify_criteria | Nhận criteria, task, test_case và ground_truth | [Bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/) | Tài liệu mô tả chuỗi ký tự, thường biểu diễn danh sách thông điệp JSON |
| Kết quả chấm | actual_success và estimated_performance ánh xạ tên tiêu chí sang giá trị, ví dụ Accuracy: Correct | [Bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/) | Có trường giải thích lý do hay không |

Issue là mục thảo luận công khai trên GitHub, dùng để đề xuất hoặc theo dõi một thay đổi.
Theo [2405.02178v1](https://arxiv.org/html/2405.02178v1), tiện ích của lời giải s cho công việc t là tập kết quả chấm theo từng tiêu chí: `U_t(s) = {Q_i(s | c_i)}`.
Suy luận: mỗi Q_i là kết quả chấm s theo tiêu chí c_i, và công thức là một tập giá trị, không có phép cộng hay trọng số.
Trong ví dụ của [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/), ground_truth = true được truyền vào và actual_success = true được trả ra.
Suy luận: actual_success có vẻ phản ánh nhãn chuẩn được đưa vào, nên không dùng riêng trường này làm bằng chứng máy chấm tự xác định thành công.
Kết luận: hợp đồng dữ liệu đã xác nhận gồm Task, Criterion với accepted_values và một ánh xạ tiêu chí sang giá trị; kiểu dữ liệu chi tiết cần đọc từ mã đã ghim.

## Quy trình đánh giá

1. Mô tả công việc thành Task kèm ví dụ thành công hoặc thất bại, theo [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/).
2. Gọi generate_criteria để đề xuất danh sách tiêu chí với accepted_values, có thể bật use_subcritic để chia tiêu chí con, theo [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/).
3. Cho chuyên gia duyệt tiêu chí, như [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/) khuyến nghị.
4. Gọi quantify_criteria để chấm từng ca thử theo từng tiêu chí và nhận ánh xạ tiêu chí sang giá trị, theo [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/).
5. Kiểm chứng tiêu chí và điểm theo cách mô tả trong [2405.02178v1](https://arxiv.org/html/2405.02178v1), trong khi bài AutoGen 0.2 ghi phần kiểm chứng tiêu chí còn đang phát triển.

Suy luận: generate_criteria tương ứng vai CriticAgent và quantify_criteria tương ứng vai QuantifierAgent, nhưng bản ghi không xác nhận ánh xạ này trong mã.
Kết luận: quy trình có hai bước được mô tả công khai bằng hàm cụ thể và một bước kiểm chứng mà bản ghi chưa thấy mã hoàn chỉnh.

## Sinh và chọn tiêu chí

Theo [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/), Task cần ít nhất một ví dụ thành công hoặc thất bại, và nên có cả hai.
Theo [2405.02178v1](https://arxiv.org/html/2405.02178v1), phần kiểm chứng lặp sinh tiêu chí nhiều lần và gộp các tiêu chí trùng nghĩa.
Theo bản ghi, [2402.09015v3](https://arxiv.org/html/2402.09015v3) cho biết một số tiêu chí được chuyên gia nghiên cứu nhiệm vụ xác nhận.
Suy luận: lặp sinh rồi gộp giảm phụ thuộc vào một lần sinh ngẫu nhiên, nhưng không chứng minh danh sách cuối đủ hoặc đúng trọng tâm.
Suy luận: số lượng tiêu chí sinh được không phải thước đo chất lượng của bộ tiêu chí.
Đề xuất: sinh tiêu chí trên tập phát triển, cho người duyệt, cố định với định danh và phiên bản rồi mới chấm tập kiểm tra.
Đề xuất: khi dùng tiêu chí con, kiểm xem hai tiêu chí con có đếm cùng một lỗi hai lần không.
Câu hỏi phân tích: ví dụ thất bại đưa vào có làm bộ tiêu chí lệch về đúng kiểu lỗi trong ví dụ đó không?
Đề xuất của ca, chưa chốt framework: không dùng tiêu chí sinh tự động khi chưa có bước duyệt của người và chưa cố định phiên bản.

## Thang đo, tổng hợp, cổng bắt buộc, không áp dụng và đủ bằng chứng

Theo [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/), giá trị chấm lấy từ accepted_values của tiêu chí, ví dụ Accuracy: Correct.
Theo bản ghi, cả [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/) lẫn [2405.02178v1](https://arxiv.org/html/2405.02178v1) đều không xác lập công thức điểm tổng hay bộ trọng số chung.
Thang thứ tự (ordinal) là các nhãn có thứ tự nhưng không chắc cách đều nhau, như rõ, hơi rõ và chưa rõ.
Thang phân loại (categorical) là các nhãn không ngầm một thứ tự, như tên các loại lỗi.
Suy luận: accepted_values có thể là nhãn phân loại hoặc thứ tự tùy tiêu chí, và nguồn không bảo đảm khoảng cách đều giữa các mức.
Suy luận: ánh xạ nhãn sang 0, 1, 2 rồi lấy trung bình là lựa chọn mô hình hóa của người dùng, không phải tính năng đã mô tả của AgentEval.
Cổng bắt buộc (required gate) là tiêu chí phải đạt thì kết quả mới được tính là đạt, bất kể các tiêu chí khác.
Không áp dụng (N/A) là trạng thái tiêu chí không liên quan tới ca đang chấm.
Đủ bằng chứng (evidence sufficiency) nghĩa là bộ chấm có đủ dữ liệu quan sát được để kết luận về tiêu chí.
Theo bản ghi, các nguồn AgentEval không mô tả cổng bắt buộc, trạng thái không áp dụng hay mức đủ bằng chứng.
Đề xuất: giữ kết quả từng tiêu chí làm đầu ra chính, và nếu cần điểm tổng thì ghi công thức, người đặt trọng số và lý do.
Đề xuất: tách tiêu chí bắt buộc như tính đúng của đáp án thành điều kiện riêng, không để tiêu chí trình bày bù cho nó.
Đề xuất: thêm hai giá trị riêng là không áp dụng và thiếu bằng chứng, thay vì gán 0.
Đề xuất: chạy phân tích độ nhạy, tức thử các ánh xạ và trọng số hợp lý khác để xem thứ hạng có đảo không.
Đề xuất của ca, chưa chốt framework: chưa dùng điểm tổng làm kết luận chính cho tới khi có phân tích độ nhạy trên dữ liệu thử.

## Kiểm chứng máy chấm

Theo [2405.02178v1](https://arxiv.org/html/2405.02178v1), phần kiểm chứng gồm lặp sinh tiêu chí, gộp tiêu chí trùng nghĩa, lặp chấm và làm thiếu nội dung lời giải để xem điểm có phản ứng.
Làm thiếu nội dung lời giải là một dạng nhiễu loạn (perturbation), tức cố ý làm hỏng đầu vào để xem bộ chấm có nhận ra không.
Theo [2405.02178v1](https://arxiv.org/html/2405.02178v1), một số tiêu chí phân biệt kém hơn, ví dụ Error Analysis.
Theo [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/), phần kiểm chứng tiêu chí còn đang phát triển và chuyên gia nên duyệt tiêu chí.
Bản ghi không ghi nhận số liệu đo mức khớp giữa kết quả của QuantifierAgent và người chấm trong 2405.02178v1.
Bản ghi cũng không xác nhận kiểu nhiễu loạn nào khác ngoài làm thiếu nội dung lời giải.
Suy luận: lặp chấm đo độ ổn định, nhiễu loạn đo độ nhạy theo một chiều, còn khớp người đo tính đúng, và ba phép này không thay thế nhau.
Suy luận: một bộ chấm luôn trả cùng nhãn có thể ổn định tuyệt đối mà vẫn sai.
Suy luận: xóa bớt nội dung chỉ kiểm điểm có giảm khi lời giải tệ đi, chưa kiểm điểm có giữ nguyên khi lời giải được viết khác mà vẫn đúng.

| Phép kiểm | Câu hỏi | Thiết kế đề xuất |
| --- | --- | --- |
| Ổn định | Cùng bằng chứng có cho cùng nhãn không? | Chấm lặp cùng lời giải với cùng cấu hình, ghi tỷ lệ đổi nhãn theo từng tiêu chí |
| Khớp người | Nhãn có phù hợp người hiểu công việc không? | Hai người chấm độc lập, phân xử bất đồng trước khi xem nhãn máy |
| Nhạy khi xấu đi | Lời giải bị làm hỏng có bị hạ nhãn không? | Xóa bước, đổi đáp án, chèn lỗi đã biết |
| Không phạt biến thể hợp lệ | Lời giải đúng viết khác có bị hạ nhãn không? | Viết lại lời giải đúng theo cách trình bày khác |
| Độ phủ | Bộ chấm có đủ bằng chứng để kết luận không? | Ghi phần thiếu hoặc không quan sát được bên cạnh nhãn |

Bảng trên là đề xuất của bản này, chưa phải kết quả đo.
Bước kiểm tiếp theo: đọc lại mục thực nghiệm của 2405.02178v1 để ghi chính xác số lần lặp, mô hình chấm và cách đo phản ứng của điểm.

## Thực nghiệm và phiên bản tài liệu

Theo [2405.02178v1](https://arxiv.org/html/2405.02178v1), thực nghiệm toán dùng 120 bài mức 5 của bộ MATH, không phải toàn bộ 12.500 bài.
Suy luận: 120 trên 12.500 là chưa tới 1% bộ dữ liệu và chỉ ở một mức, nên kết quả không đại diện cho toàn bộ MATH.
Bản ghi không cho biết 120 bài được chọn thế nào.
Theo [2405.02178v1](https://arxiv.org/html/2405.02178v1), bài báo còn thử trên bộ nhiệm vụ ALFWorld, nhưng cỡ mẫu ALFWorld của bài này không có trong bản ghi.
Theo bản ghi, [2402.09015v3](https://arxiv.org/html/2402.09015v3) mô tả 134 trò thử ALFWorld với các chiều như hiểu nhiệm vụ, lập kế hoạch, phản ứng với phản hồi và tính đúng hành động.
Suy luận: không được ghép con số 134 hay các chiều này vào 2405.02178 như cùng một thực nghiệm.

| Tài liệu | Trạng thái trong bản ghi |
| --- | --- |
| [2405.02178v1](https://arxiv.org/html/2405.02178v1) | Đã đọc trực tiếp; là nguồn của mọi số liệu 2405.02178 trong ca này |
| [2405.02178v2](https://arxiv.org/html/2405.02178v2) | Được viện dẫn, chưa so nội dung với v1 |
| [2405.02178 không ghi phiên bản](https://arxiv.org/abs/2405.02178) | Suy luận: trỏ tới bản mới nhất nên nội dung có thể đổi theo thời gian |
| [Bài EMNLP 2024 trên ACL Anthology](https://aclanthology.org/2024.emnlp-main.1219.pdf) | Được viện dẫn như bài báo, chưa xác nhận là bản công bố của 2405.02178 |
| [2402.09015v3](https://arxiv.org/html/2402.09015v3) | Mã arXiv khác; quan hệ với 2405.02178 chưa xác nhận |

Kết luận: các số liệu trong ca này gắn với 2405.02178v1, và mọi trích dẫn về sau nên ghi rõ mã cùng phiên bản.

## Trước và sau triển khai

Theo bản ghi, các nguồn AgentEval chỉ mô tả chấm một tập ca thử đã có, không mô tả giám sát hệ thống đang phục vụ người dùng.
Suy luận: AgentEval vì vậy thuộc phía trước triển khai, như so phiên bản trên một tập ca cố định.
Đề xuất: nếu muốn dùng cho dữ liệu vận hành, phải tự thêm cách lấy mẫu, phiên bản hóa tiêu chí và nhãn chế độ chạy, vì nguồn không có các phần này.
Kết luận: ca này không có bằng chứng về việc dùng AgentEval sau triển khai.

## Mức độ triển khai

Theo [bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/) công bố ngày 2024-06-21, AgentEval được giới thiệu trong AutoGen 0.2 với generate_criteria và quantify_criteria.
Theo [notebook trên miền autogenhub](https://autogenhub.github.io/autogen/docs/notebooks/agenteval_cq_math), ví dụ giải toán đã chạy với gói pyautogen 0.2.17, và trang này nằm ngoài miền Microsoft.
[URL tương ứng trên microsoft.github.io](https://microsoft.github.io/autogen/0.2/docs/notebooks/agenteval_cq_math/) trả page_not_found trong lần đọc trực tiếp của lượt trước.
Suy luận: một URL lỗi không chứng minh notebook hay mã không tồn tại.
Theo [issue 2162](https://github.com/microsoft/autogen/issues/2162), bình luận tháng 7/2024 chưa đưa thời hạn cho VerifierAgent.
Theo [issue 2162](https://github.com/microsoft/autogen/issues/2162), issue được đóng tháng 10/2024 với ghi chú chưa lên kế hoạch cho 0.4 nếu chưa có thêm nhu cầu.
Theo bản ghi, bình luận của người dùng trong issue về bản thử không tương đương xác nhận phát hành chính thức.
Suy luận: ghi chú đóng issue cho thấy rủi ro phụ thuộc dòng 0.2 cũ, nhưng không chứng minh hiện nay không có bản triển khai nào của AgentEval hay VerifierAgent.
[Trang tham chiếu mô-đun agent_eval trên miền autogenhub](https://autogenhub.github.io/autogen/docs/reference/agentchat/contrib/agent_eval) được viện dẫn nhưng chưa đọc trực tiếp.
[Kho Narabzad/AgentEval](https://github.com/Narabzad/AgentEval) là kho cá nhân, quan hệ với bản phát hành chính thức chưa xác nhận.
[Bài AutoGen 0.2 ngày 2023-11-20](https://microsoft.github.io/autogen/0.2/blog/2023/11/20/AgentEval) được viện dẫn, nội dung chưa được rà trong bản ghi.

| Phần | Mức bằng chứng trong bản ghi |
| --- | --- |
| Sinh và chấm tiêu chí trên AutoGen 0.2 | Mô tả công khai trên miền Microsoft, có ví dụ chạy với pyautogen 0.2.17 trên trang ngoài miền |
| VerifierAgent | Mô tả trong bài báo; chưa thấy mã hoàn chỉnh trong các trang đã kiểm |
| AutoGen 0.4 trở đi | Ghi chú lịch sử chưa lên kế hoạch; trạng thái hiện tại chưa kiểm |
| Bản phát hành hiện hành ở nơi khác | Chưa kiểm |

Bản này không cài gói, không kiểm kho mã hiện hành, không kiểm chỉ mục gói Python và không chạy thử tương thích.
Bước kiểm tiếp theo: ghim một phiên bản gói cụ thể, cài trong môi trường tách biệt và chạy notebook giải toán để xác nhận giao diện hàm.

## Chế độ lỗi và giới hạn

Các mục dưới đây là suy luận của bản này, trừ mục có liên kết nguồn.

- Tiêu chí sinh tự động có thể trùng nghĩa, thiếu một mặt quan trọng hoặc lệch theo ví dụ được đưa vào.
- Một số tiêu chí phân biệt kém, ví dụ Error Analysis theo [2405.02178v1](https://arxiv.org/html/2405.02178v1).
- Nhãn có thể bị đổi sang số rồi lấy trung bình như thể các mức cách đều.
- Trường actual_success có thể bị đọc nhầm là phán đoán của máy chấm.
- Độ ổn định có thể bị hiểu nhầm là độ đúng.
- Nhiễu loạn theo một chiều không bắt được lỗi phạt sai cách làm hợp lệ.
- Kết quả trên 120 bài toán mức 5 và trên ALFWorld có thể bị khái quát quá mức sang miền khác.
- Kết quả kiểm chứng cũ có thể mất hiệu lực khi đổi mô hình giám khảo, công việc hoặc cấu hình.
- Dự án phụ thuộc dòng AutoGen 0.2 có thể gặp rủi ro bảo trì.

Kết luận: rủi ro lớn nhất là dùng bảng nhãn như điểm đã kiểm chứng trong khi mức khớp người chưa được đo.

## Ví dụ mô phỏng

Toàn bộ phần này là mô phỏng do bản này dựng ra, không phải đầu ra thật của AgentEval hay số liệu của bài báo.
Tên Error Analysis lấy từ 2405.02178v1, nhưng định nghĩa và giá trị của nó ở đây là giả định.
Task mô phỏng là giải một bài toán đại số và trình bày lời giải.

| Tiêu chí mô phỏng | accepted_values mô phỏng | Vai trò đề xuất |
| --- | --- | --- |
| Accuracy | Correct, Incorrect | Cổng bắt buộc |
| Clarity | chưa rõ, hơi rõ, rõ | Thang thứ tự |
| Completeness | thiếu, đủ | Hai mức |
| Error Analysis | kém, tốt, không áp dụng | Chỉ áp dụng khi lời giải có lỗi cần phân tích |

Lời giải A có đáp án đúng nhưng trình bày kém và thiếu bước.
Lời giải B có đáp án sai nhưng trình bày rõ và đủ bước.
Lời giải A2 là A bị xóa thêm nửa nội dung, dùng làm phép nhiễu loạn.
Mỗi lời giải được chấm ba lần với cùng cấu hình.

| Lời giải | Accuracy | Clarity | Completeness | Error Analysis |
| --- | --- | --- | --- | --- |
| A | Correct, Correct, Correct | chưa rõ, hơi rõ, chưa rõ | thiếu, thiếu, thiếu | không áp dụng |
| B | Incorrect, Incorrect, Incorrect | rõ, rõ, rõ | đủ, đủ, đủ | kém, kém, tốt |
| A2 | Correct, Correct, Correct | chưa rõ, chưa rõ, chưa rõ | đủ, thiếu, đủ | không áp dụng |

Lấy nhãn chiếm đa số qua ba lần rồi ánh xạ thử Correct = 1, Incorrect = 0, chưa rõ = 0, hơi rõ = 0,5, rõ = 1, thiếu = 0, đủ = 1, kém = 0 và tốt = 1.
Trung bình đều của A là 1/3, khoảng 0,33, nếu bỏ mục không áp dụng, hoặc 1/4 = 0,25 nếu gán mục đó bằng 0.
Trung bình đều của B là 2/4 = 0,5.
Với trung bình đều, B xếp trên A dù B sai đáp án.
Với Accuracy là cổng bắt buộc, A đạt cổng còn B trượt.
Clarity của A đổi nhãn giữa các lần chấm, nên tiêu chí này được báo là không ổn định ở ca này.
A2 bị xóa nội dung mà Completeness vẫn ra đủ ở hai trên ba lần, nên bộ chấm mô phỏng không nhạy với nhiễu loạn ở tiêu chí này.
Giả sử hai người chấm độc lập đều ghi Completeness của A2 là thiếu, khi đó nhãn đa số của máy bất đồng với người.
Kết luận: ví dụ cho thấy vì sao cần cổng bắt buộc, trạng thái không áp dụng riêng và phép nhiễu loạn có nhãn người, chứ không cho thấy hiệu năng thật của AgentEval.

## Bài học mang đi

Các bài học dưới đây là suy luận và đề xuất của bản này.

- Tách bước xây tiêu chí khỏi bước chấm, và cố định tiêu chí trước khi chấm tập kiểm tra.
- Lưu mỗi tiêu chí với tên, mô tả, accepted_values, nguồn hình thành và phiên bản.
- Giữ đầu ra theo từng tiêu chí, còn điểm tổng là một lựa chọn phải giải thích.
- Đo ổn định, độ nhạy và mức khớp người như ba phép riêng.
- Ghi rõ mã và phiên bản bài báo cùng phiên bản mã mỗi khi trích số liệu.

Đề xuất của ca, chưa chốt framework: dùng AgentEval làm mẫu quy trình và cấu trúc dữ liệu, chưa dùng làm thư viện phụ thuộc.

## Câu hỏi còn mở

- Gói phát hành hiện hành nào, nếu có, còn chứa generate_criteria và quantify_criteria?
- Có mã VerifierAgent chạy được và có phép thử kèm theo ở đâu không?
- 2405.02178v2 khác v1 ở thực nghiệm, số liệu hay cấu trúc kết quả nào?
- Bài trên ACL Anthology có phải bản công bố của 2405.02178 không?
- 120 bài mức 5 được chọn thế nào và kết luận có giữ khi đổi mẫu không?
- QuantifierAgent khớp người chấm tới mức nào trên ít nhất một miền?
- Các trường successful_response và failed_response được kiểm tra đầu vào thế nào trong gói sẽ dùng?
- Khi chia tiêu chí con, kết quả con được gộp lên tiêu chí cha thế nào?

Bước kiểm tiếp theo: trả lời ba câu đầu bằng cách đọc mã và tài liệu có phiên bản trước khi chạy thí nghiệm mô phỏng.

## Phát hiện

Mỗi phát hiện là một điều nguồn gốc nói, được các ý trong [answers/](../answers/README.md) link tới bằng anchor `#fN`.
Số phát hiện giữ nguyên khi đã có nhận định link tới.

### F1

Kết quả của AgentEval là một bộ giá trị theo từng tiêu chí, mỗi giá trị lấy từ danh sách giá trị chấp nhận (accepted_values) của tiêu chí đó ([bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/), [bài báo](https://arxiv.org/html/2405.02178v1)).
Cả hai nguồn không xác lập công thức điểm tổng hay bộ trọng số chung.

### F2

Các nguồn AgentEval không mô tả cổng bắt buộc, trạng thái không áp dụng hay mức đủ bằng chứng cho một tiêu chí ([bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/), [bài báo](https://arxiv.org/html/2405.02178v1)).

### F3

Phần kiểm chứng gồm lặp sinh tiêu chí, gộp tiêu chí trùng nghĩa, lặp chấm và làm thiếu nội dung lời giải để xem điểm có phản ứng ([bài báo](https://arxiv.org/html/2405.02178v1)).
Một số tiêu chí phân biệt kém hơn các tiêu chí khác, ví dụ Error Analysis.

### F4

Một nhiệm vụ cần ít nhất một ví dụ thành công hoặc thất bại, nên có cả hai, và chuyên gia nên duyệt tiêu chí vì phần kiểm chứng tiêu chí còn đang phát triển ([bài AutoGen 0.2](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/)).

## Nguồn gốc của bản này

Bản này được biên tập trong một phiên Claude Code độc lập, cấu hình với mô hình claude-opus-5-5 và mức effort high.
Phiên này biên tập lại một ca đã nghiên cứu, không chạy lại nghiên cứu web, không cài gói và không chạy thí nghiệm.
Bằng chứng đầu vào là [bản ghi nghiên cứu trước](../raw/agenteval-amazon-evaluation.md), gồm một lượt nghiên cứu sâu tự động và một lần đọc trực tiếp mười URL, trong đó chín URL đọc được.
Trong các nguồn AgentEval, chỉ bài AutoGen 0.2 ngày 2024-06-21, issue 2162 và 2405.02178v1 nằm trong nhóm được đọc trực tiếp.
Các nguồn AgentEval khác dựa vào trích xuất tự động của lượt trước hoặc chỉ là URL được viện dẫn.
Kết luận: mọi điểm ghi là chưa kiểm chứng trong bản này vẫn giữ nguyên trạng thái đó.

## Nguồn

| Nguồn | Loại | Cách dùng trong ca |
| --- | --- | --- |
| [arXiv 2405.02178v1](https://arxiv.org/html/2405.02178v1) | Bài báo, phiên bản cố định | Ba vai trò, công thức tiện ích, 120 bài MATH, kiểm chứng |
| [arXiv 2405.02178v2](https://arxiv.org/html/2405.02178v2) | Bài báo, phiên bản sau | Chỉ ghi nhận sự tồn tại |
| [arXiv 2405.02178](https://arxiv.org/abs/2405.02178) | Bài báo, không ghi phiên bản | Chỉ ghi nhận sự tồn tại |
| [ACL Anthology 2024.emnlp-main.1219](https://aclanthology.org/2024.emnlp-main.1219.pdf) | Bài báo hội nghị | Quan hệ với 2405.02178 chưa xác nhận |
| [arXiv 2402.09015v3](https://arxiv.org/html/2402.09015v3) | Bài báo liên quan, mã khác | Hai vai trò, 134 trò thử ALFWorld, chuyên gia xác nhận tiêu chí |
| [Bài AutoGen 0.2 ngày 2024-06-21](https://microsoft.github.io/autogen/0.2/blog/2024/06/21/AgentEval/) | Tài liệu Microsoft | Trường dữ liệu, hàm, kết quả chấm |
| [Bài AutoGen 0.2 ngày 2023-11-20](https://microsoft.github.io/autogen/0.2/blog/2023/11/20/AgentEval) | Tài liệu Microsoft | Đầu mối, chưa rà nội dung |
| [Issue 2162](https://github.com/microsoft/autogen/issues/2162) | Issue gốc | Lịch sử tích hợp và VerifierAgent |
| [Notebook giải toán trên autogenhub](https://autogenhub.github.io/autogen/docs/notebooks/agenteval_cq_math) | Ngoài miền Microsoft | Ví dụ chạy với pyautogen 0.2.17 |
| [Notebook tương ứng trên microsoft.github.io](https://microsoft.github.io/autogen/0.2/docs/notebooks/agenteval_cq_math/) | Tài liệu Microsoft | Trả page_not_found trong lần kiểm |
| [Tham chiếu agent_eval trên autogenhub](https://autogenhub.github.io/autogen/docs/reference/agentchat/contrib/agent_eval) | Ngoài miền Microsoft | Đầu mối, chưa đọc trực tiếp |
| [Narabzad/AgentEval](https://github.com/Narabzad/AgentEval) | Kho cá nhân | Đầu mối, chưa xác nhận quan hệ |

Bước kiểm tiếp theo: mở lại nguồn gốc gắn với khẳng định cần dùng, ưu tiên phiên bản cố định.
