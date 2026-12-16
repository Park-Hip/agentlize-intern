# Q-04 (trước và sau khi vận hành)

Ngày: 2026-12-11. Trạng thái: hướng sơ bộ; chưa có lượt nghiên cứu riêng, các ý dưới đây gom từ các lượt quét rộng.

## Đọc nhanh

Trả lời: trước khi ra mắt, agent được chấm trên bộ ca cố định trong môi trường giả lập có đáp án, để làm cổng phát hành.
Khi đã vận hành, agent được chấm trên bản ghi thật được lấy mẫu, chủ yếu bằng giám khảo đã hiệu chỉnh, và lỗi thật được biến thành ca thử mới.
Theo suy luận của ta, khác biệt chính là dữ liệu vận hành thường không có đáp án chuẩn, nên phần chấm bằng mã giảm.

Còn mở: chưa có nhật ký vận hành, thật hoặc mô phỏng; chưa biết tỷ lệ lấy mẫu nào là đủ; dự kiến ở v0.3.

## Trước ra mắt dùng bộ ca cố định, khi vận hành dùng bản ghi thật

**Trước khi ra mắt, agent được chấm trên bộ ca cố định để quyết định phát hành; khi vận hành, agent được chấm trên bản ghi thật được lấy mẫu.**

- LangSmith tổ chức đánh giá trước triển khai trên bộ ca thử và đánh giá khi vận hành trên các lượt chạy thực tế ([LangSmith](../raw/agent-evaluation-market.md#khái-niệm-đánh-giá-của-langsmith)).
- Langfuse chấm cả dữ liệu vận hành lẫn thí nghiệm chạy trong kiểm tra tự động trước khi phát hành ([Langfuse](../raw/agent-evaluation-market.md#quy-trình-đánh-giá-của-langfuse)).
- Cổng phát hành của Amazon dùng công cụ giả lập từ dữ liệu chuẩn đóng băng ([Amazon](../raw/agenteval-amazon-evaluation.md#a2---ca-triển-khai-nội-bộ-aws-field-sales)).
- Dịch vụ của AWS chấm trực tuyến theo tỷ lệ lấy mẫu từ 0,01% đến 100%, mặc định 10% ([AWS](../raw/agenteval-amazon-evaluation.md#a5---cấu-hình-đánh-giá-trực-tuyến)).

## Lỗi thật trở thành ca thử mới

**Sau khi ra mắt, dữ liệu vận hành là nguồn ca thử chính: lỗi tìm được trong bản ghi thật được biến thành ca thử chạy lại được.**

- NeoEval gom 67 lỗi của agent trong một tuần thành 16 bài thử, rồi đo độ phủ trên 51 lỗi của hai tuần trước và bắt được 82% ([NeoEval](../raw/agent-evaluation-new-products.md#neosigma-neoeval)).
- Hội thoại thật bị gắn cờ trong Intercom được đưa ngược thành ca mô phỏng mới ([Intercom](../raw/agent-evaluation-new-products.md#intercom-fin-evals-và-releases)).
- Bản ghi vận hành đã chấm trong Braintrust có thể trở thành dữ liệu kiểm thử ([Braintrust](../raw/agent-evaluation-market.md#chấm-dữ-liệu-vận-hành-của-braintrust)).
- Judgment Labs tìm lỗi lặp lại trong dữ liệu vận hành rồi biến thành bài thử và cảnh báo ([Judgment Labs](../raw/agent-evaluation-new-products.md#judgment-labs)).

## Khi vận hành, giám khảo đã hiệu chỉnh chấm toàn bộ lưu lượng

**Khi vận hành, người chỉ đọc lại một phần nhỏ; giám khảo đã hiệu chỉnh theo người mới chấm được toàn bộ lưu lượng.**

- Crux hiệu chỉnh phép chấm theo phán đoán của chuyên gia, rồi dùng nó theo dõi toàn bộ lưu lượng thay vì vài phần trăm được người đọc lại ([Crux](../raw/agent-evaluation-new-products.md#crux-labs)).
- Monitors của Intercom chấm mọi hội thoại thật ([Intercom](../raw/agent-evaluation-new-products.md#intercom-fin-evals-và-releases)).
- Langfuse có hàng đợi để chuyên gia chấm bản ghi và dùng nhãn đó đối chiếu AI giám khảo ([Langfuse](../raw/agent-evaluation-market.md#đánh-giá-thủ-công-của-langfuse)).

## Đã tìm hiểu

Đã tìm hiểu: [lượt thị trường](../raw/agent-evaluation-market.md), [lượt sản phẩm mới](../raw/agent-evaluation-new-products.md), [lượt AgentEval và Amazon](../raw/agenteval-amazon-evaluation.md).

Trong khung: chưa vào khung.
