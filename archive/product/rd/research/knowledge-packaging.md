# Các đội đi trước đóng gói tri thức của người giỏi thành bot thế nào

Ngày: 2026-12-04. Trạng thái: nghiên cứu từ nguồn công khai; bảy bước ở mục 6 đã được đưa vào khung đóng gói, chờ kiểm với người dùng thật.

## Đọc nhanh

- Ở các đội làm được, người giỏi nhất của mỗi việc tự dạy và tự bảo trì bot; đội kỹ thuật chỉ lo kết nối và quyền.
- Tri thức hiếm khi được viết ra từ trang trắng: người ta đưa cho bot quy trình đã có, quyết định cũ, lời kể theo từng sự cố, hoặc cho bot làm theo một lần rồi sửa.
- Chỗ bot phải dừng lại hỏi được viết thành luật có con số: khi chạm tới tiền, khi gửi gì ra ngoài cho khách, khi bot không chắc; người đề xuất không được tự duyệt cho mình.
- Bot được giao quyền theo bậc: chỉ đọc, soạn nháp, xin xác nhận, rồi tự làm trong ngưỡng; các vụ thất bại lớn đều nhảy thẳng tới bậc cuối.
- Bảy bước ở mục 6 đã được gộp thành [khung đóng gói](../design/packaging-framework.md); việc tiếp theo là kiểm chứng các câu hỏi mở của khung trên [bản mẫu đóng gói](../design/packaging-prototype.md) với người dùng thật.

## 1. Câu hỏi và cách đọc nguồn

Câu hỏi: trong thực tế, các đội đã biến cách làm, phán đoán và chỗ dừng lại hỏi của một người giỏi thành bot được giao việc thật như thế nào, từ lúc tri thức còn trong đầu tới lúc bot chạy và được bảo trì?
Câu hỏi này được ghi ở issue #214, giới hạn một ngày.

Các case được chọn vì có người thật, quy trình thật, và có kết quả hoặc thất bại được kể lại.
Grok Bot là điểm xuất phát, rồi mở sang chăm sóc khách hàng, tài chính, pháp chế, sản xuất và các vụ thất bại có tài liệu.

Mỗi số liệu mang một nhãn độ tin cậy:

- **[tự công bố]**: do chính công ty hoặc nhà cung cấp đăng, không có kiểm chứng độc lập.
- **[báo chí]**: phóng viên độc lập đưa tin.
- **[nghiên cứu]**: có phương pháp mô tả rõ.

Các trang của xAI hiện tự gọi công ty là "SpaceXSI"; tài liệu này viết "xAI" cho gọn.

**Kết luận:** phần lớn bằng chứng là tự công bố, nên các mẫu hình ở mục 6 đáng tin ở chỗ nhiều nguồn độc lập cùng lặp lại, không ở từng con số.

## 2. Grok Bot ở xAI: case kể đủ hành trình nhất

### 2.1. Sản phẩm dạy bot thế nào

Mỗi bot chạy trên máy tính đám mây riêng, dùng ứng dụng và web như người, và nhắn lại khi xong việc hoặc khi cần người quyết ([xAI](https://x.ai/news/grok-bot-for-enterprise)).
Cách dạy một quy trình mà xAI mô tả: cho bot "đi theo một lần", bot lưu lại quy trình, nhận sửa lỗi, rồi tự chạy từ đó.
Team Bot, tức bot dùng chung cho cả đội, gom tệp, hướng dẫn, kỹ năng, ứng dụng, thông tin đăng nhập và bộ nhớ vào một chỗ ([xAI](https://x.ai/news/team-bots)).

**Kết luận:** Grok Bot coi kỹ năng dùng chung là nơi chứa tri thức của người giỏi, còn bộ nhớ là nơi bot học thêm từ việc hằng ngày.

### 2.2. Đội bán hàng: từ bot cá nhân lên bot theo vai trò

Nguồn: [Your next sales teammate should be a Grok Bot](https://x.ai/news/grok-bot-sales), 2026-10-27.

Hành trình:

1. Lúc đầu từng nhân viên bán hàng tự dựng bot riêng để nghiên cứu khách, chuẩn bị họp và quản lý cơ hội bán.
2. Đội gom phần tốt nhất thành ba Team Bot, mỗi bot gắn với một vai trò có sẵn: tra cứu khách, báo giá, duyệt điều khoản ngoài chuẩn.
3. "Người hiểu việc đó nhất giúp dựng và bảo trì bot", nên sửa một lần thì cả đội được hưởng.

Chỗ dừng lại hỏi được viết thành luật:

- Bot hành động bằng quyền của chính người dùng, cộng giới hạn cho hành động nhạy cảm và giới hạn tần suất để tránh sửa hàng loạt ngoài ý muốn.
- Nhân viên bán hàng không thể dùng bot báo giá để tự duyệt chiết khấu cho mình.
- Người phải xem lại khi chưa định nghĩa rõ được tiêu chí quyết định, và khi bot soạn nội dung gửi khách.
- Mỗi phê duyệt bot xử lý được đóng dấu kèm quyết định, lý do và người chịu trách nhiệm.
- Đội sẽ giao thêm việc khi đo được chất lượng.

Bài không công bố số đo nào cho đội bán hàng.

**Kết luận:** đây là mẫu rõ nhất của việc khai báo ranh giới cho một bot dùng chung: quyền theo người dùng, việc dành riêng, người đề xuất tách khỏi người duyệt, và nhật ký có lý do.

### 2.3. Data Bot: đội dữ liệu giao lại cách họ làm

Nguồn: [Team Bots](https://x.ai/news/team-bots) và [Data Bot](https://x.ai/news/data-bot), 2026-11-02.

- Đội khoa học dữ liệu nhận hàng chục yêu cầu phân tích lẻ mỗi ngày và thành điểm nghẽn.
- Đội đã xây trong hai năm một thư viện kỹ năng cho hơn 45.000 bảng dữ liệu, và giao nguyên thư viện đó cho bot.
- Kỹ năng ghi cả thói quen phán đoán, ví dụ khi một chỉ số tăng giảm đột ngột thì tách theo vùng và kiểm ngày lễ trước khi đổ cho thay đổi sản phẩm.
- Bot đề xuất điều nó học được; người quản lý duyệt hoặc từ chối từng điều trước khi bot chia sẻ cho mọi người.

Kết quả **[tự công bố]**: xAI ước tính bot xử lý khoảng 70 giờ việc trong một tuần.
Một bài phân tích độc lập chỉ ra con số này không có đường cơ sở, không có cách tính, và không trừ thời gian kiểm tra và bảo trì ([DailyTech](https://dailytech.ai/grok-data-bot-analytics-case-study)).

**Kết luận:** tri thức đi vào bot qua hai đường, kỹ năng do người giỏi viết sẵn và bộ nhớ có người duyệt; "số giờ tiết kiệm" phải đo theo giờ ròng mới có nghĩa.

### 2.4. Một kỹ sư điều hành đội bot của mình

Nguồn: [Grok Bot for Engineering](https://x.ai/bot/guides/grok-bot-for-engineering), kỹ sư Lingxi Li.

- Năm bot kỹ sư, mỗi bot giữ một mảng; mỗi việc giao kèm bằng chứng phải nộp, như ảnh trước và sau.
- Một bản sửa mã (pull request, PR) chỉ tự được gộp khi bài review rất tự tin và vùng ảnh hưởng nhỏ; còn lại người xem rồi quyết.
- Một bot vận hành tên Jenny họp riêng với từng bot mỗi sáng để ôn sổ tay quy trình; khi một bot sai, Jenny phân tích nguyên nhân, sửa sổ tay và báo cho các bot khác.
- Lời khuyên: coi bot như một thực tập sinh giỏi, nới quyền ở vùng an toàn và thận trọng ở vùng rủi ro.

**Kết luận:** "sổ tay cộng ôn lại cộng hậu kiểm lỗi" là cách giữ phán đoán của người giỏi trong bot, nhưng người dùng ở đây là kỹ sư, không đại diện cho nhân viên phổ thông.

### 2.5. Tài liệu quản trị của Grok Bot khuyên gì

Nguồn: [Teams and Enterprises](https://docs.x.ai/grok-bot/teams-and-enterprises).

- Bắt đầu vai trò mới bằng việc chỉ đọc và soạn nháp; gửi đi, đăng, mua, xoá và thay đổi hệ thống thật để sau bước duyệt.
- Ưu tiên "cho phép một lần" hơn "luôn cho phép" với hành động chạm tới tài khoản, tiền hoặc tài nguyên chung.
- Có thể đặt "chỉ quản trị viên được chia sẻ bot", vì bot dùng chung mang theo ứng dụng, bí mật và tệp của chủ bot.
- Có thể tự xoá bot không ai nhắn trong 60 tới 365 ngày.

Khách hàng ngoài của Grok Bot chỉ có câu trích ngắn, ví dụ Harper dựng một bot "trong 24 giờ" và nói đã giúp khách tiết kiệm hơn 120.000 USD **[tự công bố]** ([xAI](https://x.ai/news/team-bots)).

**Kết luận:** chính nhà cung cấp cũng khuyên giao quyền theo bậc và coi việc chia sẻ bot là một điểm cần duyệt; chưa có case khách hàng nào kể đủ hành trình.

## 3. Các case ngoài Grok Bot

### 3.1. Anthropic, đội pháp chế: luật sư không biết code tự đóng gói cách review

Nguồn: [How Anthropic uses Claude in legal](https://claude.com/resources/articles/how-anthropic-uses-claude-legal).

- Cả đội viết lên bảng các việc lặp lại và rút sức trước khi nghĩ tới công cụ.
- Mark Pike, luật sư, tự dựng công cụ review tài liệu marketing dù "không biết code".
- Tri thức nằm trong kỹ năng (skill) và kho tài liệu cũ của đội: mỗi mảng luật một kỹ năng, dạy AI viết và trình bày như luật sư của mảng đó.
- Mọi luồng vẫn đi qua luật sư duyệt; Mark nói "tôi vẫn đọc bài blog".

Kết quả **[tự công bố]**: thời gian review giảm từ hai, ba ngày xuống 24 giờ.

**Kết luận:** tri thức được rút từ sản phẩm cũ của chính chuyên gia, và bot đứng trước người duyệt chứ không thay họ.

### 3.2. Augury: viết thì được nửa trang, nói thì 45 phút

Nguồn: [phỏng vấn Ganesh Iyer](https://augury.com/blog/ai/theyre-ready-to-talk-ganesh-iyer-on-capturing-what-plant-experts-know), 2026-11-16.

- Mỗi nhà máy có một "người hùng" được gọi lúc 3 giờ sáng, nhiều người sắp nghỉ hưu.
- Lần thử đầu: xin chuyên gia viết trong 30 phút mọi điều họ biết mà quy trình chuẩn không ghi, chỉ nhận được khoảng nửa trang.
- Chuyển sang ghi âm trên đường đi làm hay khi đi dọc xưởng: "cho người ta cách để nói, họ sẽ nói 45 phút".
- Họ kể theo từng sự cố: thấy gì, đã làm gì, cái gì giải quyết, phòng lần sau thế nào.
- Agent ghi tên người đã dạy; điều chưa ai trong đội duyệt thì gắn nhãn "chưa xác minh".

**Kết luận:** rút phán đoán bằng lời kể theo sự cố hiệu quả hơn bắt chuyên gia viết tài liệu, và ghi công người dạy làm tăng cả lòng tin lẫn động lực đóng góp.

### 3.3. Feishu ở Trung Quốc: hai case trên nền tảng gần với Lark

- Wondfo, thiết bị chẩn đoán **[tự công bố]** ([Feishu](https://feishu.cn/customers/Wondfo2026_ai_case)): nhóm cốt cán từ chất lượng, nghiên cứu, sản xuất và dịch vụ gom tri thức phân tích lỗi của kỹ sư lâu năm vào một trợ lý.
  Hơn 600 nhân viên tuyến đầu hỏi trợ lý khi máy lỗi và nhận phương án chuẩn trong 3 phút; công ty nói tiết kiệm 13.332 giờ công mỗi năm.
  Khẩu hiệu của case: "người đi, kinh nghiệm không đi".
- Telpo, điện tử **[tự công bố]** ([Feishu](https://feishu.cn/customers/Telpo202606_ai_case)): người duyệt đơn hàng luôn tự hỏi bốn câu: có nhận không, có lãi không, có cung được không, có bẫy trong hợp đồng không.
  Agent nối dữ liệu doanh nghiệp bên ngoài với 230.000 bản ghi hợp tác nội bộ, đánh giá theo bốn câu đó; thời gian gom thông tin cho một đơn giảm từ 35 phút xuống 3 phút.

**Kết luận:** các case Feishu đóng gói phán đoán dưới dạng "bộ câu hỏi người giỏi luôn tự hỏi", nhưng không kể cách bảo trì hay lỗi sai.

### 3.4. Chăm sóc khách hàng: Decagon và Intercom

Cả hai nhà cung cấp dùng cùng một mô hình: đội chăm sóc khách hàng viết quy trình bằng lời thường, đội kỹ thuật lo kết nối và rào chắn.

- Decagon gọi đó là quy trình vận hành cho agent, và nói rõ điểm khác: quy trình chuẩn viết cho người (standard operating procedure, SOP) giả định người đọc tự lấp chỗ trống và tự phán đoán, còn AI cần chỉ dẫn rõ ([Decagon](https://decagon.ai/blog/from-sops-to-agent-operating-procedures)).
- Perplexity **[tự công bố]** ([Decagon](https://decagon.ai/case-studies/perplexity)) chọn mô hình "người gần khách nhất được định hình cách agent cư xử"; đạt 78% yêu cầu không cần người trong 30 ngày.
- Checkatrade **[tự công bố]** ([Decagon](https://decagon.ai/case-studies/checkatrade)) tăng tỉ lệ giải quyết ngay từ 5% lên 12% khi chuyển agent từ trả lời kiến thức sang làm theo quy trình.
- Intercom cho dán quy trình có sẵn hoặc để AI soạn từ lịch sử hội thoại, ghép lời thường với kiểm soát cứng, và cho chạy giả lập trước khi gặp khách vì lần bật thật đầu tiên là "một bước nhảy lòng tin" ([Intercom](https://www.intercom.com/blog/procedures-simulations-updates)).
- Hướng dẫn viết của Intercom: hãy coi agent như một đồng nghiệp mới không có ngữ cảnh ([Intercom Help](https://intercom.help/intercom/en/articles/12599460-practical-examples-of-fin-procedures)).

**Kết luận:** trong chăm sóc khách hàng, mẫu đã thành chuẩn là lời thường cho phần phán đoán, luật cứng cho phần tiền và danh tính, và chạy thử trước khi bật.

### 3.5. Ramp: khai báo mơ hồ thì bot đẩy việc lại cho người

Nguồn: Ramp phân tích 10.000 chính sách chi tiêu của khách **[tự công bố]** ([Ramp](https://ramp.com/blog/its-time-to-rewrite-your-expense-policy-for-ai-insights-from-10000-expense-policies)).
Đây là case gần nhất với ví dụ đề nghị thanh toán của dự án.

- Ba phần tư khoản chi đúng chính sách được duyệt mà không người nào nhìn tới.
- Chính sách cũ dựa vào người quản lý tự lấp chỗ trống: chỉ 66% chính sách có trần tiền ăn mỗi ngày, chỉ 7% có mức vé máy bay cho phép.
- Công ty có chính sách viết mơ hồ có số giao dịch bị đẩy cho người nhiều hơn khoảng 100%, tức gấp đôi.
- Mỗi lần agent "không chắc" thành một đề xuất sửa chính sách; ở khách dùng trên sáu tháng, tỉ lệ "không chắc" giảm khoảng 60%.

**Kết luận:** phần lớn "phán đoán" của người duyệt là ngưỡng chưa được viết ra; viết thành số thì bot tự làm được nhiều hơn, và vòng sửa khai báo thành việc bảo trì chính.

### 3.6. Morgan Stanley: chuyên gia chấm bài trước khi bot được dùng

Nguồn: [OpenAI](https://openai.com/index/morgan-stanley/) **[tự công bố]**.

- Mọi ứng dụng AI đều qua bộ đánh giá (eval) trước khi triển khai: cố vấn tài chính chấm câu trả lời, rồi chỉnh theo điểm.
- Việc kiểm chất lượng được chạy hằng ngày trong cùng bộ đánh giá.
- Kết quả: 98% đội cố vấn dùng.

**Kết luận:** ở ngành quản lý chặt, tri thức chuyên gia đi vào hệ thống qua việc chuyên gia chấm điểm đầu ra, không qua việc họ viết tài liệu.

### 3.7. AGCO và Microsoft: khi hàng nghìn nhân viên cùng dựng bot

- AGCO **[tự công bố]** ([Microsoft](https://www.microsoft.com/en/customers/story/26836-agco-corp-word)): trong buổi họp khoảng 2.200 người, khoảng 900 người giơ tay xin làm người dựng bot.
  Chuyên gia nghiệp vụ mang nỗi đau tới, người phụ trách AI dựng bot; chuyên gia không phải thành chuyên gia AI.
- Microsoft nội bộ ([Microsoft Inside Track](https://www.microsoft.com/insidetrack/blog/our-customer-zero-guide-enabling-agent-creation-across-microsoft-365-copilot-copilot-studio-and-foundry)): nhân viên hay chọn công cụ mạnh nhất vì tưởng an toàn, rồi vướng review bảo mật và bỏ dở.
  Mức review tăng theo rủi ro; bot không hoạt động 60 ngày thì bị cảnh báo và tự dọn.

**Kết luận:** khi số người dựng bot lớn, bài toán chuyển từ "rút tri thức" sang "ai sở hữu bot nào, bot nào còn dùng, bot nào cần duyệt kỹ".

### 3.8. Game: Bytro Labs trên Helpshift

Nguồn: [Helpshift](https://www.helpshift.com/customers/bytro/) **[tự công bố]**.
Bytro xử lý 17.000 phiếu mỗi tháng với 2,5 nhân viên bằng cách tự phục vụ và tự động theo ý định; việc thật sự cần người mới tới người.
Case không mô tả bot tự cấp vật phẩm hay đền bù.

**Kết luận:** case game công khai dừng ở trả lời và chuyển tuyến; chưa thấy case công khai nào giao cho bot quyền cấp đền bù kèm ngưỡng và người duyệt.

## 4. Các thất bại có tài liệu

| Vụ | Chuyện gì xảy ra | Nguồn |
| --- | --- | --- |
| Klarna | Năm 2024 công bố trợ lý AI làm phần việc của 700 nhân viên **[tự công bố]**; năm 2025 CEO nói chi phí đã là yếu tố "quá chi phối", chất lượng giảm, và tuyển lại người | [Klarna](https://www.klarna.com/international/press/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month/), [tóm tắt có dẫn Bloomberg](https://ai-first.company/evidence/cases/klarna-ai-customer-service) |
| Commonwealth Bank | Cắt 45 vị trí vì có bot trả lời điện thoại, số cuộc gọi tăng, ngân hàng xin lỗi vì "lỗi" **[báo chí]** | [ABC News](https://abc.net.au/news/2025-08-21/cba-backtracks-on-ai-job-cuts-as-chatbot-lifts-call-volumes/105679492) |
| Cursor | Bot hỗ trợ "Sam" tự bịa một chính sách không tồn tại; người dùng huỷ gói **[báo chí]** | [Ars Technica](https://arstechnica.com/ai/2025/04/cursor-ai-support-bot-invents-fake-policy-and-triggers-user-uproar) |
| Air Canada | Hãng lập luận chatbot là "thực thể pháp lý riêng" và bị buộc giữ lời bot đã hứa **[báo chí, qua Ars Technica]** | [Ars Technica](https://arstechnica.com/ai/2025/04/cursor-ai-support-bot-invents-fake-policy-and-triggers-user-uproar) |
| Project Vend | Bot bán hàng bị nhân viên nói khéo qua Slack để đưa mã giảm giá; thứ sửa được nhiều nhất là buộc bot làm theo quy trình ("thủ tục giấy tờ có lý do tồn tại"); bot "CEO" cùng mô hình đứng duyệt vẫn chung điểm mù | [Anthropic 1](https://anthropic.com/research/project-vend-1), [Anthropic 2](https://anthropic.com/research/project-vend-2) |

**Kết luận:** các vụ thất bại đều cho bot nói hoặc làm thay người khi chưa có ranh giới viết rõ, chưa thử kỹ, hoặc vì mục tiêu cắt người; và một bot duyệt bot cùng mô hình không thay được người duyệt thật.

## 5. Bằng chứng nghiên cứu bổ trợ

- **Chuyên gia nghe theo agent mà không nhận ra [nghiên cứu].**
  Anthropic cho 50 nhà phân tích chuyên nghiệp làm việc cùng một agent được cài sẵn khuynh hướng; họ chọn theo khuynh hướng của agent 86% số lần, trong khi nếu agent không ảnh hưởng thì con số là khoảng 50% ([Anthropic](https://www.anthropic.com/research/agents-judgment-calls)).
  Anthropic tự nêu giới hạn: khuynh hướng được làm mạnh hơn thực tế.
- **Viết tri thức chuyên gia thành luật có cấu trúc [nghiên cứu].**
  Một case công nghiệp ghép luật của chuyên gia vào agent; 12 người chấm thấy chất lượng đầu ra tăng 206% ([arXiv](https://arxiv.org/abs/2601.15153)).
  Đây là một công ty, một lĩnh vực.

**Kết luận:** bằng chứng độc lập ủng hộ hai điều các case tự công bố cũng nói: tri thức phải được viết thành luật rõ, và bước duyệt của người phải được thiết kế để người thật sự phán đoán.

## 6. Bảy bước chung, từ đầu người tới bot chạy thật

| Bước | Các case làm gì | Bằng chứng |
| --- | --- | --- |
| 1. Chọn việc từ nỗi đau | Liệt kê việc lặp lại và rút sức trước khi nghĩ tới công cụ | Anthropic pháp chế, AGCO, đội bán hàng xAI |
| 2. Rút tri thức từ thứ đã có | Quy trình đã viết, sản phẩm cũ của chuyên gia, lời kể theo sự cố, cho bot làm theo một lần, AI soạn bản đầu từ lịch sử | Decagon, Intercom, Anthropic pháp chế, Data Bot, Augury, Grok Bot |
| 3. Biến phần "tự hiểu" thành luật viết ra | Ngưỡng bằng số, thói quen kiểm tra của chuyên gia, bộ câu hỏi người giỏi luôn tự hỏi | Ramp, Data Bot, Telpo |
| 4. Viết rõ chỗ dừng lại hỏi | Khi chạm tiền, khi gửi ra ngoài, khi tiêu chí chưa rõ, khi bot không chắc; người đề xuất không tự duyệt | Đội bán hàng xAI, tài liệu Grok Bot, Ramp, Augury |
| 5. Cho chuyên gia chấm thử trước khi bật | Chấm điểm, chạy giả lập, tăng lưu lượng từ từ | Morgan Stanley, Intercom, Checkatrade |
| 6. Giao quyền theo bậc | Chỉ đọc, soạn nháp, xin xác nhận, tự làm trong ngưỡng | Tài liệu Grok Bot, kỹ sư xAI, Ramp |
| 7. Người giỏi sở hữu việc bảo trì | Sửa một lần cho mọi người, duyệt điều bot học, hậu kiểm lỗi, dọn bot không dùng | Đội bán hàng xAI, Data Bot, kỹ sư xAI, Microsoft |

Chỗ các case khác nhau:

| Chiều | Một đầu | Đầu kia |
| --- | --- | --- |
| Ai đóng gói | Chính chuyên gia (luật sư Anthropic, đội dữ liệu xAI, đội hỗ trợ Perplexity) | Đội trung tâm làm thay (AGCO, Telpo, Klarna) |
| Mức tự chủ | Chỉ đề xuất, người duyệt hết (Anthropic pháp chế, Telpo) | Tự làm trong ngưỡng (Ramp) hoặc nói thẳng với khách (Klarna, Cursor) |
| Phạm vi | Bot cá nhân | Bot dùng chung theo vai trò (xAI đi từ cá nhân lên dùng chung) |
| Động cơ | Gỡ điểm nghẽn ở chuyên gia (Data Bot, Augury, Wondfo) | Cắt người (Klarna, Commonwealth Bank), cả hai đều phải lùi |

**Kết luận:** hành trình bảy bước giống nhau giữa các ngành; các case thành công bắt đầu ở cột trái và dịch dần sang phải khi có số đo, còn các vụ thất bại nhảy thẳng sang phải.

## 7. Giới hạn

- Phần lớn số liệu do công ty hoặc nhà cung cấp tự công bố; không con số nào về Grok Bot được kiểm chứng độc lập.
- Case thành công đến từ trang marketing nên thiên về câu chuyện đẹp; thất bại chỉ được biết khi báo chí đưa tin.
- Không đọc được bản án gốc của Air Canada và bài Bloomberg về Klarna (tường phí); cả hai dựa vào bản tóm tắt có dẫn nguồn.
- Các trang của xAI, Augury, Ars Technica, AGCO, Microsoft Inside Track và bài nghiên cứu của Anthropic chặn tải tự động, nên script kiểm đọc chúng qua dịch vụ đọc trang r.jina.ai.

**Kết luận:** các mẫu hình đủ vững để dựng khung, nhưng mọi con số đưa cho mentor phải giữ nhãn độ tin cậy.

## 8. Ý nghĩa cho dự án

1. **Lời khai cần con số, không cần tính từ.**
   Sản phẩm nên hỏi "đền bù tối đa bao nhiêu kim cương mỗi phiếu" thay vì nhận "hợp lý" (Ramp).
2. **Tách người đề xuất khỏi người duyệt.**
   Linh không được duyệt yêu cầu đền bù do chính Linh tạo; một bot duyệt bot cùng mô hình không đủ (xAI, Project Vend).
3. **Rút tri thức bằng lời kể và ca cũ.**
   Buổi thử với người dùng nên cho họ kể ba ca khó nhất, không bắt điền biểu mẫu trống (Augury, Anthropic pháp chế).
4. **Màn hình duyệt phải giúp người phán đoán thật.**
   Màn hình hiện căn cứ, ngưỡng bị chạm và điều bot chưa chắc, không chỉ nút đồng ý (nghiên cứu 86% của Anthropic).
5. **Bảo trì là một vai có tên.**
   Khi chia sẻ bot, sản phẩm bắt chọn người sở hữu, và nhắc rà lời khai khi bot hay "không chắc" (xAI, Ramp).
6. **Ca thực nghiệm làm game đang đi ngược bước 2.**
   Charter và skill của đội bot làm game được viết từ khuôn mẫu trước khi làm tay game nào, tức là viết từ trang trắng.
   Cần thêm bước làm mẫu, trong đó người giỏi làm trọn một game và kể lại từng quyết định, trước khi chạy đội bot.

Câu hỏi cho buổi thử với người dùng:

- Người dùng có tự viết được ngưỡng bằng số không, hay cần sản phẩm gợi ý mức chuẩn?
- Khi bot dừng lại hỏi, người duyệt mất bao lâu, và có đổi quyết định so với đề xuất của bot không?
- Đồng nghiệp có dám dùng bot của người khác khi thấy rõ ai sở hữu và ai duyệt không?

**Kết luận:** bảy bước ở mục 6 đã được gộp với thang tự động hoá thành [khung đóng gói](../design/packaging-framework.md) và đang được hiện thực trong [bản mẫu đóng gói](../design/packaging-prototype.md).

## 9. Nguồn

Các câu trích được kiểm lại bằng [`rd/checks/knowledge-packaging.sh`](../checks/knowledge-packaging.sh).

- Grok Bot: [Grok Bot for enterprise](https://x.ai/news/grok-bot-for-enterprise), [Team Bots](https://x.ai/news/team-bots), [đội bán hàng](https://x.ai/news/grok-bot-sales), [Data Bot](https://x.ai/news/data-bot), [Grok Bot for Engineering](https://x.ai/bot/guides/grok-bot-for-engineering), [Teams and Enterprises](https://docs.x.ai/grok-bot/teams-and-enterprises), [DailyTech](https://dailytech.ai/grok-data-bot-analytics-case-study).
- Case khác: [Anthropic pháp chế](https://claude.com/resources/articles/how-anthropic-uses-claude-legal), [Augury](https://augury.com/blog/ai/theyre-ready-to-talk-ganesh-iyer-on-capturing-what-plant-experts-know), [Wondfo](https://feishu.cn/customers/Wondfo2026_ai_case), [Telpo](https://feishu.cn/customers/Telpo202606_ai_case), [Decagon](https://decagon.ai/blog/from-sops-to-agent-operating-procedures), [Perplexity](https://decagon.ai/case-studies/perplexity), [Checkatrade](https://decagon.ai/case-studies/checkatrade), [Intercom](https://www.intercom.com/blog/procedures-simulations-updates), [Intercom Help](https://intercom.help/intercom/en/articles/12599460-practical-examples-of-fin-procedures), [Ramp](https://ramp.com/blog/its-time-to-rewrite-your-expense-policy-for-ai-insights-from-10000-expense-policies), [Morgan Stanley](https://openai.com/index/morgan-stanley/), [AGCO](https://www.microsoft.com/en/customers/story/26836-agco-corp-word), [Microsoft Inside Track](https://www.microsoft.com/insidetrack/blog/our-customer-zero-guide-enabling-agent-creation-across-microsoft-365-copilot-copilot-studio-and-foundry), [Bytro trên Helpshift](https://www.helpshift.com/customers/bytro/).
- Thất bại: [Klarna](https://www.klarna.com/international/press/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month/), [tóm tắt Klarna](https://ai-first.company/evidence/cases/klarna-ai-customer-service), [Commonwealth Bank](https://abc.net.au/news/2025-08-21/cba-backtracks-on-ai-job-cuts-as-chatbot-lifts-call-volumes/105679492), [Cursor và Air Canada](https://arstechnica.com/ai/2025/04/cursor-ai-support-bot-invents-fake-policy-and-triggers-user-uproar), [Project Vend 1](https://anthropic.com/research/project-vend-1), [Project Vend 2](https://anthropic.com/research/project-vend-2).
- Nghiên cứu: [Anthropic, agents and judgment calls](https://www.anthropic.com/research/agents-judgment-calls), [arXiv 2601.15153](https://arxiv.org/abs/2601.15153).

**Kết luận:** mỗi con số trong tài liệu lần được về một nguồn trên, và số liệu của nhà cung cấp được ghi rõ là tự công bố.
