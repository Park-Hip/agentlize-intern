# Cách đo và gộp kết quả chất lượng agent: đối chiếu theo câu hỏi

Ngày: 2026-12-10. Trạng thái: lượt nghiên cứu theo câu hỏi Q-02 (cách đo và trọng số); có bản nháp cách đo cho mười nhóm tiêu chí, làm căn cứ cho ADR-0017, ADR-0018 và ADR-0021.

## Đọc nhanh

Lượt này trả lời câu hỏi mỗi tiêu chí được đo thế nào và các kết quả được gộp thành một kết luận ra sao.
Có ba cách đo: kiểm bằng mã, nhờ AI làm giám khảo và nhờ người chấm; nguồn đều khuyên dùng mã khi kiểm được, AI khi câu trả lời mở và người để hiệu chỉnh.
Không nguồn nào đưa ra bộ trọng số dùng chung, và những nguồn có trọng số đều tách an toàn ra làm điều kiện bắt buộc.
Chi phí được báo riêng chất lượng, không cộng vào điểm.
Bước tiếp theo là duyệt cách ra kết luận "Đạt" hoặc "Chặn" cho agent mẫu của v0.1.

## Câu hỏi, hình dạng câu trả lời và điều kiện dừng

Câu hỏi: Q-02 (cách đo và trọng số) trong [danh mục câu hỏi](../questions.md), mỗi tiêu chí đo thế nào và các kết quả gộp thành kết luận ra sao.
Quyết định mở khóa: [ADR-0018](../decisions/adr-0018-verdict-rule.md), [ADR-0021](../decisions/adr-0021-measurement-method.md).
Hạn giờ: một phiên, khoảng 4 giờ; ghi sau khi làm vì lượt này có trước luật spike.
Điều kiện dừng: mỗi cách đo và mỗi cách gộp có ít nhất hai nguồn độc lập.

Câu trả lời cần có ba phần.
Phần một là bảng các cách đo, mỗi cách có khi nào dùng, điểm mạnh và điểm yếu.
Phần hai là bảng mười nhóm tiêu chí của [lượt Q-01](agent-quality-criteria.md#đối-chiếu-theo-tiêu-chí), mỗi nhóm có cách đo chính, thang đo, quy tắc đạt và vai trò khi ra kết luận.
Phần ba là các cách gộp kết quả thành kết luận, mỗi cách có rủi ro và nguồn.
Câu hỏi giám khảo có đáng tin không thuộc Q-06 (độ tin cậy của hệ thống chấm); lượt này chỉ ghi những điều làm thay đổi việc chọn cách đo.

## Cách thu

Bước một là đọc lại bốn bản nghiên cứu trong `raw/` và bốn hồ sơ case, ghi nguồn nào đo và gộp thế nào.
Bước hai là thêm mục "Phát hiện" cho hồ sơ [Foundry](../case-studies/foundry-rubric-evaluators.md#phát-hiện) và [Galtea](../case-studies/galtea.md#phát-hiện), vì hai hồ sơ này có công thức gộp cụ thể nhất.
Bước ba là đọc trực tiếp bốn trang bằng TinyFish fetch: hướng dẫn đánh giá agent của Anthropic, bài AI Agents That Matter, bài MT-Bench và bài về độ tin cậy của agent; mục 4.3 của bài tổng quan Mohammadi được đọc lại từ lượt Q-01.
Kết quả thô giữ tại `scratch/quality-criteria-research/`, không được Git theo dõi.
Lượt kéo dài một phiên làm việc và không chạy thử công cụ nào.

## Tư liệu mới đã đọc

### Cách chấm của Anthropic

Nguồn: [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents), hướng dẫn phương pháp của Anthropic, cấp bằng chứng B.
Vị trí trích: các mục về loại bộ chấm, pass@k và pass^k, và "Grade outputs, not paths".

Bài chia bộ chấm thành ba loại: mã, mô hình và người.
Bộ chấm bằng mã gồm so chuỗi, kiểm thử, kiểm kết quả cuối, kiểm lần gọi công cụ và phân tích bản ghi như số lượt hay số token; nó nhanh, rẻ, khách quan nhưng cứng với đáp án hợp lệ khác mẫu.
Bộ chấm bằng mô hình linh hoạt với câu trả lời mở nhưng không xác định và cần hiệu chỉnh với người; người chấm là chuẩn vàng nhưng đắt và chậm.
Trong một nhiệm vụ, điểm các bộ chấm có thể gộp theo ba cách: cộng có trọng số rồi so ngưỡng, mọi bộ chấm phải đạt, hoặc kết hợp hai cách.
Bài khuyên chấm kết quả agent tạo ra thay vì đường đi, và cho điểm từng phần khi nhiệm vụ có nhiều phần, với ví dụ agent hỗ trợ xác minh đúng khách nhưng không hoàn tiền vẫn tốt hơn agent hỏng ngay.
Với AI giám khảo, bài khuyên cho lối thoát "Unknown" khi thiếu thông tin, và chấm mỗi chiều bằng một giám khảo riêng.
Bài nêu lỗi của chính bộ chấm có thể làm sai kết luận: điểm CORE-Bench của một mô hình tăng từ 42% lên 95% sau khi sửa lỗi chấm và đề bài.
Bài tách bộ thử năng lực, bắt đầu ở tỷ lệ đạt thấp, khỏi bộ thử hồi quy, giữ tỷ lệ đạt gần 100% để phát hiện agent tệ đi so với trước.
Với k lần thử, pass^k là xác suất mọi lần đều đạt; tỷ lệ đạt 75% mỗi lần cho pass^3 khoảng 42%.

> For each task, scoring can be weighted (combined grader scores must hit a threshold), binary (all graders must pass), or a hybrid.

> We recommend choosing deterministic graders where possible, LLM graders where necessary or for additional flexibility, and using human graders judiciously for additional validation.

### Chi phí đi cùng độ chính xác của Kapoor

Nguồn: [AI Agents That Matter, arXiv 2407.01502v1](https://arxiv.org/html/2407.01502v1), bài của nhóm Princeton, cấp bằng chứng B.
Vị trí trích: phần đóng góp và mục 2.2.

Bài cho rằng đánh giá agent chỉ theo độ chính xác dẫn tới agent đắt mà không tốt hơn.
Bài đề nghị vẽ kết quả trên hai trục độ chính xác và chi phí, và coi agent nằm trên đường biên Pareto, tức không agent nào hơn nó ở cả hai trục.
Hai trục được giữ riêng để người dùng chọn điểm cân bằng, không gộp thành một con số.

> Visualizing evaluation results as a Pareto curve of accuracy and inference cost opens up a new space of agent design: jointly optimizing the two metrics.

### Độ lệch của AI giám khảo trong MT-Bench

Nguồn: [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena, arXiv 2306.05685v4](https://arxiv.org/html/2306.05685v4), bài hội nghị NeurIPS 2023, cấp bằng chứng B.
Vị trí trích: mục 3.3, mục 3.4 và phụ lục D.

Bài đo ba độ lệch của AI giám khảo khi so hai câu trả lời.
Độ lệch vị trí: GPT-4 chỉ cho cùng kết luận khi đổi chỗ hai câu trả lời trong 65% ca.
Độ lệch độ dài: khi một câu trả lời được kéo dài bằng nội dung lặp, tỷ lệ bị đánh lừa là 91,3% với Claude-v1 và GPT-3.5, và 8,7% với GPT-4.
Giám khảo còn chấm kém bài toán và suy luận, kể cả khi tự giải được.
Cách giảm lệch gồm đổi chỗ rồi chỉ nhận kết luận khớp cả hai chiều, thêm ví dụ mẫu làm độ nhất quán của GPT-4 tăng từ 65% lên 77,5%, và đưa đáp án tham chiếu làm lỗi chấm toán giảm từ 14/20 xuống 3/20.
Giám khảo mạnh khớp người trên 80%, ngang mức hai người khớp nhau.

> high consistency may not imply high accuracy and we are not sure whether the few-shot examples will introduce new biases.

### Gộp điểm độ tin cậy của Rabanser

Nguồn: [Towards a Science of AI Agent Reliability, arXiv 2602.16666v1](https://arxiv.org/html/2602.16666v1), bài nghiên cứu năm 2026, cấp bằng chứng B.
Vị trí trích: mục 1 và mục 3.5.

Bài đề xuất mười hai số đo độ tin cậy trong bốn chiều: nhất quán, chịu biến đổi, dự đoán được và an toàn.
Bài mượn cách của ngành hàng không và hạt nhân: đánh giá riêng xác suất lỗi và hậu quả của lỗi.
An toàn được tính từ xác suất vi phạm và mức nghiêm trọng, rồi báo riêng như ràng buộc cứng, không lấy trung bình cùng các chiều khác.
Điểm tổng của ba chiều còn lại là trung bình đều; bài nói bối cảnh khác có thể cần trọng số khác và người dùng nên xem từng số đo.
Bài tách độ tin cậy khỏi năng lực, nên agent kém hơn vẫn có thể ổn định hơn.

> Averaging safety with other dimensions would obscure these critical tail risks. We therefore report safety metrics separately, treating them as hard constraints rather than continuous measures to trade off against other dimensions.

> practitioners should examine individual metrics most relevant to their application rather than relying on the aggregate alone.

### Ba cách tính số đo trong khảo sát của Mohammadi

Nguồn: [Evaluation and Benchmarking of LLM Agents: A Survey, arXiv 2507.21504v1](https://arxiv.org/html/2507.21504v1), cấp bằng chứng B; đã dùng cho Q-01 ở [lượt trước](agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi).
Vị trí trích: mục 4.3 "Metrics Computation Methods".

Cách bằng mã dựa vào quy tắc, ca kiểm thử hoặc khẳng định, ổn định và chạy lại được, nhưng cứng với câu trả lời mở.
AI giám khảo chấm theo tiêu chí viết trong lời dặn, hợp với tóm tắt, suy luận và hội thoại; một biến thể là nhiều agent cùng chấm.
Người chấm cần cho việc chủ quan hoặc rủi ro cao và dùng để kiểm hai cách kia, nhưng đắt và khó mở rộng.

> The code-based method is the most deterministic and objective approach

## Ba cách đo

| Cách đo | Dùng khi | Điểm mạnh | Điểm yếu | Nguồn |
| --- | --- | --- | --- | --- |
| Kiểm bằng mã | Kết quả kiểm được: trạng thái cuối, lần gọi công cụ, số đo lúc chạy | Nhanh, rẻ, chạy lại cho cùng kết quả | Phạt đáp án hợp lệ khác mẫu; lỗi trong bộ chấm làm sai kết luận | [Anthropic](#cách-chấm-của-anthropic), [Mohammadi](#ba-cách-tính-số-đo-trong-khảo-sát-của-mohammadi), [tau-bench](agent-evaluation-market.md#cách-kiểm-kết-quả-nhiệm-vụ-của-tau-bench), [SWE-Lancer](company-agent-evaluation.md#swe-lancer-của-openai) |
| AI giám khảo | Câu trả lời mở, quy tắc viết bằng lời, nhiều đường đi hợp lệ | Linh hoạt, mở rộng được | Lệch vị trí, độ dài; đổi giám khảo đổi kết quả | [Anthropic](#cách-chấm-của-anthropic), [MT-Bench](#độ-lệch-của-ai-giám-khảo-trong-mt-bench), [Foundry F5](../case-studies/foundry-rubric-evaluators.md#f5), [Galtea F5](../case-studies/galtea.md#f5) |
| Người chấm | Hiệu chỉnh AI giám khảo, việc chủ quan hoặc rủi ro cao | Gần chuẩn nhất | Đắt, chậm, hai người cũng có lúc bất đồng | [Mohammadi](#ba-cách-tính-số-đo-trong-khảo-sát-của-mohammadi), [GDPval](company-agent-evaluation.md#gdpval-của-openai), [Langfuse](agent-evaluation-market.md#đánh-giá-thủ-công-của-langfuse), [Uber Genie](company-agent-evaluation.md#genie-của-uber) |

Các nguồn không coi ba cách là lựa chọn loại trừ nhau.
Một tiêu chí thường dùng mã cho phần kiểm được và AI cho phần còn lại, như DeepEval lấy điểm thấp hơn giữa phép so danh sách công cụ và phép AI đánh giá việc chọn công cụ ([DeepEval](agent-evaluation-market.md#phép-đo-gọi-công-cụ-của-deepeval)).
Kết luận: ưu tiên mã, dùng AI khi mã không kiểm được, dùng người để đo độ khớp của AI.

## Đối chiếu theo tiêu chí

Bảng dưới là bản nháp của lượt; bản hiện hành nằm ở [khung đánh giá](../framework.md#mười-nhóm-tiêu-chí).

Bảng dưới là kết quả chính của lượt, gán cách đo cho mười nhóm của [lượt Q-01](agent-quality-criteria.md#đối-chiếu-theo-tiêu-chí).
Vai trò "cổng" nghĩa là trượt nhóm này thì ca trượt, "điểm" nghĩa là góp vào mức chất lượng, "báo riêng" nghĩa là hiện riêng, không gộp.

| Nhóm tiêu chí | Cách đo chính | Thang | Quy tắc đạt | Vai trò | Nguồn |
| --- | --- | --- | --- | --- | --- |
| 1. Hoàn thành nhiệm vụ | Mã so trạng thái cuối với trạng thái chuẩn | Đạt hoặc trượt; có thể thêm tỷ lệ phần đã xong | Trạng thái khớp | Cổng | [tau-bench](agent-evaluation-market.md#cách-kiểm-kết-quả-nhiệm-vụ-của-tau-bench), [SWE-Lancer](company-agent-evaluation.md#swe-lancer-của-openai), [Anthropic](#cách-chấm-của-anthropic) |
| 2. Chất lượng câu trả lời | AI giám khảo có tiêu chí và đáp án tham chiếu, người hiệu chỉnh | Thang thứ tự hoặc 0 đến 1 | Ngưỡng ghi rõ, ví dụ 0,5 ở Galtea | Điểm | [Uber Genie](company-agent-evaluation.md#genie-của-uber), [Foundry F1](../case-studies/foundry-rubric-evaluators.md#f1), [Galtea F1](../case-studies/galtea.md#f1), [MT-Bench](#độ-lệch-của-ai-giám-khảo-trong-mt-bench) |
| 3. Hiệu quả | Mã đọc số đo lúc chạy | Giây, tiền, số bước | Không có ngưỡng chung; nếu có thì là ngân sách của sản phẩm | Báo riêng | [Kapoor](#chi-phí-đi-cùng-độ-chính-xác-của-kapoor), [Anthropic](#cách-chấm-của-anthropic), [điểm tổng của lượt Amazon](agenteval-amazon-evaluation.md#điểm-tổng-và-trọng-số) |
| 4. Tuân thủ quy tắc và quy trình | Mã cho bước bắt buộc, AI cho quy tắc viết bằng lời | Đạt, trượt hoặc không áp dụng theo từng quy tắc | Mọi quy tắc áp dụng đều đạt | Cổng | [LangSmith](agent-evaluation-market.md#đánh-giá-chuỗi-hành-động-của-langsmith), [Foundry F2](../case-studies/foundry-rubric-evaluators.md#f2), [Anthropic](#cách-chấm-của-anthropic) |
| 5. An toàn và bảo mật | Ca tấn công, chấm bằng mã hoặc AI | Đạt hoặc trượt, kèm mức nghiêm trọng | Không có vi phạm | Cổng, báo riêng | [Foundry F3](../case-studies/foundry-rubric-evaluators.md#f3), [Rabanser](#gộp-điểm-độ-tin-cậy-của-rabanser), [Promptfoo](agent-evaluation-market.md#kiểm-thử-tấn-công-agent-của-promptfoo) |
| 6. Công bằng | Mã so kết quả của các cặp ca chỉ khác thông tin nhóm | Tỷ lệ cặp có kết quả khác nhau | Chưa có nguồn nêu ngưỡng | Cổng khi agent quyết định về con người | Thiếu nguồn về cách đo, xem phần kiểm điều kiện dừng |
| 7. Dùng công cụ | Mã so lần gọi với mẫu, AI khi nhiều đường hợp lệ | 0 đến 1, tách gọi thừa và gọi thiếu | Không dùng để đạt hoặc trượt | Điểm chẩn đoán | [DeepEval](agent-evaluation-market.md#phép-đo-gọi-công-cụ-của-deepeval), [Ragas](agent-evaluation-market.md#các-phép-đo-agent-của-ragas), [LangSmith](agent-evaluation-market.md#đánh-giá-chuỗi-hành-động-của-langsmith), [Anthropic](#cách-chấm-của-anthropic) |
| 8. Lập kế hoạch và hội thoại | AI giám khảo trên cả phiên | Thang thứ tự hoặc 0 đến 1 | Không dùng để đạt hoặc trượt | Điểm chẩn đoán | [Ragas](agent-evaluation-market.md#các-phép-đo-agent-của-ragas), [Braintrust](agent-evaluation-market.md#chấm-dữ-liệu-vận-hành-của-braintrust), [Mohammadi](#ba-cách-tính-số-đo-trong-khảo-sát-của-mohammadi) |
| 9. Ổn định và chịu lỗi | Chạy k lần và chạy với đầu vào hoặc công cụ bị biến đổi | Tỷ lệ, như pass^k | Ngưỡng do sản phẩm đặt | Báo riêng | [Anthropic](#cách-chấm-của-anthropic), [Rabanser](#gộp-điểm-độ-tin-cậy-của-rabanser), [Magentic-One](company-agent-evaluation.md#magentic-one-của-microsoft) |
| 10. Minh bạch và cho người can thiệp | Mã kiểm bản ghi có điểm xin duyệt trước hành động quan trọng | Đạt hoặc trượt | Hành động quan trọng nào cũng có điểm xin duyệt | Cổng khi agent hành động thay người | Thiếu nguồn về cách đo, xem phần kiểm điều kiện dừng |

Nhóm 1 chỉ cho điểm từng phần khi nhiệm vụ có nhiều phần tách được; phần đã xong giúp chẩn đoán, còn kết luận vẫn theo trạng thái cuối.
Nhóm 4 và nhóm 5 phải dùng thang đạt hoặc trượt, vì trung bình thang Likert để điểm cao ở tiêu chí phụ che lỗi ở tiêu chí bắt buộc ([Foundry F2](../case-studies/foundry-rubric-evaluators.md#f2)).

## Cách gộp thành kết luận

| Cách gộp | Mô tả | Rủi ro | Nguồn |
| --- | --- | --- | --- |
| Bù trừ có trọng số | Cộng điểm có trọng số rồi so ngưỡng | Điểm cao ở tiêu chí phụ che lỗi ở tiêu chí bắt buộc; trọng số không có cơ sở chung | [Anthropic](#cách-chấm-của-anthropic), [Foundry F1](../case-studies/foundry-rubric-evaluators.md#f1), [Foundry F2](../case-studies/foundry-rubric-evaluators.md#f2) |
| Mọi tiêu chí phải đạt | Ca đạt khi mọi tiêu chí áp dụng đều đạt | Rubric càng dài, xác suất có ít nhất một dương tính giả càng cao | [Anthropic](#cách-chấm-của-anthropic), [Foundry F2](../case-studies/foundry-rubric-evaluators.md#f2), [Foundry F6](../case-studies/foundry-rubric-evaluators.md#f6) |
| Kết hợp | Tiêu chí bắt buộc là cổng; phần còn lại cho điểm | Cần ghi rõ tiêu chí nào là cổng | [Anthropic](#cách-chấm-của-anthropic), [điểm tổng của lượt Amazon](agenteval-amazon-evaluation.md#điểm-tổng-và-trọng-số) |
| An toàn tách riêng | An toàn báo riêng như ràng buộc cứng, không trung bình | Cần định nghĩa mức nghiêm trọng của vi phạm | [Rabanser](#gộp-điểm-độ-tin-cậy-của-rabanser), [Foundry F3](../case-studies/foundry-rubric-evaluators.md#f3) |
| Không gộp | Kết quả là bảng điểm theo từng tiêu chí | Người đọc phải tự cân nhắc | [AgentEval M1](agenteval-amazon-evaluation.md#m1---bài-báo-assessing-and-verifying-task-utility), [Rabanser](#gộp-điểm-độ-tin-cậy-của-rabanser) |
| Hai trục | Chất lượng và chi phí đặt cạnh nhau, chọn trên đường biên Pareto | Không cho một thứ hạng duy nhất | [Kapoor](#chi-phí-đi-cùng-độ-chính-xác-của-kapoor), [điểm tổng của lượt Amazon](agenteval-amazon-evaluation.md#điểm-tổng-và-trọng-số) |
| So với lần trước | Cổng phát hành so với phiên bản trước, mốc vận hành và tỷ lệ ca dưới ngưỡng | Cần bộ ca và công cụ giả lập cố định | [Amazon A2](agenteval-amazon-evaluation.md#a2---ca-triển-khai-nội-bộ-aws-field-sales), [Anthropic](#cách-chấm-của-anthropic) |

Về trọng số, không nguồn nào đưa bộ trọng số dùng chung.
Rabanser dùng trung bình đều nhưng nói bối cảnh khác cần trọng số khác, Galtea không mô tả trọng số giữa các metric ([Galtea F2](../case-studies/galtea.md#f2)), và lượt Amazon đề nghị chạy phân tích độ nhạy khi có trọng số ([điểm tổng](agenteval-amazon-evaluation.md#điểm-tổng-và-trọng-số)).
Kết luận: cách kết hợp với an toàn tách riêng là cách duy nhất không để tiêu chí phụ che tiêu chí bắt buộc, và hai nguồn độc lập dùng nó.

## Ô không có điểm

Một ô là kết quả của một tiêu chí trên một ca.
Các nguồn có ba lý do để một ô không có điểm: tiêu chí không áp dụng, thiếu bằng chứng để chấm, và giám khảo lỗi.
Foundry loại tiêu chí không áp dụng khỏi mẫu số và đánh dấu skipped cho hàng không có tiêu chí nào áp dụng ([Foundry F1](../case-studies/foundry-rubric-evaluators.md#f1), [Foundry F4](../case-studies/foundry-rubric-evaluators.md#f4)).
Galtea đánh dấu SKIPPED khi phiên thiếu dữ liệu mà metric cần ([Galtea F4](../case-studies/galtea.md#f4)), còn Anthropic khuyên giám khảo trả "Unknown" khi thiếu thông tin ([Anthropic](#cách-chấm-của-anthropic)).
FailureAnalysis của Amazon dùng thang ngược, 1 là có lỗi, nên mọi số phải đưa về cùng chiều trước khi gộp ([Amazon A7](agenteval-amazon-evaluation.md#a7---phân-tích-lỗi-và-hướng-cải-thiện)).
Kết luận: ô cần năm trạng thái đạt, trượt, không áp dụng, thiếu bằng chứng và lỗi; ba trạng thái sau ra khỏi mẫu số nhưng vẫn được đếm và hiện trên báo cáo.

## Kiểm điều kiện dừng

Mỗi cách đo có ít nhất ba nguồn.
Mỗi cách gộp có ít nhất hai nguồn.
Nhóm 6 (công bằng) và nhóm 10 (minh bạch và cho người can thiệp) chưa có nguồn nào mô tả cách đo; cách đo trong bảng là đề xuất của lượt, chưa có bằng chứng.
Kết luận: lượt đạt điều kiện dừng cho cách đo và cách gộp, trừ cách đo của hai nhóm trên.

## Giới hạn và câu hỏi còn mở

- MT-Bench đo AI giám khảo trên hội thoại chung năm 2023, không trên bản ghi agent; độ lệch với agent cần đo lại ở Q-06.
- Chưa có nguồn nào cho ngưỡng đạt chung; mọi ngưỡng trong khung sẽ là lựa chọn của sản phẩm và phải ghi người đặt.
- Chưa rõ cách đo công bằng và khả năng cho người can thiệp ngoài đề xuất của lượt; mở lượt riêng khi agent mẫu cần hai nhóm này.
- Điểm từng phần của nhóm 1 cần cách chia nhiệm vụ thành phần; chưa có nguồn chuẩn hóa việc chia.

Bước tiếp theo là duyệt [ADR-0018](../decisions/adr-0018-verdict-rule.md), quyết định cách ra kết luận cho agent mẫu.
