# ADR-0021: Chọn cách đo của từng tiêu chí theo bằng chứng

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; mức khớp giữa AI giám khảo và người đo ở Q-06.

## Đọc nhanh

- Vấn đề: có ba cách đo là mã, AI giám khảo và người, với độ tin cậy và chi phí khác nhau.
- Quyết định: dùng mã khi kiểm được, AI giám khảo khi câu trả lời mở, người để hiệu chỉnh AI.
- Mỗi tiêu chí ghi cách đo, thang và quy tắc đạt; tiêu chí dùng AI ghi tên giám khảo.
- Căn cứ: ba ý có độ tin vừa từ nhiều nguồn ngoài; cách chia giám khảo theo từng chiều chỉ có một nguồn.

## 1. Bối cảnh

Quyết định này phục vụ Q-02 (cách đo và trọng số).
Mỗi tiêu chí trong [ADR-0015](adr-0015-criteria-and-roles.md) cần một cách đo cụ thể trước khi chấm được.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Nguồn cùng xếp thứ tự: mã khi kiểm được, AI giám khảo khi câu trả lời mở, người để hiệu chỉnh | [Cách đo theo bằng chứng](../answers.md#mã-khi-kiểm-được-ai-khi-câu-trả-lời-mở-người-để-hiệu-chỉnh) | Vừa |
| C2 | AI giám khảo lệch theo vị trí câu trả lời và dao động khi đổi giám khảo | [Cách đo theo bằng chứng](../answers.md#mã-khi-kiểm-được-ai-khi-câu-trả-lời-mở-người-để-hiệu-chỉnh) | Vừa |
| C3 | Hoàn thành nhiệm vụ kiểm được bằng trạng thái cuối | [Hoàn thành kiểm bằng trạng thái cuối](../answers.md#hoàn-thành-kiểm-bằng-trạng-thái-cuối) | Vừa |
| C4 | Nên chấm mỗi chiều bằng một giám khảo riêng và cho giám khảo trả "Unknown" khi thiếu thông tin | [Anthropic](../raw/agent-quality-measurement.md#cách-chấm-của-anthropic) | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. AI giám khảo cho mọi tiêu chí | Một cách cho tất cả | Lệch và dao động, kể cả ở tiêu chí kiểm được bằng mã (C2) | Loại |
| B. Chỉ kiểm bằng mã | Rẻ, chạy lại cho cùng kết quả (C3) | Không chấm được câu trả lời mở (C1) | Loại |
| C. Mã khi kiểm được, AI khi câu trả lời mở, người để hiệu chỉnh | Mỗi tiêu chí dùng cách tin cậy nhất có thể (C1, C3) | Phải ghi và giữ cách đo cho từng tiêu chí | **Chọn** |

**Kết luận:** chọn C vì các nguồn cùng khuyên thứ tự này (C1) và nó chỉ dùng AI giám khảo ở nơi mã không kiểm được (C2).

## 4. Quyết định

Ta sẽ ghi cho mỗi tiêu chí cách đo, thang và quy tắc đạt; bảng hiện hành nằm ở [khung đánh giá](../framework.md#mười-nhóm-tiêu-chí), dựng từ C1.
Tiêu chí dùng AI giám khảo ghi tên giám khảo; mỗi chiều được chấm bởi một giám khảo riêng, và giám khảo được trả "Unknown" (C4).

## 5. Hệ quả

Màn đề xuất cách chấm của [ADR-0024 (đã thay bởi ADR-0031)](adr-0031-expectation-led-agent-page.md) hiện cách đo của từng tiêu chí.
Mức khớp giữa AI giám khảo và người được đo ở Q-06 (độ tin cậy của hệ thống chấm).

## 6. Xem lại khi

Số đo ở Q-06 cho thấy AI giám khảo khớp người kém ở một tiêu chí, hoặc có cách kiểm bằng mã cho một tiêu chí đang dùng AI.
