# Chọn một bài toán cho phần kết nối và quản trị

Ngày: 2026-11-30. Trạng thái: bốn bài toán ứng viên đã so trên cùng tám tiêu chí; chờ người làm và mentor chốt một bài toán.

## Đọc nhanh

- Sản phẩm đích là một nền tảng AI cho doanh nghiệp, dùng trong Appota trước rồi bán cho công ty khác; Lab chỉ chọn một bài toán trong đó và làm sâu.
- Bốn ứng viên: trợ lý biết sửa dữ liệu được chia sẻ an toàn, nối phần mềm tự phục vụ, ngân sách AI xuyên nhiều mô hình, kiểm định trợ lý trước khi chia sẻ.
- Đề xuất chọn ứng viên đầu: nỗi đau có số liệu mạnh, thị trường còn hở, và Lab đã có sẵn phần lõi đã được đo.
- Ba ứng viên còn lại hoặc đã có hãng lớn làm, hoặc nằm ngoài mảng kết nối và quản trị, hoặc thiếu bằng chứng nỗi đau.
- Việc tiếp theo: người làm hỏi mentor bốn câu ở mục 5, rồi chốt bài toán và viết PRD sản phẩm.

## 1. Bối cảnh

Nền tảng gồm nhiều mảng: không gian làm việc, nhiều mô hình, tài liệu công ty, trợ lý tự tạo, agent nhiều bước, cộng tác, nối phần mềm bên ngoài, ngân sách AI, ghi công người đóng góp.
Mảng của Lab là nối AI với phần mềm bên ngoài, có phân quyền và kiểm soát thao tác, tức Track 01 của chương trình.
Mentor yêu cầu chọn một vấn đề quan trọng, làm sâu, có demo trực quan và có số đo trước và sau.

Căn cứ của tài liệu này:

- [Doanh nghiệp vướng ở đâu khi đưa AI vào công việc](business-pain.md)
- [Các nền tảng AI cho doanh nghiệp làm được gì và còn hở ở đâu](../research/enterprise-ai-platforms.md)
- [AI làm thay người trong phần mềm khác](../research/agent-action-safety.md)

**Kết luận:** ứng viên nào cũng phải nằm trong một mảng của nền tảng, và nên dùng lại được tài sản Lab đã có.

## 2. Tám tiêu chí

Một bộ tiêu chí dùng chung cho cả bốn ứng viên:

| Tiêu chí | Tên ngắn | Câu hỏi |
| --- | --- | --- |
| Nỗi đau có bằng chứng | Nỗi đau | Có khảo sát độc lập cho thấy doanh nghiệp vướng ở đây không? |
| Thị trường còn hở | Thị trường | Các hãng lớn đã giải xong chưa? |
| Demo trực quan trong bốn tuần | Demo | Người không làm kỹ thuật xem có hiểu ngay không? |
| Đo được trước và sau | Đo trước và sau | Có con số so cách cũ với cách mới không? |
| Dùng lại tài sản Lab | Dùng lại Lab | Bao nhiêu phần đã dựng và đã đo? |
| Khớp nghiệm thu Track 01 | Track 01 | Có kiểm quyền, ghi, lỗi, chạy lại và hai trợ lý dùng chung công cụ không? |
| Giá trị khi bán ra ngoài | Bán ra ngoài | Công ty khác có trả tiền cho đúng phần này không? |
| Rủi ro chính | Rủi ro | Điều gì có thể làm hỏng kế hoạch? |

**Kết luận:** nỗi đau, thị trường và bán ra ngoài nói bài toán có đáng làm không; bốn tiêu chí còn lại nói Lab có làm xong trong bốn tuần không.

## 3. Bốn ứng viên

### 3.1. Ứng viên A: trợ lý biết sửa dữ liệu, chia sẻ mà vẫn an toàn

Vấn đề: chị Hoa tạo một trợ lý "bàn giao việc khi nghỉ", biết chuyển task của người nghỉ sang người khác, rồi chia sẻ cho cả phòng.
Khi Nam dùng trợ lý đó, hôm nay không có gì bảo đảm trợ lý chạy bằng quyền của Nam, chỉ làm đúng những việc chị Hoa khai báo, và hỏi trưởng nhóm khi Nam chuyển 30 task một lúc.

Giải pháp hướng tới: mỗi trợ lý khai báo những thao tác nó cần, ví dụ "chỉ đổi người làm và hạn của task".
Lúc chạy, cổng kiểm từng lệnh theo quyền của người đang dùng và theo phạm vi trợ lý khai báo.
Thao tác nhỏ, đảo ngược được thì chạy ngay; thao tác hàng loạt hoặc không đảo ngược được thì chuyển cho đúng người duyệt.
Cổng ghi mỗi thay đổi đúng một lần và lưu vết ai yêu cầu, trợ lý nào, ai duyệt.

Demo: cùng một trợ lý chạy trên hai cách nối, cách thường (tài khoản dùng chung) và cách qua cổng, với cùng bộ tình huống: Nam cố chuyển task của người khác, trợ lý bị cài lệnh đổi trạng thái, chuyển 30 task, mạng lỗi giữa chừng, chị Hoa nghỉ việc.

| Tiêu chí | Đánh giá |
| --- | --- |
| Nỗi đau | Mạnh: 70% doanh nghiệp nói AI có nhiều quyền hơn người, sự cố 76% so với 17%; 46% để agent tự làm thao tác rủi ro cao |
| Thị trường | Hở: Microsoft chỉ chặn lúc chia sẻ, Langdock mặc định cho dùng qua agent chia sẻ, chưa ai chuyển duyệt theo mức rủi ro |
| Demo | Tốt: so hai cột "cách thường" và "qua cổng" trên cùng tình huống, người xem thấy ngay chỗ khác |
| Đo trước và sau | Tốt: số lần mượn quyền lọt qua, số lần hỏi duyệt trên 100 thao tác, số lần ghi trùng, thời gian chờ thêm |
| Dùng lại Lab | Cao: kiểm quyền theo người, luật theo bản ghi và trường, trang duyệt, hàng đợi lệnh ghi, OAuth đều đã dựng và đã đo |
| Track 01 | Đủ: trợ lý chia sẻ chính là "agent khác dùng lại công cụ" |
| Bán ra ngoài | Cao: doanh nghiệp nào cho nhân viên tự tạo trợ lý cũng gặp vấn đề này |
| Rủi ro | Phải định nghĩa "trợ lý khai báo thao tác" sao cho người không làm kỹ thuật viết được |

**Kết luận:** A mạnh ở mọi tiêu chí; rủi ro lớn nhất là thiết kế phần khai báo cho dễ dùng.

### 3.2. Ứng viên B: nối phần mềm tự phục vụ cho từng doanh nghiệp

Vấn đề: mỗi doanh nghiệp khách hàng phải tự nối Lark, Google Workspace hay phần mềm nội bộ vào nền tảng mà không cần kỹ sư của nhà cung cấp.

| Tiêu chí | Đánh giá |
| --- | --- |
| Nỗi đau | Vừa: khó thiết lập là lời chê số một (25%), nhưng đó là chê agent nói chung |
| Thị trường | Hẹp: Composio, Nango, Merge, Pipedream đã bán đúng phần này |
| Demo | Vừa: demo là "nối xong trong bao nhiêu phút", ít kịch tính |
| Đo trước và sau | Tốt: số bước và số phút để nối |
| Dùng lại Lab | Thấp tới vừa: chỉ dùng lại phần OAuth |
| Track 01 | Thiếu phần ghi, lỗi và chạy lại |
| Bán ra ngoài | Vừa: khách thường mua của hãng chuyên làm |
| Rủi ro | Mỗi phần mềm một kiểu đăng nhập, tốn công mà ít điều mới |

**Kết luận:** B cần cho sản phẩm, nhưng nên mua hay dùng mã nguồn mở hơn là làm R&D.

### 3.3. Ứng viên C: ngân sách và chi phí AI xuyên nhiều mô hình

Vấn đề: công ty chia ngân sách AI cho phòng ban và từng người, xem chi theo trợ lý, và chọn mô hình rẻ hơn khi chất lượng đủ.

| Tiêu chí | Đánh giá |
| --- | --- |
| Nỗi đau | Mạnh: chi thực tế gấp 2,5 lần dự toán; chỉ 44% theo dõi được chi phí từng đơn vị |
| Thị trường | Đang hẹp lại: ChatGPT và Claude bản doanh nghiệp đã có hạn mức theo nhóm; phần xuyên nhiều hãng còn hở |
| Demo | Tốt: bảng chi theo phòng ban rất dễ hiểu |
| Đo trước và sau | Tốt: tiền tiết kiệm so với chất lượng câu trả lời |
| Dùng lại Lab | Thấp: Lab chỉ có cách tính tiền mô hình trong phép đo hai trợ lý |
| Track 01 | Lệch: thuộc mảng tối ưu tài nguyên, không phải kết nối và quản trị |
| Bán ra ngoài | Cao |
| Rủi ro | Đo chất lượng câu trả lời khi đổi mô hình là bài toán đánh giá khó |

**Kết luận:** C có giá trị, nhưng nằm ngoài mảng của Lab và không dùng lại được tài sản đã có.

### 3.4. Ứng viên D: kiểm định trợ lý trước khi chia sẻ

Vấn đề: quét, chạy thử và duyệt từng phiên bản trợ lý trước khi đưa lên kho chung.

| Tiêu chí | Đánh giá |
| --- | --- |
| Nỗi đau | Vừa: Anthropic hướng dẫn quy trình duyệt riêng cho doanh nghiệp, cho thấy có nhu cầu |
| Thị trường | Hẹp: Claude Enterprise đã quét tự động và duyệt từng phiên bản |
| Demo | Vừa |
| Đo trước và sau | Tốt: tỷ lệ bắt được trợ lý độc hại hay lỗi |
| Dùng lại Lab | Thấp |
| Track 01 | Lệch: gần chủ đề Skill và đánh giá (Track 03) |
| Bán ra ngoài | Vừa |
| Rủi ro | Duyệt nội dung không nói được trợ lý sẽ làm gì lúc chạy, xem [mục 3.3 của khảo sát nền tảng](../research/enterprise-ai-platforms.md#33-skill-được-duyệt-nhưng-thao-tác-thì-không) |

**Kết luận:** D bổ sung cho A chứ không thay A; A kiểm lúc chạy, D kiểm trước khi phát hành.

## 4. Đề xuất

| Ứng viên | Nỗi đau | Thị trường | Demo | Đo trước và sau | Dùng lại Lab | Track 01 | Bán ra ngoài |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A. Trợ lý sửa dữ liệu, chia sẻ an toàn | Mạnh | Hở | Tốt | Tốt | Cao | Đủ | Cao |
| B. Nối phần mềm tự phục vụ | Vừa | Hẹp | Vừa | Tốt | Thấp | Thiếu | Vừa |
| C. Ngân sách AI xuyên mô hình | Mạnh | Đang hẹp | Tốt | Tốt | Thấp | Lệch | Cao |
| D. Kiểm định trợ lý | Vừa | Hẹp | Vừa | Tốt | Thấp | Lệch | Vừa |

Đề xuất chọn A.
Lý do không chọn B: thị trường đã có hàng chuyên làm.
Lý do không chọn C và D: nằm ngoài mảng kết nối và quản trị, và không dùng lại tài sản Lab.

Nếu chọn A, bốn tuần còn lại có thể chia:

1. Tuần 4: chốt bài toán, viết PRD sản phẩm, định nghĩa cách trợ lý khai báo thao tác.
2. Tuần 5: dựng phần khai báo và luật "quyền người dùng giao với phạm vi trợ lý", chuyển duyệt theo mức rủi ro.
3. Tuần 6: đo hai cột "cách thường" và "qua cổng" trên cùng bộ tình huống; quay video demo.
4. Tuần 7: cho người khác tự chạy demo; tuần 8 bảo vệ và bàn giao.

**Kết luận:** A là bài toán nhỏ nhưng thật, đúng mảng của Lab, và có đường đi rõ tới demo có số đo.

## 5. Điều cần hỏi mentor trước khi chốt

1. Mảng "trợ lý chia sẻ sửa dữ liệu an toàn" có khớp với điều nhóm sản phẩm cần nhất ở phần kết nối không?
2. Trợ lý trong sản phẩm sẽ theo chuẩn nào, ví dụ chuẩn Agent Skills với file `SKILL.md`, để phần khai báo thao tác bám theo?
3. Phần mềm nào nên làm đích thử đầu tiên: Lark Task, Lark Base, hay một phần mềm nội bộ khác?
4. Lab có được một không gian Lark thử nghiệm chỉ chứa dữ liệu giả không?

**Kết luận:** bốn câu trả lời này đủ để chốt bài toán và viết PRD sản phẩm trong tuần 4.
