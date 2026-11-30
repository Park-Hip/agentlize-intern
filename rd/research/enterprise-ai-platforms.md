# Các nền tảng AI cho doanh nghiệp làm được gì và còn hở ở đâu

Ngày: 2026-11-30. Trạng thái: khảo sát 17 nền tảng, đã đọc tài liệu gốc của các nền tảng chính; dùng làm căn cứ chọn bài toán.

## Đọc nhanh

- Thị trường đã có nhiều nền tảng gom AI cho doanh nghiệp: một chỗ dùng nhiều mô hình, tài liệu công ty, trợ lý tự tạo và chia sẻ.
- Những thứ đó nay đã thành tiêu chuẩn: hãng nào cũng có, nên làm lại không tạo khác biệt.
- Ngân sách AI theo nhóm vừa được ChatGPT và Claude bản doanh nghiệp đưa vào trong năm 2026.
- Chỗ còn hở rõ nhất là khi trợ lý do nhân viên tạo được chia sẻ và được phép sửa dữ liệu trong phần mềm khác: chạy bằng quyền của ai, ai duyệt, và có làm hai lần không.
- Bước tiếp theo là so các bài toán ứng viên trên cùng một bộ tiêu chí ở [chọn bài toán](../problem/problem-candidates.md).

## 1. Bốn nhóm sản phẩm

Nền tảng gom AI (AI aggregator) là sản phẩm cho nhân viên dùng nhiều mô hình AI trong một chỗ, dưới sự quản lý của công ty.
Khảo sát chia các sản phẩm năm 2026 thành bốn nhóm:

| Nhóm | Ví dụ | Đặc điểm |
| --- | --- | --- |
| Nền tảng gom nhiều mô hình | Dust, Langdock, nexos.ai, TypingMind, LibreChat, Open WebUI, LobeHub, Mistral Le Chat | Một giao diện, nhiều mô hình, thường cho dùng khoá mô hình của công ty (BYOK) |
| Bộ văn phòng của hãng lớn | Microsoft 365 Copilot và Agent 365, Google Gemini Enterprise | AI gắn vào bộ văn phòng sẵn có, chủ yếu dùng mô hình của chính hãng |
| Nền tảng của hãng làm mô hình | ChatGPT Enterprise, Claude Enterprise, Writer | Mô hình riêng, thêm quản trị doanh nghiệp |
| Lớp tìm kiếm và quản trị | Glean, Credal, StackAI, Notion AI | Mạnh ở tìm tài liệu theo quyền và quản lý agent |

Thổ Thần, ứng dụng hội thoại Lab dùng để nghiệm thu, thuộc nhóm đầu, xem [khảo sát Thổ Thần](tho-than-platform.md).

**Kết luận:** sản phẩm của Appota cạnh tranh trực tiếp với nhóm đầu, và gián tiếp với ba nhóm còn lại.

## 2. Chín năng lực, ai đã có

Bảng dưới xếp các nền tảng theo chín năng lực mà định hướng sản phẩm nêu.
Ô "có" nghĩa là tài liệu của hãng mô tả năng lực đó; ô trống nghĩa là không tìm thấy mô tả, không có nghĩa là chắc chắn không có.

| Năng lực | Đã thành tiêu chuẩn | Ví dụ có nguồn |
| --- | --- | --- |
| Không gian riêng cho mỗi doanh nghiệp, phòng ban, quyền | Có | Mọi nền tảng ở nhóm 1 tới 3 |
| Nhiều mô hình trong một chỗ | Có ở nhóm 1 | Langdock khoảng 40 mô hình, nexos.ai hơn 200 mô hình (theo báo cáo tổng hợp) |
| Tài liệu công ty theo quyền | Chỉ vài hãng làm tới mức từng tài liệu | Glean soi lại quyền của từng tài liệu ở hệ thống gốc trước khi trả kết quả ([Glean](https://docs.glean.com/security/security-principles)) |
| Trợ lý hay skill do nhân viên tạo, chia sẻ, cải tiến | Có | Claude Enterprise cho nhân viên đăng skill lên thư viện công ty, có người duyệt từng phiên bản ([Claude Help Center](https://support.claude.com/en/articles/13119606-provision-and-manage-skills-for-your-organization)) |
| Ghép nhiều năng lực thành agent nhiều bước | Có, mức độ khác nhau | LobeHub có nhóm agent chạy tuần tự, song song (theo báo cáo tổng hợp) |
| Người và AI cùng làm việc | Có một phần | Glean cho chia sẻ cuộc hội thoại mà người nhận vẫn chỉ thấy nguồn mình có quyền ([Glean](https://docs.glean.com/security/security-principles)) |
| Nối phần mềm bên ngoài | Có | Dust cho chọn đăng nhập riêng từng người hay tài khoản dùng chung cho mỗi công cụ ([Dust](https://docs.dust.tt/docs/user-documentation/admins/tools-management/personal-vs-shared-credentials)) |
| Ngân sách AI theo phòng ban, theo người | Mới có trong 2026 | ChatGPT Enterprise đặt hạn mức theo nhóm và theo người từ 06/2026 ([OpenAI](https://openai.com/index/chatgpt-enterprise-spend-controls)) |
| Ghi nhận người đóng góp | Chưa có | Chỉ có số người dùng và tên người tạo; không hãng nào có cách ghi công bài bản (theo báo cáo tổng hợp) |

Giá tham khảo năm 2026 theo báo cáo tổng hợp: nhóm gom mô hình khoảng 12 tới 30 USD mỗi người mỗi tháng, bộ văn phòng của hãng lớn 30 tới 100 USD, Glean có hợp đồng tối thiểu khoảng 25 nghìn USD mỗi năm.

**Kết luận:** sáu trong chín năng lực đã là tiêu chuẩn; một sản phẩm mới không thắng bằng cách làm lại chúng.

## 3. Chỗ còn hở

### 3.1. Trợ lý chia sẻ chạy bằng quyền của ai

Khi chị Lan tạo một trợ lý biết chuyển task rồi chia sẻ cho cả phòng, mỗi lần Nam dùng trợ lý đó phải chạy bằng quyền của Nam, không phải của chị Lan.
Microsoft ghi rõ rủi ro này: một agent dùng kết nối mang thông tin đăng nhập của người tạo, khi được chia sẻ, có thể làm thao tác bằng quyền của người tạo thay vì của người dùng ([Microsoft Copilot Studio](https://learn.microsoft.com/en-us/microsoft-copilot-studio/configure-sharing-agents-embedded-maker-credentials)).
Cách chặn của Microsoft chỉ áp dụng lúc chia sẻ và phát hành, không chặn agent đang chạy, và không tự gỡ các agent đã chia sẻ trước đó.

Langdock có một công tắc bắt người dùng agent chia sẻ phải có quyền với tích hợp mà agent dùng, nhưng công tắc này mặc định tắt ([Langdock](https://docs.langdock.com/en/admin/manage-integrations/manage-action-access)).
Khi tắt, người không có quyền với tích hợp vẫn dùng được nó qua một agent được chia sẻ.

Lỗ hổng CVE-2026-133462 của AutoGPT là cùng loại lỗi theo chiều ngược lại: tác giả agent chia sẻ dùng được kết nối của người chạy agent ([NVD](https://nvd.nist.gov/vuln/detail/cve-2026-133462)).

**Kết luận:** quyền của trợ lý chia sẻ là vấn đề thật, các hãng lớn đang vá từng mặt, chưa có cách giải trọn vẹn lúc chạy.

### 3.2. Ai duyệt thao tác ghi

Dust, Glean và Langdock đều hỏi chính người dùng trước khi agent ghi dữ liệu, ví dụ Dust hỏi trước khi xoá trang hay tạo liên kết chia sẻ.
Glean cho quản trị viên tắt bước hỏi cho từng thao tác được coi là an toàn ([Glean](https://docs.glean.com/security/security-principles)).
Không nền tảng nào trong khảo sát có luật chung chuyển thao tác rủi ro cao sang trưởng nhóm hay chủ dữ liệu duyệt.
Microsoft có duyệt nhiều bước có trưởng nhóm, nhưng chỉ trong luồng cố định do người tạo tự dựng, và còn ở bản xem trước ([Microsoft Copilot Studio](https://learn.microsoft.com/en-us/microsoft-copilot-studio/flows-advanced-approvals)).
OWASP khuyên chia thao tác theo mức có đảo ngược được không, và cần hai người độc lập duyệt cho thao tác rủi ro cao ([OWASP DSOMM](https://dsomm.owasp.org/activity-description?uuid=cd1cb2bd-4bd6-4b9f-beaa-921fe9ea9576)).

**Kết luận:** "người dùng tự bấm đồng ý" đã là tiêu chuẩn; "đúng người duyệt theo mức rủi ro" thì chưa.

### 3.3. Skill được duyệt nhưng thao tác thì không

Claude Enterprise quét skill tìm mã độc và cho chủ tổ chức duyệt từng phiên bản trước khi lên thư viện công ty ([Claude Help Center](https://support.claude.com/en/articles/13119606-provision-and-manage-skills-for-your-organization)).
Anthropic xếp việc skill nhắc tới công cụ MCP vào mức rủi ro cao, vì nó mở rộng quyền ra ngoài skill ([Claude Docs](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise)).
Duyệt nội dung skill không nói được skill đó, khi Nam chạy, sẽ được sửa bao nhiêu task và task của ai.

**Kết luận:** duyệt skill và kiểm từng thao tác của skill là hai việc khác nhau; việc thứ hai còn bỏ ngỏ.

### 3.4. Các chỗ hở khác

- Tìm tài liệu theo đúng quyền từng tài liệu: chỉ Glean, Credal và Microsoft làm tới mức này (theo báo cáo tổng hợp).
- Chi phí AI xuyên nhiều nhà cung cấp: hạn mức hiện chỉ có trong từng sản phẩm, chưa gộp được giữa nhiều hãng.
- Ghi công người tạo trợ lý hay skill: chưa hãng nào có.

**Kết luận:** ba chỗ hở này có thật nhưng hoặc đã có người dẫn đầu, hoặc thiếu bằng chứng nỗi đau; xếp hạng chi tiết ở [chọn bài toán](../problem/problem-candidates.md).

## 4. Nguồn

Báo cáo tổng hợp là ba lượt nghiên cứu sâu chạy ngày 2026-11-30, mỗi lượt đọc 40 tới 75 nguồn; Lab đọc lại tài liệu gốc cho mọi câu có link ở trên.
Câu trích được kiểm lại bằng [`rd/checks/enterprise-ai-platforms.sh`](../checks/enterprise-ai-platforms.sh).
Bằng chứng về nỗi đau của doanh nghiệp nằm ở [doanh nghiệp vướng ở đâu](../problem/business-pain.md); cách nối agent với phần mềm khác nằm ở [AI làm thay người trong phần mềm khác](agent-action-safety.md).

**Kết luận:** ô nào ghi "theo báo cáo tổng hợp" cần đọc lại tài liệu gốc trước khi đưa vào bài trình bày.
