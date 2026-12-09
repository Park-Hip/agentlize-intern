# Kiểm giao diện hướng dẫn giao việc cho bot

Ngày: 2026-12-09. Trạng thái: chín nhóm kiểm chặng 1 đạt, gồm chợ skill và phạm vi công cụ; chưa thử với người dùng thật.

## Đọc nhanh

- Bản mẫu chỉ dựng chặng giao việc cho bot tóm tắt nội dung họp từ bản chép lời, với Hiệp là người tạo.
- Chữ lớn hơn và mỗi bước chỉ làm nổi một vùng cần thao tác.
- Đã kiểm đi tiếp, quay lại, tắt hướng dẫn, lưu bản nháp và mở lại trên trình duyệt.
- Bản mẫu dừng sau xác nhận phạm vi; chưa chạy bot hoặc gửi báo cáo.
- Bước tiếp theo là lấy phản hồi về chặng 1, chưa mở rộng sang các chặng còn lại.

## Phạm vi và bằng chứng

Người dùng đã duyệt [kịch bản](../../rd/design/bot-syncup-tutorial.md) và chỉ yêu cầu dựng thử chặng 1.
[Giao diện](index.html) là một tệp HTML độc lập, giữ bố cục Thổ Thần và không gọi dịch vụ ngoài.
Mobile không thuộc phạm vi theo chỉ định của người dùng.

Chạy từ gốc repo với Chrome và thư viện trình duyệt đã được cài trong `lab/`:

```powershell
node prototypes/bot-builder/check-ui.mjs
python tools/check-docs.py
git diff --check
```

[Kịch bản kiểm](check-ui.mjs) mở Chrome thật và ghi kết quả cùng ảnh vào `scratch/bot-ui/tutorial-checks/`.
Đó là tệp sinh ra khi chạy, không đưa vào git.
Phép thử không khởi động các dịch vụ Lab.

| Nhóm kiểm | Kết quả và bằng chứng |
| --- | --- |
| Bốn bước chính | PASS: sửa mô tả, gắn kỹ năng, xác nhận phạm vi và kết thúc bằng bản nháp |
| Lưu và sửa bản nháp | PASS: tải lại giữ dữ liệu; sửa công việc buộc gắn và xác nhận lại |
| Hướng dẫn và bàn phím | PASS: quay lại, đi lại, bật hoặc tắt; Tab, Enter và Escape hoạt động |
| Đặt lại | PASS: có xác nhận; hủy giữ nguyên bản nháp |
| Chợ skill | PASS: sáu skill có owner và version; mở tổng quan, công cụ; tìm kiếm, tìm lại và lọc owner hoạt động |
| Công cụ và thành viên | PASS: chọn skill không tự cấp quyền; thay lựa chọn cập nhật công cụ; đúng năm mentor và bốn mentee, gồm Hiệp |
| Bố cục desktop | PASS: 1280, 1480 và 1920 px không tràn ngang; thẻ hướng dẫn không che vùng thao tác hoặc bị cắt |
| Chữ và tương phản | PASS: nội dung 16 px, hướng dẫn 18 px, chú thích tối thiểu 14 px; vùng đọc được kiểm đạt tương phản |
| Chạy độc lập | PASS: mở trực tiếp HTML; không ghi nhận lỗi JavaScript, console hoặc yêu cầu dịch vụ bên ngoài |

Kết quả chỉ chứng minh các tương tác được kiểm hoạt động, chưa chứng minh người dùng hiểu hoặc hoàn thành tốt hơn.
Skill tóm tắt hiện có sáu bước dùng chung; giao diện cho đọc nội dung `SKILL.md` và nêu bước nào cần công cụ.
Phép kiểm so khớp nội dung hiển thị với tệp nguồn và xác nhận skill không gắn tên Hiệp hoặc cơ cấu mentor, mentee.
Đây là bản nội dung minh họa, chưa có kết quả thực thi bằng mô hình thật.

## Hướng thiết kế được áp dụng

ENERGY 1, RHYTHM 2, MOTION 1: ít màu, thay nội dung theo bước và chỉ báo chuyển trạng thái cần thiết.
Thanh bên giữ danh sách bot; vùng giữa chỉ chứa quyết định hiện tại.
Màu xanh đánh dấu vùng thao tác; thẻ hướng dẫn mang nhãn riêng để tách với nội dung của bot.
Lớp phủ giảm nhiễu; thẻ hướng dẫn đặt cạnh vùng nổi bật và chuyển khi người dùng thực hiện hành động.
Bóng chỉ phân lớp thẻ hướng dẫn hoặc hộp thoại.
Chữ hệ thống hỗ trợ tiếng Việt; chữ viết tắt thay cho logo hoặc ảnh đại diện chưa có tài sản gốc.
Giữ một vùng chú ý để đáp ứng phản hồi chữ nhỏ và thông tin gây ngộp của người dùng.
Ở chợ skill, thẻ hướng dẫn giới thiệu tab rồi nhường vùng chính để Hiệp mở các skill trong danh mục.
Chi tiết owner, version và công cụ nằm trong hộp thoại; bước xác nhận chỉ hiện phạm vi chính và liên kết xem sâu.

## Cổng kiểm antislop

### Điều kiện bắt buộc

- R-02 PASS: tệp giao diện không có dấu gạch dài.
- R-03 PASS trong phạm vi desktop: đã đo tràn ngang và vị trí thẻ hướng dẫn tại ba chiều rộng; mobile không thuộc phạm vi.
- R-17 PASS: số bước lấy từ bốn bước đã được duyệt; không có số liệu hiệu suất hoặc người dùng giả.
- R-18 PASS: không có lời chứng thực.
- R-23 PASS: bố cục được duyệt; chỉ dùng ký hiệu chữ và biểu tượng chức năng, không tạo ảnh hoặc danh tính giả.
- R-24 PASS: các đích danh sách bot, bản nháp, chợ skill, chi tiết công cụ và thành viên đều mở được.
- R-25 PASS: kiểm tương phản chữ ở vùng được làm nổi, thẻ hướng dẫn và màn bình thường; không coi nền bị che là vùng đọc.
- R-26 PASS: kịch bản ghi nhận các hành động bằng nút, biểu mẫu, tìm kiếm, chọn skill và mở nội dung chi tiết.
- R-27 PASS: đã kiểm màn chưa có bot, tạo bản nháp, đang tìm skill, tìm không có kết quả và lỗi mô tả trống.
- R-28 PASS: không có phần hỏi đáp quảng bá.
- R-32 PASS: có viền focus; giữ Tab trong vùng đang hướng dẫn; Escape tắt hướng dẫn hoặc đóng hộp thoại.
- R-33 PASS: thay đổi được viết trực tiếp trong mã nguồn; trình định dạng chỉ chuẩn hóa trình bày mã.
- R-34 PASS: chỉ có giao diện sáng, đã kiểm tất cả màn; không có nút chuyển sang giao diện chưa kiểm.
- R-35 PASS: chín nhóm kiểm đã chạy trên Chrome; ảnh từng bước và chi tiết skill được lưu bởi kịch bản.
- R-36 PASS: không có cam kết bảo mật, hiệu suất hoặc kết quả AI chưa đo.
- R-37 PASS: hướng tham khảo, cỡ chữ, kịch bản và phạm vi chặng 1 được xác nhận trước khi dựng.
- R-38 PASS: thành viên lấy từ chỉ định người dùng; skill, owner, version và kết nối được ghi rõ là dữ liệu mẫu.
- R-39 PASS: có nhãn trường, nút gốc, trạng thái vô hiệu hóa, vùng nội dung, thông báo và quy tắc giảm chuyển động.
- R-40 PASS: không có ảnh, thư viện hoặc phông chữ tải ngoài; không báo số đo hiệu suất chưa thu thập.

Kết luận: đủ điều kiện bàn giao chặng 1 để người dùng xem và phản hồi trong phạm vi mô phỏng.

### Mục đích của kỹ thuật trình bày

- R-01, R-07, R-10, R-13 PASS: không dùng chuyển màu, nền lưới, kính mờ hoặc phát sáng trang trí.
- R-04 PASS: biểu tượng chỉ loại nội dung, điều hướng, nguồn, điều kiện chạy hoặc phạm vi gửi.
- R-06 PASS: chữ hệ thống phục vụ đọc tiếng Việt; không dùng chữ trang trí cỡ lớn hoặc giãn chữ.
- R-08 PASS: chỉ dùng mũi tên cho quay lại hoặc phân cấp điều hướng.
- R-09 PASS: nhãn chặng, bước và bản nháp giúp người xem biết vị trí và trạng thái.
- R-12 PASS: bóng chỉ phân lớp thẻ hướng dẫn và hộp thoại; các vùng dữ liệu không có bóng.
- R-14 PASS: mỗi bước có cấu trúc theo nội dung; không thêm lưới thẻ tính năng.
- R-19 PASS: chỉ báo đang tạo bản nháp và đang tìm skill; thanh đang tìm dừng khi kết quả xuất hiện.
- R-22 PASS: không có minh họa không liên quan.

Kết luận: các kỹ thuật phục vụ giảm nhiễu và xác định thao tác tiếp theo.

### Nhịp và nhận diện

- PASS: các mức ENERGY, RHYTHM và MOTION được khai báo cùng lý do.
- PASS: chỉ một thẻ hướng dẫn và một vùng nổi bật tại mỗi bước, có kiểm vị trí thực tế.
- PASS: khoảng trắng tách nhiệm vụ hiện tại khỏi điều hướng và thông tin phụ.
- PASS: màu xanh đánh dấu vùng chú ý; trạng thái hoàn tất có cả chữ và dấu xác nhận.
- PASS: mẫu làm nổi vùng thao tác, giải thích ngắn và chuyển theo hành động lặp qua bốn bước.
- PASS: hướng thiết kế đã được ghi trước khi sửa giao diện.

Kết luận: giữ nhịp dẫn từng bước, chưa đưa các chặng sau lên màn hình hiện tại.

### Hoàn thiện và tính nhất quán

- C-1 PASS: lý do cho bố cục, chữ, màu, biểu tượng và lớp phủ đã được ghi phía trên.
- C-2 PASS: các hành động trong phạm vi đều có phản hồi thực tế; không có nút chạy thử hoặc kích hoạt chưa triển khai.
- C-3 PASS: mỗi vùng phục vụ giao việc, gắn kỹ năng, xác nhận phạm vi hoặc hướng dẫn thao tác.
- C-4 PASS trong phạm vi desktop: đã kiểm trạng thái rỗng, đang tạo, lỗi nhập, bàn phím và ba kích thước.
- C-5 PASS: không dùng kết quả kiểm giao diện làm bằng chứng chất lượng mô hình hoặc hiệu quả người dùng.
- R-05, R-11 PASS: bố cục theo nhiệm vụ và bo góc thống nhất cho điều khiển cùng loại.
- R-15, R-16 PASS: nút nêu hành động cụ thể và câu chữ bám công việc tóm tắt transcript.
- R-20, R-21 PASS: nhận diện theo yêu cầu tham khảo Thổ Thần; giao diện sáng được dùng nhất quán.
- R-29 PASS: một màu nhấn xanh và màu hoàn tất có chức năng rõ ràng.
- R-30 PASS theo chỉ định người dùng: tham khảo bố cục Thổ Thần, nội dung theo kịch bản tóm tắt cuộc họp được yêu cầu.
- R-31 PASS: lý do cho kỹ thuật trình bày được ghi trong kịch bản và biên bản này.

Kết luận: lấy phản hồi về chặng 1 trước khi triển khai phần thử và đánh giá bot.
