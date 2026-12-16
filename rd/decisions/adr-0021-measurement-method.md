# ADR-0021: Chọn cách đo của từng tiêu chí theo bằng chứng

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; mức khớp giữa AI giám khảo và người chưa đo.

Mỗi tiêu chí cần cách đo cụ thể trước khi hệ thống có thể chấm được.
Ta ưu tiên mã khi kiểm được, AI giám khảo khi câu trả lời mở và người chấm để hiệu chỉnh AI, theo [bằng chứng về cách đo và sai lệch giám khảo](../answers/measurement-and-weighting.md#mã-khi-kiểm-được-ai-khi-câu-trả-lời-mở-người-để-hiệu-chỉnh).
Mỗi tiêu chí ghi cách đo, thang và quy tắc đạt; tiêu chí dùng AI ghi tên giám khảo, chấm riêng từng chiều và được trả lời chưa biết khi thiếu thông tin, theo [hướng dẫn Anthropic](../raw/agent-quality-measurement.md#cách-chấm-của-anthropic).

## Phương án đã xét

Dùng AI cho mọi tiêu chí đưa sai lệch vào cả phần kiểm được bằng mã; chỉ dùng mã lại không chấm được câu trả lời mở.
Phối hợp ba cách giữ phép đo kiểm chứng được ở nơi có thể, và dành người chấm để đo mức khớp của AI.

## Hệ quả

Bảng cách đo hiện hành nằm trong [khung đánh giá](../framework.md#mười-nhóm-tiêu-chí) và được hiện ở màn đề xuất cách chấm.
Q-06 (độ tin cậy của hệ thống chấm) phải đo mức khớp với người; xem lại tiêu chí khi mức khớp thấp hoặc tìm được cách kiểm bằng mã.
