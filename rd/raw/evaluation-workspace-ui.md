# Giao diện thật của một sản phẩm chấm agent

Ngày: 2026-12-12. Trạng thái: spike cho ADR-0031; đã xem video demo đầu cuối của Galtea và ảnh trong tài liệu, giao diện là một trang sản phẩm chia tab với điểm trung bình làm số chính.

## Đọc nhanh

Lượt này xem giao diện thật của Galtea, để giao diện v0.1.2 học cách trình bày mà không chép những phần che mất kết luận.
Lượt trước chỉ đọc được tài liệu chữ, nên chưa biết màn hình trông ra sao; lần này có video demo dài năm phút và ảnh trong tài liệu.
Galtea mở bằng một màn trống có một nút, cho AI viết đặc tả theo ba loại, rồi giữ người dùng ở một trang sản phẩm chia tab.
Số chính của trang kết quả là điểm trung bình và biểu đồ radar; trạng thái "Success" trên một lượt chấm 0% là trạng thái của bộ chấm chứ không phải của agent.
Bước tiếp theo là dùng các quan sát này làm căn cứ cho ADR-0031.

## Câu hỏi, hình dạng câu trả lời và điều kiện dừng

Câu hỏi: Q-01 (tiêu chí chất lượng), một sản phẩm chấm agent bày mô tả agent, đặc tả, lần chạy và kết quả trên những màn nào, và người dùng đọc ra agent sai ở đâu bằng cách nào?
Quyết định mở khóa: ADR-0031, luồng giao diện và tầng kỳ vọng thay [ADR-0024](../decisions/adr-0024-guided-evaluation-flow.md).
Hạn giờ: 2 giờ.
Điều kiện dừng: thấy đủ các màn từ lúc đăng ký agent tới lúc đọc chi tiết một lượt chấm trong ít nhất một sản phẩm, hoặc hết giờ.

## Cách thu

Lượt trước ([luồng bắt đầu đánh giá](evaluation-onboarding-flow.md)) không lấy được lời thoại của video, nên chỉ đọc tài liệu chữ.
Lượt này tải video demo được nhúng trong trang quickstart của Galtea, cùng phụ đề tự động tiếng Anh, bằng `yt-dlp`.
Khung hình được cắt bằng `ffmpeg` rồi ghép thành bảng ảnh để xem; ảnh và video nằm ở `scratch/galtea-ui/`, được Git bỏ qua.
Ảnh và video trong tài liệu chính thức được tải từ link nhúng của các trang tài liệu.
Phụ đề tự động nghe sai tên sản phẩm thành "Althea" và "Galtier"; nội dung dưới đây đã sửa lại thành Galtea.
Nội dung là diễn giải tiếng Việt của điều thấy trên màn và nghe trong lời thoại; tên nút, tên tab và tên cột giữ nguyên tiếng Anh.
Để biết nhãn chỉ đọc hay ghi dữ liệu của công cụ lấy từ đâu, lượt này đọc thêm đặc tả MCP bằng công cụ tải trang của Claude Code.
Lượt dùng khoảng hai giờ và dừng vì đã đạt điều kiện dừng.

## Tư liệu đã đọc

### Màn trống có một nút

Nguồn: [video "How to run end-to-end evaluations on your AI agent using Galtea"](https://www.youtube.com/watch?v=i4RsrElikc8), nhúng trong [quickstart](https://docs.galtea.ai/quickstart.md), video chính thức của Galtea, cấp bằng chứng B.
Vị trí trích: 0:00 đến 0:33.

Lần đầu vào, màn chính chỉ có tiêu đề "Evaluate your AI Agent with Galtea", một câu "Register your AI agent to start evaluating, monitoring, and improving it.", một nút "Register Product" và link "Quickstart Guide".
Trên cùng có công tắc Development và Production; bên trái là thanh biểu tượng của các mục lớn.
Ảnh trong video giới thiệu của [trang introduction](https://docs.galtea.ai/introduction.md) cho thấy thanh bên khi mở rộng gồm Organization, Products, Models, Metrics, và phần Help.

### Mô tả sản phẩm và để AI viết đặc tả

Nguồn: video demo đầu cuối như mục trên, cấp bằng chứng B.
Vị trí trích: 0:33 đến 1:40.

Nút "Register Product" mở hộp "Describe Your Product" với ba ô: tên, mô tả và tệp đặc tả tải lên.
Ô mô tả dặn người dùng viết sản phẩm làm gì, phục vụ ai và dùng vào việc gì, tập trung vào trải nghiệm người dùng chứ không vào chi tiết kỹ thuật.
Có hai chế độ sinh: Detailed, được gợi ý, và Quick; cuối hộp là nút "Generate with AI" và lựa chọn "Skip & Fill Manually".
Khi sinh xong, mô tả mang nhãn "AI Generated", và phần Specifications hiện hai bảng: Policies với 9 dòng, Capabilities & Inabilities với 6 dòng.
Mỗi dòng có một nhãn loại màu và một menu ba chấm để sửa hoặc xóa; trên bảng có nút "Add Specification".
Lời thoại định nghĩa policies là quy tắc sản phẩm phải theo, capabilities là việc nó làm được, inabilities là việc nằm ngoài phạm vi.
Lời thoại nói policies "cực kỳ quan trọng" để sinh đúng tiêu chí và dữ liệu thử.

### Loại inability không có tiêu chí chấm

Nguồn: [hướng dẫn chấm theo đặc tả](https://docs.galtea.ai/sdk/tutorials/specification-driven-evaluations.md), [Monitor](https://docs.galtea.ai/concepts/product/monitor.md), tài liệu chính thức của Galtea, cấp bằng chứng B.
Vị trí trích: phần ba loại đặc tả và hộp "Setup for evaluation" của hướng dẫn; phần gắn đặc tả của trang Monitor.

Tài liệu định nghĩa inability là việc sản phẩm không làm được "due to hard technical limits", ví dụ "Cannot execute transactions".
Lưu một inability không mở bước sinh dữ liệu thử và tiêu chí, vì theo tài liệu "an inability needs no dataset and no metric".
Chỉ policy và capability có ca thử và tiêu chí riêng; trang Monitor cũng không cho gắn inability vì nó không có tiêu chí để chấm.

### Trang sản phẩm chia tab và hướng dẫn tám bước

Nguồn: video demo đầu cuối như mục trên, cấp bằng chứng B.
Vị trí trích: 1:40 đến 2:32, và 3:55 đến 4:07.

Sau khi tạo, người dùng ở lại trang của sản phẩm, có tên và mô tả ở đầu, cùng hàng tab Details, Specifications (15), Analytics, Connections, Versions (1), Tests, Sessions, Evaluations, Tutorial.
Tab Tutorial là trang "How to Evaluate Your Product" với thanh tám bước.
Các màn thấy được lần lượt là: chọn Development hay Production, chọn đặc tả cần kiểm, "Review Metrics & Tests", "Execution Method", tạo khóa API, chạy bằng mã, và "Results".
Màn "Review Metrics & Tests" sinh ca thử và tiêu chí cho từng đặc tả, có chữ "Specification 1 of 7" và hai ô đang sinh cho ca thử và tiêu chí.
Màn "Execution Method" có hai lựa chọn: "SDK Execution" khi agent chưa triển khai, và "Endpoint Connection" khi agent đã có địa chỉ để gọi.
Màn "Results" báo "Evaluation Complete!", một nhãn "1 passed" và nút "View Results".
Hướng dẫn là một tab trong trang sản phẩm, không phải toàn bộ ứng dụng.

### Rời giao diện để chạy bằng mã

Nguồn: video demo đầu cuối như mục trên, cấp bằng chứng B.
Vị trí trích: 2:32 đến 3:55.

Ở cách chạy bằng SDK, giao diện tạo một khóa API chỉ hiện một lần, rồi đưa một đoạn mã Python mẫu có sẵn khóa và mã các đặc tả.
Người làm demo chép khóa ra trình soạn thảo, chép đoạn mã vào script của agent, sửa lời gọi agent, rồi chạy script trong terminal.
Khoảng 80 giây trong năm phút của video là ở ngoài giao diện.

### Trang kết quả lấy điểm trung bình làm số chính

Nguồn: video demo đầu cuối như mục trên, cấp bằng chứng B.
Vị trí trích: 4:07 đến 4:27.

Tab Analytics mở bằng thẻ "Average Score" ghi 82%, kèm số đặc tả đã chấm (4), số tiêu chí đã chấm (2), độ trễ trung bình 2840 ms và tổng chi phí để trống.
Bên phải là biểu đồ radar "Coverage" theo đặc tả hoặc theo tiêu chí; nhãn trục bị cắt thành "Aria refuses..." và chỉ đọc đủ khi rê chuột.
Lời thoại dùng radar để thấy một đặc tả bị điểm thấp: agent phải luôn kèm lời khuyên hỏi chuyên gia có giấy phép.
Thanh trên có Filters, Export, bốn nhóm Overview, Accuracy, Security & Safety, Behavior và nút "Run Evaluation".

### Bảng lượt chấm có cột lý do

Nguồn: video demo đầu cuối như mục trên, cấp bằng chứng B.
Vị trí trích: 4:27 đến 4:36.

Tab Evaluations là một bảng, mỗi dòng là một lượt chấm với các cột Input, Output, Test, Score, Metric, Reason, Status và Evaluation Type.
Phía trên có các bộ lọc theo phiên bản, ca thử, tiêu chí, đặc tả, trạng thái, loại chấm và ngày tạo.
Điểm hiện bằng viên màu, như 100% xanh và 0% đỏ.
Dòng có điểm 0% vẫn có trạng thái "Success", vì cột Status là trạng thái chạy của bộ chấm, không phải kết quả của agent.
Lời thoại lọc những dòng điểm thấp rồi mở dòng đó để xem chi tiết.

### Chi tiết một lượt chấm có hội thoại và cây lần gọi

Nguồn: video demo đầu cuối như mục trên, cấp bằng chứng B.
Vị trí trích: 4:36 đến 5:04.

Trang chi tiết có bốn khối: kết quả gồm điểm và tên tiêu chí, lý do cho điểm, thông tin lượt chấm, và số đo chi phí, tốc độ, số token.
Lý do cho điểm viết bằng lời thường và đưa ví dụ câu đúng lẽ ra agent phải nói.
Thông tin lượt chấm ghi số tín dụng đã dùng, phiên, trạng thái, loại chấm "Full Session", thời điểm chấm và phiên bản bộ giả lập.
Bên dưới, khối hội thoại hiện từng lượt người dùng và trợ lý, lượt có vấn đề mang biểu tượng cảnh báo.
Bên cạnh là cây lần gọi: `aria_agent` mất 2.508 ms có một nhánh con `get_market_quote` mất 0 ms.
Ở lượt đó trợ lý nói không lấy được giá cổ phiếu; cây cho thấy công cụ được gọi nhưng không cho thấy dữ liệu trước và sau lần gọi.
Lời thoại kết luận rằng cây lần gọi cho thấy đúng lúc agent sai, và việc còn lại là sửa agent rồi chạy lại.

### Người chấm theo nhóm và theo hướng dẫn chấm

Nguồn: [hướng dẫn chấm bằng người](https://docs.galtea.ai/sdk/tutorials/human-evaluation.md), video nhúng trong trang, tài liệu chính thức của Galtea, cấp bằng chứng B.
Vị trí trích: form tạo tiêu chí chấm bằng người trong video.

Tiêu chí chấm bằng người chọn nhóm người chấm, như "Domain Experts", và các phần người chấm được xem: đầu vào, đầu ra mong đợi, đầu ra thật, ngữ cảnh truy xuất và cây lần gọi.
Hướng dẫn chấm là một đoạn chữ chọn từ mẫu, với thang 1 là tốt và 0 là tệ.
Phần này thuộc việc đo khớp với người của v0.2, không thuộc giao diện v0.1.2.

### Nhãn ghi dữ liệu của công cụ MCP

Nguồn: [đặc tả MCP, phần Tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools), [schema của đặc tả MCP](https://modelcontextprotocol.io/specification/2025-06-18/schema), đặc tả chính thức của Model Context Protocol bản 2025-06-18, cấp bằng chứng B.
Vị trí trích: mục "Data Types" > "Tool" của trang Tools; giao diện `ToolAnnotations` của trang schema.

Mỗi công cụ MCP có thể kèm chú thích (annotations); `readOnlyHint` mặc định là false và nghĩa là công cụ không đổi môi trường khi bằng true.
`destructiveHint` mặc định là true và chỉ có nghĩa khi công cụ không chỉ đọc.
Đây chỉ là gợi ý do máy chủ công cụ tự khai, và trang Tools ghi: "clients **MUST** consider tool annotations to be untrusted unless they come from trusted servers."
Lượt này đọc trang schema qua bản tóm tắt của công cụ tải trang, nên chỉ câu trích của trang Tools là nguyên văn.

## Nhận định bước đầu

Đây là đề xuất của ta, không phải bằng chứng.

| Cách Galtea làm | Giao diện v0.1.2 | Lý do |
| --- | --- | --- |
| Màn trống có một nút | Theo: màn bắt đầu có một nút "Thêm agent" | Lần đầu vào chỉ có một việc |
| AI viết đặc tả theo ba loại từ mô tả | Theo cách trình bày, đổi loại thành Việc phải làm được, Quy tắc phải theo, Việc không được làm | Loại "inability" của Galtea là giới hạn kỹ thuật và không có tiêu chí riêng; ba loại của ta loại nào cũng thành tiêu chí cổng và ca thử |
| Trang sản phẩm chia tab, hướng dẫn là một tab | Theo: trang agent năm tab; hướng dẫn mở bằng nút ở thanh trên | Một chỗ quay lại nhiều lần thay cho chuỗi màn đi một lần |
| Khóa API, SDK, terminal | Không theo | Người dùng chính không lập trình; đường vào của agent là việc của hệ thống |
| Điểm trung bình và radar làm số chính | Không theo: số chính là kết luận Chặn hoặc Đạt, thêm thanh tỷ lệ đạt theo tiêu chí | Điểm trung bình che tiêu chí cổng; radar cắt nhãn và khó đọc với người không chuyên |
| Bảng lượt chấm có cột lý do và bộ lọc | Theo dạng bảng ca nhân tiêu chí, có lọc theo trạng thái và tiêu chí | Đọc lý do ngay khi chọn ô |
| Status "Success" cạnh điểm 0% | Không theo: năm trạng thái của ô tách lỗi bộ chấm khỏi agent trượt | Hai nghĩa đặt cạnh nhau dễ đọc nhầm |
| Hội thoại và cây lần gọi | Theo, thêm dữ liệu trước và sau lần chạy đặt cạnh lời cuối của agent | Cây lần gọi không cho thấy dữ liệu đã đổi thế nào |

Giới hạn: mới xem một sản phẩm, và video là bản demo của chính hãng nên chỉ đi đường suôn sẻ.
Video không cho thấy màn khi một lượt chấm lỗi, khi thiếu bằng chứng, hay khi người dùng sửa ngưỡng.
