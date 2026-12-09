# Bot tóm tắt nội dung họp từ transcript

Ngày: 2026-12-09. Trạng thái: đã dựng thử chặng 1 theo kịch bản được duyệt; các chặng thử và đánh giá chưa triển khai.

## Đọc nhanh

- Hiệp giao bot tóm tắt nội dung trao đổi, kết luận, quyết định và câu hỏi còn mở từ bản chép lời cuộc họp.
- Bản mẫu chỉ dẫn bốn bước: tạo bot, mô tả việc, dùng kỹ năng có sẵn và xác nhận phạm vi.
- Mỗi bước làm nổi một vùng, có giải thích ngắn và chuyển tiếp khi người dùng thực hiện thao tác.
- Kết quả là bản nháp đã lưu; bot chưa chạy hoặc gửi tin.
- Bước tiếp theo là lấy phản hồi về bốn bước này trước khi dựng phần thử và đánh giá.

## Công việc được giao

Tên bot là **Tóm tắt cuộc họp Intern Agentlize**.
Nguồn là bản chép lời cuộc họp (transcript meeting), gồm người phát biểu, nội dung và mốc thời gian.
Bot cần tóm tắt nội dung trao đổi, kết luận, quyết định và câu hỏi còn mở theo transcript.
Hiệp là người tạo bot, cấp kết nối và duyệt bản tóm tắt trước khi gửi vào nhóm Intern Agentlize.
Danh sách thành viên theo ảnh và phân vai do người dùng cung cấp: năm mentor và bốn mentee, gồm Hiệp.
Danh sách không chứa thành viên được người dùng yêu cầu loại.

Kỹ năng phù hợp đã có trên chợ; việc tạo kỹ năng không thuộc bản mẫu này.
Nội dung họp và kết nối được giả định đã sẵn sàng.
Bản mẫu không tham gia cuộc họp hoặc ghi âm, không tạo task và không gọi dịch vụ bên ngoài.
Giữ công việc ở tổng hợp báo cáo để người xem tập trung vào việc giao bot một nhiệm vụ rõ ràng.

## Thành phần được xác nhận trong chặng 1

| Thành phần | Giá trị hoặc thao tác trong bản mẫu |
| --- | --- |
| Công việc | Người tạo nhập mô tả, dùng hoặc sửa gợi ý rồi xác nhận tạo bản nháp |
| Kỹ năng có sẵn (skill) | Chọn Tóm tắt cuộc họp từ transcript và Gửi bản tóm tắt vào nhóm trong chợ mẫu |
| Người quản lý và phiên bản | Mỗi skill hiện owner và version; bản nháp lưu đúng tham chiếu đã chọn |
| Nguồn đọc | Transcript meeting và danh sách người tham gia thuộc team Intern Agentlize |
| Điều kiện chạy | Transcript meeting đã sẵn sàng |
| Đích nhận | Nhóm Intern Agentlize |
| Phạm vi được giao | Chỉ đọc và gửi trong phạm vi team đã chọn; gửi sau khi người tạo duyệt |
| Trạng thái | Bản nháp đã lưu, chưa được kích hoạt |

Lựa chọn kỹ năng chỉ bổ sung yêu cầu công cụ, không tự tạo quyền thực thi.
Owner quản lý skill; Hiệp cấp kết nối và xác nhận phạm vi cho bot.
Vai trò mentor hoặc mentee giúp hiểu người phát biểu, không tự cấp quyền công cụ.
Giao diện xác nhận phạm vi mô phỏng; chưa kiểm hoặc thực thi quyền trên một kết nối thật.
Phần hướng dẫn riêng, điểm dừng đánh giá và ca kiểm sẽ xuất hiện ở các chặng sau theo [kịch bản](bot-syncup-tutorial.md).
Không đưa toàn bộ thành phần kỹ thuật lên màn hình giao việc.

## Bốn bước đã dựng

1. Làm nổi nút **Tạo bot**, giới thiệu công việc sẽ giao.
2. Làm nổi ô mô tả và nút tạo bản nháp; nội dung sửa được và được đọc lại ở bước sau.
3. Mở tab chợ skill, hiện trạng thái tìm kiếm, hai đề xuất và bốn skill khác để người tạo xem và chọn.
4. Làm nổi nguồn, điều kiện chạy, đích gửi và công cụ để Hiệp xác nhận phạm vi.

Sau bước 4, giao diện hiện bản nháp đã lưu và dừng.
Người dùng có thể xem lại phạm vi, đi lại hướng dẫn hoặc đặt lại bản mẫu.
Quay lại hay tắt hướng dẫn giữ nội dung đã nhập; thay đổi công việc cần gắn kỹ năng và xác nhận lại.
Chữ nội dung và nút là 16 px, lời hướng dẫn 18 px, chú thích tối thiểu 14 px.
Giữ chặng 1 độc lập để nhận phản hồi trước khi mở rộng giao diện.

## Chợ skill và công cụ

Mỗi skill mở được tổng quan, owner, version, đầu vào, đầu ra, cách làm và tab công cụ cùng quyền yêu cầu.
Các owner và version là dữ liệu mẫu; không gán tác giả skill cho đồng nghiệp thật.
Chợ có tìm kiếm theo tên, mô tả hoặc owner; các skill không được đề xuất vẫn mở xem và chọn được.
Hai skill được đề xuất phục vụ công việc đã giao; bốn skill còn lại giúp người xem đối chiếu sự phù hợp.
Tìm kiếm và đề xuất được mô phỏng bằng danh mục cố định, chưa gọi hệ thống hiểu yêu cầu thật.

| Công cụ | Skill cần dùng | Phạm vi xác nhận |
| --- | --- | --- |
| Đọc transcript, `meetings.get_transcript` | Tóm tắt cuộc họp | Chỉ cuộc họp thuộc team Intern Agentlize |
| Xem thành viên, `directory.get_team_members` | Tóm tắt cuộc họp | Chỉ tên và vai trò trong team |
| Gửi tin nhắn, `messages.post_group` | Gửi bản tóm tắt vào nhóm | Chỉ nhóm Intern Agentlize và sau khi Hiệp duyệt đúng nội dung |

Thêm hoặc bỏ skill làm danh sách công cụ thay đổi theo yêu cầu của skill đã chọn.
Thay đổi lựa chọn làm mất xác nhận phạm vi cũ; bản nháp chỉ lưu phạm vi mới khi Hiệp xác nhận lại.
Các công cụ và phạm vi ở đây là mô hình giao diện, chưa có kết nối hoặc kiểm soát quyền thật.
Giữ phân biệt owner của skill, yêu cầu công cụ và quyền Hiệp giao cho bot khi nhận phản hồi về bản mẫu.

## Nội dung skill dùng chung

[Skill mẫu](../../prototypes/bot-builder/skills/meeting-summary/SKILL.md) dùng khai báo YAML có tên và mô tả, tiếp theo là hướng dẫn Markdown.
Đây là cấu trúc của [Agent Skills](https://agentskills.io/specification); tên tool minh họa là liên kết riêng của nền tảng.
Skill mô tả sáu bước, điều kiện dùng tool ở bước 1 và 2, đầu ra và cách đối chiếu nguồn.
Phản hồi về độ dài, thứ tự và mức ưu tiên tại điểm đánh giá sẽ được đề xuất cho hướng dẫn riêng của bot.
Skill chung vẫn giữ chuẩn trung thực với nguồn; cá nhân hóa không thay ý nghĩa của phát biểu hoặc quyết định.
Giao diện chi tiết cho đọc nguyên nội dung `SKILL.md`; phép kiểm so khớp nội dung hiển thị với tệp nguồn.
Việc thực thi tool và quyền vẫn do nền tảng kiểm soát, không được bảo đảm chỉ bằng nội dung skill.

## Phản hồi thay đổi bot ở đâu

Các chặng sau trong [kịch bản đã duyệt](bot-syncup-tutorial.md) sẽ minh họa lỗi ghi “đã hoàn thành” khi thành viên mới xong bản nháp.
Sửa báo cáo một lần chỉ thay kết quả của lần chạy đó.
Áp dụng cho lần sau cần người tạo xác nhận điều kiện, hướng dẫn riêng và tiêu chí kiểm lại của bot.
Kỹ năng dùng chung và mã công cụ không được sửa bởi phản hồi này.
Bot phải làm lại từ nguồn gốc rồi người tạo xác nhận trước khi kích hoạt thay đổi.
Những hành vi này mới nằm trong kịch bản, chưa có trong giao diện chặng 1.

## Mở và kiểm bản mẫu

Bản mẫu giao diện nằm riêng ở [prototypes/bot-builder](../../prototypes/bot-builder/README.md), gồm giao diện, skill mẫu, kịch bản kiểm và [biên bản kiểm](../../prototypes/bot-builder/verification.md).
Mọi kết nối và thao tác trong bản mẫu đều mô phỏng; tiến trình chỉ lưu trong trình duyệt.
Kiểm khả năng hiểu với người dùng theo [chỉ số chung](../problem/problem-statement.md#7-đo-gì); kết quả tự động chưa chứng minh tính dễ dùng.
