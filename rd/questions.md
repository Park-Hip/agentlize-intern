# Danh mục câu hỏi

Ngày: 2026-12-10. Trạng thái: sáu câu hỏi của bài toán đánh giá agent; hai câu của v0.1 có hướng, chưa đo trên hệ thống.

## Đọc nhanh

- Năm câu đầu là câu hỏi mentor đặt cho bài toán; câu thứ sáu là cách kiểm chính hệ thống chấm.
- Hai câu của v0.1 có quyết định đã chấp nhận; v0.1 trình bày chúng trên giao diện mô phỏng.
- Câu nào thuộc phiên bản nào được chốt trong kế hoạch của phiên bản đó.
- Ô "Kết luận" link tới các quyết định trả lời câu hỏi trong [decisions/](decisions/README.md).

## Danh mục

| Mã | Câu hỏi | Phiên bản | Trạng thái | Kết luận | Bước tiếp theo |
| --- | --- | --- | --- | --- | --- |
| Q-01 (tiêu chí chất lượng) | Chất lượng của một agent được đánh giá theo những tiêu chí nào? | v0.1 | Có hướng | [ADR-0014](decisions/adr-0014-sample-refund-agent.md), [ADR-0015](decisions/adr-0015-criteria-and-roles.md), [ADR-0023](decisions/adr-0023-sample-agent-criteria.md) | Trình bày bộ tiêu chí của agent mẫu trên giao diện v0.1 |
| Q-02 (cách đo và trọng số) | Mỗi tiêu chí đo thế nào, trọng số đặt ra sao, và gộp thành điểm tổng thế nào? | v0.1 | Có hướng | [ADR-0017](decisions/adr-0017-cell-states.md), [ADR-0018](decisions/adr-0018-verdict-rule.md), [ADR-0021](decisions/adr-0021-measurement-method.md) | Đo tỷ lệ trượt oan ở cổng trong Q-06 (độ tin cậy của hệ thống chấm) |
| Q-03 (khác biệt theo loại agent) | Tiêu chí và trọng số có đổi theo mục đích hoặc loại agent không? | v0.2 | Mở | Chưa có | Cần ít nhất hai loại agent mẫu |
| Q-04 (trước và sau khi vận hành) | Đánh giá agent mới khởi tạo khác gì agent đã vận hành và có dữ liệu thật? | v0.3 | Mở | Chưa có | Cần nhật ký vận hành, thật hoặc mô phỏng |
| Q-05 (theo dõi theo thời gian) | Theo dõi chất lượng của agent thay đổi theo thời gian thế nào? | v0.3 | Mở | Chưa có | Sau Q-04 (trước và sau khi vận hành) |
| Q-06 (độ tin cậy của hệ thống chấm) | Điểm hệ thống chấm có khớp điểm người chấm trên cùng một bộ ca không? | v0.2 | Mở | Chưa có | Cần hệ thống chấm thật và người chấm |

Phiên bản ghi ở đây là dự kiến; kế hoạch của từng phiên bản là nơi chốt.
