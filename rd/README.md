# Vòng R&D

Ngày: 2026-12-12. Trạng thái: nghiên cứu và làm rõ trong phiên làm việc; khi chốt thì xuất ADR ngắn, ghi chú trung gian là tùy nhu cầu.

## Đọc nhanh

- Bài toán là tìm cách chấm chất lượng một agent bất kỳ và dựng hệ thống chấm được thật.
- Mỗi phiên bản (v0.1, v0.2...) là một vòng khoảng một tuần: hỏi, quyết, dựng và đo, rút ra, học.
- Kết quả của vòng là câu trả lời cho các câu hỏi và một khung đánh giá dùng được; quy trình và bằng chứng nằm phía sau, chỉ mở khi cần biết vì sao.
- Nghiên cứu bắt đầu từ một câu hỏi để chọn, được làm rõ và tra cứu trong phiên; khi người làm R&D chốt lựa chọn quan trọng, agent xuất ADR ngắn.
- Đọc theo thứ tự: [khung đánh giá](framework.md), [bản demo](../system/README.md#mở-giao-diện), [kế hoạch v0.2](versions/v0.2/plan.md), [câu hỏi](questions.md).

## Lối vào

Bốn chỗ đầu tiên cho người và agent biết ta đang tin gì và vòng đang ở đâu, mà không phải đọc nghiên cứu.

| Thứ tự | File | Trả lời |
| --- | --- | --- |
| 1 | [framework.md](framework.md) | Hiện ta chấm một agent thế nào: tiêu chí, cách đo, luật kết luận, báo cáo |
| 2 | [system/README.md](../system/README.md#mở-giao-diện) | Khung đó chạy trông thế nào, qua bản demo bấm được |
| 3 | `versions/vX.Y/plan.md` | Vòng hiện tại làm việc gì, việc nào còn nhiều điều chưa biết |
| 4 | [questions.md](questions.md) | Ta đang hỏi gì, câu trả lời hiện tại của từng câu, và link tới câu trả lời đầy đủ trong [answers/](answers/README.md) |

Mỗi file lối vào dài không quá 150 dòng; chi tiết nằm ở file khác và được link tới.
Dòng trạng thái của file lối vào nói vòng đang ở đâu, không chép số đếm đã có trong bảng, vì số chép lại sẽ cũ khi bảng đổi.
Trạng thái của từng việc chỉ ghi trong `plan.md`; issue của vòng link tới đó thay vì chép danh sách việc.
Chỉ khi cần biết vì sao mới mở [quyết định](decisions/README.md); chỉ khi cần kiểm một câu trích mới mở `raw/`.

## Tìm gì ở đâu

| Nơi | Giữ gì |
| --- | --- |
| [GLOSSARY.md](../GLOSSARY.md) | Tên gọi chuẩn và từ cấm dùng cho các khái niệm đánh giá; luật vận hành nằm ở framework |
| [framework.md](framework.md) | Khung đánh giá hiện hành; mỗi phần link tới ADR nói vì sao |
| [questions.md](questions.md) | Mỗi câu hỏi để hiểu một dòng: phiên bản, trạng thái, câu trả lời hiện tại trong một câu |
| [answers/](answers/README.md) | Mỗi câu hỏi để hiểu một file: trả lời, các ý rút ra kèm nguồn, còn mở gì |
| [decisions/](decisions/README.md) | Quyết định quan trọng đã chốt và lý do, viết ngắn và link tới bằng chứng |
| [versions/](versions/v0.2/plan.md) | Mỗi phiên bản một thư mục: kế hoạch, thí nghiệm, tổng kết |
| [raw/](raw/README.md) | Nguồn và ghi chú cần dùng lại, gồm đề xuất chưa chốt; không bắt buộc có file cho mỗi phiên |
| [case-studies/](case-studies/README.md) | Mỗi case một hồ sơ; mục `### FN` là phát hiện |
| `system/` (gốc repo) | Mã hệ thống đánh giá và bản demo |

Kết quả công cụ để nguyên, ảnh lớn và tệp tạm nằm ở `scratch/`, được Git bỏ qua.
Bản chính thức nằm trên Lark; mỗi vòng kết thúc bằng một trang Lark dựng từ `framework.md` và bản demo.

## Một vòng phiên bản

```
1. Hỏi       chọn 1-3 câu hỏi để hiểu trong questions.md và các câu hỏi để chọn cần cho vòng; đặt hạn, mặc định một tuần
2. Quyết     nghiên cứu và làm rõ trong phiên; người làm R&D chốt thì xuất ADR ngắn cho quyết định lớn, ghi một dòng kế hoạch cho lựa chọn nhỏ
3. Dựng, đo  tối đa hai câu hỏi để chọn trước lần dựng đầu tiên; dựng bản thô và đo trên mẫu nhỏ sớm
4. Rút ra    phát hiện và thẻ học -> ý trong answers/ -> trao đổi điều làm đổi lựa chọn -> người làm R&D chốt, ghi hoặc thay ADR, sửa framework.md
5. Học       viết versions/vX.Y/review.md, cập nhật questions.md, gắn tag git vX.Y, viết trang Lark
```

Phần đo là chỗ vòng học được nhiều nhất, nên không để nghiên cứu đẩy nó tới cuối vòng.
Mỗi vòng mở tối đa hai câu hỏi để chọn trước lần dựng đầu tiên; câu tiếp theo chỉ mở khi bản dựng hoặc số đo cho thấy thiếu căn cứ.
v0.1 không đo gì, và chưa quyết định nào được chấp nhận nhờ số đo của ta ([tổng kết v0.1](versions/v0.1/review.md#quyết-định-đã-đổi)).
Thí nghiệm là tùy chọn: có vòng chỉ nghiên cứu và dựng, không đo.
Vòng không có thí nghiệm vẫn duyệt ADR như thường, và tổng kết ghi rõ câu trả lời nào vẫn chưa đo.
Thời gian của vòng cố định, phạm vi co giãn: việc chưa xong trước hạn được cắt hoặc chuyển sang vòng sau và ghi trong `review.md`.
Kế hoạch xếp việc theo mức chưa biết, mỗi việc ở một trong ba trạng thái: Lên dốc khi còn đang tìm cách làm, Xuống dốc khi chỉ còn làm theo cách đã rõ, Xong.
Khi vòng có thí nghiệm, phiên bản mới chỉ tốt hơn bản trước khi đo được: điểm máy chấm khớp điểm người chấm hơn, hoặc chấm được thêm loại agent mà không khớp kém đi.
Kết quả không đạt cũng được ghi, vì nó đổi trạng thái quyết định như kết quả đạt.

`system/` chỉ có một bản, luôn là bản mới nhất; bản cũ xem bằng `git show vX.Y:<đường dẫn>`.
`raw/`, `case-studies/`, `answers/`, `framework.md` và `decisions/` dùng chung cho mọi phiên bản, vì hiểu biết tích lũy qua các vòng.

## Hai loại câu hỏi

Vòng chỉ có một đơn vị nghiên cứu là câu hỏi, chia hai loại.

| | Câu hỏi để hiểu | Câu hỏi để chọn |
| --- | --- | --- |
| Dạng | Điều gì đúng? | Chọn phương án nào? |
| Ví dụ | Q-02 (cách đo và trọng số) | Dựng máy chấm trên Inspect hay tự viết? |
| Thời hạn | Qua nhiều vòng, câu trả lời dày dần | Trong một vòng, có hạn giờ |
| Cách gọi | Mã `Q-NN` trong [questions.md](questions.md) | Tên câu hỏi; chỉ có số ADR khi đã chốt một quyết định lớn |
| Nơi lưu | Một file trong [answers/](answers/README.md) | Trao đổi trong phiên; ghi chú cần giữ ở [raw/](raw/README.md), quyết định lớn đã chốt ở [decisions/](decisions/README.md) |
| Kết thúc bằng | Ý mới trong câu trả lời | Lựa chọn đã chốt hoặc lý do dừng; thêm ADR nếu đủ quan trọng |

Nghiên cứu chỉ mở dưới dạng câu hỏi để chọn, khi bước 2 hoặc bước 3 của vòng thiếu căn cứ cho một quyết định.
Câu hỏi để hiểu không tự mở nghiên cứu; nó nhận ý mới từ các câu hỏi để chọn và từ thí nghiệm.
Lý do của lựa chọn quan trọng nằm trong ADR; nếu kết quả dạy thêm điều gì về một câu hỏi để hiểu, thêm hoặc sửa ý trong `answers/`.

## Câu hỏi để chọn

Nghiên cứu và làm rõ diễn ra trong phiên làm việc, không cần mở trước một file hay cấp số ADR.
Một phiên chỉ tập trung vào câu hỏi đang có khả năng đổi lựa chọn của vòng.
Cách làm:

1. Làm rõ câu hỏi, phương án thật sự khác nhau, tiêu chí và điều gì sẽ làm đổi lựa chọn.
2. Agent tra sự kiện từ nguồn gốc, kiểm điều kiện chạy sớm và thử nhỏ khi cần; chỉ hỏi người những lựa chọn không thể tự tra.
3. Hỏi các lựa chọn đã đủ điều kiện trả lời trước, rồi mới mở câu phụ thuộc vào chúng; không cần giải quyết mọi nhánh của cả dự án.
4. Nêu đề nghị, bằng chứng, giới hạn và điều còn thiếu để chốt; người làm R&D chọn chốt, thử thêm, đổi câu hỏi hoặc dừng.
5. Khi người làm R&D chốt, agent xuất ADR ngắn cho quyết định quan trọng và cập nhật tài liệu liên quan ngay; lựa chọn nhỏ ghi một dòng trong kế hoạch.

Chốt được khi hai bên đã thống nhất lựa chọn và lý do, biết giới hạn bằng chứng và chấp nhận hệ quả.
Đề nghị của agent chưa phải quyết định của người làm R&D; chỉ tiếp tục bước cần lựa chọn đó sau khi người làm R&D đã chọn.
Sau khi đã chốt, không xin chấp nhận lại cùng quyết định chỉ để ghi ADR.

Chỉ lưu [ghi chú nghiên cứu](raw/README.md) khi cần dùng lại nguồn, giữ phép tính hoặc tiếp tục đề xuất chưa chốt ở phiên sau.
Bằng chứng trong ADR có thể link trực tiếp tới nguồn gốc, một ý trong câu trả lời hoặc phép thử; không bắt buộc có báo cáo hay bảng độ chắc trung gian.
Nếu phải chuyển phiên, giữ ngắn câu hỏi còn mở, phương án đang nghiêng về, căn cứ và việc còn thiếu trong kế hoạch hoặc ghi chú.

Giữ kỷ luật đã học từ [lượt chọn nền máy chấm](versions/v0.2/research-retrospective.md): đặt tiêu chí trước khi tìm, kiểm quyền truy cập và điều kiện chạy sớm, chỉ tìm nguồn có thể đổi lựa chọn.
Thống nhất hạn giờ khi cần kiểm soát một lượt tra cứu; hết hạn báo điều đã biết và phần chưa biết để người làm R&D chọn có kéo dài hay không.
Nếu cần số đo trước khi chốt, viết thẻ thử trước khi chạy; bản bấm được là điều kiện để chọn luồng giao diện.
Nếu đã đủ để chọn thì dừng tra cứu; nếu chưa đủ, nói phép kiểm nhỏ nhất có thể đổi lựa chọn.

Khuôn đầu ra ở [cách viết ADR](decisions/README.md#cách-viết).
PR đổi khung đánh giá sửa cả `framework.md`.

## Thí nghiệm có thẻ thử và thẻ học

Thí nghiệm là tùy chọn; vòng nào cần số đo để chấp nhận hoặc bác một ADR thì mới mở.
Mỗi thí nghiệm là một file `versions/vX.Y/experiments/<slug>.md`.
Thẻ thử được viết trước khi chạy, để tiêu chí đúng không bị chỉnh theo kết quả; thẻ học được viết sau khi chạy.
Nêu rõ phép thử kiểm tích hợp chạy được, độ đúng của bộ chấm hay chất lượng của agent; không dùng kết quả của loại này để khẳng định loại khác.
Khi so bộ chạy, ưu tiên cùng dữ liệu đã thu và cùng cấu hình chấm để tách biến động mô hình; các ô trùng nhau chưa chứng minh giám khảo khớp người.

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

Thẻ học là phát hiện cấp A; một ý trong `answers/` hoặc một ô của báo cáo link tới nó bằng `versions/vX.Y/experiments/<slug>.md#thẻ-học`.

## Từ bằng chứng tới khung

| Tầng | Là gì | Nơi |
| --- | --- | --- |
| Phát hiện | Một điều quan sát được từ một nguồn hoặc một lần đo, có link và vị trí trích | Mục nguồn có dòng `Nguồn:` trong `raw/`, mục `### FN` trong hồ sơ case, thẻ học của thí nghiệm |
| Câu trả lời | Hiểu biết về một câu hỏi để hiểu; mỗi ý rút ra dựa trên ít nhất một phát hiện | Một file trong `answers/` |
| Quyết định | Một lựa chọn quan trọng đã chốt và lý do; link tới báo cáo hoặc phép thử | Một ADR ngắn trong `decisions/` |
| Khung | Cách chấm hiện hành, gom từ các quyết định | `framework.md` |

Mỗi điều chỉ được viết một lần; tầng sau tóm ý và link tới tầng trước.
Nguồn được gọi bằng tên dễ nhận ra, như Anthropic hay NIST, để người đọc không cần mở `raw/`.
Bảng tổng hợp và đề xuất của ta trong `raw/` không phải bằng chứng, vì chúng là suy luận đã viết thành bảng.
`python tools/check-docs.py` in dòng `R&D funnel` cho biết bao nhiêu phát hiện đã đi vào câu trả lời, quyết định và khung.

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
Có thể tổng kết riêng một câu hỏi để chọn trong `versions/vX.Y/<slug>.md`, nêu quan sát, sửa cách làm và cách kiểm ở câu sau, mà chưa đóng phiên bản.
Bài học từ câu chọn nền máy chấm của v0.2 nằm ở [tổng kết](versions/v0.2/research-retrospective.md); hai loại câu hỏi và báo cáo dừng chờ chọn được kiểm lần đầu ở câu đầu vào agent.

## Cấp bằng chứng

| Cấp | Nghĩa |
| --- | --- |
| A | Ta tự chạy và đo, có lệnh chạy lại được |
| B | Tài liệu chính thức, bài báo khoa học hoặc mã nguồn của chính bên làm ra |
| C | Bài viết của bên thứ ba, blog, so sánh, ý kiến |

## Mã và trạng thái câu hỏi

Mỗi câu hỏi để hiểu có mã `Q-NN`, cấp tăng dần và không dùng lại khi bỏ; câu hỏi để chọn không có mã.
Khi nhắc tới, mã luôn đi kèm tên ngắn, ví dụ "Q-02 (cách đo và trọng số)".
Ô "Trả lời hiện tại" trong [questions.md](questions.md) là một câu, link tới file của câu hỏi đó trong [answers/](answers/README.md).

| Trạng thái | Nghĩa |
| --- | --- |
| Mở | Đã ghi câu hỏi, chưa có câu hỏi để chọn hay thí nghiệm nào phục vụ nó; câu trả lời, nếu có, là hướng sơ bộ |
| Đang tìm hiểu | Có quyết định đề xuất, hoặc đang đọc nguồn hay làm thí nghiệm |
| Có hướng | Các quyết định trả lời câu hỏi đã được chấp nhận, chưa đo trên hệ thống |
| Đã đo | Hệ thống đã chạy và có số đo cho câu trả lời |
| Bỏ | Không còn đổi quyết định nào; ghi lý do |

## Máy kiểm

`python tools/check-docs.py` kiểm các luật của vòng:

- link và anchor đều tồn tại, mã `Q-NN` có trong danh mục câu hỏi, mã `ADR-NNNN` có file trong `decisions/`, trong bảng "Đã xóa" hoặc trong archive;
- mỗi ADR có tên và tiêu đề khớp số, có trong danh mục, và quyết định đã xóa không còn file;
- mọi ADR đều đã được chấp nhận và mở bằng một đoạn từ một đến ba câu; không có nhánh kiểm riêng cho khuôn cũ;
- mỗi câu hỏi trong danh mục có một file trong `answers/` với dòng trả lời và dòng còn mở, và mỗi ý rút ra có ít nhất một link tới phát hiện;
- ghi chú nghiên cứu có ngày, trạng thái và liên kết hợp lệ; không bắt buộc có đề bài, báo cáo, bảng độ chắc hay link tới một ADR chưa chốt;
- mỗi hồ sơ case có mục "Phát hiện" với ít nhất một `### FN`, và mỗi phát hiện có link bằng chứng;
- mỗi thí nghiệm có thẻ thử đủ bốn dòng, và thẻ học, khi có, trỏ tới một quyết định;
- mỗi `review.md` có đủ các mục của khung tổng kết;
- mỗi file lối vào trong `rd/` dài không quá 150 dòng.

Luật mới chỉ được thêm khi nó bắt một lỗi đã thật sự xảy ra.

## Lõi và phần riêng của dự án

Vòng này sẽ được đóng gói thành skill dùng cho dự án khác sau khi chạy thử ở câu đầu vào agent.
Lõi gồm: hai loại câu hỏi, nghiên cứu và làm rõ trong phiên, người làm R&D chốt rồi xuất ADR ngắn, thẻ thử và thẻ học khi cần đo, và máy kiểm cho đầu ra được lưu.
Phần riêng của dự án này gồm: viết tiếng Việt cho hai người đọc, trang Lark, cấp bằng chứng, giới hạn file lối vào và các luật về tên file.
Khi thêm luật mới, ghi rõ nó thuộc lõi hay thuộc phần riêng.

## Căn cứ của vòng

- Spike có hạn giờ, dùng ít và chỉ khi điều chưa biết quá lớn: [Mountain Goat Software](https://www.mountaingoatsoftware.com/agile/what-are-agile-spikes); kiểm giữa giờ và kết thúc bằng câu "Ta sẽ": [backlog.cloud](https://backlog.cloud/blog/good-questions-for-spikes).
- Ghi quyết định ngắn, có trạng thái và hệ quả: [Michael Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions).
- ADR mới chỉ ghi bối cảnh, quyết định và lý do; phương án và hệ quả chỉ thêm khi cần: [Matt Pocock](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/ADR-FORMAT.md).
- Thẻ thử và thẻ học: [Introduction to Software Innovation, UQ](https://uq.pressbooks.pub/introduction-software-innovation/chapter/experimentation-testing-and-validation).
- Tách sự kiện, nhận định và khuyến nghị, và nhóm nhỏ không cần kho phức tạp: [atomic research](https://fernandoux.com/en/wiki/research/atomic-research).
- Ghi chú theo khái niệm để hiểu biết dồn lại: [Andy Matuschak](https://notes.andymatuschak.org/Evergreen_notes_should_be_concept-oriented).
- Thời gian cố định, phạm vi co giãn, làm phần chưa biết trước: [Shape Up, Set Boundaries](https://basecamp.com/shapeup/1.2-chapter-03), [Shape Up, Show Progress](https://basecamp.com/shapeup/3.4-chapter-13).
- Lối vào nhỏ, mở chi tiết qua đường dẫn khi cần: [Anthropic, context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents).
- Cách trình bày câu trả lời trước quy trình ghi ở [mục Cách viết của quyết định](decisions/README.md#cách-viết).
- Đặt tiêu chí trước khi thu và báo rõ đã đủ để chốt hay chưa: suy luận của ta từ [tổng kết câu chọn nền máy chấm](versions/v0.2/research-retrospective.md), chưa đo.

Kết quả tải thô của lượt đọc này nằm ở `scratch/rd-loop-research/`.
