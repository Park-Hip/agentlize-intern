# ADR-0024: Giao diện đi như một lần chấm thật, từ lúc người dùng tự nhập agent

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; thay ADR-0016 và ADR-0019, nay đã xóa; việc người dùng tự đi hết luồng có dễ hiểu hơn xem dữ liệu dựng sẵn hay không là chưa đo; [ADR-0031](adr-0031-agent-page-from-expectations.md) đề xuất thay nó, chờ thí nghiệm của v0.1.2.

## Đọc nhanh

- Vấn đề: giao diện cũ mở sẵn một agent đã chấm xong, nên người xem chỉ đọc kết quả chứ không trải qua việc chấm.
- Quyết định: sáu bước như một lần chấm thật: tự nhập agent, nhận đề xuất cách chấm sau màn chờ, chạy chấm có tiến độ, rồi ba màn kết quả.
- Đề xuất và kết quả vẫn dựng sẵn cho trợ lý hoàn tiền, vì trang tĩnh chưa gọi AI thật, và giao diện nói rõ điều đó.
- Hướng dẫn làm nổi từng vùng không tự chạy nữa; mỗi bước có một dòng gợi ý, còn nút "Xem hướng dẫn" vẫn mở hướng dẫn đầy đủ.
- Căn cứ: thứ tự luồng lấy từ tài liệu của Galtea, một nguồn nên độ tin thấp; trang tĩnh và dữ liệu mô phỏng là ràng buộc; "tự đi qua thì dễ hiểu hơn" là suy luận, chưa đo.

## 1. Bối cảnh

Quyết định này phục vụ Q-01 (tiêu chí chất lượng) và Q-02 (cách đo và trọng số), vì giao diện trình bày câu trả lời của hai câu hỏi.
Bản dựng đầu tiên chia năm màn theo thứ tự chấm (ADR-0016), và thêm hướng dẫn làm nổi từng vùng, tự chạy ở lần mở đầu (ADR-0019).
Khi xem bản dựng, người làm R&D muốn người xem tự nhập agent và thấy hệ thống đề xuất, có màn chờ như thật, theo cách Galtea làm.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Mục tiêu của v0.1 là người không chuyên hiểu cách chấm, không chỉ xem kết quả | Ràng buộc: [kế hoạch v0.1](../versions/v0.1/plan.md#đọc-nhanh) | Ràng buộc |
| C2 | Một lượt đánh giá đi theo chuỗi: đặt kỳ vọng, chọn tiêu chí, chạy ca thử, chấm, rồi ra kết luận | [Chuỗi đánh giá](../answers.md#đánh-giá-đi-từ-kỳ-vọng-tới-kết-luận) | Vừa |
| C3 | Phần chính của kết quả là bảng từng ca và từng tiêu chí, không phải một điểm tổng | [Không có trọng số mặc định](../answers.md#không-có-trọng-số-mặc-định) | Vừa |
| C4 | Sản phẩm thật bắt người dùng mô tả agent trước, rồi AI đề xuất đặc tả, tiêu chí và ca thử để người dùng duyệt | [Đăng ký agent trong Galtea](../raw/evaluation-onboarding-flow.md#đăng-ký-agent-trong-galtea), [đề xuất đặc tả, tiêu chí và ca thử](../raw/evaluation-onboarding-flow.md#đề-xuất-đặc-tả-tiêu-chí-và-ca-thử) | Thấp |
| C5 | Mỗi lần chạy có trạng thái riêng, rồi kết quả được xem theo từng ca và từng tiêu chí | [Lần chạy và kết quả](../raw/evaluation-onboarding-flow.md#lần-chạy-và-kết-quả) | Thấp |
| C6 | Giao diện v0.1 là trang tĩnh, không có máy chủ để gọi AI | Ràng buộc: [trang tĩnh của system/](../../system/README.md#mở-giao-diện) | Ràng buộc |
| C7 | Dữ liệu là mô phỏng và phải được ghi rõ là mô phỏng | Ràng buộc: [ADR-0020](adr-0020-simulated-report-file.md) | Ràng buộc |
| C8 | Người xem tự nhập và tự bấm chạy thì hiểu cách chấm nhanh hơn người chỉ đọc kết quả dựng sẵn | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Giữ năm màn mở sẵn agent, hướng dẫn làm nổi tự chạy | Đã dựng xong | Người xem không trải qua bước mô tả agent và bước chạy, khác sản phẩm thật (C4, C8) | Loại |
| B. Form điền sẵn agent mẫu mà người dùng sửa được, màn chờ theo từng giai đoạn, đề xuất và kết quả dựng sẵn có ghi rõ | Đi đúng thứ tự của sản phẩm thật (C2, C4, C5); chạy được trên trang tĩnh (C6) và trung thực về dữ liệu (C7) | Nhập một agent khác hẳn vẫn nhận đề xuất của trợ lý hoàn tiền | **Chọn** |
| C. Dựng sẵn hai đến ba nghiệp vụ, chọn theo từ khóa người dùng nhập | Trông thật hơn | Mỗi nghiệp vụ cần một bộ dữ liệu, không kịp hạn của vòng; từ khóa đoán sai thì kết quả sai mà không ai biết (C7) | Loại |
| D. Gọi AI thật để sinh đề xuất | Đề xuất khớp với agent người dùng nhập | Cần máy chủ và khóa API, trái với trang tĩnh (C6) | Loại |

**Kết luận:** chọn B vì nó đi đúng thứ tự mà sản phẩm thật và chuỗi đánh giá mô tả (C2, C4, C5), chạy được trên trang tĩnh (C6), không giả vờ đề xuất là thật (C7), và cho người xem tự trải qua việc chấm (C1, C8).

## 4. Quyết định

Ta sẽ dựng sáu bước, mỗi bước một màn (C2):

1. Mô tả agent: form điền sẵn trợ lý hoàn tiền gồm tên, việc agent làm, chính sách, công cụ và quy tắc bắt buộc; người dùng sửa được mọi ô (C4).
2. Đề xuất cách chấm: màn chờ đi qua từng giai đoạn, rồi hiện quy tắc, tiêu chí theo vai trò, nhóm bị bỏ kèm lý do và bảy ca thử (C4).
3. Chạy chấm: từng ca đi từ chờ, chạy agent, chấm, tới đạt hoặc trượt, với thanh tiến độ và nhật ký ngắn (C5).
4. Ca thử và lần chạy, 5. Kết quả từng ô, 6. Báo cáo: giữ như năm màn cũ (C3).

Đề xuất chỉ được duyệt, chưa sửa được, vì sửa đề xuất cần sinh lại thật; tên và mô tả người dùng nhập hiện trên các màn kết quả.
Khi người dùng sửa mô tả khác mẫu, màn đề xuất nói rõ đề xuất vẫn là của trợ lý hoàn tiền mẫu (C7).
Màn chờ và màn chạy có nút bỏ qua chờ, và đường dẫn thẳng tới một màn kết quả vẫn mở được mà không cần chạy lại.
Hướng dẫn làm nổi từng vùng không tự chạy; mỗi bước có một dòng gợi ý ngay trên màn, và nút "Xem hướng dẫn" mở hướng dẫn mười bước qua các màn.

## 5. Hệ quả

ADR-0016 và ADR-0019 bị thay bởi quyết định này và đã được xóa theo [ADR-0025](adr-0025-answers-before-process.md); căn cứ của hai ADR đó được giữ trong bảng trên.
Kịch bản hướng dẫn đổi đích của bốn bước đầu sang màn mô tả agent và màn đề xuất.
Script kiểm giao diện đi hết luồng sáu bước trước khi kiểm các màn kết quả.

## 6. Xem lại khi

Có máy chủ chấm thật ở v0.2: khi đó đề xuất phải sinh từ mô tả người dùng nhập, và phương án D cần xét lại.
Người không chuyên đi hết luồng mà vẫn không giải thích lại được agent được chấm thế nào, tức C8 sai.
