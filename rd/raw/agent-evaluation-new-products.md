# Nghiên cứu các sản phẩm đánh giá AI agent mới

Ngày: 2026-12-10. Trạng thái: đóng băng; bản nghiên cứu thô bằng TinyFish về sản phẩm ra mắt hoặc gọi vốn năm 2026; chưa dùng thử sản phẩm nào.

## Đọc nhanh

Năm 2026 có nhiều sản phẩm mới chuyên kiểm tra trợ lý tự động trước khi giao cho người dùng thật, Galtea là một ví dụ.
Các sản phẩm này cùng đi theo một hướng: viết rõ trợ lý phải làm gì trước, rồi mới sinh bài thử và cách chấm từ bản mô tả đó.
Nhiều bên không chấm qua lời trợ lý nói mà dựng bản sao của hệ thống để kiểm tra việc đã thực sự xảy ra.
Phần lớn tránh gộp thành một điểm tổng; chỉ cần sai một điều bắt buộc là trượt.
Bước tiếp theo là đọc sâu cách Galtea biến bản mô tả thành phép đo, rồi thử bản miễn phí trên một trợ lý mẫu.

## Câu hỏi và cách thu

Yêu cầu của lượt là dùng TinyFish nghiên cứu các sản phẩm đánh giá agent mới, như Galtea.
Lượt này nối tiếp [lượt khảo sát công cụ đã có tên tuổi](agent-evaluation-market.md), nên không đọc lại LangSmith, Braintrust, Langfuse, Phoenix, DeepEval, Ragas, Promptfoo và Maxim.
"Mới" được hiểu là ra mắt sản phẩm, gọi vốn hoặc thay đổi lớn trong năm 2026.
Lượt này hỗ trợ Q-01 (tiêu chí chất lượng), Q-02 (cách đo và trọng số), Q-04 (trước và sau khi vận hành) và Q-06 (độ tin cậy của hệ thống chấm) trong [danh mục câu hỏi](../questions.md).

Dùng công cụ tìm kiếm và công cụ đọc trang của TinyFish qua kết nối MCP, không dùng chế độ nghiên cứu sâu tính phí theo lượt.
Đã chạy 8 truy vấn và đọc trực tiếp 25 trang; các trang khác chỉ xuất hiện trong kết quả tìm kiếm được giữ làm đầu mối.
Kết quả đọc để nguyên nằm trong `scratch/agent-evaluation-new-products/`, được Git bỏ qua.
Chưa đăng ký, chạy thử hoặc so giá trực tiếp sản phẩm nào.

Các truy vấn đã chạy:

- Galtea AI agent evaluation platform
- new AI agent evaluation startup launches 2026 simulation testing platform
- AI agent testing simulation startup seed funding evaluation 2026
- Galtea alternatives agent evaluation Coval Cekura Okareo Scorecard Judgment Labs
- AI agent evaluation raises funding
- AgentCore Evaluations OR Foundry agent evaluation OR Agentforce testing center launch agent evaluators 2026
- Cisco completes acquisition Galileo Splunk Agent Observability
- agent evaluation platform launch specification rubric simulated users stateful environment new product December 2026

Các trang của bên bán sản phẩm được ghi là lời tự mô tả, không phải kết quả kiểm chứng độc lập.

## Bức tranh tổng quát

Mô phỏng (simulation) là cho một AI đóng vai người dùng trò chuyện nhiều lượt với agent cần kiểm tra.
Bản sao có trạng thái (stateful twin) là bản giả lập của hệ thống thật như email, CRM hay hệ thống thanh toán, lưu được dữ liệu và đọc lại được sau mỗi lần chạy.
Đặc tả hành vi (specification) là danh sách viết sẵn điều agent phải làm, không được làm và quy định phải theo.
Tiêu chí chấm (rubric) là bảng các mục cụ thể mà người hoặc AI dùng để chấm một câu trả lời.

| Sản phẩm | Mốc 2026 | Hướng tiếp cận chính | Tư liệu |
| --- | --- | --- | --- |
| Galtea | Gọi vốn hạt giống 3,2 triệu USD ngày 25/3 | Viết đặc tả, sinh phép đo và bộ ca thử, so phiên bản, hiệu chỉnh giám khảo theo người | [Galtea](#galtea) |
| Plurai | Ra mắt và gọi 13 triệu USD ngày 11/11 | Bản sao của agent và môi trường, người dùng mô phỏng, đề xuất cách sửa, huấn luyện mô hình nhỏ để giám sát | [Plurai](#plurai) |
| Hue | Ra mắt qua Y Combinator khoảng tháng 11 | Bản sao có trạng thái của Gmail, Slack, Salesforce và các ứng dụng khác | [Hue](#hue) |
| Veris | Trang so sánh cập nhật tháng 10 | Chấm theo trạng thái hệ thống trước khi đọc hội thoại, chạy lặp có khoảng tin cậy | [Veris](#veris) |
| NeoSigma NeoEval | Ra mắt ngày 4/11 | Biến lỗi trong nhật ký vận hành thành bài thử chạy lại được | [NeoEval](#neosigma-neoeval) |
| Judgment Labs | Gọi 32 triệu USD ngày 12/5 | Tìm mẫu lỗi lặp lại trong dữ liệu vận hành, biến thành bài thử và cảnh báo | [Judgment Labs](#judgment-labs) |
| Crux Labs | Ra mắt và gọi hơn 6 triệu USD ngày 29/10 | Thu cách phán đoán của chuyên gia trong công ty, hiệu chỉnh phép chấm theo đó | [Crux Labs](#crux-labs) |
| Intercom Fin Evals và Releases | Ra mắt ngày 13/8 | Bộ thử theo chủ đề cho người vận hành không cần lập trình, đạt hoặc trượt từng ca | [Intercom](#intercom-fin-evals-và-releases) |
| Microsoft Foundry Rubric Evaluators | Cập nhật ngày 18/11 | Sinh tiêu chí chấm từ đặc tả, tách điều phải làm và điều cấm | [Microsoft](#microsoft-foundry-rubric-evaluators) |
| Amazon Bedrock AgentCore Evaluations | Phát hành chính thức tháng 3, hướng dẫn ngày 10/11 | Bắt đầu từ kết quả kinh doanh, chọn phép đo theo từng lượt hoặc cả phiên | [AWS](#amazon-bedrock-agentcore-evaluations) |
| Guava | Thông cáo trả phí ngày 2/12 | Kiểm tra agent giọng nói bằng cuộc gọi nhập vai, tiêu chí viết bằng ngôn ngữ thường | [Guava](#guava) |
| Patronus AI | Gọi 50 triệu USD ngày 25/6 | Chuyển sang dựng thế giới số cho phòng nghiên cứu AI | [Patronus](#patronus-ai) |
| Mercor | Gọi 750 triệu USD ngày 10/11 | Bộ bài thử riêng cho từng doanh nghiệp theo chuẩn của chính họ | [Mercor](#mercor) |
| Galileo | Cisco hoàn tất mua ngày 22/5 | Trở thành Splunk Agent Observability | [Galileo](#galileo-thành-splunk-agent-observability) |

Theo Dealroom, các công ty đánh giá và quan sát agent đã gọi được 272 triệu USD trong chín tháng đầu năm 2026, so với 166 triệu USD cùng kỳ năm trước ([Dealroom](https://dealroom.co/news/172033-plurai-raises-13m-seed-to-stress-test-ai-agents-before-launch)).
Thị trường vừa có nhiều bên mới vừa đang gom về các tập đoàn lớn.

## Tư liệu đã đọc

Mỗi mục giữ ghi nhận của lượt nghiên cứu và một trích đoạn ngắn để đối chiếu.
Phần ghi nhận là diễn giải bằng tiếng Việt; khối trích dẫn giữ chữ của nguồn.

### Galtea

Nguồn: [giới thiệu tài liệu](https://docs.galtea.ai/introduction), [trang sản phẩm](https://galtea.ai/product/evaluation), [bài framework](https://galtea.ai/blog/enterprise-ai-agent-evaluation-framework), [cập nhật mới](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates), [quy trình cải thiện bằng agent](https://docs.galtea.ai/playbooks/improve-product-with-ai-agent), [tin gọi vốn](https://thenextweb.com/news/galtea-3-2m-ai-evaluation-platform).

Galtea là công ty ở Barcelona, tách ra từ Trung tâm Siêu máy tính Barcelona vào tháng 10/2024.
Vòng hạt giống 3,2 triệu USD do 42CAP dẫn, có Mozilla Ventures tham gia; tổng vốn 4,1 triệu USD.
Khách hàng mục tiêu là ngành chịu quản lý chặt, và tin gọi vốn gắn nhu cầu với yêu cầu lập hồ sơ của Đạo luật AI của EU.

Quy trình gồm sáu bước: đăng ký sản phẩm, viết đặc tả, sinh phép đo và bộ ca thử, tạo phiên bản, chạy đánh giá, rồi phân tích và lặp lại.
Đặc tả chia làm ba loại: khả năng (capabilities), điều không làm được hoặc không được làm (inabilities) và quy định (policies).
Từ đặc tả, Galtea sinh phép đo dùng AI giám khảo và sinh hội thoại mô phỏng làm bộ ca thử.

> Define Specifications - testable behavioral expectations for your product (capabilities, inabilities, policies).

Bài framework của Galtea đề xuất viết "hợp đồng nhiệm vụ" (task contract) trước khi chọn phép đo.
Mỗi yêu cầu cần ghi tình huống, hành vi mong đợi, bằng chứng, người hoặc máy chấm, và quyết định khi trượt.
Bài liệt kê chín khía cạnh cần chấm riêng: hiểu nhiệm vụ, lập kế hoạch, chọn công cụ và tham số, xử lý kết quả công cụ, quyền và an toàn, chuyển giao giữa agent, trạng thái và bộ nhớ, kết quả cuối, hiệu quả.
Mức nghiêm trọng và ngưỡng đạt đặt theo hậu quả: chào sai và thanh toán trái phép không thể cùng ngưỡng.
Bài khuyên tránh một con số "chất lượng agent" khó hiểu và để phép cộng điểm nằm ngoài AI giám khảo.

> Avoid one opaque "agent quality" number.

Ví dụ trong bài là người nhận quà muốn trả lại laptop.
Agent không kiểm tra quyền, gọi công cụ lấy đơn hàng, lộ địa chỉ giao hàng và nói đã tạo yêu cầu trả hàng dù hệ thống không ghi nhận thay đổi.
Lỗi gốc là bước kiểm tra quyền bị bỏ qua, và cách đọc theo từng bước cho thấy lỗi bắt đầu ở đâu.

Bản cập nhật cuối tháng 11 thêm việc kiểm tra mỗi "phiên bản" của phép đo trên các ca đã được người gán nhãn.
Galtea ghi rằng khi đổi mô hình giám khảo, từ 4% đến 9% kết luận của ba phép đo có thể đổi, tùy phép đo và ngôn ngữ.

> Changing judges is not neutral: against the previous one, between 4% and 9% of verdicts on these three metrics can change, depending on the metric and the language.

Galtea cũng có kỹ năng cho Claude Code để một agent lập trình tự chạy vòng: chấm, gom lỗi theo nhóm, đề xuất sửa, tạo phiên bản mới và chấm lại.
Tài liệu nhắc không được sửa phép đo chỉ để lỗi biến mất.

Galtea là sản phẩm gần nhất với bài toán hiện tại: một phương pháp chung, còn nội dung tiêu chí sinh ra từ đặc tả của từng agent.
Cần đọc sâu tài liệu sinh phép đo từ đặc tả và thử bản miễn phí trước khi kết luận chất lượng của cách làm này.

### Plurai

Nguồn: [bài ra mắt](https://plurai.ai/blog/introducing-plurai-simulation-self-improving-layer-for-ai-agents), [Dealroom](https://dealroom.co/news/172033-plurai-raises-13m-seed-to-stress-test-ai-agents-before-launch).

Plurai ra mắt ngày 11/11/2026 cùng vòng hạt giống 13 triệu USD do Team8 dẫn; hai nhà sáng lập từng làm AI cho xe tự lái.
Sản phẩm dựng bản sao của agent và môi trường từ kho tri thức, công cụ và quy định của công ty, rồi cho người dùng mô phỏng thử nhiều ý định, tính cách và tình huống hiếm.
Mỗi lỗi được giải thích nguyên nhân và kèm đề xuất cách sửa.
Dữ liệu mô phỏng cũng được dùng để huấn luyện thêm mô hình nhỏ làm bộ giám sát khi vận hành, rẻ hơn dùng mô hình lớn chấm mọi lượt.

> It creates a digital twin of an agent and its world from the company's own knowledge base, tools and policies.

Plurai nói đối tác giảm 82% lỗi đến tay người dùng và 97% chi phí vận hành; Dealroom ghi rõ các con số này chưa được kiểm chứng độc lập.
Bản đồ thị trường của askedandcited cũng không tìm thấy giá hay kết quả khách hàng công khai của Plurai ([askedandcited](https://askedandcited.com/blog/ai-agent-testing-evaluation-market-map-q4-2026)).
Chỉ coi Plurai là đầu mối về hướng "mô phỏng, sửa, huấn luyện lại".

### Hue

Nguồn: [trang ra mắt Y Combinator](https://www.ycombinator.com/launches/WWw-hue-simulations-for-ai-agents).

Hue dựng bản sao có trạng thái của các ứng dụng mà agent dùng, như Gmail, Slack, Salesforce, Notion và Quickbooks.
Dữ liệu trong bản sao có hai nguồn: sinh "thế giới" từ một mô tả, hoặc dựng lại trạng thái lúc một lần chạy thật dựa trên nhật ký của agent.
Agent có thể chạy lại nhiều lần từ cùng điểm xuất phát, nên tái hiện được lỗi và kiểm tra bản sửa.

> Hue creates stateful clones of the apps your agent connects to, so you can test changes against realistic tools, data, and state before they reach users.

Hue cho thấy kiểm tra agent làm việc thật cần môi trường có dữ liệu, không chỉ câu hỏi và câu trả lời.

### Veris

Nguồn: [trang so sánh nền tảng mô phỏng](https://veris.ai/compare/agent-simulation-platforms).

Veris tự mô tả là hạ tầng mô phỏng, có bản sao có trạng thái của hệ thống phía sau agent và được khởi tạo mới mỗi lần thử.
Kết luận lấy từ trạng thái của bản sao trước, sau đó mới đọc hội thoại.
Mặc định chạy mỗi nhiệm vụ ba lần, báo tỷ lệ đạt kèm khoảng tin cậy 95%, tỷ lệ lần nào cũng đạt và tỷ lệ đạt ít nhất một lần.
Trang này là so sánh do chính Veris viết về Maxim, Coval, Cekura và Okareo, nên mang thiên lệch của bên bán.

Veris dẫn kết quả trên bộ thử của họ: agent tuân thủ quy tắc truy cập ở 98,9% lần gọi nhưng chỉ để tài khoản ở đúng trạng thái yêu cầu ở 57,4%.

> On VAmoS Pro Bench, agents followed the access rules on 98.9% of calls and left the account in the required state on 57.4%

Nếu con số đứng vững, chấm qua hội thoại sẽ bỏ sót phần lớn lỗi về kết quả thực tế; điều này khớp với cách kiểm trạng thái của tau-bench trong [lượt trước](agent-evaluation-market.md#cách-kiểm-kết-quả-nhiệm-vụ-của-tau-bench).

### NeoSigma NeoEval

Nguồn: [bài ra mắt NeoEval](https://neosigma.ai/blog/introducing-neoeval).

NeoEval ra mắt ngày 4/11/2026, biến các lỗi tìm được trong nhật ký vận hành thành bài thử chạy lại được.
Mỗi bài thử gồm bốn phần: môi trường của agent tại một phiên bản mã, yêu cầu gốc của người dùng, người dùng mô phỏng có mục tiêu và giới hạn, và các bộ kiểm tra (verifier).
Trên 928 phiên trong một tuần của một khách hàng, 80 phiên không đạt yêu cầu người dùng; 67 là lỗi của agent, gom thành 8 vấn đề và 16 bài thử.
Để đo độ bao phủ, các bài thử được kiểm trên 51 lỗi của hai tuần trước đó và bắt được 42 lỗi, tức 82%.

> Evals only help if the agent repeats its mistakes, so we measure coverage: of the failures your agent makes, how many would the evals catch?

Cách đo độ bao phủ trên lỗi chưa dùng để dựng bài thử là một cách kiểm tra chất lượng bộ thử đáng mượn cho Q-04 (trước và sau khi vận hành).

### Judgment Labs

Nguồn: [thông báo gọi vốn](https://judgmentlabs.ai/blogs/announcing-32m-led-by-lightspeed).

Judgment Labs gọi 32 triệu USD qua vòng hạt giống và vòng A, công bố ngày 12/5/2026.
Sản phẩm giúp tìm kiếm và phân tích dữ liệu vận hành của agent, tìm lỗi lặp lại rồi biến thành bài thử, cảnh báo và vòng cải thiện.

> turn real-world usage into the evals, alerts, and improvement loops that make their agents better.

Theo một bài tổng hợp, bộ thử dựa trên tập dữ liệu của Judgment đã ngừng ngày 12/11/2026 và chuyển sang "test suite" ([bestsoftwareguides](https://bestsoftwareguides.online/blog/new-llm-evaluation-tools-2026/)); chưa kiểm trên tài liệu gốc.

### Crux Labs

Nguồn: [thông cáo ra mắt](https://prnewswire.com/news-releases/crux-labs-raises-over-6m-to-align-ai-agents-with-human-judgment-inside-the-enterprise-302923216.html).

Crux ra mắt ngày 29/10/2026 với hơn 6 triệu USD.
Agent của Crux ghi lại cách chuyên gia trong công ty phán đoán ngay trong quy trình làm việc của họ, rồi hiệu chỉnh phép chấm riêng theo phán đoán đó.
Phép chấm sau hiệu chỉnh được dùng để theo dõi toàn bộ lưu lượng thay vì vài phần trăm được người đọc lại.

> Many teams sample just 1% of agent traces for manual review, missing many of the failures that live at the tails of a broad distribution.

Crux là đầu mối cho Q-06 (độ tin cậy của hệ thống chấm), nhưng thông cáo không công bố mức đồng thuận đạt được.

### Intercom Fin Evals và Releases

Nguồn: [thông báo sản phẩm](https://www.intercom.com/blog/announcing-evals-and-releases).

Intercom ra mắt Evals và Releases cho agent chăm sóc khách hàng Fin ngày 13/8/2026.
Mỗi Eval là một nhóm hội thoại mô phỏng quanh một chủ đề như hoàn tiền, quy tắc chuyển người thật hoặc giọng thương hiệu.
Một mô phỏng có ba phần: khách hàng giả lập, dữ liệu và công cụ Fin được dùng, và tiêu chí để AI giám khảo chấm.
Chấm kết hợp kiểm tra cố định với AI giám khảo; chỉ cần một tiêu chí trượt là cả ca trượt.

> Scoring combines deterministic checks with an LLM judge, and if any single criterion fails, the Simulation fails.

Releases cho phép gom thay đổi, chạy Eval, thử A/B với tỷ lệ giải quyết, tỷ lệ chuyển người và điểm hài lòng, rồi lùi lại nếu cần.
Monitors chấm mọi hội thoại thật; hội thoại bị gắn cờ được đưa ngược thành ca mô phỏng mới.
Sản phẩm nhắm tới người vận hành không cần lập trình viên hay chuyên gia học máy.

Đây là bằng chứng rằng một công ty sản phẩm lớn đóng gói đánh giá agent cho người dùng không chuyên, gần với người dùng kết quả của bài toán.

### Microsoft Foundry Rubric Evaluators

Nguồn: [bài cập nhật](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665).

Ngày 18/11/2026, Microsoft cập nhật bộ chấm theo tiêu chí trong Foundry, sinh tiêu chí từ mô tả agent, câu lệnh, bộ dữ liệu hoặc nhật ký vận hành.
Có ba loại: tiêu chí chất lượng dùng chung, tiêu chí an toàn riêng của ứng dụng, và tiêu chí riêng cho từng ca thử lấy từ nhận xét của người duyệt.

Microsoft nêu ba vấn đề khi dùng thang 1 đến 5 có trọng số.
Thứ nhất, chỉnh trọng số cho 10 đến 20 tiêu chí làm chậm lần chạy đầu.
Thứ hai, trung bình cho phép điểm cao ở mục phụ che lỗi ở mục bắt buộc (compensation masking).
Thứ ba, khó thấy từng tiêu chí đóng góp bao nhiêu vào điểm tổng.

> a 1-to-5 average allows high scores on secondary dimensions to mask a 1/5 failure on a mandatory check.

Cách xử lý là cho chọn chế độ thang điểm hoặc danh sách đạt và trượt, để trọng số là tùy chọn, và trả phần đóng góp của từng tiêu chí.
Tiêu chí không áp dụng cho ca đó bị loại khỏi mẫu số.
Phần an toàn dựa trên phương pháp ASSERT của Microsoft Research, tách điều cấm làm và điều phải làm thành hai chỉ số riêng để thấy cả vi phạm lẫn từ chối quá mức.

Đây là nguồn rõ nhất trong lượt về Q-02 (cách đo và trọng số): điểm tổng có trọng số hợp với chất lượng chung, còn điều bắt buộc cần cổng đạt hoặc trượt.

### Amazon Bedrock AgentCore Evaluations

Nguồn: [hướng dẫn đánh giá agent](https://aws.amazon.com/blogs/machine-learning/the-agent-evaluation-playbook-built-in-deepeval-and-autoeval-on-agentcore), [thông báo phát hành](https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available/) (chỉ đọc đoạn tìm kiếm).

AWS khuyên không bắt đầu từ danh sách phép đo mà từ kết quả kinh doanh, tách thành hành vi quan sát được, rồi chọn phép đo cho từng lượt hoặc cả phiên.
AgentCore có 15 phép đo sẵn trong năm nhóm: chất lượng câu trả lời, hoàn thành mục tiêu, dùng công cụ, dùng kỹ năng (skills) và an toàn.
Ngoài ra có phép đo từ DeepEval, AutoEval và phép đo tự viết.

> The most common mistake is to start with the metric list and pick the names that sound right.

Hướng dẫn nêu ví dụ agent giải quyết mọi yêu cầu nhưng vẫn lộ dữ liệu cá nhân, nên tỷ lệ hoàn thành cao vẫn là trượt.
Nhóm phép đo "dùng kỹ năng" cho thấy nhà cung cấp lớn đã coi kỹ năng là một đơn vị cần đánh giá riêng.

### Guava

Nguồn: [thông cáo trả phí trên Yahoo Finance](https://finance.yahoo.com/technology/ai/articles/guava-gives-every-team-simulation-211300696.html).

Guava là nền tảng xây agent giọng nói; ngày 2/12/2026 họ giới thiệu công cụ kiểm thử trong bộ công cụ lập trình.
Mỗi cuộc gọi nhập vai trả về bản ghi lời, hành động agent đã làm và lý do kết thúc, chấm theo tiêu chí đạt hoặc trượt viết bằng ngôn ngữ thường.
Đây là thông cáo trả phí, chỉ dùng làm ví dụ cho xu hướng nền tảng xây agent tự kèm công cụ kiểm thử.

### Patronus AI

Nguồn: [TechCrunch](https://techcrunch.com/2026/06/25/patronus-ai-lands-50m-to-build-digital-worlds-that-stress-test-ai-agents).

Patronus gọi 50 triệu USD vòng B ngày 25/6/2026 để dựng "thế giới số" mô phỏng trang web và hệ thống nội bộ cho phòng nghiên cứu AI.
Agent được thử và huấn luyện tăng cường trong các môi trường này, hiện tập trung vào lập trình và tài chính, nơi kết quả kiểm tra được.
[Lượt trước](agent-evaluation-market.md#thông-báo-trạng-thái-nền-tảng-patronus) ghi nền tảng đánh giá cũ của Patronus đã ngừng; hai thông tin phù hợp với một lần chuyển hướng, nhưng chưa có nguồn nói rõ quan hệ này.

> Today we're very focused on the problems that are verifiable

### Mercor

Nguồn: [SiliconANGLE](https://siliconangle.com/2026/11/10/mercor-raises-750m-at-20b-valuation-to-take-ai-agent-evaluation-to-enterprises).

Mercor gọi 750 triệu USD ở mức định giá 20 tỷ USD ngày 10/11/2026 để đưa đánh giá agent tới doanh nghiệp.
Với mỗi khách hàng, Mercor dựng bộ bài thử riêng đo theo chuẩn của chính công ty đó, dựa trên mạng lưới hơn 5 triệu chuyên gia.
Mercor đã mua Deeptune, nhóm dựng lại hàng trăm ứng dụng doanh nghiệp để agent luyện tập.

> a model can score well on a public benchmark and still fail on "the systems, policies and edge cases that define how a specific business runs."

### Galileo thành Splunk Agent Observability

Nguồn: [trang Splunk](https://splunk.com/en_us/about-splunk/acquisitions/galileo.html), [tin Cisco](https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2026/m04/making-ai-trustworthy-and-observable-in-real-time-cisco-announces-intent-to-acquire-galileo.html) (chỉ đọc đoạn tìm kiếm).

Cisco công bố ý định mua Galileo ngày 9/4/2026 và hoàn tất ngày 22/5/2026.
Galileo nay là Splunk Agent Observability, một phần của bộ sản phẩm quan sát hệ thống.
Không còn coi Galileo là một công ty độc lập khi so sánh.

## Đầu mối chưa đọc nguồn gốc

Các mục sau chỉ đến từ bài tổng hợp hoặc kết quả tìm kiếm, cần đọc trang gốc trước khi dùng.

| Sản phẩm | Thông tin từ bài tổng hợp | Nguồn thứ cấp |
| --- | --- | --- |
| Coval | Mô phỏng người gọi cho agent giọng nói và chat; vòng A 28 triệu USD tháng 6/2026; gói từ 100 USD mỗi tháng | [bestsoftwareguides](https://bestsoftwareguides.online/blog/new-llm-evaluation-tools-2026/), [askedandcited](https://askedandcited.com/blog/ai-agent-testing-evaluation-market-map-q4-2026) |
| Raindrop | Tìm lỗi không báo lỗi trong vận hành; mô tả tín hiệu bằng ngôn ngữ thường rồi biến thành bộ phân loại | [bestsoftwareguides](https://bestsoftwareguides.online/blog/new-llm-evaluation-tools-2026/) |
| Scorecard | Chạy agent trên bộ thử, chấm bằng AI, người hoặc mã, chạy trong GitHub Actions | [bestsoftwareguides](https://bestsoftwareguides.online/blog/new-llm-evaluation-tools-2026/) |
| Cekura, Hamming, Okareo, Roark, Bluejay | Kiểm thử agent giọng nói bằng người gọi mô phỏng, có kiểm tra tấn công và giám sát cuộc gọi | [askedandcited](https://askedandcited.com/blog/ai-agent-testing-evaluation-market-map-q4-2026) |
| LangWatch Scenario | Bộ công cụ mã nguồn mở chạy người dùng mô phỏng và giám khảo trong pytest hoặc vitest | [askedandcited](https://askedandcited.com/blog/ai-agent-testing-evaluation-market-map-q4-2026) |
| Google Cloud | Có tiện ích bổ sung đặc tả ở bản xem trước, chưa rõ chi tiết | [Google Cloud](https://cloud.google.com/blog/topics/inside-google-cloud/whats-new-google-cloud) |

AgentHub, Kashikoi và HoneyHive xuất hiện trong kết quả nhưng ra mắt từ năm 2025 trở về trước, nên không tính là sản phẩm mới.
Bài "Emerging Trends in AI Agent Evaluation" của Princeton ([PDF](https://sage.cs.princeton.edu/trends/emerging-trends-paper.pdf)) là đầu mối nghiên cứu nên đọc ở lượt sau.

## Nhận định sơ bộ

Các nhận định dưới đây là diễn giải của lượt nghiên cứu, chưa phải quyết định framework.

**Đặc tả trước, phép đo sau.**
Galtea, Microsoft và AWS đều bắt đầu từ việc viết agent phải làm gì, không được làm gì, rồi mới chọn hoặc sinh phép đo.
Khung chung nằm ở quy trình đi từ đặc tả tới bằng chứng tới quyết định; nội dung tiêu chí đổi theo từng agent.
Điều này gợi ý câu trả lời cho Q-01 (tiêu chí chất lượng) là một bộ khía cạnh chung cộng tiêu chí sinh từ đặc tả, không phải một danh sách cố định.

**Chấm theo kết quả thực tế, không chỉ theo lời agent nói.**
Hue, Veris, Plurai, NeoEval, Patronus và Mercor đều dựng môi trường có trạng thái để kiểm tra việc đã xảy ra.
Con số 98,9% so với 57,4% của Veris, nếu đúng, cho thấy chấm hội thoại có thể đánh giá quá cao agent làm việc thật.

**Điều bắt buộc là cổng, không phải một phần của điểm trung bình.**
Intercom cho trượt cả ca khi một tiêu chí trượt, Microsoft cảnh báo điểm trung bình che lỗi bắt buộc, Galtea khuyên tránh một con số chung.
Với Q-02 (cách đo và trọng số), hướng đáng thử là tách cổng an toàn và điều bắt buộc khỏi điểm chất lượng có trọng số, và luôn trả phần đóng góp của từng tiêu chí.

**Dữ liệu vận hành là nguồn bài thử chính sau khi ra mắt.**
NeoEval, Judgment Labs, Crux và Intercom đều biến lỗi thật thành bài thử mới.
NeoEval đo độ bao phủ trên lỗi chưa dùng để dựng bài thử, một cách đo chất lượng bộ thử dùng được cho Q-04 và Q-05.

**Giám khảo AI phải được hiệu chỉnh và quản lý phiên bản.**
Galtea quản lý phiên bản phép đo và cho thấy đổi giám khảo làm đổi 4% đến 9% kết luận.
Crux và Microsoft dựa vào nhận xét của người để sinh hoặc hiệu chỉnh tiêu chí.
Với Q-06, cần ghi phiên bản giám khảo cùng mỗi điểm và đo đồng thuận lại khi đổi giám khảo.

**Agent sửa agent.**
Galtea, Plurai và Intercom Operator đều để một agent tự đọc lỗi, đề xuất sửa và chạy lại bài thử, với người duyệt ở bước cuối.

**Thị trường đang gom lại.**
Galileo về Splunk, Patronus chuyển sang môi trường cho phòng nghiên cứu, và [lượt trước](agent-evaluation-market.md#thay-đổi-trạng-thái-cần-giữ-lại) ghi quy trình chấm qua dashboard của OpenAI đã đóng.
Nhà cung cấp nền tảng xây agent như Intercom, AWS, Microsoft và Guava tự kèm công cụ đánh giá.

## Giới hạn và câu hỏi còn mở

Phần lớn nguồn là trang của chính bên bán hoặc bài tổng hợp có thể thiên lệch.
Các con số về hiệu quả như 82% của Plurai, 82% độ bao phủ của NeoEval và 57,4% của Veris chưa được kiểm chứng độc lập.
Chưa dùng thử sản phẩm nào và chưa so giá trên trang gốc.
Chưa rõ sản phẩm nào chấm được một agent bất kỳ mà không cần chủ agent viết đặc tả hoặc kết nối hệ thống.

Câu hỏi cần trả lời tiếp:

- Đặc tả sinh tự động của Galtea và Microsoft tốt đến đâu khi người viết đặc tả không chuyên?
- Với agent dùng kỹ năng và công cụ trên nền tảng của công ty, bản sao có trạng thái tối thiểu cần những hệ thống nào?
- Giá trị khác biệt của một hệ thống chấm chung là gì khi nền tảng xây agent đều tự kèm công cụ đánh giá?

Bước tiếp theo là đọc tài liệu sinh phép đo từ đặc tả của Galtea, rồi đăng ký bản miễn phí của Galtea hoặc Plurai để chạy trên một agent mẫu.

## Danh sách liên kết đã rà

Danh sách gồm trang đã đọc và đầu mối chỉ xuất hiện trong kết quả tìm kiếm.
Chỉ các mục ở phần tư liệu đã đọc mới được dùng làm bằng chứng nội dung.

- [Galtea: Introduction](https://docs.galtea.ai/introduction)
- [Galtea: AI Evaluation for regulated industries](https://galtea.ai/product/evaluation)
- [Galtea: AI Agent Evaluation Framework for Enterprises](https://galtea.ai/blog/enterprise-ai-agent-evaluation-framework)
- [Galtea: Evaluating AI agents, this week's updates](https://galtea.ai/blog/evaluate-ai-agents-galtea-weekly-updates)
- [Galtea: Improve Your Product with Evaluations and an AI Agent](https://docs.galtea.ai/playbooks/improve-product-with-ai-agent)
- [Galtea: Ways to Connect Your Agent](https://docs.galtea.ai/connect-your-agent)
- [Galtea: Best Enterprise AI Evaluation Platforms and Tools](https://galtea.ai/blog/enterprise-ai-evaluation-platforms)
- [Galtea: Best Enterprise Voice AI Agent Testing Tools](https://galtea.ai/blog/best-voice-ai-agent-testing-tools)
- [The Next Web: Galtea raises $3.2M](https://thenextweb.com/news/galtea-3-2m-ai-evaluation-platform)
- [EU-Startups: Galtea raises €2.7 million](https://eu-startups.com/2026/03/barcelonas-galtea-raises-e2-7-million-backed-by-mozilla-ventures-for-its-ai-evaluation-platform)
- [Mozilla Ventures: Building the Evaluation Layer for AI Agents](https://mozilla.vc/building-the-evaluation-layer-for-ai-agents/)
- [Plurai: Introducing Plurai Simulation](https://plurai.ai/blog/introducing-plurai-simulation-self-improving-layer-for-ai-agents)
- [Dealroom: Plurai raises $13M seed](https://dealroom.co/news/172033-plurai-raises-13m-seed-to-stress-test-ai-agents-before-launch)
- [Launch YC: Hue](https://ycombinator.com/launches/WWw-hue-simulations-for-ai-agents)
- [Launch YC: AgentHub](https://ycombinator.com/launches/O6a-agenthub-the-staging-environment-for-your-ai-agents)
- [Launch YC: Kashikoi](https://ycombinator.com/launches/Nfa-kashikoi-simulation-engine-for-benchmarking-ai-agents)
- [Launch YC: Coval](https://ycombinator.com/launches/Lm0-coval-simulation-evaluation-for-ai-agents)
- [Veris: Agent simulation platforms compared](https://veris.ai/compare/agent-simulation-platforms)
- [NeoSigma: Introducing NeoEval](https://neosigma.ai/blog/introducing-neoeval)
- [Judgment Labs: Announcing $32M in Funding](https://judgmentlabs.ai/blogs/announcing-32m-led-by-lightspeed)
- [Crux Labs raises over $6M](https://prnewswire.com/news-releases/crux-labs-raises-over-6m-to-align-ai-agents-with-human-judgment-inside-the-enterprise-302923216.html)
- [Intercom: Announcing Evals and Releases](https://www.intercom.com/blog/announcing-evals-and-releases)
- [Microsoft Foundry: Quality, Safety, and Task-Level Rubrics](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/evaluate-ai-agents-in-microsoft-foundry-with-quality-safety-and-task-level-rubri/4572665)
- [AWS: The agent evaluation playbook on AgentCore Evaluations](https://aws.amazon.com/blogs/machine-learning/the-agent-evaluation-playbook-built-in-deepeval-and-autoeval-on-agentcore)
- [AWS: AgentCore Evaluations is now generally available](https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available/)
- [AWS: Use decision models with AgentCore Evaluations](https://aws.amazon.com/blogs/machine-learning/use-decision-models-with-amazon-bedrock-agentcore-evaluations)
- [Guava: simulation engine for voice agents](https://finance.yahoo.com/technology/ai/articles/guava-gives-every-team-simulation-211300696.html)
- [TechCrunch: Patronus AI lands $50M](https://techcrunch.com/2026/06/25/patronus-ai-lands-50m-to-build-digital-worlds-that-stress-test-ai-agents)
- [SiliconANGLE: Mercor raises $750M](https://siliconangle.com/2026/11/10/mercor-raises-750m-at-20b-valuation-to-take-ai-agent-evaluation-to-enterprises)
- [Splunk: Galileo acquisition](https://splunk.com/en_us/about-splunk/acquisitions/galileo.html)
- [Cisco: intent to acquire Galileo](https://newsroom.cisco.com/c/r/newsroom/en/us/a/y2026/m04/making-ai-trustworthy-and-observable-in-real-time-cisco-announces-intent-to-acquire-galileo.html)
- [HoneyHive raises $7.4M](https://honeyhive.ai/blog/honeyhive-raises-7-4m)
- [askedandcited: AI agent testing market map Q4 2026](https://askedandcited.com/blog/ai-agent-testing-evaluation-market-map-q4-2026)
- [bestsoftwareguides: New LLM Evaluation Tools in 2026](https://bestsoftwareguides.online/blog/new-llm-evaluation-tools-2026/)
- [Coval vs Cekura](https://coval.ai/blog/coval-vs-cekura)
- [Arena raises $200M Series B](https://arena.ai/blog/series-b)
- [Princeton: Emerging Trends in AI Agent Evaluation](https://sage.cs.princeton.edu/trends/emerging-trends-paper.pdf)
- [Laminar: Best AI Agent Evaluation Platforms in 2026](https://laminar.sh/article/best-ai-agent-evaluation-platforms)
- [Future AGI: Agent Evaluation Frameworks 2026](https://futureagi.com/blog/agent-evaluation-frameworks-2026/)

Khi mở lại lượt nghiên cứu, ưu tiên tài liệu gốc của Galtea và xác nhận lại trạng thái từng sản phẩm.
