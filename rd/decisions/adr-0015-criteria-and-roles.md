# ADR-0015: Mười nhóm tiêu chí, mỗi nhóm một vai trò, ba nhóm là cổng

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; chưa đo trên agent thật.

Hệ thống cần một danh mục dùng được cho nhiều agent mà không biến mọi tiêu chí thành điều kiện bắt buộc.
Ta dùng [mười nhóm tiêu chí](../answers/quality-criteria.md#mười-nhóm-tiêu-chí-trong-năm-lớp), chọn nhóm áp dụng cho từng agent và gán mỗi nhóm một vai trò: cổng, điểm, chẩn đoán hoặc báo riêng.
Hoàn thành nhiệm vụ, tuân thủ và an toàn là ba nhóm cổng, vì [kết quả và ràng buộc quyết định đạt, còn quá trình để chẩn đoán](../answers/quality-criteria.md#kết-quả-và-ràng-buộc-quyết-định-đạt-quá-trình-để-chẩn-đoán).

## Phương án đã xét

Chấm cả mười nhóm như cổng làm tăng nguy cơ trượt oan; chỉ chấm hoàn thành lại bỏ qua việc đạt mục tiêu bằng hành động trái quy tắc.
Danh mục giữ cổng ngắn và vẫn có thông tin chẩn đoán, theo [lý do không bù điểm ở cổng](../answers/measurement-and-weighting.md#tiêu-chí-bắt-buộc-là-cổng-không-bù-điểm).

## Hệ quả

Một bước quá trình chỉ thành cổng khi chính nó là quy tắc bắt buộc, như xác minh danh tính trước khi hoàn tiền.
Độ ổn định cần nhiều lần chạy và được đo ở v0.2; công bằng và minh bạch còn là cách đo đề xuất chưa có căn cứ đủ.
Nhóm áp dụng cho trợ lý hoàn tiền nằm ở [mục áp dụng trong khung đánh giá](../framework.md#áp-dụng-cho-trợ-lý-hoàn-tiền), cách đo hiện hành nằm trong [khung đánh giá](../framework.md#mười-nhóm-tiêu-chí).
