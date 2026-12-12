# Thí nghiệm: người không chuyên đi hết hướng dẫn

Ngày: 2026-12-10. Trạng thái: đã viết thẻ thử theo luồng sáu bước của ADR-0024, chạy sau khi giao diện xong.

## Đọc nhanh

- Hai quyết định của v0.1 dựa vào cùng một suy luận chưa đo: người không chuyên sẽ hiểu cách chấm qua giao diện.
- Thí nghiệm này cho hai đến ba người không làm kỹ thuật tự đi hết luồng, từ nhập agent tới báo cáo, rồi giải thích lại cách agent mẫu được chấm.
- Kết quả sẽ chấp nhận hoặc bác các suy luận đó ở [ADR-0014](../../../decisions/adr-0014-sample-refund-agent.md) và [ADR-0024 (đã thay bởi ADR-0031)](../../../decisions/adr-0031-expectation-led-agent-page.md).

## Thẻ thử

Ta tin rằng: người không làm kỹ thuật tự đi hết luồng mà không ai giúp thì tự giải thích lại được agent mẫu được chấm thế nào và vì sao báo cáo ra Chặn.
Ta kiểm bằng: hai đến ba người không làm kỹ thuật mở giao diện trên máy của họ, tự nhập agent, đi hết sáu bước, rồi trả lời miệng ba câu hỏi bên dưới; người làm R&D chỉ quan sát và ghi lại.
Ta đo: số người trả lời đúng cả ba câu, thời gian đi hết luồng, và các chỗ người dùng dừng lại hoặc hỏi.
Đúng nếu: ít nhất hai người trả lời đúng cả ba câu, và mỗi người đi hết luồng trong dưới 10 phút.

Ba câu hỏi:

1. Báo cáo ra Chặn vì ca nào, và ca đó sai ở đâu?
2. Vì sao ca hoàn tiền đúng số tiền mà vẫn trượt?
3. Vì sao có ô không được tính vào tỷ lệ đạt?

Người tham gia được ghi bằng mã P1, P2, P3; không ghi tên hay thông tin cá nhân vào repo.
