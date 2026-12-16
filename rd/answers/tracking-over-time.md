# Q-05 (theo dõi theo thời gian)

Ngày: 2026-12-11. Trạng thái: hướng sơ bộ; chưa có lượt nghiên cứu riêng, các ý dưới đây gom từ các lượt quét rộng.

## Đọc nhanh

Trả lời: theo dõi bằng hai bộ thử tách nhau, một bộ đo tiến bộ và một bộ giữ gần 100% để phát hiện tệ đi, rồi so mỗi lần chấm với các mốc và cảnh báo khi vượt ngưỡng.
Phiên bản của giám khảo phải được ghi cùng mỗi điểm, vì đổi giám khảo cũng làm đổi kết luận.

Còn mở: chưa có hai phiên bản agent để so; ngưỡng cảnh báo là lựa chọn của sản phẩm; dự kiến sau Q-04.

## Tách bộ năng lực và bộ hồi quy

**Bộ thử năng lực đo tiến bộ, còn bộ thử hồi quy giữ tỷ lệ đạt gần 100% để phát hiện agent tệ đi.**

- Anthropic tách bộ thử năng lực, bắt đầu ở tỷ lệ đạt thấp, khỏi bộ thử hồi quy giữ gần 100% ([Anthropic](../raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Langfuse cho đặt ngưỡng để phát hiện chất lượng suy giảm sau khi sửa ([Langfuse](../raw/agent-evaluation-market.md#quy-trình-đánh-giá-của-langfuse)).

## So với các mốc và cảnh báo khi vượt ngưỡng

**Mỗi lần chấm được so với lần trước, với mốc lúc vận hành và với tỷ lệ ca dưới ngưỡng; cấu hình cảnh báo là của từng sản phẩm.**

- Bước theo dõi suy giảm của Amazon so điểm với lần trước, mốc vận hành và tỷ lệ ca dưới ngưỡng, với 15 ca gác lỗi, cửa sổ 30 phút và ba lần vi phạm liên tiếp; các giá trị này không phải ngưỡng chung ([Amazon](../raw/agenteval-amazon-evaluation.md#a2---ca-triển-khai-nội-bộ-aws-field-sales)).
- AWS ghi rằng cần lưu phiên bản bộ chấm khi so theo thời gian ([AWS](../raw/agenteval-amazon-evaluation.md#a5---cấu-hình-đánh-giá-trực-tuyến)).
- Braintrust dùng kết quả chấm bản ghi vận hành để theo dõi chất lượng ([Braintrust](../raw/agent-evaluation-market.md#chấm-dữ-liệu-vận-hành-của-braintrust)).

Vì sao phải ghi phiên bản giám khảo: xem [đổi giám khảo làm đổi kết luận](grader-reliability.md#đổi-giám-khảo-làm-đổi-kết-luận) ở Q-06.

## Đã tìm hiểu

Đã tìm hiểu: [lượt cách đo và gộp kết quả](../raw/agent-quality-measurement.md), [lượt AgentEval và Amazon](../raw/agenteval-amazon-evaluation.md), [lượt thị trường](../raw/agent-evaluation-market.md).

Trong khung: chưa vào khung.
