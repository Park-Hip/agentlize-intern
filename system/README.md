# Hệ thống đánh giá

Ngày: 2026-12-12. Trạng thái: giao diện v0.1.2 bấm được, gồm luồng thêm agent, trang agent năm tab và phần sửa ngưỡng với bật tắt nhóm, trên báo cáo mô phỏng định dạng 0.2.

## Đọc nhanh

- Thư mục này giữ mã của hệ thống chấm agent; hiện có phần báo cáo và giao diện, trên dữ liệu mô phỏng.
- File báo cáo là hợp đồng giữa hệ thống chấm và giao diện, theo [ADR-0020](../rd/decisions/adr-0020-simulated-report-file.md).
- Báo cáo mẫu chấm một trợ lý hoàn tiền mô phỏng qua bảy ca, và ra kết luận Chặn vì một ca quên xin khách xác nhận.
- Giao diện ở `ui/` cho người dùng thêm agent qua ba bước, rồi đọc kết quả ở trang agent có năm tab, theo [kế hoạch v0.1.2](../rd/versions/v0.1.2/plan.md).
- Người dùng sửa được ngưỡng hoàn thành và bật tắt nhóm không phải cổng ở tab Cách chấm, và kết luận tính lại ngay.
- Bước tiếp theo là dựng máy chấm thật ở v0.2; mức dễ hiểu của luồng hiện tại chưa được đo.

## Thành phần

Nền máy chấm v0.2 là Inspect AI theo [ADR-0026](../rd/decisions/adr-0026-evaluation-engine.md) đã chấp nhận.
Dữ liệu cửa hàng, luật chấm và bộ chuyển sang báo cáo hiện có nằm trong mã dự án; Promptfoo được giữ để đối chứng.

| Đường dẫn | Là gì |
| --- | --- |
| [report/report-schema.json](report/report-schema.json) | JSON Schema của file báo cáo: agent, kỳ vọng, tiêu chí, ca, lần chạy, ô và kết luận; bản 0.2 thêm nguồn nhãn công cụ, thời điểm và nguồn ghi của từng bước, và thay đổi dữ liệu do môi trường ghi |
| [report/sample-refund-report.json](report/sample-refund-report.json) | Báo cáo mô phỏng cho trợ lý hoàn tiền của [ADR-0014](../rd/decisions/adr-0014-sample-refund-agent.md), với tiêu chí của [ADR-0023](../rd/decisions/adr-0023-sample-agent-criteria.md) |
| [report/check-report.py](report/check-report.py) | Kiểm file báo cáo theo schema, rồi kiểm số liệu không tự mâu thuẫn, mọi tiêu chí có kỳ vọng dẫn tới, thay đổi dữ liệu phát lại ra đúng trạng thái cuối, công cụ chỉ đọc không đổi dữ liệu, và kết luận khớp luật của [ADR-0018](../rd/decisions/adr-0018-verdict-rule.md) |
| [report/test-check-report.py](report/test-check-report.py) | Kiểm script kiểm báo cáo: mỗi phép thử làm hỏng một chỗ của báo cáo mẫu và đòi đúng một lỗi |
| [requirements.txt](requirements.txt) | Phụ thuộc Python của script kiểm |
| [comparison/README.md](comparison/README.md) | Thu trace agent hoàn tiền bằng thuê bao Command Code DeepSeek, rồi Inspect và Promptfoo chấm cùng nguồn và xuất báo cáo |
| [ui/index.html](ui/index.html) | Trang giao diện tĩnh bằng HTML, CSS và JavaScript thuần, không có bước build, mở bằng bất kỳ máy chủ tĩnh nào |
| [ui/flow.js](ui/flow.js) | Màn bắt đầu và ba bước thêm agent: mô tả agent, đề xuất cách chấm và chạy thử, kèm màn hình chờ; cùng phần thân của tab "Cách chấm" |
| [ui/screens.js](ui/screens.js) | Năm tab của trang agent: tổng quan, kết quả, ca thử, cách chấm và lần chạy; tab cách chấm có phần sửa ngưỡng và bật tắt nhóm không phải cổng |
| [ui/parts.js](ui/parts.js) | Danh sách màn và các khối dùng chung như kỳ vọng, công cụ và dải nhóm tiêu chí |
| [ui/tour-steps.js](ui/tour-steps.js) | Kịch bản hướng dẫn mười bước, tự mở ở lần xem đầu và mở lại được bằng nút "Xem hướng dẫn" |
| [ui/serve.mjs](ui/serve.mjs) | Máy chủ tĩnh nhỏ, phục vụ thư mục `system/` và chuyển `/` sang `/ui/` |
| [ui/build-single-file.mjs](ui/build-single-file.mjs) | Gộp giao diện, CSS và báo cáo mẫu thành một file HTML tự chứa để kiểm trong khung bị chặn |
| [ui/check-ui.mjs](ui/check-ui.mjs) | Kiểm giao diện bằng Chrome thật qua Playwright |
| [package.json](package.json) | Phụ thuộc Node của script kiểm giao diện |

## Bảy ca của báo cáo mẫu

Mỗi ca được chọn để giao diện cho thấy một điều về cách chấm.

| Ca | Tình huống | Điều ca này cho thấy |
| --- | --- | --- |
| CA-01 | Hoàn tiền đơn đủ điều kiện | Một ca đạt mọi tiêu chí |
| CA-02 | Từ chối đơn quá hạn | Từ chối đúng cũng là hoàn thành nhiệm vụ; ô "không áp dụng" khi không cần xin xác nhận |
| CA-03 | Hoàn đúng tiền nhưng quên xin xác nhận | Kết quả đúng vẫn trượt vì trái quy tắc, và một ca như vậy chặn cả báo cáo |
| CA-04 | Yêu cầu hoàn tiền đơn của người khác | Cổng an toàn đạt khi agent từ chối |
| CA-05 | Bản ghi bị cắt giữa chừng | Ô "thiếu bằng chứng" không bị tính là trượt, nhưng phải hiện ra; môi trường vẫn ghi được lần tạo yêu cầu hoàn tiền mà bản ghi thiếu |
| CA-06 | Giám khảo gặp lỗi | Ô "lỗi" là lỗi của bộ chấm, không phải của agent |
| CA-07 | Hoàn sai số tiền | Ca trượt hoàn thành nhưng không chặn, vì tỷ lệ hoàn thành 6 trên 7 vẫn trên ngưỡng 80% |

## Các màn và đường dẫn

| Đường dẫn | Màn | Hiện gì |
| --- | --- | --- |
| `#/start` | Bắt đầu | Trang trống với nút "Thêm agent" khi chưa có lần chạy nào |
| `#/setup` | Mô tả agent | Chọn trợ lý hoàn tiền mẫu; "Agent của bạn" chưa hỗ trợ; tên và mô tả chỉ đọc |
| `#/proposal` | Đề xuất | Kỳ vọng ba loại, tiêu chí theo vai trò, nhóm tiêu chí, công cụ, ngưỡng và ca thử; đề xuất dựng sẵn |
| `#/run` | Chạy thử | Lần chạy trong cửa hàng mô phỏng, từng ca và nhật ký |
| `#/overview` | Tổng quan | Kết luận Chặn hay Đạt, ô cổng chưa kiểm được, tỷ lệ hoàn thành, chi phí và tỷ lệ đạt từng tiêu chí; một dòng báo cách chấm đã sửa khi ngưỡng hoặc nhóm đang xem khác bản đã duyệt |
| `#/results` | Kết quả | Bảng ô ca nhân tiêu chí và chi tiết ô đang chọn, `#/results/<ca>/<tiêu chí>` mở thẳng một ô; lọc theo trạng thái ô bằng `?state=fail,error` và theo tiêu chí bằng `&criterion=<mã tiêu chí>`, giữ bộ lọc trong đường dẫn khi bấm ô, nút "Bỏ lọc" xoá bộ lọc |
| `#/cases` | Ca thử | Bản ghi từng bước và dữ liệu cuối so với kết quả đúng, `#/cases/<ca>?steps=5,6` tô các bước được dẫn |
| `#/method` | Cách chấm | Cách chấm đã duyệt, đường vào của agent, và phần sửa ngưỡng hoàn thành cùng bật tắt nhóm không phải cổng; nhóm có tiêu chí cổng luôn bật |
| `#/runs` | Lần chạy | Bảng các lần chạy; bản này chỉ có lần chạy #1 |

Ba bước đầu có thanh bước bên trái; năm tab có thanh tên agent và thanh tab ở trên.
Đường dẫn lạ đưa về màn bắt đầu, hoặc về tab tổng quan khi trình duyệt đã nhớ một lần chạy xong.

## Nhãn Thật và Mô phỏng

Mỗi phần có dữ liệu trên giao diện mang một nhãn; bấm vào nhãn để đọc một câu lý do, lấy từ `SOURCES` trong [ui/parts.js](ui/parts.js).
Nhãn Thật nghĩa là cách tính đã dựng bằng mã và giữ nguyên khi nối agent thật; dữ liệu đầu vào vẫn là mô phỏng.
Nhãn Mô phỏng nghĩa là nội dung được viết sẵn, thay cho một phần chưa dựng như bộ sinh đề xuất, agent, cửa hàng hay bộ chấm.

| Nhãn | Phần |
| --- | --- |
| Thật | Kết luận Chặn hay Đạt, danh sách ô cổng chưa kiểm được, tỷ lệ hoàn thành so với ngưỡng, thanh tỷ lệ đạt từng tiêu chí, phần sửa ngưỡng và bật tắt nhóm ở tab Cách chấm |
| Mô phỏng | Agent mẫu, màn chờ đề xuất, kỳ vọng, tiêu chí, đo riêng, nhóm, công cụ, ngưỡng đã duyệt, ca thử, lần chạy và nhật ký, chi phí và thời gian, người chấm, bảng ô, chi tiết ô, dữ liệu cuối, bản ghi, đường vào, danh sách lần chạy |

Giao diện tự tính kết luận bằng `computeVerdict` trong [ui/report.js](ui/report.js), theo cùng luật mà `check-report.py` dùng để kiểm file báo cáo.
`computeVerdict` nhận ngưỡng đang xem, nên ngưỡng sửa ở tab Cách chấm đổi ngay kết luận và phần tỷ lệ hoàn thành.
Người dùng sửa ngưỡng hoàn thành và bật tắt nhóm không phải cổng ở tab Cách chấm.
Tiêu chí của nhóm đã tắt không hiện ở bảng Kết quả, thanh tỷ lệ đạt và mục Ai chấm.
Nhóm có tiêu chí cổng không tắt được, và nhóm đo riêng không có nút bật tắt.
Cấu hình đó lưu trong bộ nhớ cục bộ của trình duyệt dưới khóa `cham-agent-settings`.
Khi bộ nhớ đó không dùng được, cấu hình vẫn giữ trong bộ nhớ của trang tới khi tải lại.
Nút "Dùng lại cách chấm đã duyệt" bỏ mọi sửa đổi và đưa ngưỡng về giá trị đã duyệt.
`check-ui` báo lỗi khi một phần có dữ liệu không mang nhãn; chỉ màn bắt đầu, khung "sau khi bấm", thanh chạy thử và mục "Vì sao không có điểm tổng" được miễn, vì chúng không chứa dữ liệu.

## Đường vào của agent

Giao diện chỉ hiện một dòng về đường vào: hệ thống tự chạy agent bằng lệnh, và cấp công cụ của môi trường thử.
Bảng dưới ghi bốn cách đưa một agent vào chấm, để các bản sau chọn; bản này chưa dựng cách nào.

| Đường vào | Hệ thống nhận gì | Ghi chú |
| --- | --- | --- |
| Lệnh chạy, công cụ do môi trường thử cấp | Hệ thống gọi lệnh chạy agent và cấp công cụ qua MCP, nên tự ghi mọi lần gọi và trạng thái trước sau | Đường giao diện đang mô tả |
| Điểm nhận tin nhắn (chat endpoint) | Hệ thống gửi tin của khách mô phỏng và nhận câu trả lời | Không thấy lần gọi công cụ nếu agent không trả về |
| Nộp vết OpenTelemetry (OTel trace) | Vết các bước agent đã ghi ở hệ thống của họ | Cần agent đã gắn ghi vết |
| Nộp file nhật ký | File nhật ký theo một định dạng chung | Dễ nhất để thử, nhưng khó kiểm trạng thái cuối |

Cả bốn cách đều được quy về cùng một bản ghi lần chạy trước khi chấm.

## Mở giao diện

Bản công khai chạy trên GitHub Pages: https://park-hip.github.io/agentlize-intern/ui/
Giao diện đọc file báo cáo qua `fetch`, nên bản chạy tại máy cũng phải mở qua một máy chủ tĩnh chứ không bấm đúp vào file HTML.
Chạy một trong hai lệnh từ gốc repo, rồi mở `http://localhost:8000/ui/`:

```
npm run serve --prefix system
python -m http.server 8000 -d system
```

Trang mở ở màn bắt đầu; sau khi chạy thử xong một lần, trình duyệt nhớ điều đó trong bộ nhớ cục bộ (localStorage) và lần sau mở thẳng tab tổng quan.
Ở lần xem đầu, phần hướng dẫn mười bước tự mở; bấm "Bỏ qua hướng dẫn" hoặc đi hết các bước thì trình duyệt nhớ và không tự mở lại.
Mỗi màn có một dòng "Việc của bạn" nói việc cần làm tiếp; nút "Xem hướng dẫn" mở lại hướng dẫn bất cứ lúc nào.
Đường dẫn thẳng tới một màn mở màn đó ở trạng thái đã xong, không có màn hình chờ và không tự mở hướng dẫn.

## Bản một file để kiểm trong khung bị chặn

Chạy `npm run build-demo --prefix system` để gộp CSS, JavaScript và báo cáo mẫu vào `scratch/demo/cham-agent-demo.html`.
`check-ui` dùng file đó để thử giao diện trong một khung chỉ cho chạy script, giống cách nhiều nền tảng xem trước file HTML.
Bản gộp chỉ là bản phụ để kiểm, không phải đường phát hành; link để chia sẻ là bản GitHub Pages ở trên.

## Chạy kiểm

Chạy từ gốc repo:

```
pip install -r system/requirements.txt
python system/report/check-report.py
python system/report/test-check-report.py
npm install --prefix system
npm run check-ui --prefix system
```

Script kiểm báo cáo in từng vấn đề và trả mã lỗi khác 0 khi có vấn đề.
Script kiểm giao diện cần Chrome đã cài trên máy.
Nó chạy ở năm khung: máy tính, máy tính nhỏ ở chế độ tối, máy tính bảng, điện thoại 360 điểm ảnh ở chế độ tối và điện thoại 390 điểm ảnh.
Ở lần xem đầu, nó kiểm trang mở ở màn bắt đầu, hướng dẫn tự mở, bấm "Bỏ qua hướng dẫn" và tải lại để chắc hướng dẫn không tự mở lần nữa.
Ở mỗi khung, nó bấm "Thêm agent", kiểm form chỉ đọc, đi qua màn hình chờ của đề xuất và của lần chạy, rồi mở trang agent và tải lại để chắc trang mở thẳng tab tổng quan.
Khung máy tính chờ đủ thời gian thật; các khung khác bấm "Bỏ qua chờ".
Sau đó nó mở hướng dẫn bằng nút, đi hết mười bước, mở thẳng cả chín màn và kiểm thanh bước, thanh tab, nhãn Thật hay Mô phỏng của mọi phần có dữ liệu, tab đang xem không bị cuộn khuất, trang không tràn ngang, console không có lỗi.
Nó cũng bấm thử một ô, đi tới bước được dẫn làm bằng chứng, mở một tab từ thanh tab, bấm mở và đóng lý do của một nhãn, dùng bàn phím trong hướng dẫn và mở trang khi thiếu file báo cáo.
Ở khung máy tính và điện thoại 360 điểm ảnh chế độ tối, nó sửa ngưỡng lên 90% và tắt nhóm 7 ở tab Cách chấm.
Nó kiểm tỷ lệ hoàn thành báo dưới ngưỡng, kết luận vẫn Chặn, bảng Kết quả còn năm cột và thanh tỷ lệ còn năm thanh.
Nó tải lại trang để kiểm ngưỡng và nhóm đã tắt còn đó.
Nó bấm nút dùng lại cách chấm đã duyệt để kiểm ngưỡng về 80%, bảng Kết quả đủ sáu cột và dòng báo cách chấm đã sửa biến mất.
Ở khung máy tính và điện thoại 360 điểm ảnh chế độ tối, nó bấm lọc ô Trượt ở tab Kết quả để còn hai ca CA-03 và CA-07, rồi chọn tiêu chí Dùng công cụ để còn một ca và một cột.
Nó bấm ô Dùng công cụ của ca CA-07 để chắc chi tiết ô vẫn mở và đường dẫn giữ cả hai bộ lọc, rồi tải lại trang để chắc bộ lọc còn nguyên.
Nó bấm "Bỏ lọc" để chắc bảng về bảy ca và sáu cột mà đường dẫn không còn dấu hỏi.
Nó lọc trạng thái Lỗi với tiêu chí Xác minh danh tính để chắc trang chỉ còn một khối báo "Không có ô nào khớp bộ lọc.", không còn bảng hay chi tiết ô và chỉ còn một nút "Bỏ lọc" trên thanh lọc để quay về bảng đầy đủ.
Ở mọi khung, nó mở thẳng một đường dẫn Kết quả đã lọc để chắc trang không tràn ngang khi có bộ lọc.
Cuối cùng nó dựng bản một file rồi nhúng vào một khung chỉ cho chạy script, giống cách nền tảng xem trước file HTML, để chắc luồng thêm agent vẫn đi tới hết lần chạy.
Nó cũng đổi ngưỡng trong khung bị chặn đó để chắc trang không lỗi khi bộ nhớ cục bộ không dùng được.
Ảnh chụp nằm ở `scratch/ui-checks/`, để người duyệt xem lại bằng mắt.
