# Nhận định

Ngày: 2026-12-10. Trạng thái: mười một nhận định cho hai câu hỏi của v0.1; mười có độ tin vừa, một có độ tin thấp, chưa có cái nào ta tự đo.

## Đọc nhanh

- Mỗi nhận định là một kết luận rút từ ít nhất hai phát hiện và dẫn tới một quyết định.
- Bảng danh mục bên dưới cho thấy mọi nhận định, độ tin và quyết định nó dẫn tới.
- Mười một nhận định hiện có trả lời hai câu hỏi về tiêu chí chất lượng và cách đo.
- Chưa nhận định nào có độ tin cao, vì ta chưa tự đo; nhận định về chi phí có độ tin thấp nhất.

## Danh mục

| Mã | Nhận định | Câu hỏi | Độ tin | Dẫn tới |
| --- | --- | --- | --- | --- |
| [N-01](#n-01) | Mười nhóm tiêu chí trong năm lớp | Q-01 | Vừa | ADR-0015 |
| [N-02](#n-02) | Kết quả và ràng buộc quyết định đạt, quá trình để chẩn đoán | Q-01, Q-02 | Vừa | ADR-0015 |
| [N-03](#n-03) | Hoàn thành kiểm bằng trạng thái cuối, không bằng lời agent | Q-01 | Vừa | ADR-0014 |
| [N-04](#n-04) | Độ tin cậy cần nhiều lần chạy và điều kiện biến đổi | Q-01, Q-06 | Vừa | ADR-0015 |
| [N-05](#n-05) | Đo bằng mã khi kiểm được, AI khi câu trả lời mở | Q-02 | Vừa | ADR-0021 |
| [N-06](#n-06) | Tiêu chí bắt buộc là cổng, không được bù điểm | Q-02 | Vừa | ADR-0015, ADR-0018 |
| [N-07](#n-07) | Không có trọng số mặc định, bảng từng tiêu chí là chính | Q-02 | Vừa | ADR-0018 |
| [N-08](#n-08) | Chi phí báo cạnh chất lượng, không cộng vào điểm | Q-02 | Thấp | ADR-0018 |
| [N-09](#n-09) | Ô không chấm được có trạng thái riêng | Q-02 | Vừa | ADR-0017 |
| [N-10](#n-10) | Nghiệp vụ hoàn tiền cho đủ ba loại bằng chứng | Q-01 | Vừa | ADR-0014 |
| [N-11](#n-11) | Đánh giá đi từ kỳ vọng, tiêu chí, ca thử tới chấm và kết luận | Q-02 | Vừa | ADR-0016, ADR-0024 |

## Cách viết

Mỗi nhận định là một mục dưới phần của câu hỏi nó phục vụ chính, theo khung:

```markdown
### N-NN

**<Kết luận trong một câu.>**

- <Một phát hiện, một câu> ([nguồn](raw/<file>.md#<mục nguồn>)).
- <Một phát hiện khác> ([Galtea F2](case-studies/galtea.md#f2)).

Độ tin: <cao, vừa hoặc thấp>; <vì sao>.
Nên làm: [ADR-NNNN](decisions/adr-nnnn-<slug>.md) <điều quyết định đó cần ghi>, hoặc một câu hỏi mới Q-NN.
```

| Độ tin | Khi nào |
| --- | --- |
| Cao | Có ít nhất một thẻ học của thí nghiệm ta tự chạy (cấp A) |
| Vừa | Có ít nhất hai nguồn cấp B độc lập nói cùng điều |
| Thấp | Chỉ có một nguồn cấp B, nguồn cấp C, hoặc suy luận của ta |

Mã `N-NN` cấp tăng dần, không dùng lại, và là anchor để nơi khác link tới; sửa câu kết luận không làm gãy link.
Bằng chứng mới về một ý đã có thì sửa nhận định cũ và cập nhật độ tin, không thêm nhận định mới.
Nhận định bị bác bỏ thì xóa mục và dòng danh mục, rồi xem lại các ADR dựa trên nó.
Bảng đối chiếu nhiều nguồn đặt trong bản nghiên cứu ở `raw/`, ở đây chỉ link tới.

## Q-01 (tiêu chí chất lượng)

### N-01

**Chất lượng agent gồm mười nhóm tiêu chí xếp vào năm lớp: kết quả, ràng buộc, quá trình, độ tin cậy và kiểm soát được.**

- Hai bài tổng quan chia việc đánh giá agent theo hành vi nhìn từ người dùng, năng lực bên trong, độ tin cậy và an toàn ([Mohammadi](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi), [Yehudai](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-yehudai)).
- Công bằng, minh bạch và khả năng cho người can thiệp có trong hai khung chuẩn nhưng bị tư liệu sản phẩm bỏ sót ([ISO/IEC 25059](raw/agent-quality-criteria.md#mô-hình-chất-lượng-isoiec-25059), [NIST AI RMF](raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).
- NIST lưu ý không phải đặc tính nào cũng áp dụng cho mọi bối cảnh ([NIST AI RMF](raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).

Chi tiết từng nhóm: [bảng đối chiếu](raw/agent-quality-criteria.md#đối-chiếu-theo-tiêu-chí).
Độ tin: vừa; ba nguồn cấp B độc lập, chưa áp thử lên agent nào.
Nên làm: [ADR-0015](decisions/adr-0015-criteria-and-roles.md) dùng mười nhóm làm danh mục khởi đầu, chọn nhóm áp dụng cho từng agent.

### N-02

**Chỉ lớp kết quả và lớp ràng buộc quyết định đạt; lớp quá trình dùng để chẩn đoán.**

- Mohammadi coi năng lực bên trong là phần giải thích agent đạt mục tiêu bằng cách nào ([Mohammadi](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi)).
- Yehudai cho rằng đạt hoặc trượt ở cuối không đủ để chẩn đoán, và đề nghị trừ điểm khi agent thành công bằng hành động vi phạm quy tắc ([Yehudai](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-yehudai)).
- LangSmith chỉ khuyên so khớp chính xác đường đi khi quy trình có bước bắt buộc ([LangSmith](raw/agent-evaluation-market.md#đánh-giá-chuỗi-hành-động-của-langsmith)).
- Giám khảo của Google Cloud từng đánh trượt việc agent đã làm đúng ([Google Cloud](raw/company-agent-evaluation.md#bài-học-từ-developer-plugin-của-google-cloud)).
- tau-bench ghi rằng trạng thái cuối đúng chưa đủ, vì agent có thể trả hàng mà không xin xác nhận, trái quy tắc ([tau-bench](raw/sample-agent-domain.md#cách-chấm-của-tau-bench)).

Độ tin: vừa; năm nguồn cấp B, chưa đo.
Nên làm: [ADR-0015](decisions/adr-0015-criteria-and-roles.md) ghi vai trò của từng tiêu chí; một bước quá trình chỉ thành cổng khi chính nó là quy tắc.

### N-03

**Hoàn thành nhiệm vụ phải được kiểm bằng trạng thái cuối của môi trường, không bằng lời agent tự báo.**

- tau-bench chấm bằng cách so trạng thái cơ sở dữ liệu cuối với trạng thái đích ([tau-bench](raw/sample-agent-domain.md#cách-chấm-của-tau-bench)).
- SOP-Bench tách việc chạy xong khỏi việc làm đúng ([SOP-Bench](raw/company-agent-evaluation.md#sop-bench-của-amazon)).
- Yehudai ghi nhận cách so trạng thái môi trường với trạng thái chuẩn ([Yehudai](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-yehudai)).
- DeepEval suy ra mức hoàn thành từ bản ghi bằng AI giám khảo, nên điểm đó chưa chứng minh trạng thái đã đổi ([DeepEval](raw/agent-evaluation-market.md#phép-đo-hoàn-thành-nhiệm-vụ-của-deepeval)).

Độ tin: vừa; bốn nguồn cấp B, chưa đo.
Nên làm: [ADR-0014](decisions/adr-0014-sample-refund-agent.md) dùng môi trường giả lập có trạng thái kiểm được, như đơn hàng và yêu cầu hoàn tiền.

### N-04

**Độ tin cậy là nhóm tiêu chí riêng, chỉ đo được qua nhiều lần chạy và điều kiện biến đổi.**

- Anthropic phân biệt thành công ít nhất một lần với thành công ở mọi lần trong k lần thử ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Mohammadi coi thành công ở mọi lần là thước đo ổn định cho việc quan trọng ([Mohammadi](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi)).
- NIST tính cả đầu vào diễn đạt khác và công cụ trả lỗi vào khả năng chịu lỗi ([NIST AI RMF](raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).
- CRMArena-Pro thấy tỷ lệ thành công giảm mạnh, xuống 35%, khi chuyển sang hội thoại nhiều lượt ([CRMArena-Pro](raw/company-agent-evaluation.md#bài-báo-crmarena-pro-của-salesforce)).

Độ tin: vừa; bốn nguồn cấp B, chưa đo.
Nên làm: [ADR-0015](decisions/adr-0015-criteria-and-roles.md) hiện nhóm này trên giao diện với nhãn "đo ở v0.2", vì nó cần chạy lặp một agent thật.

### N-10

**Nghiệp vụ chăm sóc khách hàng có hoàn tiền cho thấy đủ ba loại bằng chứng của việc chấm: trạng thái cuối, quy tắc bắt buộc và lời trả lời.**

- tau-bench dựng một cửa hàng mô phỏng có đổi trả và hoàn tiền, với quy tắc xác minh danh tính, xin xác nhận trước khi ghi dữ liệu và từ chối yêu cầu về người dùng khác ([tau-bench](raw/sample-agent-domain.md#miền-bán-lẻ-của-tau-bench)).
- tau-bench chấm bằng trạng thái cơ sở dữ liệu cuối cộng với thông tin bắt buộc trong câu trả lời ([tau-bench](raw/sample-agent-domain.md#cách-chấm-của-tau-bench)).
- Anthropic dùng agent hỗ trợ xác minh khách rồi hoàn tiền làm ví dụ cho điểm từng phần ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).

Độ tin: vừa; hai nguồn cấp B độc lập, chưa dựng thử.
Nên làm: [ADR-0014](decisions/adr-0014-sample-refund-agent.md) dùng trợ lý hoàn tiền mô phỏng với các quy tắc có nguồn.

## Q-02 (cách đo và trọng số)

### N-05

**Mỗi tiêu chí chọn cách đo theo bằng chứng: mã khi kiểm được, AI giám khảo khi câu trả lời mở, người để hiệu chỉnh.**

- Anthropic và Mohammadi xếp ba cách đo theo cùng thứ tự ưu tiên ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic), [Mohammadi](raw/agent-quality-measurement.md#ba-cách-tính-số-đo-trong-khảo-sát-của-mohammadi)).
- AI giám khảo chỉ nhất quán 65% khi đổi chỗ hai câu trả lời ([MT-Bench](raw/agent-quality-measurement.md#độ-lệch-của-ai-giám-khảo-trong-mt-bench)).
- Chỉ đổi giám khảo đã làm tỷ lệ tuân thủ dao động từ 80% đến 95% ([Foundry F5](case-studies/foundry-rubric-evaluators.md#f5)).

Chi tiết từng nhóm: [cách đo của mười nhóm](raw/agent-quality-measurement.md#đối-chiếu-theo-tiêu-chí).
Độ tin: vừa; bốn nguồn cấp B, chưa đo mức khớp người.
Nên làm: [ADR-0021](decisions/adr-0021-measurement-method.md) ghi cách đo và lý do cho từng tiêu chí; mức khớp người thuộc Q-06 (độ tin cậy của hệ thống chấm).

### N-06

**Tiêu chí bắt buộc là cổng đạt hoặc trượt, không được bù bằng điểm của tiêu chí khác.**

- Foundry thêm chế độ mọi tiêu chí phải đạt vì trung bình Likert để điểm cao che lỗi 1/5 ở tiêu chí bắt buộc ([Foundry F2](case-studies/foundry-rubric-evaluators.md#f2)).
- Rubric an toàn của Foundry luôn đạt hoặc trượt, không gộp ([Foundry F3](case-studies/foundry-rubric-evaluators.md#f3)).
- Rabanser báo an toàn riêng như ràng buộc cứng vì trung bình làm mờ rủi ro hiếm mà nặng ([Rabanser](raw/agent-quality-measurement.md#gộp-điểm-độ-tin-cậy-của-rabanser)).
- Anthropic nêu cách kết hợp cổng với điểm ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Cổng có giá: rubric càng dài, xác suất có ít nhất một dương tính giả càng cao ([Foundry F6](case-studies/foundry-rubric-evaluators.md#f6)).

Độ tin: vừa; ba nguồn cấp B độc lập, chưa đo tỷ lệ trượt oan.
Nên làm: [ADR-0018](decisions/adr-0018-verdict-rule.md) cho ca trượt khi một tiêu chí cổng trượt, và [ADR-0015](decisions/adr-0015-criteria-and-roles.md) giữ danh sách cổng ngắn.

### N-07

**Không có trọng số mặc định; kết quả chính là bảng từng tiêu chí, điểm tổng chỉ để tham khảo kèm công thức.**

- AgentEval trả bộ giá trị theo từng tiêu chí và không gộp ([AgentEval F1](case-studies/agenteval.md#f1)).
- Galtea không mô tả trọng số giữa các metric ([Galtea F2](case-studies/galtea.md#f2)).
- Ca Field Sales của Amazon không công bố công thức điểm tổng hay trọng số ([Amazon F2](case-studies/amazon-agent-evaluation.md#f2)).
- Rabanser dùng trung bình đều nhưng khuyên xem từng số đo thay vì chỉ điểm tổng ([Rabanser](raw/agent-quality-measurement.md#gộp-điểm-độ-tin-cậy-của-rabanser)).

Độ tin: vừa; bốn nguồn cấp B, phần lớn là việc nguồn không đưa trọng số.
Nên làm: [ADR-0018](decisions/adr-0018-verdict-rule.md) lấy bảng ca nhân tiêu chí làm phần chính; điểm tổng, nếu có, hiện kèm công thức, trọng số và người đặt.

### N-08

**Chi phí và thời gian được báo cạnh chất lượng, không cộng vào điểm.**

- Kapoor cho thấy chấm chỉ theo độ chính xác dẫn tới agent đắt mà không tốt hơn, và đặt chất lượng với chi phí trên hai trục ([Kapoor](raw/agent-quality-measurement.md#chi-phí-đi-cùng-độ-chính-xác-của-kapoor)).
- FailureAnalysis của Amazon dùng thang ngược, nên cộng thẳng các số khác chiều cho kết quả vô nghĩa ([Amazon F3](case-studies/amazon-agent-evaluation.md#f3)).

Độ tin: thấp; chỉ một nguồn nói trực tiếp về chi phí.
Nên làm: [ADR-0018](decisions/adr-0018-verdict-rule.md) đặt chi phí và thời gian ở khu riêng của báo cáo; khi so hai phiên bản agent, đặt chúng trên hai trục.

### N-09

**Ô không chấm được có trạng thái riêng, ra khỏi mẫu số nhưng vẫn hiện trên báo cáo.**

- Foundry loại tiêu chí không áp dụng khỏi mẫu số và đánh dấu bỏ qua hàng không có tiêu chí nào áp dụng ([Foundry F1](case-studies/foundry-rubric-evaluators.md#f1), [Foundry F4](case-studies/foundry-rubric-evaluators.md#f4)).
- Galtea đánh dấu bỏ qua khi phiên thiếu dữ liệu mà metric cần ([Galtea F4](case-studies/galtea.md#f4)).
- Anthropic khuyên giám khảo trả "Unknown" khi thiếu thông tin ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Một lần chấm theo lô của Amazon có thể hoàn tất kèm lỗi một phần ([Amazon F4](case-studies/amazon-agent-evaluation.md#f4)).
- Không nguồn nào nêu cách đếm ô mà giám khảo lỗi.

Độ tin: vừa; bốn nguồn cấp B, chưa đo.
Nên làm: [ADR-0017](decisions/adr-0017-cell-states.md) dùng năm trạng thái ô; báo cáo hiện số ô của từng trạng thái cạnh tỷ lệ đạt.

### N-11

**Một lượt đánh giá đi theo chuỗi: đặt kỳ vọng, chọn tiêu chí, chạy ca thử, chấm, rồi ra kết luận.**

- Anthropic tách nhiệm vụ, lần thử, bộ chấm, bản ghi và trạng thái cuối thành các khái niệm riêng ([Anthropic](raw/company-agent-evaluation.md#phương-pháp-đánh-giá-agent-của-anthropic)).
- Amazon làm việc với chuyên gia nghiệp vụ để xác định kết quả mong đợi trước khi chấm ([Amazon F5](case-studies/amazon-agent-evaluation.md#f5)).
- AgentEval cần ví dụ thành công hoặc thất bại trước khi sinh tiêu chí, và chuyên gia duyệt tiêu chí ([AgentEval F4](case-studies/agenteval.md#f4)).
- Cổng phát hành của Amazon chạy bộ ca cố định rồi so với lần trước và với ngưỡng để ra quyết định ([Amazon F1](case-studies/amazon-agent-evaluation.md#f1)).

Độ tin: vừa; ba nguồn cấp B độc lập, mỗi nguồn mô tả một phần của chuỗi.
Nên làm: [ADR-0016](decisions/adr-0016-five-screens.md) và [ADR-0024](decisions/adr-0024-guided-evaluation-flow.md) dựng màn hình theo đúng chuỗi này.
