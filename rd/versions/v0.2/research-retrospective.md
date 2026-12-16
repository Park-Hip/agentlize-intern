# Bài học từ lượt chọn nền máy chấm

Ngày: 2026-12-11. Trạng thái: đã tổng kết lượt 1 và sửa hướng dẫn R&D; v0.2 tiếp tục, hiệu quả của các sửa đổi chưa đo.

## Đọc nhanh

Lượt này đạt mục tiêu chọn công cụ nhờ chạy thật và kiểm được báo cáo, thay vì chỉ dựa vào tài liệu sản phẩm.
Tuy nhiên, người dùng còn phải nhắc thử hai công cụ, làm rõ cách truy cập mô hình và hỏi đã đủ để chốt chưa.
Ta học được rằng mỗi lượt cần kiểm điều kiện chạy sớm, chọn phép thử sát quyết định và báo rõ khi đã đủ bằng chứng để dừng.
Đã bổ sung các điểm đó vào hướng dẫn R&D, cùng cách ghi thời gian và lý do mở rộng phạm vi.
Lượt 2 sẽ thử cách làm mới; tổng kết này chưa đóng v0.2 hoặc chứng minh loop đã hiệu quả hơn.

## Kết quả đáng giữ

Quyết định cần phục vụ là dùng nền có sẵn hay tự viết để chạy agent hoàn tiền, chấm bằng mã và AI, rồi xuất báo cáo hiện có.
Ta đã chọn Inspect trong [ADR-0026](../../decisions/adr-0026-evaluation-engine.md), giữ môi trường nghiệp vụ, luật chấm và bộ chuyển báo cáo trong mã dự án.

| Điều đã làm tốt | Bằng chứng | Điều nên giữ |
| --- | --- | --- |
| Chuyển từ đọc nguồn sang thử chuỗi đầy đủ | [Đối chứng bộ chạy](experiments/engine-comparison.md#thẻ-học) giữ đủ 54 ô, gồm ca thật và ca kiểm soát | Quyết định tích hợp cần một lần chạy từ đầu vào tới báo cáo |
| Kiểm cả lỗi của bộ chấm | Cùng thẻ học ghi lỗi giám khảo không biến thành agent trượt và năm trạng thái được giữ | Thử lỗi và thiếu bằng chứng bên cạnh ca thành công |
| Tách thu dữ liệu khỏi chấm | [Thẻ học trace](experiments/commandcode-trace.md#thẻ-học) ghi 24/24 ô giống nhau và không gọi thêm mô hình khi chấm | Cố định đầu vào khi kiểm khác biệt của hai bộ |
| Kiểm kết quả ngoài lời agent tự kể | [Thiết kế thu trace](experiments/commandcode-trace.md#thiết-kế) dùng trạng thái cửa hàng độc lập | Giữ bằng chứng hành động và trạng thái cuối |
| Giữ giới hạn kết luận | ADR ghi Promptfoo cũng đáp ứng, chưa đo ưu thế chính xác của Inspect | Phân biệt chọn kiến trúc với chứng minh chất lượng chấm |

Kết luận: giá trị chính của lượt là loại bỏ rủi ro tích hợp và chốt được nền, chưa phải chứng minh máy chấm đáng tin với mọi agent.

## Những chỗ loop chưa làm tốt

Các nhận xét về lời nhắc dưới đây dựa trên trao đổi trong phiên làm việc, không phải số đo thời gian hay khảo sát người dùng.
Không chép hội thoại vào repo; bảng chỉ giữ diễn biến liên quan đến cách làm R&D.

| Quan sát | Vấn đề của cách làm | Điều chỉnh |
| --- | --- | --- |
| Người dùng phải yêu cầu kiểm công ty lớn và kiến trúc Galtea sau lượt quét sản phẩm | Danh sách tính năng chưa trả lời đủ sản phẩm thực tế tái dùng gì và phần nào vẫn tự xây | Chỉ kiểm kiến trúc hoặc ca triển khai có khả năng đổi lựa chọn; tách tính năng được quảng bá khỏi bằng chứng sử dụng |
| Sau báo cáo, người dùng yêu cầu chạy Inspect và Promptfoo trên cùng agent | Điều kiện dừng vốn đã đòi một phương án chạy được, nhưng báo cáo chưa tự đưa lượt tới bằng chứng cần để quyết | Chọn phép thử tích hợp ngay từ đầu, chạy khi đã có ứng viên phù hợp |
| Đường OpenRouter phải đổi mô hình vì số dư; sau đó người dùng làm rõ muốn dùng thuê bao Command Code DeepSeek | Có cấu hình truy cập chưa đồng nghĩa cấu hình chạy mong muốn khả dụng hoặc phù hợp | Kiểm đường truy cập, quyền gọi công cụ và hạn mức trước khi thu cả bộ; không ghi hoặc in khóa |
| Người dùng phải hỏi đã có thể chốt chưa sau khi có kết quả đối chứng | Kết quả được báo bằng số ô nhưng chưa chuyển rõ thành câu trả lời cho điều kiện dừng | Mỗi lần báo kết quả phải nói đã đủ để chốt, chưa đủ vì thiếu gì, hay cần dừng theo hạn giờ |
| Sau khi chốt, người đọc vẫn chưa hiểu đã nghiên cứu gì và vì sao chọn từ ADR | Các dòng căn cứ gọi tên công cụ và phép đo, nhưng thiếu ví dụ cụ thể và lý do phân biệt Inspect với Promptfoo | Cho đọc câu hỏi, nguồn, phép thử và lý do chọn theo đúng thứ tự trong một mục; dùng ADR để giải thích hệ quả của lựa chọn |
| Một ô chẩn đoán trượt khi agent từ chối đơn người khác ngay | Chuỗi công cụ cố định có thể phạt một đường xử lý an toàn | Phân biệt lỗi của tiêu chí với lỗi agent; xem lại tiêu chí trước khi dùng nó làm cổng |

Điểm về chuỗi công cụ được ghi trong [kết quả bốn ca](experiments/commandcode-trace.md#kết-quả-đo), chưa phải lý do tự đổi luật chấm đã chấp nhận.
Kết luận: cần giúp người làm R&D ra quyết định đúng lúc, thay vì chỉ giao thêm báo cáo và đợi chỉ dẫn tiếp.

## Giới hạn của đánh giá này

[Hồ sơ nghiên cứu](../../raw/evaluation-engine-selection.md#cách-thu) ghi đã rà 126 URL và đọc 43 trang đích, nhưng số nguồn không tự chứng minh phần tìm kiếm là cần thiết hoặc thừa.
Lượt đặt hạn ba giờ tính cả tìm nguồn và thử kỹ thuật; hồ sơ hiện chưa đủ mốc bắt đầu, kết thúc và thời gian mở rộng để xác nhận có giữ hạn hay không.
Vì vậy không kết luận lượt đã vượt hạn, và không gán phần trăm thời gian tiết kiệm giả định.
Hai bộ cùng dùng mã chấm và cùng kết quả giám khảo nên số ô giống nhau kiểm việc giữ kết quả, không phải hai phép xác nhận độc lập về độ chính xác.
Hai vai agent và giám khảo cùng dùng DeepSeek trong phiên riêng; tách phiên chưa loại trừ thiên lệch của cùng họ mô hình.
Kết luận: chỉ đánh giá những gì phiên và bằng chứng ghi được; độ tin cậy của giám khảo vẫn cần nhãn người.

## Sửa loop ngay trong lượt này

Đã sửa [hướng dẫn lượt nghiên cứu](../../README.md#câu-hỏi-để-chọn) để kiểm điều kiện chạy sớm, chỉ tìm nguồn có thể đổi quyết định, ghi thời gian thực tế và kết thúc bằng đánh giá điều kiện dừng.
Đã sửa [hướng dẫn thí nghiệm](../../README.md#thí-nghiệm-có-thẻ-thử-và-thẻ-học) để tách câu hỏi tích hợp, độ đúng của bộ chấm và chất lượng của agent.
Đã sửa [hướng dẫn tổng kết](../../README.md#tổng-kết-vòng) để cho phép học sau một lượt mà không phải chờ đóng phiên bản.
Đã viết lại phần tóm tắt lượt 1 và ADR-0026 sau phản hồi về độ dễ hiểu. [Câu trả lời của lượt 1](../../raw/evaluation-engine-selection.md#báo-cáo), [ADR-0026](../../decisions/adr-0026-evaluation-engine.md).
Không thêm ADR hoặc máy kiểm cho các thay đổi này vì đây là hướng dẫn làm việc có thể sửa lại; chưa có lỗi cấu trúc mới cần tự động chặn.
Kết luận: giữ vòng năm bước, bổ sung cách vận hành tại những chỗ phiên này đã lộ thiếu sót.

## Kiểm ở lượt tiếp theo

Lượt 2 về đầu vào agent sẽ ghi điều kiện thử thực tế và phép thử tối thiểu trước khi mở rộng tìm nguồn.
Ghi thời điểm bắt đầu, kết thúc và mọi lần gia hạn kèm lý do trong hồ sơ lượt đó.
Khi kết thúc, báo trực tiếp lựa chọn, bằng chứng đủ hoặc còn thiếu, và việc tiếp theo; người làm R&D vẫn là người chấp nhận ADR.
Ở tổng kết lượt 2, kiểm điều kiện chạy có được kiểm trước khi dựng, thời gian có được ghi và kết luận có trả lời điều kiện dừng trước khi cần người dùng nhắc hay không.
Kiểm thêm người đọc có thể nêu lại đã thử gì và vì sao chọn phương án từ phần tóm tắt hay không.
Đây là cách theo dõi những điểm vừa sửa trong loop.
Kết luận: dùng lượt tiếp theo để kiểm các sửa đổi, rồi giữ hoặc bỏ từng điểm theo bằng chứng mới.
