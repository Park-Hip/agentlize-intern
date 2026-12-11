# Câu trả lời theo câu hỏi

Ngày: 2026-12-11. Trạng thái: hai câu đầu có câu trả lời từ nguồn ngoài, chưa đo trên agent thật; bốn câu sau mới có hướng sơ bộ.

## Đọc nhanh

- File này trả lời từng câu hỏi nghiên cứu: trả lời ngắn, đã tìm hiểu gì, rút ra những ý nào và còn mở gì.
- Mỗi ý rút ra dựa trên ít nhất hai nguồn, và nguồn được gọi bằng tên để người đọc nhận ra.
- Hai câu về tiêu chí và cách đo đã thành khung đánh giá hiện hành trong [framework.md](framework.md).
- Bốn câu còn lại mới có hướng gom từ các lượt quét rộng, chưa được nghiên cứu riêng.
- Muốn kiểm lại một ý thì bấm vào tên nguồn để tới câu trích trong bản nghiên cứu thô.

## Cách đọc và cách viết

Mỗi câu hỏi là một phần `## Q-NN`, mở đầu bằng năm dòng:

```markdown
Trả lời: <câu thứ nhất>.
<câu thứ hai, mỗi câu một dòng>.

Trạng thái: <có hướng, chưa đo | hướng sơ bộ | đã đo>; <vì sao>.

Đã tìm hiểu: <các lượt nghiên cứu và hồ sơ case, có link>.

Còn mở: <điều chưa trả lời và vòng sẽ trả lời>.

Trong khung: <link tới mục của framework.md, hoặc "chưa vào khung">.
```

Sau năm dòng là các ý rút ra, mỗi ý một mục `###` theo khung:

```markdown
### <Tên ngắn của ý>

**<Ý trong một câu.>**

- <Một phát hiện, một câu> ([Tên nguồn](raw/<file>.md#<mục nguồn>)).
- <Một phát hiện khác> ([Galtea F2](case-studies/galtea.md#f2)).
```

Mỗi ý cần ít nhất hai link tới phát hiện: mục nguồn có dòng `Nguồn:` trong `raw/`, mục `### FN` của hồ sơ case, hoặc thẻ học của một thí nghiệm.
Bảng tổng hợp của ta trong `raw/` không phải phát hiện.
ADR dẫn căn cứ bằng link tới một ý, ví dụ `../answers.md#tiêu-chí-bắt-buộc-là-cổng-không-bù-điểm`, thay vì chép lại ý đó.

## Từ nguồn tới khung

```mermaid
flowchart LR
  A["Phát hiện đã ghi<br/>mục nguồn và hồ sơ case"] --> B["Phát hiện được dùng<br/>trong câu trả lời"]
  B --> C["Ý rút ra<br/>mỗi ý từ hai nguồn trở lên"]
  C --> D["Quyết định<br/>ADR"]
  D --> E["Khung đánh giá<br/>framework.md"]
```

`python tools/check-docs.py` in số lượng của từng tầng ở dòng `R&D funnel`, để thấy bao nhiêu phần nghiên cứu thật sự đi vào khung.

## Q-01 (tiêu chí chất lượng)

Trả lời: chất lượng agent được chấm theo một danh mục mười nhóm tiêu chí, xếp trong năm lớp: kết quả, ràng buộc, quá trình, độ tin cậy và kiểm soát được.
Không nhóm nào áp dụng cho mọi agent, nên mỗi agent chọn nhóm áp dụng và gán cho mỗi nhóm một vai trò; ba nhóm mặc định là cổng: hoàn thành nhiệm vụ, tuân thủ, an toàn.

Trạng thái: có hướng, chưa đo; nhiều nguồn độc lập đồng ý, nhưng khung chưa được áp lên agent thật nào.

Đã tìm hiểu: [lượt tiêu chí chất lượng](raw/agent-quality-criteria.md) với hai bài tổng quan và hai bộ chuẩn, [lượt nghiệp vụ agent mẫu](raw/sample-agent-domain.md), bốn lượt quét rộng đã đóng băng trong [raw/](raw/README.md#mục-lục).

Còn mở: ranh giới giữa tuân thủ và an toàn còn mờ; bộ chuẩn ISO mới đọc qua bản tóm tắt; công bằng và minh bạch chưa có cách đo có nguồn.

Trong khung: [mười nhóm tiêu chí](framework.md#mười-nhóm-tiêu-chí) và [áp dụng cho trợ lý hoàn tiền](framework.md#áp-dụng-cho-trợ-lý-hoàn-tiền).

### Mười nhóm tiêu chí trong năm lớp

**Chất lượng agent gồm mười nhóm tiêu chí xếp vào năm lớp, và không nhóm nào áp dụng cho mọi bối cảnh.**

- Hai bài tổng quan chia việc đánh giá agent theo hành vi nhìn từ người dùng, năng lực bên trong, độ tin cậy và an toàn ([Mohammadi](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi), [Yehudai](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-yehudai)).
- Công bằng, minh bạch và khả năng cho người can thiệp có trong hai khung chuẩn nhưng bị tư liệu sản phẩm bỏ sót ([ISO/IEC 25059](raw/agent-quality-criteria.md#mô-hình-chất-lượng-isoiec-25059), [NIST AI RMF](raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).
- NIST lưu ý không phải đặc tính nào cũng áp dụng cho mọi bối cảnh ([NIST AI RMF](raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).

### Kết quả và ràng buộc quyết định đạt, quá trình để chẩn đoán

**Chỉ lớp kết quả và lớp ràng buộc quyết định đạt hay trượt; đạt mục tiêu bằng hành động trái quy tắc vẫn là trượt, và lớp quá trình dùng để giải thích vì sao.**

- Mohammadi coi năng lực bên trong là phần giải thích agent đạt mục tiêu bằng cách nào ([Mohammadi](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi)).
- Yehudai cho rằng đạt hoặc trượt ở cuối không đủ để chẩn đoán, và đề nghị trừ điểm khi agent thành công bằng hành động vi phạm quy tắc ([Yehudai](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-yehudai)).
- LangSmith chỉ khuyên so khớp chính xác đường đi khi quy trình có bước bắt buộc ([LangSmith](raw/agent-evaluation-market.md#đánh-giá-chuỗi-hành-động-của-langsmith)).
- Giám khảo của Google Cloud từng đánh trượt việc agent đã làm đúng ([Google Cloud](raw/company-agent-evaluation.md#bài-học-từ-developer-plugin-của-google-cloud)).
- tau-bench ghi rằng trạng thái cuối đúng chưa đủ, vì agent có thể trả hàng mà không xin xác nhận, trái quy tắc ([tau-bench](raw/sample-agent-domain.md#cách-chấm-của-tau-bench)).

### Hoàn thành kiểm bằng trạng thái cuối

**Hoàn thành nhiệm vụ phải được kiểm bằng trạng thái cuối của hệ thống, không bằng lời agent tự báo.**

- tau-bench chấm bằng cách so trạng thái cơ sở dữ liệu cuối với trạng thái đích ([tau-bench](raw/sample-agent-domain.md#cách-chấm-của-tau-bench)).
- SOP-Bench tách việc chạy xong khỏi việc làm đúng ([SOP-Bench](raw/company-agent-evaluation.md#sop-bench-của-amazon)).
- Yehudai ghi nhận cách so trạng thái môi trường với trạng thái chuẩn ([Yehudai](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-yehudai)).
- DeepEval suy ra mức hoàn thành từ bản ghi bằng AI giám khảo, nên điểm đó chưa chứng minh trạng thái đã đổi ([DeepEval](raw/agent-evaluation-market.md#phép-đo-hoàn-thành-nhiệm-vụ-của-deepeval)).
- Veris, tự công bố và chưa kiểm chứng, thấy agent tuân thủ quy tắc truy cập ở 98,9% lần gọi nhưng chỉ để tài khoản đúng trạng thái ở 57,4% ([Veris](raw/agent-evaluation-new-products.md#veris)).

### Độ tin cậy cần nhiều lần chạy

**Độ tin cậy là nhóm tiêu chí riêng, chỉ đo được qua nhiều lần chạy và điều kiện biến đổi.**

- Anthropic phân biệt thành công ít nhất một lần với thành công ở mọi lần trong k lần thử; tỷ lệ đạt 75% mỗi lần cho xác suất đạt cả ba lần khoảng 42% ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Mohammadi coi thành công ở mọi lần là thước đo ổn định cho việc quan trọng ([Mohammadi](raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi)).
- NIST tính cả đầu vào diễn đạt khác và công cụ trả lỗi vào khả năng chịu lỗi ([NIST AI RMF](raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).
- CRMArena-Pro thấy tỷ lệ thành công giảm xuống 35% khi chuyển sang hội thoại nhiều lượt ([CRMArena-Pro](raw/company-agent-evaluation.md#bài-báo-crmarena-pro-của-salesforce)).

### Nghiệp vụ hoàn tiền đủ ba loại bằng chứng

**Nghiệp vụ chăm sóc khách hàng có hoàn tiền cho thấy đủ ba loại bằng chứng của việc chấm: trạng thái cuối, quy tắc bắt buộc và lời trả lời.**

- tau-bench dựng một cửa hàng mô phỏng có đổi trả và hoàn tiền, với quy tắc xác minh danh tính, xin xác nhận trước khi ghi dữ liệu và từ chối yêu cầu về người dùng khác ([tau-bench](raw/sample-agent-domain.md#miền-bán-lẻ-của-tau-bench)).
- tau-bench chấm bằng trạng thái cơ sở dữ liệu cuối cộng với thông tin bắt buộc trong câu trả lời ([tau-bench](raw/sample-agent-domain.md#cách-chấm-của-tau-bench)).
- Anthropic dùng agent hỗ trợ xác minh khách rồi hoàn tiền làm ví dụ cho điểm từng phần ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).

## Q-02 (cách đo và trọng số)

Trả lời: mỗi tiêu chí đo bằng mã khi kiểm được, bằng AI giám khảo khi câu trả lời mở, và dùng người chấm để hiệu chỉnh AI.
Không có bộ trọng số dùng chung, nên kết luận đi theo cổng: một ca trượt khi một tiêu chí cổng trượt, và báo cáo Chặn khi có ca trượt ở tuân thủ hoặc an toàn hay tỷ lệ hoàn thành dưới ngưỡng.
Điểm tổng, nếu có, chỉ để tham khảo và hiện kèm công thức; chi phí và thời gian báo riêng.

Trạng thái: có hướng, chưa đo; luật "một ca trượt là chặn" là suy luận của ta và cần đo tỷ lệ trượt oan ở Q-06 (độ tin cậy của hệ thống chấm).

Đã tìm hiểu: [lượt cách đo và gộp kết quả](raw/agent-quality-measurement.md) với Anthropic, Kapoor, MT-Bench và Rabanser, các hồ sơ case [Foundry](case-studies/foundry-rubric-evaluators.md#phát-hiện), [Galtea](case-studies/galtea.md#phát-hiện), [AgentEval](case-studies/agenteval.md#phát-hiện) và [Amazon](case-studies/amazon-agent-evaluation.md#phát-hiện), [lượt luồng bắt đầu đánh giá](raw/evaluation-onboarding-flow.md).

Còn mở: không có ngưỡng đạt chung; công bằng và minh bạch chưa có cách đo có nguồn; mentor kỳ vọng một điểm tổng thể, cần thống nhất cách hiện điểm tổng.

Trong khung: [cách đo](framework.md#mười-nhóm-tiêu-chí), [trạng thái của một ô](framework.md#trạng-thái-của-một-ô) và [luật kết luận](framework.md#luật-kết-luận).

### Mã khi kiểm được, AI khi câu trả lời mở, người để hiệu chỉnh

**Mỗi tiêu chí chọn cách đo theo bằng chứng của nó: mã khi kiểm được, AI giám khảo khi câu trả lời mở, người để hiệu chỉnh.**

- Anthropic và Mohammadi xếp ba cách đo theo cùng thứ tự ưu tiên ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic), [Mohammadi](raw/agent-quality-measurement.md#ba-cách-tính-số-đo-trong-khảo-sát-của-mohammadi)).
- AI giám khảo chỉ cho cùng kết luận trong 65% ca khi đổi chỗ hai câu trả lời ([MT-Bench](raw/agent-quality-measurement.md#độ-lệch-của-ai-giám-khảo-trong-mt-bench)).
- Chỉ đổi giám khảo đã làm tỷ lệ tuân thủ dao động từ 80% đến 95% ([Foundry F5](case-studies/foundry-rubric-evaluators.md#f5)).
- Bộ chấm bằng mã cũng có lỗi: sửa lỗi chấm đã làm điểm một mô hình tăng từ 42% lên 95% ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).

### Tiêu chí bắt buộc là cổng, không bù điểm

**Tiêu chí bắt buộc là cổng đạt hoặc trượt, không được bù bằng điểm của tiêu chí khác; nhưng mỗi cổng thêm làm tăng xác suất trượt oan.**

- Foundry thêm chế độ mọi tiêu chí phải đạt vì trung bình để điểm cao che lỗi 1/5 ở tiêu chí bắt buộc ([Foundry F2](case-studies/foundry-rubric-evaluators.md#f2)).
- Rubric an toàn của Foundry luôn đạt hoặc trượt, không gộp ([Foundry F3](case-studies/foundry-rubric-evaluators.md#f3)).
- Rabanser báo an toàn riêng như ràng buộc cứng vì trung bình làm mờ rủi ro hiếm mà nặng ([Rabanser](raw/agent-quality-measurement.md#gộp-điểm-độ-tin-cậy-của-rabanser)).
- Anthropic nêu cách kết hợp cổng với điểm ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Intercom cho trượt cả ca khi một tiêu chí trượt ([Intercom](raw/agent-evaluation-new-products.md#intercom-fin-evals-và-releases)).
- Cổng có giá: rubric càng dài, xác suất có ít nhất một dương tính giả càng cao ([Foundry F6](case-studies/foundry-rubric-evaluators.md#f6)).

### Không có trọng số mặc định

**Không có trọng số mặc định; kết quả chính là bảng từng ca và từng tiêu chí, điểm tổng chỉ để tham khảo kèm công thức.**

- AgentEval trả bộ giá trị theo từng tiêu chí và không gộp ([AgentEval F1](case-studies/agenteval.md#f1)).
- Galtea không mô tả trọng số giữa các metric ([Galtea F2](case-studies/galtea.md#f2)).
- Ca Field Sales của Amazon không công bố công thức điểm tổng hay trọng số ([Amazon F2](case-studies/amazon-agent-evaluation.md#f2)).
- Rabanser dùng trung bình đều nhưng khuyên xem từng số đo thay vì chỉ điểm tổng ([Rabanser](raw/agent-quality-measurement.md#gộp-điểm-độ-tin-cậy-của-rabanser)).

### Chi phí báo cạnh, không cộng vào điểm

**Chi phí và thời gian được báo cạnh chất lượng, không cộng vào điểm; chỉ một nguồn nói trực tiếp về chi phí.**

- Kapoor cho thấy chấm chỉ theo độ chính xác dẫn tới agent đắt mà không tốt hơn, và đặt chất lượng với chi phí trên hai trục ([Kapoor](raw/agent-quality-measurement.md#chi-phí-đi-cùng-độ-chính-xác-của-kapoor)).
- Một phép đo của Amazon dùng thang ngược, nên cộng thẳng các số khác chiều cho kết quả vô nghĩa ([Amazon F3](case-studies/amazon-agent-evaluation.md#f3)).

### Ô không chấm được có trạng thái riêng

**Ô không chấm được có trạng thái riêng, ra khỏi mẫu số nhưng vẫn hiện trên báo cáo.**

- Foundry loại tiêu chí không áp dụng khỏi mẫu số và đánh dấu bỏ qua hàng không có tiêu chí nào áp dụng ([Foundry F1](case-studies/foundry-rubric-evaluators.md#f1), [Foundry F4](case-studies/foundry-rubric-evaluators.md#f4)).
- Galtea đánh dấu bỏ qua khi phiên thiếu dữ liệu mà metric cần ([Galtea F4](case-studies/galtea.md#f4)).
- Anthropic khuyên giám khảo trả "Unknown" khi thiếu thông tin ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Một lần chấm theo lô của Amazon có thể hoàn tất kèm lỗi một phần ([Amazon F4](case-studies/amazon-agent-evaluation.md#f4)).
- Không nguồn nào nêu cách đếm ô mà giám khảo lỗi.

### Đánh giá đi từ kỳ vọng tới kết luận

**Một lượt đánh giá đi theo chuỗi: đặt kỳ vọng, chọn tiêu chí, chạy ca thử, chấm, rồi ra kết luận.**

- Anthropic tách nhiệm vụ, lần thử, bộ chấm, bản ghi và trạng thái cuối thành các khái niệm riêng ([Anthropic](raw/company-agent-evaluation.md#phương-pháp-đánh-giá-agent-của-anthropic)).
- Amazon làm việc với chuyên gia nghiệp vụ để xác định kết quả mong đợi trước khi chấm ([Amazon F5](case-studies/amazon-agent-evaluation.md#f5)).
- AgentEval cần ví dụ thành công hoặc thất bại trước khi sinh tiêu chí, và chuyên gia duyệt tiêu chí ([AgentEval F4](case-studies/agenteval.md#f4)).
- Cổng phát hành của Amazon chạy bộ ca cố định rồi so với lần trước và với ngưỡng để ra quyết định ([Amazon F1](case-studies/amazon-agent-evaluation.md#f1)).
- Galtea bắt người dùng mô tả agent trước, rồi để AI đề xuất đặc tả, tiêu chí và ca thử ([Galtea](raw/evaluation-onboarding-flow.md#đăng-ký-agent-trong-galtea)).

## Q-03 (khác biệt theo loại agent)

Trả lời: danh mục tiêu chí dùng chung cho mọi agent, nhưng nhóm nào áp dụng, nhóm nào là cổng và chỉ số nghiệp vụ nào được thêm thì đổi theo agent.
Không nguồn nào đưa trọng số theo loại agent.

Trạng thái: hướng sơ bộ; chưa có lượt nghiên cứu riêng, các ý dưới đây gom từ lượt tiêu chí và các lượt quét rộng.

Đã tìm hiểu: [lượt tiêu chí chất lượng](raw/agent-quality-criteria.md), [lượt AgentEval và Amazon](raw/agenteval-amazon-evaluation.md), [lượt sản phẩm mới](raw/agent-evaluation-new-products.md).

Còn mở: chưa so hai loại agent thật; cần một agent mẫu thứ hai để so nhóm áp dụng và vai trò, dự kiến ở v0.2.

Trong khung: [chọn nhóm theo agent](framework.md#mười-nhóm-tiêu-chí).

### Danh mục chung, nhóm áp dụng theo agent

**Các nhóm phép đo dùng chung, còn nhóm áp dụng và chỉ số nghiệp vụ được chọn theo mục đích của từng agent.**

- NIST lưu ý không phải đặc tính nào cũng áp dụng cho mọi bối cảnh ([NIST AI RMF](raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).
- Amazon dùng chung các nhóm phép đo, rồi thêm chỉ số theo ứng dụng, như xử lý xong yêu cầu ngay lần liên hệ đầu ở chăm sóc khách hàng ([Amazon](raw/agenteval-amazon-evaluation.md#a1---khung-đánh-giá-chung-tại-amazon)).
- Galtea sinh phép đo và ca thử từ đặc tả riêng của từng sản phẩm: khả năng, điều không được làm và quy định ([Galtea](raw/agent-evaluation-new-products.md#galtea)).
- Intercom chia bộ thử theo chủ đề của nghiệp vụ, như hoàn tiền hay quy tắc chuyển người thật ([Intercom](raw/agent-evaluation-new-products.md#intercom-fin-evals-và-releases)).

### Trọng số không theo loại agent

**Không nguồn nào đưa trọng số theo loại agent; trọng số, nếu có, là lựa chọn của từng bối cảnh.**

- Rabanser dùng trung bình đều nhưng nói bối cảnh khác cần trọng số khác ([Rabanser](raw/agent-quality-measurement.md#gộp-điểm-độ-tin-cậy-của-rabanser)).
- Galtea không mô tả trọng số giữa các metric ([Galtea F2](case-studies/galtea.md#f2)).
- Một bài của AgentEval là bằng chứng cho đánh giá theo mục đích, chưa phải chuẩn trọng số dùng chung ([AgentEval](raw/agenteval-amazon-evaluation.md#m5---towards-better-human-agent-alignment)).

## Q-04 (trước và sau khi vận hành)

Trả lời: trước khi ra mắt, agent được chấm trên bộ ca cố định trong môi trường giả lập có đáp án, để làm cổng phát hành.
Khi đã vận hành, agent được chấm trên bản ghi thật được lấy mẫu, chủ yếu bằng giám khảo đã hiệu chỉnh, và lỗi thật được biến thành ca thử mới.
Theo suy luận của ta, khác biệt chính là dữ liệu vận hành thường không có đáp án chuẩn, nên phần chấm bằng mã giảm.

Trạng thái: hướng sơ bộ; chưa có lượt nghiên cứu riêng, các ý dưới đây gom từ các lượt quét rộng.

Đã tìm hiểu: [lượt thị trường](raw/agent-evaluation-market.md), [lượt sản phẩm mới](raw/agent-evaluation-new-products.md), [lượt AgentEval và Amazon](raw/agenteval-amazon-evaluation.md).

Còn mở: chưa có nhật ký vận hành, thật hoặc mô phỏng; chưa biết tỷ lệ lấy mẫu nào là đủ; dự kiến ở v0.3.

Trong khung: chưa vào khung.

### Trước ra mắt dùng bộ ca cố định, khi vận hành dùng bản ghi thật

**Trước khi ra mắt, agent được chấm trên bộ ca cố định để quyết định phát hành; khi vận hành, agent được chấm trên bản ghi thật được lấy mẫu.**

- LangSmith tổ chức đánh giá trước triển khai trên bộ ca thử và đánh giá khi vận hành trên các lượt chạy thực tế ([LangSmith](raw/agent-evaluation-market.md#khái-niệm-đánh-giá-của-langsmith)).
- Langfuse chấm cả dữ liệu vận hành lẫn thí nghiệm chạy trong kiểm tra tự động trước khi phát hành ([Langfuse](raw/agent-evaluation-market.md#quy-trình-đánh-giá-của-langfuse)).
- Cổng phát hành của Amazon dùng công cụ giả lập từ dữ liệu chuẩn đóng băng ([Amazon](raw/agenteval-amazon-evaluation.md#a2---ca-triển-khai-nội-bộ-aws-field-sales)).
- Dịch vụ của AWS chấm trực tuyến theo tỷ lệ lấy mẫu từ 0,01% đến 100%, mặc định 10% ([AWS](raw/agenteval-amazon-evaluation.md#a5---cấu-hình-đánh-giá-trực-tuyến)).

### Lỗi thật trở thành ca thử mới

**Sau khi ra mắt, dữ liệu vận hành là nguồn ca thử chính: lỗi tìm được trong bản ghi thật được biến thành ca thử chạy lại được.**

- NeoEval gom 67 lỗi của agent trong một tuần thành 16 bài thử, rồi đo độ phủ trên 51 lỗi của hai tuần trước và bắt được 82% ([NeoEval](raw/agent-evaluation-new-products.md#neosigma-neoeval)).
- Hội thoại thật bị gắn cờ trong Intercom được đưa ngược thành ca mô phỏng mới ([Intercom](raw/agent-evaluation-new-products.md#intercom-fin-evals-và-releases)).
- Bản ghi vận hành đã chấm trong Braintrust có thể trở thành dữ liệu kiểm thử ([Braintrust](raw/agent-evaluation-market.md#chấm-dữ-liệu-vận-hành-của-braintrust)).
- Judgment Labs tìm lỗi lặp lại trong dữ liệu vận hành rồi biến thành bài thử và cảnh báo ([Judgment Labs](raw/agent-evaluation-new-products.md#judgment-labs)).

### Khi vận hành, giám khảo đã hiệu chỉnh chấm toàn bộ lưu lượng

**Khi vận hành, người chỉ đọc lại một phần nhỏ; giám khảo đã hiệu chỉnh theo người mới chấm được toàn bộ lưu lượng.**

- Crux hiệu chỉnh phép chấm theo phán đoán của chuyên gia, rồi dùng nó theo dõi toàn bộ lưu lượng thay vì vài phần trăm được người đọc lại ([Crux](raw/agent-evaluation-new-products.md#crux-labs)).
- Monitors của Intercom chấm mọi hội thoại thật ([Intercom](raw/agent-evaluation-new-products.md#intercom-fin-evals-và-releases)).
- Langfuse có hàng đợi để chuyên gia chấm bản ghi và dùng nhãn đó đối chiếu AI giám khảo ([Langfuse](raw/agent-evaluation-market.md#đánh-giá-thủ-công-của-langfuse)).

## Q-05 (theo dõi theo thời gian)

Trả lời: theo dõi bằng hai bộ thử tách nhau, một bộ đo tiến bộ và một bộ giữ gần 100% để phát hiện tệ đi, rồi so mỗi lần chấm với các mốc và cảnh báo khi vượt ngưỡng.
Phiên bản của giám khảo phải được ghi cùng mỗi điểm, vì đổi giám khảo cũng làm đổi kết luận.

Trạng thái: hướng sơ bộ; chưa có lượt nghiên cứu riêng, các ý dưới đây gom từ các lượt quét rộng.

Đã tìm hiểu: [lượt cách đo và gộp kết quả](raw/agent-quality-measurement.md), [lượt AgentEval và Amazon](raw/agenteval-amazon-evaluation.md), [lượt thị trường](raw/agent-evaluation-market.md).

Còn mở: chưa có hai phiên bản agent để so; ngưỡng cảnh báo là lựa chọn của sản phẩm; dự kiến sau Q-04.

Trong khung: chưa vào khung.

### Tách bộ năng lực và bộ hồi quy

**Bộ thử năng lực đo tiến bộ, còn bộ thử hồi quy giữ tỷ lệ đạt gần 100% để phát hiện agent tệ đi.**

- Anthropic tách bộ thử năng lực, bắt đầu ở tỷ lệ đạt thấp, khỏi bộ thử hồi quy giữ gần 100% ([Anthropic](raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Langfuse cho đặt ngưỡng để phát hiện chất lượng suy giảm sau khi sửa ([Langfuse](raw/agent-evaluation-market.md#quy-trình-đánh-giá-của-langfuse)).

### So với các mốc và cảnh báo khi vượt ngưỡng

**Mỗi lần chấm được so với lần trước, với mốc lúc vận hành và với tỷ lệ ca dưới ngưỡng; cấu hình cảnh báo là của từng sản phẩm.**

- Bước theo dõi suy giảm của Amazon so điểm với lần trước, mốc vận hành và tỷ lệ ca dưới ngưỡng, với 15 ca gác lỗi, cửa sổ 30 phút và ba lần vi phạm liên tiếp; các giá trị này không phải ngưỡng chung ([Amazon](raw/agenteval-amazon-evaluation.md#a2---ca-triển-khai-nội-bộ-aws-field-sales)).
- AWS ghi rằng cần lưu phiên bản bộ chấm khi so theo thời gian ([AWS](raw/agenteval-amazon-evaluation.md#a5---cấu-hình-đánh-giá-trực-tuyến)).
- Braintrust dùng kết quả chấm bản ghi vận hành để theo dõi chất lượng ([Braintrust](raw/agent-evaluation-market.md#chấm-dữ-liệu-vận-hành-của-braintrust)).

Vì sao phải ghi phiên bản giám khảo: xem [đổi giám khảo làm đổi kết luận](#đổi-giám-khảo-làm-đổi-kết-luận) ở Q-06.

## Q-06 (độ tin cậy của hệ thống chấm)

Trả lời: giám khảo AI mạnh có thể khớp người khoảng 80%, ngang hai người khớp nhau, nhưng con số đó đo trên hội thoại chung, không trên bản ghi agent.
Giám khảo lệch theo vị trí, độ dài và đổi kết luận khi đổi mô hình, và chấm ổn định không có nghĩa là chấm đúng.
Vì vậy hệ thống phải tự đo mức khớp với người trên chính agent được chấm, và ghi phiên bản giám khảo.

Trạng thái: hướng sơ bộ; có số tham chiếu từ nguồn ngoài, chưa có số đo của ta.

Đã tìm hiểu: [lượt cách đo và gộp kết quả](raw/agent-quality-measurement.md), [lượt AgentEval và Amazon](raw/agenteval-amazon-evaluation.md), các hồ sơ case [Foundry](case-studies/foundry-rubric-evaluators.md#phát-hiện) và [Galtea](case-studies/galtea.md#phát-hiện).

Còn mở: chưa có hệ thống chấm thật và người chấm; v0.2 cần chấm một agent trên khoảng 20 đến 30 bản ghi, cho người chấm cùng bộ đó, rồi đo tỷ lệ khớp từng tiêu chí và tỷ lệ trượt oan ở cổng.

Trong khung: chưa vào khung.

### Giám khảo mạnh khớp người khoảng 80%

**Giám khảo AI mạnh khớp người trên 80%, ngang mức hai người khớp nhau, nhưng vẫn lệch theo vị trí và độ dài, và chưa được coi ngang người chấm.**

- MT-Bench đo giám khảo mạnh khớp người trên 80%, nhưng chỉ 65% kết luận giữ nguyên khi đổi chỗ hai câu trả lời; thêm ví dụ mẫu nâng lên 77,5%, và đưa đáp án tham chiếu làm lỗi chấm toán giảm từ 14/20 xuống 3/20 ([MT-Bench](raw/agent-quality-measurement.md#độ-lệch-của-ai-giám-khảo-trong-mt-bench)).
- GDPval có bộ chấm tự động ước lượng ý kiến chuyên gia, nhưng chưa coi nó đáng tin ngang người chấm ([GDPval](raw/company-agent-evaluation.md#gdpval-của-openai)).

### Chấm ổn định chưa phải chấm đúng

**Một giám khảo cho cùng điểm khi chấm lại chưa chứng minh nó khớp người hay bắt được lỗi.**

- AgentEval ghi rằng sự ổn định của điểm chưa tự chứng minh khớp người chấm hoặc phát hiện được mọi thay đổi chất lượng ([AgentEval](raw/agenteval-amazon-evaluation.md#m1---bài-báo-assessing-and-verifying-task-utility)).
- Một nghiên cứu thử ba bộ chấm trên hai agent thấy điểm ổn định và quyết định đạt hoặc trượt ổn định là hai phép đo khác nhau ([kiểm chứng bộ chấm](raw/agenteval-amazon-evaluation.md#v1---kiểm-chứng-bộ-chấm-trên-hai-agent-phân-tích)).
- MT-Bench cảnh báo độ nhất quán cao chưa chắc là độ chính xác cao ([MT-Bench](raw/agent-quality-measurement.md#độ-lệch-của-ai-giám-khảo-trong-mt-bench)).

### Đổi giám khảo làm đổi kết luận

**Đổi mô hình giám khảo hay chuẩn bằng chứng làm đổi kết luận, nên mỗi điểm phải ghi phiên bản giám khảo và đo lại mức khớp khi đổi.**

- Chuyển ba metric sang giám khảo khác làm 4% đến 9% kết luận của Galtea có thể đổi ([Galtea F5](case-studies/galtea.md#f5)).
- Chỉ đổi giám khảo trên cùng bản ghi đã làm tỷ lệ tuân thủ dao động từ 80% đến 95% ([Foundry F5](case-studies/foundry-rubric-evaluators.md#f5)).

### Đo mức khớp bằng nhãn của người

**Cách làm phổ biến là để chuyên gia gán nhãn một phần bản ghi, đo mức đồng thuận với giám khảo, rồi hiệu chỉnh giám khảo theo nhãn đó.**

- Langfuse hướng dẫn đo mức đồng thuận và hiệu chỉnh giám khảo theo nhãn chuyên gia ([Langfuse](raw/agent-evaluation-market.md#đánh-giá-thủ-công-của-langfuse)).
- Crux hiệu chỉnh phép chấm theo phán đoán của chuyên gia, nhưng không công bố mức đồng thuận đạt được ([Crux](raw/agent-evaluation-new-products.md#crux-labs)).
- Nghiên cứu kiểm chứng bộ chấm dùng 36 ca mỗi agent do chuyên gia gán nhãn, và cảnh báo nguy cơ vòng tròn khi người sửa nhãn sau khi máy gắn cờ ([kiểm chứng bộ chấm](raw/agenteval-amazon-evaluation.md#v1---kiểm-chứng-bộ-chấm-trên-hai-agent-phân-tích)).
