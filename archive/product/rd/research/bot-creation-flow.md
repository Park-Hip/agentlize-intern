# Luồng để nhân sự tự tạo bot nghiệp vụ

Ngày: 2026-12-09. Trạng thái: đã đối chiếu bốn hãng; cập nhật luồng tổng quát dùng kỹ năng có sẵn, chưa chốt nghiệp vụ hoặc dựng giao diện.

## Đọc nhanh

- Nhân sự cần biến cách làm việc của mình thành bot để đồng nghiệp dùng lại.
- Các sản phẩm đã cho kể công việc bằng lời thường, xem bản nháp, thử rồi chia sẻ.
- Nên để người tạo kiểm tra cách hệ thống hiểu công việc và sửa bằng ví dụ cụ thể.
- Bản mẫu giả định đã có kỹ năng phù hợp trên chợ; người tạo chọn kỹ năng, thiết lập cách chạy và giới hạn.
- Bước tiếp theo là làm rõ cách xác nhận bot làm đúng trước khi cho chạy tự động.

## Câu hỏi và phạm vi

Người tạo biết công việc nhưng không muốn nhập yêu cầu cho mỗi lần thực hiện.
Bot cần tự chạy theo lịch hoặc sự kiện sau khi được thiết lập.
Chưa chốt nghiệp vụ, mức thao tác hoặc mô hình cấp quyền của bản mẫu mới.
Game và tài chính trong [bài toán của dự án](../problem/problem-statement.md) là ví dụ tham chiếu, không thay quyết định phạm vi mới.

Câu hỏi: thị trường hướng dẫn người dùng đi từ mô tả nghiệp vụ tới bot dùng chung qua những bước nào?
Quyết định đang chờ là điểm bắt đầu, cách lấy tri thức, cách kiểm tra bản nháp và cách chia sẻ trong bản mẫu.
Theo dõi Q-03 (luồng tạo bot) tại [danh mục câu hỏi](../questions.md).

Phạm vi là bốn hãng và năm bề mặt tạo bot: Dust, Glean, Microsoft 365 Agent Builder, Copilot Studio và Dify.
Microsoft có hai bề mặt vì một bên thiên về trợ lý tri thức, bên kia hỗ trợ mở rộng thao tác và quy trình.
Chọn các sản phẩm có tài liệu công khai về tạo, thử và đưa bot cho người khác dùng.
Đây là mẫu có chủ đích, chưa đại diện toàn bộ thị trường.

Giới hạn cho lượt đầu là một phiên tối đa 60 phút, dừng khi đủ mô tả năm bề mặt và các chặng còn thiếu đã được ghi rõ.
Kết quả bổ sung cho [nghiên cứu cách tạo bot](bot-building-practices.md), tập trung vào các bước người dùng nhìn thấy.
Kết luận của lượt này dùng để chọn luồng bản mẫu; tính dễ dùng vẫn cần người thật kiểm chứng.

## Cách thu thập và mức bằng chứng

Ngày đọc là 2026-12-09.
Dùng TinyFish CLI với `search query` và `fetch content get`; không gọi nghiên cứu sâu hay tự động thao tác trình duyệt.
Thực hiện năm truy vấn, sau đó đọc toàn văn 12 trang tài liệu chính thức trong hai lượt chính và một lượt theo chuyển hướng.
Tập URL từ kết quả tìm kiếm, trang đọc và địa chỉ sau chuyển hướng có 52 phần tử duy nhất.
52 URL là phạm vi sàng lọc; 12 trang mới là phần được đọc toàn văn.
Ba lượt đọc trả danh sách lỗi rỗng.

Các truy vấn đã dùng:

```text
enterprise AI agent builder employee natural language create agent knowledge share Dust Glean Copilot Studio
Dust create first agent skills share workspace editor test documentation
Glean agent builder create natural language workflow preview publish share documentation
Copilot Studio create agent natural language knowledge tools test publish Dify agent builder workflow
Dify create agent application knowledge tools publish explore workspace share documentation
```

Bằng chứng thuộc cấp B theo [quy ước nghiên cứu](../README.md#cấp-bằng-chứng): mô tả do nhà cung cấp công bố.
Chưa đăng nhập sản phẩm, đo thời gian tạo bot hay quan sát nhân sự sử dụng.
Không suy ra hiệu quả hoặc tính năng vắng mặt chỉ từ tài liệu đã đọc.
Bản thu thô giữ tại `scratch/bot-creation-flow/tinyfish-pages.json`, được Git bỏ qua.

Ngày trong bảng nguồn là ngày nhà cung cấp hoặc TinyFish trả về, không phải ngày tự quan sát giao diện.
Những trang không trả ngày thì ghi chưa rõ.
Kịch bản [kiểm lại nguồn](../checks/bot-creation-flow.sh) đọc lại bằng TinyFish và đối chiếu các đoạn ngắn trong bảng nguồn.
Vì vậy, các bước dưới đây là luồng theo tài liệu, cần kiểm trực tiếp trước khi mô tả là trải nghiệm đã dùng.

## Năm luồng tạo bot

| Bề mặt | Bắt đầu và lấy tri thức | Thử và chia sẻ | Điều nên học cho bản mẫu |
| --- | --- | --- | --- |
| [Dust: tạo agent](https://docs.dust.tt/docs/user-documentation/agents/create-your-first-agent) | Bấm Create agent để mở hội thoại; có lựa chọn làm tay hoặc dùng mẫu; thêm hướng dẫn, kỹ năng, nguồn dữ liệu | Thử ở khung xem trước; chọn người sửa và trạng thái công bố | Dùng hội thoại làm điểm vào, giữ cấu hình có thể xem và sửa |
| [Glean: Auto mode](https://docs.glean.com/agents/auto-mode-agent) | Kể mục tiêu, trả lời câu hỏi; trợ lý tạo bản nháp; người tạo chọn công cụ và tài nguyên | Thử và xem từng bước; lưu bản mới; hướng dẫn phát hành đề nghị mở dần theo nhóm | Hiển thị điều hệ thống đã hiểu và giữ hội thoại để tiếp tục cải thiện |
| [Microsoft 365 Agent Builder](https://learn.microsoft.com/en-us/plugins/agent-builder-build-agents) | Describe nhận mô tả; Configure cho sửa tên, hướng dẫn, nguồn và câu hỏi mẫu | Try it cho thử ngay trong lúc tạo; có đường phân phối sau khi tạo | Tách việc kể nhu cầu khỏi việc kiểm tra cấu hình; không coi trợ lý tri thức là đủ cho thao tác nghiệp vụ |
| [Copilot Studio](https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-get-started) | Mô tả việc; hệ thống sinh hướng dẫn và gợi ý nguồn, công cụ; người tạo xác nhận | Sửa và thử lặp lại; công bố lên kênh được cấp quyền | Có bước nối công cụ nghiệp vụ; khả năng dùng mô tả phụ thuộc môi trường, bản dùng thử không cho công bố |
| [Dify: New Agent](https://docs.dify.ai/en/cloud/use-dify/build/new-agent/build) | Tạo trống hoặc từ mẫu; Build mode nhận hội thoại, tạo hướng dẫn, kỹ năng và tệp; người tạo Apply hoặc Discard | Preview là trải nghiệm dùng bot; công bố rồi lấy liên kết ứng dụng hoặc gọi từ phần mềm | Phân biệt lúc xây bot với lúc dùng bot; bản New Agent đang beta; mô hình và công cụ vẫn cần đặt riêng |

Luồng đề xuất nên kết hợp điểm vào của Dust với cách xem và sửa quy trình của Glean.
Chưa có dữ liệu để xếp hạng sản phẩm nào dễ dùng nhất.

## Phát hiện có thể áp dụng

### Hội thoại cần tạo ra bản nháp nhìn thấy được

[Dust Sidekick](https://docs.dust.tt/docs/user-documentation/agents/default-agents/agent-builder-sidekick) hỏi thêm, gợi ý thay đổi và để người tạo chấp nhận hoặc từ chối.
[Dust conversational building](https://docs.dust.tt/docs/user-documentation/agents/conversational-building) dùng thẻ gợi ý; thêm kiến thức hoặc công cụ cần thiết lập vẫn có lúc phải sang bộ dựng.
[Glean tạo quy trình bằng lời thường](https://docs.glean.com/agents/get-started/create-workflow-agent-with-natural-language) sinh các bước, rồi cho sửa tiếp bằng hội thoại hoặc bằng tay.

Ý nghĩa cho dự án: sau khi trưởng ca kể việc, hiện bản tóm tắt gồm đầu vào, cách xử lý, kết quả và chỗ cần hỏi.
Người tạo phải nhận ra được khi hệ thống hiểu sai trước khi giao bot cho đồng nghiệp.
Đây là giả thuyết thiết kế, chưa có bằng chứng rằng một kiểu màn hình cụ thể sẽ tốt hơn.
Bước kiểm tiếp theo là cho người tạo sửa một hiểu nhầm có chủ đích trong bản nháp.

### Tài liệu và kỹ năng giải quyết hai nhu cầu khác nhau

[Dust Skills](https://docs.dust.tt/docs/user-documentation/agents/skills/skills-overview) đóng gói hướng dẫn, tri thức và công cụ để dùng lại ở nhiều agent.
[Dify Skills](https://docs.dify.ai/en/self-host/use-dify/build/skills) có trợ lý soạn kỹ năng từ tình huống hoặc tài liệu quy trình.
Kỹ năng (skill) là cách thực hiện một việc, kèm điều kiện sử dụng và tài liệu cần thiết.
Tài liệu tham khảo là nội dung để đọc, chẳng hạn bảng mức bồi thường; tự tải bảng lên chưa mô tả đủ cách xử lý ngoại lệ.

Ý nghĩa cho dự án: người tạo chọn kỹ năng phù hợp đã có và cung cấp thông tin riêng cho công việc của mình.
Theo phạm vi cập nhật ngày 2026-12-09, việc tạo kỹ năng thuộc phần khác của sản phẩm.
Trong bản mẫu, cần cho thấy kỹ năng được chọn cần dữ liệu, công cụ và quyền gì.
Chưa cần bắt người tạo nhìn hoặc sửa tệp kỹ thuật.

### Tạo bot dễ vẫn cần kết nối hệ thống được chuẩn bị

[Glean Auto mode](https://docs.glean.com/agents/auto-mode-agent) yêu cầu các kết nối và công cụ liên quan đã được tổ chức cấu hình.
[Dust Sidekick](https://docs.dust.tt/docs/user-documentation/agents/default-agents/agent-builder-sidekick) đề nghị nhờ quản trị viên nếu nguồn dữ liệu chưa được nối.
[Microsoft Agent Builder](https://learn.microsoft.com/en-us/plugins/agent-builder-build-agents) hướng người cần tạo thao tác tích hợp dịch vụ ngoài sang Copilot Studio.

Ý nghĩa cho dự án: người tạo chọn khả năng như xem phiếu hoặc gửi vật phẩm từ danh mục công ty đã chuẩn bị.
MCP là cách phần mềm nối với công cụ ngoài; quản trị viên chuẩn bị kết nối, nhân sự chọn khả năng nghiệp vụ cần dùng.
Đây là cách đặt phần MCP đã có vào hành trình người dùng.
Giao diện vẫn phải chỉ rõ kết nối thiếu hoặc người dùng chưa có quyền; hội thoại không tự giải quyết được điều đó.

### Dùng thử và chia sẻ cần kiểm cả người nhận

[Dust tạo agent](https://docs.dust.tt/docs/user-documentation/agents/create-your-first-agent) tách người được sửa khỏi người được dùng; công bố chưa thay quyền dữ liệu và công cụ.
[Glean hướng dẫn phát hành](https://docs.glean.com/agents/agent-development-lifecycle/test-and-launch-your-agent) yêu cầu người dùng cuối tham gia và kiểm bằng tài khoản bị hạn chế quyền.
[Dify Skills](https://docs.dify.ai/en/self-host/use-dify/build/skills) mô tả việc cập nhật kỹ năng dùng chung sẽ lan tới các agent đang dùng nó.

Ý nghĩa cho dự án: bản mẫu cần cho đồng nghiệp chạy bot sau khi nhận chia sẻ và thấy điều họ được phép làm.
Cần phân biệt chia sẻ bot, chia sẻ kỹ năng và quyền dùng hệ thống nghiệp vụ.
Giao diện xem trước không tự chứng minh thao tác đã được cách ly khỏi hệ thống thật.
Chỉ gắn nhãn mô phỏng khi phần thực thi thật sự dùng dữ liệu và đích mô phỏng.
Bước kiểm tiếp theo là chạy cùng một việc bằng vai trò người tạo và người nhận.

## Luồng đề xuất cho bản mẫu

Đây là đề xuất nghiên cứu, chưa thay phạm vi đã chốt của [bản mẫu hiện tại](../design/packaging-prototype.md).
Người hướng dẫn cần chốt hướng trước khi mở phiên bản tiếp theo.

```mermaid
flowchart LR
    A[Mô tả công việc] --> B[Chọn kỹ năng có sẵn]
    B --> C[Thiết lập cách chạy]
    C --> D[Xác nhận quyền và giới hạn]
    D --> E[Thử và đánh giá]
    E --> C
    E --> F[Kích hoạt]
    F --> G[Theo dõi và cải thiện]
    G --> C
```

| Chặng | Người tạo làm gì | Hệ thống cần hiện gì |
| --- | --- | --- |
| Mô tả công việc | Nói mục tiêu và kết quả mong muốn | Bản đọc lại mục tiêu, đầu vào, đầu ra và phần còn thiếu |
| Chọn kỹ năng | Chọn kỹ năng phù hợp từ chợ | Chức năng, dữ liệu và công cụ mà kỹ năng cần |
| Thiết lập cách chạy | Chọn lịch hoặc sự kiện, nguồn đầu vào và nơi nhận kết quả | Thông tin cần bổ sung và tình trạng kết nối |
| Xác nhận quyền | Xác nhận tài khoản thực hiện, phạm vi, giới hạn và người duyệt khi cần | Quyền đã có, quyền còn thiếu và giới hạn có hiệu lực |
| Thử và đánh giá | Xác nhận chuẩn đúng, thử, xem lỗi và sửa | Kết quả mong đợi, kết quả thực tế, thao tác và phần chưa được kiểm |
| Kích hoạt | Giao bot chạy tự động và xác định người chịu trách nhiệm | Tóm tắt cấu hình, điều kiện chưa đáp ứng, lịch sử và cách tạm dừng |

Không ép người tạo khai tất cả trong lần đầu; hệ thống hỏi theo thông tin còn thiếu của công việc.
Đường quay lại sửa là một phần của luồng, không kết thúc ngay khi tạo được bot.
Ưu tiên kiểm người dùng có hiểu bản nháp và sửa được lỗi trước khi tối ưu số bước.

## Chọn mức độ thật của bản mẫu

| Mức | Chứng minh được gì | Điều kiện và giới hạn |
| --- | --- | --- |
| Tương tác mô phỏng | Người hướng dẫn đi trọn luồng tạo, sửa, thử, chia sẻ và đóng vai đồng nghiệp | Kết quả thử là dữ liệu định sẵn và phải ghi rõ; chưa chứng minh bot hiểu câu bất kỳ hoặc gọi được hệ thống |
| Tương tác có thực thi | Người dùng tạo cấu hình được lưu; bot gọi công cụ qua cổng Lab tới hệ thống game giả | Cần kiểm lại cổng đang chạy, ánh xạ cấu hình tạo bot và quyền; có thể chọn thao tác đọc hoặc đề xuất trước, rồi thêm ghi theo nhu cầu demo |

Nên làm rõ luồng tổng quát trước khi chọn ca và dựng tương tác cho người hướng dẫn thử.
Chặng [đánh giá bot](bot-evaluation.md) đang được khảo sát để chọn trọng tâm kiểm chứng.
Sau khi chốt luồng, chọn phần nối cổng Lab để chứng minh cấu hình biến thành hành vi thực tế.
Đây là thứ tự đề xuất; lượt nghiên cứu này chưa kiểm khả năng chạy hiện tại của Lab hay triển khai giao diện.

Đánh giá theo [chỉ số chung của bài toán](../problem/problem-statement.md#7-đo-gì): tự hoàn thành, thời gian khai báo, lỗi khai báo và mức tin tưởng.
Các mục tiêu trong đó là mục tiêu dự án, chưa phải kết quả của nghiên cứu thị trường.
Khi có thao tác thật, kiểm thêm phần việc tự làm, số lần hỏi duyệt và lệnh vượt quyền theo cùng bộ chỉ số.
Bước tiếp theo là chốt thông tin người tạo cần xác nhận ở chặng đánh giá, rồi mới chọn kịch bản xuyên suốt.

## Nguồn và đoạn đối chiếu

Các đoạn tiếng Anh dưới đây chỉ để kiểm lại nguồn, không phải số đo trải nghiệm.
Dust Sidekick chuyển sang đường dẫn có `default-agents`; dùng địa chỉ đích trong danh mục.
Microsoft Agent Builder chuyển sang đường dẫn `/plugins/` khi kiểm lại; đã đọc lại trang đích và cập nhật liên kết.
Glean có mô tả điểm vào khác nhau giữa trang khái niệm và hướng dẫn mới; ưu tiên Auto mode và hướng dẫn quy trình khi dựng luồng.
Trang Copilot Studio kèm thông báo quyền truy cập nhưng vẫn trả nội dung hướng dẫn; chưa xác nhận các tính năng trong tài khoản cụ thể.

| Nguồn chính thức | Ngày nguồn | Đoạn đối chiếu ngắn |
| --- | --- | --- |
| [Dust: Create your first agent](https://docs.dust.tt/docs/user-documentation/agents/create-your-first-agent) | Chưa rõ | `Members still need access to the data and tools` |
| [Dust: Sidekick](https://docs.dust.tt/docs/user-documentation/agents/default-agents/agent-builder-sidekick) | Chưa rõ | `You review each suggestion before it changes anything.` |
| [Dust: Skills overview](https://docs.dust.tt/docs/user-documentation/agents/skills/skills-overview) | Chưa rõ | `When you update a skill` |
| [Dust: Conversational building](https://docs.dust.tt/docs/user-documentation/agents/conversational-building) | Chưa rõ | `nothing happens until you accept the card` |
| [Glean: Natural-language workflow](https://docs.glean.com/agents/get-started/create-workflow-agent-with-natural-language) | TinyFish trả 2026-11-26 | `Before you share the agent, test it in` |
| [Glean: Auto mode](https://docs.glean.com/agents/auto-mode-agent) | TinyFish trả 2026-12-04 | `Glean saves your Builder Assistant conversation with the agent.` |
| [Glean: Test and launch](https://docs.glean.com/agents/agent-development-lifecycle/test-and-launch-your-agent) | TinyFish trả 2026-09-25 | `UAT must always involve end-users, not just the builder.` |
| [Glean: Agent Builder](https://docs.glean.com/agents/concepts/agent-builder) | TinyFish trả 2026-09-17 | `All edits are held as a draft until you save.` |
| [Microsoft: Build agents in Agent Builder](https://learn.microsoft.com/en-us/plugins/agent-builder-build-agents) | Chưa rõ | `Agent Builder doesn't support authoring actions that integrate external services.` |
| [Microsoft: Copilot Studio quickstart](https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-get-started) | Chưa rõ | `However, you can't publish the agent.` |
| [Dify: Build an Agent](https://docs.dify.ai/en/cloud/use-dify/build/new-agent/build) | Trang ghi 2026-11-11 | `It can’t change the model or tools, though` |
| [Dify: Skills](https://docs.dify.ai/en/self-host/use-dify/build/skills) | Trang ghi 2026-11-10 | `Chat with the Skill Builder and it drafts` |

Kết quả cập nhật Q-03 (luồng tạo bot) và Q-14 (rút kỹ năng từ quy trình) trong [danh mục câu hỏi](../questions.md).
Kết quả dành cho người hướng dẫn cần được biên soạn vào Lark cùng bằng chứng theo quy định repo.
