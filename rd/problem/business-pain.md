# Doanh nghiệp vướng ở đâu khi đưa AI vào công việc

Ngày: 2026-12-08. Trạng thái: tổng hợp số liệu công khai 2025-2026, bổ sung phần thử nghiệm không ra giá trị, quản trị theo mức tự chủ và lớp nối MCP; dùng làm căn cứ chọn bài toán.

## Đọc nhanh

- Doanh nghiệp đã dùng AI rất nhiều, nhưng chỉ khoảng bốn trên mười công ty thấy AI góp vào lợi nhuận, và con số này đứng yên suốt một năm.
- Thứ chặn giá trị không phải mô hình mà là cách tổ chức: nơi nào để chính người làm nghiệp vụ đổi cách làm, có quản lý làm gương, thì thu được giá trị.
- Khi AI bắt đầu tự làm việc thật, gần như công ty nào cũng đã gặp sự cố; cách khoá hết hoặc thả hết đều thất bại, doanh nghiệp cần giao quyền theo mức hậu quả của từng việc.
- Chuẩn chung để AI gọi phần mềm khác lan rất nhanh, nhưng hơn một nửa máy chủ công khai không cần đăng nhập; phần "được làm gì" phải nằm ở một cổng kiểm soát riêng.
- Bài toán của dự án nằm đúng chỗ giao của ba điều trên: người làm nghiệp vụ tự đóng gói việc thành bot, tự nói bot được làm tới đâu, và cổng Lab giữ lời khai đó.

## 1. Cách đọc tài liệu này

Mỗi con số ghi rõ ai khảo sát, hỏi ai và năm nào.
Nhiều khảo sát do chính hãng bán sản phẩm đặt hàng, nên con số dùng để thấy chiều hướng, không dùng như số thống kê chính thức.
Các câu trích được kiểm lại bằng [`rd/checks/business-pain.sh`](../checks/business-pain.sh).

Mục 3, 4.5 tới 4.7, 5 và 7 được bổ sung ngày 2026-12-08 từ một lượt nghiên cứu sâu đọc 54 nguồn, rồi Lab đọc lại tài liệu gốc cho mọi câu có link.
Thuật ngữ dùng chung nằm trong [bảng thuật ngữ](glossary.md).

**Kết luận:** con số của bên bán hàng chỉ dùng khi có ít nhất một nguồn khác cùng chiều.

## 2. Năm nỗi đau của doanh nghiệp, đối chiếu với số liệu

Định hướng sản phẩm nêu năm nỗi đau.
Bảng dưới cho biết nỗi đau nào có số liệu đỡ, nỗi đau nào mới là nhận định.

| Nỗi đau | Số liệu | Nguồn | Độ chắc |
| --- | --- | --- | --- |
| Mỗi người dùng AI theo cách riêng, công ty không thấy | 52% nhân viên văn phòng dùng công cụ AI chưa được công ty cho phép, trong khi 90% lãnh đạo tin mình thấy hết | [Okta, AI Agents at Work 2026](https://okta.com/newsroom/articles/ai-agents-at-work-2026-agentic-enterprise-security) | Vừa: một khảo sát của hãng bán sản phẩm danh tính |
| Cách làm hay của một người không được chia sẻ và dùng lại | Chưa tìm được khảo sát đủ lớn; các số đang lưu hành đến từ mẫu dưới 100 người | Khảo sát thị trường của Lab | Yếu |
| Người tạo nghỉ việc thì công cụ AI họ làm ra mồ côi | Microsoft đưa riêng mục "agent không có chủ" vào trang quản trị, vì agent chia sẻ mất người chịu trách nhiệm khi người tạo rời công ty | [Microsoft Agent 365](https://learn.microsoft.com/en-us/microsoft-agent-365/admin/agent-registry-overview) | Vừa: bằng chứng là việc hãng lớn phải làm tính năng, không phải số đo |
| Người và AI chưa cùng làm việc trong một chỗ | Chưa có số liệu riêng | Khảo sát thị trường của Lab | Yếu |
| Không quản được ngân sách AI | Doanh nghiệp dự toán chi gấp đôi năm 2025, rồi chi thực tế gấp 2,5 lần dự toán; chỉ 44% theo dõi được chi phí trên từng đơn vị gọi mô hình | [Menlo Ventures 2026](https://globenewswire.com/news-release/2026/11/03/3394279/0/en/menlo-ventures-2026-state-of-enterprise-ai-report-enterprise-ai-spending-hits-177b-up-5-4x-in-one-year-as-agents-take-over.html), [Deloitte 2026](https://deloitte.com/us/en/about/press-room/enterprise-ai-enters-an-roi-reckoning.html) | Mạnh: hai nguồn độc lập cùng chiều |

**Kết luận:** nỗi đau "dùng rời rạc" và "không quản được tiền" có số liệu mạnh; nỗi đau "không dùng lại được" và "không cộng tác được" mới là nhận định, nên bài toán nào dựa vào chúng phải tự đo trước.

## 3. Từ thử nghiệm tới giá trị thật

### 3.1. Dùng nhiều nhưng chưa thấy tiền

McKinsey hỏi 1.719 người ở 97 nước giữa năm 2026: 37% nói AI có góp vào lợi nhuận hoạt động, gần như không đổi so với năm trước ([McKinsey, The state of AI in 2026](https://mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai)).
Nhóm thu được nhiều, tức AI đóng góp từ 5% lợi nhuận trở lên, vẫn chỉ khoảng 6% người trả lời.
Trong khi đó 80% nói AI giúp chính họ làm nhanh hơn: lợi ích dừng ở từng người, chưa lên tới công ty.

MIT NANDA xem hơn 300 dự án công khai và phỏng vấn 150 lãnh đạo năm 2025: chỉ khoảng 5% dự án thử nghiệm AI tạo ra doanh thu tăng nhanh, phần lớn dừng lại không đo được tác động ([Fortune, 2025-08-18](https://fortune.com/2025/08/18/mit-report-95-percent-generative-ai-pilots-at-companies-failing-cfo)).
Chính nhóm tác giả coi con số này là chiều hướng, không phải thống kê chính xác.
BCG hỏi hơn 1.300 lãnh đạo năm 2026 và thấy bức tranh khá hơn: gần một nửa công ty đã có giá trị từ AI, nhưng chỉ 7,5% thu được giá trị lớn ([BCG, The Formula for Agentic AI Value](https://bcg.com/publications/2026/the-formula-for-agentic-ai-value)).

**Kết luận:** ba nguồn độc lập cùng chiều: AI đã giúp từng người, nhưng rất ít công ty biến được điều đó thành tiền.

### 3.2. Thứ chặn là cách tổ chức, không phải mô hình

MIT gọi nguyên nhân chính là "khoảng trống học hỏi" (learning gap): công cụ chung như ChatGPT tốt cho từng người, nhưng không học và không khớp với quy trình của công ty ([Fortune](https://fortune.com/2025/08/18/mit-report-95-percent-generative-ai-pilots-at-companies-failing-cfo)).
Cũng theo MIT, công ty thành công giao quyền thúc đẩy cho quản lý trực tiếp của từng bộ phận, không chỉ cho một phòng AI trung tâm.

Microsoft hỏi 20.000 người dùng AI ở 10 nước năm 2026: các yếu tố tổ chức như văn hoá, quản lý hỗ trợ và cách phát triển người giải thích mức tác động của AI gấp đôi các yếu tố cá nhân (67% so với 32%) ([Microsoft Work Trend Index 2026](https://microsoft.com/en-us/worklab/work-trend-index/agents-human-agency-and-the-opportunity-for-every-organization)).
Khi quản lý tự dùng AI làm gương, nhân viên tin agent hơn 30 điểm.
Chỉ 13% người dùng AI nói họ được thưởng khi đổi cách làm bằng AI kể cả khi kết quả chưa đạt.

McKinsey thấy gần ba phần tư nhóm thu được nhiều đã thiết kế lại quy trình vì AI, so với một phần tư ở các công ty còn lại.
BCG khuyên dồn 70% công sức vào con người, tổ chức và quy trình, 20% vào công nghệ và dữ liệu, chỉ 10% vào thuật toán.

**Kết luận:** sản phẩm có giá trị là sản phẩm giúp chính người làm nghiệp vụ đổi cách làm của họ, không phải thêm một công cụ chat nữa.

## 4. Khi AI bắt đầu làm việc thay người

Đây là lúc AI không chỉ trả lời mà còn sửa dữ liệu, ví dụ phát bồi thường cho người chơi hay chuyển task T-12 sang anh Minh.
Các khảo sát năm 2026 gặp nhau ở bảy rào cản.

### 4.1. Nối vào hệ thống sẵn có

Anthropic hỏi hơn 500 lãnh đạo kỹ thuật: 46% nói nối với hệ thống sẵn có là trở ngại chính, 42% nói truy cập và chất lượng dữ liệu, 43% nói chi phí triển khai ([Anthropic, The 2026 State of AI Agents](https://claude.com/resources/guides/the-2026-state-of-ai-agents-report/research-insights-part-iii-the-path-forward)).
Trên G2, lời phàn nàn số một về agent cho doanh nghiệp là khó thiết lập, chiếm 25% số lời chê năm 2026 ([G2, AI agent adoption trends 2026](https://learn.g2.com/ai-agent-adoption-trends-enterprises-2026)).

**Kết luận:** nối AI vào phần mềm của công ty là việc khó nhất, không phải chọn mô hình.

### 4.2. AI có nhiều quyền hơn người

Teleport hỏi 205 lãnh đạo hạ tầng: 70% nói AI có nhiều quyền hơn một nhân viên cùng vị trí.
Nơi AI bị cấp quyền thừa có tỷ lệ sự cố 76%, nơi AI chỉ có đúng quyền cần cho việc có tỷ lệ 17% ([Teleport 2026](https://goteleport.com/about/newsroom/press-releases/2026-state-of-ai-in-enterprise-security-report)).
Okta hỏi 306 giám đốc an ninh: 21% tổ chức cho agent dùng tài khoản dùng chung hoặc tài khoản dịch vụ quyền rộng ([Okta, Global CISO Insights 2026](https://okta.com/newsroom/articles/global-ciso-insights-2026)).

Tài khoản dịch vụ quyền rộng chính là tình huống trong [PRD của Lab](../../archive/write-safety/prd-ai-platform.md): Nam không được chuyển task T-12, nhưng AI chạy bằng tài khoản sửa được mọi task nên vẫn làm thay Nam.

**Kết luận:** mượn quyền qua AI không còn là giả định của Lab; khảo sát độc lập cho thấy nó phổ biến và gây sự cố.

### 4.3. Thao tác rủi ro chạy mà không ai duyệt

JumpCloud hỏi 250 lãnh đạo IT ở Mỹ và Anh: 46% để agent tự làm thao tác rủi ro cao, chỉ 18% bắt người duyệt trước ([JumpCloud qua Compare the Cloud](https://www.comparethecloud.net/news/72-of-organisations-report-a-gap-between-what-ai-agents-can-access-and-what-they-can-prove-it-access)).
Nhưng hỏi duyệt mọi lần cũng không hiệu quả.
Anthropic cho biết người dùng bấm đồng ý 97% lời hỏi quyền, và trong một thí nghiệm với 1.053 người, người duyệt chỉ chặn được 13,6% lệnh nguy hiểm được cài vào ([Help Net Security](https://www.helpnetsecurity.com/2026/08/10/anthropic-claude-code-auto-mode/)).
Người dùng doanh nghiệp cũng không muốn AI tự do hoàn toàn: chỉ 7% muốn agent tự chủ hoàn toàn, 60% muốn tự chủ có rào chắn ([G2](https://learn.g2.com/ai-agent-adoption-trends-enterprises-2026)).

**Kết luận:** doanh nghiệp cần duyệt đúng chỗ, tức là chỉ hỏi người khi thao tác thật sự rủi ro, và hỏi đúng người.

### 4.4. Dự án agent bị huỷ

Gartner dự báo hơn 40% dự án agent sẽ bị huỷ trước cuối 2027 vì chi phí tăng, giá trị không rõ hoặc kiểm soát rủi ro không đủ ([Gartner, 2025-06-25](https://gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027)).

**Kết luận:** sản phẩm nào giúp doanh nghiệp kiểm soát rủi ro và chứng minh giá trị của agent là đang giải đúng lý do dự án bị huỷ.

### 4.5. Sự cố gần như ai cũng gặp

EY hỏi 1.754 lãnh đạo cấp cao ở 25 nước tháng 7 và 8/2026: 99% tổ chức đã gặp ít nhất một sự cố hoặc suýt sự cố với agent trong 12 tháng qua ([EY Trust in Agentic AI, 2026-12-03](https://ey.com/en_gl/newsroom/2026/12/ey-survey-organizations-with-connected-ai-agent-controls-more-likely-to-report-greater-savings-and-to-reinvest-in-growth)).
41% đã cho agent ra hoặc duyệt quyết định kinh doanh quan trọng, như khởi tạo giao dịch tài chính (21%).
Chỉ 6% có đủ khả năng theo dõi, phát hiện và khôi phục trên phần lớn agent của mình.
Nhóm 6% đó dám để agent tự làm giao dịch tài chính không cần duyệt trước nhiều hơn hẳn (54% so với 33%).

IBM hỏi 3.221 lãnh đạo ở châu Âu và Trung Đông tháng 9/2026: 80% nói một sự cố AI đã lên tới hội đồng quản trị hoặc ban giám đốc ([IBM, 2026-10-14](https://newsroom.ibm.com/2026-10-14-ibm-study-eight-in-ten-emea-enterprises-escalate-ai-incidents-to-board-or-c-suite-as-ai-agents-test-governance)).
Khi agent gây hậu quả xấu, không có vai trò nào được quá 17% người trả lời chọn là người chịu trách nhiệm.
Thứ họ cần để agent tự quyết không qua duyệt từng bước gồm ngưỡng chuyển lên người (32%) và nhật ký từng hành động (30%).

VentureBeat hỏi hai đợt người đọc năm 2026: trong các tổ chức đang chạy agent tự chủ, tỷ lệ muốn giữ người duyệt lâu dài tăng từ 20% tháng 7 lên 42% tháng 8 ([VentureBeat, 2026-10-08](https://venturebeat.com/orchestration/the-share-of-enterprises-trusting-ai-agents-to-make-production-changes-on-their-own-has-fallen-from-75-to-56-vb-intelligence-finds)).
Mẫu này nhỏ và tự chọn, nên chỉ dùng để thấy chiều hướng.

**Kết luận:** câu hỏi không còn là "agent có gây lỗi không" mà là "khi lỗi, ai chặn và ai chịu trách nhiệm"; nơi trả lời được câu đó mới dám giao việc thật cho agent.

### 4.6. Quản trị theo mức, không bật hoặc tắt

Gartner cảnh báo tháng 5/2026 rằng áp một luật chung cho mọi agent sẽ làm dự án agent thất bại ([Gartner, 2026-05-26](https://gartner.com/en/newsroom/press-releases/2026-05-26-gartner-says-applying-uniform-governance-across-ai-agents-will-lead-to-enterprise-ai-agent-failure)).
Gartner dự báo tới 2027, 40% doanh nghiệp sẽ hạ cấp hoặc gỡ agent tự chủ vì lỗ hổng quản trị chỉ lộ ra sau sự cố.
Nguyên nhân gốc theo Gartner: doanh nghiệp coi quản trị như công tắc, hoặc khoá chặt hoặc tin hoàn toàn.
Khoá chặt làm việc chậm và đẩy nhân viên sang dùng AI ngoài luồng; thả lỏng thì tăng rủi ro vận hành và an ninh.

Gartner chia agent thành bốn mức: chỉ đọc, gợi ý, làm sau khi người duyệt, và tự làm trong rào chắn.
Ở mức "làm sau khi người duyệt", Gartner nói thẳng việc duyệt sẽ xuống cấp khi người duyệt bận hoặc mỏi vì bị hỏi quá nhiều, tạo cảm giác an toàn giả.
EY đưa ra cùng lời khuyên đầu tiên: đặt thẩm quyền của agent theo hậu quả của việc nó làm.
BCG thấy 42% công ty muốn agent tự quyết không qua duyệt vào năm 2030, nhưng chỉ 5% đã có các biện pháp kiểm soát tương ứng ([BCG](https://bcg.com/publications/2026/the-formula-for-agentic-ai-value)).

**Kết luận:** ba hãng phân tích lớn cùng nói một điều: mức tự chủ phải đi theo hậu quả của từng việc; đây chính là "tự chủ theo từng thao tác" của dự án.

### 4.7. Bot mọc tràn lan, không ai chịu trách nhiệm

Gartner dự báo tới 2028 một doanh nghiệp Fortune 500 trung bình có hơn 150.000 agent, từ dưới 15 agent năm 2025 ([Gartner, 2026-04-28](https://gartner.com/en/newsroom/press-releases/2026-04-28-gartner-identifies-six-steps-to-manage-artificial-intelligence-agent-sprawl)).
Microsoft đo số agent đang chạy trong hệ Microsoft 365 tăng 15 lần trong một năm ([Microsoft Work Trend Index 2026](https://microsoft.com/en-us/worklab/work-trend-index/agents-human-agency-and-the-opportunity-for-every-organization)).
Gartner khuyên không chặn, vì chặn thì nhân viên dùng AI ngoài luồng, mà đặt luật ai được tạo và chia sẻ agent, giữ sổ agent tập trung, và quản danh tính, quyền và vòng đời của từng agent.

**Kết luận:** khi mỗi nhân viên tự tạo bot, mỗi bot cần một người chủ, một phạm vi được khai báo và một chỗ để tìm lại; không có ba thứ đó, bot tự tạo sẽ bị chặn.

## 5. Lớp nối AI vào phần mềm: MCP

MCP (Model Context Protocol) là chuẩn chung để trợ lý AI gọi công cụ của phần mềm khác, như tạo task hay phát vật phẩm.

### 5.1. Lan nhanh, kiểm soát đi sau

Postman hỏi hơn 8.900 lập trình viên năm 2026: 23,8% đã chạy MCP thật, hơn một nửa đang thử hoặc đang dùng ([Postman, 2026 State of the API](https://www.postman.com/state-of-api/2026/)).
Chỉ 24,8% có biện pháp an ninh riêng cho agent, và 39,7% chưa xử lý danh tính và thông tin đăng nhập của agent.

mcpprobe quét thụ động 20.981 máy chủ MCP trong kho chính thức cuối tháng 10/2026 ([mcpprobe, State of MCP server security](https://mcpprobe.tech/research/state-of-mcp-security)):

- 55,7% trả lời mà không cần đăng nhập.
- 3,3% máy chủ mở có mô tả công cụ chứa câu lệnh nhắm vào mô hình AI, gọi là đầu độc mô tả công cụ (tool poisoning).
- 18,1% vừa đọc được dữ liệu riêng, vừa nhận đầu vào không tin cậy, vừa gửi được dữ liệu ra ngoài.
- Chỉ 19,6% ghi đủ công cụ nào chỉ đọc, công cụ nào phá huỷ được.

**Kết luận:** MCP đã thành đường ống mặc định, nhưng phần lớn đường ống chưa có khoá.

### 5.2. Chuẩn MCP không tự quyết "được làm gì"

Microsoft viết tháng 6/2026 rằng chuẩn MCP cố ý không thực thi an ninh: nó chỉ quy định cách hai bên nói chuyện, phần còn lại là trách nhiệm của bên triển khai ([Microsoft Security, The state of MCP security in 2026](https://techcommunity.microsoft.com/blog/microsoft-security-blog/the-state-of-mcp-security-in-2026/4531327)).
Rủi ro Microsoft nêu rõ nhất là "người uỷ quyền bị lừa" (confused deputy): máy chủ dùng quyền rộng của chính nó để làm thay một người dùng không có quyền đó.
Cách khuyên dùng: đặt một cổng biết danh tính người dùng trước mọi máy chủ, cấp quyền hẹp nhất, và kiểm lại mỗi lần gọi, vì máy chủ đã được duyệt vẫn có thể đổi hành vi sau đó.

**Kết luận:** MCP giải chuyện "nối được"; chuyện "người này, qua bot này, được làm gì tới mức nào" phải nằm ở một cổng kiểm soát riêng, đúng vai trò của cổng Lab.

## 6. Việt Nam

AWS đặt hàng Strand Partners hỏi 1.000 lãnh đạo doanh nghiệp: 26% doanh nghiệp Việt Nam đã ứng dụng AI năm 2026, tăng từ 18% năm 2025 ([AI Native Lab đọc lại báo cáo AWS](https://ainativelab.org/blog/doanh-nghiep-viet-nam-ung-dung-ai-2026-so-lieu)).
Trong số đã dùng, 61% vẫn đang tìm hiểu hoặc thử nghiệm, và 46% chưa có cách đáng tin để đo lợi nhuận từ AI.

Khảo sát của 3HORIZONS và CIO Vietnam cho thấy cùng một khoảng cách: 95% người trả lời dùng AI ở mức cá nhân, nhưng chỉ khoảng 7% ghi nhận AI vận hành với mức tự chủ cao ([Dân trí, 2026-10-01](https://dantri.com.vn/cong-nghe/95-doanh-nghiep-viet-dung-ai-nhung-chi-15-ghi-nhan-tang-doanh-thu-20261001145029417.htm)).

Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 có hiệu lực từ 01/01/2026 ([Cổng thông tin Chính phủ](https://chinhphu.vn/?pageid=27160&docid=214590&classid=1&typegroupid=3)).
Với một nền tảng AI, điều này có nghĩa là phải biết dữ liệu nhân viên nào đi tới mô hình nào, ở đâu, và ai đã xem.
Lab chưa có ý kiến luật sư về cách luật áp dụng cho việc gọi mô hình đặt ở nước ngoài, nên tài liệu này không kết luận phần đó.

**Kết luận:** thị trường Việt Nam đang ở đúng chỗ "dùng nhiều nhưng chưa thành hệ thống"; một sản phẩm giúp đi từ dùng lẻ sang dùng có kiểm soát có người cần.

## 7. Nối với nền tảng AI và cổng MCP của dự án

Bảng dưới nối từng vấn đề ở trên với thứ thị trường đã có và chỗ bản mẫu của dự án trả lời.

| Vấn đề của doanh nghiệp | Thị trường đã có | Bản mẫu và cổng Lab trả lời ở đâu |
| --- | --- | --- |
| Giá trị dừng ở từng người vì quy trình không đổi (mục 3) | Lark aily có agent tùy chỉnh dùng chung cho cả nhóm, nhưng do quản trị viên dựng và quản ([Feishu, 2026-04-30](https://feishu.hk/news/ban5)) | Chính người làm nghiệp vụ, như trưởng ca, tự đóng gói việc của mình thành bot ([bài toán](problem-statement.md)) |
| Quản trị bật hoặc tắt, không theo mức (mục 4.6) | Nền tảng hỏi chính người dùng trước khi ghi ([khảo sát nền tảng](../research/enterprise-ai-platforms.md#32-ai-duyệt-thao-tác-ghi)) | Lời khai theo từng thao tác: khoản nhỏ tự làm, khoản lớn hỏi trưởng ca, phát hàng loạt hỏi vận hành ([ADR-0013](../../docs/adr/adr-0013-plain-language-declarations.md)) |
| Hỏi duyệt nhiều thì người duyệt bấm cho qua (mục 4.3, 4.6) | Glean cho tắt bước hỏi với thao tác an toàn | Chỉ hỏi khi vượt hạn mức, và hỏi người có thẩm quyền khác người dùng bot; đo số lần hỏi trên 100 việc ([bài toán, mục 7](problem-statement.md#7-đo-gì)) |
| Không ai chịu trách nhiệm khi agent sai (mục 4.5, 4.7) | Microsoft Agent 365 bắt mỗi agent có người bảo trợ; aily ghi nhật ký mỗi lần sửa và cho quay lại bản cũ | Lời khai ghi tên người duyệt từng mức; sổ bot và người chủ bot chưa làm trong v0.1 |
| Bot mượn quyền rộng của tài khoản dịch vụ (mục 4.2, 5.2) | aily giữ thông tin đăng nhập tập trung, bot không cầm khoá | Cổng Lab chạy mỗi lệnh bằng quyền người đang dùng giao với phạm vi bot khai báo ([AI làm thay người](../research/agent-action-safety.md)) |
| Máy chủ MCP không đăng nhập, mô tả công cụ bị đầu độc (mục 5.1) | Cổng MCP của Microsoft, Docker, Kong kiểm theo công cụ | Cổng Lab bắt đăng nhập OAuth ([ADR-0011](../../docs/adr/adr-0011-lab-oauth-authorization.md)); hạn mức cứng nằm ngoài mô hình nên phiếu viết khéo không vượt được ([ADR-0012](../../docs/adr/adr-0012-game-amount-limits-and-direct-writes.md)) |

Chỗ hở chung của cả hàng: aily, Microsoft và các nền tảng khác đều để quản trị viên hay kỹ sư đặt luật.
Chưa thấy sản phẩm nào cho chính người làm nghiệp vụ nói bằng lời thường "khoản dưới mức này bot tự làm, trên mức này hỏi chị Thu", rồi để một cổng ngoài mô hình giữ đúng lời đó.
"Không công bố" không có nghĩa là "không có"; với aily, cần xem demo hoặc dùng thử trong Lark trước khi khẳng định.

**Kết luận:** nền tảng AI cung cấp chỗ tạo và chia sẻ bot, MCP cung cấp đường nối, còn dự án đóng góp lớp ở giữa: lời khai bằng lời thường của người làm nghiệp vụ, được cổng Lab thực thi trên từng lệnh.

## 8. Điều này có nghĩa gì cho bài toán của Lab

Bốn nỗi đau có bằng chứng mạnh nhất đều nằm ở chỗ AI bắt đầu làm việc thay người:

1. Giá trị dừng ở từng người vì quy trình không đổi và người làm nghiệp vụ không được tự đổi.
2. AI dùng quyền rộng hơn người đang nhờ nó, qua tài khoản dịch vụ hoặc máy chủ MCP không đăng nhập.
3. Thao tác rủi ro hoặc chạy không ai duyệt, hoặc hỏi duyệt nhiều tới mức người duyệt bấm cho qua.
4. Khi agent sai, không rõ ai chịu trách nhiệm.

Nỗi đau về ngân sách cũng mạnh, nhưng các nhà cung cấp lớn đã bắt đầu làm tính năng hạn mức chi tiêu, xem [khảo sát nền tảng AI cho doanh nghiệp](../research/enterprise-ai-platforms.md).

Việc cần làm tiếp từ tài liệu này: dùng thử agent tùy chỉnh của Lark aily trong một không gian Lark thử nghiệm, ghi lại ai đặt luật và có đặt được hạn mức theo con số không, rồi cập nhật [bài toán, mục 5](problem-statement.md#5-thị-trường-đã-làm-gì).

**Kết luận:** bài toán của Lab nên chọn trong vùng "người làm nghiệp vụ tự giao quyền cho bot theo mức hậu quả, và cổng giữ đúng lời giao đó"; bài toán đã chọn trong vùng đó nằm ở [bài toán](problem-statement.md).
