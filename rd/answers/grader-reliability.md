# Q-06 (độ tin cậy của hệ thống chấm)

Ngày: 2026-12-11. Trạng thái: hướng sơ bộ; có số tham chiếu từ nguồn ngoài, chưa có số đo của ta.

## Đọc nhanh

Trả lời: giám khảo AI mạnh có thể khớp người khoảng 80%, ngang hai người khớp nhau, nhưng con số đó đo trên hội thoại chung, không trên bản ghi agent.
Giám khảo lệch theo vị trí, độ dài và đổi kết luận khi đổi mô hình, và chấm ổn định không có nghĩa là chấm đúng.
Vì vậy hệ thống phải tự đo mức khớp với người trên chính agent được chấm, và ghi phiên bản giám khảo.

Còn mở: chưa có hệ thống chấm thật và người chấm; v0.2 cần chấm một agent trên khoảng 20 đến 30 bản ghi, cho người chấm cùng bộ đó, rồi đo tỷ lệ khớp từng tiêu chí và tỷ lệ trượt oan ở cổng.

## Giám khảo mạnh khớp người khoảng 80%

**Giám khảo AI mạnh khớp người trên 80%, ngang mức hai người khớp nhau, nhưng vẫn lệch theo vị trí và độ dài, và chưa được coi ngang người chấm.**

- MT-Bench đo giám khảo mạnh khớp người trên 80%, nhưng chỉ 65% kết luận giữ nguyên khi đổi chỗ hai câu trả lời; thêm ví dụ mẫu nâng lên 77,5%, và đưa đáp án tham chiếu làm lỗi chấm toán giảm từ 14/20 xuống 3/20 ([MT-Bench](../raw/agent-quality-measurement.md#độ-lệch-của-ai-giám-khảo-trong-mt-bench)).
- GDPval có bộ chấm tự động ước lượng ý kiến chuyên gia, nhưng chưa coi nó đáng tin ngang người chấm ([GDPval](../raw/company-agent-evaluation.md#gdpval-của-openai)).

## Chấm ổn định chưa phải chấm đúng

**Một giám khảo cho cùng điểm khi chấm lại chưa chứng minh nó khớp người hay bắt được lỗi.**

- AgentEval ghi rằng sự ổn định của điểm chưa tự chứng minh khớp người chấm hoặc phát hiện được mọi thay đổi chất lượng ([AgentEval](../raw/agenteval-amazon-evaluation.md#m1---bài-báo-assessing-and-verifying-task-utility)).
- Một nghiên cứu thử ba bộ chấm trên hai agent thấy điểm ổn định và quyết định đạt hoặc trượt ổn định là hai phép đo khác nhau ([kiểm chứng bộ chấm](../raw/agenteval-amazon-evaluation.md#v1---kiểm-chứng-bộ-chấm-trên-hai-agent-phân-tích)).
- MT-Bench cảnh báo độ nhất quán cao chưa chắc là độ chính xác cao ([MT-Bench](../raw/agent-quality-measurement.md#độ-lệch-của-ai-giám-khảo-trong-mt-bench)).

## Đổi giám khảo làm đổi kết luận

**Đổi mô hình giám khảo hay chuẩn bằng chứng làm đổi kết luận, nên mỗi điểm phải ghi phiên bản giám khảo và đo lại mức khớp khi đổi.**

- Chuyển ba metric sang giám khảo khác làm 4% đến 9% kết luận của Galtea có thể đổi ([Galtea F5](../case-studies/galtea.md#f5)).
- Chỉ đổi giám khảo trên cùng bản ghi đã làm tỷ lệ tuân thủ dao động từ 80% đến 95% ([Foundry F5](../case-studies/foundry-rubric-evaluators.md#f5)).

## Đo mức khớp bằng nhãn của người

**Cách làm phổ biến là để chuyên gia gán nhãn một phần bản ghi, đo mức đồng thuận với giám khảo, rồi hiệu chỉnh giám khảo theo nhãn đó.**

- Langfuse hướng dẫn đo mức đồng thuận và hiệu chỉnh giám khảo theo nhãn chuyên gia ([Langfuse](../raw/agent-evaluation-market.md#đánh-giá-thủ-công-của-langfuse)).
- Crux hiệu chỉnh phép chấm theo phán đoán của chuyên gia, nhưng không công bố mức đồng thuận đạt được ([Crux](../raw/agent-evaluation-new-products.md#crux-labs)).
- Nghiên cứu kiểm chứng bộ chấm dùng 36 ca mỗi agent do chuyên gia gán nhãn, và cảnh báo nguy cơ vòng tròn khi người sửa nhãn sau khi máy gắn cờ ([kiểm chứng bộ chấm](../raw/agenteval-amazon-evaluation.md#v1---kiểm-chứng-bộ-chấm-trên-hai-agent-phân-tích)).

## Đã tìm hiểu

Đã tìm hiểu: [lượt cách đo và gộp kết quả](../raw/agent-quality-measurement.md), [lượt AgentEval và Amazon](../raw/agenteval-amazon-evaluation.md), các hồ sơ case [Foundry](../case-studies/foundry-rubric-evaluators.md#phát-hiện) và [Galtea](../case-studies/galtea.md#phát-hiện).

Trong khung: chưa vào khung.
