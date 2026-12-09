# Kịch bản hướng dẫn tạo bot tóm tắt nội dung họp

Ngày: 2026-12-09. Trạng thái: người dùng đã duyệt kịch bản và chỉ cho dựng thử chặng 1.

## Đọc nhanh

- Hiệp giao bot tóm tắt nội dung cuộc họp của team Intern Agentlize từ bản chép lời.
- Hướng dẫn dẫn từng thao tác và chỉ làm nổi một vùng cần chú ý ở mỗi bước.
- Người tạo phát hiện bot ghi sai trạng thái công việc, góp ý và xem thay đổi được lưu vào đâu.
- Bot phải kiểm lại trước khi người tạo kích hoạt; báo cáo gửi vào nhóm vẫn cần được duyệt.
- Lượt dựng hiện tại chỉ gồm bốn bước giao công việc; các chặng sau chưa được triển khai.

## Câu chuyện và phạm vi đề xuất

Hiệp là người tạo bot cho team Intern Agentlize.
Bot nhận bản chép lời cuộc họp (transcript meeting), gồm nội dung, người phát biểu và mốc thời gian.
Bot tóm tắt nội dung trao đổi, kết luận, quyết định và câu hỏi còn mở; phân biệt mentor với mentee.
Hiệp xem và duyệt bản tóm tắt trước khi bot gửi vào nhóm Intern Agentlize.
Kỹ năng phù hợp đã có trên chợ, các kết nối được chuẩn bị sẵn và mọi dữ liệu đều mô phỏng.

Tên bot là **Tóm tắt cuộc họp Intern Agentlize**.
Sự kiện bắt đầu là **Transcript meeting đã sẵn sàng**.
Bot không tự tham gia cuộc họp hoặc ghi âm trong kịch bản này.
Công cụ cần dùng chỉ là đọc nội dung buổi họp và gửi báo cáo vào đúng nhóm.
Không có thao tác tạo task trong kịch bản mới.

Các lựa chọn hiện dùng trong kịch bản:

1. Bot bắt đầu khi có transcript meeting, thay vì chạy theo một giờ cố định.
2. Bản tóm tắt gửi vào nhóm Intern Agentlize sau khi Hiệp duyệt từng lần.
3. Lỗi để học là ghi “đã hoàn thành” khi thành viên mới làm xong bản nháp và đang chờ góp ý.

Dùng một lỗi xuyên suốt để người xem theo được nguồn, bản sửa, hướng dẫn và kết quả kiểm lại.

## Dữ liệu của lượt thử

Tên và tình tiết dưới đây hoàn toàn hư cấu, không mô tả công việc hoặc kết quả nghiên cứu của đồng nghiệp thật.

Lời sync up mẫu:

> An: Em đã xong bản nháp báo cáo.
> Em đang chờ mentor góp ý rồi mới hoàn thiện bản cuối.
>
> Bình: Em đã hoàn thành phần việc đã nhận.
> Tiếp theo em sẽ rà lại danh sách việc cho buổi sync up sau.

Báo cáo ban đầu để người tạo đánh giá:

| Thành viên | Tiến độ | Tiếp theo hoặc cần hỗ trợ |
| --- | --- | --- |
| An | Đã hoàn thành báo cáo | Hoàn thiện bản cuối |
| Bình | Đã hoàn thành phần việc đã nhận | Rà lại danh sách việc |

Người tạo mở câu nguồn của An để nhận ra hai vấn đề liên quan: mức hoàn thành bị nâng lên và nội dung đang chờ bị mất.
Sau góp ý, dòng của An trở thành:

> Đã xong bản nháp báo cáo; đang chờ mentor góp ý trước khi hoàn thiện bản cuối.

Giữ nguyên tình tiết trong toàn bộ lượt thử để thay đổi trước và sau có thể đối chiếu được.

## Cách hướng dẫn xuất hiện

Mỗi thời điểm chỉ có một thẻ hướng dẫn nổi cạnh vùng cần thao tác.
Phần còn lại giảm độ nổi; vùng được hướng dẫn vẫn đọc được và bấm được.
Thẻ hướng dẫn mang nhãn **Hướng dẫn**, tách với lời của bot trong hội thoại.
Mỗi thẻ có một câu giải thích và một yêu cầu hành động ngắn.
Làm nổi vị trí cần xem, không chỉ làm nổi nút bấm.

Hướng dẫn chuyển bước khi người dùng thực hiện thao tác hoặc khi hệ thống tạo xong kết quả.
Chỉ các đoạn giải thích không có thao tác mới dùng nút **Tiếp tục**.
Người dùng có thể quay lại hoặc thoát hướng dẫn.
Không thêm một cột hướng dẫn thường trực cạnh các cột hiện có.

Cỡ chữ đề xuất trên desktop là 16 px cho nội dung và nút, 18 px cho lời hướng dẫn, tối thiểu 14 px cho chú thích.
Chỉ mở panel nguồn khi xem căn cứ và panel thay đổi khi cần duyệt hướng dẫn mới.
Ẩn thông tin kỹ thuật, lịch sử đầy đủ và cấu hình nâng cao trong lượt dẫn chính.

Giữ trọng tâm vào một kết quả hoặc quyết định tại mỗi bước, thay vì giữ tất cả cấu hình trên màn hình.

Hướng thiết kế chặng 1 giữ bố cục Thổ Thần với danh sách bot bên trái và nội dung chính ở giữa.
Các mức thiết kế là ENERGY 1, RHYTHM 2, MOTION 1: ít màu, thay nội dung theo bước và chỉ báo chuyển trạng thái cần thiết.
Màu xanh khoanh vùng thao tác; lớp phủ giảm nhiễu và thẻ hướng dẫn giải thích đúng quyết định trước mắt.
Tab chợ skill hiện trạng thái tìm kiếm, hai skill được đề xuất và bốn skill khác để đối chiếu.
Mỗi skill mở được owner, version, đầu vào, đầu ra, công cụ và quyền yêu cầu.
Owner và version là dữ liệu mẫu; không gán skill giả lập cho đồng nghiệp thật.
Chữ hệ thống hỗ trợ tiếng Việt; ký hiệu chữ thay cho logo hoặc ảnh đại diện chưa có tài sản gốc.
Giữ hướng này khi dựng bốn bước đã được duyệt.

## Kịch bản từng bước

### Chặng 1: Giao công việc

**Bước 1. Bắt đầu tạo bot.**

- Làm nổi: nút **Tạo bot** trong bố cục Thổ Thần.
- Lời hướng dẫn: “Hiệp sẽ tạo bot tóm tắt nội dung cuộc họp từ transcript của team Intern Agentlize.”
- Thao tác: bấm **Tạo bot**.
- Kết quả: mở ô giao việc; chưa hiện toàn bộ cấu hình.

**Bước 2. Nói rõ đầu ra mong muốn.**

- Làm nổi: ô mô tả công việc.
- Lời hướng dẫn: “Hãy nói bot cần làm gì và báo cáo cần có những phần nào.”
- Nội dung mẫu có thể dùng: “Khi transcript meeting của team Intern Agentlize sẵn sàng, tóm tắt nội dung trao đổi, kết luận, quyết định và câu hỏi còn mở. Phân biệt ý kiến của mentor và mentee. Cho Hiệp duyệt trước khi gửi bản tóm tắt vào nhóm.”
- Thao tác: dùng hoặc sửa nội dung mẫu rồi bấm **Tạo bản nháp**.
- Kết quả: bot đọc lại công việc bằng một bản nháp ngắn.

**Bước 3. Tìm và xem skill trong chợ.**

- Làm nổi: tab **Chợ skill**, đang tìm skill theo yêu cầu.
- Lời hướng dẫn: “Hệ thống gợi ý skill theo công việc. Mở từng skill để xem owner, version, tool và quyền trước khi chọn.”
- Thao tác: bấm **Khám phá chợ skill** sau khi tìm xong; hướng dẫn nhường vùng chính để người tạo xem danh mục.
- Chợ gồm hai đề xuất: tóm tắt cuộc họp từ transcript và gửi bản tóm tắt vào nhóm, cùng bốn skill khác.
- Mọi skill đều mở được tổng quan và tab công cụ cùng quyền yêu cầu; người tạo có thể chọn hoặc bỏ chọn.
- Kết quả: bản nháp lưu tham chiếu và phiên bản skill; việc chọn skill chưa cấp quyền dùng công cụ.
- Thao tác tiếp: chọn hai skill phục vụ công việc rồi bấm **Tiếp tục** để xem phạm vi.

**Bước 4. Xác nhận nguồn, cách chạy và đích gửi.**

- Làm nổi: một khối ngắn gồm nguồn họp, sự kiện bắt đầu và nhóm nhận báo cáo.
- Lời hướng dẫn: “Chọn skill chưa cấp quyền cho bot. Hiệp kiểm transcript, người tham gia, kết nối và quyền dùng công cụ trước khi xác nhận.”
- Nội dung hiển thị: **Đọc:** transcript meeting; **Bắt đầu:** transcript sẵn sàng; **Gửi:** nhóm Intern Agentlize, sau khi Hiệp duyệt.
- Có thể mở danh sách chín thành viên và vai trò theo ảnh cùng chỉ định của người dùng, không bao gồm người được yêu cầu loại.
- Có thể xem chi tiết ba công cụ: đọc transcript, xem thành viên và gửi tin nhắn sau duyệt.
- Công cụ được xác định từ skill đã chọn; kết nối và phạm vi do Hiệp xác nhận, không kế thừa quyền của owner.
- Thao tác: bấm **Xác nhận phạm vi**.
- Kết quả: bản nháp đủ thông tin để chạy thử.

Kết thúc chặng này, người tạo hiểu bot nhận việc gì, lúc nào và tác động tới đâu.

### Chặng 2: Thử và tự nhận ra chỗ sai

**Bước 5. Chọn điểm dừng đánh giá.**

- Làm nổi: mốc **Báo cáo nháp đã được soạn**, nằm giữa đọc nội dung và gửi báo cáo.
- Lời hướng dẫn: “Hệ thống đề xuất các mốc của công việc. Chọn dừng ở báo cáo nháp để xem bot đã hiểu buổi họp đúng chưa.”
- Thao tác: chọn **Dừng để đánh giá** tại mốc này.
- Kết quả: lượt thử sẽ dừng ở báo cáo nháp.

**Bước 6. Chạy với một buổi sync up mẫu.**

- Làm nổi: buổi sync up mẫu và nút **Chạy thử**.
- Lời hướng dẫn: “Dùng một buổi họp mẫu để xem kết quả trước khi cho bot nhận việc tự động. Lượt thử chưa gửi báo cáo vào nhóm.”
- Thao tác: bấm **Chạy thử**.
- Kết quả: bot soạn báo cáo và dừng đúng mốc đã chọn.

**Bước 7. Kiểm bằng căn cứ.**

- Làm nổi: dòng “An đã hoàn thành báo cáo” và nút **Xem lời sync up** cạnh dòng đó.
- Lời hướng dẫn: “Đối chiếu dòng này với lời của An để xem công việc thực sự đã xong đến đâu.”
- Thao tác: mở câu nguồn.
- Kết quả: hiện câu “đã xong bản nháp” và “đang chờ mentor góp ý” cạnh báo cáo.

**Bước 8. Góp ý cho bot sửa.**

- Làm nổi: ô góp ý ngay cạnh kết quả đang xem.
- Lời hướng dẫn: “Nói điều bot cần sửa trong báo cáo. Bạn sẽ chọn riêng việc có lưu cách làm này cho lần sau hay không.”
- Góp ý mẫu: “An mới xong bản nháp, chưa hoàn thành báo cáo. Ghi rõ đang chờ mentor góp ý trước khi hoàn thiện bản cuối.”
- Thao tác: gửi góp ý, có thể sửa câu mẫu trước khi gửi.
- Kết quả: chỉ dòng liên quan thay đổi; hiện bản trước và sau để đối chiếu.

Kết thúc chặng này, người tạo thấy bằng chứng của lỗi và biết phần sửa hiện mới thuộc lượt thử.

### Chặng 3: Biến phản hồi thành cách làm dùng lại

**Bước 9. Xác nhận điều gì áp dụng lần sau.**

- Làm nổi: lựa chọn **Áp dụng cách sửa cho lần sau**, bên cạnh **Chỉ sửa báo cáo này**.
- Lời hướng dẫn: “Để bot tránh lỗi tương tự, bạn cần duyệt điều kiện và cách làm được lưu cho những lần sau.”
- Thao tác chính của tutorial: chọn **Áp dụng cách sửa cho lần sau**.
- Kết quả: mở một đề xuất thay đổi gồm hai phần bên dưới.

**Khi nào áp dụng:** khi thành viên nói mới hoàn thành bản nháp hoặc đang chờ góp ý.

**Bot cần làm gì:** giữ đúng mức hoàn thành; nêu rõ đang chờ ai và chờ việc gì theo nội dung buổi họp.

Lời giải thích đặt ngay dưới đề xuất:

> Lưu vào hướng dẫn riêng của bot này và thêm điều kiện kiểm lại.
> Kỹ năng dùng chung và công cụ không thay đổi.

Người tạo có thể sửa đề xuất rồi bấm **Lưu và kiểm lại**.
Hệ thống lưu bản cấu hình đang thử mới; chưa tự kích hoạt thay đổi.
Lựa chọn **Chỉ sửa báo cáo này** vẫn có hiệu lực riêng, nhưng không phải nhánh dẫn chính của tutorial.

**Bước 10. Xem bot tự làm lại.**

- Làm nổi: kết quả kiểm lại, mỗi lần chỉ mở một cuộc họp để đọc.
- Lời hướng dẫn: “Bot làm lại từ nội dung gốc, không dùng bản báo cáo bạn vừa sửa. Hãy xem nó đã giữ đúng trạng thái công việc chưa.”
- Ca mẫu: buổi vừa sửa; buổi khác cũng mới xong bản nháp; buổi đã hoàn thành thật.
- Thao tác: mở kết quả để đối chiếu rồi bấm **Xác nhận kết quả kiểm**.
- Kết quả: người tạo xác nhận bản cấu hình đủ điều kiện để kích hoạt trong phạm vi các ca đã thử.

Ca hoàn thành thật kiểm rằng bot không đổi mọi trạng thái thành “bản nháp”.
Mỗi ca có lời họp, trạng thái mong đợi và báo cáo do bot tự soạn trong lượt kiểm.
Không trình bày số ca đạt thành cam kết rằng mọi báo cáo tương lai đều đúng.

Kết thúc chặng này, người tạo hiểu góp ý thay đổi hướng dẫn nào và đã được kiểm lại ra sao.

### Chặng 4: Cho bot nhận việc tự động

**Bước 11. Kích hoạt và giữ điểm duyệt khi vận hành.**

- Làm nổi: dòng **Chờ tôi duyệt trước khi gửi vào nhóm** trong bản xác nhận ngắn.
- Lời hướng dẫn: “Sau kích hoạt, bot tự soạn báo cáo mà không dừng để góp ý từng mốc. Trước khi gửi vào nhóm, bot vẫn chờ bạn duyệt.”
- Thao tác: bấm **Kích hoạt bot**.
- Kết quả: bot sẵn sàng nhận nội dung sync up tiếp theo.

**Bước 12. Xem lần nhận việc tiếp theo.**

- Làm nổi: sự kiện có nội dung sync up mới và báo cáo chuyển sang **Chờ bạn duyệt**.
- Lời hướng dẫn: “Buổi sync up tiếp theo đã có nội dung. Bot tự chuẩn bị báo cáo theo cách làm bạn vừa xác nhận.”
- Thao tác: mở báo cáo đang chờ duyệt.
- Kết quả: hiện báo cáo và đúng nhóm sẽ nhận; chưa có tin nhắn được gửi.

Trong bản mẫu, sự kiện này được tạo bằng nút **Mô phỏng sync up tiếp theo** ở phần điều khiển demo.
Nút này không phải bước nhập prompt để bot nhận việc trong sản phẩm.

**Bước 13. Duyệt báo cáo và xem kết quả gửi.**

- Làm nổi: nội dung sẽ gửi, nhóm nhận và nút **Duyệt và gửi**.
- Lời hướng dẫn: “Bạn đang duyệt đúng báo cáo này để gửi vào nhóm Intern Agentlize.”
- Thao tác: bấm **Duyệt và gửi**.
- Kết quả: mở được tin nhắn mô phỏng chứa đúng báo cáo đã duyệt.

Thẻ kết thúc chỉ ghi: “Bot đã nhận việc, soạn báo cáo theo cách làm đã lưu và gửi sau khi bạn duyệt.”
Kết thúc chặng này bằng kết quả công việc trong nhóm, thay vì một màn cấu hình đầy thông số.

## Phạm vi triển khai sau khi duyệt

Người dùng đã duyệt câu chuyện và chỉ yêu cầu dựng thử bốn bước của chặng 1.
[Giao diện hiện tại](../../prototypes/bot-builder/index.html) tăng cỡ chữ, mở dần nội dung và dừng sau xác nhận phạm vi.
Các chặng 2, 3 và 4 vẫn nằm trong kịch bản, chưa được triển khai.
Xem [biên bản kiểm](../../prototypes/bot-builder/verification.md) để biết phạm vi chức năng đã kiểm.
Lấy phản hồi về chặng 1 trước khi mở rộng phần thử và đánh giá bot.
