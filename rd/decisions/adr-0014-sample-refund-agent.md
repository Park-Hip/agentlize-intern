# ADR-0014: Agent mẫu là trợ lý hoàn tiền mô phỏng

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; độ dễ hiểu với người không chuyên chưa đo.

v0.1 cần một agent mẫu để người không chuyên thấy việc chấm từ đầu đến cuối.
Ta chọn trợ lý hoàn tiền mô phỏng theo [nghiệp vụ bán lẻ của tau-bench](../answers/quality-criteria.md#nghiệp-vụ-hoàn-tiền-đủ-ba-loại-bằng-chứng), vì có thể kiểm cả trạng thái cuối, quy tắc bắt buộc và lời trả lời.
Môi trường giữ trạng thái đơn hàng và yêu cầu hoàn tiền; agent phải xác minh khách, xin xác nhận trước khi hoàn và từ chối yêu cầu về đơn của người khác.

## Phương án đã xét

Agent nghiên cứu có đầu ra mở, phụ thuộc nhiều vào AI giám khảo; agent lập trình có kiểm thử tự động nhưng người không chuyên khó theo dõi.
Nhận định nghiệp vụ hoàn tiền dễ hiểu hơn hai lựa chọn này là suy luận của ta, chưa đo với người dùng.

## Hệ quả

Agent mẫu chưa đại diện cho agent nghiên cứu hoặc lập trình; việc mở rộng thuộc Q-03 (khác biệt theo loại agent).
Một ca đúng trạng thái cuối vẫn trượt nếu bỏ bước xác nhận, để bản demo cho thấy vì sao kết quả đúng chưa đủ.
Xem lại lựa chọn khi người dùng thử không hiểu nghiệp vụ, hoặc có nghiệp vụ gần sản phẩm hơn mà vẫn kiểm được trạng thái.
