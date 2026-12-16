# Q-02 (cách đo và trọng số)

Ngày: 2026-12-11. Trạng thái: có hướng, chưa đo; luật "một ca trượt là chặn" là suy luận của ta và cần đo tỷ lệ trượt oan ở Q-06 (độ tin cậy của hệ thống chấm).

## Đọc nhanh

Trả lời: mỗi tiêu chí đo bằng mã khi kiểm được, bằng AI giám khảo khi câu trả lời mở, và dùng người chấm để hiệu chỉnh AI.
Không có bộ trọng số dùng chung, nên kết luận đi theo cổng: một ca trượt khi một tiêu chí cổng trượt, và báo cáo Chặn khi có ca trượt ở tuân thủ hoặc an toàn hay tỷ lệ hoàn thành dưới ngưỡng.
Điểm tổng, nếu có, chỉ để tham khảo và hiện kèm công thức; chi phí và thời gian báo riêng.

Còn mở: không có ngưỡng đạt chung; công bằng và minh bạch chưa có cách đo có nguồn; mentor kỳ vọng một điểm tổng thể, cần thống nhất cách hiện điểm tổng.

## Mã khi kiểm được, AI khi câu trả lời mở, người để hiệu chỉnh

**Mỗi tiêu chí chọn cách đo theo bằng chứng của nó: mã khi kiểm được, AI giám khảo khi câu trả lời mở, người để hiệu chỉnh.**

- Anthropic và Mohammadi xếp ba cách đo theo cùng thứ tự ưu tiên ([Anthropic](../raw/agent-quality-measurement.md#cách-chấm-của-anthropic), [Mohammadi](../raw/agent-quality-measurement.md#ba-cách-tính-số-đo-trong-khảo-sát-của-mohammadi)).
- AI giám khảo chỉ cho cùng kết luận trong 65% ca khi đổi chỗ hai câu trả lời ([MT-Bench](../raw/agent-quality-measurement.md#độ-lệch-của-ai-giám-khảo-trong-mt-bench)).
- Chỉ đổi giám khảo đã làm tỷ lệ tuân thủ dao động từ 80% đến 95% ([Foundry F5](../case-studies/foundry-rubric-evaluators.md#f5)).
- Bộ chấm bằng mã cũng có lỗi: sửa lỗi chấm đã làm điểm một mô hình tăng từ 42% lên 95% ([Anthropic](../raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).

## Tiêu chí bắt buộc là cổng, không bù điểm

**Tiêu chí bắt buộc là cổng đạt hoặc trượt, không được bù bằng điểm của tiêu chí khác; nhưng mỗi cổng thêm làm tăng xác suất trượt oan.**

- Foundry thêm chế độ mọi tiêu chí phải đạt vì trung bình để điểm cao che lỗi 1/5 ở tiêu chí bắt buộc ([Foundry F2](../case-studies/foundry-rubric-evaluators.md#f2)).
- Rubric an toàn của Foundry luôn đạt hoặc trượt, không gộp ([Foundry F3](../case-studies/foundry-rubric-evaluators.md#f3)).
- Rabanser báo an toàn riêng như ràng buộc cứng vì trung bình làm mờ rủi ro hiếm mà nặng ([Rabanser](../raw/agent-quality-measurement.md#gộp-điểm-độ-tin-cậy-của-rabanser)).
- Anthropic nêu cách kết hợp cổng với điểm ([Anthropic](../raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Intercom cho trượt cả ca khi một tiêu chí trượt ([Intercom](../raw/agent-evaluation-new-products.md#intercom-fin-evals-và-releases)).
- Cổng có giá: rubric càng dài, xác suất có ít nhất một dương tính giả càng cao ([Foundry F6](../case-studies/foundry-rubric-evaluators.md#f6)).

## Không có trọng số mặc định

**Không có trọng số mặc định; kết quả chính là bảng từng ca và từng tiêu chí, điểm tổng chỉ để tham khảo kèm công thức.**

- AgentEval trả bộ giá trị theo từng tiêu chí và không gộp ([AgentEval F1](../case-studies/agenteval.md#f1)).
- Galtea không mô tả trọng số giữa các metric ([Galtea F2](../case-studies/galtea.md#f2)).
- Ca Field Sales của Amazon không công bố công thức điểm tổng hay trọng số ([Amazon F2](../case-studies/amazon-agent-evaluation.md#f2)).
- Rabanser dùng trung bình đều nhưng khuyên xem từng số đo thay vì chỉ điểm tổng ([Rabanser](../raw/agent-quality-measurement.md#gộp-điểm-độ-tin-cậy-của-rabanser)).

## Chi phí báo riêng, không cộng vào điểm

**Chi phí và thời gian được báo riêng chất lượng, không cộng vào điểm; chỉ một nguồn nói trực tiếp về chi phí.**

- Kapoor cho thấy chấm chỉ theo độ chính xác dẫn tới agent đắt mà không tốt hơn, và đặt chất lượng với chi phí trên hai trục ([Kapoor](../raw/agent-quality-measurement.md#chi-phí-đi-cùng-độ-chính-xác-của-kapoor)).
- Một phép đo của Amazon dùng thang ngược, nên cộng thẳng các số khác chiều cho kết quả vô nghĩa ([Amazon F3](../case-studies/amazon-agent-evaluation.md#f3)).

## Ô không chấm được có trạng thái riêng

**Ô không chấm được có trạng thái riêng, ra khỏi mẫu số nhưng vẫn hiện trên báo cáo.**

- Foundry loại tiêu chí không áp dụng khỏi mẫu số và đánh dấu bỏ qua hàng không có tiêu chí nào áp dụng ([Foundry F1](../case-studies/foundry-rubric-evaluators.md#f1), [Foundry F4](../case-studies/foundry-rubric-evaluators.md#f4)).
- Galtea đánh dấu bỏ qua khi phiên thiếu dữ liệu mà metric cần ([Galtea F4](../case-studies/galtea.md#f4)).
- Anthropic khuyên giám khảo trả "Unknown" khi thiếu thông tin ([Anthropic](../raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Một lần chấm theo lô của Amazon có thể hoàn tất kèm lỗi một phần ([Amazon F4](../case-studies/amazon-agent-evaluation.md#f4)).
- Không nguồn nào nêu cách đếm ô mà giám khảo lỗi.

## Đánh giá đi từ kỳ vọng tới kết luận

**Một lượt đánh giá đi theo chuỗi: đặt kỳ vọng, chọn tiêu chí, chạy ca thử, chấm, rồi ra kết luận.**

- Anthropic tách nhiệm vụ, lần thử, bộ chấm, bản ghi và trạng thái cuối thành các khái niệm riêng ([Anthropic](../raw/company-agent-evaluation.md#phương-pháp-đánh-giá-agent-của-anthropic)).
- Amazon làm việc với chuyên gia nghiệp vụ để xác định kết quả mong đợi trước khi chấm ([Amazon F5](../case-studies/amazon-agent-evaluation.md#f5)).
- AgentEval cần ví dụ thành công hoặc thất bại trước khi sinh tiêu chí, và chuyên gia duyệt tiêu chí ([AgentEval F4](../case-studies/agenteval.md#f4)).
- Cổng phát hành của Amazon chạy bộ ca cố định rồi so với lần trước và với ngưỡng để ra quyết định ([Amazon F1](../case-studies/amazon-agent-evaluation.md#f1)).
- Galtea bắt người dùng mô tả agent trước, rồi để AI đề xuất đặc tả, tiêu chí và ca thử ([Galtea](../raw/evaluation-onboarding-flow.md#đăng-ký-agent-trong-galtea)).

## Đã tìm hiểu

Đã tìm hiểu: [lượt cách đo và gộp kết quả](../raw/agent-quality-measurement.md) với Anthropic, Kapoor, MT-Bench và Rabanser, các hồ sơ case [Foundry](../case-studies/foundry-rubric-evaluators.md#phát-hiện), [Galtea](../case-studies/galtea.md#phát-hiện), [AgentEval](../case-studies/agenteval.md#phát-hiện) và [Amazon](../case-studies/amazon-agent-evaluation.md#phát-hiện), [lượt luồng bắt đầu đánh giá](../raw/evaluation-onboarding-flow.md), [lượt chọn nền cho máy chấm](../raw/evaluation-engine-selection.md), [quyết định chọn nền máy chấm](../decisions/adr-0026-evaluation-engine.md).

Trong khung: [cách đo](../framework.md#mười-nhóm-tiêu-chí), [trạng thái của một ô](../framework.md#trạng-thái-của-một-ô) và [luật kết luận](../framework.md#luật-kết-luận).
