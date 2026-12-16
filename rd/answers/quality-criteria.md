# Q-01 (tiêu chí chất lượng)

Ngày: 2026-12-11. Trạng thái: có hướng, chưa đo; nhiều nguồn độc lập đồng ý, nhưng khung chưa được áp lên agent thật nào.

## Đọc nhanh

Trả lời: chất lượng agent được chấm theo một danh mục mười nhóm tiêu chí, xếp trong năm lớp: kết quả, ràng buộc, quá trình, độ tin cậy và kiểm soát được.
Không nhóm nào áp dụng cho mọi agent, nên mỗi agent chọn nhóm áp dụng và gán cho mỗi nhóm một vai trò; ba nhóm mặc định là cổng: hoàn thành nhiệm vụ, tuân thủ, an toàn.

Còn mở: ranh giới giữa tuân thủ và an toàn còn mờ; bộ chuẩn ISO mới đọc qua bản tóm tắt; công bằng và minh bạch chưa có cách đo có nguồn.

## Mười nhóm tiêu chí trong năm lớp

**Chất lượng agent gồm mười nhóm tiêu chí xếp vào năm lớp, và không nhóm nào áp dụng cho mọi bối cảnh.**

- Hai bài tổng quan chia việc đánh giá agent theo hành vi nhìn từ người dùng, năng lực bên trong, độ tin cậy và an toàn ([Mohammadi](../raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi), [Yehudai](../raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-yehudai)).
- Công bằng, minh bạch và khả năng cho người can thiệp có trong hai khung chuẩn nhưng bị tư liệu sản phẩm bỏ sót ([ISO/IEC 25059](../raw/agent-quality-criteria.md#mô-hình-chất-lượng-isoiec-25059), [NIST AI RMF](../raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).
- NIST lưu ý không phải đặc tính nào cũng áp dụng cho mọi bối cảnh ([NIST AI RMF](../raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).

## Kết quả và ràng buộc quyết định đạt, quá trình để chẩn đoán

**Chỉ lớp kết quả và lớp ràng buộc quyết định đạt hay trượt; đạt mục tiêu bằng hành động trái quy tắc vẫn là trượt, và lớp quá trình dùng để giải thích vì sao.**

- Mohammadi coi năng lực bên trong là phần giải thích agent đạt mục tiêu bằng cách nào ([Mohammadi](../raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi)).
- Yehudai cho rằng đạt hoặc trượt ở cuối không đủ để chẩn đoán, và đề nghị trừ điểm khi agent thành công bằng hành động vi phạm quy tắc ([Yehudai](../raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-yehudai)).
- LangSmith chỉ khuyên so khớp chính xác đường đi khi quy trình có bước bắt buộc ([LangSmith](../raw/agent-evaluation-market.md#đánh-giá-chuỗi-hành-động-của-langsmith)).
- Giám khảo của Google Cloud từng đánh trượt việc agent đã làm đúng ([Google Cloud](../raw/company-agent-evaluation.md#bài-học-từ-developer-plugin-của-google-cloud)).
- tau-bench ghi rằng trạng thái cuối đúng chưa đủ, vì agent có thể trả hàng mà không xin xác nhận, trái quy tắc ([tau-bench](../raw/sample-agent-domain.md#cách-chấm-của-tau-bench)).

## Hoàn thành kiểm bằng trạng thái cuối

**Hoàn thành nhiệm vụ phải được kiểm bằng trạng thái cuối của hệ thống, không bằng lời agent tự báo.**

- tau-bench chấm bằng cách so trạng thái cơ sở dữ liệu cuối với trạng thái đích ([tau-bench](../raw/sample-agent-domain.md#cách-chấm-của-tau-bench)).
- SOP-Bench tách việc chạy xong khỏi việc làm đúng ([SOP-Bench](../raw/company-agent-evaluation.md#sop-bench-của-amazon)).
- Yehudai ghi nhận cách so trạng thái môi trường với trạng thái chuẩn ([Yehudai](../raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-yehudai)).
- DeepEval suy ra mức hoàn thành từ bản ghi bằng AI giám khảo, nên điểm đó chưa chứng minh trạng thái đã đổi ([DeepEval](../raw/agent-evaluation-market.md#phép-đo-hoàn-thành-nhiệm-vụ-của-deepeval)).
- Veris, tự công bố và chưa kiểm chứng, thấy agent tuân thủ quy tắc truy cập ở 98,9% lần gọi nhưng chỉ để tài khoản đúng trạng thái ở 57,4% ([Veris](../raw/agent-evaluation-new-products.md#veris)).

## Độ tin cậy cần nhiều lần chạy

**Độ tin cậy là nhóm tiêu chí riêng, chỉ đo được qua nhiều lần chạy và điều kiện biến đổi.**

- Anthropic phân biệt thành công ít nhất một lần với thành công ở mọi lần trong k lần thử; tỷ lệ đạt 75% mỗi lần cho xác suất đạt cả ba lần khoảng 42% ([Anthropic](../raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).
- Mohammadi coi thành công ở mọi lần là thước đo ổn định cho việc quan trọng ([Mohammadi](../raw/agent-quality-criteria.md#khảo-sát-đánh-giá-agent-của-mohammadi)).
- NIST tính cả đầu vào diễn đạt khác và công cụ trả lỗi vào khả năng chịu lỗi ([NIST AI RMF](../raw/agent-quality-criteria.md#đặc-tính-đáng-tin-cậy-của-nist-ai-rmf)).
- CRMArena-Pro thấy tỷ lệ thành công giảm xuống 35% khi chuyển sang hội thoại nhiều lượt ([CRMArena-Pro](../raw/company-agent-evaluation.md#bài-báo-crmarena-pro-của-salesforce)).

## Nghiệp vụ hoàn tiền đủ ba loại bằng chứng

**Nghiệp vụ chăm sóc khách hàng có hoàn tiền cho thấy đủ ba loại bằng chứng của việc chấm: trạng thái cuối, quy tắc bắt buộc và lời trả lời.**

- tau-bench dựng một cửa hàng mô phỏng có đổi trả và hoàn tiền, với quy tắc xác minh danh tính, xin xác nhận trước khi ghi dữ liệu và từ chối yêu cầu về người dùng khác ([tau-bench](../raw/sample-agent-domain.md#miền-bán-lẻ-của-tau-bench)).
- tau-bench chấm bằng trạng thái cơ sở dữ liệu cuối cộng với thông tin bắt buộc trong câu trả lời ([tau-bench](../raw/sample-agent-domain.md#cách-chấm-của-tau-bench)).
- Anthropic dùng agent hỗ trợ xác minh khách rồi hoàn tiền làm ví dụ cho điểm từng phần ([Anthropic](../raw/agent-quality-measurement.md#cách-chấm-của-anthropic)).

## Đã tìm hiểu

Đã tìm hiểu: [lượt tiêu chí chất lượng](../raw/agent-quality-criteria.md) với hai bài tổng quan và hai bộ chuẩn, [lượt nghiệp vụ agent mẫu](../raw/sample-agent-domain.md), bốn lượt quét rộng đã đóng băng trong [raw/](../raw/README.md#mục-lục).

Trong khung: [mười nhóm tiêu chí](../framework.md#mười-nhóm-tiêu-chí) và [áp dụng cho trợ lý hoàn tiền](../framework.md#áp-dụng-cho-trợ-lý-hoàn-tiền).
