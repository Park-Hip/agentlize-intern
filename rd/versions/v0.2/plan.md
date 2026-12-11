# Kế hoạch v0.2

Ngày: 2026-12-11. Trạng thái: đã lên kế hoạch, chưa bắt đầu lượt nghiên cứu nào.

## Đọc nhanh

- v0.1 mới cho thấy một lần chấm trông thế nào; mọi điểm trong đó đều dựng sẵn.
- v0.2 chấm thật: agent hoàn tiền mẫu chạy trên một bộ ca thử, và hệ thống tự cho điểm từng tiêu chí.
- Sau đó người chấm cùng bộ ca, để biết điểm của máy có khớp điểm của người không.
- Trước khi dựng, năm lượt tìm hiểu ngắn trả lời những điều còn thiếu để chọn cách làm, tổng cộng khoảng một ngày rưỡi.
- Hạn của vòng là 2026-12-18.

## Câu hỏi

- Q-06 (độ tin cậy của hệ thống chấm): câu chính của vòng; cần một hệ thống chấm thật và nhãn của người trên cùng bộ ca.
- Q-02 (cách đo và trọng số): đo lại cách đo đã chọn ở v0.1 trên dữ liệu thật, và trả lời phần còn mở về điểm tổng thể.

Q-03 (khác biệt theo loại agent) chỉ được chuẩn bị ở vòng này: lượt 2 chọn cách đưa một agent bất kỳ vào hệ thống, còn agent mẫu thứ hai để sang v0.3.

## Lượt nghiên cứu

Mỗi lượt là một file trong [raw/](../../raw/README.md), mở bằng bốn dòng theo [luật spike](../../README.md#lượt-nghiên-cứu-là-một-spike) trước khi bắt đầu.
Phần quét thị trường đã có trong `raw/`, nên các lượt dưới đây hỏi cách dựng, không quét thêm sản phẩm.

| Lượt | Câu hỏi | Quyết định mở khóa | Hạn giờ | Điều kiện dừng |
| --- | --- | --- | --- | --- |
| 1. Công cụ có sẵn hay tự viết | Q-02 (cách đo và trọng số): dựng máy chấm trên Inspect AI, DeepEval, Promptfoo, bộ chạy của tau-bench, hay tự viết? | ADR mới về kiến trúc máy chấm | 3 giờ | Có một phương án chạy được agent mẫu, chấm được bằng mã và bằng AI giám khảo, và ghi ra được file báo cáo hiện có; hoặc biết chắc không công cụ nào làm được cả ba |
| 2. Agent đưa vào bằng gì | Q-03 (khác biệt theo loại agent): agent bất kỳ đưa vào hệ thống bằng endpoint hội thoại, bản ghi hành trình theo OpenTelemetry, hay file log? | ADR mới về định dạng đầu vào | 3 giờ | Có một định dạng mà agent hoàn tiền mẫu và ít nhất một loại agent khác cùng dùng được, kèm danh sách thông tin người dùng phải khai |
| 3. Ca thử lấy từ đâu | Q-06 (độ tin cậy của hệ thống chấm): ca thử lấy từ bộ có sẵn, do người dùng cung cấp, hay AI sinh từ mô tả agent; và người dùng mô phỏng làm sai lệch kết quả bao nhiêu? | Cách tạo bộ ca và có dùng người dùng mô phỏng hay không, ghi trong `system/README.md` hoặc ADR nếu đổi cách chấm | 3 giờ | Biết tỷ lệ lỗi do người dùng mô phỏng gây ra ở ít nhất một nguồn, và chọn được cách tạo 20 đến 30 ca cho agent mẫu |
| 4. Đo khớp với người thế nào | Q-06 (độ tin cậy của hệ thống chấm): dùng tỷ lệ khớp hay Kappa, 20 đến 30 bản ghi có đủ không, ai gán nhãn, tránh vòng tròn thế nào? | Thẻ thử của thí nghiệm đo khớp | 2 giờ | Viết được thẻ thử có ngưỡng đặt trước, cỡ mẫu và cách tách phần hiệu chỉnh giám khảo khỏi phần đo |
| 5. Điểm tổng và đề xuất | Q-02 (cách đo và trọng số): hiện điểm tổng thể thế nào mà không che các cổng, và biến ca trượt thành đề xuất cải thiện ra sao? | Phần đầu báo cáo, sửa [luật kết luận](../../framework.md#luật-kết-luận) nếu cần | 2 giờ | Có cách hiện điểm tổng và đề xuất mà áp được lên các ca trượt thật của agent mẫu |

Lượt 1 và 2 đi trước vì quyết định kiến trúc khó đảo ngược.
Lượt 4 phải xong trước khi gán nhãn, vì chỉnh giám khảo theo chính nhãn dùng để đo sẽ làm số đo mất giá trị.
Lượt 5 chạy cuối vòng, khi đã có ca trượt thật để thử.

## Quyết định của vòng

Vòng này dựa trên khung hiện hành trong [framework.md](../../framework.md) và các quyết định trong [decisions/](../../decisions/README.md).
Lượt 1 và 2 viết ADR mới ở trạng thái đề xuất; ADR được duyệt ở bước rút ra, sau khi máy chấm đã chạy.
Các quyết định có thể bị kết quả đo đổi: [ADR-0018](../../decisions/adr-0018-verdict-rule.md) về luật kết luận và [ADR-0021](../../decisions/adr-0021-measurement-method.md) về cách đo.

## Việc trong vòng

Việc được xếp theo mức chưa biết, việc nhiều điều chưa biết nhất làm trước.

| Việc | Câu hỏi | Trạng thái |
| --- | --- | --- |
| Lượt 1 và 2, viết hai ADR đề xuất về kiến trúc máy chấm và định dạng đầu vào | Q-02, Q-03 | Lên dốc |
| Lượt 3, chọn cách tạo bộ ca và viết 20 đến 30 ca cho agent hoàn tiền mẫu | Q-06 | Lên dốc |
| Dựng máy chấm: chạy agent mẫu thật trên bộ ca, ghi bản ghi hành trình, chấm bằng mã và AI giám khảo, ghi file báo cáo qua `python system/report/check-report.py` | Q-02, Q-06 | Lên dốc |
| Giao diện đọc file báo cáo thật thay cho file mô phỏng, qua `npm run check-ui --prefix system` | Q-02 | Lên dốc |
| Lượt 4, viết thẻ thử của thí nghiệm đo khớp trong `experiments/` | Q-06 | Lên dốc |
| Gán nhãn người trên cùng bộ bản ghi, đo mức khớp từng tiêu chí và tỷ lệ trượt oan ở cổng, viết thẻ học | Q-06 | Lên dốc |
| Lượt 5, thêm điểm tổng và đề xuất cải thiện vào báo cáo | Q-02 | Lên dốc |
| Thí nghiệm tùy chọn chuyển từ v0.1: [người không chuyên đi hết sáu bước](../v0.1/experiments/non-expert-walkthrough.md), chạy khi rảnh, không chặn việc khác | Q-01, Q-02 | Lên dốc |

Ngoài phạm vi: agent mẫu thứ hai, đánh giá agent đã vận hành, theo dõi chất lượng theo thời gian và so hai phiên bản agent.
Phạm vi co giãn theo hạn: nếu thiếu giờ, cắt lượt 5 và thí nghiệm tùy chọn trước, giữ phần đo khớp.

## Xong khi

- Một lệnh chạy agent hoàn tiền mẫu qua bộ ca và ghi ra file báo cáo thật, qua `check-report`.
- Giao diện mở được báo cáo thật đó trên máy tính, điện thoại và ở chế độ tối.
- Thí nghiệm đo khớp có thẻ học với số đo từng tiêu chí trên ít nhất 20 bản ghi, kể cả khi kết quả không đạt.
- [answers.md](../../answers.md) có ý mới cho Q-02 và Q-06, các ADR mới đã được duyệt, và `framework.md` khớp cách chấm mới.
- `review.md` ghi các ADR đã đổi trạng thái và việc chuyển sang v0.3.
