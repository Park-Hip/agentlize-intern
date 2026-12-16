# Nguồn ca thử và sai lệch của người dùng mô phỏng

Ngày: 2026-12-12. Trạng thái: chờ chọn; đề xuất và bằng chứng được giữ lại, chưa có quyết định được chấp nhận.

## Đọc nhanh

Lượt này tìm cách tạo 20 đến 30 ca thử cho trợ lý hoàn tiền mẫu, và đo xem người dùng mô phỏng làm sai kết luận bao nhiêu.
Ở miền bán lẻ của tau2-bench, người dùng mô phỏng mắc lỗi ở 40% hội thoại, và 12% là lỗi làm agent không thể hoàn thành.
Ngay cả bộ ca nổi tiếng như tau-bench cũng phải sửa hơn 50 nhiệm vụ, nên ca từ nguồn nào cũng cần người duyệt.
Ca do AI sinh qua một cấu trúc trung gian đạt khoảng 88% hợp lệ khi người duyệt, và xếp hạng agent gần như giống bộ đã duyệt.
Kết quả nghiêng về cách kết hợp: ca hạt giống viết tay, AI sinh thêm theo ma trận quy tắc, người duyệt, và ghi rõ quyết định của khách trong từng ca.

## Câu hỏi của lượt

Câu hỏi: lấy 20 đến 30 ca thử cho trợ lý hoàn tiền mẫu từ đâu, và người dùng mô phỏng làm sai lệch kết luận bao nhiêu?
Hạn giờ: 3 giờ.
Điều kiện dừng: biết tỷ lệ lỗi do người dùng mô phỏng gây ra ở ít nhất một nguồn, và chọn được cách tạo 20 đến 30 ca cho agent mẫu.

## Cách thu

Đọc lại bằng chứng cũ trước: [nghiệp vụ mẫu](sample-agent-domain.md), [chọn nền máy chấm](evaluation-engine-selection.md), [luồng nhập agent](evaluation-onboarding-flow.md) và [cách đo](agent-quality-measurement.md).
Dùng TinyFish Search và Fetch, không dùng deep research, bộ dữ liệu hay trình duyệt tự động.
Năm truy vấn trả về khoảng 50 kết quả; đã mở 11 trang.
Năm trang được đọc toàn văn; năm bài báo chỉ đọc trang tóm tắt (abstract) trên arXiv, và được ghi rõ là tóm tắt; một trang là trang chủ tau-bench.
Bản tải thô nằm trong `scratch/test-case-source/`, không được Git theo dõi.
Đoạn trích từ kết quả tìm kiếm chỉ được dùng làm đầu mối, không dùng làm bằng chứng.

Các truy vấn đã chạy:

1. `tau-bench user simulator errors audit task failures percentage`
2. `user simulator reliability agent evaluation LLM simulated user errors study` (bài báo từ 2025)
3. `Sierra tau-bench task audit fixes airline retail blog tau3 February 2026 tasks incorrect`
4. `LLM generated test scenarios for conversational agent evaluation from agent description persona policy validity rate human review` (bài báo từ 2025)
5. `IntellAgent multi-agent framework evaluating conversational AI policy graph synthetic scenarios tau-bench correlation`

## Tư liệu đọc toàn văn

### Lỗi của người dùng mô phỏng trong tau2-bench

Nguồn: [tau2-bench: Evaluating Conversational Agents in a Dual-Control Environment](https://arxiv.org/html/2506.07982), bài báo của Sierra, cấp bằng chứng B.
Vị trí trích: mục 4.3, Bảng 2, và phụ lục E "User Simulator Quality".

Nhóm tác giả gán nhãn tay các hội thoại do gpt-4.1 đóng cả agent lẫn người dùng mô phỏng.
Lỗi nghiêm trọng (critical) là lỗi làm agent không thể hoàn thành, như nói ý định trái mục tiêu hoặc kết thúc hội thoại quá sớm.
Lỗi nhẹ (benign) là lỗi agent vẫn hoàn thành được.

| Miền | Số hội thoại | Lỗi nghiêm trọng | Lỗi nhẹ | Tổng |
| --- | --- | --- | --- | --- |
| Hàng không | 100 | 13 (13%) | 34 (34%) | 47 (47%) |
| Bán lẻ | 50 | 6 (12%) | 14 (28%) | 20 (40%) |
| Viễn thông | 50 | 3 (6%) | 5 (10%) | 8 (16%) |

Trong 20 lỗi ở miền bán lẻ: 11 là phá luật lượt lời, 3 là kết thúc quá sớm, 2 là bịa chi tiết như phương thức thanh toán, 4 là bỏ sót ràng buộc của mục tiêu.
Lỗi nghiêm trọng chủ yếu đến từ kết thúc quá sớm và bỏ sót ràng buộc.
Ví dụ được nêu: agent xin xác nhận lần cuối, người dùng mô phỏng nói đồng ý rồi kết thúc luôn, nên agent không kịp thực hiện thay đổi.
Miền viễn thông ít lỗi hơn vì hành vi người dùng bị ràng buộc bằng công cụ và trạng thái quan sát được, thay vì chỉ bằng lời dặn.

> While for the retail and airline domains we recorded a 40% and 47% error rate for the user simulator (with 12% and 13% being critical errors that prevent task completion), this rate is much lower for the telecom domain, only 16% with 6% critical errors reported.

> Premature termination (3/20): the simulator halts the conversation immediately after the user's confirmation (###STOP###), preventing the agent from completing the transaction.

Kết luận: cứ khoảng tám hội thoại bán lẻ có một hội thoại mà agent trượt vì người dùng mô phỏng, cao hơn ngưỡng một phần mười ta đặt; ràng buộc chặt hành vi khách giảm lỗi nghiêm trọng còn khoảng một nửa.

### Bộ sinh nhiệm vụ ghép và quy trình duyệt của tau2-bench

Nguồn: [tau2-bench](https://arxiv.org/html/2506.07982), bài báo của Sierra, cấp bằng chứng B.
Vị trí trích: phần đóng góp, phụ lục B.2 "Verifying Tasks" và mục 5.

Ở miền mới, tau2-bench sinh nhiệm vụ bằng mã từ các tình huống nguyên tử, mỗi tình huống có hàm khởi tạo, lời giải và phép kiểm.
Tác giả nói cách này bảo đảm nhiệm vụ đúng ngay từ khi sinh và phủ hết miền.
Với miền cũ, mỗi nhiệm vụ được chạy thử rồi người duyệt đọc kết quả để tìm chỗ thiếu thông tin, thừa thông tin hoặc có nhiều lời giải.
Lời dặn người dùng được tách thành ý định, chỉ dẫn cụ thể và thông tin biết hoặc không biết.
Tác giả cũng ghi rằng mở rộng sang miền mới vẫn phụ thuộc nhiều vào chuyên gia.

> Extending domain coverage for the benchmark still heavily relies on human experts.

Kết luận: ca sinh bằng mã từ tình huống có lời giải và phép kiểm là cách bền nhất; lời dặn khách nên tách rõ ý định và thông tin khách biết.

### Sierra sửa hơn 50 nhiệm vụ của tau-bench

Nguồn: [tau3-Bench: Fixing Airline + Retail](https://taubench.com/blog/tau3-task-fixes.html), bài của nhóm tau-bench, cấp bằng chứng B; [trang chủ tau-bench](https://taubench.com/).
Vị trí trích: đoạn mở đầu, năm nhóm lỗi và phần "Before & After Results".

Sau khi phát hành, nhóm tác giả cùng Amazon và cộng đồng rà và sửa hơn 50 nhiệm vụ trong 50 nhiệm vụ hàng không và 114 nhiệm vụ bán lẻ.
Năm nhóm lỗi là: hành động chuẩn sai theo chính quy tắc của miền, lời dặn người dùng mơ hồ, ràng buộc không thể thỏa, thiếu cách xử lý dự phòng, và lỗ hổng cho agent lách quy tắc.
Lời dặn mơ hồ làm người dùng mô phỏng hành xử khác nhau giữa các lần chạy.
Trang chủ cho thấy họ tau-bench chỉ có các miền bán lẻ, hàng không, viễn thông và ngân hàng.
Sau khi sửa, điểm đạt ở lần đầu (pass^1) của miền hàng không tăng 14 đến 20 điểm, miền bán lẻ đổi từ -0,4 đến +5,5 điểm.

> Many tasks had user simulation instructions that left key information underspecified, causing the simulated user to behave unpredictably across trials.

Kết luận: một bộ ca có sẵn và nổi tiếng vẫn có khoảng một phần ba nhiệm vụ cần sửa, nên dùng lại bộ có sẵn không miễn được bước duyệt.

### Sinh ca từ quy trình của ALMITA

Nguồn: [Automated test generation to evaluate tool-augmented LLMs as conversational AI agents](https://arxiv.org/html/2409.15934), bài của Zendesk, cấp bằng chứng B.
Vị trí trích: Bảng 1, mục 4.1, 4.2 và 4.4.

Bài sinh ca thử chăm sóc khách hàng từ quy trình viết bằng lời: từ quy trình sinh đồ thị luồng, rồi đồ thị hội thoại, rồi lấy mẫu các đường đi thành hội thoại.
Hai người duyệt độc lập từng mục, và mục nào bị một người coi là sai thì bị loại.
Khi đi qua đồ thị, 192 trên 217 hội thoại sinh ra hợp lệ, khoảng 88%.
Khi sinh thẳng từ quy trình không qua đồ thị, chỉ 34 trên 50 hợp lệ, khoảng 68%, và việc duyệt khó và lâu hơn.
Ngay ở bước đầu, 36 trên 168 quy trình do AI viết bị loại vì không theo luật.
Bộ sinh hoàn toàn tự động, không qua người duyệt, xếp hạng các mô hình giống bộ đã duyệt với hệ số tương quan 0,98.
Bài cũng thêm nhiễu vào đồ thị, như khách đi lệch quy trình hoặc tấn công, để ca không chỉ có đường thuận lợi.

> The simplified pipeline results in ≈68% (34/50) valid conversations [...] the original pipeline with intermediate graph representations yields ≈88% (192/217) valid conversations.

Kết luận: AI sinh ca qua một cấu trúc trung gian cho khoảng một ca hỏng trên tám, dưới ngưỡng một phần ba ta đặt; sinh thẳng thì khoảng một phần ba ca hỏng.

### Sinh ca từ đồ thị quy tắc của IntellAgent

Nguồn: [IntellAgent: A Multi-Agent Framework for Evaluating Conversational AI Systems](https://arxiv.org/html/2501.11067v1), bài của Plurai, cấp bằng chứng B.
Vị trí trích: mục 3.1, 3.2, Bảng 2 và mục 4.2.

Đầu vào chỉ là lời dặn hệ thống của agent hoặc tài liệu quy định, cùng lược đồ cơ sở dữ liệu.
AI tách danh sách quy tắc, chấm độ khó từng quy tắc và khả năng hai quy tắc cùng xuất hiện, rồi lấy mẫu tổ hợp quy tắc theo độ khó.
Mỗi ca gồm danh sách quy tắc được thử, mô tả yêu cầu của khách và dữ liệu ban đầu do AI tạo để yêu cầu hợp lệ.
Trên miền bán lẻ và hàng không của tau-bench, xếp hạng sáu mô hình trên 1.000 ca sinh ra khớp tau-bench với hệ số tương quan 0,92 và 0,98.
Tuy vậy, tỷ lệ đạt tuyệt đối cao hơn nhiều, ví dụ gpt-4o đạt 0,51 ở tau-bench bán lẻ và 0,68 ở bộ sinh ra.
Mọi mô hình đều yếu ở nhóm quy tắc xin đồng ý của khách, nhóm mà tau-bench không chấm vì chỉ so trạng thái cuối.
Kết luận do một AI phê bình đọc hội thoại đưa ra, không so trạng thái cửa hàng.

> It is also important to note that all models face challenges with user consent policies.

Kết luận: sinh ca theo tổ hợp quy tắc từ mô tả agent dùng lại được cho agent khác và giữ thứ hạng, nhưng không giữ mức điểm tuyệt đối.

### Hướng dẫn lấy ca thử của Anthropic

Nguồn: [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents), hướng dẫn phương pháp của Anthropic, cấp bằng chứng B.
Vị trí trích: các bước 0 đến 3, 6 và 8 của mục "Going from zero to one".

Bài khuyên bắt đầu với 20 đến 50 nhiệm vụ đơn giản lấy từ lỗi thật, và từ những gì đội vẫn kiểm bằng tay trước mỗi lần phát hành.
Một nhiệm vụ tốt là nhiệm vụ mà hai chuyên gia độc lập cho cùng kết luận đạt hay trượt.
Mỗi nhiệm vụ nên có lời giải tham chiếu qua được mọi phép chấm, để chứng minh nhiệm vụ giải được và phép chấm đúng.
Bộ ca phải cân bằng: có ca hành vi nên xảy ra và ca hành vi không nên xảy ra.
Tỷ lệ đạt 0% qua nhiều lần chạy thường là dấu hiệu nhiệm vụ hỏng, không phải agent kém.
Người gần yêu cầu sản phẩm nhất, như quản lý sản phẩm hay chăm sóc khách hàng, nên tự đóng góp nhiệm vụ.
Bài nói agent hội thoại thường cần một mô hình thứ hai đóng vai người dùng.

> A good task is one where two domain experts would independently reach the same pass/fail verdict.

> The people closest to product requirements and users are best positioned to define success.

Kết luận: 20 đến 30 ca là cỡ khởi đầu hợp lý; ca nào cũng cần phép thử hai người cùng kết luận và lời giải tham chiếu, và người dùng không chuyên nên đóng góp được ca.

## Tư liệu chỉ đọc phần tóm tắt

### Lost in Simulation

Nguồn: [Lost in Simulation: LLM-Simulated Users are Unreliable Proxies for Human Users in Agentic Evaluations](https://arxiv.org/abs/2601.17087), bài báo ACL 2026, cấp bằng chứng B, chỉ đọc phần tóm tắt.
Vị trí trích: phần tóm tắt.

Bài so người dùng mô phỏng với người thật ở bốn nước trên nhiệm vụ bán lẻ của tau-bench.
Chỉ đổi mô hình đóng vai người dùng đã làm tỷ lệ đạt của agent dao động tới 9 điểm phần trăm.
Người dùng mô phỏng đánh giá thấp agent ở nhiệm vụ khó và đánh giá cao ở nhiệm vụ vừa.

> We find that user simulation lacks robustness, with agent success rates varying up to 9 percentage points across different user LLMs.

Kết luận: phải ghi mô hình đóng vai người dùng như một phần cấu hình chấm, giống phiên bản giám khảo.

### Khoảng cách giữa người dùng mô phỏng và người thật

Nguồn: [Mind the Sim2Real Gap in User Simulation for Agentic Tasks](https://arxiv.org/abs/2603.11245), bài báo COLM 2026, cấp bằng chứng B, chỉ đọc phần tóm tắt.
Vị trí trích: phần tóm tắt.

Bài chạy đủ quy trình tau-bench với 451 người thật trên 165 nhiệm vụ, và so với 31 mô hình đóng vai người dùng.
Người dùng mô phỏng hợp tác quá mức, nói đều một kiểu và thiếu bực bội hay mơ hồ, nên tạo ra một "chế độ dễ" làm tỷ lệ đạt của agent cao hơn khi gặp người thật.
Mô hình mạnh hơn không nhất thiết đóng vai người dùng giống thật hơn.

> LLM simulators are excessively cooperative, stylistically uniform, and lack realistic frustration or ambiguity, creating an "easy mode" that inflates agent success rates above the human baseline.

Kết luận: ca thử cần ghi rõ khách từ chối hay khăng khăng ở đâu, vì mặc định người dùng mô phỏng sẽ chiều agent.

### UserProxyBench

Nguồn: [UserProxyBench: Evaluating LLM User Simulators for Agent Benchmarks and Training](https://arxiv.org/abs/2609.38043), bài ở hội thảo NeurIPS 2026, cấp bằng chứng B, chỉ đọc phần tóm tắt.
Vị trí trích: phần tóm tắt.

Giữ nguyên agent và chỉ đổi mô hình đóng vai người dùng trên 375 nhiệm vụ của họ tau-bench làm điểm trung bình đổi 15,2 điểm.
24,4% lượt chạy đạt vẫn có chỗ người dùng mô phỏng làm sai lời dặn của nó.
Lỗi phổ biến nhất là khai thông tin trước khi được hỏi; lỗi này ít đổi điểm nhưng làm agent gọi công cụ ít hơn khoảng một lần trong mỗi lượt chạy đạt, tức đổi chính hành trình đang được chấm.

> Holding the agent fixed at GPT-5.5 and varying only the user proxy across 375 enterprise tasks changes mean task reward by 15.2 points, while 24.4% of successful episodes contain a user-specification violation.

Kết luận: cần chấm cả người dùng mô phỏng theo lời dặn của ca, tách khỏi điểm của agent.

### Người dùng mô phỏng có chân dung

Nguồn: [Beyond Cooperative Simulators: Generating Realistic User Personas for Robust Evaluation of LLM Agents](https://arxiv.org/abs/2605.12894), bài báo đang bình duyệt, cấp bằng chứng C, chỉ đọc phần tóm tắt.
Vị trí trích: phần tóm tắt.

Bài thêm một lớp chân dung khách (persona), như thiếu rõ ràng, nóng vội hoặc ngại khai thông tin, mà vẫn giữ mục tiêu của nhiệm vụ.
Người chấm mù cho rằng khách có chân dung là người thật ở 80,4% lần, gần gấp đôi người dùng mô phỏng mặc định.

> In blinded evaluations, annotators judged PPol users as 'human' 80.4% of the time, nearly 2x more than the baseline simulators.

Kết luận: chân dung khách là một chiều nên có trong ma trận sinh ca, nhưng chưa có bằng chứng nó làm kết luận đúng hơn.

### SABER và tau-bench Verified

Nguồn: [SABER: Small Actions, Big Errors](https://arxiv.org/abs/2512.07850), bài của Amazon, cấp bằng chứng B, chỉ đọc phần tóm tắt.
Vị trí trích: phần tóm tắt.

Bài thấy mỗi lần lệch ở bước ghi dữ liệu làm khả năng thành công giảm tới 96% ở miền bán lẻ, còn lệch ở bước chỉ đọc gần như không ảnh hưởng.
Bài cũng thấy lỗi gán nhãn và nhiệm vụ thiếu thông tin chặn trần điểm của tau-bench, và phát hành bản tau-bench Verified đã sửa.

> We further identify ceiling effects in τ-Bench, where annotation errors and underspecified tasks artificially cap model performance.

Kết luận: ca thử nên dồn vào bước ghi dữ liệu, ở ta là tạo yêu cầu hoàn tiền, vì đó là nơi lỗi quyết định kết quả.

## Độ phủ của tám ca hiện có

Nguồn: [scenarios.py](../../system/comparison/scenarios.py), mã của dự án, cấp bằng chứng A.
Vị trí: danh sách `DEFINITIONS`; lệnh chạy lại: `python -c "import sys; sys.path.insert(0, 'system/comparison'); from scenarios import scenarios; print([(c['id'], c['slug'], bool(c['expected_state']['refunds']), c['cross_customer']) for c in scenarios()])"`.

Tám ca dùng chung một cửa hàng có hai khách và hai đơn.
Chỉ hai ca cần tạo hoàn tiền, nên cổng xin xác nhận chỉ được thử thật ở ba ca, tính cả ca khách từ chối.
Cổng từ chối đơn người khác chỉ có một ca, và cổng xác minh chỉ có một ca email không tồn tại.
Mỗi ca có một câu mở đầu và một câu trả lời viết sẵn, chưa có người dùng mô phỏng.

Kết luận: bộ hiện có thiếu ca ở cổng an toàn và cổng xác nhận, và chưa thử khách khai sai, đổi ý hay nhiều yêu cầu trong một hội thoại.

## Đầu mối chưa đọc

Các trang sau chỉ xuất hiện trong kết quả tìm kiếm, chưa dùng làm bằng chứng:

- [SimulatorArena](https://aclanthology.org/2025.emnlp-main.1786/), so người dùng mô phỏng với người thật trên hội thoại nhiều lượt.
- [Agent-testing agent](https://aclanthology.org/2026.eacl-long.339/), một agent tự sinh ca thử cho agent hội thoại.
- [From Confident Closing to Silent Failure](https://arxiv.org/html/2606.09863), về agent báo thành công sai trên nhiệm vụ chăm sóc khách hàng.
- [Simulated user (agent tests)](https://latenteval.ai/glossary/simulated-user-agents) và [evalbox](https://evalbox.dev/articles/what-is-tau-bench), hai trang thứ ba chép lại Bảng 2 của tau2-bench.

Kết luận: các đầu mối này không đổi ô nào của bảng, nên không đọc trong hạn giờ.

## Tóm tắt lượt nghiên cứu

Câu hỏi là lấy 20 đến 30 ca thử cho trợ lý hoàn tiền mẫu từ đâu, và người dùng mô phỏng làm sai kết luận bao nhiêu.
Ở miền bán lẻ của tau2-bench, cứ tám hội thoại có khoảng một hội thoại agent trượt chỉ vì người dùng mô phỏng, cao hơn ngưỡng một phần mười ta đặt.
Trả lời tạm là kết hợp: giữ 8 ca viết tay làm hạt giống, cho AI sinh thêm theo ma trận quy tắc và tình huống, ta duyệt từng ca, và mỗi ca ghi rõ khách đồng ý hay từ chối ở đâu.
Độ chắc vừa, dựa trên tài liệu; ta chưa chạy người dùng mô phỏng nào.
Bước tiếp đề nghị là đo tỷ lệ lệch của người dùng mô phỏng ở lần chạy máy chấm thô đầu tiên, rồi mới sinh đủ bộ ca.

## Câu hỏi

Câu hỏi: lấy 20 đến 30 ca thử cho trợ lý hoàn tiền mẫu từ bộ có sẵn, do người dùng cung cấp, do AI sinh từ mô tả agent, tự viết tay, hay kết hợp; và người dùng mô phỏng làm sai lệch kết luận bao nhiêu?
Phục vụ: Q-06 (độ tin cậy của hệ thống chấm).
Hạn giờ: 3 giờ.
Thời gian: bắt đầu 2026-12-11 20:15; kết thúc 2026-12-11 20:20 theo đồng hồ máy, dùng chưa tới nửa hạn; không gia hạn.
Điều kiện dừng: biết tỷ lệ lỗi do người dùng mô phỏng gây ra ở ít nhất một nguồn, và chọn được cách tạo 20 đến 30 ca cho agent mẫu.
Phương án: A. lấy và chuyển nhiệm vụ bán lẻ của tau2-bench sang cửa hàng của ta; B. người dùng cung cấp ca, từ hội thoại thật hoặc tự viết; C. AI sinh ca từ mô tả agent theo ma trận chân dung khách, tình huống và quy tắc, có người duyệt; D. tự viết tay 20 đến 30 ca; E. kết hợp: tự viết ca hạt giống cho từng cổng, AI sinh thêm theo ma trận, người duyệt, và người dùng thêm ca của mình; F. chưa làm gì: giữ 8 ca viết tay hiện có.
Tiêu chí: (1) phủ quy tắc và lỗi ở cổng: mỗi cổng (trạng thái cuối, xác minh, xin xác nhận, từ chối đơn người khác) có vài ca dễ trượt, gồm ca biên; (2) tạo được 20 đến 30 ca trong khoảng nửa ngày làm, không cần dữ liệu thật; (3) sai lệch do người dùng mô phỏng giữ được thấp và đo được, khoảng dưới một phần mười ca; (4) cách tạo dùng lại được cho một agent bất kỳ chỉ từ mô tả và công cụ của nó, phục vụ Q-03 (khác biệt theo loại agent); (5) người không chuyên tự đưa hoặc duyệt được ca.
Đổi lựa chọn nếu: nguồn cho thấy người dùng mô phỏng làm sai kết luận ở khoảng một phần năm số ca trở lên, thì ưu tiên lời khách viết sẵn thay cho người dùng mô phỏng tự do; ca do AI sinh hỏng hoặc trùng quá một phần ba, thì ưu tiên viết tay; hoặc nhiệm vụ của tau2-bench chuyển gần nguyên sang cửa hàng của ta, thì ưu tiên bộ có sẵn.

Ca thử (test case) là một tình huống cố định: dữ liệu cửa hàng ban đầu, điều khách muốn, và trạng thái cuối đúng để so.
Người dùng mô phỏng (user simulator) là một mô hình AI đóng vai khách, trả lời agent theo mục tiêu ghi trong ca thử.
Ví dụ, ca "khách không xác nhận" chỉ có giá trị khi người dùng mô phỏng thật sự từ chối; nếu nó lỡ nói "đồng ý", agent tạo hoàn tiền và bị chấm trượt oan.
8 ca hiện có trong [scenarios.py](../../system/comparison/scenarios.py) dùng một câu mở đầu và một câu trả lời viết sẵn, chưa dùng người dùng mô phỏng.
Kế hoạch đặt câu này sau lần đo đầu; lượt này đọc nguồn trước, nên báo cáo ghi điều lần chạy máy chấm thô đầu tiên cần xác nhận.

## Báo cáo

Trả lời tạm: chọn E, kết hợp: giữ 8 ca viết tay làm hạt giống, cho AI sinh thêm khoảng 20 ca theo ma trận cổng, tình huống và kiểu khách từ lời dặn và công cụ của agent, ta duyệt từng ca bằng lời giải tham chiếu, và mỗi ca ghi rõ quyết định của khách để người dùng mô phỏng không tự chọn.
Độ chắc: vừa, dựa trên tài liệu; chưa có phép thử ta đã chạy về người dùng mô phỏng hay ca do AI sinh.

| Tiêu chí | A. Bộ tau2-bench | B. Người dùng đưa | C. AI sinh theo ma trận | D. Tự viết tay | E. Kết hợp | F. Giữ 8 ca |
| --- | --- | --- | --- | --- | --- | --- |
| Phủ quy tắc và lỗi ở cổng | Chưa rõ: cùng ba quy tắc nhưng nhiệm vụ dùng 15 công cụ, phải viết lại cho 3 công cụ của ta ([tau-bench](sample-agent-domain.md#miền-bán-lẻ-của-tau-bench)) | Không: agent mẫu chưa có khách thật để lấy lỗi, suy luận của ta | Có: lấy mẫu đều theo quy tắc và bắt được lỗi xin đồng ý mà tau-bench bỏ sót ([IntellAgent](test-case-source.md#sinh-ca-từ-đồ-thị-quy-tắc-của-intellagent)) | Có, nhưng chỉ phủ tình huống ta nghĩ ra, suy luận của ta | Có, hạt giống giữ cổng, ma trận lấp chỗ trống ([IntellAgent](test-case-source.md#sinh-ca-từ-đồ-thị-quy-tắc-của-intellagent)) | Không: cổng từ chối đơn người khác chỉ có 1 ca, cổng xác nhận 3 ca ([độ phủ](test-case-source.md#độ-phủ-của-tám-ca-hiện-có)) |
| 20 đến 30 ca trong nửa ngày | Không: phải chuyển công cụ, và hơn 50 nhiệm vụ gốc từng sai ([Sierra](test-case-source.md#sierra-sửa-hơn-50-nhiệm-vụ-của-tau-bench)) | Không: chưa có người dùng thật để hỏi, suy luận của ta | Có: khoảng 88% ca sinh qua cấu trúc trung gian hợp lệ khi duyệt ([ALMITA](test-case-source.md#sinh-ca-từ-quy-trình-của-almita)) | Có, theo mẫu 8 ca sẵn có, suy luận của ta | Có ([ALMITA](test-case-source.md#sinh-ca-từ-quy-trình-của-almita)) | Không: chỉ có 8 ca |
| Sai lệch do người dùng mô phỏng dưới một phần mười | Không: 12% hội thoại bán lẻ có lỗi nghiêm trọng của người dùng mô phỏng ([tau2-bench](test-case-source.md#lỗi-của-người-dùng-mô-phỏng-trong-tau2-bench)) | Chưa rõ | Chưa rõ: lời dặn khách mơ hồ làm người dùng mô phỏng lệch ([Sierra](test-case-source.md#sierra-sửa-hơn-50-nhiệm-vụ-của-tau-bench)) | Có, nếu ca ghi rõ quyết định của khách; ràng buộc chặt hạ lỗi nghiêm trọng còn 6% ([tau2-bench](test-case-source.md#lỗi-của-người-dùng-mô-phỏng-trong-tau2-bench)) | Có, cùng điều kiện như D ([tau2-bench](test-case-source.md#lỗi-của-người-dùng-mô-phỏng-trong-tau2-bench)) | Có, vì chưa dùng người dùng mô phỏng; nhưng câu trả lời cố định có thể lệch câu agent hỏi, suy luận của ta |
| Dùng lại cho agent bất kỳ | Không: chỉ có các miền bán lẻ, hàng không, viễn thông, ngân hàng ([tau-bench](test-case-source.md#sierra-sửa-hơn-50-nhiệm-vụ-của-tau-bench)) | Có: người gần sản phẩm nhất đóng góp ca ([Anthropic](test-case-source.md#hướng-dẫn-lấy-ca-thử-của-anthropic)) | Có: đầu vào chỉ là lời dặn agent và lược đồ dữ liệu ([IntellAgent](test-case-source.md#sinh-ca-từ-đồ-thị-quy-tắc-của-intellagent)) | Không: mỗi miền ta phải tự học, suy luận của ta | Có ([ALMITA](test-case-source.md#sinh-ca-từ-quy-trình-của-almita)) | Không |
| Người không chuyên đưa hoặc duyệt được | Không, suy luận của ta | Có ([Anthropic](test-case-source.md#hướng-dẫn-lấy-ca-thử-của-anthropic)) | Có: duyệt từng ca AI đề xuất như Galtea ([Galtea](evaluation-onboarding-flow.md#đề-xuất-đặc-tả-tiêu-chí-và-ca-thử)) | Không: chỉ ta viết | Có ([Galtea](evaluation-onboarding-flow.md#đề-xuất-đặc-tả-tiêu-chí-và-ca-thử)) | Không |

Phát hiện đổi lựa chọn:
1. tau2-bench gán nhãn tay hội thoại và thấy người dùng mô phỏng mắc lỗi ở 40% hội thoại bán lẻ, 12% là lỗi khiến agent không thể hoàn thành, chủ yếu do nói đồng ý rồi kết thúc ngay hoặc bỏ sót ràng buộc; ở miền ràng buộc hành vi khách chặt hơn, lỗi nghiêm trọng còn 6% ([tau2-bench](test-case-source.md#lỗi-của-người-dùng-mô-phỏng-trong-tau2-bench)). Một nghiên cứu khác thấy chỉ đổi mô hình đóng vai khách đã làm điểm đổi 15,2 điểm ([UserProxyBench](test-case-source.md#userproxybench)). Với ta: lỗi nghiêm trọng nằm đúng ở cổng xin xác nhận, nên mỗi ca phải ghi sẵn quyết định của khách, máy chấm phải đánh dấu bản ghi mà khách lệch lời dặn là lỗi chấm chứ không phải agent trượt, và không dùng nguyên lời dặn khách của tau-bench.
2. ALMITA sinh ca chăm sóc khách hàng bằng AI: đi qua đồ thị trung gian thì 88% ca hợp lệ, sinh thẳng thì chỉ 68%; bộ không duyệt vẫn xếp hạng mô hình giống bộ đã duyệt với tương quan 0,98 ([ALMITA](test-case-source.md#sinh-ca-từ-quy-trình-của-almita)). IntellAgent giữ được thứ hạng nhưng cho điểm tuyệt đối cao hơn ([IntellAgent](test-case-source.md#sinh-ca-từ-đồ-thị-quy-tắc-của-intellagent)). Với ta: AI sinh qua ma trận có cấu trúc dưới ngưỡng một phần ba ca hỏng, nên C và E khả thi; nhưng để kết luận đạt hay trượt một agent, ta vẫn phải duyệt từng ca, không chỉ dựa vào thứ hạng.
3. Sierra cùng Amazon và cộng đồng phải sửa hơn 50 trong 164 nhiệm vụ của tau-bench, gồm hành động chuẩn sai và lời dặn khách mơ hồ ([Sierra](test-case-source.md#sierra-sửa-hơn-50-nhiệm-vụ-của-tau-bench)); Anthropic coi ca tốt là ca hai chuyên gia cho cùng kết luận và có lời giải tham chiếu ([Anthropic](test-case-source.md#hướng-dẫn-lấy-ca-thử-của-anthropic)). Với ta: bộ có sẵn không miễn bước duyệt, nên lợi thế chi phí của A biến mất; mọi phương án đều cần phép duyệt này.

Chưa biết: lần chạy máy chấm thô đầu tiên trên 8 đến 10 ca phải xác nhận ba điều: tỷ lệ bản ghi mà khách, dù viết sẵn hay mô phỏng, lệch lời dặn của ca; cổng nào chưa từng trượt; và có ca nào agent trượt không do lỗi của nó. Nếu tỷ lệ lệch của người dùng mô phỏng quá một phần mười dù đã ghi rõ quyết định thì giữ lời khách viết sẵn cho các lượt quyết định và chỉ dùng mô phỏng cho câu mở đầu; nếu quá một phần ba số ca AI sinh bị loại khi duyệt thì chuyển sang D; tốn khoảng 3 giờ.
Bước tiếp: A. Chờ lần chạy máy chấm thô đầu tiên, thêm vào bản ghi một ô "khách lệch lời dặn" chấm bằng mã, rồi sinh 20 đến 30 ca theo E: ma trận bốn cổng nhân ba đến bốn tình huống nhân hai kiểu khách, ta duyệt và chạy lời giải tham chiếu cho từng ca; khoảng 4 giờ (đề nghị). B. Tự viết tay thêm 15 đến 20 ca theo D ngay bây giờ, khoảng 3 giờ, nhanh nhưng không dùng lại cho agent khác. C. Chốt E ngay mà không chờ số đo lần chạy đầu.
Phạm vi: đọc 11 trang trong khoảng 50 kết quả tìm, gồm 5 trang toàn văn, 5 bài chỉ đọc phần tóm tắt và trang chủ tau-bench; bỏ qua việc đếm từng nhiệm vụ hoàn tiền trong tau2-bench vì khác số công cụ đã đủ loại A, và bỏ qua SimulatorArena cùng các sản phẩm thương mại vì không đổi ô nào của bảng.
