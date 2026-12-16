# ADR-0017: Mỗi ô có một trong năm trạng thái

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; cách tách lỗi bộ chấm là lựa chọn của dự án.

Một ô là kết quả của một tiêu chí trên một ca, và tỷ lệ đạt chỉ có nghĩa khi người đọc biết những ô nào đã được chấm.
Ta dùng năm trạng thái: đạt, trượt, không áp dụng, thiếu bằng chứng và lỗi; ba trạng thái sau ra khỏi mẫu số nhưng vẫn được đếm, theo [cách phân biệt ô không chấm được](../answers/measurement-and-weighting.md#ô-không-chấm-được-có-trạng-thái-riêng).
Lỗi thuộc về bộ chấm nên không tính thành trượt của agent, còn tiêu chí có thang điểm lưu điểm cạnh trạng thái và suy ra đạt hoặc trượt theo ngưỡng.

## Hệ quả

Báo cáo phải hiện số ô của từng trạng thái cùng tỷ lệ đạt; không gộp ô không áp dụng hay thiếu bằng chứng thành điểm thấp.
Xem lại khi hệ thống chấm thật gặp một trường hợp không thuộc năm trạng thái này.
