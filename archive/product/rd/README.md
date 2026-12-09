# Vòng R&D của dự án

Ngày: 2026-12-09. Trạng thái: gọn lại thành năm bước, một danh mục câu hỏi làm xương sống và một thư mục cho bản thu thô.

## Đọc nhanh

- Mọi việc nghiên cứu bắt đầu từ một câu hỏi đang chặn một quyết định cho người dùng.
- Câu trả lời đi qua năm bước: hỏi, tìm hiểu, quyết, thử với người, học.
- [Danh mục câu hỏi](questions.md) cho biết câu nào đang mở, đã có hướng hay đã kiểm với người dùng.
- Một hướng chỉ được coi là đúng khi người dùng thật đã thử, không phải khi tài liệu thị trường ủng hộ.
- Bắt đầu bằng danh mục câu hỏi, rồi theo liên kết tới nghiên cứu, thiết kế và kết quả thử.

## Tìm gì ở đâu

| Thư mục | Giữ gì | Khi nào ghi |
| --- | --- | --- |
| [questions.md](questions.md) | Mỗi câu hỏi một dòng: ai vướng, quyết định chờ, trạng thái, kết luận, bước tiếp theo | Trước khi tìm hiểu và sau mỗi bước |
| [problem/](problem/problem-statement.md) | Bài toán, nỗi đau, thị trường, bộ chỉ số chung, thuật ngữ | Khi bài toán hoặc chỉ số đổi |
| [research/](research/study-template.md) | Mỗi file một chủ đề, tự chứa câu hỏi, nguồn, phát hiện và điều rút ra | Khi đọc nguồn hoặc làm phép thử |
| [design/](design/packaging-prototype.md) | Thiết kế và bản mẫu của hướng đã chọn | Khi quyết hướng |
| `users/` | Mỗi vòng thử người dùng một file: giả thuyết, người tham gia, số đo trước và sau, quyết định | Khi bắt đầu thử với người thật |
| [raw/](raw/README.md) | Bản thu thô đã lọc, giữ nguyên như lúc thu thập | Khi thu thập bằng công cụ hoặc ghi buổi thử |
| [evaluation/](evaluation/measurements-explained.md) | Cách đo và kết quả đo của lab | Khi lab chạy phép đo |
| [checks/](checks/) | Kịch bản kiểm lại trích dẫn, một file cho mỗi tài liệu | Khi tài liệu trích nguồn bên ngoài |

Quyết định đã chốt nằm trong [ADR](../docs/adr/).
Mọi kết quả cho người hướng dẫn nằm trên Lark; thư mục này là ghi chép làm việc và bằng chứng phía sau.

## Năm bước

```
Hỏi ──> Tìm hiểu ──> Quyết ──> Thử với người ──> Học
 ^                                                │
 └──────────── câu hỏi mới hoặc đóng câu hỏi ─────┘
```

| Bước | Làm gì | Ghi vào |
| --- | --- | --- |
| 1. Hỏi | Nêu ai đang vướng, quyết định nào đang chờ và giới hạn thời gian | Một dòng mới trong [questions.md](questions.md) |
| 2. Tìm hiểu | Đọc nguồn gốc hoặc làm phép thử; mỗi phát hiện có nguồn, cấp bằng chứng, giới hạn và điều rút ra | Một file chủ đề trong `research/`, bản thu thô trong `raw/` |
| 3. Quyết | Chọn hướng và viết vào thiết kế; quyết định khó đảo ngược thì viết ADR | `design/` hoặc `docs/adr/` |
| 4. Thử với người | Đặt giả thuyết trước buổi thử, rồi đo theo [chỉ số chung](problem/problem-statement.md#7-đo-gì) | `users/` |
| 5. Học | Cập nhật trạng thái và kết luận của câu hỏi; đưa phần đáng báo lên Lark | [questions.md](questions.md), Lark |

Chỉ mở nghiên cứu khi câu trả lời có thể đổi một quyết định.
Không phải phát hiện nào cũng dẫn tới thiết kế; phát hiện không dùng vẫn ở lại trong file chủ đề.
Kết quả không đạt cũng được ghi, vì nó đổi trạng thái câu hỏi như kết quả đạt.

## Mã và trạng thái câu hỏi

Mỗi câu hỏi có mã `Q-NN`, cấp tăng dần và không dùng lại khi bỏ.
Khi nhắc tới, mã luôn đi kèm tên ngắn, ví dụ "Q-06 (xác nhận chuẩn đánh giá)".
Mã chỉ dùng trong repo; tài liệu Lark viết bằng tên.
`python tools/check-docs.py` báo lỗi khi một mã được nhắc mà chưa có dòng trong [questions.md](questions.md).

| Trạng thái | Nghĩa |
| --- | --- |
| Mở | Đã ghi câu hỏi, chưa tìm hiểu |
| Đang tìm hiểu | Đang đọc nguồn hoặc làm phép thử |
| Có hướng, chưa thử | Đã chọn hướng từ tài liệu, phép thử của lab hoặc trao đổi; người dùng thật chưa thử |
| Đã kiểm với người dùng | Đã có kết quả từ ít nhất một vòng thử với người thật, kể cả kết quả không đạt |
| Bỏ | Không theo nữa; giữ dòng và ghi lý do |

## Cấp bằng chứng

Cấp gắn với từng phát hiện, không gắn cố định với cả nguồn.
Một nghiên cứu dùng cùng một cách đọc cho mọi nguồn thì ghi cấp một lần ở phần cách làm.

| Cấp | Bằng chứng | Cách dùng |
| --- | --- | --- |
| A | Người dùng thật, hoặc phép thử, dữ liệu, mã của chính dự án | Dẫn tới vòng thử, lệnh chạy lại hoặc kết quả đo |
| B | Tài liệu, bài viết hoặc nghiên cứu gốc của tổ chức, đã đọc trực tiếp | Dẫn tới nguồn gốc; ghi rõ là mô tả hay số liệu tự công bố |
| C | Nguồn thứ cấp, bản tóm tắt, hoặc nguồn gốc chưa đối chiếu lại | Dùng để đặt câu hỏi; đối chiếu bản gốc hoặc tự đo trước khi dựa vào |

Tài liệu nhà cung cấp mô tả sản phẩm của họ, chưa chứng minh người dùng của dự án làm được việc.
Một nguồn không nhắc đến tính năng chưa chứng minh tính năng đó không tồn tại.
Khi bằng chứng mâu thuẫn, giữ cả hai, ghi phạm vi và điều cần kiểm tiếp.
Phát hiện sai thì giữ lại, ghi đã bác bỏ cùng lý do, để quyết định dựa trên nó được xem lại.

## Dữ liệu và bàn giao

Chỉ ghi dữ liệu công khai, mô phỏng hoặc được phép theo [ranh giới dữ liệu](../../../AGENTS.md#5-data-boundary).
Bản thu thô chưa lọc nằm ở `scratch/`; chỉ bản đã lọc vào [raw/](raw/README.md).
Với nguồn có bản quyền, ghi liên kết, tóm tắt và trích dẫn ngắn thay vì sao chép tài liệu.
Tài liệu trích nguồn bên ngoài có kịch bản kiểm lại trong `checks/`, cùng tên với tài liệu.
Trước khi bàn giao, chạy `python tools/check-docs.py`.
