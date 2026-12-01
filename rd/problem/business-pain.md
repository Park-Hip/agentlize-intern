# Doanh nghiệp vướng ở đâu khi đưa AI vào công việc

Ngày: 2026-11-30. Trạng thái: tổng hợp số liệu công khai 2025-2026, đã đối chiếu nguồn gốc; dùng làm căn cứ chọn bài toán.

## Đọc nhanh

- Nhân viên đã dùng AI rất nhiều, nhưng mỗi người một kiểu, công ty không thấy và không quản được.
- Khi AI bắt đầu làm việc thay người trong phần mềm của công ty, rào cản lớn nhất là nối vào hệ thống cũ và kiểm soát quyền.
- AI đang được cấp quyền rộng hơn nhân viên cùng vị trí, và nơi nào cấp quyền rộng thì sự cố nhiều gấp khoảng bốn lần.
- Tiền chi cho AI vượt xa dự toán, và đa số doanh nghiệp chưa đo được AI mang lại bao nhiêu.
- Ở Việt Nam, cứ bốn doanh nghiệp thì một doanh nghiệp đã dùng AI, phần lớn còn đang thử; luật dữ liệu cá nhân mới có hiệu lực từ đầu năm 2026.

## 1. Cách đọc tài liệu này

Mỗi con số ghi rõ ai khảo sát, hỏi ai và năm nào.
Nhiều khảo sát do chính hãng bán sản phẩm đặt hàng, nên con số dùng để thấy chiều hướng, không dùng như số thống kê chính thức.
Các câu trích được kiểm lại bằng [`rd/checks/business-pain.sh`](../checks/business-pain.sh).

Ví dụ trong tài liệu lấy từ danh bạ nhân viên và danh sách công việc của Lab.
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

## 3. Khi AI bắt đầu làm việc thay người

Đây là lúc AI không chỉ trả lời mà còn sửa dữ liệu, ví dụ chuyển task T-12 sang anh Minh hay đổi số điện thoại của một nhân viên.
Các khảo sát năm 2026 gặp nhau ở ba rào cản.

### 3.1. Nối vào hệ thống sẵn có

Anthropic hỏi hơn 500 lãnh đạo kỹ thuật: 46% nói nối với hệ thống sẵn có là trở ngại chính, 42% nói truy cập và chất lượng dữ liệu, 43% nói chi phí triển khai ([Anthropic, The 2026 State of AI Agents](https://claude.com/resources/guides/the-2026-state-of-ai-agents-report/research-insights-part-iii-the-path-forward)).
Trên G2, lời phàn nàn số một về agent cho doanh nghiệp là khó thiết lập, chiếm 25% số lời chê năm 2026 ([G2, AI agent adoption trends 2026](https://learn.g2.com/ai-agent-adoption-trends-enterprises-2026)).

**Kết luận:** nối AI vào phần mềm của công ty là việc khó nhất, không phải chọn mô hình.

### 3.2. AI có nhiều quyền hơn người

Teleport hỏi 205 lãnh đạo hạ tầng: 70% nói AI có nhiều quyền hơn một nhân viên cùng vị trí.
Nơi AI bị cấp quyền thừa có tỷ lệ sự cố 76%, nơi AI chỉ có đúng quyền cần cho việc có tỷ lệ 17% ([Teleport 2026](https://goteleport.com/about/newsroom/press-releases/2026-state-of-ai-in-enterprise-security-report)).
Okta hỏi 306 giám đốc an ninh: 21% tổ chức cho agent dùng tài khoản dùng chung hoặc tài khoản dịch vụ quyền rộng ([Okta, Global CISO Insights 2026](https://okta.com/newsroom/articles/global-ciso-insights-2026)).

Tài khoản dịch vụ quyền rộng chính là tình huống trong [PRD của Lab](../../archive/write-safety/prd-ai-platform.md): Nam không được chuyển task T-12, nhưng AI chạy bằng tài khoản sửa được mọi task nên vẫn làm thay Nam.

**Kết luận:** mượn quyền qua AI không còn là giả định của Lab; khảo sát độc lập cho thấy nó phổ biến và gây sự cố.

### 3.3. Thao tác rủi ro chạy mà không ai duyệt

JumpCloud hỏi 250 lãnh đạo IT ở Mỹ và Anh: 46% để agent tự làm thao tác rủi ro cao, chỉ 18% bắt người duyệt trước ([JumpCloud qua Compare the Cloud](https://www.comparethecloud.net/news/72-of-organisations-report-a-gap-between-what-ai-agents-can-access-and-what-they-can-prove-it-access)).
Nhưng hỏi duyệt mọi lần cũng không hiệu quả.
Anthropic cho biết người dùng bấm đồng ý 97% lời hỏi quyền, và trong một thí nghiệm với 1.053 người, người duyệt chỉ chặn được 13,6% lệnh nguy hiểm được cài vào ([Help Net Security](https://www.helpnetsecurity.com/2026/08/10/anthropic-claude-code-auto-mode/)).
Người dùng doanh nghiệp cũng không muốn AI tự do hoàn toàn: chỉ 7% muốn agent tự chủ hoàn toàn, 60% muốn tự chủ có rào chắn ([G2](https://learn.g2.com/ai-agent-adoption-trends-enterprises-2026)).

**Kết luận:** doanh nghiệp cần duyệt đúng chỗ, tức là chỉ hỏi người khi thao tác thật sự rủi ro, và hỏi đúng người.

### 3.4. Dự án agent bị huỷ

Gartner dự báo hơn 40% dự án agent sẽ bị huỷ trước cuối 2027 vì chi phí tăng, giá trị không rõ hoặc kiểm soát rủi ro không đủ ([Gartner, 2025-06-25](https://gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027)).

**Kết luận:** sản phẩm nào giúp doanh nghiệp kiểm soát rủi ro và chứng minh giá trị của agent là đang giải đúng lý do dự án bị huỷ.

## 4. Việt Nam

AWS đặt hàng Strand Partners hỏi 1.000 lãnh đạo doanh nghiệp: 26% doanh nghiệp Việt Nam đã ứng dụng AI năm 2026, tăng từ 18% năm 2025 ([AI Native Lab đọc lại báo cáo AWS](https://ainativelab.org/blog/doanh-nghiep-viet-nam-ung-dung-ai-2026-so-lieu)).
Trong số đã dùng, 61% vẫn đang tìm hiểu hoặc thử nghiệm, và 46% chưa có cách đáng tin để đo lợi nhuận từ AI.

Khảo sát của 3HORIZONS và CIO Vietnam cho thấy cùng một khoảng cách: 95% người trả lời dùng AI ở mức cá nhân, nhưng chỉ khoảng 7% ghi nhận AI vận hành với mức tự chủ cao ([Dân trí, 2026-10-01](https://dantri.com.vn/cong-nghe/95-doanh-nghiep-viet-dung-ai-nhung-chi-15-ghi-nhan-tang-doanh-thu-20261001145029417.htm)).

Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 có hiệu lực từ 01/01/2026 ([Cổng thông tin Chính phủ](https://chinhphu.vn/?pageid=27160&docid=214590&classid=1&typegroupid=3)).
Với một nền tảng AI, điều này có nghĩa là phải biết dữ liệu nhân viên nào đi tới mô hình nào, ở đâu, và ai đã xem.
Lab chưa có ý kiến luật sư về cách luật áp dụng cho việc gọi mô hình đặt ở nước ngoài, nên tài liệu này không kết luận phần đó.

**Kết luận:** thị trường Việt Nam đang ở đúng chỗ "dùng nhiều nhưng chưa thành hệ thống"; một sản phẩm giúp đi từ dùng lẻ sang dùng có kiểm soát có người cần.

## 5. Điều này có nghĩa gì cho bài toán của Lab

Ba nỗi đau có bằng chứng mạnh nhất đều nằm ở chỗ AI bắt đầu làm việc thay người:

1. Nối AI vào phần mềm sẵn có của công ty.
2. AI dùng quyền rộng hơn người đang nhờ nó.
3. Thao tác rủi ro hoặc chạy không ai duyệt, hoặc hỏi duyệt nhiều tới mức người duyệt bấm cho qua.

Nỗi đau về ngân sách cũng mạnh, nhưng các nhà cung cấp lớn đã bắt đầu làm tính năng hạn mức chi tiêu, xem [khảo sát nền tảng AI cho doanh nghiệp](../research/enterprise-ai-platforms.md).

**Kết luận:** bài toán của Lab nên chọn trong vùng "AI làm thay người trong phần mềm khác mà vẫn đúng quyền và đúng người duyệt"; bài toán đã chọn trong vùng đó nằm ở [bài toán](problem-statement.md).
