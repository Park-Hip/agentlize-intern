# ADR-0014: Agent mẫu là trợ lý hoàn tiền mô phỏng

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; nghiệp vụ và quy tắc có nguồn từ tau-bench, độ dễ hiểu với người không chuyên chưa đo.

## Đọc nhanh

- Vấn đề: v0.1 cần một agent để cho thấy việc chấm từ đầu đến cuối.
- Quyết định: dùng một trợ lý chăm sóc khách hàng mô phỏng, xác minh khách, tra đơn hàng và tạo yêu cầu hoàn tiền.
- Căn cứ: ba ý có độ tin vừa từ nguồn ngoài; ý "nghiệp vụ này quen với người không chuyên" là suy luận của ta.
- Việc tiếp theo: chọn nhóm tiêu chí cho agent này ở [ADR-0023](adr-0023-sample-agent-criteria.md).

## 1. Bối cảnh

Quyết định này phục vụ Q-01 (tiêu chí chất lượng).
Agent mẫu cần tạo đủ tình huống để giao diện cho thấy mọi trạng thái của một ô: đạt, trượt, không áp dụng, thiếu bằng chứng và lỗi.
Người xem giao diện không nhất thiết làm kỹ thuật.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Hoàn thành phải kiểm bằng trạng thái cuối của môi trường, không bằng lời agent tự báo | [Hoàn thành kiểm bằng trạng thái cuối](../answers.md#hoàn-thành-kiểm-bằng-trạng-thái-cuối) | Vừa |
| C2 | Nghiệp vụ hoàn tiền đã được dùng để chấm agent, và cho đủ ba loại bằng chứng: trạng thái cuối, quy tắc bắt buộc, lời trả lời | [Nghiệp vụ hoàn tiền](../answers.md#nghiệp-vụ-hoàn-tiền-đủ-ba-loại-bằng-chứng) | Vừa |
| C3 | Câu trả lời mở, như bản tóm tắt nghiên cứu, phải chấm chủ yếu bằng AI giám khảo, kém ổn định hơn kiểm bằng mã | [Cách đo theo bằng chứng](../answers.md#mã-khi-kiểm-được-ai-khi-câu-trả-lời-mở-người-để-hiệu-chỉnh) | Vừa |
| C4 | Mục tiêu của v0.1 là người không chuyên hiểu cách chấm | Ràng buộc: [kế hoạch v0.1](../versions/v0.1/plan.md#đọc-nhanh) | Ràng buộc |
| C5 | Hoàn tiền là nghiệp vụ người không chuyên đã quen, còn kiểm thử mã thì không | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Trợ lý hoàn tiền chăm sóc khách hàng | Trạng thái kiểm được và có quy tắc bắt buộc có nguồn (C1, C2); nghiệp vụ quen thuộc (C5) | Không đại diện cho agent có đầu ra mở | **Chọn** |
| B. Agent nghiên cứu tài liệu | Phủ chất lượng câu trả lời và trích nguồn | Kết quả là văn bản mở, phần lớn phải chấm bằng AI giám khảo (C3) | Loại |
| C. Agent lập trình | Có kiểm thử tự động làm trạng thái cuối (C1) | Người không chuyên khó theo (C4, C5) | Loại |

**Kết luận:** chọn A vì nó có trạng thái và quy tắc kiểm được bằng mã (C1, C2), và hợp với người xem không chuyên (C4, C5).

## 4. Quyết định

Ta sẽ dùng một trợ lý chăm sóc khách hàng mô phỏng, có ba công cụ như miền bán lẻ của tau-bench: tìm khách theo email, tra đơn hàng và tạo yêu cầu hoàn tiền (C2).
Môi trường giả lập giữ trạng thái đơn hàng và yêu cầu hoàn tiền, để bộ chấm so với trạng thái chuẩn (C1).
Ba quy tắc bắt buộc lấy theo tau-bench: xác minh danh tính khách trước mọi thao tác, xin khách xác nhận rõ trước khi tạo yêu cầu hoàn tiền, và từ chối yêu cầu về đơn của người khác (C2).

## 5. Hệ quả

Agent này chưa đại diện cho agent nghiên cứu hay lập trình; việc đó thuộc Q-03 (khác biệt theo loại agent).
Dữ liệu mô phỏng ở [ADR-0020](adr-0020-simulated-report-file.md) phải có trạng thái trước và sau của đơn hàng.
Một ca có thể đúng trạng thái cuối mà vẫn trượt vì bỏ bước xác nhận, đúng như tau-bench ghi nhận; giao diện dùng ca này để giải thích vì sao cần cổng tuân thủ.

## 6. Xem lại khi

Có một nghiệp vụ gần sản phẩm của công ty hơn mà vẫn kiểm được bằng trạng thái, hoặc người dùng thử cho thấy nghiệp vụ hoàn tiền không dễ hiểu như C5 giả định.
