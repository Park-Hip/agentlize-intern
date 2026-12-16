# Tổng kết v0.1

Ngày: 2026-12-11. Trạng thái: vòng đã xong phần dựng trước hạn 2026-12-17; thí nghiệm với người không chuyên chưa chạy và chuyển sang v0.2.

## Đọc nhanh

- v0.1 cần cho người không chuyên thấy một agent mẫu được chấm từ đầu đến cuối, và đã làm được bằng một giao diện bấm được sáu bước.
- Người dùng tự mô tả agent, xem đề xuất cách chấm, chạy chấm rồi đọc báo cáo, nhưng mọi kết quả đều dựng sẵn từ dữ liệu mô phỏng.
- Trong vòng, cách trình bày đổi từ năm màn hình xem kết quả dựng sẵn sang một lần chấm người dùng tự đi, như trong sản phẩm thật.
- Vòng chưa đo gì trên người dùng, nên các quyết định về tiêu chí và cách chấm vẫn dựa vào nguồn đọc được và suy luận của ta.
- Vòng sau cần một hệ thống chấm thật và người chấm, để biết điểm máy có khớp điểm người không.

## Quyết định đã đổi

Mười hai quyết định đều mới trong vòng này; bảng ghi trạng thái cuối của từng cái.
Ba ADR đã xóa không còn file; nội dung cũ xem trong lịch sử git, theo [bảng "Đã xóa"](../../decisions/README.md#đã-xóa).

| ADR | Từ | Sang | Vì sao |
| --- | --- | --- | --- |
| [ADR-0014](../../decisions/adr-0014-sample-refund-agent.md) | Mới | Đã chấp nhận | Nghiệp vụ hoàn tiền có quy tắc từ tau-bench; độ dễ hiểu với người không chuyên chưa đo |
| [ADR-0015](../../decisions/adr-0015-criteria-and-roles.md) | Mới | Đã chấp nhận | Mười nhóm tiêu chí trong năm lớp, kết quả và ràng buộc quyết định đạt |
| ADR-0016 | Đã chấp nhận | Bị thay bởi ADR-0024, rồi xóa | Xem bản dựng thì người xem cần tự mô tả agent và thấy đề xuất như sản phẩm thật, không chỉ đọc kết quả dựng sẵn |
| [ADR-0017](../../decisions/adr-0017-cell-states.md) | Mới | Đã chấp nhận | Năm trạng thái của một ô, theo cách Foundry, Galtea và Anthropic xử lý ô không chấm được |
| [ADR-0018](../../decisions/adr-0018-verdict-rule.md) | Mới | Đã chấp nhận | Kết luận theo cổng; ngưỡng một ca chưa đo, xem lại ở Q-06 |
| ADR-0019 | Đã chấp nhận | Bị thay bởi ADR-0024, rồi xóa | Gộp vào luồng mới; hướng dẫn mười bước được giữ nhưng chỉ mở khi người dùng bấm |
| [ADR-0020](../../decisions/adr-0020-simulated-report-file.md) | Mới | Đã chấp nhận | Quyết định kỹ thuật; file báo cáo qua máy kiểm |
| [ADR-0021](../../decisions/adr-0021-measurement-method.md) | Mới | Đã chấp nhận | Mã khi kiểm được, AI khi câu trả lời mở, người để hiệu chỉnh; mức khớp của AI giám khảo đo ở Q-06 |
| ADR-0022 | Mới | Đã chấp nhận, rồi xóa | Lựa chọn kỹ thuật dễ đảo ngược; nay là một dòng trong `system/README.md` |
| [ADR-0023](../../decisions/adr-0023-sample-agent-criteria.md) | Mới | Đã chấp nhận | Ba cổng theo tau-bench; việc loại ba nhóm là suy luận chưa đo |
| [ADR-0024 (đã thay bởi ADR-0031)](../../decisions/adr-0031-expectation-led-agent-page.md) | Mới | Đã chấp nhận | Thay ADR-0016 và ADR-0019; độ dễ hiểu so với cách cũ chưa đo |
| [ADR-0025](../../decisions/adr-0025-answers-before-process.md) | Mới | Đã chấp nhận | Câu trả lời trước quy trình; chỉ ghi ADR cho quyết định lớn; dễ đọc hơn hay không chưa đo |

Không quyết định nào được chấp nhận nhờ số đo của ta, vì vòng không chạy thí nghiệm.
Nhiều quyết định có kết luận còn dựa vào suy luận, như cột "Căn cứ yếu nhất" của [danh mục quyết định](../../decisions/README.md#danh-mục) cho thấy.

## Đã làm và đã đo

Không có thí nghiệm: [người không chuyên đi hết sáu bước](experiments/non-expert-walkthrough.md) mới có thẻ thử, chưa chạy.

Phần đã dựng, với lệnh kiểm chạy lại được ngày 2026-12-11:

| Phần | Kết quả | Lệnh kiểm |
| --- | --- | --- |
| Hợp đồng file báo cáo và báo cáo mô phỏng bảy ca | 1 báo cáo, 0 lỗi; kết luận Chặn khớp luật của ADR-0018 | `python system/report/check-report.py` |
| Giao diện sáu bước, màn hình chờ, hướng dẫn mười bước | 5 cấu hình máy, điện thoại và chế độ tối; 0 lỗi, 0 cảnh báo | `npm run check-ui --prefix system` |
| Tài liệu của vòng R&D | 0 lỗi | `python tools/check-docs.py` |

Cách mở giao diện nằm ở [system/README.md](../../../system/README.md#mở-giao-diện).

Điều học được không cần số đo:

- Xem bản dựng đầu tiên mới thấy năm màn chỉ cho đọc kết quả dựng sẵn, trong khi người xem cần tự nhập agent; hai quyết định bị thay ngay trong ngày được chấp nhận.
- File báo cáo là ranh giới giữa phần chấm và phần hiển thị, nên khi giao diện đổi cả luồng ở #271, file báo cáo mẫu không phải sửa dòng nào.

## Chuyển sang vòng sau

- Thí nghiệm với người không chuyên: chạy đầu v0.2, trước khi dựng thêm màn mới, vì nó kiểm suy luận của ADR-0014 và ADR-0024.
- Q-06 (độ tin cậy của hệ thống chấm): cần hệ thống chấm thật chạy trên agent mẫu và người chấm cùng bộ ca, như kế hoạch v0.1 đã chuyển.
- Q-03 (khác biệt theo loại agent): cần thêm ít nhất một agent mẫu thứ hai.
- Khi có máy chấm thật, đề xuất cách chấm phải sinh từ mô tả người dùng nhập, theo điều kiện xem lại của ADR-0024; trang tĩnh cũng cần xem lại nếu giao diện đọc dữ liệu sống thay vì file.

## Sửa vòng R&D

- Dòng trạng thái của các file lối vào chép số đếm từ bảng, nên đã cũ ngay trong vòng: `rd/README.md` còn ghi tám quyết định đề xuất.
  Đã sửa các dòng đó và thêm luật vào [README](../../README.md#lối-vào): dòng trạng thái nói vòng đang ở đâu, không chép số đếm đã có trong bảng.
- Hai quyết định về luồng giao diện được chấp nhận trước khi có bản bấm được, rồi bị thay khi dựng.
  Đã thêm luật vào [README](../../README.md#câu-hỏi-để-chọn): quyết định về cách người dùng đi qua giao diện chỉ được chấp nhận sau khi có bản bấm được, dù thô.
- Danh sách việc con của issue #268 chép lại kế hoạch rồi lệch với nó: vẫn ghi năm màn và bỏ trống các việc đã xong.
  Đã thêm luật vào [README](../../README.md#lối-vào) và sửa mẫu issue tính năng: trạng thái việc chỉ ghi trong `plan.md`, issue của vòng link tới đó.
- Milestone của tuần hết hạn trước hạn của vòng, nên issue nằm sai tuần.
  Đã thêm luật vào `AGENTS.md`: issue của một vòng lấy milestone của tuần chứa hạn vòng.
- Khung đánh giá không có chỗ nào đọc trọn: danh sách mười nhóm và cách đo nằm trong bảng tổng hợp ở `raw/`, còn ADR chỉ giữ từng mảnh.
  Đã thêm [framework.md](../../framework.md) làm khung hiện hành, theo [ADR-0025](../../decisions/adr-0025-answers-before-process.md).
- Từ một câu hỏi, người đọc phải đi qua khoảng sáu file để ghép câu trả lời, và bốn câu hỏi không có đường đọc nào.
  Đã thay `insights.md` bằng `answers.md`, nay là [answers/](../../answers/README.md): mỗi câu hỏi có trả lời, đã tìm hiểu gì, các ý rút ra kèm nguồn và còn mở gì; `questions.md` có câu trả lời hiện tại trong một câu.
- Một ý được viết ba lần, và cột độ tin của nhận định gần như luôn là "vừa".
  Nhận định thành các ý của câu trả lời, bỏ mã, bảng danh mục và cột độ tin; ADR chỉ link tới ý.
- Ba trên mười một ADR là lựa chọn giao diện hoặc kỹ thuật dễ đảo ngược.
  Chỉ quyết định đổi cách chấm hoặc khó đảo ngược mới là ADR; ADR-0016, ADR-0019 và ADR-0022 đã được xóa.
- Phần lớn nguồn của các lượt quét rộng không được dùng tới, còn lượt theo câu hỏi dùng gần hết.
  Nghiên cứu chỉ mở theo một câu hỏi, với hạn giờ ghi trước khi làm; `check-docs` in dòng `R&D funnel` để thấy bao nhiêu phát hiện đi vào câu trả lời.
