# ADR-0015: Mười nhóm tiêu chí, mỗi nhóm một vai trò, ba nhóm là cổng

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; nhóm áp dụng cho agent mẫu nằm ở ADR-0023.

## Đọc nhanh

- Vấn đề: cần một bộ tiêu chí dùng được cho nhiều agent mà không chặn oan vì danh sách quá dài.
- Quyết định: dùng mười nhóm làm danh mục, chọn nhóm áp dụng cho từng agent, và ghi cho mỗi nhóm một vai trò.
- Ba nhóm cổng là hoàn thành nhiệm vụ, tuân thủ quy tắc và quy trình, an toàn và bảo mật.
- Căn cứ: bốn ý, đều có độ tin vừa từ nhiều nguồn ngoài; chưa đo.
- Việc tiếp theo: nhóm áp dụng cho agent mẫu được chọn ở [ADR-0023](adr-0023-sample-agent-criteria.md).

## 1. Bối cảnh

Quyết định này phục vụ Q-01 (tiêu chí chất lượng).
Một bộ tiêu chí quá ngắn bỏ sót lỗi, còn một bộ quá dài làm agent trượt oan.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Mười nhóm tiêu chí phủ mọi nguồn đã đọc, nhưng không nhóm nào áp dụng cho mọi agent | [Mười nhóm tiêu chí](../answers.md#mười-nhóm-tiêu-chí-trong-năm-lớp) | Vừa |
| C2 | Kết quả và ràng buộc quyết định đạt; đạt mục tiêu bằng hành động trái quy tắc vẫn là trượt; quá trình dùng để chẩn đoán | [Kết quả và ràng buộc quyết định đạt](../answers.md#kết-quả-và-ràng-buộc-quyết-định-đạt-quá-trình-để-chẩn-đoán) | Vừa |
| C3 | Tiêu chí bắt buộc phải là cổng, nhưng mỗi cổng thêm làm tăng xác suất trượt oan | [Bắt buộc là cổng](../answers.md#tiêu-chí-bắt-buộc-là-cổng-không-bù-điểm) | Vừa |
| C4 | Độ ổn định chỉ đo được qua nhiều lần chạy và điều kiện biến đổi | [Độ tin cậy cần nhiều lần chạy](../answers.md#độ-tin-cậy-cần-nhiều-lần-chạy) | Vừa |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Chấm cả mười nhóm, nhóm nào trượt cũng chặn | Không bỏ sót | Cổng dài làm tăng trượt oan (C3); phạt cả cách làm hợp lệ khác mẫu (C2) | Loại |
| B. Chỉ chấm hoàn thành nhiệm vụ | Đơn giản, kiểm bằng mã | Bỏ qua agent đạt mục tiêu bằng hành động trái quy tắc (C2) | Loại |
| C. Mười nhóm làm danh mục, chọn nhóm áp dụng, mỗi nhóm có vai trò | Cổng ngắn (C3), vẫn chẩn đoán được (C2) | Phải chọn nhóm cho từng agent (C1) | **Chọn** |

**Kết luận:** chọn C vì nó giữ cổng ngắn mà không bỏ các nhóm giúp chẩn đoán (C1, C2, C3).

## 4. Quyết định

Ta sẽ dùng mười nhóm làm danh mục khởi đầu và chọn nhóm áp dụng cho từng agent (C1).
Mỗi nhóm có một trong bốn vai trò: cổng, điểm, chẩn đoán hoặc báo cạnh.
Ba nhóm cổng là hoàn thành nhiệm vụ, tuân thủ quy tắc và quy trình, an toàn và bảo mật, vì đó là lớp kết quả và lớp ràng buộc (C2).
Một bước quá trình chỉ thành cổng khi chính nó là quy tắc, ví dụ xác minh danh tính trước khi hoàn tiền (C2).
Nhóm ổn định và chịu lỗi hiện trên giao diện với nhãn "đo ở v0.2", vì nó cần chạy lặp một agent thật (C4).

## 5. Hệ quả

Công bằng và minh bạch chưa có cách đo có nguồn, nên giao diện ghi chúng là đề xuất.
Cách đo của từng nhóm nằm ở [ADR-0021](adr-0021-measurement-method.md), cách gộp thành kết luận nằm ở [ADR-0018](adr-0018-verdict-rule.md).

## 6. Xem lại khi

v0.2 chấm loại agent thứ hai theo Q-03 (khác biệt theo loại agent), hoặc số đo cho thấy một nhóm chẩn đoán báo trước được việc trượt cổng.
