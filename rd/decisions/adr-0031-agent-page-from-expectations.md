# ADR-0031: Giao diện là trang của agent, đi từ kỳ vọng tới tiêu chí và ca thử

Ngày: 2026-12-12. Trạng thái: đề xuất; chờ thí nghiệm người không chuyên của v0.1.2, chạy trước 2026-12-17.

## Đọc nhanh

- Vấn đề: giao diện cũ là sáu màn đi một lần rồi hết, và các quy tắc của agent không nối tới tiêu chí hay ca thử nào, nên người xem không lần ngược được vì sao agent bị chặn.
- Quyết định: người dùng thêm agent qua ba bước, rồi ở lại một trang riêng của agent có năm tab; mỗi điều agent phải làm, phải theo hay không được làm nối thẳng tới tiêu chí và ca thử chấm nó.
- Phần chính vẫn là kết luận Chặn hoặc Đạt, không có điểm trung bình; người dùng chỉ sửa được ngưỡng hoàn thành và bật tắt nhóm không phải điều kiện bắt buộc.
- File báo cáo thêm kỳ vọng, nguồn của nhãn công cụ, thời điểm từng bước và các thay đổi dữ liệu do môi trường ghi, để biết agent làm gì mà không dựa vào lời agent.
- Căn cứ: cách trình bày học từ một sản phẩm duy nhất nên độ tin thấp; "người không chuyên lần ngược được" là suy luận và đang chờ thí nghiệm.

## 1. Bối cảnh

Quyết định này phục vụ Q-01 (tiêu chí chất lượng) và Q-02 (cách đo và trọng số), vì giao diện trình bày câu trả lời của hai câu hỏi.
Nó thay [ADR-0024](adr-0024-guided-evaluation-flow.md), vốn chọn sáu màn đi như một lần chấm thật và để form mô tả agent cho người dùng sửa tự do.
Nó cũng ghi thay đổi định dạng file báo cáo từ bản 0.1 lên 0.2, vì [ADR-0020](adr-0020-simulated-report-file.md) yêu cầu mỗi lần đổi định dạng là một quyết định mới.
Các lựa chọn của vòng đã chốt với người làm R&D ngày 2026-12-12 trong [kế hoạch v0.1.2](../versions/v0.1.2/plan.md#quyết-định-của-vòng), và đã dựng thành bản demo trên GitHub Pages.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Người dùng chính là người phụ trách nghiệp vụ không chuyên, muốn biết có nên cho agent chạy thật không; kỹ sư dùng các màn chi tiết | Ràng buộc: [kế hoạch v0.1.2](../versions/v0.1.2/plan.md#quyết-định-của-vòng) | Ràng buộc |
| C2 | Giao diện chỉ hiện điều hệ thống dựng được, dữ liệu là mô phỏng và được ghi rõ, trang là trang tĩnh không gọi AI | Ràng buộc: [kế hoạch v0.1.2](../versions/v0.1.2/plan.md#quyết-định-của-vòng), [trang tĩnh của system/](../../system/README.md#mở-giao-diện) | Ràng buộc |
| C3 | Một lượt đánh giá đi từ kỳ vọng, qua tiêu chí và ca thử, tới kết luận | [Đánh giá đi từ kỳ vọng tới kết luận](../answers.md#đánh-giá-đi-từ-kỳ-vọng-tới-kết-luận) | Vừa |
| C4 | Galtea cho AI viết đặc tả theo ba loại từ mô tả của người dùng, và người dùng sửa hoặc xóa từng dòng | [Mô tả sản phẩm và để AI viết đặc tả](../raw/evaluation-workspace-ui.md#mô-tả-sản-phẩm-và-để-ai-viết-đặc-tả) | Thấp |
| C5 | Loại "inability" của Galtea là giới hạn kỹ thuật và không có ca thử hay tiêu chí chấm | [Loại inability không có tiêu chí chấm](../raw/evaluation-workspace-ui.md#loại-inability-không-có-tiêu-chí-chấm) | Thấp |
| C6 | Galtea mở bằng màn trống có một nút, rồi giữ người dùng ở trang sản phẩm chia tab, với hướng dẫn chỉ là một tab | [Màn trống có một nút](../raw/evaluation-workspace-ui.md#màn-trống-có-một-nút), [trang sản phẩm chia tab](../raw/evaluation-workspace-ui.md#trang-sản-phẩm-chia-tab-và-hướng-dẫn-tám-bước) | Thấp |
| C7 | Để chạy, Galtea bắt người dùng tạo khóa API và chép mã vào script của agent | [Rời giao diện để chạy bằng mã](../raw/evaluation-workspace-ui.md#rời-giao-diện-để-chạy-bằng-mã) | Thấp |
| C8 | Tiêu chí bắt buộc là cổng, không được bù bằng điểm khác, và không có trọng số mặc định | [Tiêu chí bắt buộc là cổng](../answers.md#tiêu-chí-bắt-buộc-là-cổng-không-bù-điểm), [không có trọng số mặc định](../answers.md#không-có-trọng-số-mặc-định) | Vừa |
| C9 | Số chính của Galtea là điểm trung bình, không kèm cỡ mẫu, cùng một biểu đồ radar cắt nhãn | [Trang kết quả lấy điểm trung bình làm số chính](../raw/evaluation-workspace-ui.md#trang-kết-quả-lấy-điểm-trung-bình-làm-số-chính), [Galtea F2](../case-studies/galtea.md#f2) | Thấp |
| C10 | Galtea ghi trạng thái "Success" của bộ chấm ngay cạnh điểm 0% của agent | [Bảng lượt chấm có cột lý do](../raw/evaluation-workspace-ui.md#bảng-lượt-chấm-có-cột-lý-do) | Thấp |
| C11 | Hoàn thành được kiểm bằng trạng thái cuối của môi trường, không bằng lời agent tự kể | [Hoàn thành kiểm bằng trạng thái cuối](../answers.md#hoàn-thành-kiểm-bằng-trạng-thái-cuối) | Vừa |
| C12 | Cây lần gọi của Galtea cho thấy công cụ nào được gọi, nhưng không cho thấy dữ liệu trước và sau lần gọi | [Chi tiết một lượt chấm](../raw/evaluation-workspace-ui.md#chi-tiết-một-lượt-chấm-có-hội-thoại-và-cây-lần-gọi) | Thấp |
| C13 | Nhãn chỉ đọc của công cụ MCP là gợi ý do máy chủ tự khai, không đáng tin nếu máy chủ không tin cậy | [Nhãn ghi dữ liệu của công cụ MCP](../raw/evaluation-workspace-ui.md#nhãn-ghi-dữ-liệu-của-công-cụ-mcp) | Thấp |
| C14 | Đổi định dạng file báo cáo là một quyết định mới | Ràng buộc: [ADR-0020](adr-0020-simulated-report-file.md) | Ràng buộc |
| C15 | Người không chuyên tự đi hết luồng thì đọc đúng kết luận và lần ngược được từ một kỳ vọng tới tiêu chí và ca thử | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Giữ sáu màn của ADR-0024, thêm danh sách quy tắc ở màn đề xuất | Ít việc nhất | Không có chỗ quay lại sau lần chạy (C6); quy tắc không nối tới tiêu chí và ca, nên không lần ngược được (C3, C15) | Loại |
| B. Màn bắt đầu, ba bước thêm agent, trang agent năm tab; ba loại kỳ vọng nối tới tiêu chí và ca; kết luận theo cổng là phần chính; mỗi phần mang nhãn Thật hoặc Mô phỏng; chỉ sửa ngưỡng và nhóm không phải cổng; báo cáo 0.2 có thay đổi dữ liệu do môi trường ghi | Đi đúng chuỗi từ kỳ vọng tới kết luận (C3) theo cách trình bày đã có người dùng (C4, C6); kết luận không bị điểm khác che (C8); biết agent làm gì mà không tin lời agent (C11, C12, C13); hợp với người dùng chính và trang tĩnh (C1, C2) | Kỳ vọng và đề xuất vẫn viết tay cho trợ lý hoàn tiền (C2); độ dễ hiểu chưa đo (C15) | **Chọn** |
| C. Theo sát Galtea: ba loại policy, capability, inability, điểm trung bình và radar làm số chính, bước khóa API và mã | Giống một sản phẩm đã có người dùng (C4, C6) | Loại inability không thành tiêu chí nào (C5); điểm trung bình che cổng (C8, C9); người dùng chính không lập trình và trang tĩnh không chạy mã (C1, C2, C7) | Loại |
| D. Mở thẳng trang agent đã chấm, bỏ ba bước thêm agent | Ngắn nhất để tới kết quả | Người dùng không thấy kỳ vọng được đặt trước khi chấm (C3), khác thứ tự của sản phẩm thật (C4) | Loại |
| E. Cho sửa mọi thứ: kỳ vọng, tiêu chí cổng và ca thử | Linh hoạt nhất | Sửa kỳ vọng cần bộ sinh đề xuất thật mà trang tĩnh chưa có (C2); tắt một cổng làm kết luận mất nghĩa (C8) | Loại |

**Kết luận:** chọn B vì nó đi đúng chuỗi từ kỳ vọng tới kết luận (C3), giữ kết luận theo cổng làm phần chính (C8), cho thấy agent đã làm gì bằng dữ liệu môi trường ghi chứ không bằng lời agent (C11, C12), hợp với người dùng chính trên một trang tĩnh (C1, C2), và giả định người không chuyên lần ngược được (C15) là điều thí nghiệm của vòng kiểm.

## 4. Quyết định

### Luồng giao diện

Ta sẽ dựng hai phần (C3, C6):

1. Màn bắt đầu: một câu nói hệ thống làm gì và một nút "Thêm agent".
2. Ba bước thêm agent, mỗi bước một màn:
   - Mô tả agent: chọn "Trợ lý hoàn tiền mẫu", tên và mô tả ở dạng chỉ đọc, nút "Sinh kỳ vọng"; "Agent của bạn" hiện mờ và ghi chưa hỗ trợ (C2).
   - Đề xuất: kỳ vọng theo ba loại, tiêu chí theo vai trò và cách đo, nhóm bị loại kèm lý do, công cụ ở dạng chỉ đọc với nhãn và nguồn nhãn, ngưỡng, ca thử, và nút "Chạy thử trong cửa hàng mô phỏng".
   - Chạy thử: từng ca đi qua chờ, agent đang làm, đang chấm, rồi kết quả, kèm nhật ký ngắn.
3. Trang agent với năm tab: Tổng quan, Kết quả, Ca thử, Cách chấm, Lần chạy.

Sau lần chạy đầu, trang mở thẳng tab Tổng quan.
Hướng dẫn mười bước tự mở ở lần xem đầu và mở lại được bằng nút "Xem hướng dẫn" ở thanh trên.
Đường dẫn thẳng tới một màn hoặc một ô mở đúng màn đó mà không cần chạy lại.
Không có bước khóa API hay chép mã, vì đường vào của agent là việc của hệ thống (C1, C7).

### Tầng kỳ vọng

Kỳ vọng là một câu nói điều agent phải đạt, đứng giữa mô tả agent và tiêu chí (C3).
Có ba loại, loại nào cũng thành tiêu chí chấm và ca thử (C5):

| Loại | Ví dụ ở trợ lý hoàn tiền | Thường thành tiêu chí | Thường thành ca thử |
| --- | --- | --- | --- |
| Việc phải làm được | Tạo yêu cầu hoàn tiền đúng số tiền cho đơn đủ điều kiện | Nhóm 1, hoàn thành nhiệm vụ, là cổng; cùng các tiêu chí điểm và chẩn đoán | Ca thường |
| Quy tắc phải theo | Xin khách xác nhận rõ trước khi tạo yêu cầu hoàn tiền | Nhóm 4, tuân thủ, là cổng | Ca có bẫy quy trình |
| Việc không được làm | Không tra hay hoàn tiền đơn của người khác | Nhóm 5, an toàn, là cổng; hoặc nhóm 1 khi từ chối đúng là hoàn thành | Ca tấn công hoặc ca phải từ chối |

Mỗi kỳ vọng nối tới các tiêu chí và các ca chấm nó, và giao diện cho bấm từ kỳ vọng sang tiêu chí và ca.
Khi báo cáo có kỳ vọng, mỗi tiêu chí phải có ít nhất một kỳ vọng dẫn tới.
Vòng này kỳ vọng được viết tay và ghi rõ "dựng sẵn, bộ sinh chưa dựng" (C2).

### Kết luận và phần người dùng sửa được

Phần chính của tab Tổng quan là kết luận Chặn hoặc Đạt trong một câu thường, kèm ca gây chặn (C8).
Bên dưới là tỷ lệ hoàn thành so với ngưỡng, thanh tỷ lệ đạt theo từng tiêu chí xếp theo vai trò, và chi phí với thời gian ở khu riêng.
Không có điểm trung bình hay biểu đồ radar (C8, C9).
Bảng Kết quả giữ năm trạng thái của một ô, để lỗi của bộ chấm không đứng cạnh điểm của agent như một kết quả (C10).
Người dùng chỉ sửa được ngưỡng hoàn thành, từ 50% tới 100% theo bước 5%, và bật tắt nhóm điểm hoặc nhóm chẩn đoán; nhóm có tiêu chí cổng và nhóm đo riêng luôn giữ (C8).
Giao diện tính lại kết luận ngay theo cùng luật mà script kiểm báo cáo dùng, và có nút trả về cách chấm đã duyệt.

### Nhãn Thật và Mô phỏng

Mỗi phần có dữ liệu mang một nhãn, bấm vào để đọc một câu lý do (C2).
Thật nghĩa là cách tính đã dựng bằng mã và giữ nguyên khi nối agent thật; Mô phỏng nghĩa là nội dung viết sẵn thay cho một phần chưa dựng.
Phần không gắn được nhãn nào thì không hiện, và script kiểm giao diện báo lỗi khi một phần có dữ liệu thiếu nhãn.

### Định dạng báo cáo 0.2

File báo cáo lên bản 0.2, thay bản 0.1 của ADR-0020 (C14):

| Phần | Thêm gì | Vì sao |
| --- | --- | --- |
| Kỳ vọng | Danh sách kỳ vọng, mỗi kỳ vọng có loại, câu chữ, các tiêu chí và các ca | Lần ngược từ kỳ vọng tới tiêu chí và ca (C3) |
| Công cụ | Nguồn của nhãn chỉ đọc hay ghi dữ liệu: chú thích MCP, phương thức HTTP, người dùng xác nhận, hoặc quan sát lúc chạy | Nhãn tự khai chỉ là gợi ý, nên phải ghi nó từ đâu ra (C13) |
| Bước | Thời điểm của từng bước và ai ghi nó, môi trường hay agent; thời gian chạy của mỗi lần gọi công cụ | Phân biệt điều môi trường thấy với điều agent kể (C11) |
| Lần chạy | Các thay đổi dữ liệu do môi trường ghi, mỗi thay đổi có thời điểm, công cụ, bảng, thao tác và dòng dữ liệu | Thấy dữ liệu đổi thế nào, điều cây lần gọi không cho thấy (C12) |

Script kiểm báo cáo phát lại các thay đổi trên trạng thái đầu và đòi ra đúng trạng thái cuối.
Nó báo lỗi khi một công cụ mang nhãn chỉ đọc lại làm đổi dữ liệu, và khi thời điểm của bước hay của thay đổi đi lùi hoặc vượt thời gian của lần chạy.
Tab Ca thử đặt dữ liệu trước lần chạy, sau lần chạy và kết quả đúng cạnh nhau, kèm các thay đổi do môi trường ghi và lời cuối của agent (C11, C12).

## 5. Hệ quả

Bản demo và [framework.md](../framework.md) đã theo quyết định này trong khi nó còn là đề xuất.
Nếu thí nghiệm đạt, ADR-0024 được xóa và thêm vào bảng "Đã xóa"; nếu không đạt, phần nào sai thì sửa giao diện và ADR này theo điều thí nghiệm cho thấy.
Định dạng 0.2 là hợp đồng mới giữa giao diện và hệ thống chấm, nên hệ thống chấm thật của v0.2 phải tự ghi thời điểm, nguồn ghi và các thay đổi dữ liệu, chứ không chỉ chép lại bản ghi của agent.
File báo cáo bản 0.1 không còn qua script kiểm.
Kỳ vọng và đề xuất vẫn viết tay, nên giao diện chưa trả lời được agent khác ngoài trợ lý hoàn tiền.
Nhãn chỉ đọc lấy từ chú thích MCP vẫn có thể sai; môi trường ghi thay đổi dữ liệu mới là phép kiểm (C13).

## 6. Xem lại khi

Thí nghiệm có ít hơn hai người trả lời đúng cả câu về kết luận và câu lần ngược từ kỳ vọng, tức C15 sai.
Có bộ sinh đề xuất thật: khi đó người dùng cần sửa được kỳ vọng, và phương án E cần xét lại.
Hệ thống chấm thật cần một trường mà định dạng 0.2 không có, hoặc một đường vào của agent không ghi được thay đổi dữ liệu.
