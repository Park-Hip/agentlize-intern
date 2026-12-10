# ADR-0020: Giao diện đọc kết quả từ một file báo cáo JSON

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; quyết định kỹ thuật, lợi ích của việc tách hai phía chưa đo.

## Đọc nhanh

- Vấn đề: v0.1 chưa chấm thật, nhưng hệ thống chấm thật ở vòng sau phải dùng lại được giao diện.
- Quyết định: giao diện đọc kết quả mô phỏng từ một file báo cáo JSON theo định dạng cố định.
- Căn cứ: đây là quyết định kỹ thuật; ba ý là ràng buộc của dự án, ý "một file cố định giữ hai phía đổi độc lập" là suy luận của ta.
- Hệ quả: định dạng file là hợp đồng giữa giao diện và hệ thống chấm; đổi định dạng cần một ADR mới.

## 1. Bối cảnh

Quyết định này phục vụ Q-02 (cách đo và trọng số).
Giao diện của v0.1 và hệ thống chấm của v0.2 được làm ở hai vòng khác nhau.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | v0.2 cần hệ thống chấm thật để trả lời Q-06 | Ràng buộc: [danh mục câu hỏi](../questions.md#danh-mục) | Ràng buộc |
| C2 | v0.1 chưa chấm thật và chưa có hệ thống chấm | Ràng buộc: [kế hoạch v0.1](../versions/v0.1/plan.md#đọc-nhanh) | Ràng buộc |
| C3 | Mỗi ô cần một trường trạng thái riêng | Ràng buộc: [ADR-0017](adr-0017-cell-states.md) | Ràng buộc |
| C4 | Tách giao diện và hệ thống chấm qua một định dạng file cố định cho hai phía đổi độc lập | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Dữ liệu viết cứng trong mã giao diện | Nhanh nhất | Hệ thống chấm thật không dùng lại được (C1) | Loại |
| B. Một file báo cáo JSON định dạng cố định | Giao diện và hệ thống chấm tách nhau qua một hợp đồng (C4) | Phải thiết kế định dạng trước | **Chọn** |
| C. Gọi API của hệ thống chấm | Dữ liệu sống | Chưa có hệ thống chấm (C2) | Loại |

**Kết luận:** chọn B vì nó cho v0.1 chạy ngay khi chưa có hệ thống chấm (C2) mà không khóa v0.2 vào dữ liệu giả (C1, C4).

## 4. Quyết định

Ta sẽ cho giao diện đọc một file báo cáo JSON gồm agent, tiêu chí kèm vai trò và cách đo, ca thử, lần chạy, các ô kèm trạng thái (C3), kết luận và chi phí.
Định dạng được viết thành JSON Schema ở `system/report/report-schema.json`, để cả giao diện lẫn hệ thống chấm kiểm cùng một hợp đồng (C4).
Một script kiểm mỗi file báo cáo theo schema, và kiểm kết luận khớp luật của [ADR-0018](adr-0018-verdict-rule.md), để dữ liệu mô phỏng không tự mâu thuẫn.

## 5. Hệ quả

Định dạng file là hợp đồng giữa giao diện và hệ thống chấm, nên đổi định dạng là một quyết định mới.
Dữ liệu mô phỏng phải có trạng thái trước và sau của đơn hàng cho agent mẫu ở [ADR-0014](adr-0014-sample-refund-agent.md).

## 6. Xem lại khi

Hệ thống chấm thật cần một trường mà định dạng không có.
