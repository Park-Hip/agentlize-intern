# ADR-0017: Mỗi ô có một trong năm trạng thái

Ngày: 2026-12-10. Trạng thái: đã chấp nhận ngày 2026-12-10; năm trạng thái có nguồn.

## Đọc nhanh

- Vấn đề: một ô là kết quả của một tiêu chí trên một ca, và có ô không chấm được.
- Quyết định: mỗi ô là đạt, trượt, không áp dụng, thiếu bằng chứng hoặc lỗi.
- Ba trạng thái sau ra khỏi mẫu số nhưng vẫn được đếm và hiện trên báo cáo.
- Căn cứ: hai ý có độ tin vừa từ bốn nguồn ngoài; trạng thái "lỗi" là chỗ nguồn còn trống, ta tự đặt.

## 1. Bối cảnh

Quyết định này phục vụ Q-02 (cách đo và trọng số).
Tỷ lệ đạt chỉ có nghĩa khi người đọc biết nó được tính trên những ô nào.

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | Ô không áp dụng hoặc thiếu dữ liệu được nguồn đánh dấu riêng và loại khỏi mẫu số | [Ô không chấm được](../answers.md#ô-không-chấm-được-có-trạng-thái-riêng) | Vừa |
| C2 | Lần chấm có thể lỗi một phần, và không nguồn nào nêu cách đếm ô mà giám khảo lỗi | [Ô không chấm được](../answers.md#ô-không-chấm-được-có-trạng-thái-riêng) | Vừa |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Đạt hoặc trượt | Đơn giản | Ô không chấm được bị tính là trượt hoặc biến mất (C1) | Loại |
| B. Điểm từ 0 đến 1 | Mịn | Không áp dụng và thiếu bằng chứng lẫn vào điểm thấp (C1) | Loại |
| C. Năm trạng thái | Tách rõ vì sao một ô không có điểm (C1, C2) | Giao diện phải hiện và đếm năm loại | **Chọn** |

**Kết luận:** chọn C vì người đọc phải biết tỷ lệ đạt được tính trên bao nhiêu ô thật sự chấm được (C1, C2).

## 4. Quyết định

Ta sẽ cho mỗi ô một trong năm trạng thái: đạt, trượt, không áp dụng, thiếu bằng chứng, lỗi.
Không áp dụng, thiếu bằng chứng và lỗi ra khỏi mẫu số của tỷ lệ đạt nhưng vẫn được đếm (C1).
Lỗi là lỗi của bộ chấm, không phải của agent, nên không bao giờ tính là trượt (C2).
Tiêu chí có thang điểm lưu điểm bên cạnh trạng thái; trạng thái đạt hoặc trượt suy ra từ ngưỡng của tiêu chí.

## 5. Hệ quả

Tỷ lệ đạt luôn đi kèm số ô của từng trạng thái.
File báo cáo của [ADR-0020](adr-0020-simulated-report-file.md) phải có trường trạng thái cho từng ô.

## 6. Xem lại khi

Hệ thống chấm thật gặp một trường hợp không thuộc năm trạng thái này.
