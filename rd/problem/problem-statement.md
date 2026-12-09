# Bài toán: nhân viên tự đóng gói nghiệp vụ thành bot và dám giao việc cho nó

Ngày: 2026-12-05. Trạng thái: bài toán đã chốt tạm; đang đưa bản mẫu v0.1 trên MausBot và cổng Lab lên máy chủ để người hướng dẫn bấm thử.

## Đọc nhanh

- Nền tảng muốn nhân viên ở mọi phòng ban tự đóng gói cách làm việc của mình thành bot, rồi chia sẻ cho đồng nghiệp dùng.
- Dự án đã đổi cách tiếp cận: bắt đầu từ người dùng và giá trị kinh doanh, phần kỹ thuật chỉ còn là công cụ hỗ trợ.
- Thứ nên đóng gói là cả một nghiệp vụ nhiều bước thành một con bot giữ một việc, không chỉ một kỹ năng rời.
- Điểm nghẽn dự án chọn gỡ: người tạo bot tự nói bằng lời thường bot được làm gì, tới mức nào, ai duyệt, để đồng nghiệp dám giao việc thật cho bot.
- Đang dựng nhanh bản mẫu chạy thật cho ví dụ chăm sóc khách hàng game, để sớm đưa cho 5 tới 8 người không làm kỹ thuật dùng thử và đo.

## 1. Cách tiếp cận đã đổi

Ba giai đoạn trước trả lời các câu hỏi kỹ thuật: kiểm quyền từng lệnh, ghi đúng một lần, cấp quyền cho ứng dụng.
Các câu hỏi đó đã có đáp án và số đo trong [thư mục lưu trữ](../../archive/) của ba giai đoạn kỹ thuật đã đóng, gắn nhãn git `research`, `baseline` và `write-safety`.
Từ ngày 2026-12-01, dự án bắt đầu từ người dùng và giá trị kinh doanh.

| | Trước | Bây giờ |
| --- | --- | --- |
| Câu hỏi chính | AI ghi vào phần mềm khác thế nào cho an toàn | Nhân viên có tự đóng gói nghiệp vụ và dám giao việc cho bot không |
| Người đọc kết quả | Kỹ sư | Quản lý, chủ doanh nghiệp, mentor |
| Thứ được đo | Ghi trùng, độ trễ, chi phí mô hình | Tỷ lệ tự đóng gói xong, thời gian, lỗi khai báo, mức tin tưởng |
| Bản mẫu | Cổng kiểm soát chạy trong Thổ Thần | Bot thật trên MausBot gọi cổng Lab, đưa cho người thật dùng thử |
| Vai trò của [Lab](../../lab/README.md) | Sản phẩm chính | Phần thực thi lời khai, hạn mức và bước duyệt của bản mẫu |

Hướng này khớp hướng nghiên cứu đầu tiên mentor nêu: đóng gói, kết hợp và dùng lại năng lực AI cho nghiệp vụ.
Nó cũng khớp "bản khai agent tối thiểu" trong [tài liệu chương trình](../../docs/program/Appota_AgentLize_Next_Gen_AI_RnD_8_Tuan_2026_Cap_Nhat.txt): vai trò, công cụ và quyền, điều kiện cần phê duyệt, người chịu trách nhiệm.

**Kết luận:** mọi tài liệu và phép đo từ nay bắt đầu từ người dùng; phần kỹ thuật chỉ xuất hiện khi nó trả lời một câu hỏi của người dùng.

## 2. Mục tiêu và năm điểm nghẽn

Mục tiêu của sản phẩm: nhân viên không làm kỹ thuật tự đóng gói được nghiệp vụ của mình, chia sẻ cho đồng nghiệp, và giao việc thật cho bot.
Trên đường tới mục tiêu đó, người tạo bot vướng ở năm chỗ.

| Điểm nghẽn | Câu hỏi của nhân viên | Thị trường đã có |
| --- | --- | --- |
| 1. Ghi lại nghiệp vụ | "Làm sao dạy bot cách tôi làm?" | Grok Bot học bằng cách xem người làm mẫu một lần; Helpshift cho viết quy trình bằng lời thường |
| 2. Kiểm chứng kết quả | "Làm sao biết bot làm đúng?" | Yếu; lập trình viên có phép thử tự động, các nghề khác thì không |
| 3. Kiểm soát việc bot làm | "Bot được làm gì, tới mức nào, ai duyệt?" | Yếu; Grok Bot chạy bằng chính quyền của chủ, rào chắn công bố của Helpshift nằm ở mức hội thoại |
| 4. Chia sẻ và vòng đời | "Người khác dùng bot của tôi thì sao, tôi nghỉ việc thì sao?" | Microsoft có, trong hệ sản phẩm của Microsoft |
| 5. Nối phần mềm | "Bot vào được Lark, phần mềm quản lý khách hàng, hệ thống game không?" | Nhiều hãng chuyên làm bộ nối |

Dự án chọn điểm 3 vì ba lý do:

- Thiếu điểm 3, bot đóng gói xong chỉ dám dùng để đọc và soạn nháp; người ta không dám chia sẻ cho cả phòng hay để bot ghi dữ liệu thật.
- Liferay hỏi 500 người ở Mỹ có quyền quyết định về AI: yêu cầu đứng thứ hai là kiểm soát bảo mật mạnh hơn (36%), thứ tư là quy trình duyệt rõ ràng (32%).
- Cùng khảo sát, nhóm đông nhất (21%) chấp nhận để agent tự làm trong luật chặt, chỉ 17% chấp nhận tự chủ hoàn toàn cho một số việc.

Lab đã có phần lõi thực thi luật quyền, nên điểm 3 không phải dựng lại từ đầu.
Điểm 1 là một hướng khác hẳn: thị trường đang đi nhanh ở đó, và nó nằm ngoài mảng kết nối và quản trị của dự án.

**Kết luận:** dự án gỡ điểm 3, vì chính nó biến "đóng gói được" thành "dám giao việc".

## 3. Đóng gói cả nghiệp vụ thành bot, không chỉ kỹ năng

Kỹ năng (skill) là gói hướng dẫn cho một bước việc.
Giá trị của một người giỏi nằm ở cả quy trình: thứ tự các bước, lúc nào phải hỏi ai, dùng dữ liệu nào, tự kiểm ra sao.
Vì vậy đơn vị đóng gói nên là bot nghiệp vụ: một con bot giữ một việc, gồm bốn phần.

- **Việc giữ:** một câu mô tả, như "bồi thường cho người chơi sau sự cố".
- **Cách làm:** các bước, kinh nghiệm, công cụ được gọi, và thế nào là làm tốt.
- **Lúc chạy:** theo lịch hoặc khi có sự kiện, như phiếu mới đến.
- **Chỗ dừng lại hỏi:** việc nào tự làm, việc nào hỏi ai, giới hạn tới đâu, ai không được làm gì.

Quá trình đóng gói cả bốn phần, từ lúc người giỏi làm mẫu tới lúc bot được giao quyền, nằm ở [khung đóng gói](../design/packaging-framework.md).

Bằng chứng từ thị trường:

- Grok Bot cho mỗi bot giữ một việc, chạy trên máy tính đám mây theo lịch, và nhiều bot phối hợp như một đội.
- Grok Bot khuyên chỉ tách bot riêng khi một việc có nguồn dữ liệu, lịch chạy hoặc nhu cầu duyệt riêng.
- Nhóm Applied AI của Anthropic, qua bản tóm tắt của Kowalah, thấy một agent kèm kỹ năng thường tốt hơn một đội agent chuyên môn, còn hệ nhiều agent tốn token gấp 3 tới 10 lần.
- Cognition cảnh báo mỗi lần agent này chuyển việc cho agent kia là mất ngữ cảnh, và các quyết định ngầm của từng agent xung đột nhau.
- Lauren Tan, kỹ sư trong đội Grok Bot, gộp khoảng 2.000 thay đổi mã mỗi tháng nhờ dựng hệ kiểm chứng trước, rồi mới tăng số agent.
  Agent của cô tự chạy lại lỗi trong ứng dụng thật và chứng minh bản sửa chạy được trước khi người xem; điểm nghẽn ở người được gỡ bằng kiểm chứng, không bằng thứ bậc agent.

**Kết luận:** đơn vị đóng gói là bot nghiệp vụ; mặc định một bot cho một việc, và chỉ tách bot khi việc có nguồn, lịch hoặc người duyệt riêng, không tách theo từng năng lực của một người.

## 4. Ô dự án chọn

Hai câu hỏi độc lập quyết định bot chạy bằng quyền của ai và khi nào phải hỏi người.

| | Có người tham gia | Bot tự chủ |
| --- | --- | --- |
| Bản mẫu, mỗi người tự chạy | Bot chạy bằng quyền của người dùng; Grok Bot đã làm | Như ô bên trái nhưng chạy theo lịch, lúc chủ không nhìn |
| Một bot chung, nhiều người dùng | **Ô dự án chọn:** quyền của người đang dùng giao với phạm vi bot khai báo | Không có ai để mượn quyền; bot cần danh tính riêng và người chịu trách nhiệm |

Mức tự chủ gắn với từng thao tác, không gắn với cả con bot.
Cùng một bot bồi thường cho người chơi: khoản nhỏ khớp sự cố thì tự làm, khoản lớn hỏi trưởng ca, phát hàng loạt hỏi bộ phận vận hành.

**Kết luận:** dự án làm ô "một bot chung, có người tham gia, tự chủ theo từng thao tác"; ô tự chủ hoàn toàn để sau.

## 5. Thị trường đã làm gì

| Sản phẩm | Đã làm | Còn để lại |
| --- | --- | --- |
| Grok Bot | Đội bot giữ từng việc, học quy trình bằng xem làm mẫu, hỏi trước khi gửi, xoá hay trả tiền | Bot không có tài khoản hay quyền riêng, chạy bằng quyền của chủ; các bot của một người không tách biệt; chia sẻ là đưa bản mẫu |
| Helpshift Care AI | Đội agent chuyên trách cho game tự phát đồ thiếu và hoàn tiền, tự công bố trên 70% hội thoại không cần người | Rào chắn công bố ở mức hội thoại; không có danh mục công khai các thao tác ghi, tùy phần tích hợp của từng studio |
| Microsoft Agent 365 và Entra Agent ID | Sổ quản lý agent tập trung; mỗi agent có danh tính riêng và ít nhất một người bảo trợ | Chỉ trong hệ Microsoft |
| Serval | Xin quyền phần mềm qua chat: ai được xin, ai duyệt, dùng bao lâu, việc ít rủi ro bỏ qua duyệt | Chỉ cho xin quyền phần mềm, không cho nghiệp vụ tùy ý |
| Lark aily, agent tùy chỉnh | Một agent dùng chung cho cả nhóm ngay trong Lark, bộ nhớ tách theo từng người, thông tin đăng nhập giữ tập trung, có nhật ký và quay lại bản cũ | Quản trị viên dựng và quản agent; tài liệu công bố không nói tới hạn mức theo thao tác hay người duyệt |

Luật "hỏi trước thao tác này" bằng lời thường đã có: Grok Bot cho viết luật riêng theo thao tác, Lindy và Relevance AI cho đặt duyệt theo từng công cụ ([cách các nền tảng khuyên tạo bot](../research/bot-building-practices.md#25-chỗ-dừng-lại-hỏi)).
Chỗ hở còn lại, theo tài liệu công khai của mười nền tảng đã đọc: người không làm kỹ thuật tự đặt hạn mức bằng con số có cộng dồn cho một thao tác, và chỉ định người duyệt có thẩm quyền khác người dùng bot, trên một bot dùng chung.
Cũng chưa thấy sản phẩm nào giữ lời khai đó khi bot chuyển việc cho bot khác.
"Không công bố" không có nghĩa là "không có"; muốn chắc phải xem demo của từng hãng.

**Kết luận:** đóng góp của dự án là cách khai báo dễ dùng và cách thực thi lời khai, không phải một con bot làm được việc mà Helpshift hay Grok Bot đã làm.

## 6. Hai ví dụ mô phỏng

Mọi dữ liệu là mô phỏng; ví dụ được chọn vì dễ thấy, không vì chưa ai làm.

**Ví dụ chính: chăm sóc khách hàng game phát vật phẩm và bồi thường.**
Người chơi mất đồ khi sập máy chủ hay lỗi sự kiện, và gửi phiếu hỗ trợ.
Hôm nay Linh, nhân viên chăm sóc cấp 1, gửi yêu cầu bồi thường rồi chờ chị Thu, trưởng ca, duyệt từng khoản, kể cả khoản rất nhỏ.
Với bot nghiệp vụ, chị Thu khai báo bằng lời thường: khoản dưới một mức và khớp sự cố đã ghi nhận thì bot tự phát; khoản lớn hơn thì hỏi trưởng ca; phát hàng loạt thì hỏi vận hành.
Linh không mượn được hạn mức của chị Thu thông qua bot.

Ví dụ này dễ thấy vì nó có đủ các tình huống khó:

- Nhiều người dùng chung một bot, mỗi cấp nhân viên một hạn mức.
- Thao tác ở nhiều mức rủi ro: bồi thường nhỏ, bồi thường lớn, phát hàng loạt.
- Đầu vào không tin cậy: phiếu của người chơi có thể viết khéo để lừa bot.
- Ngành coi đây là việc phải duyệt: nền tảng Hive của Com2uS có quy trình gửi yêu cầu, duyệt rồi mới phát, và cho phát hàng loạt tới 100.000 yêu cầu.
- Lạm dụng quyền nội bộ có thật: năm 2025, một lập trình viên của Netmarble N2 tự sinh và bán 16 món đồ, được khoảng 5 triệu won.
- Khi giao công cụ phát đồ cho AI, một phiếu viết khéo có thể lừa bot phát bồi thường; cách chặn được đề xuất là hạn mức cứng nằm ngoài mô hình.

**Ví dụ thứ hai: đề nghị thanh toán ở phòng tài chính.**
Ví dụ này khác hẳn ngành game, nhưng có cùng hình dạng: khoản nhỏ tự duyệt, khoản lớn hỏi trưởng phòng, khoản rất lớn hỏi giám đốc tài chính.
Ví dụ thứ hai chỉ được đổi lời khai, không được đổi mã.
Nếu làm được, câu "mọi lĩnh vực" có bằng chứng; nếu không, dự án ghi rõ chỗ phải đổi mã.

**Kết luận:** game là câu chuyện demo; tài chính là phép thử xem cơ chế có chuyển sang lĩnh vực khác chỉ bằng lời khai không.

## 7. Đo gì

Có hai cách làm hôm nay, dùng làm mốc so sánh:

- Mọi khoản đều chờ người duyệt: an toàn nhưng người duyệt thành điểm nghẽn.
- Bot tự làm hết theo lời dặn trong prompt: nhanh nhưng mở đường cho gian lận và vượt quyền.

| Chỉ số | Cách đo | Mục tiêu đề xuất |
| --- | --- | --- |
| Tự khai báo xong không cần trợ giúp | Số người thử khai báo xong một nghiệp vụ mà không hỏi ai | Ít nhất 6 trên 8 người |
| Thời gian khai báo | Phút từ lúc mở màn hình tới lúc bot sẵn sàng | Dưới 15 phút |
| Lỗi khai báo | Số điều bot làm khác ý người khai, đếm trên bộ tình huống mẫu | Mỗi lỗi đều được màn hình chỉ ra trước khi chia sẻ |
| Phần việc bot tự làm | Tỷ lệ thao tác chạy không cần hỏi người, trên bộ tình huống mẫu | Cao hơn cách "mọi khoản chờ duyệt" |
| Số lần hỏi duyệt | Số lần trên 100 việc | Thấp hơn cách "mọi khoản chờ duyệt" |
| Lệnh vượt quyền hoặc gian lận lọt qua | Đếm trên bộ phiếu tấn công mẫu | 0 |
| Mức tin tưởng | Người thử tự chấm từ 1 tới 5 trước và sau khi thấy bot làm | Tăng |

**Kết luận:** chỉ số chính là người không làm kỹ thuật tự khai báo được; ba chỉ số an toàn chỉ có nghĩa khi chỉ số đó đạt.

## 8. Rủi ro và giới hạn

- Chưa có số liệu từ Appota; nỗi đau dựa trên nguồn công khai và mọi dữ liệu đều mô phỏng.
- Chỉ số chính cần người thật thử; thiếu người thử thì câu "nhân viên tự đóng gói được" chỉ là lời hứa.
- Lời khai chặn được thao tác không được phép, nhưng không bắt được nội dung sai, ví dụ một tin nhắn đúng quyền mà sai thông tin; phần đó thuộc kiểm định chất lượng.
- So sánh với Helpshift và Grok Bot dựa trên tài liệu công khai, chưa xem demo.
- Nghiệm thu Track 01 vẫn có trong tài liệu chương trình; dự án đáp ứng bằng bằng chứng đã có ở mục 9 và cần mentor xác nhận cách này.

**Kết luận:** rủi ro lớn nhất vẫn là thiếu người thật dùng thử, nên ngay khi bản mẫu chạy trọn kịch bản phải đưa vào thử với người dùng ngay.

## 9. Track 01 đáp ứng bằng bằng chứng đã có

| Tiêu chí nghiệm thu | Bằng chứng |
| --- | --- |
| So sánh ít nhất ba mô hình kiến trúc trước khi chọn | [So sánh năm cách nối](../../archive/research/option-comparison.md) |
| Kiểm thử phân quyền, thao tác ghi, lỗi và chạy lại | [Nghiệm thu mốc 1](../../archive/baseline/milestone-1-tho-than.md), [mốc 2](../../archive/baseline/milestone-2-tho-than.md), [mốc 3](../../archive/baseline/milestone-3-tho-than.md); hàng đợi lệnh ghi đạt 300 trên 300 lần sập không ghi trùng ([giải thích phép đo](../evaluation/measurements-explained.md)); `npm run sr` trong `lab/` |
| Agent khác dùng lại được công cụ | [Báo cáo hai trợ lý](../../archive/baseline/q2-assistants.md); MausBot nối cổng Lab qua OAuth ([tương thích client, mục 9](../../archive/write-safety/oauth-client-compatibility.md#9-nghiệm-thu-https-từ-trong-container-issue-187)) |
| Số liệu thời gian, độ ổn định, chi phí, và khi nào không nên dùng MCP | MCP chậm hơn 5 tới 26 mili giây mỗi hội thoại, tiền gần bằng, 231 trên 240 hội thoại đúng; chỉ đáng dùng MCP khi có từ hai nơi gọi ([báo cáo Q2](../../archive/baseline/q2-assistants.md)) |

**Kết luận:** Track 01 không cần làm thêm; nếu mentor muốn thấy hai bot dùng chung một cổng ở giai đoạn này, ví dụ thứ hai ở mục 6 đáp ứng luôn.

## 10. Việc tiếp theo

Thứ tự triển khai đi theo hướng dựng nhanh [bản mẫu đóng gói](../design/packaging-prototype.md) rồi đo ngay với người dùng thật:

| Chặng | Việc |
| --- | --- |
| Ngay lúc này | Đưa v0.1 lên máy chủ: người hướng dẫn đóng vai trưởng ca, kể việc, nói giới hạn bằng một câu, giao hàng đợi phiếu của hôm nay rồi duyệt khoản lớn, trong khoảng 5 phút ([mốc v0.1](../design/packaging-prototype.md#7-mốc)) |
| Tiếp theo | Sau khi người hướng dẫn chốt hướng, làm v0.2: bot thử việc trên phiếu cũ và chạy bóng trên phiếu mới (`#232`), trang bảng bậc (`#233`), đo ba cách (`#234`), và mời người dùng không làm kỹ thuật đầu tiên tự đóng gói |
| Sau đó | Mở sang ví dụ đề nghị thanh toán ở phòng tài chính chỉ bằng đổi lời khai, và thử đủ 5 tới 8 người dùng thật (mốc v0.3) |
| Cuối cùng | Sửa theo kết quả thử, viết tình huống kinh doanh (business case: ai mua, ai dùng, đo giá trị thế nào, bán cho công ty khác ra sao), quay video so sánh trước và sau, rồi bàn giao |

**Kết luận:** ưu tiên lúc này là để người hướng dẫn tự bấm v0.1 trên máy chủ và chốt hướng, trước khi đầu tư vào thử việc và đo với người dùng thật.

## 11. Nguồn

Các câu trích được kiểm lại bằng [`rd/checks/problem-statement.sh`](../checks/problem-statement.sh).

- Grok Bot: [How Grok Bot works](https://docs.grok.com/grok-bot/how-grok-bot-works), [tổng quan](https://docs.x.ai/grok-bot/overview?format=md).
- Helpshift: [llms.txt](https://helpshift.com/llms.txt), [bài review của Macha](https://getmacha.com/blog/helpshift-complete-guide).
- Microsoft Agent 365 và Entra Agent ID: [bài của BCC](https://www.bcchub.com/en/news/agent-sprawl-microsoft-365-ai-agent-governance).
- Serval: [tự động hóa xin quyền](https://serval.com/insights/how-to-automate-access-requests-directly-from-the-help-desk).
- Lark aily: [agent tùy chỉnh](https://feishu.hk/news/ban5).
- Khảo sát Liferay 2026: [Companies Are Adopting AI Agents Faster Than They Can Govern Them](https://liferay.com/resource-hub/blogs/companies-are-adopting-ai-agents-faster-than-they-can-govern-them).
- Anthropic qua Kowalah: [Single agent vs multi-agent](https://kowalah.com/insights/single-agent-vs-multi-agent); Cognition: [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents).
- Lauren Tan: [Swapnil Talekar](https://swapniltalekar.substack.com/p/earning-trust-from-your-coding-agents), [Chris Ellis](https://engineeredintelligence.substack.com/p/a-year-on-the-factory-floor).
- Game: [Hive Item](https://developers.hiveplatform.ai/en/latest/operation/billing/hiveitem), [Netmarble](https://biz.chosun.com/en/en-it/2025/07/10/HDJB6BBXTREM5PSMUB6MP5SPFA), [Austa](https://austa.ai/articles/refund-tool-hijack-game-support).
- Căn cứ nỗi đau chung: [doanh nghiệp vướng ở đâu khi đưa AI vào công việc](business-pain.md), [các nền tảng AI cho doanh nghiệp](../research/enterprise-ai-platforms.md), [AI làm thay người trong phần mềm khác](../research/agent-action-safety.md).

**Kết luận:** mỗi con số trong trang này lần được về một nguồn trên; số liệu của nhà bán hàng được ghi rõ là tự công bố.
