# Kế hoạch v0.1

Ngày: 2026-12-11. Trạng thái: đang dựng; file báo cáo mô phỏng và giao diện sáu bước đã xong, tiếp theo là thí nghiệm tùy chọn và bản xem lại.

## Đọc nhanh

- v0.1 dựng một giao diện bấm được, cho thấy một agent mẫu được chấm từ đầu đến cuối.
- Người dùng tự mô tả agent, xem hệ thống đề xuất cách chấm, chạy chấm rồi đọc kết quả, như một lần chấm thật.
- Dữ liệu là mô phỏng; chưa chấm thật và chưa đo mức khớp với người chấm.
- Giao diện đọc kết quả từ một file theo định dạng cố định, để hệ thống chấm thật ở vòng sau dùng lại.
- Hạn của vòng là 2026-12-17.

## Câu hỏi

- Q-01 (tiêu chí chất lượng): giao diện trình bày một bộ tiêu chí đề xuất cho agent mẫu.
- Q-02 (cách đo và trọng số): giao diện trình bày cách một ô được chấm và cách gộp thành kết luận.

Q-06 (độ tin cậy của hệ thống chấm) cần chấm thật, nên chuyển sang v0.2.

## Quyết định của vòng

Vòng này dựa trên mười một quyết định ADR-0014 đến ADR-0024 trong [decisions/](../../decisions/README.md).
Trạng thái và căn cứ của từng quyết định chỉ ghi trong file ADR của nó, không chép sang đây.

## Việc trong vòng

Việc được xếp theo mức chưa biết, việc nhiều điều chưa biết nhất làm trước.

| Việc | Quyết định | Trạng thái |
| --- | --- | --- |
| Duyệt các ADR của vòng, chọn cách dựng giao diện và nhóm tiêu chí cho agent mẫu | ADR-0014 đến ADR-0024 | Xong |
| Viết schema, script kiểm và [file báo cáo JSON mô phỏng](../../../system/README.md) cho agent mẫu | ADR-0020, ADR-0023, ADR-0018, ADR-0017 | Xong |
| Viết [kịch bản hướng dẫn mười bước](../../../system/ui/tour-steps.js) | ADR-0024 | Xong |
| Dựng sáu bước từ mô tả agent tới báo cáo, có màn hình chờ, xem [cách mở](../../../system/README.md#mở-giao-diện) | ADR-0024, ADR-0022 | Xong |
| Kiểm giao diện trên điện thoại và ở chế độ tối bằng `npm run check-ui --prefix system` | ADR-0022 | Xong |
| Thí nghiệm tùy chọn: [người không chuyên đi hết sáu bước](experiments/non-expert-walkthrough.md) | ADR-0014, ADR-0024 | Chưa làm |

Ngoài phạm vi: chấm thật, đo mức khớp với người chấm, so hai phiên bản agent và giám sát khi vận hành.
Bước tiếp theo: cho người không chuyên đi thử cả sáu bước nếu kịp, rồi viết `review.md` trước 2026-12-17.

## Xong khi

- Mở giao diện, tự mô tả agent, chạy chấm và đọc báo cáo qua cả sáu bước.
- Giao diện dùng được trên điện thoại và ở chế độ tối.
- `review.md` ghi các ADR đã đổi trạng thái và việc chuyển sang v0.2.
