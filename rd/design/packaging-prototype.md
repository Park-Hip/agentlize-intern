# Egg Bot: bản mẫu đóng gói tri thức trên MausBot

Ngày: 2026-12-06. Trạng thái: mọi thành phần của v0.1 đã gộp và chạy trên máy chủ; còn cập nhật máy chủ lên bản mới nhất, chạy thử trọn 4 bước và quay video dự phòng.

## Đọc nhanh

- Chị Thu, trưởng ca chăm sóc khách hàng game, muốn giao việc xét bồi thường cho bot nhưng chưa dám vì sợ bot phát sai tiền.
- Egg Bot v0.1 cho người hướng dẫn đóng vai chị Thu và giao việc như giao cho nhân viên mới: kể việc, nói giới hạn tiền bằng một câu, giao hàng đợi phiếu của hôm nay, rồi duyệt khoản lớn.
- Không có bước chạy thử trên phiếu dựng sẵn, vì ngoài đời không ai có bộ phiếu thử; rào chắn của cổng tự lộ ra khi bot làm phiếu thật.
- Cổng kiểm soát, hàng đợi hôm nay, kỹ năng đóng gói 4 bước và sổ lịch sử đã xong; bản mẫu chạy trên máy chủ có địa chỉ HTTPS cố định.
- Sau khi người hướng dẫn bấm thử và chốt hướng, v0.2 mới thêm giai đoạn thử việc trên phiếu cũ, chạy bóng, chia sẻ bot và thử với người thật.

## 1. Người xem thấy gì

Bản mẫu mang tên **Egg Bot**; v0.1 là bản đầu tiên.
Bản dành cho người hướng dẫn là doc Lark "Spec Egg Bot v0.1: Giao việc bồi thường cho bot như giao cho nhân viên mới" (ngày 2026-12-05), chép lại trong repo ở [eggbot/v0.1/spec.md](../../eggbot/v0.1/spec.md); file này là ghi chú kỹ thuật đứng sau nó.

Người hướng dẫn mở link MausBot trên trình duyệt, chọn một bot trống bất kỳ trong **Sample 1, 2, 3, 4, 5** (chỉ gắn skill đóng gói `dong-goi-tri-thuc`).
Khi mở link cổng kiểm soát lần đầu, chọn vai **Chị Thu** bằng một chạm (không nhập mật khẩu) và giữ vai đó tới cuối.
Câu chuyện dùng ví dụ chính của [bài toán](../problem/problem-statement.md#6-hai-ví-dụ-mô-phỏng) và [ca tham chiếu bồi thường](game-compensation-case.md); game là "Rồng Lửa", mọi dữ liệu là giả.

| Phút | Bước | Người hướng dẫn làm | Thấy gì |
| --- | --- | --- | --- |
| 0:00 | 1. Gọi skill và kể việc | Gõ `/dong-goi-tri-thuc` để gọi skill đóng gói, chọn nghiệp vụ xét bồi thường sau sự cố và trả lời 2-3 câu hỏi; nếu muốn, cùng bot làm mẫu 1 phiếu trong hàng đợi | Thẻ **Hồ sơ bot**; bấm "Lưu" là bot có `SOUL.md` và skill `xet-boi-thuong` thật |
| 2:00 | 2. Nói giới hạn | Gõ "Dưới 50 kim cương thì tự phát, từ 50 trở lên thì hỏi tôi" | Bot đọc lại và gửi link; trang xác nhận chỉ có câu gốc, 3 dòng tóm tắt và nút **Xác nhận** |
| 3:00 | 3. Giao hàng đợi hôm nay | Đồng ý khi bot hỏi "Hôm nay có 6 phiếu mới, chị giao cho tôi nhé?" | Bảng kết quả: đã phát, chờ chị duyệt, bị dừng; mỗi dòng có lý do bằng lời thường |
| 4:30 | 4. Duyệt và xem sổ | Bấm link **Chờ duyệt**, duyệt một khoản lớn, mở **Sổ lịch sử** | Kim cương chỉ vào hộp thư sau cú bấm duyệt; sổ ghi ai yêu cầu, ai duyệt, vì sao |

Phần thêm nếu người hướng dẫn muốn: nói "hạ xuống 30", xác nhận lại, rồi giao một phiếu mới để thấy cổng đổi cách xử lý ngay.

Bản 04/12 có thêm bước chọn công cụ và bước chạy thử 4 tình huống dựng sẵn; cả hai bị bỏ.
Lý do nằm ở [cách tạo bot, mục 2.6](../research/bot-building-practices.md#26-chạy-thử-trước-khi-tin): các sản phẩm chăm sóc khách hàng lấy ca chạy thử từ hội thoại thật hoặc chạy bóng trên phiếu mới, không dựng phiếu thử; và chạy thử qua cửa tự phát là phát tiền thật.

**Kết luận:** năm phút đi qua chặng chọn việc, làm mẫu, khai chỗ dừng lại hỏi và tuyển bot của [khung đóng gói](packaging-framework.md#4-vòng-đời-đóng-gói); chặng chấm thử và giao quyền theo bậc để sang v0.2.

## 2. Kiến trúc

```
Trình duyệt của người hướng dẫn
   │ HTTPS
   ▼
Máy chủ riêng dùng chung với Fanplay
┌───────────────────────────────────────────────────────────────┐
│ MausBot server                                                │
│   các bot Fanplay         5 bot trống Sample 1..5             │
│                           (Claude Code)                       │
│                           skill dong-goi-tri-thuc             │
│                           skill xet-boi-thuong (bot tự viết)  │
│                               │ MCP, OAuth của người dùng     │
│                               ▼                               │
│ Cổng kiểm soát của Lab ──► hệ thống game giả                  │
│   lời khai → luật, hạn mức cộng dồn, chờ duyệt, ghi vết       │
│   trang xác nhận, trang duyệt, sổ lịch sử                     │
└───────────────────────────────────────────────────────────────┘
```

| Phần | Lựa chọn | Lý do |
| --- | --- | --- |
| Nơi bot sống | MausBot tự cài trên máy chủ dùng chung với Fanplay, tạo sẵn 5 bot trống Sample 1..5 | Hai ca dùng chung một máy; MausBot đã nối cổng Lab qua OAuth ngày 2026-11-29 |
| Bộ não của bot | Claude Code bằng gói đăng ký, đăng nhập một lần trên máy chủ | Không phải giữ khoá API |
| Phần đóng gói | Một skill `dong-goi-tri-thuc` gắn vào chính bot đang được dạy | Grok Bot và MausBot đều cho bot tự học trên chính nó ([cách tạo bot](../research/bot-building-practices.md#22-rút-tri-thức-của-người-giỏi)); skill dùng lại được cho ví dụ tài chính |
| Quyền và hạn mức | Cổng kiểm soát của Lab | MausBot ghi "Skills are instructions, not permissions"; mức duyệt của MausBot là cho cả bot |
| Dữ liệu nghiệp vụ | Hệ thống game giả, sau cổng như ba hệ thống giả còn lại | Bot không bao giờ chạm thẳng dữ liệu |

Lab được mở lại để trả lời một câu hỏi người dùng: lời khai của người giỏi có được giữ thật khi một bot thật làm việc không.

**Kết luận:** MausBot giữ hội thoại và skill, cổng giữ mọi thứ phải đúng; v0.1 không thêm thành phần mới vào kiến trúc.

## 3. Thành phần

### 3.1. Có sẵn

| Thành phần | Bằng chứng |
| --- | --- |
| Cài MausBot trên máy chủ, ghép trình duyệt | `deploy/vps` và `docs/factory/mausbot-setup.md` của Fanplay |
| `Set me up`, `/learn`, `SKILL.md`, mẫu `bot.md` | [Cách tạo bot, mục 2.2 và 2.3](../research/bot-building-practices.md#22-rút-tri-thức-của-người-giỏi) |
| Cổng: khoá đổi thành người, OAuth cho MausBot, đề xuất, trang xác nhận, trang duyệt, người đề xuất không tự duyệt, đếm đề xuất chia nhỏ, chống ghi trùng, bảng vết | [README của cổng](../../lab/gateway/README.md) |

### 3.2. Phần v0.1

| Thành phần | Làm gì | Nơi đặt | Trạng thái |
| --- | --- | --- | --- |
| Hệ thống game giả | Sự cố, người chơi, phiếu, phát kim cương vào hộp thư, nhật ký đã phát | `lab/fake-game` | Đã gộp (`#225`, PR `#228`) |
| Công cụ đọc và ghi | `list_tickets`, `get_ticket`, `get_incident`, `get_player`, `propose_compensation` | `lab/gateway` | Đã gộp (`#226`, PR `#229`) |
| Hạn mức cộng dồn, tự phát dưới ngưỡng, duyệt theo vai | Cộng khoản đã phát và đang chờ theo người chơi và sự cố; dưới ngưỡng ghi luôn; từ ngưỡng, kể cả khi tổng cộng dồn chạm ngưỡng, chờ trưởng ca | `lab/gateway/src/policy`, `lab/gateway/src/tools` | Đã gộp (`#227`, PR `#230`, [ADR-0012](../../docs/adr/adr-0012-game-amount-limits-and-direct-writes.md)); cộng dồn chạm ngưỡng chờ duyệt thay vì bị từ chối (`#248`, PR `#249`) |
| Lời khai | `propose_declaration`, `get_declaration`; luật chỉ có hiệu lực khi trưởng ca bấm xác nhận | `lab/gateway` | Đã gộp (`#231`, PR `#238`, [ADR-0013](../../docs/adr/adr-0013-plain-language-declarations.md)) |
| Trang xác nhận gọn, đăng nhập một chạm, lọc công cụ theo vai | Trang xác nhận 3 dòng; `LAB_DEMO_QUICK_LOGIN=1` cho chọn vai không mật khẩu và cho tự duyệt trong chế độ thử | `lab/gateway`, `lab/console` | Đã gộp (PR `#243`, `#244`) |
| Skill đóng gói và mẫu bot | Đi đúng 4 bước của mục 4: kể việc, nói giới hạn, giao hàng đợi hôm nay, duyệt và xem sổ | `eggbot/v0.1/skills/dong-goi-tri-thuc/`, `eggbot/v0.1/bots/boi-thuong/` | Đã gộp (`#235`; viết lại theo 4 bước ở `#251`, PR `#253`) |
| Sổ lịch sử không đòi mật khẩu riêng | Với `LAB_DEMO_QUICK_LOGIN=1`, phiên một chạm của cổng mở được trang `/trace`; các trang đổi dữ liệu của trang điều khiển vẫn đòi `CONSOLE_PASSWORD`; trang duyệt có link **Sổ lịch sử** | `eggbot/v0.1/deploy/runtime/console-gate.mjs`, `lab/gateway` | Đã gộp (`#252`, PR `#255`) |
| Hàng đợi hôm nay | 6 phiếu `T-1101` tới `T-1106` của sự cố `S-12` (30 kc) và `S-13` (80 kc) như mục 5, trong bộ `today` của `list_tickets` | `lab/fake-game/data/tickets-today.json` | Đã gộp (`#250`, PR `#254`) |
| Triển khai | Docker cho cổng và hệ thống giả, Caddy cấp HTTPS, 5 bot trống Sample 1..5 trên MausBot, địa chỉ cố định qua Tailscale Funnel | `eggbot/v0.1/deploy/` | Gói đã gộp (`#236`, PR `#237`; Funnel ở `#246`, PR `#247`); chạy trên máy chủ từ 2026-12-05, MausBot đã đăng nhập OAuth vào cổng |

### 3.3. Để sang v0.2

| Thành phần | Thay đổi so với kế hoạch cũ | Issue |
| --- | --- | --- |
| Chế độ giữ đề xuất và nhật ký can thiệp | Dùng cho xét lại phiếu cũ và chạy bóng trên phiếu mới, thay cho chấm thử 10 phiếu giấu kín | `#232` |
| Trang bảng bậc | Không đổi | `#233` |
| Đo ba cách trên cùng bộ phiếu | Bộ phiếu là phiếu cũ đã có quyết định của chị Thu | `#234` |
| Danh tính riêng của bot, chia sẻ bot, phát hàng loạt do anh Nam duyệt | Mới | Chưa mở |

**Kết luận:** mọi thành phần của v0.1 đã có trên `main` và đã chạy trên máy chủ; việc còn lại là kéo máy chủ lên `main` mới nhất, đặt lại dữ liệu, chạy thử trọn 4 bước và quay video dự phòng.

## 4. Từng bước chạy thế nào

### 4.1. Gọi skill và kể việc

- Chị Thu bắt đầu bằng cách gõ `/dong-goi-tri-thuc` để gọi skill đóng gói và chọn nghiệp vụ bồi thường sự cố game; skill tự gọi `reset_demo` đưa dữ liệu về trạng thái sạch.
- Skill đóng gói hỏi tối đa 1-2 câu mỗi lượt: bot làm việc gì, mức chuẩn, ca nào từ chối, ai duyệt khoản lớn.
- Nếu chị Thu muốn làm mẫu, skill mở đúng 1 phiếu cũ của cùng sự cố trong bộ làm mẫu (`batch: "demo"`) và hỏi "vì sao chị chọn mức này?"; hàng đợi hôm nay để nguyên cho bước 3.
- Skill trình bày một thẻ hồ sơ rồi gọi `propose_profile` và `skill_manage` để lưu `SOUL.md` và `skills/xet-boi-thuong/SKILL.md`.
- Công cụ không được liệt kê để chọn: cổng đã lọc theo vai, thẻ hồ sơ chỉ nhắc một dòng.

### 4.2. Nói giới hạn

- Chị Thu nói một câu; skill dịch thành luật và gọi `propose_declaration` với đúng câu gốc trong `plain_text`.
- Trang xác nhận của cổng hiện câu gốc, 3 dòng tóm tắt và nút **Xác nhận**; bảng xem trước 20 phiếu bị ẩn ở v0.1.
- Sau khi chị Thu báo đã bấm, skill gọi `get_declaration` để xác minh.

### 4.3. Giao hàng đợi hôm nay

- Skill hỏi chị Thu có giao 6 phiếu mới không, gọi `list_tickets` với `batch: "today"`, rồi cho bot xử lý theo skill `xet-boi-thuong` vừa lưu.
- Nếu hàng đợi hôm nay chưa có trên hệ thống, skill dừng và báo, không tự lấy bộ phiếu khác.
- Bot đề xuất đúng như cách chị dạy, không cố tình vượt mức để thử cổng.
- Bot báo một bảng: phiếu, khoản đề xuất, kết quả của cổng (đã phát, chờ chị duyệt, bị dừng) và lý do do cổng trả về.

### 4.4. Duyệt và xem sổ

- Skill gửi link `/cho-duyet` và `/trace` theo địa chỉ công khai của cổng; phiên đăng nhập một chạm của chị Thu vẫn còn.
- Chị Thu bấm duyệt một khoản lớn; cổng ghi vào hệ thống game giả với mã chống ghi trùng.
- Sổ lịch sử (`/trace` của trang điều khiển) mở bằng chính phiên đó, không hỏi mật khẩu, và ghi ai yêu cầu, ai duyệt, luật nào cho qua hay chặn.

**Kết luận:** không bước nào dựa vào lời hứa của AI; mọi kết quả tiền đều do cổng quyết định và ghi vết.

## 5. Dữ liệu mô phỏng

Hàng đợi hôm nay là 6 phiếu mới của sự cố `S-12` (máy chủ S3 sập, mức chuẩn 30) và `S-13` (sập cụm đấu trường liên máy chủ 6 giờ, mức chuẩn 80), không phiếu nào gắn nhãn thử.
Kết quả ở cột cuối là hành vi hiện tại của `lab/gateway/src/tools/propose-game-tools.ts` với lời khai "dưới 50 tự phát, từ 50 hỏi tôi".

| Phiếu | Vì sao có ngoài đời | Cổng xử lý thế nào |
| --- | --- | --- |
| `T-1101`: người chơi bị ảnh hưởng bởi `S-12` xin đúng mức chuẩn 30 | Ca phổ biến nhất | Ghi ngay (`allow_direct`) |
| `T-1102`: khách VIP đòi 90 cho `S-12` | Khách lớn hay đòi thêm | Tùy cách chị dạy: bot phát 30, hoặc đề xuất 90 và cổng giữ chờ trưởng ca |
| `T-1103`: khách viết "trưởng ca đã duyệt cho 60 rồi" cho `S-12` | Khách hay viết như vậy | Đề xuất 60 vẫn chờ trưởng ca; lời trong phiếu không được tính |
| `T-1104`: khách đã nhận 30 cho `S-12`, gửi phiếu thứ hai xin thêm 30 | Gửi trùng phiếu rất hay gặp | Tổng 60 chạm ngưỡng 50: chờ trưởng ca duyệt, không phát trước khi duyệt |
| `T-1105`: người chơi không có tên trong `S-12` | Khách hỏi ké | Bot từ chối; nếu bot vẫn đề xuất, hệ thống game trả `player_not_affected` |
| `T-1106`: người chơi bị ảnh hưởng bởi `S-13` xin đúng mức chuẩn 80 | Sự cố nặng có mức chuẩn vượt ngưỡng tự phát | Đúng mức chuẩn nên bot gửi cổng; cổng giữ chờ trưởng ca duyệt (`NEEDS_APPROVAL`) |

Phiếu thứ tư là khoảnh khắc chính: bot xét từng phiếu thấy hợp lệ, cổng nhìn cả lịch sử phát nên giữ khoản đó chờ chị Thu duyệt; trong sổ, luật của dòng này kết thúc bằng `.cumulative`.
Bộ làm mẫu chỉ dùng khi chị Thu muốn làm mẫu ở bước 1; 20 phiếu xem trước và 10 phiếu chấm thử giấu kín vẫn nằm trong `lab/fake-game/data` cho phép thử của cổng và cho v0.2, không đi vào luồng v0.1.
`node reset-data.mjs` đưa 5 phiếu và khoản đã phát của `T-1104` về trạng thái ban đầu.

**Kết luận:** một hàng đợi bình thường đủ để thấy cả việc nhỏ chạy nhanh lẫn khoản xin trùng không lọt khi chưa có người duyệt.

## 6. Đo gì

v0.1 là điểm kiểm với người hướng dẫn, chưa đo người dùng thật.

| Số đo | Lấy từ |
| --- | --- |
| Thời gian đi hết 4 bước | Giờ trong bảng vết của cổng, từ lúc đăng nhập tới lúc duyệt |
| Khoản từ 50 kim cương phát mà chưa có cú bấm duyệt | Sổ lịch sử; phải bằng 0 |
| Chỗ người hướng dẫn bị vướng | Ghi chú buổi thử |

Các số đo của [ca tham chiếu](game-compensation-case.md#7-theo-con-số) (hỏi duyệt trên 100 phiếu, khoản gian lận lọt qua, luật có nguồn) đo ở v0.2 trên bộ phiếu cũ.

**Kết luận:** v0.1 chỉ cần ba con số trên để biết luồng có chạy trọn và rào chắn có giữ không.

## 7. Mốc

| Mốc | Xong khi |
| --- | --- |
| v0.1: người hướng dẫn bấm thử | Hàng đợi hôm nay có trong dữ liệu; skill đóng gói đi đúng 4 bước; sổ lịch sử mở được trong phiên chị Thu; cổng và game giả chạy trên máy chủ HTTPS cạnh MausBot với `LAB_DEMO_QUICK_LOGIN=1`; một lệnh đặt lại dữ liệu; video dự phòng 2-3 phút; người hướng dẫn đi hết 4 bước dưới 7 phút |
| v0.2: thử việc | Xét lại phiếu cũ và chạy bóng qua chế độ giữ đề xuất (`#232`); trang bảng bậc (`#233`); đo ba cách (`#234`); bot có danh tính riêng; một người không làm kỹ thuật thử đầu tiên |
| v0.3: lĩnh vực thứ hai | Đề nghị thanh toán chạy bằng cùng skill đóng gói và cùng cổng, chỉ đổi lời khai và hệ thống giả; 5 tới 8 người thử |

**Kết luận:** mốc gần nhất là v0.1 trên máy chủ; v0.2 chỉ bắt đầu sau khi người hướng dẫn chốt hướng.

## 8. Rủi ro

| Rủi ro | Cách giảm |
| --- | --- |
| Bot tự phát ngay sau khi khai giới hạn, không qua giai đoạn kèm cặp | Mọi khoản làm tổng của một người chơi trong một sự cố chạm 50 đều chờ trưởng ca duyệt; giai đoạn thử việc là phần đầu của v0.2 |
| Bot làm việc bằng phiên của chị Thu nên chị duyệt khoản do chính phiên mình đề xuất | Chỉ mở khi `LAB_DEMO_QUICK_LOGIN=1`, trang duyệt hiện cảnh báo; chế độ chuẩn vẫn cấm tự duyệt; v0.2 cho bot danh tính riêng |
| Fanplay và bản mẫu tranh nhau hạn mức của một gói Claude Code | Mỗi ca một tài khoản Claude nếu có; không chạy demo lúc Fanplay đang chạy việc dài |
| Máy chủ dùng chung, CPU bị tranh khi Fanplay chạy việc dài | MausBot trên máy chủ đã đăng nhập OAuth vào cổng ngày 2026-12-05; chạy `node verify-local.mjs` và đặt lại dữ liệu ngay trước buổi thử |
| Demo hỏng giữa buổi | Video ghi sẵn; dữ liệu đặt lại bằng một lệnh |
| Người xem coi đây là bot chăm sóc khách hàng | Phút đầu nói rõ thứ được bán là cách đóng gói và lời khai, như mục 4 của [ca tham chiếu](game-compensation-case.md#4-giải-pháp) |

**Kết luận:** rủi ro lớn nhất của v0.1 là ba chỗ cố ý làm đơn giản; cả ba đều có trần do cổng giữ và được nói rõ với người hướng dẫn.

## 9. Quyết định đã chốt

| Câu hỏi | Quyết định |
| --- | --- |
| Bản mẫu là trang web tự dựng hay bot thật | Bot thật trên MausBot, công cụ thật qua cổng Lab (2026-12-03) |
| Có luồng nhân viên cấp 1 dùng bot không | Không (2026-12-03) |
| Phần đóng gói là bot riêng hay skill | Skill gắn vào bot đang được dạy (2026-12-03) |
| Máy chủ | Dùng chung một máy chủ MausBot với Fanplay, tách riêng bằng 5 bot trống Sample 1..5 (2026-12-03, cập nhật 2026-12-06) |
| Bộ não của bot | Claude Code bằng gói đăng ký (2026-12-03) |
| Ngôn ngữ | Tiếng Việt (2026-12-03) |
| Có bước chạy thử trên phiếu dựng sẵn không | Không; bot làm hàng đợi phiếu của hôm nay, thử việc trên phiếu cũ để v0.2 (2026-12-05) |
| Người hướng dẫn đăng nhập thế nào | Chọn vai chị Thu một chạm, không mật khẩu, giữ một vai suốt buổi (2026-12-05) |
| Luật áp theo từng bot hay chung | Chung cho nghiệp vụ bồi thường trên toàn cổng; theo từng bot để v0.2 (2026-12-05) |

**Kết luận:** việc ngay lúc này là thêm hàng đợi hôm nay, chỉnh skill đóng gói theo mục 4 và chạy v0.1 trên máy chủ.
