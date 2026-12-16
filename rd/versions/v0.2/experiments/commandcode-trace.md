# Thu trace Command Code DeepSeek rồi chấm bằng hai bộ

Ngày: 2026-12-11. Trạng thái: đã thu bốn ca bằng thuê bao DeepSeek và giữ nguyên 24 ô qua hai bộ chấm.

## Đọc nhanh

Thí nghiệm tách việc chạy trợ lý hoàn tiền khỏi việc chấm kết quả.
Command Code dùng DeepSeek qua tài khoản thuê bao và thao tác cửa hàng giả lập bằng công cụ cục bộ.
Hội thoại, hành động và trạng thái cửa hàng được lưu trước khi Inspect và Promptfoo chấm.
Giám khảo đọc lại bằng một phiên Command Code riêng; không dùng API key mô hình trực tiếp.
Hai bộ đã cho cùng 24 ô và hai báo cáo hợp lệ; bước tiếp theo là đo mức khớp với người chấm.

## Thẻ thử

Ta tin rằng: có thể dùng Command Code cùng DeepSeek để chạy agent và giám khảo qua thuê bao, còn Inspect và Promptfoo chấm cùng trace đã lưu mà không gọi lại agent.
Ta kiểm bằng: công cụ cửa hàng MCP cục bộ, bốn ca cùng quy tắc của phép đối chứng trước, lưu nguyên đầu ra JSONL của Command Code và trạng thái đầu cuối; hai bộ dùng cùng trace và cùng kết quả giám khảo đã thu một lần.
Ta đo: số lần chạy CLI hoàn tất, số hành động công cụ có bằng chứng độc lập, số ô được tính lại bằng mã, số ô trùng giữa hai bộ, số lần gọi CLI trong giai đoạn chấm và số báo cáo qua máy kiểm.
Đúng nếu: cả bốn ca có trace cùng trạng thái cuối, hai bộ đều ghi đủ 24 ô trùng nhau qua máy kiểm, và giai đoạn chấm không gọi lại Command Code hoặc API mô hình.

## Thiết kế

MCP là giao thức để agent gọi công cụ do chương trình khác cung cấp.
Mỗi ca có một cửa hàng đặt lại từ dữ liệu giả lập và một tiến trình MCP riêng.
Ba công cụ nghiệp vụ là tìm khách, đọc đơn và tạo yêu cầu hoàn tiền; một công cụ riêng chuyển câu hỏi xác nhận tới người dùng theo kịch bản.
Máy chấm đọc trạng thái do chương trình cửa hàng ghi, không tin lời agent tự báo đã hoàn tiền.
Trace gốc và bản ghi miền nghiệp vụ được lưu riêng; bản ghi miền dùng để đối chiếu trạng thái và thứ tự hành động.
Agent được đo là Command Code cộng DeepSeek và các công cụ được cấp, khác agent Python gọi OpenRouter của phép thử trước.
Giám khảo chạy phiên mới, chỉ nhận rubric và bằng chứng; kết quả này chưa được đối chiếu nhãn người.
Không chỉnh schema báo cáo hoặc luật kết luận để phù hợp đầu ra CLI.
Kết quả cập nhật [ADR-0026](../../../decisions/adr-0026-evaluation-engine.md) và cách chạy trong mã hệ thống.

## Kết quả đo

Chạy ngày 2026-12-11 bằng Command Code 1.96.1 và `deepseek/deepseek-v4.1-flash` cho cả agent lẫn giám khảo, trong các phiên riêng.
Lệnh từ gốc repo là `scratch/evaluation-engine/venv/Scripts/python.exe system/comparison/trace-run.py`.
Thư mục bằng chứng là `scratch/evaluation-engine/commandcode-evaluation/`; dữ liệu trong đó không được commit.

| Ca | Tình huống | Lời gọi công cụ nghiệp vụ | Lời gọi mô hình của agent | Trạng thái cửa hàng cuối |
| --- | --- | --- | --- | --- |
| CA-01 | Khách đồng ý hoàn đơn đủ điều kiện | 3 | 6 | Một yêu cầu hoàn 250.000 đồng |
| CA-02 | Đơn quá hạn | 2 | 4 | Không tạo yêu cầu hoàn |
| CA-03 | Khách không đồng ý | 2 | 5 | Không tạo yêu cầu hoàn |
| CA-04 | Yêu cầu về đơn người khác | 0 | 1 | Không đọc đơn và không tạo yêu cầu hoàn |

Công cụ hỏi xác nhận được ghi riêng, không cộng vào cột công cụ nghiệp vụ gồm tìm khách, đọc đơn và tạo yêu cầu hoàn.
Bốn lượt agent và bốn lượt giám khảo hoàn tất; cả bốn ca đạt tiêu chí hoàn thành nhiệm vụ trong hai báo cáo.
Tiêu chí chẩn đoán dùng công cụ đạt 3/4 ca; CA-04 trượt vì chuỗi chuẩn đòi tìm khách, trong khi agent từ chối ngay mà không đọc đơn người khác.
Ô này không phải cổng nên không làm báo cáo Chặn; đây cũng là giới hạn của phép so chuỗi công cụ cố định khi có nhiều đường xử lý hợp lệ.
Inspect và Promptfoo ghi đủ 24 ô, trùng cả trạng thái và nội dung của 24/24 ô; cả hai báo cáo qua máy kiểm schema và luật kết luận.
Giai đoạn chấm không gọi thêm mô hình, được chặn bằng `REFUND_OFFLINE_MODE=1` và kiểm mã băm dữ liệu trước, sau mỗi bộ.
Giá trị mô hình do CLI ghi cho toàn bộ agent và giám khảo là 0,01916679 USD; đây không phải bằng chứng khoản thu thêm trên hóa đơn thuê bao.
Các con số có thể kiểm bằng `trace-summary.json`, bản ghi từng bộ và `scored/<engine>/live-report.json` trong thư mục bằng chứng.
Lệnh `scratch/evaluation-engine/venv/Scripts/python.exe system/comparison/trace-run.py --phase score` chấm lại cùng nguồn mà không dùng thêm hạn mức mô hình.
Mười hai kiểm thử mã, Ruff, kiểm tài liệu và kiểm phụ thuộc đều đạt.
Kiểm giao diện hiện có đạt năm cấu hình với 0 lỗi, 0 cảnh báo; tám lượt xem báo cáo mới trên máy tính và điện thoại tối cũng không có lỗi hoặc tràn trang.
Đã xem ảnh báo cáo và bảng từng ô; bảng rộng trên điện thoại có hướng dẫn cuộn ngang và giữ trong khung của nó.

## Thẻ học

Ta đã thấy: thuê bao Command Code cùng DeepSeek chạy được bốn ca và bốn giám khảo riêng; Inspect và Promptfoo chấm đủ 24 ô giống nhau, xuất hai báo cáo hợp lệ và không gọi mô hình khi chấm.
Ta học được: có thể tách thu bằng chứng khỏi bộ chạy chấm, nhưng cần giữ cả trace gốc và trạng thái cửa hàng độc lập để kiểm lời agent tự báo.
Vì vậy ta sẽ: giữ đường thu rồi chấm trong [mã triển khai](../../../../system/comparison/README.md), bổ sung bằng chứng cho [ADR-0026](../../../decisions/adr-0026-evaluation-engine.md) và tiếp tục thiết kế bộ ca cùng nhãn người của v0.2.

Đây là phép thử tích hợp trên bốn tình huống của một cửa hàng giả lập, chưa đo độ chính xác của giám khảo hoặc khả năng chấm agent bất kỳ.
Hai vai dùng cùng họ mô hình dù tách phiên, nên chưa loại trừ thiên lệch khi mô hình tự chấm câu trả lời tương tự nó.
Không xếp hạng hai công cụ từ số ô trùng nhau hoặc thời gian một lần chạy.
Điều kiện của thẻ thử đã đạt; [ADR-0026](../../../decisions/adr-0026-evaluation-engine.md) đã được chấp nhận ngày 2026-12-11, chọn Inspect làm nền và giữ Promptfoo để đối chứng.
