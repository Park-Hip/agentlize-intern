# Ghi chú và bằng chứng nghiên cứu

Ngày: 2026-12-12. Trạng thái: giữ nguồn và ghi chú cần dùng lại; nghiên cứu không bắt buộc có hồ sơ theo khuôn trước khi bắt đầu.

## Đọc nhanh

Nghiên cứu và làm rõ diễn ra trong phiên làm việc; tài liệu trong thư mục này giữ những bằng chứng cần kiểm lại hoặc dùng ở phiên sau.
Không cần tạo file cho mọi câu hỏi, báo cáo hay lượt trao đổi.
Khi đã chốt một lựa chọn quan trọng, kết quả là [ADR ngắn](../decisions/README.md#cách-viết); nguồn được link trực tiếp hoặc qua ghi chú ở đây.
Bốn đề xuất về đầu vào, cách đo khớp, nguồn ca thử và điểm tổng đã chuyển về đây và vẫn chưa được chấp nhận.

## Khi cần lưu

Lưu khi có nguồn sẽ được dùng lại, phép tính cần chạy lại, đề xuất chưa chốt phải tiếp tục ở phiên khác hoặc bằng chứng mà ADR cần dẫn tới.
Chỉ giữ phần giúp hiểu lựa chọn và kiểm lại kết luận; không chép toàn bộ hội thoại hay tạo thêm báo cáo chỉ để đủ khuôn.
Các bản có câu hỏi, hạn giờ và bảng phương án được giữ làm bằng chứng của lượt cũ, không phải mẫu bắt buộc cho lượt mới.
Kết quả cuối của một phiên đã chốt là ADR hoặc một dòng lựa chọn nhỏ trong kế hoạch.

## Quy tắc lưu

- Dùng tên theo chủ đề, tiếng Anh dạng kebab-case; mỗi trang web không cần một file riêng.
- Mỗi file có tiêu đề, đúng một dòng ngày và trạng thái, rồi phần đọc nhanh theo chuẩn chung.
- Nếu một phát hiện được dùng làm căn cứ cho `answers/`, đặt nó trong mục có dòng `Nguồn:` kèm link gốc, vị trí trích và điều quan sát được.
- Phân biệt dữ kiện từ nguồn, suy luận của ta và kết quả tự chạy; không biến bảng tổng hợp của ta thành bằng chứng độc lập.
- Báo cáo hay bảng phương án là tùy nhu cầu của phiên, không phải điều kiện để được nghiên cứu hoặc ghi ADR.
- Đề xuất chưa chốt ghi rõ trạng thái và việc còn thiếu; không cấp số ADR trước khi người làm R&D chốt.
- Trích ngắn phần cần kiểm; kết quả công cụ để nguyên, ảnh lớn và file tạm nằm ở `scratch/`, được Git bỏ qua.
- Tài liệu nội bộ, dữ liệu thật và thông tin đăng nhập ở ngoài repo công khai.

Người đọc chỉ mở ghi chú khi cần kiểm bằng chứng hoặc tiếp tục một câu hỏi chưa chốt; kết quả hiện hành nằm trong khung và câu trả lời.

## Mục lục

| Hồ sơ | Loại | Nội dung lưu |
| --- | --- | --- |
| [Framework và sản phẩm đánh giá agent](agent-evaluation-market.md) | Đóng băng | Kết quả thị trường và các nguồn đã rà |
| [Cách các công ty lớn đánh giá agent](company-agent-evaluation.md) | Đóng băng | Phương pháp công bố, ca triển khai và giới hạn bằng chứng |
| [Các sản phẩm đánh giá agent mới](agent-evaluation-new-products.md) | Đóng băng | Sản phẩm, trạng thái và đầu mối đã rà |
| [Microsoft AgentEval và cách Amazon triển khai](agenteval-amazon-evaluation.md) | Đóng băng | Cơ chế chấm, kiểm chứng bộ chấm và đề xuất thí nghiệm |
| [Tiêu chí chất lượng của agent](agent-quality-criteria.md) | Nguồn của [ADR-0015](../decisions/adr-0015-criteria-and-roles.md) | Nguồn cho mười nhóm tiêu chí |
| [Cách đo và gộp kết quả](agent-quality-measurement.md) | Nguồn của [ADR-0018](../decisions/adr-0018-verdict-rule.md), [ADR-0021](../decisions/adr-0021-measurement-method.md) | Cách đo, cách gộp và ô không có điểm |
| [Nghiệp vụ của agent mẫu](sample-agent-domain.md) | Nguồn của [ADR-0014](../decisions/adr-0014-sample-refund-agent.md) | Miền bán lẻ của tau-bench và bằng chứng kiểm trạng thái |
| [Luồng bắt đầu đánh giá](evaluation-onboarding-flow.md) | Nguồn của [ADR-0024 (đã thay bởi ADR-0031)](../decisions/adr-0031-expectation-led-agent-page.md) | Mô tả agent, đề xuất cách chấm, lần chạy và kết quả |
| [Chọn nền cho hệ thống chấm](evaluation-engine-selection.md) | Nguồn và báo cáo của [ADR-0026](../decisions/adr-0026-evaluation-engine.md) | Phương án, phép đối chứng và lý do chọn Inspect |
| [Cách đưa agent vào hệ thống chấm](agent-input-format.md) | Đề xuất chưa chốt | Nguồn, phép thử nhỏ và đề xuất định dạng bản ghi |
| [Cách đo khớp với người](human-agreement-method.md) | Đề xuất chưa chốt | Trượt oan, bỏ lọt, gán nhãn mù, tách hiệu chỉnh và phép tính cỡ mẫu |
| [Nguồn ca thử và sai lệch của người dùng mô phỏng](test-case-source.md) | Đề xuất chưa chốt | Ca viết tay, sinh ca bằng AI và lỗi người dùng mô phỏng |
| [Điểm tổng và đề xuất cải thiện](overall-score-and-suggestions.md) | Đề xuất chưa chốt | Con số tổng, đề xuất từ ca trượt và giới hạn chưa thử với người đọc |

Hồ sơ theo từng case được tổ chức riêng tại [case-studies/](../case-studies/README.md).
Các ý trong [answers/](../answers/README.md) link tới mục nguồn trong các file này hoặc tới mục phát hiện của hồ sơ case.
Khi cần biết cách chấm hiện hành, đọc [framework.md](../framework.md) thay vì các bảng nháp trong ghi chú.
