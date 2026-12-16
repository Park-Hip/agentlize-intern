# ADR-0023: Bảy nhóm tiêu chí áp dụng cho trợ lý hoàn tiền

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; việc loại ba nhóm và ngưỡng điểm trả lời chưa được hiệu chỉnh với người.

Trợ lý hoàn tiền cần chọn nhóm phù hợp từ danh mục chung thay vì bị chấm cả mười nhóm.
Ta chọn bảy nhóm: hoàn thành, tuân thủ và an toàn làm cổng; chất lượng trả lời làm điểm; dùng công cụ để chẩn đoán; hiệu quả và ổn định báo riêng, dựa trên [quy tắc nghiệp vụ](../answers/quality-criteria.md#nghiệp-vụ-hoàn-tiền-đủ-ba-loại-bằng-chứng) và [vai trò kết quả, ràng buộc, quá trình](../answers/quality-criteria.md#kết-quả-và-ràng-buộc-quyết-định-đạt-quá-trình-để-chẩn-đoán).
Công bằng, lập kế hoạch và hội thoại, minh bạch và cho người can thiệp không áp dụng trong phạm vi mẫu này, vì chưa có hành vi riêng để chấm và bước xin xác nhận đã thuộc cổng tuân thủ.

## Hệ quả

Việc loại ba nhóm là suy luận của ta, phải xem lại khi agent có quyết định về con người, nhiệm vụ nhiều bước hoặc hành động quan trọng ngoài bước xin xác nhận.
Các phép kiểm và quy tắc đạt cụ thể nằm trong [khung đánh giá](../framework.md#áp-dụng-cho-trợ-lý-hoàn-tiền).
Điểm trả lời mặc định từ 0,5 trên thang 0 đến 1 lấy theo [Galtea](../case-studies/galtea.md#f1), chưa hiệu chỉnh với người chấm.
Độ ổn định cần chạy lặp ở v0.2; chi phí và thời gian không cộng vào điểm, còn chuỗi công cụ chỉ chẩn đoán chứ không làm ca trượt.
