# Q-03 (khác biệt theo loại agent)

Ngày: 2026-12-11. Trạng thái: hướng sơ bộ; chưa có lượt nghiên cứu riêng, các ý dưới đây gom từ lượt tiêu chí và các lượt quét rộng.

## Đọc nhanh

Trả lời: danh mục tiêu chí dùng chung cho mọi agent, nhưng nhóm nào áp dụng, nhóm nào là cổng và chỉ số nghiệp vụ nào được thêm thì đổi theo agent.
Không nguồn nào đưa trọng số theo loại agent.

Còn mở: chưa so hai loại agent thật; cần một agent mẫu thứ hai để so nhóm áp dụng và vai trò, dự kiến ở v0.2.

## Danh mục chung, nhóm áp dụng theo agent

**Các nhóm phép đo dùng chung, còn nhóm áp dụng và chỉ số nghiệp vụ được chọn theo mục đích của từng agent.**

- NIST lưu ý không phải đặc tính nào cũng áp dụng cho mọi bối cảnh ([NIST AI RMF](../raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).
- Amazon dùng chung các nhóm phép đo, rồi thêm chỉ số theo ứng dụng, như xử lý xong yêu cầu ngay lần liên hệ đầu ở chăm sóc khách hàng ([Amazon](../raw/agenteval-amazon-evaluation.md#a1---khung-đánh-giá-chung-tại-amazon)).
- Galtea sinh phép đo và ca thử từ đặc tả riêng của từng sản phẩm: khả năng, điều không được làm và quy định ([Galtea](../raw/agent-evaluation-new-products.md#galtea)).
- Intercom chia bộ thử theo chủ đề của nghiệp vụ, như hoàn tiền hay quy tắc chuyển người thật ([Intercom](../raw/agent-evaluation-new-products.md#intercom-fin-evals-và-releases)).

## Trọng số không theo loại agent

**Không nguồn nào đưa trọng số theo loại agent; trọng số, nếu có, là lựa chọn của từng bối cảnh.**

- Rabanser dùng trung bình đều nhưng nói bối cảnh khác cần trọng số khác ([Rabanser](../raw/agent-quality-measurement.md#gộp-điểm-độ-tin-cậy-của-rabanser)).
- Galtea không mô tả trọng số giữa các metric ([Galtea F2](../case-studies/galtea.md#f2)).
- Một bài của AgentEval là bằng chứng cho đánh giá theo mục đích, chưa phải chuẩn trọng số dùng chung ([AgentEval](../raw/agenteval-amazon-evaluation.md#m5---towards-better-human-agent-alignment)).

## Đã tìm hiểu

Đã tìm hiểu: [lượt tiêu chí chất lượng](../raw/agent-quality-criteria.md), [lượt AgentEval và Amazon](../raw/agenteval-amazon-evaluation.md), [lượt sản phẩm mới](../raw/agent-evaluation-new-products.md).

Trong khung: [chọn nhóm theo agent](../framework.md#mười-nhóm-tiêu-chí).
