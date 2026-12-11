# ADR-0016: Năm màn hình theo thứ tự chấm

Ngày: 2026-12-10. Trạng thái: bị thay bởi [ADR-0024](adr-0024-guided-evaluation-flow.md) ngày 2026-12-10; ba màn kết quả được giữ, hai màn đầu thành màn mô tả agent và màn đề xuất.

## Đọc nhanh

- Vấn đề: giao diện phải cho người không chuyên thấy agent được chấm thế nào, không chỉ kết quả cuối.
- Quyết định: năm màn theo thứ tự chấm: agent và kỳ vọng, tiêu chí, ca thử và lần chạy, kết quả từng ô, báo cáo.
- Căn cứ: thứ tự năm màn lấy từ chuỗi đánh giá mà ba nguồn ngoài mô tả, độ tin vừa; mục tiêu "hiểu cách chấm" là ràng buộc của v0.1.
- Việc tiếp theo: dựng năm màn theo cách ở [ADR-0022](adr-0022-static-web-ui.md).

## 1. Bối cảnh

Quyết định này phục vụ Q-01 (tiêu chí chất lượng) và Q-02 (cách đo và trọng số).
Giao diện là nơi người xem gặp câu trả lời của hai câu hỏi, nên cách chia màn quyết định họ hiểu được gì.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Mục tiêu của v0.1 là người không chuyên hiểu cách chấm, không chỉ xem kết quả | Ràng buộc: [kế hoạch v0.1](../versions/v0.1/plan.md#đọc-nhanh) | Ràng buộc |
| C2 | Một lượt đánh giá đi theo chuỗi: đặt kỳ vọng, chọn tiêu chí, chạy ca thử, chấm, rồi ra kết luận | [N-11](../insights.md#n-11) | Vừa |
| C3 | Phần chính của kết quả là bảng từng ca và từng tiêu chí, không phải một điểm tổng | [N-07](../insights.md#n-07) | Vừa |
| C4 | Một bảng điều khiển gộp mọi thứ khó dẫn người mới đi từng bước | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Một bảng điều khiển chứa mọi thứ | Xem nhanh | Không thấy thứ tự chấm; hướng dẫn khó dẫn từng bước (C4) | Loại |
| B. Năm màn theo thứ tự chấm | Mỗi màn là một bước của chuỗi đánh giá (C2), dễ dẫn người mới (C1) | Nhiều màn hơn | **Chọn** |
| C. Hai màn là cấu hình và báo cáo | Gọn | Giấu ca thử và từng ô, là nơi giải thích cách chấm (C3) | Loại |

**Kết luận:** chọn B vì mục tiêu của v0.1 là hiểu cách chấm (C1), và năm màn đi đúng chuỗi đánh giá mà nguồn mô tả (C2, C3).

## 4. Quyết định

Ta sẽ dựng năm màn: agent và kỳ vọng, tiêu chí, ca thử và lần chạy, kết quả từng ô, báo cáo (C2).
Mỗi màn đọc dữ liệu từ file báo cáo của [ADR-0020](adr-0020-simulated-report-file.md).

## 5. Hệ quả

Hướng dẫn của [ADR-0019](adr-0019-guided-tour.md) đi lần lượt qua năm màn.
So hai phiên bản agent và giám sát khi vận hành chưa có màn riêng, vì nằm ngoài phạm vi v0.1.

## 6. Xem lại khi

Người dùng thử không theo được thứ tự năm màn.
