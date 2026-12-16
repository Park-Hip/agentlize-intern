# Danh mục câu hỏi

Ngày: 2026-12-11. Trạng thái: các câu của v0.1 có hướng nhưng chưa đo trên hệ thống; v0.2 bắt đầu đo độ tin cậy của hệ thống chấm.

## Đọc nhanh

- Năm câu đầu là câu hỏi mentor đặt cho bài toán; câu thứ sáu là cách kiểm chính hệ thống chấm.
- Mỗi câu có một câu trả lời hiện tại; bấm vào đó để đọc câu trả lời đầy đủ, đã tìm hiểu gì và còn mở gì.
- Câu trả lời của hai câu đầu đã thành [khung đánh giá](framework.md); bốn câu sau mới có hướng sơ bộ.
- Đây là các câu hỏi để hiểu; phiên bản của từng câu và các câu hỏi để chọn của vòng được chốt trong kế hoạch của phiên bản đó.

## Danh mục

| Mã | Câu hỏi | Phiên bản | Trạng thái | Trả lời hiện tại | Bước tiếp theo |
| --- | --- | --- | --- | --- | --- |
| Q-01 (tiêu chí chất lượng) | Chất lượng của một agent được đánh giá theo những tiêu chí nào? | v0.1 | Có hướng | [Mười nhóm tiêu chí trong năm lớp; mỗi agent chọn nhóm áp dụng; hoàn thành, tuân thủ và an toàn là cổng](answers/quality-criteria.md) | Thêm agent mẫu thứ hai ở Q-03 (khác biệt theo loại agent) |
| Q-02 (cách đo và trọng số) | Mỗi tiêu chí đo thế nào, trọng số đặt ra sao, và gộp thành điểm tổng thế nào? | v0.1 | Có hướng | [Mã khi kiểm được, AI khi câu trả lời mở, người để hiệu chỉnh; không trọng số mặc định; kết luận theo cổng](answers/measurement-and-weighting.md) | Đo tỷ lệ trượt oan ở cổng trong Q-06 (độ tin cậy của hệ thống chấm) |
| Q-03 (khác biệt theo loại agent) | Tiêu chí và trọng số có đổi theo mục đích hoặc loại agent không? | v0.3 | Mở | [Hướng sơ bộ: danh mục dùng chung, nhóm áp dụng và chỉ số nghiệp vụ đổi theo agent; không có trọng số theo loại](answers/agent-type-differences.md) | Cần ít nhất hai loại agent mẫu |
| Q-04 (trước và sau khi vận hành) | Đánh giá agent mới khởi tạo khác gì agent đã vận hành và có dữ liệu thật? | v0.3 | Mở | [Hướng sơ bộ: trước ra mắt dùng bộ ca cố định có đáp án; khi vận hành chấm bản ghi thật lấy mẫu và biến lỗi thành ca thử](answers/before-and-after-launch.md) | Cần nhật ký vận hành, thật hoặc mô phỏng |
| Q-05 (theo dõi theo thời gian) | Theo dõi chất lượng của agent thay đổi theo thời gian thế nào? | v0.3 | Mở | [Hướng sơ bộ: tách bộ năng lực và bộ hồi quy, so với các mốc, ghi phiên bản giám khảo](answers/tracking-over-time.md) | Sau Q-04 (trước và sau khi vận hành) |
| Q-06 (độ tin cậy của hệ thống chấm) | Điểm hệ thống chấm có khớp điểm người chấm trên cùng một bộ ca không? | v0.2 | Mở | [Hướng sơ bộ: giám khảo mạnh khớp người khoảng 80% ở nguồn ngoài; ta phải tự đo trên agent được chấm](answers/grader-reliability.md) | Cần hệ thống chấm thật và người chấm |

Phiên bản ghi ở đây là dự kiến; kế hoạch của từng phiên bản là nơi chốt.
Quyết định trả lời câu hỏi nào được link từ [framework.md](framework.md) và từ dòng căn cứ của từng ADR.
