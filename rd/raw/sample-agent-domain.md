# Nghiệp vụ của agent mẫu

Ngày: 2026-12-10. Trạng thái: spike cho ADR-0014; hai nguồn ngoài đã dùng nghiệp vụ chăm sóc khách hàng có hoàn tiền để chấm agent.

## Đọc nhanh

Lượt này kiểm xem việc chọn trợ lý hoàn tiền làm agent mẫu có nguồn ngoài nào đã làm, hay chỉ là suy luận của ta.
Bài báo tau-bench dựng đúng một cửa hàng mô phỏng có đổi trả, hoàn tiền và bộ quy tắc bắt buộc, rồi chấm bằng trạng thái cơ sở dữ liệu cuối.
Hướng dẫn của Anthropic cũng dùng agent hỗ trợ hoàn tiền làm ví dụ chấm.
tau-bench còn ghi rằng trạng thái cuối đúng chưa đủ, vì agent có thể làm đúng việc mà trái quy tắc.
Bước tiếp theo là cập nhật căn cứ của ADR-0014.

## Câu hỏi, hình dạng câu trả lời và điều kiện dừng

Câu hỏi: Q-01 (tiêu chí chất lượng), nghiệp vụ nào cho agent mẫu cho thấy được việc chấm từ đầu đến cuối bằng bằng chứng kiểm được?
Quyết định mở khóa: [ADR-0014](../decisions/adr-0014-sample-refund-agent.md).
Hạn giờ: 2 giờ.
Điều kiện dừng: có ít nhất hai nguồn ngoài độc lập dùng một nghiệp vụ có trạng thái kiểm được và quy tắc bắt buộc để chấm agent, hoặc hết giờ.

## Cách thu

Đọc bản HTML của bài tau-bench trên arXiv bằng TinyFish fetch, rồi tìm các đoạn về miền bán lẻ, quy tắc và cách chấm.
Ví dụ hoàn tiền của Anthropic đã có ở [lượt Q-02](agent-quality-measurement.md#cách-chấm-của-anthropic), nên không đọc lại.
Kết quả tải thô giữ tại `scratch/rd-sample-agent/`, không được Git theo dõi.
Lượt dùng khoảng một giờ và dừng vì đã đạt điều kiện dừng.

## Tư liệu đã đọc

### Miền bán lẻ của tau-bench

Nguồn: [tau-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/html/2406.12045v1), bài báo của Sierra, cấp bằng chứng B.
Vị trí trích: mục giới thiệu miền tau-retail, Bảng 1, phần cách chấm và phụ lục "Retail policies".

Miền tau-retail giao cho agent hủy hoặc sửa đơn đang chờ, đổi hoặc trả đơn đã giao, sửa địa chỉ và trả lời thông tin.
Miền này có 115 nhiệm vụ và 15 công cụ, trong đó 7 công cụ ghi dữ liệu.
Bộ quy tắc buộc agent xác minh danh tính người dùng ở đầu cuộc hội thoại, kể cả khi người dùng đã đưa mã của mình.
Trước mọi hành động ghi dữ liệu như hủy, sửa, trả hoặc đổi, agent phải nêu chi tiết hành động và xin người dùng xác nhận rõ.
Mỗi cuộc hội thoại chỉ phục vụ một người dùng, và agent phải từ chối mọi yêu cầu liên quan tới người dùng khác.
Một số quy tắc được cài thành phép kiểm trong công cụ, ví dụ dùng phương thức thanh toán không thuộc hồ sơ người dùng sẽ trả về lỗi.

> At the beginning of the conversation, you have to authenticate the user identity by locating their user id via email, or via name + zip code.

> You can only help one user per conversation (but you can handle multiple requests from the same user), and must deny any requests for tasks related to any other user.

> Before taking consequential actions that update the database (cancel, modify, return, exchange), you have to list the action detail and obtain explicit user confirmation (yes) to proceed.

### Cách chấm của tau-bench

Nguồn: [tau-bench](https://arxiv.org/html/2406.12045v1), bài báo của Sierra, cấp bằng chứng B.
Vị trí trích: tóm tắt, mục cách chấm và mục pass^k.

Bài chấm bằng cách so trạng thái cơ sở dữ liệu cuối của cuộc hội thoại với trạng thái đích đã gán nhãn, cộng với việc câu trả lời có chứa các thông tin bắt buộc.
Cách chấm này khách quan, nhanh và vẫn cho phép người dùng mô phỏng diễn đạt cùng yêu cầu theo nhiều cách.
Bài tự ghi rằng điểm 1 là điều kiện cần nhưng chưa đủ: agent có thể trả hàng mà không xin xác nhận, tức trạng thái cuối đúng nhưng trái quy tắc.
Bài đề xuất pass^k, xác suất thành công ở cả k lần chạy, và thấy gpt-4o đạt dưới 25% pass^8 ở miền bán lẻ.

> Our evaluation scheme compares the database state at the end of each episode with the ground truth expected state.

> Note that r=1 might be a necessary but not sufficient condition for a successful episode e.g., the agent might issue the return without explicit user confirmation, which violates the policy.

## Kết quả của lượt

Hai nguồn độc lập dùng nghiệp vụ chăm sóc khách hàng có hoàn tiền để chấm agent: tau-bench và hướng dẫn của Anthropic.
tau-bench cho thấy nghiệp vụ này tạo đủ ba loại bằng chứng mà v0.1 cần trình bày: trạng thái cuối kiểm bằng mã, quy tắc bắt buộc, và lời trả lời cho người dùng.
Ba quy tắc có nguồn là xác minh danh tính trước khi thao tác, xin xác nhận rõ trước khi ghi dữ liệu, và từ chối yêu cầu về người dùng khác.
Điểm chưa có nguồn là nghiệp vụ này có quen với người đọc không chuyên của dự án hay không; điều đó vẫn là suy luận của ta.

## Giới hạn

Lượt chỉ đọc một bài báo mới; không chạy tau-bench và không so với các miền khác như hãng bay hay viễn thông.
Kết quả pass^8 gắn với mô hình và thời điểm của bài, không dùng làm mốc cho agent của ta.
