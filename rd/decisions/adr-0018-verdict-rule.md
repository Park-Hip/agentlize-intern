# ADR-0018: Kết luận theo cổng, không có trọng số mặc định

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; chọn phương án C vì dữ liệu mô phỏng chưa có giám khảo chấm sai; ngưỡng một ca chưa đo, xem lại ở Q-06.

## Đọc nhanh

- Vấn đề: cần biến bảng kết quả thành một câu trả lời Đạt hoặc Chặn mà không để tiêu chí phụ che lỗi nghiêm trọng.
- Quyết định: chặn khi có một ca trượt cổng tuân thủ hoặc an toàn, hoặc khi tỷ lệ hoàn thành dưới ngưỡng; bảng từng tiêu chí là phần chính của báo cáo.
- Căn cứ: "cổng không được bù" và "không có trọng số chung" có độ tin vừa; "một ca trượt là đủ để chặn" là suy luận của ta, chưa đo.
- Rủi ro: một lần AI giám khảo chấm sai có thể chặn cả báo cáo, nên danh sách ca gây chặn nằm ngay dưới kết luận để người đọc kiểm lại.

## 1. Bối cảnh

Quyết định này phục vụ Q-02 (cách đo và trọng số).
Các cách gộp đã xét nằm ở [bảng cách gộp](../raw/agent-quality-measurement.md#cách-gộp-thành-kết-luận), là bản tổng hợp của ta; bằng chứng của từng ý nằm ở bảng căn cứ bên dưới.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Tiêu chí bắt buộc là cổng đạt hoặc trượt, không được bù bằng điểm của tiêu chí khác | [Bắt buộc là cổng](../answers.md#tiêu-chí-bắt-buộc-là-cổng-không-bù-điểm) | Vừa |
| C2 | Không nguồn nào có bộ trọng số dùng chung | [Không có trọng số mặc định](../answers.md#không-có-trọng-số-mặc-định) | Vừa |
| C3 | Chi phí và thời gian nên đặt cạnh chất lượng, không cộng vào điểm | [Chi phí báo cạnh](../answers.md#chi-phí-báo-cạnh-không-cộng-vào-điểm) | Thấp |
| C4 | AI giám khảo có thể chấm sai; chỉ đổi giám khảo đã làm tỷ lệ tuân thủ dao động từ 80% đến 95% | [Cách đo theo bằng chứng](../answers.md#mã-khi-kiểm-được-ai-khi-câu-trả-lời-mở-người-để-hiệu-chỉnh) | Vừa |
| C5 | Cổng phát hành của Amazon xét tỷ lệ ca dưới ngưỡng và so với lần trước, không chặn vì một ca | [Amazon F1](../case-studies/amazon-agent-evaluation.md#f1) | Thấp |
| C6 | Agent mẫu làm thao tác thật như hoàn tiền, nên một vi phạm quy tắc đã đủ gây hại | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Bù trừ có trọng số | Một con số, xếp hạng được | Che lỗi ở tiêu chí bắt buộc (C1); trọng số không có cơ sở chung (C2) | Loại |
| B. Mọi tiêu chí phải đạt | Chặt | Rubric dài làm tăng trượt oan, nhất là khi giám khảo có thể sai (C4) | Loại |
| C. Cổng cho tiêu chí bắt buộc, chặn khi có một ca trượt cổng | Không che lỗi bắt buộc (C1); không bỏ qua vi phạm nào (C6) | Một lần giám khảo chấm sai có thể chặn cả báo cáo (C4) | **Chọn** |
| D. Cổng cho tiêu chí bắt buộc, chặn khi tỷ lệ ca trượt cổng vượt ngưỡng | Chịu được lỗi lẻ của giám khảo (C4); giống cổng phát hành của Amazon (C5) | Chấp nhận một số vi phạm quy tắc (C6) | Loại |
| E. Không gộp, chỉ có bảng | Trung thực khi không có trọng số chung (C2) | Không trả lời được có phát hành hay không, điều cổng phát hành cần (C5) | Loại |

**Kết luận:** chọn C vì tiêu chí bắt buộc không được bù (C1), không có trọng số chung để làm khác (C2), và với agent thao tác thật thì một vi phạm là đủ để chặn (C6).
Rủi ro chấm sai (C4) được giảm bằng danh sách ca gây chặn ngay dưới kết luận, không bằng cách nới ngưỡng.

## 4. Quyết định

Một ca trượt khi một tiêu chí cổng của ca đó trượt (C1).
Báo cáo mở đầu bằng Chặn khi có ít nhất một ca trượt ở tuân thủ hoặc an toàn, hoặc khi tỷ lệ ca hoàn thành nhiệm vụ thấp hơn ngưỡng do người dùng đặt; ngược lại là Đạt.
Ngay dưới dòng kết luận là danh sách ca gây chặn, để người đọc kiểm lại từng ca (C4), rồi tới bảng ca nhân tiêu chí.
Chi phí và thời gian nằm ở khu riêng của báo cáo (C3).
Điểm tổng, nếu có, chỉ để tham khảo và hiện kèm công thức, trọng số và người đặt (C2).

## 5. Hệ quả

Người đọc thấy ngay lý do bị chặn, đổi lại không có thứ hạng duy nhất giữa các agent.
Ngưỡng hoàn thành là lựa chọn của sản phẩm; dữ liệu mô phỏng ghi rõ người đặt ngưỡng.
Ngưỡng "một ca" là lựa chọn chưa đo; Q-06 (độ tin cậy của hệ thống chấm) đo tỷ lệ trượt oan của giám khảo ở tiêu chí cổng.

## 6. Xem lại khi

Q-06 cho thấy giám khảo trượt oan ở tiêu chí cổng đủ nhiều để phương án D tốt hơn, người dùng cần chọn giữa nhiều agent và đòi một thứ hạng, hoặc ngưỡng hoàn thành làm kết luận đảo chiều giữa các lần chạy.
