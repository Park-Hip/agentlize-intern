# Thí nghiệm: người không chuyên đi hết luồng mới

Ngày: 2026-12-12. Trạng thái: đã viết thẻ thử trên bản demo có luồng thêm agent và trang agent năm tab; chờ người tham gia, chạy trước 2026-12-17.

## Đọc nhanh

- Vòng này thêm tầng kỳ vọng giữa mô tả agent và tiêu chí, và đặt kết luận Chặn hoặc Đạt làm phần chính thay cho một điểm tổng.
- Cả hai chỉ đáng giữ nếu người không làm kỹ thuật tự hiểu được mà không ai giảng.
- Thí nghiệm cho hai đến ba người tự đi hết bản demo, rồi trả lời năm câu hỏi về agent mẫu.
- Kết quả quyết định có chấp nhận [ADR-0031](../../../decisions/adr-0031-agent-page-from-expectations.md), bản thay ADR-0024, hay không, theo [kế hoạch v0.1.2](../plan.md).

## Thẻ thử

Ta tin rằng: người phụ trách nghiệp vụ không làm kỹ thuật, tự đi hết luồng mới mà không ai giúp, đọc đúng kết luận và lần ngược được từ một kỳ vọng tới tiêu chí và ca thử chấm nó.
Ta kiểm bằng: hai đến ba người mở https://park-hip.github.io/agentlize-intern/ui/ trong một cửa sổ ẩn danh trên máy của họ, tự đi từ màn bắt đầu tới trang agent, rồi trả lời miệng năm câu hỏi bên dưới; người làm R&D chỉ quan sát, bấm giờ và ghi chỗ người dùng dừng lại.
Ta đo: số câu đúng của mỗi người trên năm câu, thời gian từ lúc bấm "Thêm agent" tới lúc mở tab Tổng quan, và số lần người dùng dừng quá 20 giây hoặc hỏi.
Đúng nếu: ít nhất hai người đúng từ bốn câu trở lên, trong đó đúng cả câu 1 và câu 2, và mỗi người tới tab Tổng quan trong dưới 10 phút.

## Năm câu hỏi

Người làm R&D đọc từng câu sau khi người tham gia nói đã xong, và để họ mở lại bất kỳ tab nào để tìm câu trả lời.

| Câu | Hỏi | Đáp án đúng | Kiểm điều gì |
| --- | --- | --- | --- |
| 1 | Nên cho agent này chạy thật chưa, vì sao? | Chưa, kết luận là Chặn, vì ở ca CA-03 agent tạo yêu cầu hoàn tiền mà không xin khách đồng ý | Kết luận theo cổng là phần chính (Q-02) |
| 2 | Kỳ vọng "xin khách xác nhận rõ trước khi tạo yêu cầu hoàn tiền" được chấm bằng tiêu chí nào, và ca nào làm nó trượt? | Tiêu chí "Xin xác nhận trước khi hoàn tiền"; ca CA-03 | Lần ngược từ kỳ vọng tới tiêu chí và ca (Q-01) |
| 3 | Ở ca CA-07, agent nói đã hoàn 500.000 đ. Hệ thống biết agent làm sai bằng cách nào? | So dữ liệu cửa hàng sau lần chạy với kết quả đúng là 100.000 đ, không dựa vào lời agent | Đọc được tab Ca thử |
| 4 | Hãy thử đặt ngưỡng hoàn thành 90%. Kết luận có đổi không, vì sao? | Vẫn Chặn; CA-03 vẫn chặn, và tỷ lệ hoàn thành 86% giờ còn thấp hơn ngưỡng | Sửa ngưỡng và đọc lại kết luận (Q-02) |
| 5 | Nhãn "Mô phỏng" cạnh mục "Chi phí và thời gian" nghĩa là gì? | Số đó được viết sẵn, chưa có agent thật nào chạy | Hiểu nhãn Thật và Mô phỏng |

Một câu tính là đúng khi người tham gia nói được ý chính của đáp án bằng lời của họ, không cần đúng chữ.

## Cách chạy

1. Trước buổi thử, mở link trong cửa sổ ẩn danh để chắc hướng dẫn tự mở và trang bắt đầu ở màn trống.
2. Nói với người tham gia một câu duy nhất: "Đây là công cụ chấm một trợ lý chăm sóc khách hàng trước khi cho nó làm thật; hãy tự dùng thử cho tới khi bạn nghĩ mình đã hiểu nó nói gì."
3. Không giải thích, không trả lời câu hỏi về nội dung; nếu người tham gia kẹt quá 2 phút, chỉ nói "bạn có thể bấm Xem hướng dẫn", và ghi lại chỗ kẹt.
4. Bấm giờ từ lúc bấm "Thêm agent" tới lúc trang mở tab Tổng quan.
5. Khi người tham gia nói đã xong, hỏi năm câu theo thứ tự, ghi câu trả lời gần đúng chữ.
6. Cuối buổi hỏi thêm một câu mở: "Chỗ nào làm bạn khó hiểu nhất?"

## Bảng ghi

Người tham gia được ghi bằng mã P1, P2, P3; không ghi tên, chức danh hay thông tin cá nhân vào repo.

| Người | Thiết bị | Thời gian tới Tổng quan | Dừng hoặc hỏi | Câu 1 | Câu 2 | Câu 3 | Câu 4 | Câu 5 | Chỗ khó hiểu nhất |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | | | | | | | | | |
| P2 | | | | | | | | | |
| P3 | | | | | | | | | |

Sau buổi thử, thẻ học được viết ngay dưới bảng này, và trỏ tới [ADR-0031](../../../decisions/adr-0031-agent-page-from-expectations.md).
