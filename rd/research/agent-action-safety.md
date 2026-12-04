# AI làm thay người trong phần mềm khác: thị trường đã giải tới đâu

Ngày: 2026-11-30. Trạng thái: khảo sát 9 nền tảng nối công cụ và 8 cổng MCP, đối chiếu với năng lực Lab đã có.

## Đọc nhanh

- Để AI sửa dữ liệu trong phần mềm khác, cần hai lớp: biết AI đang làm thay ai, và quyết định lần này được làm gì.
- Lớp thứ nhất thị trường đã giải: các nền tảng nối công cụ giữ token truy cập riêng cho từng người và không đưa token cho mô hình.
- Lớp thứ hai còn hở: chưa ai kiểm từng lệnh ghi theo quyền thật của người yêu cầu tới mức bản ghi và trường, chưa ai chống ghi trùng, và hỏi duyệt thì người duyệt hay bấm cho qua.
- Lab đã dựng và đo đúng ba phần còn hở đó trên hệ thống giả, nên đây là tài sản có thể mang sang sản phẩm.
- Bài toán dự án đã chọn từ những chỗ hở này nằm ở [bài toán](../problem/problem-statement.md).

## 1. Hai lớp của việc "AI làm thay người"

Ví dụ: chị Hoa nhờ AI chuyển task T-12 của chị Lan sang anh Minh.

- **Lớp xác thực (authentication):** hệ thống biết AI đang làm thay chị Hoa, và dùng token truy cập của chị Hoa ở phần mềm quản lý task.
- **Lớp cấp quyền (authorization):** hệ thống quyết định chị Hoa có được chuyển đúng task T-12 không, có được đổi trường "người làm" không, có cần trưởng nhóm duyệt không, và lệnh có bị gửi hai lần không.

Token truy cập (access token) là chuỗi bí mật phần mềm khác cấp để ứng dụng làm việc thay một người mà không cần mật khẩu của người đó.

**Kết luận:** "đăng nhập đúng người" mới là nửa đầu; nửa sau là "lần này được làm gì".

## 2. Lớp xác thực: thị trường đã giải

| Nhóm | Sản phẩm | Làm được gì |
| --- | --- | --- |
| Nền tảng nối công cụ cho agent | Composio, Arcade.dev, Merge Agent Handler, Pipedream Connect, Nango, Paragon, Zapier MCP, Workato, Scalekit | Kho token truy cập theo từng người, tự gia hạn token, mô hình không thấy token, chọn quyền theo từng công cụ |
| Cổng MCP | Docker MCP Gateway, Microsoft MCP Gateway, Kong, Cloudflare, Runlayer, MintMCP, Obot, TrueFoundry | Một cửa cho mọi máy chủ MCP, quyền theo công cụ, nhật ký từng lần gọi |
| Nền tảng AI cho doanh nghiệp | Dust, Glean, Langdock | Mỗi người tự đăng nhập công cụ; Dust ghi rõ chọn đăng nhập riêng khi cần "hành động được ghi đúng tên người" ([Dust](https://docs.dust.tt/docs/user-documentation/admins/tools-management/personal-vs-shared-credentials)) |

Chuẩn MCP cũng đã có phần mở rộng cho doanh nghiệp quản quyền tập trung: công ty cấp quyền qua hệ thống đăng nhập chung, nhân viên không có quyền thì không nhận được token ([MCP, Enterprise-Managed Authorization](https://modelcontextprotocol.io/extensions/auth/enterprise-managed-authorization)).

Bảng giá năm 2026 theo báo cáo tổng hợp: Composio từ 29 USD mỗi tháng, Arcade.dev từ 25 USD mỗi tháng cộng phí mỗi lời gọi, Merge Agent Handler từ 1.000 USD mỗi tháng.

**Kết luận:** sản phẩm mới không nên tự viết lại kho token truy cập; mua hoặc dùng mã nguồn mở là đủ.

## 3. Lớp cấp quyền: còn hở ở ba chỗ

### 3.1. Kiểm từng lệnh ghi theo quyền thật của người yêu cầu

Các nền tảng trên kiểm tới mức "được gọi công cụ nào", ví dụ "được gọi chuyển task".
Không nền tảng nào trong khảo sát mô tả việc kiểm "được chuyển task của ai, đổi trường nào", tức quyền theo bản ghi và theo trường.
Phần đó họ để cho phần mềm đích tự kiểm, nên chỉ chặt bằng quyền mà phần mềm đích cấp cho token.

Khi agent được chia sẻ, chỗ hở lộ rõ hơn, xem [mục 3.1 của khảo sát nền tảng](enterprise-ai-platforms.md#31-trợ-lý-chia-sẻ-chạy-bằng-quyền-của-ai).

**Kết luận:** kiểm quyền tới mức bản ghi và trường trước khi ghi là chỗ hở lớn nhất của thị trường.

### 3.2. Chống ghi trùng

Chống ghi trùng (idempotency) nghĩa là gửi lại cùng một lệnh thì phần mềm đích không làm thêm lần nữa.
Theo báo cáo tổng hợp, Merge và Composio chưa mô tả cơ chế này cho lệnh ghi của agent tới cuối 11/2026.
Lab đã đo chỗ này ở giai đoạn trước: Lark Task chỉ nhận ra lệnh gửi lại trong 5 phút, và không nhận ra lệnh sửa ([spec ghi an toàn](../../archive/write-safety/write-safety-spec.md)).

**Kết luận:** gửi lại khi mạng chập chờn có thể tạo task trùng hay đơn nghỉ trùng; nền tảng nào cũng phải tự lo phần này.

### 3.3. Duyệt đúng chỗ, đúng người

Hỏi người dùng trước mỗi lần ghi đã phổ biến, nhưng hiệu quả thấp.
Anthropic cho biết người dùng bấm đồng ý 97% lời hỏi quyền, và người duyệt chỉ chặn được 13,6% lệnh nguy hiểm trong thí nghiệm với 1.053 người ([Help Net Security](https://www.helpnetsecurity.com/2026/08/10/anthropic-claude-code-auto-mode/)).
Glean ghi rằng hỏi duyệt theo từng công cụ không đủ: gửi tin cho một người và đăng vào kênh toàn công ty là cùng một lời gọi công cụ, nên phải xem tham số của từng lần gọi ([Glean](https://docs.glean.com/administration/platform/mcp/elicitations)).
OWASP khuyên chia thao tác theo mức có đảo ngược được không, và cần hai người độc lập cho thao tác rủi ro cao ([OWASP DSOMM](https://dsomm.owasp.org/activity-description?uuid=cd1cb2bd-4bd6-4b9f-beaa-921fe9ea9576)).

**Kết luận:** duyệt tốt là ít lần hỏi hơn nhưng đúng người hơn, và người duyệt thấy đúng nội dung sẽ được ghi.

## 4. Sự cố năm 2026

| Sự cố | Chuyện gì xảy ra | Bài học |
| --- | --- | --- |
| CVE-2026-133462, AutoGPT | Tác giả của agent chia sẻ dùng được kết nối MCP của người chạy agent, để đọc, ghi, xoá và gửi kết quả đi nơi khác ([NVD](https://nvd.nist.gov/vuln/detail/cve-2026-133462)) | Agent chia sẻ phải chạy bằng quyền của người chạy, trong phạm vi khai báo |
| Agent chia sẻ mang quyền người tạo, Microsoft | Microsoft phải thêm công tắc cảnh báo hoặc chặn chia sẻ agent mang thông tin đăng nhập của người tạo ([Microsoft](https://learn.microsoft.com/en-us/microsoft-copilot-studio/configure-sharing-agents-embedded-maker-credentials)) | Chặn lúc chia sẻ chưa đủ, phải kiểm cả lúc chạy |
| Lộ token ở nền tảng nối công cụ | Theo báo cáo tổng hợp, một nền tảng nối công cụ lớn công bố sự cố lộ token tháng 5/2026 và yêu cầu khách đổi khoá | Kho token tập trung là mục tiêu tấn công lớn |

**Kết luận:** các sự cố đều nằm ở lớp cấp quyền, đúng chỗ thị trường còn hở.

## 5. Lab đã có gì cho ba chỗ hở

| Chỗ hở | Lab đã có | Bằng chứng |
| --- | --- | --- |
| Kiểm từng lệnh theo quyền người yêu cầu, tới bản ghi và trường | Cổng kiểm soát nhận ra người yêu cầu từ khoá riêng hoặc token OAuth, lọc bản ghi và trường theo luật, từ chối khi không chắc | [Nghiệm thu mốc 1 và 2](../../archive/baseline/milestone-2-tho-than.md), [ADR-0010](../../docs/adr/adr-0010-client-data-ceiling.md), [ADR-0011](../../docs/adr/adr-0011-lab-oauth-authorization.md) |
| Chống ghi trùng | Hàng đợi lệnh ghi, 300 trên 300 lần sập giữa chừng không ghi trùng, không mất lệnh | [Giải thích phép đo](../evaluation/measurements-explained.md) |
| Duyệt đúng người, đúng nội dung | Trang duyệt gắn với dấu vân tay nội dung; luật chọn người duyệt là chủ việc hay trưởng nhóm; người yêu cầu không tự duyệt | [Nghiệm thu mốc 3](../../archive/baseline/milestone-3-tho-than.md), [ADR-0008](../../docs/adr/adr-0008-approval-page-login.md) |
| Hai trợ lý dùng chung một bộ công cụ | Thổ Thần và MausBot cùng nối cổng, mỗi người đúng quyền | [Báo cáo Q2](../../archive/baseline/q2-assistants.md), [tương thích client, mục 9](../../archive/write-safety/oauth-client-compatibility.md#9-nghiệm-thu-https-từ-trong-container-issue-187) |

Giới hạn: mọi số đo chạy trên hệ thống giả, một máy; chưa ghi vào Lark thật; chưa có khái niệm "skill chia sẻ" trong luật.

**Kết luận:** Lab đã có lõi cho lớp cấp quyền; phần thiếu để thành sản phẩm là gắn lõi đó với skill do nhân viên tạo và chia sẻ, và nối vào phần mềm thật.

## 6. Nguồn

Báo cáo tổng hợp là lượt nghiên cứu sâu ngày 2026-11-30 đọc 54 nguồn; Lab đọc lại tài liệu gốc cho mọi câu có link.
Câu trích được kiểm lại bằng [`rd/checks/agent-action-safety.sh`](../checks/agent-action-safety.sh).
Khảo sát cấp quyền và client MCP bên ngoài của giai đoạn trước nằm ở [nghiên cứu cấp quyền](../../archive/write-safety/oauth-authorization.md) và [tương thích client](../../archive/write-safety/oauth-client-compatibility.md).

**Kết luận:** dòng nào ghi "theo báo cáo tổng hợp" cần đọc lại tài liệu gốc trước khi dùng làm luận điểm chính.
