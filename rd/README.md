# Vòng R&D

Ngày: 2026-12-09. Trạng thái: khung vòng R&D cho bài toán đánh giá chất lượng agent; chưa có nghiên cứu nào chạy.

## Đọc nhanh

- Bài toán là tìm cách chấm chất lượng một agent bất kỳ và dựng hệ thống chấm được thật.
- Mỗi phiên bản (v0.1, v0.2...) là một vòng: chọn câu hỏi, thu thập, rút ra, quyết, dựng và đo, rồi tổng kết.
- Tài liệu đọc được đi qua ba tầng: bản thu thô, phát hiện của từng nguồn, nhận định từ nhiều nguồn.
- Nhận định nào đáng làm thì thành quyết định trong khung đánh giá, rồi được dựng vào hệ thống và đo.
- Bắt đầu từ [danh mục câu hỏi](questions.md) và [kế hoạch v0.1](versions/v0.1/plan.md).

## Tìm gì ở đâu

| Nơi | Giữ gì |
| --- | --- |
| [questions.md](questions.md) | Mỗi câu hỏi một dòng: phiên bản, trạng thái, kết luận |
| [raw/](raw/README.md) | Bản thu thô đã lọc, mỗi nguồn một file `<nguồn>.*` |
| [sources/](sources/README.md) | Mỗi nguồn một ghi chú `<nguồn>.md`, cùng tên với file trong `raw/`, chứa các phát hiện |
| [insights.md](insights.md) | Nhận định, mỗi cái dựa trên ít nhất hai phát hiện và kết bằng việc nên làm |
| `framework/` | Khung đánh giá hiện hành: tiêu chí, cách đo, trọng số, khác biệt theo loại agent và giai đoạn |
| [versions/](versions/v0.1/plan.md) | Mỗi phiên bản một thư mục: kế hoạch, thử nghiệm, tổng kết |
| `system/` (gốc repo) | Mã hệ thống đánh giá, tạo khi bắt đầu dựng |

`framework/` được tạo khi có quyết định đầu tiên; mỗi file trả lời một nhóm câu hỏi trong danh mục.
Bản thu chưa lọc nằm ở `scratch/`, được Git bỏ qua.
Kết quả gửi mentor nằm trên Lark; thư mục này là ghi chép làm việc và bằng chứng phía sau.

## Một vòng phiên bản

```
1. Hỏi        chọn 1-3 câu hỏi trong questions.md cho phiên bản
2. Thu thập   đọc tài liệu, công cụ, bộ dữ liệu; lọc từ scratch/ vào raw/
3. Rút ra     raw/ -> phát hiện trong sources/ -> nhận định trong insights.md
4. Quyết      đưa nhận định đáng làm vào framework/; quyết định khó đảo ngược thì viết ADR
5. Dựng, đo   cài vào system/, chạy trên agent mẫu, ghi vào versions/vX.Y/experiments/
6. Học        viết versions/vX.Y/review.md, cập nhật questions.md, gắn tag git vX.Y
```

Một phiên bản chỉ tốt hơn bản trước khi đo được: điểm máy chấm khớp điểm người chấm hơn, hoặc chấm được thêm loại agent mà không khớp kém đi.
Kết quả không đạt cũng được ghi, vì nó đổi trạng thái câu hỏi như kết quả đạt.
Chỉ mở nghiên cứu khi câu trả lời có thể đổi một quyết định trong khung hoặc hệ thống.

`framework/` và `system/` chỉ có một bản, luôn là bản mới nhất.
Bản của phiên bản cũ xem bằng `git show v0.1:rd/framework/<file>`; không chép sang thư mục phiên bản.
`raw/`, `sources/` và `insights.md` dùng chung cho mọi phiên bản, vì hiểu biết tích lũy qua các vòng.

## Ba tầng rút ra

| Tầng | Là gì | Quy tắc |
| --- | --- | --- |
| Bản thu thô | Phần liên quan của một nguồn, giữ nguyên chữ, kèm URL và ngày thu | Một nguồn một file trong `raw/` |
| Phát hiện | Một điều quan sát được từ một nguồn, có vị trí trích và cấp bằng chứng | Mục `### F1`, `### F2`... trong `sources/<nguồn>.md` |
| Nhận định | Kết luận rút từ nhiều phát hiện, nói rõ nó đổi điều gì cho ta | Mục `###` trong `insights.md`, trỏ tới ít nhất hai phát hiện |

Nhận định trỏ tới phát hiện bằng link `sources/<nguồn>.md#f1`.
`python tools/check-docs.py` kiểm link và anchor, kiểm mỗi ghi chú nguồn có bản thu thô cùng tên, và mỗi nhận định có ít nhất hai phát hiện.
Nhận định kết bằng dòng "Nên làm": quyết định đề xuất cho khung hoặc hệ thống, hoặc câu hỏi mới.

## Cấp bằng chứng

| Cấp | Nghĩa |
| --- | --- |
| A | Ta tự chạy và đo, có lệnh chạy lại được |
| B | Tài liệu chính thức, bài báo khoa học hoặc mã nguồn của chính bên làm ra |
| C | Bài viết của bên thứ ba, blog, so sánh, ý kiến |

## Mã và trạng thái câu hỏi

Mỗi câu hỏi có mã `Q-NN`, cấp tăng dần và không dùng lại khi bỏ.
Khi nhắc tới, mã luôn đi kèm tên ngắn, ví dụ "Q-02 (cách đo và trọng số)".
`python tools/check-docs.py` báo lỗi khi một mã được nhắc trong `rd/` mà chưa có dòng trong [questions.md](questions.md).

| Trạng thái | Nghĩa |
| --- | --- |
| Mở | Đã ghi câu hỏi, chưa tìm hiểu |
| Đang tìm hiểu | Đang đọc nguồn hoặc làm phép thử |
| Có hướng | Đã có quyết định trong khung từ nguồn hoặc trao đổi, chưa đo trên hệ thống |
| Đã đo | Hệ thống đã chạy và có số đo cho câu trả lời |
| Bỏ | Không còn đổi quyết định nào; ghi lý do |
