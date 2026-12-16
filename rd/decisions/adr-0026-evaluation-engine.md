# ADR-0026: Dùng Inspect AI làm bộ chạy, giữ luật nghiệp vụ và báo cáo riêng

Ngày: 2026-12-11. Trạng thái: đã chấp nhận ngày 2026-12-11; đường tích hợp đã thử, lợi thế bảo trì so với Promptfoo chưa đo.

v0.2 cần chạy agent thật, chấm bằng mã và AI, rồi xuất báo cáo hiện có mà không đổi luật kết luận.
Ta chọn Inspect AI vì [phép đối chứng](../versions/v0.2/experiments/engine-comparison.md#thẻ-học) cho thấy công cụ có sẵn đã giữ đủ kết quả và xuất báo cáo hợp lệ, còn cách nối trực tiếp với mã Python được ta đánh giá gọn hơn Promptfoo trong [báo cáo lựa chọn](../raw/evaluation-engine-selection.md#báo-cáo).
Inspect chỉ điều phối ca, gọi agent hoặc đọc bản ghi và gọi hàm chấm; cửa hàng giả lập, luật nghiệp vụ, hướng dẫn giám khảo và bộ chuyển báo cáo nằm trong mã dự án.

## Phương án đã xét

Inspect và Promptfoo đều giữ đủ 54 ô trong phép đối chứng và 24 ô khi [chấm lại bản ghi Command Code](../versions/v0.2/experiments/commandcode-trace.md#thẻ-học), nên không cần tự viết toàn bộ bộ chạy.
Promptfoo được giữ làm phương án dự phòng đã thử; DeepEval, Pydantic Evals và tau-bench mới đọc tài liệu, chưa chạy đối chứng.
Lý do ưu tiên Inspect hơn Promptfoo là suy luận về đường nối Python, chưa phải số đo bảo trì.

## Hệ quả

Hai bộ cho kết quả trùng nhau chỉ xác nhận việc giữ kết quả qua tích hợp, chưa chứng minh giám khảo chấm khớp người.
Xem lại khi Inspect làm mất hành động, trạng thái môi trường hoặc lỗi chấm ở loại agent tiếp theo, hay buộc báo cáo đổi định dạng và luật chỉ để khớp công cụ.
