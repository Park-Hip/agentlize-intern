# ADR-0022: Giao diện v0.1 là một trang web tĩnh không cần bước build

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; quyết định kỹ thuật, chưa đo.

## Đọc nhanh

- Vấn đề: cần dựng năm màn và phần hướng dẫn trong một tuần, đọc dữ liệu từ file báo cáo và mở được trên điện thoại.
- Quyết định: một trang web tĩnh gồm HTML, CSS và JavaScript thuần, đặt ở `system/ui/`, đọc file báo cáo ở `system/report/`.
- Căn cứ: ba ràng buộc của dự án; việc trang tĩnh là đủ cho v0.1 là suy luận của ta, dựa trên bản mẫu trước.
- Hệ quả: chạy bằng bất kỳ máy chủ tĩnh nào, kiểm bằng Chrome thật qua Playwright.

## 1. Bối cảnh

Quyết định này phục vụ Q-01 (tiêu chí chất lượng) và Q-02 (cách đo và trọng số), vì giao diện trình bày câu trả lời của hai câu hỏi.
v0.1 chỉ có dữ liệu mô phỏng; hệ thống chấm thật bắt đầu ở v0.2.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Giao diện đọc kết quả từ một file JSON theo định dạng cố định | Ràng buộc: [ADR-0020](adr-0020-simulated-report-file.md) | Ràng buộc |
| C2 | Giao diện dùng được trên điện thoại và ở chế độ tối, trước hạn 2026-12-17 | Ràng buộc: [kế hoạch v0.1](../versions/v0.1/plan.md#xong-khi) | Ràng buộc |
| C3 | Năm màn và phần hướng dẫn theo [ADR-0016](adr-0016-five-screens.md) và [ADR-0019](adr-0019-guided-tour.md) | Ràng buộc: [ADR-0016](adr-0016-five-screens.md) | Ràng buộc |
| C4 | Một trang tĩnh không cần build đủ cho giao diện có hướng dẫn cỡ này, và kiểm được bằng Chrome thật | Suy luận của ta, dựa trên [bản mẫu đã lưu trữ](../../archive/product/prototypes/bot-builder/README.md) | Thấp |
| C5 | Bước build và thư viện giao diện thêm phụ thuộc mà dữ liệu mô phỏng chưa cần | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Một file HTML tự chứa cả dữ liệu, như bản mẫu trước | Mở thẳng bằng trình duyệt | Dữ liệu dính vào giao diện, trái hợp đồng file báo cáo (C1) | Loại |
| B. Trang tĩnh: HTML, CSS, JavaScript thuần chia module, đọc file báo cáo | Không phụ thuộc, không build (C4, C5); đọc đúng hợp đồng (C1) | Phải tự viết phần định tuyến giữa các màn và hướng dẫn | **Chọn** |
| C. Ứng dụng React dựng bằng Vite | Thành phần tái dùng, dễ lớn ở v0.2 | Thêm bước build và phụ thuộc khi chưa có hệ thống chấm (C5) | Loại |

**Kết luận:** chọn B vì nó đọc đúng file báo cáo (C1), đủ cho năm màn và hướng dẫn (C2, C3, C4), và không thêm phụ thuộc mà v0.1 chưa cần (C5).

## 4. Quyết định

Ta sẽ đặt giao diện ở `system/ui/` gồm `index.html`, một file CSS và các module JavaScript, không có bước build.
Giao diện đọc `system/report/sample-refund-report.json` qua `fetch`, nên phải mở qua một máy chủ tĩnh, không mở bằng `file://` (C1).
Màu được khai báo bằng biến CSS có bộ cho chế độ tối, và bố cục chạy được ở chiều rộng 360 px (C2).
Một script Playwright mở Chrome thật, đi hết hướng dẫn, kiểm không có lỗi trong console và chụp ảnh ở máy tính, điện thoại và chế độ tối (C4).

## 5. Hệ quả

Kiểm giao diện cần Node và Chrome trên máy; phụ thuộc của script kiểm nằm trong `system/package.json`.
Khi v0.2 có hệ thống chấm thật, giao diện vẫn đọc cùng định dạng file; nếu cần đổi sang thư viện giao diện, đó là một ADR mới.

## 6. Xem lại khi

Phần định tuyến và hướng dẫn tự viết trở nên khó sửa, hoặc v0.2 cần dữ liệu sống từ hệ thống chấm thay vì file.
