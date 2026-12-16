# ADR-0020: Giao diện đọc kết quả từ một file báo cáo JSON

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; lợi ích bảo trì của việc tách hai phía chưa đo.

Giao diện v0.1 cần chạy bằng dữ liệu mô phỏng trước khi có hệ thống chấm thật ở v0.2.
Ta cho giao diện đọc một file báo cáo JSON theo [khuôn dữ liệu dùng chung](../../system/report/report-schema.json), để đổi nguồn kết quả mà vẫn dùng lại giao diện.
File chứa agent, tiêu chí, ca thử, lần chạy, trạng thái từng ô, kết luận và chi phí; [máy kiểm báo cáo](../../system/report/check-report.py) kiểm cả định dạng lẫn luật kết luận của [ADR-0018](adr-0018-verdict-rule.md).

## Phương án đã xét

Viết cứng dữ liệu trong giao diện gắn phần hiển thị với kết quả mẫu; gọi trực tiếp hệ thống chấm chưa khả thi khi bộ chấm chưa được dựng.
Một định dạng file cố định là lựa chọn kỹ thuật của ta, chưa có số đo về lợi ích bảo trì.

## Hệ quả

Định dạng file là hợp đồng giữa giao diện và bộ chấm; thay hợp đồng cần ghi lại lý do và cập nhật cả hai phía.
Dữ liệu mô phỏng của trợ lý hoàn tiền phải giữ trạng thái trước và sau của đơn hàng; xem lại định dạng khi bộ chấm thật cần thông tin chưa có.
