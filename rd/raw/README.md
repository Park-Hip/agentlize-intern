# Bản thu thô

Ngày: 2026-12-09. Trạng thái: mở thư mục và đặt luật; chưa chuyển bản thu thô nào từ `scratch/`.

## Đọc nhanh

- Thư mục giữ đầu vào thô của nghiên cứu và buổi thử người dùng, để người khác đối chiếu lại phát hiện.
- Mỗi thư mục con trùng tên với tài liệu dùng nó, ví dụ `raw/bot-evaluation/` cho `research/bot-evaluation.md`.
- File thô giữ nguyên như lúc thu thập; tài liệu chính vẫn phải đọc hiểu được khi không mở file thô.
- Repo công khai, nên chỉ bản đã lọc mới vào đây; bản chưa lọc ở lại `scratch/`.

## Cấu trúc

```
raw/
  bot-evaluation/            trùng tên với research/bot-evaluation.md
    tinyfish-microsoft-docs.md
  user-test-round-1/         trùng tên với users/user-test-round-1.md
    session-notes.md
```

Tên file theo quy định chung: chữ thường, ASCII, nối bằng dấu gạch, không số thứ tự.

## Luật

1. **Không sửa sau khi thu thập.**
   `python tools/check-docs.py` không áp luật dòng ngày, phần đọc nhanh, liên kết và dấu gạch dài cho file thô, vì đó là nguyên văn.
2. **Đầu mỗi file ghi bốn dòng:** công cụ, câu hỏi hoặc lệnh đã gửi, ngày thu thập, địa chỉ nguồn.
3. **Lọc trước khi commit.**
   Che email, token, địa chỉ IP và đường dẫn máy.
   Người tham gia buổi thử ghi là `P1`, `P2`; không ghi tên thật hay thông tin nhận diện.
   Tài liệu nội bộ của công ty không vào đây.
4. **Tôn trọng bản quyền.**
   Giữ bản tóm tắt của công cụ và trích dẫn ngắn; bản chép nguyên trang web ở lại `scratch/`.
5. **Tài liệu chính đứng được một mình.**
   Phát hiện trích đoạn ngắn và dẫn tới file thô để đối chiếu, không bắt người đọc mở file thô mới hiểu.
