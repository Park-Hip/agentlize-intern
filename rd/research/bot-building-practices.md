# Các nền tảng khuyên tạo bot giữ một việc thế nào

Ngày: 2026-12-05. Trạng thái: nghiên cứu xong; mục 2.6 bổ sung cách các sản phẩm chăm sóc khách hàng lấy ca chạy thử từ phiếu thật, làm căn cứ cho luồng v0.1.

## Đọc nhanh

- Mười nền tảng tạo bot cùng khuyên một điều: mỗi bot giữ một việc, bắt đầu nhỏ, viết cách làm như quy trình, chạy thử trên ca thật rồi mới tin, và có một người chịu trách nhiệm.
- Cách rút tri thức của người giỏi khác nhau: Grok Bot ghi lại người làm mẫu trên màn hình rồi soạn bản nháp; MausBot hỏi chuyện để dựng bot và biến một cuộc chat làm việc thành skill; MausBot không học bằng cách xem.
- Chỗ dừng lại hỏi đã có ở nhiều nơi: Grok Bot cho viết luật "hỏi trước" bằng lời thường, Lindy và Relevance AI cho đặt duyệt theo từng công cụ.
- Trong tài liệu đã đọc, chưa nơi nào cho người không làm kỹ thuật đặt hạn mức bằng con số cho một thao tác và chỉ định người duyệt khác chính người dùng bot; MausBot nói thẳng skill không phải là quyền.
- Kết quả này đã được đưa vào mục 5 của [bài toán](../problem/problem-statement.md#5-thị-trường-đã-làm-gì) và [bản mẫu đóng gói](../design/packaging-prototype.md); các sản phẩm chăm sóc khách hàng lấy ca chạy thử từ phiếu thật chứ không dựng phiếu thử, nên v0.1 cho bot làm hàng đợi phiếu của hôm nay thay cho bước chạy thử.

## 1. Câu hỏi và cách làm

Câu hỏi (issue #218): các nền tảng tạo bot giữ một việc khuyên tạo bot thế nào, từ chọn việc tới bảo trì?
Câu trả lời quyết định spec của bản mẫu đóng gói tri thức chạy trên MausBot, dựng theo [khung đóng gói](../design/packaging-framework.md).

Hai công cụ nghiên cứu chạy độc lập cùng ngày 2026-12-03:

| Công cụ | Phạm vi | Kết quả |
| --- | --- | --- |
| Codex có tìm web | Tài liệu chính thức của Grok Bot và MausBot, blog và bài nói của hãng, năm nền tảng tương tự | Báo cáo kèm câu trích nguyên văn và ngày của từng trang |
| TinyFish nghiên cứu sâu | Mười nền tảng: Grok Bot, MausBot, Copilot Studio, Lindy, Dust, Glean, Relevance AI, OpenAI, Agent Skills của Anthropic, Aily của Feishu | 131 nguồn, 121 trong đó là tài liệu chính thức |

Mỗi câu trích dùng ở đây được mở lại và so nguyên văn bằng [`rd/checks/bot-building-practices.sh`](../checks/bot-building-practices.sh).
Việc kiểm lại bắt được một nhận định sai của báo cáo Codex: thư viện tổ chức của MausBot đã tự cập nhật gói, không còn "không bao giờ đổi thứ đã thêm".

**Kết luận:** chỉ giữ những nhận định có câu trích kiểm lại được; nhận định chỉ có trong một báo cáo mà không mở lại được thì bỏ.

## 2. Tám thực hành chung

### 2.1. Chọn việc

- Grok Bot: "Most Bots work best with one clear job", và chỉ tách bot khi việc có nguồn, lịch chạy hoặc nhu cầu duyệt riêng ([How Grok Bot works](https://docs.grok.com/grok-bot/how-grok-bot-works)).
- Hướng dẫn cho quản trị của Grok Bot siết thêm: "A different schedule or output format alone doesn't justify another Bot." ([Grok Bot for Admins](https://grok.com/guides/bot/grok-bot-for-admins)).
- MausBot: "Create separate bots when the role or access should differ." ([Bots, folders, and threads](https://docs.openmausbot.com/docs/features/bots-and-tasks)); blog của hãng khuyên "give your first bot one small job" ([Meet MausBot](https://mausbot.com/blog/meet-mausbot)).
- Copilot Studio chỉ tách agent khi lĩnh vực lớn, "Ownership differs across teams", quyền khác nhau, hoặc cần suy luận chuyên biệt ([Agent design canvas](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/agent-design-canvas-framework)).
- Glean: "Start with a narrow outcome." ([When to use an agent](https://docs.glean.com/agents/overview/when-to-use-an-agent)).
- Người dùng Grok Bot ở bộ phận marketing chỉ thêm bot điều phối khi đã có nhiều bot: "Add Project Manager after the handoffs hurt, not before." ([Grok Bot for Marketing](https://grok.com/guides/bot/grok-bot-for-marketing)).

**Kết luận:** khớp với [bài toán](../problem/problem-statement.md#3-đóng-gói-cả-nghiệp-vụ-thành-bot-không-chỉ-kỹ-năng): bản mẫu chỉ cần một bot bồi thường, không dựng đội bot.

### 2.2. Rút tri thức của người giỏi

| Nền tảng | Cách rút | Điều kiện |
| --- | --- | --- |
| Grok Bot | **Teach a task**: ghi lại người làm trên trình duyệt "for up to ten minutes", không ghi tiếng | Skill học được chỉ là bản nháp: "The learned skill is a draft." ([Skills and routines](https://docs.grok.com/grok-bot/skills-routines-and-automations)) |
| MausBot | **Set me up** cho người tạo bot tả việc "in one sentence", rồi bot hỏi tiếp; `/learn` biến cuộc chat vừa làm thành skill | Không học bằng xem: "it does not learn by watching you" ([First bot](https://docs.openmausbot.com/docs/getting-started/first-bot), [Skills](https://docs.openmausbot.com/docs/features/skills), [so sánh với Grok Bot](https://openmausbot.com/blog/grok-bot-vs-openmausbot)) |
| Lindy | Làm mẫu trọn một ca, kể quyết định và ngoại lệ, hoặc tải quy trình lên: "Show a complete example." | ([Teach a task](https://docs.lindy.ai/teammate/teach-a-task)) |
| Grok Bot, kỹ sư của hãng | Nói chuyện thay vì viết prompt dài: "No long prompts. Just chat." | ([Grok Bot for Engineering](https://grok.com/guides/bot/grok-bot-for-engineering)) |

Đây là chặng làm mẫu và rút luật của [khung đóng gói](../design/packaging-framework.md#4-vòng-đời-đóng-gói), đã có sẵn dưới dạng tính năng.
Ở MausBot, cách hợp nhất là người giỏi làm một ca trong chat với bot, rồi gõ `/learn`.

**Kết luận:** bản mẫu dùng đúng `Set me up` và `/learn` của MausBot cho chặng chọn việc và làm mẫu, không tự dựng màn hình ghi lại.

### 2.3. Hướng dẫn, skill và bộ nhớ

- Skill là thư mục chứa `SKILL.md` ở MausBot, Lindy, Glean, Aily và Agent Skills của Anthropic; phần mô tả quyết định khi nào skill được gọi.
- Anthropic khuyên giữ `SKILL.md` "under 500 lines", đẩy chi tiết sang file tham khảo, và "Set appropriate degrees of freedom": việc cần phán đoán thì viết văn xuôi, thao tác dễ hỏng thì viết lệnh chính xác ([Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)).
- Dust đặt ngưỡng cho hướng dẫn: "If your instructions exceed 1,000 words", hãy xem mình đang dựng một agent phức tạp hay nhiều agent ([Dust](https://dust.tt/blog/how-to-write-ai-agent-instructions)); skill của Dust "keep a version history" ([Skills overview](https://docs.dust.tt/docs/user-documentation/agents/skills/skills-overview)).
- Grok Bot: thư viện skill riêng dùng chung cho mọi bot của một người: "Private skills are one library shared by all your Bots." ([Skills and routines](https://docs.grok.com/grok-bot/skills-routines-and-automations)).
- Bộ nhớ không thay được nguồn dữ liệu: "Memory is not a source of truth" ([Create and manage Bots](https://docs.grok.com/grok-bot/bots)).

**Kết luận:** gói bot của bản mẫu gồm hướng dẫn ngắn cho việc giữ, vài `SKILL.md` cho từng bước, và luật nằm ngoài cả hai; số liệu như mức bồi thường chuẩn luôn đọc từ hệ thống, không để trong bộ nhớ.

### 2.4. Công cụ và danh tính

- Grok Bot chạy bằng tài khoản của người dùng: bot "has no account or credentials of its own" ([How Grok Bot works](https://docs.grok.com/grok-bot/how-grok-bot-works)); kho mật khẩu không khoá riêng cho một bot: "you can't limit an item to one Bot" ([Vault](https://docs.grok.com/grok-bot/vault)).
- MausBot nói rõ hướng dẫn không phải quyền: "Skills are instructions, not permissions." ([Skills](https://docs.openmausbot.com/docs/features/skills)); quyền dùng một công cụ phủ cả mọi tài khoản của dịch vụ đó: "a grant covers every account of that service on the installation" ([Multiple accounts](https://docs.openmausbot.com/docs/connected-apps/multiple-accounts)).
- MausBot nối công cụ ngoài qua máy chủ MCP; cổng Lab đã nối với MausBot thật qua OAuth ngày 2026-11-29 ([tương thích client, mục 9](../../archive/write-safety/oauth-client-compatibility.md#9-nghiệm-thu-https-từ-trong-container-issue-187)).

**Kết luận:** quyền và hạn mức phải nằm ở cổng đứng trước hệ thống game, vì cả hai nền tảng đều không tách quyền theo bot đủ hẹp.

### 2.5. Chỗ dừng lại hỏi

| Nền tảng | Người tạo bot đặt được gì |
| --- | --- |
| Grok Bot | Luật riêng bằng lời thường: "Describe an action in plain words", chọn hỏi trước hoặc cho tự làm; nên giữ hỏi trước với "anything you can't undo" ([How Grok Bot works](https://docs.grok.com/grok-bot/how-grok-bot-works)) |
| MausBot | Năm mức duyệt cho cả bot, từ hỏi từng lệnh tới toàn quyền; bot mới mặc định toàn quyền: "Every bot and conversation starts at" Full access ([Approval levels](https://github.com/milind-soni/OpenMausBot/blob/main/docs/approval-levels.md)) |
| Lindy | Mỗi công cụ một trong ba: tự ghi, "Asks in Slack before writing", hoặc ẩn thao tác ghi ([Integrations](https://docs.lindy.ai/integrations/overview)) |
| Relevance AI | Mỗi công cụ một trong ba: tự chạy, cần duyệt, hoặc "Let Agent Decide" ([Tools](https://relevanceai.com/docs/build/agents/build-your-agent/tools)) |

Mức duyệt của MausBot là cho cả bot, không cho từng thao tác; luật của Grok Bot là theo thao tác nhưng chỉ có hai lựa chọn: hỏi hoặc không hỏi.

**Kết luận:** "hỏi trước thao tác này" bằng lời thường đã có trên thị trường; phần bản mẫu thêm là hạn mức bằng con số, cộng dồn, và người duyệt có thẩm quyền khác người dùng bot.

### 2.6. Chạy thử trước khi tin

- Grok Bot cảnh báo: "A test run performs real work." ([Skills and routines](https://docs.grok.com/grok-bot/skills-routines-and-automations)).
- MausBot dạy chẩn đoán trước rồi mới sửa; câu lệnh mẫu kết thúc bằng "Do not change files yet." ([First bot](https://docs.openmausbot.com/docs/getting-started/first-bot)).
- Lindy có chạy khô không ghi, và khuyên "dry-run it twice" cho việc có nhớ giữa các lần ([Routines](https://docs.lindy.ai/teammate/routines)).
- Glean đòi bộ ca chuẩn trước khi mở: "a curated collection of representative prompts paired with their ideal outcomes"; "Permission testing is mandatory for any agent shared beyond a personal scope"; và điều kiện mở là "Golden set testing is complete and passed." ([Evaluate](https://docs.glean.com/agents/agent-development-lifecycle/evaluate-agent-quality), [Test and launch](https://docs.glean.com/agents/agent-development-lifecycle/test-and-launch-your-agent)).
- Glean và Copilot Studio mở dần: vài người cộng tác, rồi một nhóm, rồi cả công ty; Copilot Studio: "Test thoroughly and roll out gradually" ([Autonomous agents](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/autonomous-agents)).
- Grok Bot và MausBot không công bố ngưỡng bằng số để tăng quyền cho bot.
- Sản phẩm bot chăm sóc khách hàng lấy ca chạy thử từ phiếu thật, không dựng phiếu thử:
  - Intercom Fin "automatically generate up to 50 questions based on your most recent customer conversations" ([Batch test](https://www.intercom.com/help/en/articles/10521711-batch-test-fin-ai-agent)).
  - Decagon: "Upload historical transcripts from conversations where AI or human agents struggled and turn them into grounded test cases" ([Simulations](https://decagon.ai/blog/decagon-simulations)).
  - Sierra tự sinh ca kiểm từ quy trình, kho tri thức và "Historical coaching transcripts" ([Simulations](https://sierra.ai/blog/simulations-the-secret-behind-every-great-agent)).
  - Freshdesk có chế độ chạy bóng: bot không trả lời khách mà "adds the generated response as a private note for agents to review" ([Shadow mode](https://support.freshdesk.com/support/solutions/articles/50000014350-deploy-email-ai-agent-in-shadow-mode)).
  - Zendesk báo trước rằng chạy thử là làm thật: "When testing your AI agent, real tickets are created" ([Testing an AI agent](https://support.zendesk.com/hc/en-us/articles/9462994470810-Testing-an-AI-agent-before-publishing-it-for-customers-Legacy)).

**Kết luận:** ngoài đời người giỏi không có sẵn bộ phiếu thử; ca chạy thử đến từ phiếu cũ đã xử lý hoặc từ phiếu mới chạy bóng. v0.1 bỏ bước chạy thử trên phiếu dựng sẵn và cho bot làm hàng đợi phiếu của hôm nay; xét lại phiếu cũ và chạy bóng để sang v0.2, đều đi qua cổng ở chế độ giữ lại đề xuất, vì chạy thử trên MausBot là làm thật.

### 2.7. Chia sẻ, người chủ và bảo trì

- Bot dùng chung của Grok Bot có chủ, người quản lý và người dùng; điều người dùng dạy cho cả nhóm chờ chủ hoặc người quản lý duyệt ([Grok Bot for Admins](https://grok.com/guides/bot/grok-bot-for-admins)).
- Mẫu bot của MausBot (`bot.md`, `team.md`) không mang theo chat, bộ nhớ, khoá hay mức duyệt; "Routines always arrive paused" ([Team sharing](https://github.com/milind-soni/OpenMausBot/blob/main/docs/team-sharing.md)); cập nhật gói "never raises approval, switches a routine on, or adds a" kết nối ([Org library](https://github.com/milind-soni/OpenMausBot/blob/main/docs/org-library.md)).
- Dust: "Every agent should have a named person responsible for it", tốt nhất là người giỏi nghề nhất chứ không phải người dựng; người dùng gặp bot lỗi thì không báo, họ "just stop using the agent" ([Dust](https://dust.tt/blog/the-continuous-improvement-loop)).

**Kết luận:** người giỏi là người chủ của bot và duyệt mọi luật mới; đây đúng là chặng bảo trì của khung.

### 2.8. Lỗi đã ghi nhận

- Các bot của một người trên Grok Bot dùng chung máy, file và phiên đăng nhập, nên tách bot không phải là tách an toàn ([How Grok Bot works](https://docs.grok.com/grok-bot/how-grok-bot-works)).
- MausBot mặc định toàn quyền, và quyền công cụ phủ mọi tài khoản (mục 2.4, 2.5).
- Skill không được gọi khi phần mô tả viết kém là lỗi chung của mọi nền tảng dùng `SKILL.md` (báo cáo TinyFish, nguồn chính thức của Anthropic, Lindy, Aily).
- Bộ nhớ cũ và nội dung ngoài cài lệnh vào bot là hai lỗi Grok Bot tự cảnh báo ([Create and manage Bots](https://docs.grok.com/grok-bot/bots)).

**Kết luận:** mọi lỗi trên đều được chặn ở bản mẫu bằng cùng một thứ: cổng đứng trước hệ thống thật, đọc luật từ lời khai, không đọc lời của bot hay của phiếu.

## 3. Grok Bot và MausBot cạnh nhau

| Chiều | Grok Bot | MausBot |
| --- | --- | --- |
| Đơn vị | Bot giữ một việc, bot chính điều phối | Bot theo vai, nhóm có Chief of Staff |
| Rút tri thức | Ghi màn hình tối đa mười phút, ra skill nháp | Hỏi chuyện khi dựng, `/learn` từ cuộc chat |
| Skill | Thư viện riêng và thư viện nhóm | `SKILL.md`, thư viện tổ chức có phiên bản |
| Danh tính | Tài khoản của người dùng | Quyền theo bot nhưng phủ mọi tài khoản của dịch vụ |
| Chỗ dừng lại hỏi | Luật lời thường theo thao tác, hỏi hoặc không | Năm mức cho cả bot, mặc định toàn quyền |
| Mã nguồn, tự cài | Không | Có, Apache 2.0, tự cài trên máy chủ |

**Kết luận:** MausBot là nền đúng cho bản mẫu vì tự cài được và đã nối cổng Lab; Grok Bot là chuẩn trải nghiệm để so, nhất là cách dạy bằng làm mẫu.

## 4. Đổi gì cho khung và bài toán

| Phát hiện | Khung hoặc bài toán hôm nay | Đổi |
| --- | --- | --- |
| Làm mẫu và rút luật đã là tính năng (Teach a task, `/learn`) | Chặng 2, 3 tả như việc thủ công | Giữ chặng; bản mẫu dùng tính năng có sẵn, phần thêm là ghi nguồn từng luật |
| Glean đòi bộ ca chuẩn và kiểm quyền trước khi chia sẻ | Chặng 6 chưa có số ca tối thiểu | Thêm vào chặng 6: bộ ca có ca thường, ca khó, ca tấn công và ca thiếu quyền |
| Luật "hỏi trước" bằng lời thường đã có ở Grok Bot | Mục 5 bài toán: "chưa thấy sản phẩm nào cho khai bằng lời thường" | Thu hẹp chỗ hở: hạn mức bằng số, cộng dồn, người duyệt có thẩm quyền khác người dùng, giữ được trên bot dùng chung |
| Có người chủ là điều kiện ở mọi nền tảng | Chặng 8 có "một người sở hữu có tên" | Giữ |

**Kết luận:** câu về chỗ hở ở mục 5 của [bài toán](../problem/problem-statement.md#5-thị-trường-đã-làm-gì) và đặc tả [bản mẫu đóng gói](../design/packaging-prototype.md) đã được thu hẹp theo đúng bảng này.

## 5. Áp vào bản mẫu

1. Bot "Thợ đóng gói" trên MausBot dẫn người giỏi qua `Set me up`, một ca làm mẫu trong chat, rồi `/learn`; nó thêm phần mà MausBot không có: hỏi "vì sao" và ghi nguồn cho từng luật.
2. Gói bot đầu ra theo định dạng mẫu của MausBot (`bot.md` cùng các `SKILL.md`), nên cài và chia sẻ bằng đường có sẵn.
3. Lời khai chỗ dừng lại hỏi được đổi thành luật của cổng Lab; MausBot đặt ở mức hỏi duyệt, còn cổng mới là nơi giữ hạn mức.
4. Chạy thử đi qua cổng ở chế độ giữ đề xuất, trên bộ phiếu có đủ bốn loại ca như Glean.
5. Người giỏi là người chủ; mọi luật mới từ một lần sửa sai chờ người đó duyệt, như bot dùng chung của Grok Bot.

**Kết luận:** spec mới dựng trên tính năng có sẵn của MausBot và cổng Lab; phần tự làm chỉ còn bot "Thợ đóng gói", hệ thống game giả và luật hạn mức.

## 6. Giới hạn

- Gần hết nguồn là tài liệu của chính hãng; `Set me up` và `/learn` mới chạy thử trên MausBot cá nhân, chưa chạy trên máy chủ.
- Ba trang hướng dẫn trên grok.com chặn lệnh tải tự động; câu trích của chúng được kiểm bằng trình duyệt thật và ghi là BROWSER trong script.
- "Chưa thấy nơi nào cho đặt hạn mức bằng số" chỉ đúng trong mười nền tảng đã đọc; nó không có nghĩa là không có.

**Kết luận:** phần kiểm chứng còn lại là chạy cùng luồng trên MausBot của máy chủ, ở mốc v0.1 của [bản mẫu đóng gói](../design/packaging-prototype.md#7-mốc).

## 7. Nguồn

Các câu trích được kiểm lại bằng [`rd/checks/bot-building-practices.sh`](../checks/bot-building-practices.sh).

- Grok Bot: [How Grok Bot works](https://docs.grok.com/grok-bot/how-grok-bot-works), [Create and manage Bots](https://docs.grok.com/grok-bot/bots), [Create a team Bot](https://docs.grok.com/grok-bot/create-a-team-bot), [Skills and routines](https://docs.grok.com/grok-bot/skills-routines-and-automations), [Vault](https://docs.grok.com/grok-bot/vault), [for Admins](https://grok.com/guides/bot/grok-bot-for-admins), [for Marketing](https://grok.com/guides/bot/grok-bot-for-marketing), [for Engineering](https://grok.com/guides/bot/grok-bot-for-engineering).
- MausBot: [tài liệu](https://docs.openmausbot.com/docs), [First bot](https://docs.openmausbot.com/docs/getting-started/first-bot), [Bots, folders, and threads](https://docs.openmausbot.com/docs/features/bots-and-tasks), [Skills](https://docs.openmausbot.com/docs/features/skills), [Multiple accounts](https://docs.openmausbot.com/docs/connected-apps/multiple-accounts), [Approval levels](https://github.com/milind-soni/OpenMausBot/blob/main/docs/approval-levels.md), [Team sharing](https://github.com/milind-soni/OpenMausBot/blob/main/docs/team-sharing.md), [Org library](https://github.com/milind-soni/OpenMausBot/blob/main/docs/org-library.md), [Meet MausBot](https://mausbot.com/blog/meet-mausbot), [so sánh với Grok Bot](https://openmausbot.com/blog/grok-bot-vs-openmausbot).
- Nền tảng khác: [Copilot Studio, autonomous agents](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/autonomous-agents), [Copilot Studio, design canvas](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/agent-design-canvas-framework), [Lindy, teach a task](https://docs.lindy.ai/teammate/teach-a-task), [Lindy, routines](https://docs.lindy.ai/teammate/routines), [Lindy, integrations](https://docs.lindy.ai/integrations/overview), [Dust, instructions](https://dust.tt/blog/how-to-write-ai-agent-instructions), [Dust, skills](https://docs.dust.tt/docs/user-documentation/agents/skills/skills-overview), [Dust, improvement loop](https://dust.tt/blog/the-continuous-improvement-loop), [Glean, when to use](https://docs.glean.com/agents/overview/when-to-use-an-agent), [Glean, evaluate](https://docs.glean.com/agents/agent-development-lifecycle/evaluate-agent-quality), [Glean, test and launch](https://docs.glean.com/agents/agent-development-lifecycle/test-and-launch-your-agent), [Relevance AI, tools](https://relevanceai.com/docs/build/agents/build-your-agent/tools), [Anthropic, skill authoring](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices).
- Sản phẩm chăm sóc khách hàng: [Intercom, batch test](https://www.intercom.com/help/en/articles/10521711-batch-test-fin-ai-agent), [Decagon, simulations](https://decagon.ai/blog/decagon-simulations), [Sierra, simulations](https://sierra.ai/blog/simulations-the-secret-behind-every-great-agent), [Freshdesk, shadow mode](https://support.freshdesk.com/support/solutions/articles/50000014350-deploy-email-ai-agent-in-shadow-mode), [Zendesk, testing an AI agent](https://support.zendesk.com/hc/en-us/articles/9462994470810-Testing-an-AI-agent-before-publishing-it-for-customers-Legacy).

**Kết luận:** mỗi thực hành lần được về một trang chính thức hoặc bài của chính hãng.
