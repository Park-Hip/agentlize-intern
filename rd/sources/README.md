# Ghi chú nguồn

Ngày: 2026-12-09. Trạng thái: mẫu ghi chú nguồn; chưa có nguồn nào.

## Đọc nhanh

- Mỗi nguồn đã đọc có một ghi chú ở đây, cùng tên với bản thu trong [raw/](../raw/README.md).
- Ghi chú chứa các phát hiện của riêng nguồn đó, mỗi phát hiện một mục `### F1`, `### F2`...
- Nhận định từ nhiều nguồn nằm trong [insights.md](../insights.md), không nằm ở đây.

## Mẫu

Sao chép khung dưới đây thành `sources/<nguồn>.md`.

```markdown
# <Tên nguồn>

Ngày: YYYY-MM-DD. Trạng thái: đã đọc cho Q-NN (tên ngắn); <số> phát hiện.

## Đọc nhanh

- Nguồn là gì, ai làm ra, dùng cho loại agent nào.
- Điều quan trọng nhất rút ra cho câu hỏi.

## Nguồn

[<Tiêu đề trang>](<URL>), bản thu ở [raw](../raw/<nguồn>.md), cấp bằng chứng B.

## Phát hiện

### F1

<Một điều quan sát được, một hai câu.>
Trích: `<đoạn gốc ngắn>` (<vị trí trong nguồn>).
Giới hạn: <điều nguồn không nói hoặc điều kiện áp dụng>.

### F2

...
```

Phát hiện giữ đúng điều nguồn nói; suy luận cho dự án đưa vào [insights.md](../insights.md).
Đánh số phát hiện tăng dần trong từng ghi chú và không đổi số khi đã có nhận định trỏ tới.
