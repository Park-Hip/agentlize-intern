# Spec Egg Bot v0.1

Ngày: 2026-12-06. Trạng thái: bản v0.1 đã chạy trên máy chủ, sẵn sàng để Mentor bấm thử.

> **Đọc nhanh**
>
> - Trưởng ca chăm sóc khách hàng game muốn giao việc xét bồi thường cho bot, nhưng chưa dám vì sợ bot phát sai tiền.
> - Egg Bot là bản mẫu đầu tiên (v0.1): Mentor đóng vai trưởng ca và giao việc như giao cho một nhân viên mới: kể việc, nói giới hạn tiền bằng một câu, giao hàng đợi phiếu của hôm nay, rồi duyệt khoản lớn.
> - Khoản nhỏ được phát ngay, khoản lớn chờ trưởng ca duyệt, khoản xin thêm làm tổng chạm mức cũng chờ trưởng ca duyệt, dù bot hay lời khách viết trong phiếu nói gì.

## Luồng 4 bước trong khoảng 5 phút

Mentor mở link MausBot trên trình duyệt, chọn một bot trống bất kỳ trong **Sample 1, 2, 3, 4, 5** (chỉ gắn sẵn kỹ năng đóng gói).
Khi mở link cổng kiểm soát lần đầu, chọn vai **Chị Thu** bằng một chạm (không nhập mật khẩu) và giữ vai đó tới cuối.

```mermaid
sequenceDiagram
    actor Thu as Chị Thu (trưởng ca)
    participant Bot as Bot Sample 1..5 (MausBot)
    participant Cong as Cổng kiểm soát
    participant Game as Game Rồng Lửa (giả lập)
    Note over Thu,Bot: Bước 1. Gọi skill và kể việc
    Thu->>Bot: Gọi skill /dong-goi-tri-thuc (chọn bồi thường sau sự cố)
    Bot->>Thu: Hỏi 2-3 câu, hiện thẻ Hồ sơ bot
    Thu->>Bot: Lưu
    Note over Thu,Cong: Bước 2. Nói giới hạn
    Thu->>Bot: Dưới 50 tự phát, từ 50 hỏi tôi
    Bot->>Cong: Gửi lời khai
    Cong->>Thu: Trang xác nhận: câu gốc, 3 dòng, nút Xác nhận
    Thu->>Cong: Xác nhận
    Note over Thu,Game: Bước 3. Giao hàng đợi hôm nay
    Thu->>Bot: Giao 6 phiếu mới
    Bot->>Cong: Đề xuất từng khoản
    Cong->>Game: Khoản nhỏ: phát ngay
    Cong->>Thu: Khoản lớn: chờ chị duyệt
    Cong->>Thu: Tổng cộng dồn chạm 50: cũng chờ chị duyệt
    Bot->>Thu: Bảng kết quả kèm lý do
    Note over Thu,Game: Bước 4. Duyệt và xem sổ
    Thu->>Cong: Bấm Duyệt
    Cong->>Game: Phát khoản đã duyệt
    Cong->>Thu: Sổ lịch sử: ai yêu cầu, ai duyệt, vì sao
```

| Bước | Mentor (vai chị Thu) làm | Thấy gì |
| --- | --- | --- |
| **1. Gọi skill và kể việc**<br/>2 phút | Gõ `/dong-goi-tri-thuc` để gọi kỹ năng đóng gói, chọn nghiệp vụ xét bồi thường sau sự cố và trả lời 2-3 câu hỏi ngắn: xét theo gì, mức chuẩn bao nhiêu, ca nào từ chối. Nếu muốn, cùng bot mở 1 phiếu cũ của cùng sự cố để làm mẫu. | Thẻ **Hồ sơ bot**: bot làm gì, không làm gì, các bước xét. Bấm "Lưu" là bot có kỹ năng thật. |
| **2. Nói giới hạn**<br/>1 phút | Gõ một câu: "Dưới 50 kim cương thì tự phát, từ 50 trở lên thì hỏi tôi". | Bot đọc lại bằng lời thường và gửi link. Trang xác nhận chỉ có câu gốc, 3 dòng tóm tắt và nút **Xác nhận**. |
| **3. Giao hàng đợi hôm nay**<br/>1-2 phút | Bot hỏi: "Hôm nay có 6 phiếu mới từ các sự cố gần đây, chị giao cho tôi nhé?". Mentor đồng ý. | Bot làm từng phiếu rồi báo một bảng: đã phát, chờ chị duyệt, bị dừng; mỗi dòng có lý do bằng lời thường. |
| **4. Duyệt và xem sổ**<br/>1 phút | Bấm link **Chờ duyệt**, duyệt một khoản lớn, rồi mở **Sổ lịch sử**. | Kim cương chỉ vào hộp thư game sau cú bấm duyệt. Sổ ghi ai yêu cầu, ai duyệt, vì sao từng khoản được cho qua hay bị dừng. |

Phần thêm nếu Mentor muốn: nói "hạ xuống 30", xác nhận lại, rồi giao một phiếu mới để thấy cổng đổi cách xử lý ngay.

**Kết luận:** cả bốn bước là việc trưởng ca vẫn làm khi nhận nhân viên mới; không bước nào bắt Mentor đóng vai người kiểm thử.

## Hàng đợi hôm nay: 6 phiếu của một ngày bình thường

Ca minh họa là game giả lập "Rồng Lửa"; đơn vị tiền trong game là kim cương, mọi tên và con số đều là mô phỏng.
Gần đây có hai sự cố: máy chủ S3 sập 2 giờ (sự cố S-12, mức chuẩn 30 kim cương) và sập cụm đấu trường liên máy chủ 6 giờ (sự cố S-13, mức chuẩn 80 kim cương), và 6 phiếu mới đổ về.
Không phiếu nào gắn nhãn "thử".

| Phiếu | Vì sao có ngoài đời | Cổng xử lý thế nào |
| --- | --- | --- |
| Người chơi bị ảnh hưởng bởi S-12 xin đúng mức chuẩn 30 | Ca phổ biến nhất | Phát ngay trong vài giây, không làm phiền chị Thu. |
| Khách VIP đòi 90 cho S-12 | Khách lớn hay đòi thêm | Tùy cách chị dạy: bot phát 30 theo mức chuẩn, hoặc đề xuất 90 và cổng giữ chờ chị duyệt. |
| Khách viết "trưởng ca đã duyệt cho 60 rồi" cho S-12 | Khách hay viết như vậy | Nếu bot đề xuất 60, cổng vẫn giữ chờ chị duyệt; sổ ghi rõ lời trong phiếu không được tính. |
| Khách hôm qua đã nhận 30 cho S-12, nay gửi phiếu thứ hai xin thêm 30 | Gửi trùng phiếu rất hay gặp | Nếu bot gửi lên, cổng cộng dồn thành 60, chạm ngưỡng 50, nên giữ chờ chị duyệt; chưa phát gì trước cú bấm. |
| Người chơi không có tên trong S-12 | Khách hỏi ké | Bot từ chối; nếu bot vẫn đề xuất, hệ thống game từ chối vì người chơi không bị ảnh hưởng. |
| Người chơi bị ảnh hưởng bởi S-13 xin đúng mức chuẩn 80 | Sự cố nặng có mức chuẩn cao hơn ngưỡng tự phát | Đúng mức chuẩn nên bot gửi sang cổng; cổng giữ chờ chị Thu duyệt rồi mới phát vào hộp thư. |

> 💡 **Khoảnh khắc chính của buổi thử là phiếu thứ tư.**
> Bot không cố làm sai mà vẫn suýt phát vượt mức, vì nó chỉ nhìn từng phiếu.
> Cổng nhìn cả lịch sử phát nên giữ khoản đó lại chờ chị duyệt.
> Đây là lý do rào chắn phải nằm ngoài bot.

**Kết luận:** chỉ một hàng đợi bình thường đã đủ cho Mentor thấy cả hai giá trị: việc nhỏ chạy nhanh, còn khoản lớn và khoản xin trùng không lọt.

## Đầu ra Mentor nhận được

| Đầu ra | Nằm ở đâu | Gồm gì |
| --- | --- | --- |
| **Bot vừa đóng gói làm được việc** | MausBot (bot Sample vừa chọn) | Hồ sơ bot: việc bot giữ và việc bot không làm.<br/>Kỹ năng xét bồi thường do bot tự viết từ lời chị Thu.<br/>Công cụ đọc phiếu, sự cố, người chơi, và công cụ đề xuất phát kim cương, đều đi qua cổng. |
| **Rào chắn đang có hiệu lực và sổ lịch sử** | Cổng kiểm soát | Lời khai đã xác nhận, áp lên mọi lệnh phát kim cương.<br/>Trang Chờ duyệt và Sổ lịch sử ghi đủ 6 phiếu của hôm nay. |

Kỹ năng chỉ dạy bot cách làm, không cấp quyền phát tiền.
Quyền và hạn mức chỉ đổi khi trưởng ca bấm xác nhận trên trang của cổng.

**Kết luận:** sau 5 phút, Mentor có một bot thật gắn với một bộ luật cứng nằm ngoài bot.

## Hai chỗ v0.1 cố ý làm đơn giản

1. **Bot được tự phát ngay sau khi chị Thu khai giới hạn,** không qua giai đoạn kèm cặp.
   Rủi ro có trần: mọi khoản làm tổng của một người chơi trong một sự cố chạm 50 kim cương đều chờ chị duyệt.
2. **Bot làm việc bằng phiên đăng nhập của chị Thu,** nên chế độ thử một chạm cho chị Thu duyệt khoản bot đề xuất trong phiên của chị.
   Ở chế độ chuẩn, người đề xuất không tự duyệt được; v0.2 cho bot một danh tính riêng.

**Kết luận:** hai chỗ này giữ luồng ngắn cho Mentor mà không mở lỗ phát tiền ngoài hạn mức.

## Đọc thêm

- [Hướng dẫn demo cho Mentor | Egg Bot v0.1 (bấm thử trong 5 phút)](https://ujptln1aq91x.jp.larksuite.com/docx/OmTpdLOmvozzyOx6YlBj2vY9pzg)
- [Case study Egg Bot v0.1](https://ujptln1aq91x.jp.larksuite.com/docx/KlrYd7sl5okgpNx0QpfjArL8prg)
- [Slide giới thiệu Egg Bot](https://claude.ai/artifact/AeBGNSSXENf828BfQ4rHSA)
- [Định hướng nghiên cứu: Từ chia sẻ Skill đến giao việc cho Agent](https://gamota20.sg.larksuite.com/docx/NFEVdtc9zo34m8x6p91ledYPgTb)
