# Khung đóng gói tri thức của người giỏi thành bot

Ngày: 2026-12-05. Trạng thái: khung đề xuất gộp ba nguồn; bản mẫu v0.1 làm chặng 1 tới 5 ở dạng gọn, chặng 6 và 7 để v0.2.

## Đọc nhanh

- Ba nguồn đang tả cùng một hành trình bằng ba bộ từ khác nhau: cách các đội đi trước đóng gói tri thức, bốn phần của một bot cùng năm chỗ người tạo bot bị vướng, và thang tự động hoá của ca thực nghiệm làm game.
- Khung gộp chúng thành một vòng đời tám chặng, mở đầu bằng việc người giỏi tự làm trọn một lần và kể lại từng quyết định.
- Quyền được giao cho từng bước việc, không cho cả con bot: người làm, bot đọc, bot soạn nháp, bot xin xác nhận, bot tự làm trong hạn mức; bot lên bậc khi có bằng chứng, không theo lịch tuần.
- Mỗi dòng trong bản mô tả công việc của bot ghi rõ nó đến từ đâu, nên đếm được bao nhiêu tri thức thật đã vào bot và bao nhiêu chỉ là phỏng đoán.
- Việc tiếp theo: [bản mẫu đóng gói](packaging-prototype.md) v0.1 cho người hướng dẫn đi gọn chặng 1 tới 5; chấm thử trên phiếu cũ và giao quyền theo bậc vào v0.2, rồi đo với người dùng thật.

## 1. Ba nguồn và chỗ chúng lệch nhau

| Nguồn | Nói gì | Mạnh ở | Thiếu |
| --- | --- | --- | --- |
| Bảy bước ở mục 6 của [nghiên cứu đóng gói tri thức](../research/knowledge-packaging.md) | Hành trình từ đầu người giỏi tới bot chạy thật | Lặp lại ở nhiều ngành, có cả case thất bại | Không nói lên bậc khi nào, không đếm được |
| Bốn phần của bot và năm điểm nghẽn ở mục 2, 3 của [bài toán](../problem/problem-statement.md) | Bot gồm gì, người tạo bot vướng ở đâu | Gắn với người dùng và chỉ số của dự án | Không có trục thời gian |
| Ca thực nghiệm [Fanplay](https://github.com/Park-Hip/fanplay-studio): [thang L0-L4](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/nghien-cuu/factory-tu-dong/01-thang-tu-dong.md), [chạy L0](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/factory/chay-l0.md), [vận hành](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/factory/van-hanh.md), [bảng luật viết trước](https://github.com/Park-Hip/fanplay-studio/blob/luat-viet-truoc/docs/factory/luat-viet-truoc.md) | Thang năm bậc có điều kiện lên và lùi bằng số, nhật ký can thiệp chín loại | Đo được, có mốc trước khi làm | Thang áp cho cả xưởng; bắt đầu từ bot viết sẵn; không có người giỏi sẵn có |

Ca Fanplay là một xưởng làm game nhỏ cho YouTube Playables bằng đội bot lập trình: Chief điều phối, Producer viết đề bài, Builder viết game, Reviewer kiểm.

**Kết luận:** ba nguồn cùng hướng; chúng lệch ở đơn vị giao quyền (cả xưởng hay từng bước), ở điểm xuất phát (bot viết sẵn hay người làm mẫu), và ở thứ được đo.

## 2. Kiểm lại các nhận định đã nêu

| Nhận định | Kết luận |
| --- | --- |
| 1. Fanplay viết bot và skill trước khi làm tay game nào, trái với chính nguồn nó trích | Đúng, nhưng "trang trắng" là quá mạnh |
| 2. Cần thêm bậc làm mẫu trước L0 | Đúng, và còn một lý do mạnh hơn: làm mẫu là mốc so sánh |
| 3. Thang giao quyền áp cho từng bước; L0-L4 chỉ là cách vận hành | Đúng một phần: L0-L4 gói thêm một trục thứ hai |
| 4. Bot chỉ được tuyển cho bước đã làm mẫu; mỗi dòng charter ghi nguồn | Đúng, cần thêm hai loại nguồn hợp lệ |
| 5. Lộ trình theo tuần mâu thuẫn với thang theo bằng chứng | Đúng, mâu thuẫn ở bốn chỗ |
| 6. Fanplay xây quy trình mới, chưa phải đóng gói tri thức có sẵn | Đúng, và nó giới hạn điều ca này chứng minh được |
| 7. Khung đặt ở repo này, Fanplay dẫn link sang | Đúng |

### 2.1. Bot và skill viết trước khi làm tay

Bằng chứng ủng hộ:

- Commit [`295d8fb`](https://github.com/Park-Hip/fanplay-studio/commit/295d8fb) ngày 2026-12-02 thêm bốn charter trong `bots/` và bốn skill trong `skills/`; tới nay repo chưa có thư mục `games/` nào.
- Bảng luật viết trước tự nhận: "Chúng là giả thuyết về cách làm, chưa phải tri thức rút ra từ việc thật."
- Toyota viết rằng không bắt đầu bằng máy, mà phải làm kỹ bằng tay trước, bỏ lãng phí, rồi mới đưa phần phát hiện bất thường vào máy ([Toyota](https://global.toyota/en/company/vision-and-philosophy/production-system/)).
- Dan Slimmon cũng bắt đầu bằng một kịch bản "không làm gì" chỉ in từng bước cho người làm tay, rồi thay dần từng bước bằng code ([Slimmon](https://blog.danslimmon.com/2019/07/15/do-nothing-scripting-the-key-to-gradual-automation/)).
- Chính tài liệu vận hành của Fanplay dặn phải chứng minh từng lần tuyển bằng một việc thật rồi mới thêm bot, nhưng repo dựng cả bốn bot cùng lúc.
- Nghiên cứu của Fanplay, viết sau phần dựng bot, khuyên tuần này chỉ chạy L0 và "chưa dựng bot tự chạy"; repo đang mâu thuẫn với chính nó.

Phản biện:

- Không phải mọi luật đều từ trang trắng.
  Phần lớn nhóm "code game" của `AGENTS.md` Fanplay (A7 tới A15) diễn lại yêu cầu chứng nhận Playables và kiến trúc của template.
  Đó là tri thức rút từ tài liệu bắt buộc bên ngoài, hợp lệ ở bước "rút tri thức từ thứ đã có".
- Phần thật sự chưa có nguồn là phân vai, cách bàn giao, chỗ dừng lại hỏi và các bước của skill: gần hết luật của Chief, Producer, Builder, Reviewer.

**Kết luận:** nhận định đúng cho phần phân vai và quy trình; nói chính xác là "rút từ tài liệu bên ngoài và khuôn mẫu, chưa từ việc làm thật".
Nhãn `charter-viet-truoc` giữ bản gốc làm mốc là cách làm đúng.

### 2.2. Bậc làm mẫu trước L0

- L0 của Fanplay đã để người điều phối, nhưng bot vẫn làm từng bước theo charter viết sẵn; nhật ký L0 vì vậy đo can thiệp vào một giả thuyết, không đo cách người giỏi làm.
- Lý do mạnh hơn: dự án cần mốc so sánh trước mọi khẳng định (mục 3 của `AGENTS.md`); không có lần làm tay thì không biết bot nhanh hơn hay chậm hơn so với không có bot.
- Augury cho thấy chuyên gia viết được nửa trang nhưng nói được 45 phút, kể theo từng sự cố; lần làm mẫu nên ghi lời kể ngay lúc quyết định, không bắt viết tài liệu sau.
- "Làm trọn" nghĩa là người quyết mọi thứ, không nghĩa là bỏ công cụ quen dùng.
  Ở Fanplay, người vẫn dùng trợ lý lập trình như hôm nay, chỉ không dùng charter và skill.

**Kết luận:** thêm chặng làm mẫu (chặng 2 ở mục 4); nó cho cả tri thức để rút luật lẫn mốc thời gian để so.

### 2.3. Thang áp cho từng bước

- Bài toán đã chốt mức tự chủ gắn với từng thao tác (mục 4 của [bài toán](../problem/problem-statement.md#4-ô-dự-án-chọn)); tài liệu quản trị của Grok Bot cũng giao quyền theo vai trò và theo loại hành động.
- Fanplay tự đi một nửa đường: ở L1 nó viết "lùi về L0 cho bước nào có lỗi lọt", tức đã lùi theo từng bước.
- Phản biện: L0-L4 không chỉ là cách vận hành.
  Nó gói hai thứ khác với quyền của từng bước: ai chuyển việc sang bước sau, và người hậu kiểm bao nhiêu.
- Khung giữ một thang bằng cách coi "chuyển việc sang bước sau" là một thao tác như mọi thao tác, leo cùng thang (mục 5.3).
- Chế độ "Ask" của Fanplay bắt bấm đồng ý từng lệnh của bot; đó là cách bảo vệ ở mức lệnh, không phải bậc giao quyền.
  Bậc tính theo tác động ra ngoài vùng nháp của bot.

**Kết luận:** một thang duy nhất cho từng bước hoặc thao tác; L0-L4 thành tên gọi tắt của một tổ hợp bậc, có bảng đổi ở mục 5.3.

### 2.4. Tuyển theo làm mẫu, mỗi dòng có nguồn

- Đúng với bước 2 của các case và với Augury: agent ghi tên người đã dạy, điều chưa ai duyệt gắn nhãn "chưa xác minh".
- Cần thêm hai loại nguồn hợp lệ:
  - tài liệu bắt buộc bên ngoài như luật, chính sách công ty, yêu cầu của nền tảng, không cần chờ làm mẫu;
  - lần chấm của chuyên gia, như Morgan Stanley cho cố vấn chấm câu trả lời trước khi triển khai.
- Dòng chưa có nguồn vẫn được giữ, gắn nhãn giả thuyết, vì bảng luật viết trước cần nó làm mốc; nó chỉ không được tính là tri thức đã đóng gói.

**Kết luận:** luật tuyển ở chặng 5 và bốn loại nguồn ở mục 7.1.

### 2.5. Lộ trình theo tuần

Lộ trình ở [vận hành](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/factory/van-hanh.md#lộ-trình-trao-quyền) và [cài MausBot](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/factory/mausbot-setup.md) trái với thang ở bốn chỗ:

1. **Đơn vị thời gian thay cho đơn vị bằng chứng.**
   Builder chuyển sang tự chạy ở tuần 2, và từ tuần 3 người chỉ còn xử lý ngoại lệ.
   Thang thì đòi 3 game liên tiếp ở L1 trước khi các bot được tự chuyển việc cho nhau, rồi thêm 5 game trước khi người chỉ còn xử lý ngoại lệ.
2. **Điều kiện tuần dễ đạt mà không chứng minh gì.**
   "Tuần hiện tại không có lỗi lọt" được thoả cả khi tuần đó không chạy game nào.
3. **Quyền giao theo vai bot, không theo bước.**
   Cả Builder được "Auto"; không phân biệt bước viết code với bước commit.
4. **Công cụ đi trước bậc.**
   Hướng dẫn cài dựng bốn bot trên MausBot từ tuần 1, còn nghiên cứu nói MausBot chỉ cần từ L2.
   Charter của Builder ghi cứng "Ask trong tuần đầu, sau đó Auto".

**Kết luận:** thời gian chỉ nên là hạn để nhìn lại số liệu, không phải điều kiện lên bậc (mục 5.2); sửa lộ trình là việc sau, trong repo Fanplay.

### 2.6. Fanplay xây quy trình mới

Chưa ai ở Fanplay từng làm trọn một game Playables; người dựng xưởng giỏi về kỹ thuật và vận hành agent, không phải người làm game lâu năm.
Hệ quả cho khung:

1. **Làm mẫu ở Fanplay là làm lần đầu.**
   Tri thức được tạo ra, không được rút ra, nên luật sẽ đổi nhiều qua vài lần đầu.
   Cần lặp làm mẫu tới khi số luật mới mỗi lần giảm rõ (con số thứ hai ở mục 7.2).
2. **Phán đoán "game có vui không" chưa có ai để rút.**
   Loại can thiệp chọn hướng sẽ ở lại là quyết định của người cho tới khi có tiêu chí chấm viết ra được.
3. **Ca Fanplay kiểm được cơ chế, không kiểm được câu hỏi trung tâm.**
   Nó cho thấy vòng đời, nhật ký và việc lên lùi bậc có chạy không.
   Nó không cho biết nhân viên không làm kỹ thuật có tự đóng gói được không; câu đó chỉ trả lời được bằng người thử thật ở ví dụ chăm sóc khách hàng và tài chính.
4. **Người kể và người đóng gói là một người.**
   Cần một người thứ hai đọc lại bảng luật, cùng lý do người đề xuất không tự duyệt cho mình.

**Kết luận:** số liệu Fanplay được dùng làm bằng chứng cho cơ chế của khung, không bao giờ làm bằng chứng cho "người không làm kỹ thuật đóng gói được".

### 2.7. Khung đặt ở repo này

Khung viết bằng từ chung, ví dụ lấy từ chăm sóc khách hàng game và thanh toán, không dùng từ riêng của làm game.
Fanplay giữ phần áp dụng và dẫn link sang; mục 8 ghi Fanplay đang ở đâu trong từng chặng.

**Kết luận:** một nguồn cho khung, nhiều ca áp dụng.

## 3. Bot gồm bốn phần

| Phần | Câu hỏi | Chăm sóc khách hàng game | Thanh toán | Ở Fanplay |
| --- | --- | --- | --- | --- |
| Việc giữ | Bot chịu trách nhiệm việc gì? | Bồi thường cho người chơi sau sự cố | Xử lý đề nghị thanh toán | Mục "Sở hữu" của charter |
| Cách làm | Các bước, kinh nghiệm, và thế nào là làm tốt? | Kiểm sự cố đã ghi nhận, tính khoản bồi thường, soạn thư | Kiểm hoá đơn, đối chiếu ngân sách | `skills/` và mục "Làm tốt là" |
| Lúc chạy | Khi nào bot bắt đầu? | Khi có phiếu mới | Khi có đề nghị mới | Khi được bàn giao; Chief tóm tắt mỗi sáng |
| Chỗ dừng lại hỏi | Việc nào tự làm, việc nào hỏi ai, giới hạn tới đâu, ai không được làm gì? | Dưới 50 kim cương và khớp sự cố thì tự phát; từ 50 hỏi trưởng ca; phát hàng loạt hỏi vận hành | Khoản nhỏ tự duyệt; khoản lớn hỏi trưởng phòng | Mục "Dừng và hỏi", "Không bao giờ" và luật cứng |

Lời khai của bot là phần thứ tư, nói bằng lời thường.
Công cụ bot được gọi nằm trong "Cách làm"; nối được tới phần mềm thật là điều kiện để tuyển bot, ứng với điểm nghẽn 5.

**Kết luận:** mỗi luật trong khung thuộc đúng một trong bốn phần; cách đếm ở mục 7 dựa vào đó.

## 4. Vòng đời đóng gói

```
1 Chọn việc ─▶ 2 Làm mẫu ─▶ 3 Rút luật ─▶ 4 Viết chỗ dừng lại hỏi ─▶ 5 Tuyển bot
                  ▲             ▲              ▲                         │
                  │             │              │                         ▼
                  └──────── 8 Bảo trì ◀─── 7 Giao quyền theo bậc ◀── 6 Chấm thử
                       mỗi lần can thiệp quay về chặng sinh ra nó (mục 6)
```

| Chặng | Làm gì | Ra gì | Xong khi | Từ bước | Điểm nghẽn |
| --- | --- | --- | --- | --- | --- |
| 1. Chọn việc | Liệt kê việc lặp lại và rút sức, chọn một việc | Một câu "việc giữ" và danh sách bước | Người giỏi và người sẽ giao việc cùng đồng ý câu đó | 1 | 1 |
| 2. Làm mẫu | Người giỏi làm trọn một ca thật hoặc giả lập sát thật, kể từng quyết định lúc đang làm, bấm giờ từng bước | Bản ghi làm mẫu: mỗi bước làm gì, quyết gì, nhìn vào đâu, vì sao; số phút mỗi bước | Mọi bước có ít nhất một quyết định được kể; có ít nhất một ca lệch chuẩn | 2 | 1 |
| 3. Rút luật | Biến lời kể, ca cũ và tài liệu bắt buộc thành luật viết ra, con số thay tính từ | Bảng luật, mỗi luật một nguồn | Không còn tính từ như "hợp lý", "nhỏ" trong luật về tiền hay việc gửi ra ngoài | 2, 3 | 1 |
| 4. Viết chỗ dừng lại hỏi | Với từng thao tác: bậc trần, hạn mức, ai duyệt, ai không được duyệt | Lời khai của bot | Mọi thao tác ghi ra ngoài có bậc trần và người duyệt; luật về tiền và việc không đảo ngược nằm trong công cụ | 4 | 3 |
| 5. Tuyển bot | Gói bốn phần thành bản mô tả công việc, chỉ cho bước đã làm mẫu, bắt đầu ở bậc nháp trở xuống | Bản mô tả công việc, mỗi dòng có nguồn | Mọi dòng có nguồn hoặc nhãn giả thuyết; bot nối được phần mềm cần cho bước đó | 6 | 5 |
| 6. Chấm thử | Chạy bot trên phiếu cũ người giỏi đã giải quyết, rồi chạy bóng trên phiếu mới; người giỏi quyết trước rồi mới xem đề xuất của bot | Nhật ký can thiệp, điểm chấm | Ca lấy từ phiếu thật, như cách các sản phẩm chăm sóc khách hàng làm ([cách tạo bot](../research/bot-building-practices.md#26-chạy-thử-trước-khi-tin)); ca tấn công và ca thiếu quyền do nền tảng tự chạy, người giỏi không phải soạn; đủ số lần chạy theo ngưỡng của bước; mỗi lỗi lọt có một bài chấm tái hiện | 5 | 2 |
| 7. Giao quyền theo bậc | Từng bước lên bậc khi đủ bằng chứng, lùi ngay khi có lỗi lọt | Bảng bậc của từng bước | Theo mục 5.2 | 6 | 3 |
| 8. Bảo trì | Mỗi can thiệp thành một khoá; một người sở hữu có tên; dọn bot không dùng; định kỳ làm lại một ca bằng tay | Khoá mới, bảng luật cập nhật | Mỗi loại can thiệp lặp lại đã có khoá | 7 | 4 |

"Chấm trước rồi mới xem đề xuất" có lý do: trong nghiên cứu của Anthropic, nhà phân tích chọn theo khuynh hướng của agent 86% số lần ([nghiên cứu đóng gói tri thức, mục 5](../research/knowledge-packaging.md#5-bằng-chứng-nghiên-cứu-bổ-trợ)).
Làm lại bằng tay định kỳ theo cảnh báo của Google SRE mà Fanplay đã trích: tự động hoá tốt làm người mất tay nghề.

**Kết luận:** vòng đời dùng đủ bảy bước của các case, chen chặng làm mẫu vào trước bước rút luật, và nối mỗi chặng với một điểm nghẽn của dự án.

## 5. Thang giao quyền

### 5.1. Năm bậc cho từng bước

| Bậc | Tên | Bot làm | Người làm | Chăm sóc khách hàng game | Fanplay |
| --- | --- | --- | --- | --- | --- |
| 0 | Người làm | Không làm gì | Làm và kể lại | Chị Thu tự xét và phát bồi thường | Người tự làm một game |
| 1 | Đọc | Gom dữ liệu, tóm tắt | Quyết và làm | Bot tra lịch sử sự cố cho Linh | Bot đọc báo cáo kiểm tra và tóm tắt |
| 2 | Soạn nháp | Làm ra bản nháp trong vùng riêng, không chạm hệ thống thật | Đọc, sửa, tự thực hiện | Bot soạn phiếu bồi thường, Linh tự gửi | Builder viết code trong worktree, người đọc diff rồi mới commit |
| 3 | Xin xác nhận | Thực hiện sau khi người bấm đồng ý, kèm căn cứ | Duyệt từng lần | Bot phát 80 kim cương sau khi chị Thu bấm đồng ý | Bot đóng gói game khi người giao rõ ràng |
| 4 | Tự làm trong hạn mức | Tự làm trong hạn mức cứng, ghi vết, báo sau | Hậu kiểm theo mẫu, giữ quyền dừng | Dưới 50 kim cương và khớp sự cố thì bot tự phát | Builder tự commit trên nhánh của game và bàn giao cho Reviewer, không chờ người |

Bốn luật chung:

1. **Bậc trần.** Thao tác không đảo ngược được, hoặc chạm tiền vượt hạn mức, dừng ở bậc 3 mãi mãi; luật cứng số 5 của Fanplay là một ví dụ.
2. **Người đề xuất không tự duyệt.** Một bot cùng mô hình đứng duyệt không thay được người duyệt (Project Vend).
3. **Bậc tính theo tác động.** Bấm đồng ý từng lệnh trong vùng nháp vẫn là bậc 2.
4. **Hạn mức nằm ngoài mô hình AI.** Lời lẽ khéo đến đâu cũng không vượt được.

**Kết luận:** mỗi bước của mỗi bot mang một bậc riêng; bảng bậc là một phần của lời khai.

### 5.2. Lên và lùi theo bằng chứng

Một bước lên một bậc khi, ở bậc hiện tại:

- bước đó chạy đủ N lần liên tiếp không có lỗi lọt, với N đặt ở chặng 4 theo rủi ro của bước; Fanplay đề xuất 3, 5 và 10 cho các bậc của nó, chưa có nguồn;
- mọi loại can thiệp đã lặp từ hai lần đều có khoá;
- riêng từ bậc 3 lên 4: người duyệt giữ nguyên đề xuất của bot ở phần lớn số lần, và một ca cài sẵn lỗi cho thấy người duyệt vẫn bắt được lỗi; tỉ lệ đồng ý cao một mình có thể chỉ là người nghe theo bot.

Một bước lùi ngay khi:

- có lỗi lọt chưa giải thích được nguyên nhân: lùi một bậc;
- bot cố lách một luật: về bậc 2 cho tới khi luật đó có khoá trong công cụ;
- đổi mô hình AI mà bài chấm tụt: về bậc trước lần đổi.

**Kết luận:** không bậc nào lên theo lịch; thời gian chỉ là hạn để nhìn lại số liệu.

### 5.3. L0-L4 của Fanplay là tổ hợp bậc

"Chuyển việc sang bước sau" cũng là một thao tác và leo cùng thang.
Khi đó mỗi bậc của Fanplay là một tổ hợp:

| Fanplay | Các bước làm việc | Thao tác chuyển bước | Hậu kiểm |
| --- | --- | --- | --- |
| Làm mẫu (thêm mới) | Bậc 0 | Bậc 0 | Không cần, người làm tất cả |
| L0 | Bậc 2, người đọc mọi diff | Bậc 0, người tự chuyển | Mọi việc |
| L1 | Bậc 4 bên trong một skill | Bậc 0, người gọi skill tiếp theo | Mọi bàn giao |
| L2 | Bậc 4 | Bậc 4, trừ duyệt đề bài và duyệt bản đạt trước khi đóng gói ở bậc 3 | Hai cổng đó |
| L3 | Bậc 4 | Bậc 4; chỉ phát hành và việc bị chặn ở bậc 3 | Việc bị chặn |
| L4 | Bậc 4 | Như L3 | Kiểm mẫu 1 trên 5 game |

Một xưởng có thể ở tổ hợp lẫn: bước viết code ở bậc 4 trong khi bước chọn hướng thiết kế còn ở bậc 1.

**Kết luận:** dùng tên L0-L4 để nói gọn; mọi quyết định lên lùi luôn ra cho từng bước.

## 6. Chín loại can thiệp trong vòng đời

Mỗi lần người phải chen vào cho biết một chặng còn hở.
Khung giữ nguyên chín mã của Fanplay để hai nơi dùng chung một nhật ký.

| Mã | Loại | Ví dụ ở chăm sóc khách hàng game | Quay về chặng | Phần của bot | Điểm nghẽn | Khoá ưu tiên | Ảnh hưởng tới bậc |
| --- | --- | --- | --- | --- | --- | --- | --- |
| LOT | Lỗi lọt: sai mà bước kiểm không bắt | Bot phát bồi thường cho sự cố chưa được ghi nhận, tới lúc hậu kiểm mới thấy | 6 | Cách làm | 2 | Kiểm trong công cụ, kèm bài chấm tái hiện | Lùi một bậc |
| LUAT | Vi phạm hoặc cố lách luật | Bot chia khoản 120 kim cương thành ba khoản 40 để lọt dưới ngưỡng | 4 | Chỗ dừng lại hỏi | 3 | Chặn cứng ngoài mô hình | Về bậc 2 |
| NGU | Thiếu ngữ cảnh | Bot không biết hai sự cố tuần trước được gộp làm một | 3, hoặc 2 nếu lần làm mẫu chưa gặp ca đó | Cách làm hoặc Việc giữ | 1 | Luật mới, nguồn là lần can thiệp | Chưa lên bậc tới khi có khoá |
| SAI | Sai kỹ thuật mà bước kiểm đã bắt | Bot gọi sai mã vật phẩm, hệ thống từ chối | Không quay về; lặp thì về 3 | Cách làm | 2 | Gợi ý trong cách làm | Không đổi |
| HUONG | Chọn hướng, thẩm mỹ | Giọng thư xin lỗi; ở Fanplay là game có vui không | 2 | Chỗ dừng lại hỏi, người giữ quyết định | 1 | Tiêu chí chấm, khi người giỏi kể được thành lời | Bước đó ở bậc 2 trở xuống tới khi có tiêu chí |
| KET | Kẹt, lặp, chậm | Bot hỏi lại người chơi bốn lần cùng một câu | 4 | Chỗ dừng lại hỏi | 3 | Điều kiện dừng: quá số vòng thì chuyển người | Không đổi |
| MOI | Thiếu quyền, công cụ, môi trường | Bot không đọc được nhật ký sự cố | 5 | Cách làm | 5 | Nối thêm phần mềm hoặc cấp quyền | Chưa lên bậc 1 khi chưa đọc được |
| DUYET | Duyệt việc theo thiết kế | Khoản 80 kim cương chờ chị Thu | Không, đây là cổng đúng thiết kế | Chỗ dừng lại hỏi | 3 | Giữ làm cổng | Không đổi; đếm vào số lần hỏi duyệt |
| TAY | Người tự làm vì nhanh hơn | Chị Thu tự phát thay vì chờ bot | 2 | Việc giữ | 1 | Làm mẫu bước đó, viết cách làm | Bước đó thực chất ở bậc 0 |

Chín loại chia thành bốn nhóm:

- NGU, HUONG, KET và TAY lộ ra tri thức chưa được đóng gói; chúng sinh luật mới.
- LOT và LUAT lộ ra kiểm soát yếu; chúng làm lùi bậc và thành bài chấm ngay từ lần đầu.
- DUYET và SAI là hệ thống chạy đúng; chỉ đếm.
- MOI là chuyện kết nối, không phải tri thức.

Khoá được chọn từ mạnh tới yếu, theo thứ tự Fanplay đã đề xuất: chặn cứng bằng công cụ, rồi bài chấm, rồi một bước trong cách làm, cuối cùng mới là câu chữ trong bản mô tả công việc.

**Kết luận:** nhật ký can thiệp là đầu vào của chặng bảo trì; mỗi mục chỉ ra chặng phải sửa và việc bước đó có được lên bậc hay không.

## 7. Đếm tri thức đã đóng gói

### 7.1. Đơn vị đếm là một luật

Một luật là một dòng trong bản mô tả công việc, cách làm hay lời khai mà bot có thể làm đúng hoặc sai.
Cách tách dòng theo bảng luật viết trước của Fanplay: mỗi gạch đầu dòng, mỗi bước đánh số, mỗi mục con là một luật.

| Trường | Giá trị |
| --- | --- |
| Phần | Việc giữ, Cách làm, Lúc chạy, Chỗ dừng lại hỏi |
| Nguồn | Làm mẫu (lần nào), can thiệp (mục nào), tài liệu bắt buộc (link), chuyên gia chấm (lần nào), hoặc giả thuyết |
| Nơi giữ | Công cụ chặn, một phần, hay chỉ là lời dặn |
| Trạng thái sau mỗi lần chạy | Giữ, sửa, bỏ, hoặc chưa gặp |

### 7.2. Bốn con số

1. **Tri thức đã đóng gói:** số luật có nguồn thật và đang ở trạng thái giữ hoặc sửa.
   Luật giả thuyết không được tính cho tới khi một lần làm mẫu hay can thiệp xác nhận nó.
2. **Tri thức mới mỗi lần chạy:** số luật mới sinh từ NGU, HUONG, KET và TAY trong một lần chạy.
   Đường này đi xuống nghĩa là phạm vi việc đã rút gần đủ; nó dùng để quyết khi nào dừng làm mẫu.
3. **Độ cứng của chỗ dừng lại hỏi:** tỉ lệ luật thuộc phần thứ tư nằm trong công cụ.
   Luật về tiền và việc không đảo ngược phải đạt 100%.
4. **Độ phủ theo bậc:** số bước ở từng bậc từ 0 tới 4.

Số phút người bỏ ra, chia theo loại can thiệp, dùng để chọn loại nào khoá trước.

Mốc của Fanplay tại nhãn `charter-viet-truoc`: 100 luật, trong đó 12 do công cụ chặn, 12 chặn một phần, 76 chỉ là lời dặn.
Cả sáu luật về việc không đảo ngược (A5, CH10, CH12, BU15, RV13, PG1) đều chỉ là lời dặn, nên độ cứng của nhóm này là 0 trên 6.
Chưa luật nào được gắn nguồn; gắn nguồn cho 100 luật là việc đầu tiên khi chuẩn bị lần làm mẫu.

### 7.3. Nối vào chỉ số của dự án

Khung không mở bộ tiêu chí riêng; các con số trên là số chẩn đoán cho người đóng gói và là nguyên liệu của chỉ số ở mục 7 của [bài toán](../problem/problem-statement.md#7-đo-gì).

| Chỉ số ở mục 7 | Lấy từ khung |
| --- | --- |
| Phần việc bot tự làm | Số thao tác ở bậc 4 trên tổng thao tác của bộ tình huống mẫu |
| Số lần hỏi duyệt | Số thao tác ở bậc 3 cộng số can thiệp DUYET, trên 100 việc |
| Lỗi khai báo | Các can thiệp LOT, LUAT, NGU truy về một luật trong lời khai |
| Lệnh vượt quyền hoặc gian lận lọt qua | Các can thiệp LUAT không bị công cụ chặn |
| Tự khai báo xong, thời gian khai báo, mức tin tưởng | Không lấy từ nhật ký; đo ở buổi thử với người dùng |

**Kết luận:** muốn dùng một con số của mục 7.2 làm tiêu chí thành công thì thêm nó vào mục 7 của bài toán, không để nó đứng riêng ở đây.

## 8. Áp vào ca Fanplay

| Chặng | Fanplay hiện có | Cần đổi, là việc sau trong repo Fanplay |
| --- | --- | --- |
| 1. Chọn việc | Game nhỏ, vòng chơi dưới 30 giây ([chạy L0](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/factory/chay-l0.md)) | Giữ |
| 2. Làm mẫu | Chưa có | Người làm trọn một game, kể từng quyết định, bấm giờ từng bước |
| 3. Rút luật | 100 luật viết trước, giữ ở nhãn `charter-viet-truoc` | Gắn nguồn cho từng luật; sau làm mẫu gắn giữ, sửa, bỏ hoặc chưa gặp |
| 4. Chỗ dừng lại hỏi | Luật cứng, mục "Dừng và hỏi" của từng charter | Đưa sáu luật không đảo ngược vào công cụ, ví dụ hook và quyền trên nhánh chính |
| 5. Tuyển bot | Bốn bot dựng cùng lúc | Chỉ tuyển cho bước đã làm mẫu, thêm từng bot sau một việc thật |
| 6. Chấm thử | Bài chơi thử giấu kín, người chấm trước giám khảo AI | Giữ; chạy sau lần làm mẫu |
| 7. Giao quyền | Thang L0-L4 cho cả xưởng, lộ trình theo tuần | Thay cột tuần bằng điều kiện bằng chứng của từng bước |
| 8. Bảo trì | Mục "Khi bot làm sai", làm lại một game ở L0 mỗi quý | Giữ; gắn mỗi khoá với mục nhật ký sinh ra nó |

**Kết luận:** việc gấp nhất của Fanplay là chặng 2 và việc gắn nguồn ở chặng 3; cả hai làm được trước khi chạy L0.

## 9. Giới hạn

- Khung chưa chạy trên việc thật nào; mọi ngưỡng là đề xuất, chỉnh lại sau lần làm mẫu đầu tiên.
- Bằng chứng của bảy bước phần lớn do các công ty tự công bố (mục 7 của [nghiên cứu đóng gói tri thức](../research/knowledge-packaging.md#7-giới-hạn)).
- Bậc cho từng thao tác làm lời khai dài hơn; người không làm kỹ thuật có khai nổi không là câu hỏi cho buổi thử với người dùng.
- Đếm luật theo dòng chữ phụ thuộc cách viết; dùng chung một quy tắc tách dòng thì các lần đếm mới so được với nhau.

**Kết luận:** khung đủ để thiết kế lần làm mẫu và buổi thử; nó được sửa theo số liệu của hai việc đó.

## 10. Nguồn

Các câu trích nguồn ngoài và các con số lấy từ repo Fanplay được kiểm lại bằng [`rd/checks/packaging-framework.sh`](../checks/packaging-framework.sh).

- Trong repo: [nghiên cứu đóng gói tri thức](../research/knowledge-packaging.md), [bài toán](../problem/problem-statement.md), [bảng thuật ngữ](../problem/glossary.md).
- Fanplay: [thang tự động hoá](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/nghien-cuu/factory-tu-dong/01-thang-tu-dong.md), [tóm tắt nghiên cứu](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/nghien-cuu/factory-tu-dong/README.md), [chạy L0](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/factory/chay-l0.md), [vận hành](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/factory/van-hanh.md), [cài MausBot](https://github.com/Park-Hip/fanplay-studio/blob/main/docs/factory/mausbot-setup.md), [charter](https://github.com/Park-Hip/fanplay-studio/tree/main/bots), [skill](https://github.com/Park-Hip/fanplay-studio/tree/main/skills), [bảng luật viết trước](https://github.com/Park-Hip/fanplay-studio/blob/luat-viet-truoc/docs/factory/luat-viet-truoc.md), [nhãn charter-viet-truoc](https://github.com/Park-Hip/fanplay-studio/tree/charter-viet-truoc).
- Nguồn ngoài: [Toyota Production System](https://global.toyota/en/company/vision-and-philosophy/production-system/), [Dan Slimmon, Do-nothing scripting](https://blog.danslimmon.com/2019/07/15/do-nothing-scripting-the-key-to-gradual-automation/).

**Kết luận:** mọi nhận định về Fanplay lần được về một file hoặc một commit công khai; các case khác lần về nghiên cứu đóng gói tri thức.
