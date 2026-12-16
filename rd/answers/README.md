# Câu trả lời theo câu hỏi

Ngày: 2026-12-11. Trạng thái: mỗi câu hỏi để hiểu có một file; chuẩn viết đã nới, mỗi ý cần ít nhất một nguồn.

## Đọc nhanh

Mỗi file trả lời một câu hỏi để hiểu trong [danh mục câu hỏi](../questions.md): trả lời ngắn, các ý rút ra kèm nguồn, đã tìm hiểu gì và còn mở gì.
Câu trả lời dày dần qua các vòng, khác với báo cáo của một quyết định chỉ phục vụ một lần chọn.
Lý do chọn một phương án nằm trong [file quyết định](../decisions/README.md), không nằm ở đây.
Muốn kiểm lại một ý thì bấm vào tên nguồn để tới câu trích trong bản nghiên cứu thô.

## Danh mục

| Câu hỏi | File |
| --- | --- |
| Q-01 (tiêu chí chất lượng) | [quality-criteria.md](quality-criteria.md) |
| Q-02 (cách đo và trọng số) | [measurement-and-weighting.md](measurement-and-weighting.md) |
| Q-03 (khác biệt theo loại agent) | [agent-type-differences.md](agent-type-differences.md) |
| Q-04 (trước và sau khi vận hành) | [before-and-after-launch.md](before-and-after-launch.md) |
| Q-05 (theo dõi theo thời gian) | [tracking-over-time.md](tracking-over-time.md) |
| Q-06 (độ tin cậy của hệ thống chấm) | [grader-reliability.md](grader-reliability.md) |

## Cách viết

Tên file là tên ngắn tiếng Anh của câu hỏi, không có mã.
Mỗi file theo khung:

```markdown
# Q-NN (tên ngắn)

Ngày: YYYY-MM-DD. Trạng thái: <hướng sơ bộ | có hướng, chưa đo | đã đo>; <vì sao>.

## Đọc nhanh

Trả lời: <một đến ba câu, mỗi câu một dòng>.

Còn mở: <điều chưa trả lời và vòng sẽ trả lời>.

## <Tên ngắn của ý>

**<Ý trong một câu.>**

- <Một phát hiện, một câu> ([Tên nguồn](../raw/<file>.md#<mục nguồn>)).

## Đã tìm hiểu

<Tùy chọn: các quyết định, thí nghiệm, hồ sơ case đã dùng, và chỗ của câu trả lời trong framework.md.>
```

Mỗi ý cần ít nhất một link tới phát hiện: mục nguồn có dòng `Nguồn:` trong `raw/`, mục `### FN` của hồ sơ case, hoặc thẻ học của một thí nghiệm.
Số nguồn quyết định độ tin của ý khi một quyết định dẫn tới nó: một nguồn là thấp, hai nguồn trở lên là vừa, có thẻ học là cao.
Bằng chứng mới về một ý đã có thì sửa ý cũ, không thêm ý mới.
Bảng tổng hợp của ta trong `raw/` không phải phát hiện.

## Từ nguồn tới khung

```mermaid
flowchart LR
  A["Phát hiện đã ghi<br/>mục nguồn và hồ sơ case"] --> B["Ý rút ra<br/>trong câu trả lời"]
  A --> C["Báo cáo của quyết định"]
  B --> C
  C --> D["Khung đánh giá<br/>framework.md"]
```

`python tools/check-docs.py` in số lượng của từng tầng ở dòng `R&D funnel`, để thấy bao nhiêu phần nghiên cứu thật sự đi vào khung.
