# ADR-0031: Nối kỳ vọng tới tiêu chí và ca thử trên trang agent năm tab

Ngày: 2026-12-12. Trạng thái: đã chấp nhận cho bản mô phỏng; thay ADR-0024, chưa đo mức dễ hiểu với người dùng.

Luồng sáu màn của v0.1 buộc người xem đi lại một chuỗi khi muốn đọc kết quả.
Ta dùng phần mở đầu gồm thêm agent, mô tả, duyệt kỳ vọng và cách chấm, chạy mô phỏng; sau đó giữ kết quả trên trang agent năm tab theo [kế hoạch v0.1.2](../versions/v0.1.2/plan.md).
Theo yêu cầu ngày 2026-12-12, bỏ thí nghiệm người không chuyên và chấp nhận luồng trong phạm vi mô phỏng, chưa kết luận người dùng hiểu đúng.

## Phương án đã xét

Giữ sáu màn cũ có thứ tự rõ nhưng không có trang riêng để quay lại đọc một agent.
Trang năm tab cho phép mở lại kết luận, bảng ô và bằng chứng mà không chạy lại phần mở đầu.
Điều kiện thử với người dùng đã bỏ theo yêu cầu; kiểm chức năng vẫn bắt buộc trước khi kết thúc phần dựng.

## Hệ quả

Kỳ vọng chia thành việc phải làm được, quy tắc phải theo và việc không được làm; mỗi kỳ vọng nối tới tiêu chí và ca thử kiểm nó.
Năm tab là Tổng quan, Kết quả, Ca thử, Cách chấm và Lần chạy; kết luận theo cổng vẫn là phần chính.
Mô tả agent mẫu chỉ đọc vì chưa có bộ sinh đề xuất; ngưỡng hoàn thành và nhóm không phải cổng được sửa và kết luận tính lại ngay.
Đề xuất, lần chạy và số đo đều ghi rõ mô phỏng; bằng chứng có nguồn ghi và trạng thái cửa hàng trước sau.
Kiểm tự động đạt năm cấu hình theo [tổng kết](../versions/v0.1.2/review.md), nhưng không đo mức dễ hiểu với người dùng.
Xem lại khi có máy chấm thật hoặc bằng chứng người dùng hiểu sai kết luận hay không lần được từ kỳ vọng tới ca thử.
