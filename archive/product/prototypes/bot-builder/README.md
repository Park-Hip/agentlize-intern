# Bản mẫu giao diện: giao việc cho bot

Ngày: 2026-12-09. Trạng thái: đã dựng chặng 1 (giao công việc) của bot tóm tắt cuộc họp; các chặng thử, đánh giá và kích hoạt chưa dựng.

## Đọc nhanh

- Người tạo giao cho bot việc tóm tắt cuộc họp của nhóm, qua bốn bước có hướng dẫn: tạo bot, mô tả việc, chọn kỹ năng có sẵn và xác nhận phạm vi.
- Đây là một trang HTML độc lập để người không chuyên bấm thử; mọi dữ liệu, kết nối và thao tác đều mô phỏng.
- Bước tiếp theo là lấy phản hồi về chặng 1 trước khi dựng phần thử và đánh giá.

## Thành phần

| File | Là gì |
| --- | --- |
| [index.html](index.html) | Giao diện tương tác, mở bằng Chrome trên máy tính; tiến trình chỉ lưu trong trình duyệt |
| [skills/meeting-summary/SKILL.md](skills/meeting-summary/SKILL.md) | Kỹ năng dùng chung mẫu hiện trên chợ kỹ năng của giao diện |
| [check-ui.mjs](check-ui.mjs) | Kịch bản mở Chrome thật, đi qua các bước và ghi kết quả cùng ảnh vào `scratch/bot-ui/tutorial-checks/` |
| [verification.md](verification.md) | Biên bản kiểm: phạm vi, kết quả và giới hạn của lần kiểm gần nhất |

Thiết kế đứng sau bản mẫu nằm trong [kịch bản hướng dẫn](../../rd/design/bot-syncup-tutorial.md) và [mô hình cấu hình bot](../../rd/design/bot-configuration.md).

## Chạy kiểm

Chạy từ gốc repo, sau khi đã cài phụ thuộc trong `lab/` (kịch bản dùng `playwright-core` của lab và Chrome trên máy):

```
node prototypes/bot-builder/check-ui.mjs
```

Kết quả tự động chỉ chứng minh tương tác chạy đúng; độ dễ hiểu phải đo với người dùng thật theo [chỉ số chung](../../rd/problem/problem-statement.md#7-đo-gì).
