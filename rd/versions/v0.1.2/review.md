# Tổng kết v0.1.2

Ngày: 2026-12-12. Trạng thái: hoàn thành phần dựng và kiểm tự động; thí nghiệm đã bỏ theo yêu cầu, tài liệu kết thúc chờ tích hợp.

## Đọc nhanh

Giao diện đã có luồng thêm agent và trang agent năm tab trên dữ liệu mô phỏng.
Bộ lọc trạng thái và tiêu chí đã có trong bản mới, cùng phần sửa ngưỡng và bật tắt nhóm không phải cổng.
Theo yêu cầu ngày 2026-12-12, bỏ thí nghiệm người không chuyên; mức dễ hiểu của luồng chưa được đo.
Bước tiếp theo là tích hợp tài liệu kết thúc vòng rồi chuyển sang máy chấm thật ở v0.2.

## Đã làm và đã đo

| Kết quả | Bằng chứng |
| --- | --- |
| Luồng thêm agent và năm tab | Commit `00abcd2`, PR #282 |
| Sửa ngưỡng và bật tắt nhóm không phải cổng | Commit `f94c995`, PR #283 |
| Lọc bảng theo trạng thái và tiêu chí | Commit `7e4ca62`, PR #285 |
| Thẻ thử người không chuyên | [Thẻ thử](experiments/non-expert-walkthrough.md), commit `406e34a`, PR #284 |
| Báo cáo mẫu hợp lệ | `python system/report/check-report.py`: 1 báo cáo, 0 lỗi ngày 2026-12-12 |
| Kiểm luật báo cáo | `python system/report/test-check-report.py`: 12 kiểm thử đạt ngày 2026-12-12 |
| Luồng giao diện bằng Chrome | `npm run check-ui --prefix system`: 5 cấu hình, 0 lỗi, 0 cảnh báo ngày 2026-12-12 |

Mở [bản demo](https://park-hip.github.io/agentlize-intern/ui/), thêm agent mẫu, chạy mô phỏng, mở Kết quả và lọc trạng thái Trượt để tìm ca cần đọc.
Các con số và lần chạy trên giao diện vẫn là dữ liệu mô phỏng.

## Quyết định đã đổi

[ADR-0031](../../decisions/adr-0031-expectation-led-agent-page.md) thay ADR-0024 bằng tầng kỳ vọng và trang agent năm tab.
Khung mô tả tầng kỳ vọng và năm tab đúng với bản thử, đồng thời ghi rõ đây là cách trình bày đang kiểm chứng.
Điều kiện thử với người không chuyên đã bỏ theo yêu cầu; kiểm tự động không chứng minh người dùng hiểu đúng.

## Giới hạn bằng chứng

Không có kết quả người dùng thật; không dùng AI đóng vai người dùng để thay bằng chứng này.
Quan sát Galtea chỉ có [tài liệu công khai đã đọc](../../raw/evaluation-onboarding-flow.md), chưa có quan sát video.
Tag `v0.1.2` phải trỏ tới commit đã tích hợp phần kết thúc vòng, không gắn vào commit cũ khi tài liệu còn ở local.

## Chuyển sang vòng sau

Giữ việc chạy agent thật và đo mức khớp với người chấm trong [v0.2](../v0.2/plan.md).
Không chuyển thí nghiệm đã bỏ thành điều kiện bắt buộc của vòng sau.

## Sửa vòng R&D

Đối chiếu tiến độ với commit đã tích hợp trước khi thông báo phần việc còn thiếu.
Tách bằng chứng giao diện hoạt động khỏi bằng chứng người dùng hiểu đúng kết quả.
Khi đổi phạm vi, cập nhật cùng lúc kế hoạch, quyết định và tổng kết để điều kiện kết thúc nhất quán.
