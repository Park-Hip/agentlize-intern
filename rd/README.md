# Vòng R&D

Ngày: 2026-12-10. Trạng thái: vòng năm bước, mỗi lượt nghiên cứu là một spike mở khóa một quyết định; v0.1 có tám quyết định đề xuất.

## Đọc nhanh

- Bài toán là tìm cách chấm chất lượng một agent bất kỳ và dựng hệ thống chấm được thật.
- Mỗi phiên bản (v0.1, v0.2...) là một vòng khoảng một tuần: hỏi, quyết, dựng và đo, rút ra, học.
- Mọi việc trong vòng đổ về [quyết định](decisions/README.md), mỗi quyết định một file ADR: nghiên cứu mở khóa quyết định, nhận định đề xuất quyết định, thí nghiệm (khi có) chấp nhận hoặc bác quyết định.
- Nghiên cứu chỉ mở khi thiếu một câu trả lời có thể đổi quyết định, và luôn có hạn giờ.
- Đọc theo thứ tự: [câu hỏi](questions.md), [quyết định](decisions/README.md), [kế hoạch v0.1](versions/v0.1/plan.md); các file khác chỉ mở qua link.

## Lối vào

Ba file đầu tiên cho người và agent biết vòng đang ở đâu mà không phải đọc nghiên cứu.

| Thứ tự | File | Trả lời |
| --- | --- | --- |
| 1 | [questions.md](questions.md) | Ta đang hỏi gì, mỗi câu ở trạng thái nào, kết luận nằm ở quyết định nào |
| 2 | [decisions/README.md](decisions/README.md) | Ta đã quyết gì, quyết định nào còn đề xuất và đang chờ gì |
| 3 | `versions/vX.Y/plan.md` | Vòng hiện tại làm việc gì, việc nào còn nhiều điều chưa biết |

Mỗi file lối vào dài không quá 150 dòng; chi tiết nằm ở file khác và được link tới.
Agent đọc ba file này trước, rồi chỉ mở bản nghiên cứu qua link tới đúng mục.

## Tìm gì ở đâu

| Nơi | Giữ gì |
| --- | --- |
| [questions.md](questions.md) | Mỗi câu hỏi một dòng: phiên bản, trạng thái, link tới quyết định |
| [decisions/](decisions/README.md) | Mỗi quyết định một file ADR: trạng thái, bối cảnh, bảng căn cứ, phương án đã xét, quyết định, hệ quả, khi nào xem lại |
| [versions/](versions/v0.1/plan.md) | Mỗi phiên bản một thư mục: kế hoạch, thí nghiệm, tổng kết |
| [insights.md](insights.md) | Nhận định xếp theo câu hỏi, mỗi cái dựa trên ít nhất hai phát hiện và trỏ tới một quyết định |
| [raw/](raw/README.md) | Mỗi lượt nghiên cứu một file; mục của từng nguồn là phát hiện |
| [case-studies/](case-studies/README.md) | Mỗi case một hồ sơ; mục `### FN` là phát hiện |
| `system/` (gốc repo) | Mã hệ thống đánh giá, tạo khi bắt đầu dựng |

Các ADR đã chấp nhận về tiêu chí, cách đo và cách gộp chính là khung đánh giá hiện hành; không có bản khung riêng chép lại chúng.
Kết quả công cụ để nguyên, ảnh lớn và tệp tạm nằm ở `scratch/`, được Git bỏ qua.
Bản chính thức nằm trên Lark; thư mục này là ghi chép làm việc và bằng chứng phía sau.

## Một vòng phiên bản

```
1. Hỏi       chọn 1-3 câu hỏi trong questions.md; đặt hạn cho vòng, mặc định một tuần
2. Quyết     viết ADR ở trạng thái đề xuất trong decisions/; nếu vòng có thí nghiệm, viết thẻ thử trước khi dựng
3. Dựng, đo  làm việc nhiều điều chưa biết nhất trước; nghiên cứu chỉ chạy như spike có hạn giờ
4. Rút ra    phát hiện và thẻ học (nếu có) -> nhận định -> duyệt ADR: đã chấp nhận hoặc bị thay
5. Học       viết versions/vX.Y/review.md, cập nhật questions.md, gắn tag git vX.Y
```

Thí nghiệm là tùy chọn: có vòng chỉ nghiên cứu và dựng, không đo.
Vòng không có thí nghiệm vẫn duyệt ADR như thường; nhận định của nó dừng ở độ tin vừa hoặc thấp cho tới khi có số đo của ta (cấp A).
Thời gian của vòng cố định, phạm vi co giãn: việc chưa xong trước hạn được cắt hoặc chuyển sang vòng sau và ghi trong `review.md`.
Kế hoạch xếp việc theo mức chưa biết, mỗi việc ở một trong ba trạng thái: Lên dốc khi còn đang tìm cách làm, Xuống dốc khi chỉ còn làm theo cách đã rõ, Xong.
Khi vòng có thí nghiệm, phiên bản mới chỉ tốt hơn bản trước khi đo được: điểm máy chấm khớp điểm người chấm hơn, hoặc chấm được thêm loại agent mà không khớp kém đi.
Kết quả không đạt cũng được ghi, vì nó đổi trạng thái quyết định như kết quả đạt.

`system/` chỉ có một bản, luôn là bản mới nhất; bản cũ xem bằng `git show vX.Y:<đường dẫn>`.
`raw/`, `case-studies/`, `insights.md` và `decisions/` dùng chung cho mọi phiên bản, vì hiểu biết tích lũy qua các vòng.

## Lượt nghiên cứu là một spike

Một lượt nghiên cứu chỉ mở khi bước 2 hoặc bước 3 thiếu một câu trả lời có thể đổi quyết định.
Trước khi bắt đầu, file của lượt trong `raw/` ghi bốn dòng: câu hỏi, quyết định mở khóa, hạn giờ và điều kiện dừng.

```markdown
Câu hỏi: Q-NN (tên ngắn) <câu hỏi cụ thể của lượt>.
Quyết định mở khóa: [ADR-NNNN](../decisions/adr-nnnn-<slug>.md).
Hạn giờ: <N> giờ.
Điều kiện dừng: <khi nào câu trả lời đủ để quyết>.
```

Đến nửa hạn giờ, xem lại điều đã biết; nếu chưa có gì dùng được thì đổi cách tìm hoặc dừng.
Hết giờ thì dừng; muốn kéo dài là một quyết định, ghi lý do và số giờ thêm vào chính file đó.
Lượt kết thúc khi quyết định mở khóa có căn cứ mới, kể cả khi căn cứ đó là "chưa đủ bằng chứng".
Bốn lượt nghiên cứu theo sản phẩm làm trước luật này được đóng băng: chúng là bằng chứng để link tới, không viết thêm.

## Thí nghiệm có thẻ thử và thẻ học

Thí nghiệm là tùy chọn; vòng nào cần số đo để chấp nhận hoặc bác một ADR thì mới mở.
Mỗi thí nghiệm là một file `versions/vX.Y/experiments/<slug>.md`.
Thẻ thử được viết trước khi chạy, để tiêu chí đúng không bị chỉnh theo kết quả; thẻ học được viết sau khi chạy.

```markdown
## Thẻ thử

Ta tin rằng: <giả thuyết>.
Ta kiểm bằng: <cách làm, lệnh chạy lại được>.
Ta đo: <số đo cụ thể>.
Đúng nếu: <ngưỡng hoặc điều kiện, đặt trước khi chạy>.

## Thẻ học

Ta đã thấy: <kết quả, kèm số đo>.
Ta học được: <điều rút ra, kể cả điều ngoài giả thuyết>.
Vì vậy ta sẽ: [ADR-NNNN](../../../decisions/adr-nnnn-<slug>.md) <chấp nhận, bác hoặc đo thêm>.
```

Thẻ học là phát hiện cấp A; nhận định link tới nó bằng `versions/vX.Y/experiments/<slug>.md#thẻ-học`.

## Từ bằng chứng tới quyết định

| Tầng | Là gì | Nơi |
| --- | --- | --- |
| Phát hiện | Một điều quan sát được từ một nguồn hoặc một lần đo, có link và vị trí trích | Mục nguồn có dòng `Nguồn:` trong `raw/`, mục `### FN` trong hồ sơ case, thẻ học của thí nghiệm |
| Nhận định | Kết luận rút từ ít nhất hai phát hiện, kết bằng "Nên làm" trỏ tới một quyết định | `insights.md`, xếp theo câu hỏi |
| Quyết định | Điều ta sẽ làm, có phương án đã xét, trạng thái và hệ quả | Một file ADR trong `decisions/` |

Mỗi điều chỉ được viết một lần; tầng sau tóm ý và link tới tầng trước.
Mỗi nhận định có mã `N-NN`, một câu kết luận in đậm, các phát hiện có link, dòng "Độ tin" và dòng "Nên làm"; khung đầy đủ nằm trong [insights.md](insights.md#cách-viết).
Bảng danh mục đầu `insights.md` có một dòng cho mỗi nhận định, để quét nhanh mà không đọc từng mục.
Độ tin cao cần thẻ học của ta; không có thí nghiệm thì độ tin cao nhất là vừa.
Bằng chứng mới về một ý đã có thì sửa nhận định cũ, không thêm nhận định mới.
Không gắn thẻ phân loại cho phát hiện, vì kho nhỏ chưa cần.

## Quyết định là ADR

Mỗi quyết định, về khung đánh giá hay về mã trong `system/`, là một file `decisions/adr-NNNN-<slug>.md`, nối tiếp số ADR-0013 của giai đoạn trước.
Một ADR có bối cảnh, bảng căn cứ, phương án đã xét, quyết định, hệ quả và điều kiện xem lại; khung, trạng thái và luật căn cứ nằm trong [decisions/README.md](decisions/README.md).
Mỗi lý do của ADR là một dòng `C1`, `C2`... trong bảng căn cứ, trỏ tới bằng chứng, tới một ràng buộc của dự án, hoặc ghi thẳng là suy luận của ta.
Phương án chọn, mỗi phương án bị loại và dòng kết luận đều nêu mã lý do, nên người đọc đi từ một lựa chọn tới câu trích của nguồn qua nhiều nhất hai link.
Bảng tổng hợp và đề xuất của ta trong `raw/` không phải bằng chứng, vì chúng là suy luận đã viết thành bảng.
Ba trạng thái là đề xuất, đã chấp nhận và bị thay; ADR bị thay được giữ lại và trỏ tới ADR thay nó.
Hệ quả của một ADR thường là bối cảnh của ADR sau.
Người làm R&D duyệt ADR ở bước 4; không cần chờ người ngoài vòng.

## Tổng kết vòng

Mỗi vòng kết thúc bằng `versions/vX.Y/review.md` theo khung:

```markdown
# Tổng kết vX.Y

Ngày: YYYY-MM-DD. Trạng thái: <một câu>.

## Đọc nhanh

## Quyết định đã đổi

| ADR | Từ | Sang | Vì sao |
| --- | --- | --- | --- |

## Đã làm và đã đo

## Chuyển sang vòng sau

## Sửa vòng R&D
```

"Đã làm và đã đo" ghi "không có thí nghiệm" nếu vòng không đo.
"Sửa vòng R&D" ghi điều làm vòng chậm hay rối, và sửa luôn README này hoặc máy kiểm.

## Cấp bằng chứng

| Cấp | Nghĩa |
| --- | --- |
| A | Ta tự chạy và đo, có lệnh chạy lại được |
| B | Tài liệu chính thức, bài báo khoa học hoặc mã nguồn của chính bên làm ra |
| C | Bài viết của bên thứ ba, blog, so sánh, ý kiến |

## Mã và trạng thái câu hỏi

Mỗi câu hỏi có mã `Q-NN`, cấp tăng dần và không dùng lại khi bỏ.
Khi nhắc tới, mã luôn đi kèm tên ngắn, ví dụ "Q-02 (cách đo và trọng số)".
Ô "Kết luận" trong [questions.md](questions.md) link tới các quyết định trả lời câu hỏi đó.

| Trạng thái | Nghĩa |
| --- | --- |
| Mở | Đã ghi câu hỏi, chưa tìm hiểu |
| Đang tìm hiểu | Có quyết định đề xuất, hoặc đang đọc nguồn hay làm thí nghiệm |
| Có hướng | Các quyết định trả lời câu hỏi đã được chấp nhận, chưa đo trên hệ thống |
| Đã đo | Hệ thống đã chạy và có số đo cho câu trả lời |
| Bỏ | Không còn đổi quyết định nào; ghi lý do |

## Máy kiểm

`python tools/check-docs.py` kiểm các luật của vòng:

- link và anchor đều tồn tại, mã `Q-NN` có trong danh mục câu hỏi, mã `ADR-NNNN` có file trong `decisions/` hoặc trong archive;
- mỗi ADR có tên và tiêu đề khớp số, đủ các mục bắt buộc, trạng thái hợp lệ khớp bảng danh mục, và ADR bị thay trỏ tới ADR thay nó;
- mỗi lý do trong bảng căn cứ của ADR là bằng chứng, ràng buộc có link hoặc suy luận, với độ tin không cao hơn bằng chứng cho phép; phương án chọn, phương án bị loại và dòng kết luận nêu mã lý do; cột "Căn cứ yếu nhất" khớp dòng kết luận;
- mỗi lượt nghiên cứu chưa đóng băng có đủ bốn dòng: câu hỏi, quyết định mở khóa, hạn giờ và điều kiện dừng;
- mỗi hồ sơ case có mục "Phát hiện" với ít nhất một `### FN`, và mỗi phát hiện có link bằng chứng;
- mỗi nhận định có mã `N-NN` khớp bảng danh mục, ít nhất hai phát hiện trỏ tới mục nguồn chứ không tới bảng tổng hợp của ta, độ tin hợp lệ, và dòng "Nên làm" trỏ tới đúng các ADR ở cột "Dẫn tới"; độ tin cao phải link tới một thẻ học;
- mỗi thí nghiệm có thẻ thử đủ bốn dòng, và thẻ học, khi có, trỏ tới một quyết định;
- mỗi `review.md` có đủ các mục của khung tổng kết;
- mỗi file lối vào dài không quá 150 dòng.

## Căn cứ của vòng

- Spike có hạn giờ, dùng ít và chỉ khi điều chưa biết quá lớn: [Mountain Goat Software](https://www.mountaingoatsoftware.com/agile/what-are-agile-spikes); kiểm giữa giờ và kết thúc bằng câu "Ta sẽ": [backlog.cloud](https://backlog.cloud/blog/good-questions-for-spikes).
- Ghi quyết định ngắn, có trạng thái và hệ quả: [Michael Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).
- Thẻ thử và thẻ học: [Introduction to Software Innovation, UQ](https://uq.pressbooks.pub/introduction-software-innovation/chapter/experimentation-testing-and-validation).
- Tách sự kiện, nhận định và khuyến nghị, và nhóm nhỏ không cần kho phức tạp: [atomic research](https://fernandoux.com/en/wiki/research/atomic-research).
- Ghi chú theo khái niệm để hiểu biết dồn lại: [Andy Matuschak](https://notes.andymatuschak.org/Evergreen_notes_should_be_concept-oriented).
- Thời gian cố định, phạm vi co giãn, làm phần chưa biết trước: [Shape Up, Set Boundaries](https://basecamp.com/shapeup/1.2-chapter-03), [Shape Up, Show Progress](https://basecamp.com/shapeup/3.4-chapter-13).
- Lối vào nhỏ, mở chi tiết qua đường dẫn khi cần: [Anthropic, context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents).

Kết quả tải thô của lượt đọc này nằm ở `scratch/rd-loop-research/`.
