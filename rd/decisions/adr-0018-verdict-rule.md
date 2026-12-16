# ADR-0018: Kết luận theo cổng, không có trọng số mặc định

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; ngưỡng một ca trượt chưa đo, xem lại ở Q-06.

Báo cáo cần trả lời Đạt hoặc Chặn mà không để điểm cao ở tiêu chí phụ che lỗi bắt buộc.
Ta chặn khi có ít nhất một ca trượt cổng tuân thủ hoặc an toàn, hoặc tỷ lệ hoàn thành dưới ngưỡng người dùng đặt, vì [cổng không được bù điểm](../answers/measurement-and-weighting.md#tiêu-chí-bắt-buộc-là-cổng-không-bù-điểm).
Không dùng trọng số mặc định do [chưa có bộ trọng số chung](../answers/measurement-and-weighting.md#không-có-trọng-số-mặc-định); bảng từng ca và từng tiêu chí cùng danh sách ca gây chặn là phần chính của báo cáo.

## Phương án đã xét

Điểm có trọng số có thể che vi phạm, còn bắt mọi tiêu chí đều đạt làm tăng trượt oan.
Chặn theo tỷ lệ ca vi phạm thay vì một ca chịu được lỗi lẻ của giám khảo, nhưng chấp nhận một số vi phạm quy tắc; ta chưa chọn cách này cho agent có thao tác hoàn tiền.

## Hệ quả

Ngưỡng một ca là suy luận của ta, chưa đo; một lần giám khảo chấm sai có thể chặn cả báo cáo, nên người đọc phải kiểm được từng ca gây chặn.
Q-06 (độ tin cậy của hệ thống chấm) đo trượt oan để quyết định có cần đổi ngưỡng này hay không.
Chi phí và thời gian nằm riêng; điểm tổng, nếu có, chỉ tham khảo và ghi công thức, trọng số cùng người đặt.
