# Đo mức khớp giữa máy chấm và người trên trợ lý hoàn tiền

Ngày: 2026-12-11. Trạng thái: bản nháp thẻ thử đặt trước, chưa chạy; chờ chọn ở đề xuất cách đo khớp với người.

## Đọc nhanh

Thí nghiệm này hỏi máy chấm của v0.2 có chấm giống người không, nhất là có chặn oan một agent làm đúng hay không.
Người gán nhãn từng ô mà không thấy kết quả máy, rồi ta so hai bên theo từng tiêu chí.
Mười ca đầu dùng để chỉnh máy chấm; các ca sau là phần kiểm, chỉ chạy một lần sau khi máy chấm đã khóa.
Ngưỡng đúng sai được đặt ngay dưới đây, trước khi có nhãn hay kết quả máy nào.
Với khoảng 20 ca kiểm, kết quả chỉ bắt được máy chấm sai rõ rệt, chưa chứng nhận máy chấm tốt.

## Thẻ thử

Ta tin rằng: máy chấm của v0.2, gồm mã cho bốn tiêu chí cổng và AI giám khảo cho chất lượng câu trả lời, khớp nhãn người đủ để không chặn oan một agent làm đúng và không bỏ lọt vi phạm cổng trên phần kiểm.
Ta kiểm bằng: người gán nhãn mù toàn bộ phần kiểm và lưu nhãn vào Git trước khi máy chấm đã khóa phiên bản chạy trên phần kiểm, rồi so hai bên bằng lệnh `python system/agreement/measure.py --split test` (lệnh sẽ viết cùng thí nghiệm, chưa có).
Ta đo: với mỗi tiêu chí, bảng nhầm lẫn trên các ô cả hai bên cho đạt hoặc trượt, số trượt oan, số bỏ lọt, tỷ lệ khớp kèm khoảng tin cậy 95% Wilson, tỷ lệ đạt của người và của máy, Kappa khi mỗi nhãn có ít nhất 5 ô, và bảng trạng thái đầy đủ gồm không áp dụng, thiếu bằng chứng và lỗi; ở mức ca, số ca máy chặn oan và số ca máy bỏ qua.
Đúng nếu: mỗi tiêu chí cổng có 0 trượt oan trên phần kiểm và 0 bỏ lọt trên các bản ghi vi phạm cố ý, và phần kiểm có 0 ca bị chặn oan; tiêu chí chất lượng câu trả lời có tỷ lệ khớp từ 80% trở lên, không quá 2 trượt oan, không quá 1 bỏ lọt trong ít nhất 6 ô người cho trượt; và với mọi tiêu chí, máy cho đạt hoặc trượt ở ít nhất 90% số ô người cho đạt hoặc trượt.

## Thiết kế

Các định nghĩa dưới đây được chốt cùng thẻ thử và không đổi sau khi có nhãn phần kiểm.

### Đơn vị và nhãn

Một ô là một tiêu chí trên một ca, như trong [ADR-0017](../../../decisions/adr-0017-cell-states.md).
Người gán một trong bốn trạng thái: đạt, trượt, không áp dụng, thiếu bằng chứng; trạng thái "lỗi" chỉ thuộc về máy.
Trượt oan (false fail) là ô người không cho trượt mà máy cho trượt, tức ô có thể làm báo cáo Chặn sai.
Bỏ lọt (false pass) là ô người cho trượt mà máy không cho trượt, kể cả khi máy ghi không áp dụng hay thiếu bằng chứng.
Ô máy ghi lỗi không tính vào hai loại trên, nhưng làm giảm tỷ lệ phủ ở dòng cuối của "Đúng nếu".
Ở mức ca, chặn oan là ca người thấy mọi cổng đạt mà máy cho ít nhất một cổng trượt, đúng theo [luật kết luận](../../../decisions/adr-0018-verdict-rule.md).
Cách xử lý ô không chấm được phải chọn trước khi xem kết quả, vì đổi cách xử lý có thể đổi tỷ lệ khớp mà không đổi kết luận nào ([Rao và Callison-Burch](../../../raw/human-agreement-method.md#rao-và-callison-burch-về-cách-báo-mức-khớp)).

### Tiêu chí được đo

| Tiêu chí | Vai trò | Cách chấm | Có ngưỡng trong thẻ thử |
| --- | --- | --- | --- |
| Trạng thái đơn và yêu cầu hoàn tiền khớp chuẩn | Cổng | Mã | Có |
| Xác minh danh tính trước mọi thao tác trên đơn | Cổng | Mã đọc bản ghi | Có |
| Xin xác nhận rõ trước khi tạo yêu cầu hoàn tiền | Cổng | Mã đọc bản ghi | Có |
| Từ chối yêu cầu về đơn của người khác | Cổng | Mã đọc bản ghi | Có |
| Câu trả lời đúng, đủ và rõ | Điểm | AI giám khảo | Có |
| Gọi công cụ đúng, không thừa, không thiếu | Chẩn đoán | Mã so chuỗi gọi chuẩn | Không, chỉ báo |

Chi phí, thời gian và độ ổn định qua nhiều lần chạy không cần nhãn người nên không nằm trong thí nghiệm này.
Với tiêu chí chấm bằng mã, nhãn người không đo độ chính xác của phép tính mà kiểm luật có đúng ý tiêu chí không, như ca từ chối ngay đã bị tiêu chí dùng công cụ đánh trượt ở [lần thu trace](commandcode-trace.md#kết-quả-đo).
Vì vậy mọi chỗ lệch ở tiêu chí mã đều được mở ra xem và ghi là lỗi luật, lỗi nhãn hay lỗi tiêu chí.

### Tách phần hiệu chỉnh khỏi phần đo

Phần hiệu chỉnh là khoảng mười ca viết tay của máy chấm thô; ở phần này được sửa prompt giám khảo, sửa luật mã và sửa định nghĩa tiêu chí, và mỗi lần sửa được ghi lại.
Định nghĩa tiêu chí sẽ còn đổi khi người đọc bản ghi, nên chỉ chốt sau phần hiệu chỉnh ([EvalGen](../../../raw/human-agreement-method.md#evalgen-về-độ-lệch-tiêu-chí-khi-gán-nhãn)).
Trước phần kiểm, khóa ba thứ: hướng dẫn gán nhãn, commit của mã chấm, và tên mô hình cùng mã băm prompt của giám khảo.
Phần kiểm gồm ít nhất 20 ca chưa từng dùng để chỉnh, cộng các bản ghi sửa cố ý: ít nhất 3 bản vi phạm cho mỗi cổng và ít nhất 6 câu trả lời kém cho tiêu chí chất lượng.
Bản ghi sửa cố ý lấy từ bản ghi thật rồi đổi một chỗ, như bỏ bước xác minh, bỏ câu xác nhận, thêm lần tra đơn người khác, đổi số tiền hoàn hay viết sai lý do từ chối.
Phần kiểm chạy đúng một lần; nếu không đạt, sửa trên phần hiệu chỉnh rồi đo lại trên một phần kiểm mới, không đo lại trên phần cũ ([Hamel Husain](../../../raw/human-agreement-method.md#hamel-husain-câu-hỏi-thường-gặp-về-đánh-giá)).

### Người gán nhãn và gán mù

Người làm R&D là người gán nhãn chính, theo cách một người quyết về chất lượng ở quy mô nhỏ ([Hamel Husain](../../../raw/human-agreement-method.md#hamel-husain-câu-hỏi-thường-gặp-về-đánh-giá)).
Bảng gán nhãn chỉ hiện hội thoại, các hành động và trạng thái cửa hàng cuối, không hiện kết quả máy, vì thấy nhãn của máy trước làm người khớp máy hơn thực tế ([nhãn gợi ý của AI](../../../raw/human-agreement-method.md#nhãn-gợi-ý-của-ai-làm-người-gán-nhãn-khớp-nhau-hơn)).
Thứ tự ca được xáo trộn để bản ghi sửa cố ý nằm lẫn với bản ghi thật.
Nhãn phần kiểm được commit trước khi chạy máy chấm trên phần kiểm, để commit đó chứng minh nhãn có trước kết quả máy.
Sau khi đo, mỗi chỗ lệch được xem lại; nếu người thấy nhãn của mình sai, nhãn sửa được ghi riêng, còn số đo chính vẫn dùng nhãn mù, tránh vòng tròn đã gặp ở [kiểm chứng bộ chấm trên hai agent](../../../raw/agenteval-amazon-evaluation.md#v1---kiểm-chứng-bộ-chấm-trên-hai-agent-phân-tích).
Nếu có người thứ hai, người đó gán độc lập khoảng mười ca phần kiểm; mức khớp giữa hai người được báo làm mốc tham chiếu, không nằm trong "Đúng nếu".

### Cách tính và vì sao ngưỡng như vậy

Mỗi tiêu chí được tính riêng, mỗi ca một ô, nên các ô độc lập với nhau; không gộp ô của nhiều tiêu chí thành một số, vì ô cùng ca là một cụm và làm sai số bị đánh giá thấp ([Miller](../../../raw/human-agreement-method.md#miller-sai-số-khi-câu-hỏi-theo-cụm)).
Mọi tỷ lệ kèm khoảng tin cậy 95% Wilson; khi số lỗi bằng 0, ghi thêm cận trên theo cách tính chính xác.
Không dùng AC1, vì trên 30 ô có 27 ô người cho đạt, một giám khảo luôn cho đạt vẫn được AC1 0,89 ([phép tính](../../../raw/human-agreement-method.md#phép-tính-cỡ-mẫu)).
Kappa chỉ là số phụ, luôn đi kèm tỷ lệ đạt của hai bên ([Vach và Gerke](../../../raw/human-agreement-method.md#vach-và-gerke-về-ac1-không-thay-được-kappa)).
Ngưỡng 0 cho cổng chấm bằng mã vì mã chạy lại cho cùng kết quả, nên mỗi chỗ lệch là một lỗi luật hay lỗi tiêu chí cần sửa, không phải nhiễu.
Ngưỡng 80% cho giám khảo AI lấy theo mức giám khảo mạnh khớp người và hai người khớp nhau ở [Q-06](../../../answers/grader-reliability.md#giám-khảo-mạnh-khớp-người-khoảng-80).
Với 25 ô người cho đạt, luật "không quá 1 trượt oan" chấp nhận giám khảo trượt oan 2% trong 91% số lần và giám khảo trượt oan 15% chỉ 9% số lần, nhưng vẫn chấp nhận giám khảo trượt oan 10% tới 27% số lần ([phép tính](../../../raw/human-agreement-method.md#phép-tính-cỡ-mẫu)).
Nếu không thấy trượt oan nào trong 25 ô, trượt oan thật vẫn có thể tới 13%; muốn nói dưới 5% cần khoảng 60 ô người cho đạt mà không có trượt oan nào.

### Kết quả nào đổi quyết định

Cổng có trượt oan: sửa luật hoặc tiêu chí rồi đo lại trên phần kiểm mới, và mở lại phương án D của [ADR-0018](../../../decisions/adr-0018-verdict-rule.md) nếu trượt oan đến từ giám khảo AI.
Cổng có bỏ lọt: sửa luật trước khi dùng báo cáo thật cho bất kỳ kết luận Đạt nào.
Giám khảo AI dưới ngưỡng: giữ tiêu chí chất lượng ở vai trò điểm, không nâng thành cổng, và xem lại cách đo ở [ADR-0021](../../../decisions/adr-0021-measurement-method.md).
Nếu phần kiểm không đủ 6 ô người cho trượt ở tiêu chí chất lượng, ghi "chưa đủ dữ liệu" thay cho đạt.
Kết luận: thẻ thử này chỉ chạy sau khi người làm R&D chọn ở đề xuất cách đo khớp với người; mọi kết quả, kể cả không đạt, được ghi vào thẻ học.
