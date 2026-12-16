# Glossary: đánh giá agent

Glossary này là nguồn thuật ngữ chuẩn cho việc đánh giá chất lượng agent: tên nào được dùng, tên nào phải tránh, và mỗi khái niệm nghĩa là gì.
Luật vận hành (cách đo cụ thể, ngưỡng và luật kết luận) nằm ở [framework.md](rd/framework.md).
Trang này chỉ giữ tên và nghĩa, không chép lại luật.

## Luồng đánh giá

**Lượt đánh giá**:
Một lần chấm một agent theo khung hiện hành, từ mô tả agent tới đọc báo cáo.
_Avoid_: phiên chấm, lần chấm

**Kỳ vọng**:
Điều người dùng muốn agent làm được, phải tuân theo hoặc phải tránh.
Mỗi kỳ vọng nối tới một **tiêu chí** và **ca thử** kiểm nó.
_Avoid_: yêu cầu, mong muốn

**Tiêu chí**:
Một kiểm cụ thể thuộc một **nhóm tiêu chí**, áp dụng cho từng agent được chấm.
_Avoid_: hạng mục, rubric

**Nhóm tiêu chí**:
Một trong mười nhóm của danh mục chung để chấm agent theo từng khía cạnh chất lượng.
_Avoid_: hạng mục, nhóm

**Ca thử**:
Một tình huống đầu vào cụ thể mà agent phải xử lý trong một **lượt đánh giá**.
_Avoid_: test case, kịch bản

**Ô**:
Kết quả của một **tiêu chí** trên một **ca thử**.
_Avoid_: cell

**Lần chạy**:
Một lần agent thực thi các **ca thử** của một **lượt đánh giá**.
_Avoid_: phiên chạy

**Cách đo**:
Cách một **tiêu chí** được chấm: bằng mã, bằng **giám khảo AI**, hay bằng **người chấm**.
_Avoid_: cách chấm, phương pháp chấm

**Giám khảo AI**:
AI chấm một **tiêu chí** trên một **ca thử** theo đáp án tham chiếu hoặc hướng dẫn chấm.
_Avoid_: AI judge, model chấm

**Người chấm**:
Người chấm trực tiếp các **ca thử** để đối chiếu với **giám khảo AI**.
_Avoid_: annotator, người gán nhãn

**Mức khớp**:
Mức độ kết quả của **giám khảo AI** và **người chấm** trùng nhau trên cùng một **ca thử**.
_Avoid_: độ chính xác, độ tin cậy

**Điểm tổng**:
Một con số duy nhất tóm tắt kết quả của một **lượt đánh giá** khi báo cáo chọn hiện nó.
_Avoid_: điểm trung bình, điểm chung

## Vai trò

**Cổng**:
Vai trò của **nhóm tiêu chí** khiến **ca thử** trượt ngay khi tiêu chí trượt, không bù bằng nhóm khác.
_Avoid_: tiêu chí cứng

**Điểm**:
Vai trò của **nhóm tiêu chí** góp vào mức chất lượng theo ngưỡng riêng.
_Avoid_: điểm số

**Chẩn đoán**:
Vai trò của **nhóm tiêu chí** chỉ giải thích vì sao **ca thử** trượt, không quyết định kết quả.
_Avoid_: tham khảo

**Báo riêng**:
Vai trò của **nhóm tiêu chí** được hiện ở khu riêng của báo cáo, không gộp vào **kết luận**.
_Avoid_: báo cạnh

## Trạng thái ô

**Đạt**:
Trạng thái của **ô** khi **tiêu chí** được thỏa.
Tên Đạt cũng là một giá trị **kết luận** của báo cáo, ở tầng toàn lượt chứ không phải từng ô.
_Avoid_: pass

**Trượt**:
Trạng thái của **ô** khi **tiêu chí** không được thỏa.
_Avoid_: fail

**Không áp dụng**:
Trạng thái của **ô** khi **ca thử** không có gì để chấm theo **tiêu chí** đó.
_Avoid_: N/A

**Thiếu bằng chứng**:
Trạng thái của **ô** khi bản ghi thiếu phần cần để chấm **tiêu chí**.
_Avoid_: unknown

**Lỗi**:
Trạng thái của **ô** khi bộ chấm lỗi.
Ô lỗi không tính là ca trượt.
_Avoid_: error

## Kết luận

**Kết luận**:
Đạt hoặc **Chặn** của cả một **lượt đánh giá**, tính từ các **ca thử** theo luật cổng và ngưỡng hoàn thành.
_Avoid_: verdict

**Chặn**:
Giá trị **kết luận** khi có ít nhất một **ca thử** gây chặn theo luật kết luận.
_Avoid_: block, fail

## Lớp tiêu chí

**Kết quả**:
Lớp **nhóm tiêu chí** trả lời việc có thật sự xong không, câu trả lời có đúng và rõ không, và tốn bao nhiêu.
_Avoid_: lớp đầu ra

**Ràng buộc**:
Lớp **nhóm tiêu chí** gồm quy tắc, an toàn và công bằng mà agent phải theo kể cả khi làm xong việc.
_Avoid_: lớp giới hạn

**Quá trình**:
Lớp **nhóm tiêu chí** gồm cách agent làm việc trên đường tới kết quả, như dùng công cụ, lập kế hoạch và hội thoại.
_Avoid_: lớp hành vi

**Độ tin cậy**:
Lớp **nhóm tiêu chí** hỏi agent có giữ kết quả khi chạy lại hay gặp lỗi không.
_Avoid_: lớp ổn định

**Kiểm soát được**:
Lớp **nhóm tiêu chí** hỏi người dùng có duyệt hoặc dừng được hành động quan trọng của agent không.
_Avoid_: lớp quyền kiểm soát

## Mẫu và môi trường

**Agent mẫu**:
Agent mô phỏng dùng để thử khung đánh giá, hiện là trợ lý hoàn tiền mô phỏng.
_Avoid_: agent demo

**Môi trường giả lập**:
Thế giới có trạng thái mà agent thao tác trong **ca thử**, kiểm được trước và sau khi chạy.
_Avoid_: sandbox

**Mô phỏng**:
Tính chất của dữ liệu hoặc **lần chạy** không đến từ agent thật.
_Avoid_: giả lập (dùng cho **môi trường giả lập**)
