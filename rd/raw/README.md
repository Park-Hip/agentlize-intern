# Bản nghiên cứu thô

Ngày: 2026-12-10. Trạng thái: bốn lượt spike theo câu hỏi đang dùng, bốn lượt theo sản phẩm đã đóng băng.

## Đọc nhanh

Mỗi file giữ toàn bộ nội dung của một lượt nghiên cứu, và mỗi mục nguồn trong đó là một phát hiện.
Một lượt mới là một spike: mở khóa một quyết định trong [decisions/](../decisions/README.md) và có hạn giờ, theo [luật spike](../README.md#lượt-nghiên-cứu-là-một-spike).
Bốn lượt theo sản phẩm làm trước luật spike được đóng băng: chúng là bằng chứng để link tới, không viết thêm.
Bước tiếp theo là chỉ mở lượt mới khi một quyết định thiếu căn cứ.

## Quy tắc lưu

- Một lượt nghiên cứu được lưu trong một file theo chủ đề, dùng tên tiếng Anh dạng kebab-case.
- Phần câu hỏi của lượt có bốn dòng: câu hỏi, quyết định mở khóa, hạn giờ, điều kiện dừng.
- Mỗi nguồn đã đọc là một mục `###` mở đầu bằng dòng `Nguồn:` có link, rồi vị trí trích, cấp bằng chứng và trích nguyên văn; nhận định và ADR chỉ link tới mục có dòng `Nguồn:`.
- Mục tổng hợp hay đề xuất của ta, như bảng đối chiếu, không có dòng `Nguồn:` và không được dùng làm bằng chứng.
- Không tách mỗi trang web, tài liệu hoặc sản phẩm thành một file riêng trong thư mục này.
- Dưới tiêu đề có đúng một dòng `Ngày: YYYY-MM-DD. Trạng thái: ...`; lượt đóng băng có trạng thái bắt đầu bằng "đóng băng".
- Ghi công cụ đã dùng, phạm vi, truy vấn và cách phân biệt nguồn đã đọc với đầu mối chỉ xuất hiện trong tìm kiếm.
- Giữ nội dung nghiên cứu đầy đủ, gồm ghi nhận từ nguồn và nhận định bước đầu; phân biệt diễn giải với trích nguyên văn.
- Mỗi khẳng định cần nguồn hoặc ghi rõ là đề xuất chưa kiểm chứng.
- Trích ngắn phần cần đối chiếu, không chép nguyên trang có bản quyền.
- Kết quả công cụ để nguyên, ảnh lớn và tệp tạm nằm ở `scratch/`, được Git bỏ qua.
- Không lưu tài liệu nội bộ, dữ liệu thật hoặc thông tin đăng nhập vào repo công khai.

Khi nghiên cứu tiếp cùng câu hỏi trong hạn giờ, cập nhật file hiện có; một lượt mới có câu hỏi hoặc quyết định riêng được lưu thành file khác.

## Mục lục

| Lượt nghiên cứu | Loại | Nội dung lưu |
| --- | --- | --- |
| [Framework và sản phẩm đánh giá agent](agent-evaluation-market.md) | Đóng băng | Phạm vi, 13 truy vấn, kết quả thị trường, 19 trang đã đọc, trạng thái sản phẩm, nhận định sơ bộ và 135 URL đã rà |
| [Cách các công ty lớn đánh giá agent](company-agent-evaluation.md) | Đóng băng | Phạm vi, 10 truy vấn, phương pháp của tám công ty, 14 trang đã đọc, các ca đáng chú ý, giới hạn và 106 URL đã rà |
| [Các sản phẩm đánh giá agent mới](agent-evaluation-new-products.md) | Đóng băng | Phạm vi, 8 truy vấn, 14 sản phẩm ra mắt hoặc gọi vốn năm 2026, 25 trang đã đọc, xu hướng, giới hạn và 39 URL đã rà |
| [Microsoft AgentEval và cách Amazon triển khai](agenteval-amazon-evaluation.md) | Đóng băng | Một lượt TinyFish deep; cơ chế tiêu chí và chấm, trạng thái triển khai, chín bước vận hành, kiểm chứng bộ chấm, đề xuất thí nghiệm, 47 URL viện dẫn và phần kiểm nguồn |
| [Tiêu chí chất lượng của agent](agent-quality-criteria.md) | Spike cho [ADR-0015](../decisions/adr-0015-criteria-and-roles.md) | Lượt đầu tiên theo câu hỏi: Q-01 (tiêu chí chất lượng), cắt lại bốn lượt trước theo tiêu chí, hai bài tổng quan học thuật, ISO/IEC 25059, NIST AI RMF và bảng mười nhóm tiêu chí |
| [Cách đo và gộp kết quả](agent-quality-measurement.md) | Spike cho [ADR-0018](../decisions/adr-0018-verdict-rule.md), [ADR-0021](../decisions/adr-0021-measurement-method.md) | Lượt theo câu hỏi Q-02 (cách đo và trọng số): ba cách đo, cách đo của mười nhóm tiêu chí, bảy cách gộp, ô không có điểm; đọc thêm Anthropic, Kapoor, MT-Bench và Rabanser |
| [Nghiệp vụ của agent mẫu](sample-agent-domain.md) | Spike cho [ADR-0014](../decisions/adr-0014-sample-refund-agent.md) | Lượt hai giờ cho Q-01 (tiêu chí chất lượng): miền bán lẻ và cách chấm của tau-bench, kiểm xem nghiệp vụ hoàn tiền có nguồn ngoài nào đã dùng |
| [Luồng bắt đầu đánh giá](evaluation-onboarding-flow.md) | Spike cho [ADR-0024](../decisions/adr-0024-guided-evaluation-flow.md) | Lượt một giờ cho Q-01 (tiêu chí chất lượng): Galtea đưa người dùng từ mô tả agent tới đề xuất cách chấm, lần chạy và kết quả |
| [Giao diện thật của một sản phẩm chấm agent](evaluation-workspace-ui.md) | Spike cho [ADR-0031](../decisions/adr-0031-agent-page-from-expectations.md) | Lượt hai giờ cho Q-01 (tiêu chí chất lượng): các màn của Galtea qua video demo đầu cuối, từ màn trống tới chi tiết một lượt chấm, và nhãn ghi dữ liệu của công cụ MCP |

Hồ sơ theo từng case được tổ chức riêng tại [case-studies/](../case-studies/README.md).

Các ý trong [answers.md](../answers.md) link thẳng tới mục nguồn trong các file này hoặc tới mục `### FN` của [hồ sơ case](../case-studies/README.md).
Người đọc không cần mở thư mục này: nó là hồ sơ để kiểm lại một câu trích, còn câu trả lời nằm trong `answers.md` và khung nằm trong [framework.md](../framework.md).
Bảng tổng hợp mười nhóm tiêu chí và bảng cách đo trong hai lượt theo câu hỏi là bản nháp của lượt; bản hiện hành nằm trong `framework.md`.
