# ADR-0012: Hạn mức game và ghi trực tiếp

Ngày: 2026-12-04. Trạng thái: đã chấp nhận.

## Đọc nhanh

- Cổng cộng kim cương đã phát và đang chờ theo người chơi và sự cố.
- Khoản dưới ngưỡng được ghi trực tiếp, còn khoản từ ngưỡng cần người duyệt.
- Quyền duyệt theo vai để ca game dùng trưởng ca và vận hành.
- Phép thử dùng đồng hồ cố định và dữ liệu chấm thử đã lưu trong hệ thống game giả.

## 1. Bối cảnh

Nhân viên trực ca cần biết khoản nào được phát ngay và khoản nào cần người khác xem.
Một bot có thể chia một khoản lớn thành nhiều đề xuất nhỏ nếu cổng chỉ xét từng khoản riêng.
Vì vậy cổng phải cộng khoản đang chờ với khoản đã phát cho cùng một người chơi và sự cố.

**Kết luận:** mọi quyết định về số lượng và người duyệt nằm trong luật của cổng.

## 2. Quyết định

Luật của từng hệ thống khai hạn mức kim cương và ngưỡng cần duyệt trong `rules.json`.
`allow_direct` cho phép cổng tạo lệnh ghi ngay mà không yêu cầu trang xác nhận.
Lệnh ghi trực tiếp vẫn dùng mã chống ghi trùng và đi qua bảng lệnh cùng bảng vết.
Các quyết định cần duyệt chọn người theo vai được khai trong luật.
Người đề xuất không được duyệt đề xuất của chính mình.
Luật phát hàng loạt luôn yêu cầu vai vận hành và bộ kiểm luật từ chối cấu hình hạ mức này.
Phép thử đồng thời chạy lại phép kiểm hạn mức ngay trong giao dịch đổi trạng thái đề xuất.

**Kết luận:** hạn mức, hiệu lực ghi và vai duyệt đều được kiểm ở thời điểm soạn và thời điểm gửi.

## 3. Hệ quả

Đề xuất đang chờ và khoản đã phát cùng tiêu thụ hạn mức của người chơi trong sự cố.
Khi hai lần gửi chạy đồng thời, giao dịch đầu tiên được xét trước và lần sau thấy tổng mới.
Các vai mới được thêm vào danh bạ giả để trang đăng nhập và khoá gọi công cụ nhận cùng danh tính.
Giá trị khoá và mật khẩu trong phép thử được cấp ngẫu nhiên lúc chạy, không nằm trong tệp.
Các phép thử đọc `lab/fake-game/data/grading-expectations.json` để đối chiếu kết quả chấm thử.

**Kết luận:** dữ liệu giả là nguồn chuẩn cho danh tính, ca chấm và kết quả kỳ vọng.

## 4. Xem lại khi

| Nếu điều này xảy ra | Thì làm gì |
| --- | --- |
| Nhóm game đổi ngưỡng kim cương | Cập nhật `rules.json` và chạy lại ca chấm thử |
| Có hệ đích không hỗ trợ mã chống ghi trùng | Đánh giá bảo đảm ghi theo ADR-0002 |

**Kết luận:** chỉ sửa quyết định khi ngưỡng vận hành hoặc khả năng của hệ đích đổi.
