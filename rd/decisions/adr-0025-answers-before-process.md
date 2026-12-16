# ADR-0025: Trình bày câu trả lời trước quy trình, và chỉ ghi ADR cho quyết định lớn

Ngày: 2026-12-11. Trạng thái: đã chấp nhận ngày 2026-12-11; mức dễ đọc với người ngoài vòng chưa đo.

[Tổng kết v0.1](../versions/v0.1/review.md) cho thấy người đọc phải tự ghép câu trả lời từ nhiều file, còn một ý được viết lại ở nhiều tầng.
Ta giữ cách chấm hiện hành trong [khung đánh giá](../framework.md), hiểu biết theo từng câu hỏi trong [answers/](../answers/README.md), và chỉ ghi ADR cho lựa chọn quan trọng cần lưu lý do.
Các tầng sau tóm ý và link tới bằng chứng thay vì chép lại; ADR bị thay hoặc chỉ là lựa chọn nhỏ được xóa, giữ số trong danh mục và lịch sử trong Git.

## Phương án đã xét

Giữ cấu trúc cũ buộc người đọc tự ghép kết quả; chỉ thêm một trang tóm tắt làm nội dung bị lặp thêm và dễ lệch.
Tách câu trả lời hiện hành khỏi lý do chọn nhằm giúp người đọc tìm kết quả trong một hoặc hai bước, nhưng lợi ích này chưa được đo.

## Hệ quả

Đường đọc là khung đánh giá, bản demo, kế hoạch rồi câu hỏi và câu trả lời; nguồn chỉ mở khi cần kiểm bằng chứng.
PR đổi cách chấm sửa cả khung và ADR liên quan; mỗi vòng kết thúc bằng trang Lark dựng từ khung và bản demo.
Thí nghiệm vẫn tùy chọn, nhưng tổng kết phải nói rõ phần chưa đo; xem lại cách trình bày khi người đọc vẫn không tìm được câu trả lời trong hai bước.
