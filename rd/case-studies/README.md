# Hồ sơ nghiên cứu theo case

Ngày: 2026-12-10. Trạng thái: bốn hồ sơ tham chiếu cho việc xây khung đánh giá; chưa dùng thử sản phẩm.

## Đọc nhanh

Mỗi file giữ nghiên cứu của một trường hợp cụ thể.
Các hồ sơ giúp xác định cách chọn tiêu chí, thu bằng chứng, chấm và kiểm chứng kết quả.
Microsoft AgentEval cùng Amazon được biên tập từ nghiên cứu trước.
Galtea và Foundry có hai lượt nghiên cứu sâu riêng bằng TinyFish.
Bước tiếp theo là rút phát hiện cho các câu hỏi của v0.1 vào mục "Phát hiện" của từng hồ sơ.

## Mục lục

| Case | Câu hỏi chính | Hồ sơ |
| --- | --- | --- |
| Microsoft AgentEval | Sinh tiêu chí theo nhiệm vụ và kiểm chứng người chấm tự động thế nào? | [AgentEval](agenteval.md) |
| Amazon | Đưa đánh giá vào phát triển, phát hành và theo dõi vận hành thế nào? | [Amazon](amazon-agent-evaluation.md) |
| Galtea | Chuyển đặc tả thành phép đo, ca thử và phiên bản giám khảo thế nào? | [Galtea](galtea.md) |
| Foundry Rubric Evaluators | Chấm theo thang điểm hoặc điều kiện bắt buộc, xử lý trọng số và mục không áp dụng thế nào? | [Foundry](foundry-rubric-evaluators.md) |

Mỗi hồ sơ phải giữ đầu vào, đầu ra, phương pháp, bằng chứng, giới hạn và câu hỏi chưa giải quyết được.

## Đơn vị lưu và dấu vết

Thư mục [raw/](../raw/README.md) giữ bản nghiên cứu theo lượt; thư mục này tổ chức nội dung theo case.
Một bản raw có thể cung cấp bằng chứng cho nhiều case.
Một case có thể được cập nhật qua nhiều lượt nghiên cứu nhưng vẫn có một file chính, không đặt số phiên bản trong tên.
Tài liệu phải phân biệt mô tả của bên cung cấp, quan sát đã xác minh và đề xuất của người nghiên cứu.

Mỗi case có một phiên Claude Code riêng, được cấu hình `claude-opus-5-5` với effort `high`.
Galtea và Foundry có thêm hai research run TinyFish deep độc lập.
Claude lập yêu cầu nghiên cứu, rà nguồn cùng kết quả TinyFish và biên tập hồ sơ.
Mô hình nội bộ của TinyFish do dịch vụ quản lý; API đã dùng không có tham số chọn mô hình đó.
Nhật ký phiên, báo cáo công cụ và kết quả kiểm nguồn được giữ tại `scratch/case-study-research/`, không được Git theo dõi.

## Hồ sơ là tầng phát hiện

Mỗi hồ sơ có một mục `## Phát hiện`, trong đó mỗi phát hiện là một mục `### F1`, `### F2`...
Một phát hiện là một điều quan sát được từ nguồn, viết trong một hai câu, kèm ít nhất một link tới nguồn gốc hoặc tới mục tương ứng trong `raw/`.
Nhận định trong [insights.md](../insights.md) link thẳng tới phát hiện, ví dụ `case-studies/galtea.md#f2`.
Nguồn thuộc một case chỉ có phát hiện trong hồ sơ đó, để mỗi điều chỉ được viết một lần.
Số phát hiện không đổi khi đã có nhận định link tới; phát hiện bị bác bỏ thì sửa nội dung và ghi lý do.

Case study là đầu vào cho việc rút phát hiện và thử nghiệm; kết luận của case chỉ thành quyết định khi được ghi thành một ADR trong [decisions/](../decisions/README.md).
Bước tiếp theo là chỉ rút những phát hiện mà giả thuyết hoặc thí nghiệm của [kế hoạch v0.1](../versions/v0.1/plan.md) cần.
