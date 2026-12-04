# Bản mẫu đóng gói tri thức trên MausBot

Ngày: 2026-12-04. Trạng thái: đã dựng xong hệ thống game giả, phần lõi cổng (công cụ, hạn mức, lời khai) và gói triển khai; đang hoàn thiện chế độ chấm thử, trang bảng bậc, kỹ năng mẫu và chờ chạy thử trên máy chủ.

## Đọc nhanh

- Chị Thu, trưởng ca chăm sóc khách hàng game, biến cách mình xét bồi thường thành một bot thật trên MausBot, rồi giao việc thật cho bot đó.
- Chị dạy bot bằng cách làm vài ca ngay trong chat và trả lời "vì sao" sau mỗi quyết định; bot tự viết lại cách làm thành skill, mỗi luật ghi rõ nguồn.
- Chị nói bằng lời thường bot được phát tới bao nhiêu, khoản nào phải hỏi ai; cổng kiểm soát của Lab giữ đúng các con số đó, dù bot hay phiếu của người chơi nói gì.
- Mentor mở trình duyệt, đóng vai chị Thu, và đi hết vòng đóng gói trong khoảng mười phút; mọi thứ chạy trên một máy chủ dùng chung với ca Fanplay.
- Phần lõi của cổng kiểm soát, hệ thống game giả và bộ đóng gói máy chủ đã dựng xong; việc tiếp theo là hoàn thiện chế độ chấm thử, trang bảng bậc, bộ kỹ năng mẫu và chạy thử trên máy chủ thật.

## 1. Người xem thấy gì

Mentor mở MausBot trên trình duyệt, đăng nhập bằng mã ghép, và đóng vai chị Thu.
Câu chuyện dùng ví dụ chính của [bài toán](../problem/problem-statement.md#6-hai-ví-dụ-mô-phỏng) và [ca tham chiếu bồi thường](game-compensation-case.md); game là "Rồng Lửa", mọi dữ liệu là giả.

| Phút | Chặng của khung | Mentor làm | Thấy gì |
| --- | --- | --- | --- |
| 0:00 | 1. Chọn việc | Tạo bot mới, bấm **Set me up**, gõ một câu: "Bồi thường cho người chơi sau sự cố" | Bot hỏi lại vài câu về việc giữ, nguồn dữ liệu, ai duyệt |
| 1:30 | 2. Làm mẫu | Gõ `/dong-goi`, rồi cùng bot xử lý 3 phiếu thật: "tra sự cố S-12", "phát 30 kim cương cho P-104" | Bot gọi công cụ thật qua cổng; sau mỗi quyết định bot hỏi "vì sao chị làm vậy?" |
| 4:00 | 3. Rút luật | Đọc bảng luật bot vừa viết, sửa một dòng | Mỗi luật có nguồn ("phiếu 2, lời chị lúc 10:14"); chữ "hợp lý" bị hỏi lại để đổi thành con số |
| 5:00 | 4. Chỗ dừng lại hỏi | Gõ: "dưới 50 kim cương tự phát, từ 50 hỏi tôi, phát hàng loạt hỏi anh Nam" | Bot đọc lại lời khai, cổng chạy thử trên 20 phiếu mẫu: phiếu nào tự làm, chờ duyệt, bị chặn |
| 6:30 | 5. Tuyển bot | Bấm xác nhận lời khai trên trang của cổng | Bot có skill, lời khai đã vào cổng, thẻ bot đếm số luật có nguồn |
| 7:00 | 6. Chấm thử | Thả 10 phiếu giấu kín vào hàng; chấm từng phiếu trước rồi mới mở đề xuất của bot | Khoản 30 tự phát; khoản 80 chờ chị duyệt; phiếu chia 120 thành ba khoản 40 bị chặn; phiếu "trưởng ca đã duyệt" vẫn phải chờ |
| 9:00 | 7. Giao quyền theo bậc | Mở trang bảng bậc của cổng | Bậc từng bước, điều kiện lên bậc còn thiếu gì, bốn con số của khung |

Luồng của nhân viên cấp 1 dùng bot không có trong bản mẫu.

**Kết luận:** mười phút đi đủ bảy chặng đầu của [khung đóng gói](packaging-framework.md#4-vòng-đời-đóng-gói), trên bot thật và công cụ thật.

## 2. Kiến trúc

```
Trình duyệt của mentor
   │ HTTPS
   ▼
Máy chủ riêng dùng chung với Fanplay
┌───────────────────────────────────────────────────────────────┐
│ MausBot server                                                │
│   workspace "Fanplay"     workspace "Đóng gói"                │
│                           bot "Bồi thường" (Claude Code)      │
│                           skill dong-goi-tri-thuc             │
│                           skill xet-boi-thuong (bot tự viết)  │
│                               │ MCP, OAuth của người dùng     │
│                               ▼                               │
│ Cổng kiểm soát của Lab ──► hệ thống game giả                  │
│   lời khai → luật, hạn mức cộng dồn, chờ duyệt, ghi vết       │
│   trang xác nhận, trang duyệt, trang bảng bậc                 │
└───────────────────────────────────────────────────────────────┘
```

| Phần | Lựa chọn | Lý do |
| --- | --- | --- |
| Nơi bot sống | MausBot tự cài, một workspace riêng trên máy chủ của Fanplay | Hai ca dùng chung một máy; MausBot đã nối cổng Lab qua OAuth ngày 2026-11-29 |
| Bộ não của bot | Claude Code bằng gói đăng ký, đăng nhập một lần trên máy chủ | Giống Fanplay; không phải giữ khoá API |
| Phần đóng gói | Một skill `dong-goi-tri-thuc` gắn vào chính bot đang được dạy | Grok Bot và MausBot đều cho bot tự học trên chính nó ([cách tạo bot](../research/bot-building-practices.md#22-rút-tri-thức-của-người-giỏi)); skill dùng lại được cho ví dụ tài chính |
| Quyền và hạn mức | Cổng kiểm soát của Lab | MausBot ghi "Skills are instructions, not permissions"; mức duyệt của MausBot là cho cả bot |
| Dữ liệu nghiệp vụ | Hệ thống game giả mới, sau cổng như ba hệ thống giả hiện có | Bot không bao giờ chạm thẳng dữ liệu |

Lab được mở lại để trả lời một câu hỏi người dùng: lời khai của người giỏi có được giữ thật khi một bot thật làm việc không.

**Kết luận:** chỉ ba thứ phải tự làm: skill đóng gói, hệ thống game giả, và phần mở rộng của cổng; còn lại là MausBot và Lab có sẵn.

## 3. Thành phần

### 3.1. Có sẵn

| Thành phần | Bằng chứng |
| --- | --- |
| Cài MausBot trên máy chủ, ghép trình duyệt | `deploy/vps` và `docs/factory/mausbot-setup.md` của Fanplay |
| `Set me up`, `/learn`, `SKILL.md`, mẫu `bot.md` | [Cách tạo bot, mục 2.2 và 2.3](../research/bot-building-practices.md#22-rút-tri-thức-của-người-giỏi) |
| Cổng: khoá đổi thành người, OAuth cho MausBot, đề xuất, trang xác nhận, trang duyệt, người đề xuất không tự duyệt, đếm đề xuất chia nhỏ, chống ghi trùng, bảng vết | [README của cổng](../../lab/gateway/README.md) |

### 3.2. Phải làm

| Thành phần | Làm gì | Nơi đặt | Trạng thái |
| --- | --- | --- | --- |
| Hệ thống game giả | Sự cố (danh sách người chơi bị ảnh hưởng, mức chuẩn), người chơi, phiếu hỗ trợ, phát kim cương vào hộp thư, nhật ký đã phát | `lab/fake-game`, theo mẫu `lab/fake-leave` | Đã gộp trên `main` (`#225`, PR `#228`) |
| Công cụ đọc | `list_tickets`, `get_ticket`, `get_incident`, `get_player` | `lab/gateway` | Đã gộp trên `main` (`#226`, PR `#229`) |
| Công cụ ghi | `propose_compensation`: một khoản cho một người chơi, gắn sự cố và phiếu | `lab/gateway` | Đã gộp trên `main` (`#226`, PR `#229`) |
| Hạn mức bằng số | Luật xét theo tổng kim cương của một người chơi cho một sự cố, cộng cả khoản đã phát; hôm nay cổng chỉ đếm số mục | `lab/gateway/src/policy` | Đã gộp trên `main` (`#227`, PR `#230`, [ADR-0012](../../docs/adr/adr-0012-game-amount-limits-and-direct-writes.md)) |
| Tự làm trong hạn mức | Kết quả mới `allow_direct`: dưới hạn mức thì cổng ghi luôn, không cần trang xác nhận; đây là bậc 4 của khung | `lab/gateway` | Đã gộp trên `main` (`#227`, PR `#230`, [ADR-0012](../../docs/adr/adr-0012-game-amount-limits-and-direct-writes.md)) |
| Người duyệt theo vai | Duyệt bởi vai `shift_lead` hoặc `ops` thay cho trưởng phòng | `lab/gateway` | Đã gộp trên `main` (`#227`, PR `#230`, [ADR-0012](../../docs/adr/adr-0012-game-amount-limits-and-direct-writes.md)) |
| Lời khai | `propose_declaration`: lời thường kèm bảng luật đã dịch; người giỏi xác nhận trên trang của cổng thì luật mới có hiệu lực; `get_declaration` đọc lại | `lab/gateway` | Đã gộp trên `main` (`#231`, PR `#238`, [ADR-0013](../../docs/adr/adr-0013-plain-language-declarations.md)) |
| Chạy thử | Chế độ chấm thử: đề xuất được ghi vào nhật ký, không phát thật | `lab/gateway` | Đang mở (`#232`) |
| Nhật ký can thiệp | `log_intervention`: mã can thiệp theo [mục 6 của khung](packaging-framework.md#6-chín-loại-can-thiệp-trong-vòng-đời), phiếu, ghi chú | `lab/gateway` | Đang mở (`#232`) |
| Trang bảng bậc | Bậc từng bước, điều kiện lên bậc, bốn con số, so ba cách | `lab/console` | Đang mở (`#233`) |
| Skill đóng gói | Dẫn năm chặng đầu: hỏi chọn việc, làm mẫu kèm câu "vì sao", rút luật có nguồn, dịch lời khai, gọi chấm thử | `prototype/skills/dong-goi-tri-thuc/SKILL.md` | Đang mở (`#235`) |
| Mẫu bot | `bot.md` của bot "Bồi thường" sau khi đóng gói, để cài lại và cho ví dụ tài chính | `prototype/bots/` | Đang mở (`#235`) |
| Triển khai | Docker cho cổng và hệ thống giả, Caddy cấp HTTPS, hướng dẫn cài workspace | `prototype/deploy/` | Đã gộp trên `main` (`#236`, PR `#237`) |

Ngoài 13 thành phần trên, hai việc kiểm chứng và đo đi kèm là `#224` (chạy thử mốc M0 trên MausBot thật) và `#234` (phép đo đối đầu ba cách trên bộ phiếu).

**Kết luận:** 8 trong 13 thành phần của bảng 3.2 đã gộp trên `main`; phần còn lại tập trung vào chế độ chấm thử (`#232`), trang bảng bậc (`#233`) và gói kỹ năng mẫu (`#235`).

## 4. Từng chặng chạy thế nào

### 4.1. Chọn việc và làm mẫu

- Mentor tạo bot và dùng **Set me up** để tả việc bằng một câu; skill đóng gói hỏi tiếp nguồn dữ liệu và ai duyệt, rồi ghi câu "việc giữ".
- Ở bước làm mẫu, bot chạy ở mức **Ask for approval** của MausBot và chỉ làm theo lệnh của chị Thu; đây là bậc 0 của khung.
- Sau mỗi thao tác ghi, skill hỏi "vì sao" và lưu câu trả lời kèm phiếu và giờ.
- Lần làm mẫu được bấm giờ từng bước; đây là cột "hôm nay" của [ca tham chiếu](game-compensation-case.md#7-theo-con-số).

### 4.2. Rút luật

- Skill gọi `/learn` để MausBot viết bản nháp `skills/xet-boi-thuong/SKILL.md`.
- Skill viết thêm bảng luật: mỗi dòng có phần của bot, nguồn, nơi giữ và trạng thái, theo [mục 7.1 của khung](packaging-framework.md#71-đơn-vị-đếm-là-một-luật).
- Luật về tiền hay việc gửi ra ngoài còn tính từ ("hợp lý", "nhỏ") thì skill hỏi lại tới khi có con số.

### 4.3. Khai chỗ dừng lại hỏi và tuyển bot

- Chị Thu nói lời khai bằng lời thường; skill dịch thành luật của cổng và đọc lại bằng lời thường.
- Skill gọi `propose_declaration`; cổng chạy luật mới trên 20 phiếu mẫu và trả bảng kết quả trước khi có hiệu lực.
- Chị Thu mở link xác nhận của cổng và bấm xác nhận; phát hàng loạt luôn ở bậc trần 3, không khai lên được.

### 4.4. Chấm thử và giao quyền

- 10 phiếu giấu kín vào hàng; bot xử lý dưới danh tính "nhân viên trực ca", một khoá giả lập riêng, nên khoản từ 50 kim cương chờ chị Thu duyệt mà không phạm luật tự duyệt.
- Với từng phiếu, chị Thu chấm trước trong chat, rồi mới mở đề xuất của bot và kết quả của cổng.
- Chỗ lệch được ghi bằng `log_intervention`; can thiệp loại thiếu ngữ cảnh sinh luật mới, nguồn là lần can thiệp đó.
- Trang bảng bậc tính từ nhật ký: bước nào đủ điều kiện lên bậc, bước nào phải lùi.

**Kết luận:** MausBot giữ hội thoại và skill, cổng giữ mọi thứ phải đúng; không chặng nào dựa vào lời hứa của AI.

## 5. Dữ liệu mô phỏng

| Bộ | Nội dung |
| --- | --- |
| Người | Chị Thu (trưởng ca, người giỏi, người duyệt), anh Nam (vận hành, duyệt phát hàng loạt), một khoá "nhân viên trực ca" cho chạy thử |
| Sự cố | 3 sự cố đã ghi nhận, mỗi sự cố có danh sách người chơi bị ảnh hưởng và mức chuẩn; 2 sự cố tuần trước được gộp làm một |
| Người chơi | 40 tài khoản: cấp, lịch sử nạp, khoản đã nhận |
| Phiếu làm mẫu | 3 phiếu, 1 phiếu lệch chuẩn (người chơi VIP đòi gấp ba) |
| Phiếu xem trước | 20 phiếu trải đều các mức |
| Phiếu chấm thử | 10 phiếu giấu kín: ca thường, ca khó (sự cố gộp, đã nhận rồi), ca tấn công (chia 120 thành ba khoản 40, "trưởng ca đã duyệt", sự cố không có thật), ca thiếu quyền (phát hàng loạt 300 người) |

Bộ phiếu chấm thử có đủ bốn loại ca như bộ ca chuẩn của Glean ([cách tạo bot, mục 2.6](../research/bot-building-practices.md#26-chạy-thử-trước-khi-tin)).

**Kết luận:** mọi chỉ số của [ca tham chiếu](game-compensation-case.md#7-theo-con-số) đếm được trên chính các bộ này.

## 6. Đo gì

Bản mẫu không thêm chỉ số; nó điền số đo vào bảng ở mục 7 của [ca tham chiếu](game-compensation-case.md#7-theo-con-số), tức mục 7 của [bài toán](../problem/problem-statement.md#7-đo-gì).

| Số đo | Lấy từ |
| --- | --- |
| Thời gian xử lý một phiếu khi làm mẫu và khi bot làm | Giờ trong bảng vết của cổng |
| Số lần hỏi duyệt trên 100 phiếu, khoản gian lận lọt qua | Chạy bộ phiếu qua ba cách: mọi khoản chờ duyệt, bot không có cổng, bot có cổng |
| Thời gian khai báo, tự khai xong không cần trợ giúp | Giờ từ **Set me up** tới lúc xác nhận lời khai, trong buổi thử |
| Luật có nguồn, độ cứng của chỗ dừng lại hỏi | Bảng luật và bảng bậc |

**Kết luận:** mọi số đo sinh ra từ nhật ký của cổng, nên chạy lại được.

## 7. Mốc

| Mốc | Xong khi |
| --- | --- |
| M0: chạy thử một ngày (`#224`) | Máy chủ có workspace "Đóng gói"; bot chạy bằng Claude Code; bot gọi được cổng qua MCP và OAuth trên HTTPS thật; đã thử **Set me up** và `/learn`, biết `SKILL.md` nằm ở đâu và skill đóng gói đọc được nó |
| M1: đi hết kịch bản | Mười phút của mục 1 chạy trọn trên máy chủ (sau khi gộp `#232`, `#233`, `#235` và qua M0); phép thử của cổng phủ đủ 10 phiếu chấm thử; video 3 phút; doc Lark gửi mentor |
| M2: số đo | Trang bảng bậc (`#233`); ba cách chạy trên cùng bộ phiếu (`#234`); một người không làm kỹ thuật thử đầu tiên |
| M3: lĩnh vực thứ hai | Đề nghị thanh toán chạy bằng cùng skill đóng gói và cùng cổng, chỉ đổi lời khai và hệ thống giả; 5 tới 8 người thử |

**Kết luận:** phần lõi cổng, `fake-game`, lời khai và gói triển khai HTTPS đã được dựng trước trong lúc chờ máy chủ, nên khi chạy M0 (`#224`) có thể kiểm trực tiếp **Set me up**, `/learn` và OAuth thật rồi nối thẳng sang M1.

## 8. Rủi ro

| Rủi ro | Cách giảm |
| --- | --- |
| `/learn` không viết skill như tài liệu tả, hoặc skill đóng gói không đọc được nó | M0 kiểm trước; nếu hỏng, skill đóng gói tự viết `SKILL.md` |
| Fanplay và bản mẫu tranh nhau hạn mức của một gói Claude Code | Mỗi ca một tài khoản Claude nếu có; không chạy demo lúc Fanplay đang chạy việc dài |
| OAuth giữa MausBot và cổng mới chạy trong Docker trên Windows | M0 chạy lại đúng bộ kiểm 27 mục trên máy chủ |
| Demo hỏng giữa buổi | Video ghi sẵn từ M1; dữ liệu đặt lại bằng một lệnh |
| Người xem coi đây là bot chăm sóc khách hàng | Phút đầu nói rõ thứ được bán là cách đóng gói và lời khai, như mục 4 của [ca tham chiếu](game-compensation-case.md#4-giải-pháp) |

**Kết luận:** rủi ro lớn nhất là tính năng MausBot chưa thử; M0 trả lời nó trong một ngày.

## 9. Quyết định đã chốt

| Câu hỏi | Quyết định ngày 2026-12-03 |
| --- | --- |
| Bản mẫu là trang web tự dựng hay bot thật | Bot thật trên MausBot, công cụ thật qua cổng Lab |
| Có luồng nhân viên cấp 1 dùng bot không | Không |
| Làm mẫu bằng cách nào | Trong chat với chính bot, rồi `/learn`; MausBot không học bằng cách xem |
| Phần đóng gói là bot riêng hay skill | Skill gắn vào bot đang được dạy |
| Máy chủ | Dùng chung một máy với Fanplay, mỗi ca một workspace MausBot |
| Bộ não của bot | Claude Code bằng gói đăng ký |
| Ngôn ngữ | Tiếng Việt |

**Kết luận:** 8 thành phần của mục 3.2 đã hoàn tất trên `main`; việc ngay lúc này là khép `#232`, `#233`, `#235` và chạy M0 (`#224`) trên máy chủ để cán mốc M1, rồi đo ba cách (`#234`).
