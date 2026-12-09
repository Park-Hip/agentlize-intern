# Tích hợp MausBot vào doanh nghiệp

Ngày: 2026-11-27. Trạng thái: đã đối chiếu nguồn công khai, đề xuất thử trên Lab với dữ liệu giả.

## Đọc nhanh

- Bản chạy trên máy cá nhân cho thấy bot làm được việc gì. Khi dùng chung, công ty còn phải quyết định bot dùng quyền của ai, dữ liệu đi đâu và ai có thể dừng bot.
- MausBot cho công ty chọn nơi chạy và mô hình. Grok Bot cho thấy một dịch vụ chạy thuê có thể cung cấp sẵn nhiều nút quản trị.
- Với việc chuyển công việc cho đồng nghiệp, bot soạn đề xuất. Cổng của công ty kiểm quyền, chờ đúng người duyệt rồi mới ghi thay đổi.
- Bước thử đầu tiên là nối MausBot với danh bạ và danh sách công việc giả, kiểm tra ai được xem, ai được sửa và khi nào cần duyệt.

## Bốn mô hình triển khai

Môi trường chạy (runtime) là nơi bot giữ phiên làm việc và gọi công cụ.
Cổng kiểm soát là dịch vụ xác minh người gọi, áp dụng luật và thực hiện thay đổi trên hệ thống nghiệp vụ.
Mỗi mô hình dưới đây đặt hai phần đó ở những nơi khác nhau.

| Mô hình | Doanh nghiệp có gì | Phần phải xác minh hoặc đảm nhận |
| --- | --- | --- |
| **MausBot trên máy nhân viên** | Giữ trải nghiệm đã thử và dùng tài khoản mô hình được cấp. Máy cá nhân có thể gọi cổng Lab. | Bộ phận công nghệ quản lý bản cài, quyền của bot đối với máy và vòng đời khóa. Dùng hồ sơ máy người dùng cho phép thử dữ liệu giả. [Bảng gói MausBot](https://mausbot.com/pricing), [ADR về mức trần dữ liệu](../product/docs/adr/adr-0010-client-data-ceiling.md) |
| **MausBot trên máy chủ công ty** | Chạy theo lịch khi nhân viên tắt máy, dùng mô hình đã chọn và gọi công cụ nội bộ qua cổng. Gói Business tự cài công bố trang quản trị người dùng, hoạt động và mức sử dụng. | Đội vận hành chịu trách nhiệm cô lập môi trường chạy, cài đặt, nâng cấp, sao lưu và phục hồi. Cần xác minh đăng nhập, cấp và thu hồi tài khoản trên đúng gói, cũng như kênh chat cần dùng. [Hướng dẫn tự cài](https://docs.openmausbot.com/docs/self-hosting/deploy-vps), [Bảng gói MausBot](https://mausbot.com/pricing) |
| **Grok Bot do hãng vận hành** | Bot chạy trên máy ảo của dịch vụ, có bot nhóm trong Slack. Gói Enterprise có cấp và thu hồi tài khoản từ hệ thống danh tính, chính sách mạng và công cụ, ghi hành động và cấu hình thời gian lưu dữ liệu. | Công ty quyết định dữ liệu nào được đưa lên dịch vụ và cổng nào máy ảo được gọi. Vẫn cần kiểm quyền theo bản ghi và duyệt nghiệp vụ tại cổng. [Grok Bot 1.0](https://x.ai/news/grok-bot-1-0), [Quản trị Grok Bot](https://docs.x.ai/grok-bot/teams-and-enterprises) |
| **Nền tảng nội bộ hoặc nền tảng doanh nghiệp** | Đặt bot trong kênh làm việc quen thuộc và quản lý danh mục bot tập trung. Microsoft Copilot Studio minh họa cách quản lý danh tính, bộ nối, nguồn dữ liệu và kênh xuất bản bằng chính sách chung. | Đội nền tảng và chủ dữ liệu thống nhất ai phát hành bot, ai sở hữu quy trình và cách nối với cổng. Với Lab, Thổ Thần desktop là mốc đối chiếu đã chạy. [Quản trị Copilot Studio](https://learn.microsoft.com/en-us/microsoft-copilot-studio/security-and-governance), [Các mốc của Lab](../../README.md) |

MausBot còn có dịch vụ chạy thuê và một hướng nhúng bot vào sản phẩm cho khách hàng.
Trang giới thiệu đánh dấu phần nhúng bằng giao diện lập trình và khung chat là sắp ra mắt.
Doanh nghiệp muốn phát hành bot cho nhân viên nên đối chiếu gói nhóm hoặc bản tự cài theo nhu cầu đó. [Các gói nhóm](https://mausbot.com/pricing), [Bộ tích hợp cho sản phẩm](https://mausbot.com/enterprise)

**Kết luận:** dùng bản máy cá nhân để kiểm kết nối với Lab, rồi cân nhắc bản máy chủ công ty nếu cần chạy theo lịch và quản lý nhiều người.

## Cách các bên quản lý bot

### Danh tính và quyền của bot dùng chung

Grok Bot Enterprise dùng đăng nhập một lần (SSO) và đồng bộ vòng đời tài khoản (SCIM) của Cursor.
Trong chat riêng, bot dùng chung thường làm việc trên máy ảo của người đang chat và xin dùng kết nối của người đó.
Nếu quản trị viên bật chia sẻ tài khoản kết nối, thao tác qua kết nối đó mang quyền của người chia sẻ tài khoản. [Quản trị Grok Bot](https://docs.x.ai/grok-bot/teams-and-enterprises)

MausBot hướng dẫn đăng nhập máy chủ tự cài bằng ghép thiết bị hoặc mã gửi qua email.
Trước khi mở rộng, đội triển khai cần xác minh cơ chế dùng tài khoản công ty và thử thu hồi cả phiên bot lẫn quyền gọi cổng khi một người rời nhóm. [Cài MausBot trên máy chủ](https://docs.openmausbot.com/docs/self-hosting/deploy-vps)

**Áp dụng vào Lab:** mỗi người dùng một danh tính riêng khi tra danh bạ hoặc đề xuất chuyển việc.
Việc định kỳ dùng tài khoản dành cho tự động hóa, có phạm vi riêng và có người chịu trách nhiệm.
Thử việc định kỳ sau khi cổng hỗ trợ loại danh tính đó.

### Cách ly nơi chạy và dữ liệu

Grok Bot cấp một máy ảo nhỏ (microVM) cho mỗi người.
Các bot cá nhân của cùng người dùng chung máy đó, nên chúng có thể tiếp cận cùng phiên đăng nhập và tệp trên máy.
Bot nhóm trong kênh Slack hoặc chat nhóm dùng một máy chung của bot. [Quản trị Grok Bot](https://docs.x.ai/grok-bot/teams-and-enterprises)

Tài liệu OpenClaw đặt một cổng OpenClaw trong cùng một nhóm tin cậy và khuyến nghị môi trường riêng cho người dùng cần cách ly với nhau.
Tài liệu OpenMausBot mô tả bản cá nhân mặc định ở chế độ `Full access` và môi trường công ty do hãng vận hành mặc định ở `Ask`.
Đội triển khai cần kiểm lại hai điểm trên đúng bản cài: bot chạy với quyền gì và ranh giới cách ly nằm ở máy, tài khoản hay nhóm. [Mô hình tin cậy OpenClaw](https://docs.openclaw.ai/gateway/security/trust-model), [Mức duyệt OpenMausBot](https://github.com/milind-soni/OpenMausBot/blob/main/docs/approval-levels.md)

**Áp dụng vào Lab:** môi trường thử chỉ cần đường tới cổng và mô hình đã chọn.
Chủ dữ liệu xét riêng thông tin gửi tới mô hình, dữ liệu lưu trong hội thoại, bộ nhớ bot, tệp tải xuống, nhật ký và bản sao lưu.
Khi dùng bộ nối do bên thứ ba cung cấp, đưa bên đó vào sơ đồ luồng dữ liệu. [Ứng dụng kết nối của MausBot](https://docs.openmausbot.com/docs/connected-apps), [ADR về mức trần dữ liệu](../product/docs/adr/adr-0010-client-data-ceiling.md)

### Duyệt và ghi vết

Grok Bot Enterprise cho quản trị viên buộc bật cơ chế rà soát hành động và giới hạn các địa chỉ bot được kết nối.
Khi dùng danh sách mạng cho phép, quản trị viên bật thêm tùy chọn áp dụng cho bộ nối từ xa nếu muốn chúng tuân cùng danh sách.
Grok Bot tách nhật ký đăng nhập và quản trị khỏi bản ghi hành động thực tế của bot, vốn cần bật riêng để xuất về hệ thống giám sát. [Quản trị Grok Bot](https://docs.x.ai/grok-bot/teams-and-enterprises)

Microsoft Copilot Studio cho quản trị viên kiểm bộ nối, kênh xuất bản và cách kích hoạt bot theo chính sách dữ liệu.
ServiceNow cho biết họ lập nhóm phụ trách chung và dùng môi trường phát triển, kiểm thử, vận hành riêng cho bot cấp doanh nghiệp. [Quản trị Copilot Studio](https://learn.microsoft.com/en-us/microsoft-copilot-studio/security-and-governance), [Trường hợp ServiceNow](https://www.microsoft.com/en/customers/story/27675-servicenow-microsoft-copilot-studio)

**Áp dụng vào Lab:** người vận hành theo dõi cả cấu hình bot lẫn kết quả nghiệp vụ.
Một mã tra vết nối người yêu cầu, nơi gọi, luật được dùng, đề xuất, người duyệt và kết quả ở hệ thống đích.
Đội nền tảng kiểm tra hành động qua trình duyệt và công cụ chạy lệnh khi giới hạn đường ghi, vì các kênh này có thể có quyền riêng. [Câu hỏi bảo mật của Grok Bot](https://docs.x.ai/grok-bot/security-faq), [Trang tra vết của Lab](../product/lab/gateway/README.md)

## Bức tranh đề xuất cho Appota

```mermaid
flowchart LR
    U[Nhân viên] --> B[MausBot hoặc Thổ Thần]
    U -. Kênh làm việc về sau .-> L[Lark] --> B
    B -->|Yêu cầu theo danh tính| G[Cổng kiểm soát và bộ nối]
    B --> M[Mô hình được cấp phép]
    G --> D[Danh bạ và danh sách công việc]
    G --> A[Trang xác nhận và duyệt]
    P[Người yêu cầu và người duyệt] --> A
    A -->|Quyết định của người có quyền| G
    G --> T[Nhật ký nghiệp vụ]
```

MCP (Model Context Protocol) là chuẩn giúp các ứng dụng bot gọi chung công cụ qua cổng.
Cổng xác minh danh tính bằng thông tin xác thực đi kèm lời gọi và áp dụng mức trần dữ liệu, tức mức nhạy cảm tối đa ứng dụng được nhận.
MausBot tự cài có hỗ trợ máy chủ MCP tùy chỉnh, còn Lab có cửa MCP qua HTTP nhận khóa riêng cho từng người. [Hướng dẫn tự cài MausBot](https://docs.openmausbot.com/docs/self-hosting/deploy-vps), [Hợp đồng cửa gọi của Lab](../product/lab/gateway/README.md)

Grok Bot là đối chiếu cho mô hình chạy thuê.
Nếu thêm Grok Bot vào phép thử, xác minh cách máy ảo kết nối tới cổng và cách chuyển danh tính của từng người qua bộ nối. [Mạng riêng trong Grok Bot](https://docs.x.ai/grok-bot/private-networks), [Quản trị Grok Bot](https://docs.x.ai/grok-bot/teams-and-enterprises)

Ví dụ, chị Hoa nhờ MausBot chuyển T-12 sang anh Minh.
Cổng chỉ trả trường danh bạ mà chị Hoa và loại ứng dụng được phép xem, rồi kiểm quyền và lưu đề xuất chuyển việc.
Chị Hoa xác nhận nội dung trên trang của cổng; nếu luật yêu cầu, người có thẩm quyền duyệt đúng nội dung đó trước khi cổng gửi lệnh.
Nếu mất phản hồi, cổng giữ trạng thái chưa biết kết quả và áp dụng cách xử lý phù hợp với hệ thống đích trước khi thử lại. [Cách Lab đọc và ghi](../product/docs/adr/adr-0002-safe-read-and-write.md), [Giới hạn của hệ thống đích](target-system-gaps.md)

| Đầu mối đề xuất | Phần chịu trách nhiệm |
| --- | --- |
| AgentLize | Quản lý danh mục bot và bộ nối, điều kiện đưa vào dùng, chính sách dữ liệu và cách đo hiệu quả. |
| Đội vận hành bot và cổng | Ghim phiên bản bot, tích hợp danh tính, thực thi chính sách, giữ luồng xác nhận và duyệt, xử lý lỗi lời gọi. |
| Đội hạ tầng | Cách ly máy chạy, giữ khóa và cấu hình mạng, thu nhật ký, phục hồi và ngắt quyền khi có sự cố. |
| Chủ dữ liệu | Duyệt phạm vi đọc và ghi, chỉ định ai được duyệt thay đổi, xác nhận kết quả nghiệp vụ và thời gian tiết kiệm. |

Các vai trò trên cần đối chiếu với đầu mối thực tế trước khi dùng dữ liệu nội bộ.
Nếu Lark là kênh bắt buộc, thử riêng việc xác minh người gửi và phân biệt chat riêng với chat nhóm trước khi trả dữ liệu hoặc phát thẻ duyệt. [Khảo sát cầu nối Lark trong giai đoạn trước](../baseline/mausbot.md)

**Kết luận:** MausBot có thể làm nơi giao việc thứ hai cho cổng dùng chung.
Với một quy trình cố định và một ứng dụng duy nhất, gọi thẳng giao diện lập trình của cổng là phương án đối chiếu trước khi thêm MCP. [Kết quả so sánh hai cửa gọi của Lab](../baseline/q2-assistants.md)

## Phép thử để quyết định bước tiếp theo

Dùng chị Hoa, Nam và chị Nhung trong danh bạ và danh sách việc giả.
Chọn `user_device`, hồ sơ có sẵn cho ứng dụng trên máy người dùng, và cấp khóa riêng cho từng vai.
Chạy Thổ Thần với phép thử tương đương; để so quyền giữa hai nơi gọi, dùng cùng mức trần hoặc ghi rõ các chênh lệch do mức trần. [Yêu cầu của Lab](../../archive/write-safety/prd-ai-platform.md#6-yêu-cầu-bắt-buộc), [ADR về mức trần dữ liệu](../product/docs/adr/adr-0010-client-data-ceiling.md)

| Bước | Bằng chứng cần thu |
| --- | --- |
| **Tra danh bạ** | MausBot liệt kê và gọi được công cụ bằng khóa Lab. Chị Nhung được xem số cá nhân khi ứng dụng đủ mức trần, còn qua hồ sơ máy người dùng chỉ nhận dữ liệu nội bộ thông thường. Khóa đã thu hồi bị từ chối. |
| **Chuyển T-12** | Nam bị từ chối và vết ghi tên Nam. Chị Hoa nhận được đề xuất; bản ghi chỉ đổi sau các bước xác nhận và duyệt theo luật. Nếu kho quyền lỗi hoặc nội dung duyệt đổi, cổng chặn lệnh. |
| **Mất phản hồi khi ghi** | Đếm số lần thay đổi thực tế và đối chiếu với trạng thái ở cổng. Khi đích thiếu mã chống ghi trùng, kiểm cách cổng xử lý theo kế hoạch đo hiện hành. [Kế hoạch đo an toàn ghi](q3-measurement-plan.md) |
| **Đối chiếu hai nơi gọi** | Thu số lượt thành công trên tổng lượt, thời gian trung vị và thời gian của lượt chậm ở phân vị 95. So thời gian người cần bỏ ra với cách làm tay. Ghi tiền mô hình nếu đo được, tiền môi trường chạy và công vận hành. |

Tách thời gian bot xử lý khỏi thời gian chờ người duyệt khi đo.
Hạch toán chi phí theo việc hoàn tất; bảng giá MausBot tính tiền mô hình riêng với phí gói. [Cách đo của Lab](../product/rd/evaluation/measurements-explained.md), [Bảng giá MausBot](https://mausbot.com/pricing)

Trước khi đi từ dữ liệu giả sang dữ liệu nội bộ, thử dừng lịch, thu hồi khóa, xuất vết và phục hồi môi trường.
Xác minh với nhà cung cấp trên gói định dùng về đăng nhập, nguồn và đích dữ liệu, thời gian lưu, xuất nhật ký và kênh Lark.

**Kết luận:** mốc tiếp theo là chứng minh MausBot và Thổ Thần dùng lại cùng bộ nối, có bằng chứng về danh tính, quyền và kết quả ghi trên dữ liệu giả.
Có thể kiểm lại nguồn công khai bằng `bash rd/checks/enterprise-bot-integration.sh`.
