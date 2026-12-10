# Kế hoạch v0.1

Ngày: 2026-12-10. Trạng thái: đang dựng; mười quyết định đã chấp nhận, file báo cáo mô phỏng đã xong, tiếp theo là kịch bản hướng dẫn.

## Đọc nhanh

- v0.1 dựng một giao diện bấm được, cho thấy một agent mẫu được chấm từ đầu đến cuối.
- Giao diện có phần hướng dẫn làm nổi từng vùng, để người không chuyên hiểu cách chấm.
- Dữ liệu là mô phỏng; chưa chấm thật và chưa đo mức khớp với người chấm.
- Giao diện đọc kết quả từ một file theo định dạng cố định, để hệ thống chấm thật ở vòng sau dùng lại.
- Hạn của vòng là 2026-12-17.

## Câu hỏi

- Q-01 (tiêu chí chất lượng): giao diện trình bày một bộ tiêu chí đề xuất cho agent mẫu.
- Q-02 (cách đo và trọng số): giao diện trình bày cách một ô được chấm và cách gộp thành kết luận.

Q-06 (độ tin cậy của hệ thống chấm) cần chấm thật, nên chuyển sang v0.2.

## Quyết định của vòng

Vòng này dựa trên mười quyết định ADR-0014 đến ADR-0023 trong [decisions/](../../decisions/README.md).
Trạng thái và căn cứ của từng quyết định chỉ ghi trong file ADR của nó, không chép sang đây.

## Việc trong vòng

Việc được xếp theo mức chưa biết, việc nhiều điều chưa biết nhất làm trước.

| Việc | Quyết định | Trạng thái |
| --- | --- | --- |
| Duyệt các ADR của vòng, chọn cách dựng giao diện và nhóm tiêu chí cho agent mẫu | ADR-0014 đến ADR-0023 | Xong |
| Viết schema, script kiểm và [file báo cáo JSON mô phỏng](../../../system/README.md) cho agent mẫu | ADR-0020, ADR-0023, ADR-0018, ADR-0017 | Xong |
| Viết kịch bản hướng dẫn tám đến mười bước | ADR-0019, ADR-0016 | Lên dốc |
| Dựng năm màn hình đọc file báo cáo | ADR-0016, ADR-0022 | Lên dốc |
| Kiểm giao diện trên điện thoại và ở chế độ tối | ADR-0022 | Lên dốc |
| Thí nghiệm tùy chọn: [người không chuyên đi hết hướng dẫn](experiments/non-expert-walkthrough.md) | ADR-0014, ADR-0016, ADR-0019 | Lên dốc |

Ngoài phạm vi: chấm thật, đo mức khớp với người chấm, so hai phiên bản agent và giám sát khi vận hành.
Bước tiếp theo: viết kịch bản hướng dẫn theo bảy ca của báo cáo mẫu, rồi dựng năm màn.

## Xong khi

- Mở giao diện, đi hết phần hướng dẫn và thấy agent mẫu được chấm qua cả năm màn.
- Giao diện dùng được trên điện thoại và ở chế độ tối.
- `review.md` ghi các ADR đã đổi trạng thái và việc chuyển sang v0.2.
