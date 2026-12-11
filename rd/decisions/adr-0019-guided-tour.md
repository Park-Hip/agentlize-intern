# ADR-0019: Hướng dẫn từng bước làm nổi từng vùng của giao diện

Ngày: 2026-12-10. Trạng thái: bị thay bởi [ADR-0024](adr-0024-guided-evaluation-flow.md) ngày 2026-12-10; hướng dẫn mười bước được giữ nhưng chỉ mở khi người dùng bấm.

## Đọc nhanh

- Vấn đề: người xem không nhất thiết làm kỹ thuật, cần hiểu cách chấm mà không đọc tài liệu.
- Quyết định: hướng dẫn tiếng Việt khoảng tám đến mười bước ngay trong giao diện, mỗi bước làm nổi một vùng.
- Căn cứ: người xem và cách giải thích thuật ngữ là ràng buộc của dự án; "hướng dẫn tại chỗ dễ theo hơn tài liệu rời" là suy luận của ta, chưa đo.
- Hệ quả: kịch bản hướng dẫn được viết trước khi dựng màn hình.

## 1. Bối cảnh

Quyết định này phục vụ Q-01 (tiêu chí chất lượng) và Q-02 (cách đo và trọng số), vì giao diện trình bày câu trả lời của hai câu hỏi.
Màn hình được chia theo các bước chấm ở [ADR-0016](adr-0016-five-screens.md).

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Mục tiêu của v0.1 là người không chuyên hiểu cách chấm | Ràng buộc: [kế hoạch v0.1](../versions/v0.1/plan.md#đọc-nhanh) | Ràng buộc |
| C2 | Mỗi thuật ngữ được giải thích bằng một câu đời thường, kèm tên tiếng Anh | Ràng buộc: [quy tắc viết](../../AGENTS.md#5-writing) | Ràng buộc |
| C3 | Giải thích đặt ngay cạnh phần tử đang nhìn, và đổi cùng giao diện, dễ theo hơn tài liệu rời hay video | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Tài liệu đọc riêng | Dễ viết | Người đọc phải tự đối chiếu với màn hình (C3) | Loại |
| B. Hướng dẫn từng bước trong giao diện, làm nổi từng vùng | Người xem học đúng chỗ đang nhìn (C1, C3) | Phải viết kịch bản trước khi dựng | **Chọn** |
| C. Video quay sẵn | Không cần mã | Không tương tác, lỗi thời khi giao diện đổi (C3) | Loại |

**Kết luận:** chọn B vì người xem là người không chuyên (C1) và giải thích tại chỗ dễ theo hơn (C3).

## 4. Quyết định

Ta sẽ viết hướng dẫn bằng tiếng Việt, khoảng tám đến mười bước, đi lần lượt qua năm màn.
Mỗi bước làm nổi một vùng, giải thích thuật ngữ bằng một câu đời thường (C2) và có nút bỏ qua.

## 5. Hệ quả

Kịch bản hướng dẫn được viết trước khi dựng màn hình, để mỗi bước có một vùng để làm nổi.

## 6. Xem lại khi

Người không chuyên đi hết hướng dẫn mà vẫn không giải thích lại được agent mẫu được chấm thế nào, tức C3 sai.
