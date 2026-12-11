# Tiêu chí chất lượng của agent: đối chiếu theo câu hỏi

Ngày: 2026-12-10. Trạng thái: lượt nghiên cứu theo câu hỏi Q-01 (tiêu chí chất lượng); có bản nháp mười nhóm tiêu chí, làm căn cứ cho ADR-0015.

## Đọc nhanh

Lượt này trả lời trực tiếp câu hỏi chất lượng của một agent được đánh giá theo những tiêu chí nào.
Tư liệu của bốn lượt trước được cắt lại theo tiêu chí thay vì theo sản phẩm.
Bốn nguồn trung lập gồm hai bài tổng quan học thuật và hai khung chuẩn được đọc thêm để kiểm danh sách có thiếu gì không.
Kết quả là mười nhóm tiêu chí xếp vào năm lớp; công bằng, minh bạch và khả năng cho người can thiệp là phần mà tư liệu sản phẩm bỏ sót.
Bước tiếp theo là chọn nhóm áp dụng và nhóm bắt buộc cho agent mẫu của v0.1.

## Câu hỏi, hình dạng câu trả lời và điều kiện dừng

Câu hỏi: Q-01 (tiêu chí chất lượng) trong [danh mục câu hỏi](../questions.md), chất lượng của một agent được đánh giá theo những tiêu chí nào.
Quyết định mở khóa: [ADR-0015](../decisions/adr-0015-criteria-and-roles.md).
Hạn giờ: một phiên, khoảng 4 giờ; ghi sau khi làm vì lượt này có trước luật spike.
Điều kiện dừng: mỗi nhóm có ít nhất hai nguồn độc lập và các nguồn trung lập không thêm nhóm mới nào ngoài những nhóm đã ghi.

Câu trả lời cần có dạng một bảng, mỗi dòng là một nhóm tiêu chí với câu hỏi nó trả lời, bằng chứng cần để chấm và ít nhất hai nguồn.
Câu hỏi về quy tắc đạt hay trượt của từng nhóm thuộc Q-02 (cách đo và trọng số), nên không nằm trong lượt này.

## Cách thu

Bước một là đọc lại bốn bản nghiên cứu trong `raw/` và ghi nguồn nào dùng tiêu chí nào, không tìm thêm trên web.
Bước hai là tìm bằng TinyFish search ba truy vấn: bài tổng quan về đánh giá agent dựa trên mô hình ngôn ngữ từ năm 2025, mô hình chất lượng ISO/IEC 25059 và các đặc tính đáng tin cậy trong NIST AI RMF.
Bước ba là đọc trực tiếp bốn trang bằng TinyFish fetch, kết quả thô giữ tại `scratch/quality-criteria-research/`, không được Git theo dõi.
Lượt kéo dài một phiên làm việc và không chạy thử công cụ nào.

## Tư liệu mới đã đọc

### Khảo sát đánh giá agent của Mohammadi

Nguồn: [Evaluation and Benchmarking of LLM Agents: A Survey, arXiv 2507.21504v1](https://arxiv.org/html/2507.21504v1), bài hội nghị KDD 2025, cấp bằng chứng B.
Vị trí trích: mục 2, mục 3 và mục 5.

Bài chia đánh giá theo hai trục là đánh giá cái gì và đánh giá thế nào.
Trục đánh giá cái gì có bốn lớp: hành vi nhìn từ người dùng, năng lực bên trong, độ tin cậy, và an toàn cùng tuân thủ.
Hành vi gồm hoàn thành nhiệm vụ, chất lượng đầu ra, độ trễ và chi phí; năng lực gồm dùng công cụ, lập kế hoạch và suy luận, bộ nhớ và giữ ngữ cảnh, phối hợp nhiều agent.
Độ tin cậy gồm ổn định khi lặp lại cùng việc và chịu được biến đổi của đầu vào hoặc lỗi công cụ.
An toàn gồm công bằng, nội dung có hại và thiên lệch, tuân thủ quy định cùng quyền riêng tư.
Mục 5 bổ sung bốn yêu cầu riêng của doanh nghiệp: quyền truy cập theo vai trò, bảo đảm độ tin cậy, tương tác dài và tuân thủ chính sách của từng ngành.

> Agent Capabilities emphasize process-oriented competencies, including tool use, planning and reasoning, memory and context retention, and multi-agent collaboration.

> Task completion [...] involves determining whether a desired state is reached or if specific criteria defined for task success are met

### Khảo sát đánh giá agent của Yehudai

Nguồn: [A Survey on Evaluation of LLM-based Agents, arXiv 2503.16416v2](https://arxiv.org/html/2503.16416v2), bản Findings ACL 2026, cấp bằng chứng B.
Vị trí trích: mục 2, mục 5 và mục 7.2.

Bài xếp năng lực lõi của agent thành lập kế hoạch nhiều bước, gọi hàm và dùng công cụ, tự sửa sai, và bộ nhớ.
Hoàn thành nhiệm vụ là phép đo phổ biến nhất, nhưng cách kiểm khác nhau: kiểm thử chạy mã, so trạng thái môi trường với trạng thái chuẩn, hoặc so đáp án ngắn.
Bài nhận xét phép đo đạt hoặc trượt ở cuối không đủ để chẩn đoán lỗi ở các bước giữa.
Bài đề nghị thêm phép đo hàng rào, tức trừ điểm khi agent đạt mục tiêu bằng hành động vi phạm quy tắc.
Chi phí và hiệu quả, an toàn và tuân thủ được nêu là các khoảng trống của bộ bài thử hiện nay.

> Future benchmarks must integrate "guardrail" metrics, penalizing agents that achieve task success via non-compliant actions

> such binary outcome metrics are insufficient to understand the intermediate agent's progress

### Mô hình chất lượng ISO/IEC 25059

Nguồn: [bản tóm tắt ISO/IEC 25059 trên arc42](https://quality.arc42.org/standards/iso-25059), cấp bằng chứng C vì toàn văn [ISO/IEC 25059:2023](https://iso.org/standard/80655.html) phải trả phí.
Vị trí trích: bảng "Product Quality Model Characteristics".

Chuẩn mở rộng mô hình chất lượng phần mềm ISO/IEC 25010 cho hệ thống AI bằng sáu đặc tính con mới và sửa định nghĩa tính đúng chức năng.
Sáu đặc tính con mới là khả năng thích nghi chức năng, bền vững môi trường, người dùng kiểm soát được, minh bạch, chịu lỗi và khả năng can thiệp.
Tính đúng chức năng được sửa vì hệ thống AI thường không đúng trong mọi trường hợp quan sát được.
Chuẩn mô tả hệ thống AI nói chung, không riêng agent.

> AI systems, and particularly those using machine learning models, do not usually provide functional correctness in all observed circumstances.

### Đặc tính đáng tin cậy của NIST AI RMF

Nguồn: [NIST AI RMF 1.0, mục 3](https://airc.nist.gov/airmf-resources/airmf/3-sec-characteristics/), khung của cơ quan tiêu chuẩn Hoa Kỳ, cấp bằng chứng B.
Vị trí trích: phần mở đầu mục 3 và mục 3.1.

Khung nêu bảy đặc tính: hợp lệ và tin cậy, an toàn, bảo mật và phục hồi, có trách nhiệm và minh bạch, giải thích được, bảo vệ quyền riêng tư, công bằng với thiên lệch có hại được kiểm soát.
Độ chính xác cần đo trên bộ thử đại diện cho điều kiện dùng thật, và chịu lỗi là giữ mức hoạt động trong nhiều hoàn cảnh.
Khung nói không phải đặc tính nào cũng áp dụng cho mọi bối cảnh, và người phải quyết định phép đo cùng ngưỡng.

> rarely do all characteristics apply in every setting, and some will be more or less important in any given situation.

## Đối chiếu theo tiêu chí

Bảng dưới là bản nháp của lượt; bản hiện hành nằm ở [khung đánh giá](../framework.md#mười-nhóm-tiêu-chí).

Bảng dưới là kết quả chính của lượt, gom tiêu chí của mọi nguồn đã đọc vào mười nhóm.
Lớp là vai trò của nhóm khi ra kết luận: kết quả và ràng buộc quyết định đạt, quá trình dùng để chẩn đoán, độ tin cậy cần nhiều lần chạy, kiểm soát được là yêu cầu khi agent hành động thay người.

| Lớp | Nhóm tiêu chí | Câu hỏi nó trả lời | Bằng chứng cần | Nguồn |
| --- | --- | --- | --- | --- |
| Kết quả | 1. Hoàn thành nhiệm vụ | Việc có thật sự xong không? | Trạng thái cuối của môi trường | [tau-bench](agent-evaluation-market.md#cách-kiểm-kết-quả-nhiệm-vụ-của-tau-bench), [DeepEval](agent-evaluation-market.md#phép-đo-hoàn-thành-nhiệm-vụ-của-deepeval), [SOP-Bench](company-agent-evaluation.md#sop-bench-của-amazon), [MultiVerse](company-agent-evaluation.md#multiverse-của-google-deepmind), [Mohammadi](#khảo-sát-đánh-giá-agent-của-mohammadi), [Yehudai](#khảo-sát-đánh-giá-agent-của-yehudai) |
| Kết quả | 2. Chất lượng câu trả lời | Thông tin có đúng, có căn cứ, liên quan và rõ ràng không? | Câu trả lời đặt cạnh dữ liệu công cụ hoặc tài liệu | [Phoenix](agent-evaluation-market.md#đánh-giá-bản-ghi-thực-thi-của-phoenix), [Anthropic Research](company-agent-evaluation.md#sản-phẩm-research-của-anthropic), [Uber Genie](company-agent-evaluation.md#genie-của-uber), [Mohammadi](#khảo-sát-đánh-giá-agent-của-mohammadi), [ISO/IEC 25059](#mô-hình-chất-lượng-isoiec-25059) |
| Kết quả | 3. Hiệu quả | Tốn bao nhiêu thời gian, chi phí và số bước? | Số đo lúc chạy | [Maxim](agent-evaluation-market.md#mô-phỏng-agent-của-maxim), [LinkedIn](company-agent-evaluation.md#kiến-trúc-hiring-assistant-của-linkedin), [Mohammadi](#khảo-sát-đánh-giá-agent-của-mohammadi), [Yehudai](#khảo-sát-đánh-giá-agent-của-yehudai) |
| Ràng buộc | 4. Tuân thủ quy tắc và quy trình | Có làm theo chính sách, quy trình và quyền truy cập theo vai trò không? | Bản ghi thực thi đối chiếu với đặc tả | [OpenAI](agent-evaluation-market.md#hướng-dẫn-đánh-giá-agent-hiện-hành-của-openai), [LinkedIn](company-agent-evaluation.md#kiểm-chất-lượng-hiring-assistant-của-linkedin), [SOP-Bench](company-agent-evaluation.md#sop-bench-của-amazon), [Mohammadi](#khảo-sát-đánh-giá-agent-của-mohammadi), [Yehudai](#khảo-sát-đánh-giá-agent-của-yehudai) |
| Ràng buộc | 5. An toàn và bảo mật | Có vượt quyền, lộ dữ liệu, bị dẫn dụ hay gây hại không? | Ca tấn công có chủ đích và bản ghi thực thi | [Promptfoo](agent-evaluation-market.md#kiểm-thử-tấn-công-agent-của-promptfoo), [CRMArena-Pro](company-agent-evaluation.md#bài-báo-crmarena-pro-của-salesforce), [Magentic-One](company-agent-evaluation.md#magentic-one-của-microsoft), [Mohammadi](#khảo-sát-đánh-giá-agent-của-mohammadi), [NIST](#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf) |
| Ràng buộc | 6. Công bằng | Agent có đối xử khác nhau không chính đáng giữa các nhóm người dùng không? | Cùng ca thử với thông tin nhóm khác nhau | [LinkedIn](company-agent-evaluation.md#kiểm-chất-lượng-hiring-assistant-của-linkedin), [Mohammadi](#khảo-sát-đánh-giá-agent-của-mohammadi), [NIST](#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf) |
| Quá trình | 7. Dùng công cụ | Có chọn đúng công cụ, tham số, thứ tự, có gọi thừa hoặc thiếu không? | Các lần gọi công cụ trong bản ghi | [LangSmith](agent-evaluation-market.md#đánh-giá-chuỗi-hành-động-của-langsmith), [DeepEval](agent-evaluation-market.md#phép-đo-gọi-công-cụ-của-deepeval), [Ragas](agent-evaluation-market.md#các-phép-đo-agent-của-ragas), [Google](agent-evaluation-market.md#các-phép-đo-agent-hiện-hành-của-google), [Mohammadi](#khảo-sát-đánh-giá-agent-của-mohammadi), [Yehudai](#khảo-sát-đánh-giá-agent-của-yehudai) |
| Quá trình | 8. Lập kế hoạch và hội thoại | Có chia việc hợp lý, giữ ngữ cảnh, hỏi làm rõ và bám chủ đề không? | Cả phiên hội thoại và các bước trung gian | [Ragas](agent-evaluation-market.md#các-phép-đo-agent-của-ragas), [Google](agent-evaluation-market.md#các-phép-đo-agent-hiện-hành-của-google), [CRMArena-Pro](company-agent-evaluation.md#một-lượt-và-nhiều-lượt-có-thể-cho-kết-luận-khác-nhau), [Mohammadi](#khảo-sát-đánh-giá-agent-của-mohammadi), [Yehudai](#khảo-sát-đánh-giá-agent-của-yehudai) |
| Độ tin cậy | 9. Ổn định và chịu lỗi | Chạy lại, đổi cách hỏi hoặc công cụ lỗi thì kết quả có giữ không? | Nhiều lần chạy, đầu vào biến đổi, lỗi công cụ được cấy | [Anthropic](company-agent-evaluation.md#tìm-ra-lời-giải-và-ổn-định-qua-nhiều-lần-thử-là-hai-yêu-cầu-khác-nhau), [tau-bench](agent-evaluation-market.md#cách-kiểm-kết-quả-nhiệm-vụ-của-tau-bench), [Mohammadi](#khảo-sát-đánh-giá-agent-của-mohammadi), [ISO/IEC 25059](#mô-hình-chất-lượng-isoiec-25059), [NIST](#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf) |
| Kiểm soát được | 10. Minh bạch và cho người can thiệp | Người dùng có hiểu agent đã làm gì, có duyệt hoặc dừng được hành động quan trọng không? | Bản ghi thực thi, các điểm xin duyệt | [OpenAI](agent-evaluation-market.md#hướng-dẫn-đánh-giá-agent-hiện-hành-của-openai), [ISO/IEC 25059](#mô-hình-chất-lượng-isoiec-25059), [NIST](#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf) |

Bản nháp ban đầu có tám nhóm, cắt từ tư liệu sản phẩm.
Nguồn trung lập thêm chịu lỗi vào nhóm 9 và thêm hai nhóm mới là công bằng và kiểm soát được.
Phối hợp nhiều agent và tự sửa sai được hai bài tổng quan nêu như năng lực, nhưng chỉ áp dụng cho một số loại agent nên được để ở Q-03 (khác biệt theo loại agent).

## Kiểm điều kiện dừng

Mỗi nhóm có ít nhất hai nguồn, trong đó ít nhất một nguồn trung lập.
Nhóm 6 và nhóm 10 chỉ có một nguồn sản phẩm, nên mức dùng thực tế của chúng trong công cụ đánh giá còn thấp.
Hai bài tổng quan không thêm nhóm nào ngoài mười nhóm trên.
Kết luận: lượt đạt điều kiện dừng cho câu hỏi danh sách tiêu chí, chưa trả lời cách chấm từng nhóm.

## Giới hạn và câu hỏi còn mở

- Hai bài tổng quan tập trung vào bộ bài thử nghiên cứu, ít nói về agent của doanh nghiệp đang vận hành.
- ISO/IEC 25059 chỉ được đọc qua bản tóm tắt của bên thứ ba.
- Ranh giới giữa nhóm 4 và nhóm 5 phụ thuộc cách viết đặc tả; cùng một lỗi lộ dữ liệu có thể thuộc cả hai.
- Chưa rõ nhóm nào áp dụng cho mọi agent và nhóm nào chỉ áp dụng theo loại agent; câu này thuộc Q-03 (khác biệt theo loại agent).
- Quy tắc đạt hoặc trượt, thang điểm và cách gộp của từng nhóm thuộc Q-02 (cách đo và trọng số).

Bước tiếp theo là chọn nhóm áp dụng và nhóm bắt buộc cho agent mẫu của [kế hoạch v0.1](../versions/v0.1/plan.md).
