# Chọn câu chuyện đủ thật cho bản mẫu đánh giá bot

Ngày: 2026-12-09. Trạng thái: đã đề xuất hồ sơ thanh toán, sau đó bản mẫu chuyển sang bot tóm tắt cuộc họp nên hướng này không được dựng.

## Đọc nhanh

- Câu chuyện đổi một mức bồi thường chưa thể hiện đủ cách nhân sự đánh giá công việc của bot.
- Một hồ sơ thanh toán có nhiều chứng từ, căn cứ đối chiếu và người chịu trách nhiệm duyệt.
- Đề xuất bot gom hồ sơ, đối chiếu khoản đã ứng, soạn đề nghị và chuyển người duyệt.
- Người đánh giá sửa căn cứ và cách đối chiếu, rồi xem bot áp dụng trên hồ sơ khác.
- Cùng ngày, bản mẫu chuyển sang [bot tóm tắt cuộc họp](../design/bot-syncup-tutorial.md) vì người xem tự đối chiếu được với lời họp; hồ sơ thanh toán không được dựng.

## Câu hỏi và cách làm

Câu hỏi là chọn nghiệp vụ nào giúp người xem đánh giá được chất lượng công việc qua kết quả và căn cứ cụ thể.
Phản hồi về bản mẫu trước cho thấy chuyện đổi từ 30 sang 40 kim cương chưa đủ thuyết phục.
Đây là phản hồi chọn câu chuyện, chưa phải kết quả đo bằng buổi thử người dùng.

Lượt đọc ngày 2026-12-09 dùng TinyFish tìm và đọc trang thông thường, không dùng nghiên cứu sâu.
Bốn truy vấn sàng lọc công việc báo cáo dự án và đối chiếu hóa đơn, chứng từ nhận hàng, khoản ứng trước.
Tập URL từ kết quả tìm kiếm và trang đọc có 40 phần tử duy nhất.
Bốn trang trả nội dung đầy đủ; một trang Asana chỉ trả khung tải, một trang Asana trả lỗi rỗng.
Chỉ dùng nội dung đã đọc để lập luận.
Bản thu thô giữ trong `scratch/prototype-reference/scenario-evidence.json`, được Git bỏ qua.

Cấp bằng chứng là B cho mô tả của nhà cung cấp, theo [quy ước nghiên cứu](../README.md#cấp-bằng-chứng).
Các lựa chọn nghiệp vụ cụ thể vẫn là giả thuyết thiết kế cần người làm nghề kiểm lại.
Kết quả đủ để thay câu chuyện minh họa, chưa xác nhận nhu cầu hoặc mức tiết kiệm thời gian.

## Đối chiếu ba hướng

| Hướng | Công việc và kết quả có thể quan sát | Nhận định cho bản mẫu |
| --- | --- | --- |
| Làm ca bồi thường thật hơn | Đọc thông báo sự cố, điều kiện đủ bồi thường, lịch sử đã cấp và phương án gửi người chơi | Giữ được ngữ cảnh dự án nhưng cần thêm căn cứ nghiệp vụ để thoát khỏi chuyện đổi con số |
| Báo cáo dự án định kỳ | Gom thông tin nhiều nơi, tóm tắt tiến độ, rủi ro và việc tiếp theo | Dễ hiểu, có phần nhận xét định tính; cần chính sách riêng để đánh giá chuẩn hoàn thành |
| Đối chiếu hồ sơ thanh toán | Kiểm liên kết giữa chứng từ, khoản ứng trước và số còn phải trả; soạn đề nghị có căn cứ | Kết quả gồm hồ sơ và lập luận; có điểm duyệt rõ, khớp ví dụ tài chính của dự án |

[Asana](https://asana.com/resources/how-project-status-reports) mô tả báo cáo tiến độ phải tổng hợp từ nhiều nguồn, nêu rủi ro và gắn liên kết chi tiết.
Đây là một phương án có cơ sở, không phải hướng bị bác bỏ vì thiếu công việc thực tế.
Đề xuất chọn hồ sơ thanh toán cho lượt dựng hiện tại để người xem đối chiếu được từng kết luận với chứng từ.

## Bằng chứng về đối chiếu trước thanh toán

[Oracle](https://docs.oracle.com/en/cloud/saas/procurement/26d/oapro/match-approval-level-options.html) mô tả đối chiếu đơn mua, hóa đơn và chứng từ nhận hàng trước khi hóa đơn được trả.
Đây là ví dụ về cơ chế đối chiếu trong phần mềm, không là quy trình bắt buộc cho mọi loại hợp đồng dịch vụ.
[Oracle Payables](https://docs.oracle.com/en/cloud/saas/financials/25d/fappp/prepayments.html) còn phân biệt khoản ứng trước và việc áp dụng khoản đó vào hóa đơn.
Cách thể hiện trên hóa đơn ảnh hưởng việc đối chiếu; không thể lấy tổng hóa đơn rồi trừ mọi khoản ứng một cách máy móc.
[Tài liệu thao tác](https://docs.oracle.com/en/cloud/saas/financials/26d/farfa/op-invoices-action-applyprepayments-post.html) có các trường nhận diện hóa đơn, nhà cung cấp và khoản ứng được áp dụng.

Ý nghĩa cho bản mẫu là nhân sự cần kiểm cả chứng từ liên quan và căn cứ của số đề nghị.
Khả năng đối chiếu đã có trong phần mềm thị trường; điểm cần thử của dự án là nhân sự tự thiết lập, đánh giá và cải thiện bot.
Không dùng bản mẫu này làm quy trình hạch toán hoặc hướng dẫn thuế ngoài dữ liệu mô phỏng đã định nghĩa.

## Đề xuất cụ thể cho câu chuyện

Người tạo là kế toán thanh toán, cần chuẩn bị đề nghị từ hồ sơ đã được nhân sự gửi vào hàng đợi.
Kỹ năng đã có trên chợ; nguồn, quyền và chứng từ mẫu đều được chuẩn bị sẵn.
Một hồ sơ gồm hợp đồng, hóa đơn, biên bản nghiệm thu và sổ theo dõi khoản ứng.
Mỗi chứng từ có mã, ngày, bên liên quan và đoạn nội dung để người xem mở đối chiếu.

Bot đầu tiên chỉ dựa vào tổng hóa đơn khi soạn khoản đề nghị.
Người đánh giá chỉ ra căn cứ hợp đồng và khoản ứng chưa được đối chiếu trong phương án.
Phản hồi có điều kiện bổ sung cách kiểm hồ sơ, nguồn cần dùng và cách giải thích số còn phải trả.
Bot tự kiểm lại trên các hồ sơ chuẩn bị sẵn, giữ điểm duyệt nghiệp vụ trước khi chuyển khoản đề nghị sang trạng thái được duyệt.

Các hồ sơ, số tiền và điều khoản đều hư cấu; thiết kế chi tiết đã bỏ khi bản mẫu chuyển sang bot tóm tắt cuộc họp.
Đây là nội dung công việc bình thường của ca minh họa; các tình huống ngoại lệ vẫn để ngoài phạm vi giao diện hiện tại.
Kết quả cần đánh giá gồm đúng căn cứ, đúng đề nghị, đủ chứng từ và đúng điểm dừng, thay vì chỉ một con số cuối.

## Nguồn và đoạn đối chiếu

Ngày đọc chung là 2026-12-09; ngày nguồn ghi theo trang khi có.
Các đoạn ngắn được kiểm lại bằng [kịch bản nguồn](../checks/prototype-scenarios.sh).

| Nguồn | Ngày nguồn | Đoạn đối chiếu ngắn |
| --- | --- | --- |
| [Asana: Status reports](https://asana.com/resources/how-project-status-reports) | Trang ghi 2026-10-28 | `Add links to other documents or resources` |
| [Oracle: Match levels](https://docs.oracle.com/en/cloud/saas/procurement/26d/oapro/match-approval-level-options.html) | Bản 26d | `Purchase order, receipt, and invoice quantities must match` |
| [Oracle: Prepayments](https://docs.oracle.com/en/cloud/saas/financials/25d/fappp/prepayments.html) | Bản 25d | `You must fully pay a prepayment before you can apply it.` |
| [Oracle: Apply prepayments](https://docs.oracle.com/en/cloud/saas/financials/26d/farfa/op-invoices-action-applyprepayments-post.html) | Bản 26d | `The unique number of the prepayment invoice` |

Kết quả cập nhật Q-12 (kịch bản đủ sát công việc) trong [danh mục câu hỏi](../questions.md).
Nếu quay lại câu chuyện tài chính, bắt đầu từ bảng đối chiếu ba hướng ở trên và cho người làm nghiệp vụ xác nhận bộ chứng từ trước khi dựng.
