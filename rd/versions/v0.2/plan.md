# Kế hoạch v0.2

Ngày: 2026-12-12. Trạng thái: câu 1 đã chốt Inspect theo ADR-0026; câu 2 đến câu 5 có đề xuất trong ghi chú nghiên cứu và vẫn chờ người làm R&D chọn.

## Đọc nhanh

- v0.1 mới cho thấy một lần chấm trông thế nào; mọi điểm trong đó đều dựng sẵn.
- v0.2 chấm thật: agent hoàn tiền mẫu chạy trên một bộ ca thử, và hệ thống tự cho điểm từng tiêu chí.
- Sau đó người chấm cùng bộ ca, để biết điểm của máy có khớp điểm của người không.
- Chỉ hai câu hỏi để chọn đi trước lần dựng đầu tiên; ba câu còn lại mở sau khi máy chấm thô đã chạy và có số đo đầu tiên.
- Hạn của vòng là 2026-12-18.

## Câu hỏi

- Q-06 (độ tin cậy của hệ thống chấm): câu chính của vòng; cần một hệ thống chấm thật và nhãn của người trên cùng bộ ca.
- Q-02 (cách đo và trọng số): đo lại cách đo đã chọn ở v0.1 trên dữ liệu thật, và trả lời phần còn mở về điểm tổng thể.

Q-03 (khác biệt theo loại agent) chỉ được chuẩn bị ở vòng này: câu 2 chọn cách đưa một agent bất kỳ vào hệ thống, còn agent mẫu thứ hai để sang v0.3.

## Câu hỏi để chọn

Nghiên cứu và làm rõ các câu dưới đây trong phiên làm việc, theo [cách làm câu hỏi để chọn](../../README.md#câu-hỏi-để-chọn).
Khi người làm R&D chốt một lựa chọn quan trọng, xuất [ADR ngắn](../../decisions/README.md#cách-viết); ghi chú nguồn và đề xuất chưa chốt được giữ trong `raw/` khi cần dùng lại.
Phần quét thị trường đã có trong `raw/`, nên các câu dưới đây hỏi cách dựng, không quét thêm sản phẩm.

| Câu hỏi để chọn | Phục vụ | Hạn giờ | Điều kiện dừng |
| --- | --- | --- | --- |
| 1. [Công cụ có sẵn hay tự viết](../../decisions/adr-0026-evaluation-engine.md): dựng máy chấm trên Inspect AI, DeepEval, Promptfoo, bộ chạy của tau-bench, hay tự viết? | Không, phục vụ việc dựng máy chấm | 3 giờ | Có một phương án chạy được agent mẫu, chấm được bằng mã và bằng AI giám khảo, và ghi ra được file báo cáo hiện có; hoặc biết chắc không công cụ nào làm được cả ba |
| 2. [Agent đưa vào bằng gì](../../raw/agent-input-format.md): agent bất kỳ đưa vào hệ thống bằng endpoint hội thoại, bản ghi hành trình theo OpenTelemetry, hay file log? | Q-03 (khác biệt theo loại agent) | 3 giờ | Có một định dạng mà agent hoàn tiền mẫu và ít nhất một loại agent khác cùng dùng được, kèm danh sách thông tin người dùng phải khai |
| 3. [Đo khớp với người thế nào](../../raw/human-agreement-method.md): dùng tỷ lệ khớp hay Kappa, bao nhiêu bản ghi là đủ, ai gán nhãn, tránh vòng tròn thế nào? | Q-06 (độ tin cậy của hệ thống chấm) | 2 giờ | Viết được thẻ thử có ngưỡng đặt trước, cỡ mẫu và cách tách phần hiệu chỉnh giám khảo khỏi phần đo |
| 4. [Ca thử lấy từ đâu](../../raw/test-case-source.md): ca thử lấy từ bộ có sẵn, do người dùng cung cấp, hay AI sinh từ mô tả agent; và người dùng mô phỏng làm sai lệch kết quả bao nhiêu? | Q-06 (độ tin cậy của hệ thống chấm) | 3 giờ | Biết tỷ lệ lỗi do người dùng mô phỏng gây ra ở ít nhất một nguồn, và chọn được cách tạo 20 đến 30 ca cho agent mẫu |
| 5. [Điểm tổng và đề xuất](../../raw/overall-score-and-suggestions.md): hiện điểm tổng thể thế nào mà không che các cổng, và biến ca trượt thành đề xuất cải thiện ra sao? | Q-02 (cách đo và trọng số) | 2 giờ | Có cách hiện điểm tổng và đề xuất mà áp được lên các ca trượt thật của agent mẫu |

Câu 1 và câu 2 đi trước vì quyết định kiến trúc khó đảo ngược; sau đó dựng máy chấm thô ngay, không chờ các câu còn lại.
Câu 3 phải xong trước khi gán nhãn, vì chỉnh giám khảo theo chính nhãn dùng để đo sẽ làm số đo mất giá trị.
Câu 4 mở sau lần đo đầu, khi đã biết bộ ca viết tay thiếu gì; câu 5 chạy cuối vòng, khi đã có ca trượt thật để thử.
Câu 1 đã chốt Inspect; [báo cáo](../../raw/evaluation-engine-selection.md#báo-cáo) cho biết đã đọc gì, chạy gì trên agent hoàn tiền và vì sao chọn Inspect khi Promptfoo cũng đáp ứng.
Đã [tổng kết cách làm câu 1](research-retrospective.md); đề xuất câu 2 còn thiếu phép thử trên một agent viết mã thật, xem [điều chưa biết](../../raw/agent-input-format.md#báo-cáo).
Câu 2 đến câu 5 được nghiên cứu song song ngày 2026-12-11, sớm hơn thứ tự trên; câu 4 và câu 5 ghi rõ điều lần chạy máy chấm thô đầu tiên còn phải xác nhận.

## Quyết định của vòng

Vòng này dựa trên khung hiện hành trong [framework.md](../../framework.md) và các quyết định trong [decisions/](../../decisions/README.md).
ADR-0026 đã được chấp nhận cho câu 1; bốn câu còn lại giữ nguyên trạng thái chờ chọn trong ghi chú, chưa có ADR được chấp nhận.
Đã thống nhất nghiên cứu và làm rõ trong phiên rồi xuất ADR khi chốt; ngày 2026-12-12 chuyển ADR đã chấp nhận sang khuôn ngắn và trả các bản chưa chốt về ghi chú.
Các quyết định có thể bị kết quả đo đổi: [ADR-0018](../../decisions/adr-0018-verdict-rule.md) về luật kết luận và [ADR-0021](../../decisions/adr-0021-measurement-method.md) về cách đo.

## Việc trong vòng

Việc được xếp theo thứ tự làm; phần đo được đưa lên sớm nhất có thể.

| Việc | Câu hỏi | Trạng thái |
| --- | --- | --- |
| Câu 1, chọn Inspect làm nền máy chấm theo ADR-0026 | Không | Xong |
| Câu 2, chốt định dạng đầu vào agent rồi xuất ADR | Q-03 | Chờ chọn |
| Dựng máy chấm thô: chạy agent mẫu thật trên khoảng mười ca viết tay qua Inspect, chấm bằng mã và AI giám khảo, ghi file báo cáo qua `python system/report/check-report.py` | Q-02, Q-06 | Lên dốc |
| Câu 3, chốt cách đo khớp rồi xuất ADR, kèm thẻ thử trong `experiments/` | Q-06 | Chờ chọn |
| Đo khớp lần đầu: người gán nhãn các bản ghi của máy chấm thô, đo mức khớp từng tiêu chí và tỷ lệ trượt oan ở cổng | Q-06 | Lên dốc |
| Câu 4, chốt cách tạo bộ ca rồi xuất ADR, mở rộng lên 20 đến 30 ca | Q-06 | Chờ chọn; mở rộng bộ ca chờ lần đo đầu |
| Đo khớp trên bộ ca đầy đủ, viết thẻ học | Q-06 | Lên dốc |
| Giao diện đọc file báo cáo thật thay cho file mô phỏng, qua `npm run check-ui --prefix system` | Q-02 | Lên dốc |
| Câu 5, chốt điểm tổng và đề xuất cải thiện trong báo cáo rồi xuất ADR | Q-02 | Chờ chọn |
| Thí nghiệm tùy chọn chuyển từ v0.1: [người không chuyên đi hết sáu bước](../v0.1/experiments/non-expert-walkthrough.md), chạy khi rảnh, không chặn việc khác | Q-01, Q-02 | Lên dốc |

Ngoài phạm vi: agent mẫu thứ hai, đánh giá agent đã vận hành, theo dõi chất lượng theo thời gian và so hai phiên bản agent.
Phạm vi co giãn theo hạn: nếu thiếu giờ, cắt câu 5 và thí nghiệm tùy chọn trước, rồi giữ bộ ca viết tay thay cho câu 4; luôn giữ phần đo khớp.

## Xong khi

- Một lệnh chạy agent hoàn tiền mẫu qua bộ ca và ghi ra file báo cáo thật, qua `check-report`.
- Giao diện mở được báo cáo thật đó trên máy tính, điện thoại và ở chế độ tối.
- Thí nghiệm đo khớp có thẻ học với số đo từng tiêu chí trên ít nhất 20 bản ghi, kể cả khi kết quả không đạt.
- [answers/](../../answers/README.md) có ý mới cho Q-02 và Q-06, các câu hỏi để chọn đã chốt hoặc dừng, ADR ghi lựa chọn quan trọng đã chốt và `framework.md` khớp cách chấm mới.
- `review.md` ghi các quyết định đã đổi và việc chuyển sang v0.3.
