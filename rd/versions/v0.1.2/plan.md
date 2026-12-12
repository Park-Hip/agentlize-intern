# Kế hoạch v0.1.2

Ngày: 2026-12-12. Trạng thái: đã có bản bấm được trên Pages với bộ lọc tab Kết quả, thẻ thử, quan sát giao diện Galtea và ADR-0031 ở dạng đề xuất; còn chạy thí nghiệm và tổng kết vòng.

## Đọc nhanh

- v0.1 cho thấy một lần chấm agent trông thế nào, nhưng giao diện là một chuỗi sáu màn đi một lần rồi hết.
- v0.1.2 nâng giao diện đó thành hình hài của sản phẩm thật: mô tả agent, xem đề xuất cách chấm, chạy thử, rồi quay lại một trang riêng của agent để đọc kết quả.
- Mỗi thứ người dùng thấy phải là thứ hệ thống dựng được; thứ chưa có đường dựng thì không hiện.
- Toàn bộ dữ liệu vẫn là mô phỏng và được ghi rõ; vòng này không chạy agent thật.
- Hạn của vòng là 2026-12-18; v0.2 dời sang 2026-12-25.

## Câu hỏi

- Q-01 (tiêu chí chất lượng): giao diện thêm tầng kỳ vọng giữa mô tả agent và tiêu chí, nên cần biết người không chuyên có theo được từ kỳ vọng tới tiêu chí và ca thử không.
- Q-02 (cách đo và trọng số): trang tổng quan giữ kết luận theo cổng làm phần chính, không có điểm trung bình.

Vòng không mở câu hỏi để chọn mới; câu hỏi để chọn của v0.2 vẫn chờ tới tuần sau.

## Quyết định của vòng

Vòng dựa trên [framework.md](../../framework.md) và các quyết định ADR-0014 đến ADR-0025.
Các lựa chọn dưới đây đã chốt với người làm R&D ngày 2026-12-12.

| Lựa chọn | Chốt |
| --- | --- |
| Người dùng chính | Người phụ trách nghiệp vụ không chuyên muốn biết có nên cho agent chạy thật không; kỹ sư dùng các màn chi tiết |
| Giao diện được hiện gì | Hình hài của prototype sắp có; mỗi phần tử mang nhãn Thật, Mô phỏng, hoặc bị bỏ khỏi giao diện |
| Dữ liệu | Toàn bộ mô phỏng, có cờ "mô phỏng"; không chạy agent thật, không có chế độ chạy tại máy |
| Kỳ vọng | Ba loại: Việc phải làm được, Quy tắc phải theo, Việc không được làm; mỗi kỳ vọng nối tới tiêu chí và ca thử của nó |
| Đề xuất cách chấm | Viết tay cho trợ lý hoàn tiền theo [ADR-0023](../../decisions/adr-0023-sample-agent-criteria.md), ghi rõ "dựng sẵn, bộ sinh chưa dựng" |
| Agent khác | Màn mô tả có hai lựa chọn; "Agent của bạn" hiện mờ, ghi chưa hỗ trợ |
| Người dùng sửa được | Ngưỡng hoàn thành và bật tắt nhóm không phải cổng, kết luận tính lại ngay; không sửa tiêu chí cổng |
| Công cụ của agent | Không nhập tay; màn đề xuất hiện danh sách chỉ đọc, mỗi công cụ ghi "chỉ đọc" hoặc "ghi dữ liệu" kèm nguồn của nhãn |
| Con số chính | Kết luận Chặn hoặc Đạt theo [luật kết luận](../../framework.md#luật-kết-luận); thanh tỷ lệ đạt theo từng tiêu chí; không điểm trung bình |
| Luồng giao diện | [ADR-0031](../../decisions/adr-0031-agent-page-from-expectations.md) thay [ADR-0024](../../decisions/adr-0024-guided-evaluation-flow.md), gộp tầng kỳ vọng, luồng và định dạng báo cáo 0.2; chỉ chấp nhận sau thí nghiệm người không chuyên |

Galtea chỉ là tham khảo về cách trình bày, theo [quan sát giao diện của Galtea](../../raw/evaluation-workspace-ui.md): màn trống một nút, đặc tả chia loại, trang sản phẩm chia tab, bảng kết quả có cột lý do, chi tiết có hội thoại và các lần gọi công cụ.
Ta không lấy điểm trung bình và biểu đồ radar làm phần chính, vì chúng che cổng; Galtea cũng không có phần đặt trạng thái cửa hàng cạnh lời agent tự kể.

## Màn và tab

Phần mở đầu, lần đầu vào, mỗi bước một màn:

| Màn | Người dùng thấy gì | Căn cứ |
| --- | --- | --- |
| 0. Màn trống | Một câu nói hệ thống làm gì và nút "Thêm agent" | [Một lượt đánh giá](../../framework.md#một-lượt-đánh-giá) bắt đầu từ mô tả agent |
| 1. Mô tả agent | Chọn "Trợ lý hoàn tiền mẫu"; tên và mô tả tự do của agent ở dạng chỉ đọc; nút "Sinh kỳ vọng" | Kỳ vọng phải viết ra trước khi chấm |
| 2. Đề xuất | Kỳ vọng theo ba loại; tiêu chí với nhóm, vai trò và cách đo; nhóm bị loại kèm lý do; ca thử; công cụ có nhãn; ngưỡng; nút "Chạy thử trong cửa hàng mô phỏng" | [Mười nhóm tiêu chí](../../framework.md#mười-nhóm-tiêu-chí), [ADR-0023](../../decisions/adr-0023-sample-agent-criteria.md) |
| 3. Chạy | Từng ca đi qua chờ, agent đang làm, đang chấm, rồi kết quả, kèm nhật ký ngắn | Thứ tự lần chạy của sản phẩm thật, [ADR-0024](../../decisions/adr-0024-guided-evaluation-flow.md) |

Trang agent, sau lần chạy đầu:

| Tab | Người dùng thấy gì | Căn cứ |
| --- | --- | --- |
| Tổng quan | Kết luận trong một câu thường và ca gây chặn; tỷ lệ hoàn thành so với ngưỡng; thanh tỷ lệ đạt theo tiêu chí, xếp theo vai trò; chi phí và thời gian ở khu riêng; tên giám khảo và dòng "chưa đo mức khớp với người" | [Luật kết luận](../../framework.md#luật-kết-luận), [ADR-0018](../../decisions/adr-0018-verdict-rule.md) |
| Kết quả | Bảng ca nhân tiêu chí với năm trạng thái ô, lọc theo trạng thái và tiêu chí; bấm ô mở lý do, bước làm bằng chứng và giám khảo | [Trạng thái của một ô](../../framework.md#trạng-thái-của-một-ô), [ADR-0017](../../decisions/adr-0017-cell-states.md) |
| Ca thử | Tình huống và trạng thái chuẩn; hội thoại từng lượt; các lần gọi công cụ với đầu vào, kết quả, thời gian và nguồn ghi; trạng thái cửa hàng trước và sau đặt cạnh lời agent tự kể | [Áp dụng cho trợ lý hoàn tiền](../../framework.md#áp-dụng-cho-trợ-lý-hoàn-tiền) |
| Cách chấm | Bản đề xuất đã duyệt, phần sửa ngưỡng hoàn thành và bật tắt nhóm không phải cổng, và dòng "Đường vào: lệnh chạy, công cụ do môi trường thử cấp" | [Mười nhóm tiêu chí](../../framework.md#mười-nhóm-tiêu-chí) |
| Lần chạy | Danh sách lần chạy với ngày, mô hình agent, giám khảo, số ca và kết luận | [Báo cáo gồm gì](../../framework.md#báo-cáo-gồm-gì) |

Nút "Xem hướng dẫn" ở thanh trên mở lại hướng dẫn bất cứ lúc nào.

## Việc trong vòng

Việc được xếp theo mức chưa biết, việc nhiều điều chưa biết nhất làm trước.

| Việc | Câu hỏi | Trạng thái |
| --- | --- | --- |
| Bản bấm được thô của luồng mới: màn trống, ba màn mở đầu, trang agent năm tab, trên báo cáo mô phỏng hiện có | Q-01, Q-02 | Xong |
| Mở rộng schema và báo cáo mô phỏng: kỳ vọng ba loại nối tới tiêu chí và ca, công cụ có nhãn và nguồn nhãn, bước có nguồn ghi và thời gian, trạng thái cửa hàng trước và sau; kiểm bằng `python system/report/check-report.py` | Q-01 | Xong |
| Ghi quan sát giao diện Galtea từ video và tài liệu công khai vào `raw/`, làm căn cứ cho ADR mới | Q-01 | Xong |
| ADR mới thay ADR-0024 cho tầng kỳ vọng và luồng giao diện, sửa `framework.md` | Q-01, Q-02 | Xong ở dạng đề xuất |
| Hoàn thiện các tab, sửa ngưỡng và bật tắt nhóm, viết lại hướng dẫn theo luồng mới | Q-02 | Xong |
| Kiểm năm khung máy, điện thoại và chế độ tối bằng `npm run check-ui --prefix system`, rồi đưa lên GitHub Pages; Pages tự triển khai sau mỗi lần merge vào `main` | Không | Xong |
| Thí nghiệm người không chuyên trên luồng mới, hai đến ba người, [thẻ thử](experiments/non-expert-walkthrough.md) viết lại từ [thí nghiệm của v0.1](../v0.1/experiments/non-expert-walkthrough.md) | Q-01, Q-02 | Lên dốc |

Ngoài phạm vi: chạy agent thật, chế độ chạy tại máy, bộ sinh đề xuất tự động, điểm trung bình, đề xuất cải thiện, chế độ vận hành, so sánh hai lần chạy, người chấm và agent khác ngoài trợ lý hoàn tiền.
Phạm vi co giãn theo hạn: nếu thiếu giờ, cắt bật tắt nhóm và tab Lần chạy trước; luôn giữ thí nghiệm người không chuyên, vì ADR mới cần nó.
Kế hoạch v0.2 được ghi tạm hoãn trong PR đang mở của v0.2, vì file đó thuộc PR ấy.

## Xong khi

- Mở giao diện, đi hết phần mở đầu và đọc cả năm tab của trang agent, trên máy tính, điện thoại và ở chế độ tối.
- Báo cáo mô phỏng mới qua `check-report` với 0 lỗi.
- Thí nghiệm người không chuyên có thẻ học, và ADR mới được chấp nhận hoặc bác theo kết quả.
- `framework.md` khớp tầng kỳ vọng mới.
- `review.md` ghi quyết định đã đổi và việc chuyển sang v0.2; tag `v0.1.2`.
