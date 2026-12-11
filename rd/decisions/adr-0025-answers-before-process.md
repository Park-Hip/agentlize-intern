# ADR-0025: Trình bày câu trả lời trước quy trình, và chỉ ghi ADR cho quyết định lớn

Ngày: 2026-12-11. Trạng thái: đã chấp nhận ngày 2026-12-11; dựa trên tổng kết v0.1, mức dễ đọc với người ngoài vòng chưa đo.

## Đọc nhanh

- Vấn đề: sau v0.1, người đọc muốn biết khung đánh giá là gì hay một câu hỏi đã được trả lời ra sao thì phải tự ghép từ nhiều file.
- Quyết định: thêm trang khung hiện hành và trang câu trả lời theo câu hỏi; nhận định thành các ý của câu trả lời; ADR chỉ dành cho quyết định đổi cách chấm hoặc khó đảo ngược.
- Ba ADR nhỏ hoặc đã bị thay được xóa, git giữ lịch sử của chúng.
- Căn cứ: ba ràng buộc của dự án; việc cách trình bày mới dễ đọc hơn là suy luận của ta từ tổng kết v0.1, chưa đo với người đọc.
- Việc tiếp theo: trang Lark của v0.1 dựng từ trang khung và bản demo.

## 1. Bối cảnh

Quyết định này đổi cách vòng R&D trình bày câu trả lời cho mọi câu hỏi, bắt đầu từ Q-01 (tiêu chí chất lượng) và Q-02 (cách đo và trọng số).
[Tổng kết v0.1](../versions/v0.1/review.md) ghi lại cách vòng đã chạy: nội dung chính của khung nằm trong bảng tổng hợp ở `raw/`, mỗi câu trả lời phải ghép từ khoảng sáu file, và bốn câu hỏi chưa có đường đọc nào.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Tài liệu có hai người đọc, kỹ sư và quản lý không chuyên, và người hướng dẫn chỉ đọc tài liệu chính thức | Ràng buộc: [người đọc chính thức](../../AGENTS.md#1-context), [hai người đọc](../../AGENTS.md#5-writing) | Ràng buộc |
| C2 | Mỗi kết quả cần một bản demo người không chuyên hiểu được | Ràng buộc: [AGENTS.md](../../AGENTS.md#2-way-of-working) | Ràng buộc |
| C3 | Tài liệu bị thay thì xóa, git giữ lịch sử | Ràng buộc: [AGENTS.md](../../AGENTS.md#6-layout-and-naming) | Ràng buộc |
| C4 | Một ý được viết ba lần: bảng tổng hợp, nhận định, dòng căn cứ của ADR; và mười trên mười một nhận định cùng độ tin "vừa", nên cột độ tin không phân biệt được gì | Suy luận của ta | Thấp |
| C5 | Ba trên mười một ADR của v0.1 là lựa chọn giao diện hoặc kỹ thuật dễ đảo ngược, và hai cái bị thay ngay trong ngày được chấp nhận | Suy luận của ta | Thấp |
| C6 | Người đọc cần câu trả lời trước, lý do sau; một trang khung và một trang câu trả lời rút đường đọc từ khoảng sáu file xuống một hoặc hai | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Giữ như v0.1: khung là tập ADR, nhận định là tầng riêng, mọi quyết định là ADR | Không phải sửa gì | Người đọc tự ghép câu trả lời (C1, C6); một ý viết ba lần (C4); ADR nhỏ làm loãng ADR quan trọng (C5) | Loại |
| B. Chỉ thêm một trang tóm tắt, giữ nguyên các tầng | Ít thay đổi | Ý được viết lần thứ tư và dễ cũ khi tầng dưới đổi (C4) | Loại |
| C. Thêm trang khung và trang câu trả lời thay cho nhận định, ADR chỉ cho quyết định lớn, xóa ADR bị thay | Câu trả lời đọc được ở một chỗ (C1, C6); mỗi ý viết một lần (C4); ADR còn lại đều quan trọng (C5); khớp luật xóa tài liệu bị thay (C3) | Phải sửa máy kiểm và các link cũ; trang khung phải sửa cùng ADR mỗi khi khung đổi | **Chọn** |

**Kết luận:** chọn C vì người đọc tìm được câu trả lời ở một chỗ (C1, C6), mỗi ý chỉ viết một lần (C4), ADR còn lại chỉ là quyết định lớn (C5), và việc xóa ADR bị thay theo đúng luật của dự án (C3).

## 4. Quyết định

Ta sẽ:

1. Giữ khung đánh giá hiện hành ở [framework.md](../framework.md); ADR giữ lý do, và PR nào đổi khung thì sửa cả framework.md (C6).
2. Thay `insights.md` bằng [answers.md](../answers.md): mỗi câu hỏi có trả lời, trạng thái, đã tìm hiểu, còn mở và chỗ trong khung, rồi các ý rút ra; mỗi ý dựa trên ít nhất hai phát hiện; bỏ mã ý, bảng danh mục, cột độ tin và dòng "Nên làm" (C4).
3. Cho mỗi câu hỏi trong `questions.md` một câu trả lời hiện tại dài một câu, link tới `answers.md` (C1).
4. Chỉ viết ADR cho quyết định đổi cách chấm hoặc khó đảo ngược; lựa chọn khác ghi một dòng trong `plan.md` hoặc `system/README.md` (C5).
5. Xóa ADR-0016, ADR-0019 và ADR-0022, bỏ trạng thái "bị thay"; số của ADR đã xóa được giữ trong bảng "Đã xóa" của [danh mục quyết định](README.md#đã-xóa) và không dùng lại (C3).
6. Giữ thí nghiệm là tùy chọn; vòng không đo thì tổng kết ghi rõ câu trả lời nào vẫn chưa đo.
7. Chỉ mở lượt nghiên cứu theo một câu hỏi, với hạn giờ ghi trước khi làm; người đọc không cần mở `raw/`, vì `raw/` là hồ sơ để kiểm lại (C1).
8. Đổi đường đọc thành: khung, demo, kế hoạch của vòng, rồi câu hỏi và câu trả lời; ADR và `raw/` chỉ mở khi cần biết vì sao (C2, C6).
9. Kết thúc mỗi vòng bằng một trang Lark dựng từ khung và demo (C1).

## 5. Hệ quả

`tools/check-docs.py` kiểm `answers.md` thay cho `insights.md`, kiểm bảng "Đã xóa", và in số lượng từng tầng từ phát hiện tới quyết định.
Link căn cứ của ADR trỏ tới tên của ý trong `answers.md`, nên đổi tên một ý phải sửa link; máy kiểm báo link gãy.
Trang khung có thể lệch ADR nếu sửa một bên; luật sửa cùng PR giảm rủi ro nhưng không kiểm tự động.

## 6. Xem lại khi

Người hướng dẫn hoặc một người đọc mới vẫn không tìm được câu trả lời của một câu hỏi trong hai bước, hoặc trang khung lệch ADR quá một lần.
