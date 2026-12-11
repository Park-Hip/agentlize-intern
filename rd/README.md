# Vòng R&D

Ngày: 2026-12-11. Trạng thái: vòng năm bước, trình bày câu trả lời trước quy trình theo ADR-0025; v0.1 đã tổng kết, v0.2 đã lên kế hoạch.

## Đọc nhanh

- Bài toán là tìm cách chấm chất lượng một agent bất kỳ và dựng hệ thống chấm được thật.
- Mỗi phiên bản (v0.1, v0.2...) là một vòng khoảng một tuần: hỏi, quyết, dựng và đo, rút ra, học.
- Kết quả của vòng là câu trả lời cho các câu hỏi và một khung đánh giá dùng được; quy trình và bằng chứng nằm phía sau, chỉ mở khi cần biết vì sao.
- Nghiên cứu chỉ mở theo một câu hỏi, khi thiếu một câu trả lời có thể đổi quyết định, và luôn có hạn giờ.
- Đọc theo thứ tự: [khung đánh giá](framework.md), [bản demo](../system/README.md#mở-giao-diện), [kế hoạch v0.2](versions/v0.2/plan.md), [câu hỏi](questions.md).

## Lối vào

Bốn chỗ đầu tiên cho người và agent biết ta đang tin gì và vòng đang ở đâu, mà không phải đọc nghiên cứu.

| Thứ tự | File | Trả lời |
| --- | --- | --- |
| 1 | [framework.md](framework.md) | Hiện ta chấm một agent thế nào: tiêu chí, cách đo, luật kết luận, báo cáo |
| 2 | [system/README.md](../system/README.md#mở-giao-diện) | Khung đó chạy trông thế nào, qua bản demo bấm được |
| 3 | `versions/vX.Y/plan.md` | Vòng hiện tại làm việc gì, việc nào còn nhiều điều chưa biết |
| 4 | [questions.md](questions.md) | Ta đang hỏi gì, câu trả lời hiện tại của từng câu, và link tới câu trả lời đầy đủ trong [answers.md](answers.md) |

Mỗi file lối vào dài không quá 150 dòng; chi tiết nằm ở file khác và được link tới.
Dòng trạng thái của file lối vào nói vòng đang ở đâu, không chép số đếm đã có trong bảng, vì số chép lại sẽ cũ khi bảng đổi.
Trạng thái của từng việc chỉ ghi trong `plan.md`; issue của vòng link tới đó thay vì chép danh sách việc.
Chỉ khi cần biết vì sao mới mở [quyết định](decisions/README.md); chỉ khi cần kiểm một câu trích mới mở `raw/`.

## Tìm gì ở đâu

| Nơi | Giữ gì |
| --- | --- |
| [framework.md](framework.md) | Khung đánh giá hiện hành; mỗi phần link tới ADR nói vì sao |
| [questions.md](questions.md) | Mỗi câu hỏi một dòng: phiên bản, trạng thái, câu trả lời hiện tại trong một câu |
| [answers.md](answers.md) | Câu trả lời đầy đủ của từng câu hỏi: đã tìm hiểu gì, các ý rút ra kèm nguồn, còn mở gì |
| [decisions/](decisions/README.md) | Mỗi quyết định lớn một file ADR: bối cảnh, bảng căn cứ, phương án đã xét, quyết định, hệ quả, khi nào xem lại |
| [versions/](versions/v0.2/plan.md) | Mỗi phiên bản một thư mục: kế hoạch, thí nghiệm, tổng kết |
| [raw/](raw/README.md) | Mỗi lượt nghiên cứu một file; mục của từng nguồn là phát hiện; đây là hồ sơ để kiểm lại |
| [case-studies/](case-studies/README.md) | Mỗi case một hồ sơ; mục `### FN` là phát hiện |
| `system/` (gốc repo) | Mã hệ thống đánh giá và bản demo |

Kết quả công cụ để nguyên, ảnh lớn và tệp tạm nằm ở `scratch/`, được Git bỏ qua.
Bản chính thức nằm trên Lark; mỗi vòng kết thúc bằng một trang Lark dựng từ `framework.md` và bản demo.

## Một vòng phiên bản

```
1. Hỏi       chọn 1-3 câu hỏi trong questions.md; đặt hạn cho vòng, mặc định một tuần
2. Quyết     viết ADR ở trạng thái đề xuất cho quyết định lớn; nếu vòng có thí nghiệm, viết thẻ thử trước khi dựng
3. Dựng, đo  làm việc nhiều điều chưa biết nhất trước; nghiên cứu chỉ chạy như spike có hạn giờ
4. Rút ra    phát hiện và thẻ học (nếu có) -> ý trong answers.md -> duyệt ADR -> sửa framework.md
5. Học       viết versions/vX.Y/review.md, cập nhật questions.md, gắn tag git vX.Y, viết trang Lark
```

Thí nghiệm là tùy chọn: có vòng chỉ nghiên cứu và dựng, không đo.
Vòng không có thí nghiệm vẫn duyệt ADR như thường, và tổng kết ghi rõ câu trả lời nào vẫn chưa đo.
Thời gian của vòng cố định, phạm vi co giãn: việc chưa xong trước hạn được cắt hoặc chuyển sang vòng sau và ghi trong `review.md`.
Kế hoạch xếp việc theo mức chưa biết, mỗi việc ở một trong ba trạng thái: Lên dốc khi còn đang tìm cách làm, Xuống dốc khi chỉ còn làm theo cách đã rõ, Xong.
Khi vòng có thí nghiệm, phiên bản mới chỉ tốt hơn bản trước khi đo được: điểm máy chấm khớp điểm người chấm hơn, hoặc chấm được thêm loại agent mà không khớp kém đi.
Kết quả không đạt cũng được ghi, vì nó đổi trạng thái quyết định như kết quả đạt.

`system/` chỉ có một bản, luôn là bản mới nhất; bản cũ xem bằng `git show vX.Y:<đường dẫn>`.
`raw/`, `case-studies/`, `answers.md`, `framework.md` và `decisions/` dùng chung cho mọi phiên bản, vì hiểu biết tích lũy qua các vòng.

## Lượt nghiên cứu là một spike

Một lượt nghiên cứu chỉ mở theo một câu hỏi, khi bước 2 hoặc bước 3 thiếu một câu trả lời có thể đổi quyết định.
Quét rộng theo thị trường hay sản phẩm chỉ dùng để tìm đầu mối; khi đóng v0.1, chỉ khoảng một phần mười nguồn của các lượt quét rộng được quyết định nào dùng tới, còn lượt theo câu hỏi dùng gần hết.
Trước khi bắt đầu, file của lượt trong `raw/` ghi bốn dòng: câu hỏi, quyết định mở khóa, hạn giờ và điều kiện dừng.

```markdown
Câu hỏi: Q-NN (tên ngắn) <câu hỏi cụ thể của lượt>.
Quyết định mở khóa: [ADR-NNNN](../decisions/adr-nnnn-<slug>.md).
Hạn giờ: <N> giờ.
Điều kiện dừng: <khi nào câu trả lời đủ để quyết>.
```

Đến nửa hạn giờ, xem lại điều đã biết; nếu chưa có gì dùng được thì đổi cách tìm hoặc dừng.
Hết giờ thì dừng; muốn kéo dài là một quyết định, ghi lý do và số giờ thêm vào chính file đó.
Lượt kết thúc khi câu trả lời của câu hỏi trong `answers.md` có ý mới, kể cả khi ý đó là "chưa đủ bằng chứng".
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

Thẻ học là phát hiện cấp A; một ý trong `answers.md` link tới nó bằng `versions/vX.Y/experiments/<slug>.md#thẻ-học`.

## Từ bằng chứng tới khung

| Tầng | Là gì | Nơi |
| --- | --- | --- |
| Phát hiện | Một điều quan sát được từ một nguồn hoặc một lần đo, có link và vị trí trích | Mục nguồn có dòng `Nguồn:` trong `raw/`, mục `### FN` trong hồ sơ case, thẻ học của thí nghiệm |
| Câu trả lời | Trả lời một câu hỏi; mỗi ý rút ra dựa trên ít nhất hai phát hiện | `answers.md`, một phần cho mỗi câu hỏi |
| Quyết định | Điều ta sẽ làm, có phương án đã xét và hệ quả | Một file ADR trong `decisions/` |
| Khung | Cách chấm hiện hành, gom từ các quyết định | `framework.md` |

Mỗi điều chỉ được viết một lần; tầng sau tóm ý và link tới tầng trước.
Khung đầy đủ của một câu trả lời nằm trong [answers.md](answers.md#cách-đọc-và-cách-viết).
Nguồn được gọi bằng tên dễ nhận ra, như Anthropic hay NIST, để người đọc không cần mở `raw/`.
Bằng chứng mới về một ý đã có thì sửa ý cũ, không thêm ý mới.
`python tools/check-docs.py` in dòng `R&D funnel` cho biết bao nhiêu phát hiện đã đi vào câu trả lời, quyết định và khung.

## Quyết định là ADR

Chỉ quyết định đổi cách chấm agent hoặc khó đảo ngược mới là một file `decisions/adr-NNNN-<slug>.md`, nối tiếp số ADR-0013 của giai đoạn trước.
Lựa chọn nhỏ hơn, như cách dựng một màn hình, là một dòng trong `plan.md` hoặc `system/README.md`.
Một ADR có bối cảnh, bảng căn cứ, phương án đã xét, quyết định, hệ quả và điều kiện xem lại; khung, trạng thái và luật căn cứ nằm trong [decisions/README.md](decisions/README.md).
Mỗi lý do của ADR là một dòng `C1`, `C2`... trong bảng căn cứ, trỏ tới một ý trong `answers.md`, một phát hiện, một ràng buộc của dự án, hoặc ghi thẳng là suy luận của ta.
Phương án chọn, mỗi phương án bị loại và dòng kết luận đều nêu mã lý do, nên người đọc đi từ một lựa chọn tới câu trích của nguồn qua nhiều nhất hai link.
Bảng tổng hợp và đề xuất của ta trong `raw/` không phải bằng chứng, vì chúng là suy luận đã viết thành bảng.
Hai trạng thái là đề xuất và đã chấp nhận; ADR bị thay được xóa, và số của nó được giữ trong bảng "Đã xóa" của danh mục.
PR nào đổi khung đánh giá thì sửa cả `framework.md`.
Người làm R&D duyệt ADR ở bước 4; không cần chờ người ngoài vòng.
Quyết định về cách người dùng đi qua giao diện chỉ được chấp nhận sau khi có bản bấm được, dù thô, vì đọc ADR không thấy được luồng.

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

"Đã làm và đã đo" ghi "không có thí nghiệm" nếu vòng không đo, và nêu câu trả lời nào vẫn chưa đo.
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
Ô "Trả lời hiện tại" trong [questions.md](questions.md) là một câu, link tới phần của câu hỏi đó trong [answers.md](answers.md).

| Trạng thái | Nghĩa |
| --- | --- |
| Mở | Đã ghi câu hỏi, chưa có lượt nghiên cứu riêng; câu trả lời, nếu có, là hướng sơ bộ |
| Đang tìm hiểu | Có quyết định đề xuất, hoặc đang đọc nguồn hay làm thí nghiệm |
| Có hướng | Các quyết định trả lời câu hỏi đã được chấp nhận, chưa đo trên hệ thống |
| Đã đo | Hệ thống đã chạy và có số đo cho câu trả lời |
| Bỏ | Không còn đổi quyết định nào; ghi lý do |

## Máy kiểm

`python tools/check-docs.py` kiểm các luật của vòng:

- link và anchor đều tồn tại, mã `Q-NN` có trong danh mục câu hỏi, mã `ADR-NNNN` có file trong `decisions/`, trong bảng "Đã xóa" hoặc trong archive;
- mỗi ADR có tên và tiêu đề khớp số, đủ các mục bắt buộc, trạng thái hợp lệ khớp bảng danh mục, và ADR đã xóa không còn file;
- mỗi lý do trong bảng căn cứ của ADR là bằng chứng, ràng buộc có link hoặc suy luận, với độ tin không cao hơn bằng chứng cho phép; phương án chọn, phương án bị loại và dòng kết luận nêu mã lý do; cột "Căn cứ yếu nhất" khớp dòng kết luận;
- mỗi câu hỏi trong danh mục có một phần trong `answers.md` với đủ năm dòng mở đầu, và mỗi ý rút ra có ít nhất hai link tới phát hiện;
- mỗi lượt nghiên cứu chưa đóng băng có đủ bốn dòng: câu hỏi, quyết định mở khóa, hạn giờ và điều kiện dừng;
- mỗi hồ sơ case có mục "Phát hiện" với ít nhất một `### FN`, và mỗi phát hiện có link bằng chứng;
- mỗi thí nghiệm có thẻ thử đủ bốn dòng, và thẻ học, khi có, trỏ tới một quyết định;
- mỗi `review.md` có đủ các mục của khung tổng kết;
- mỗi file lối vào trong `rd/` dài không quá 150 dòng.

Luật mới chỉ được thêm khi nó bắt một lỗi đã thật sự xảy ra.

## Căn cứ của vòng

- Spike có hạn giờ, dùng ít và chỉ khi điều chưa biết quá lớn: [Mountain Goat Software](https://www.mountaingoatsoftware.com/agile/what-are-agile-spikes); kiểm giữa giờ và kết thúc bằng câu "Ta sẽ": [backlog.cloud](https://backlog.cloud/blog/good-questions-for-spikes).
- Ghi quyết định ngắn, có trạng thái và hệ quả: [Michael Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).
- Thẻ thử và thẻ học: [Introduction to Software Innovation, UQ](https://uq.pressbooks.pub/introduction-software-innovation/chapter/experimentation-testing-and-validation).
- Tách sự kiện, nhận định và khuyến nghị, và nhóm nhỏ không cần kho phức tạp: [atomic research](https://fernandoux.com/en/wiki/research/atomic-research).
- Ghi chú theo khái niệm để hiểu biết dồn lại: [Andy Matuschak](https://notes.andymatuschak.org/Evergreen_notes_should_be_concept-oriented).
- Thời gian cố định, phạm vi co giãn, làm phần chưa biết trước: [Shape Up, Set Boundaries](https://basecamp.com/shapeup/1.2-chapter-03), [Shape Up, Show Progress](https://basecamp.com/shapeup/3.4-chapter-13).
- Lối vào nhỏ, mở chi tiết qua đường dẫn khi cần: [Anthropic, context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents).
- Cách trình bày câu trả lời trước quy trình: [ADR-0025](decisions/adr-0025-answers-before-process.md).

Kết quả tải thô của lượt đọc này nằm ở `scratch/rd-loop-research/`.
