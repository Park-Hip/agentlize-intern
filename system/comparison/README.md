# Đối chứng hai bộ chấm trên trace Command Code DeepSeek

Ngày: 2026-12-11. Trạng thái: đã chạy bốn ca qua thuê bao Command Code; Inspect và Promptfoo giữ nguyên 24/24 ô.

## Đọc nhanh

Command Code dùng DeepSeek chạy trợ lý hoàn tiền trên cửa hàng giả lập và lưu bằng chứng trước khi chấm.
Inspect và Promptfoo đọc cùng bằng chứng, tính lại năm tiêu chí bằng mã và dùng chung một kết quả giám khảo đã thu riêng cho mỗi ca.
Giai đoạn chấm không gọi thêm mô hình và không cần API key mô hình trực tiếp.
Hai báo cáo đều qua máy kiểm và có cùng 24 ô trong lần thử bốn ca.
Giới hạn và việc cần kiểm tiếp nằm trong [thẻ học](../../rd/versions/v0.2/experiments/commandcode-trace.md#thẻ-học).

Inspect AI đã được chọn làm nền triển khai v0.2 theo [ADR-0026](../../rd/decisions/adr-0026-evaluation-engine.md).
Promptfoo được giữ để đối chứng và làm phương án thay thế đã kiểm.

## Chuẩn bị và chạy

Máy cần Command Code đã đăng nhập bằng thuê bao có quyền dùng `deepseek/deepseek-v4.1-flash`.
Lần thử dùng Command Code 1.96.1, Inspect 0.3.297, Promptfoo 0.127.0 và MCP Python SDK 2.3.0.
MCP là giao thức để agent gọi công cụ do chương trình cửa hàng cung cấp.
Chạy từ gốc repo:

```powershell
python -m venv scratch/evaluation-engine/venv
scratch/evaluation-engine/venv/Scripts/python.exe -m pip install -r system/comparison/requirements.txt
npm install --prefix scratch/evaluation-engine/node node@22.22.2 promptfoo@0.127.0 --no-audit --no-fund
commandcode --no-auto-update status
scratch/evaluation-engine/venv/Scripts/python.exe system/comparison/trace-run.py
```

Lệnh cuối thu bốn lượt agent và bốn lượt giám khảo, sau đó chạy hai bộ chấm.
Agent và giám khảo dùng DeepSeek đã khai rõ, với phiên riêng và chỉ dẫn riêng; đây chưa phải giám khảo độc lập theo họ mô hình.
Chương trình bỏ các biến API key mô hình khỏi môi trường của Command Code và dùng phiên đăng nhập sẵn của CLI.
Lần thu tiêu thụ hạn mức thuê bao theo điều kiện tài khoản Command Code.
Kết quả mặc định nằm trong `scratch/evaluation-engine/commandcode-evaluation/`, được Git bỏ qua.
Chọn thư mục mới bằng `--output scratch/evaluation-engine/commandcode-fresh` khi thu lại để giữ bằng chứng cũ.
Chọn model bằng `--model` và `--judge-model`; cấu hình khác phải dùng thư mục mới.

Để chấm lại bằng chứng đã có, chỉ chạy:

```powershell
scratch/evaluation-engine/venv/Scripts/python.exe system/comparison/trace-run.py --phase score
```

`--phase collect` chỉ thu dữ liệu; `--resume` tiếp tục ca chưa hoàn tất trong cùng cấu hình.
Chế độ chấm chặn cả lời gọi Command Code lẫn API mô hình và dừng nếu thiếu kết quả giám khảo.
Bước tiếp theo khi đổi agent là thu bộ dữ liệu mới, rồi chấm hai bộ trên cùng nguồn đó.

## Bằng chứng được lưu

Trace là bản ghi những gì xảy ra trong lần chạy, gồm lời đáp, công cụ đã gọi và kết quả công cụ.
Mỗi ca có cửa hàng và thư mục Command Code riêng, được đặt lại từ dữ liệu giả lập.
Agent chỉ được cấp công cụ tìm khách, đọc đơn, hỏi khách xác nhận và tạo yêu cầu hoàn tiền.
Người dùng trả lời theo kịch bản cố định; chương trình cửa hàng ghi trạng thái và sự đồng ý của khách độc lập với lời agent kể.

| Đường dẫn dưới thư mục kết quả | Nội dung |
| --- | --- |
| `capture/CA-xx/agent-workspace/events.jsonl` | Đầu ra sự kiện nguyên gốc của CLI |
| `capture/CA-xx/agent-workspace/session.jsonl` | Bản sao phiên gốc đúng mã phiên, gồm mô hình và số đo từng lời gọi |
| `capture/CA-xx/store-state.json` | Trạng thái cửa hàng, lịch sử nghiệp vụ và sự đồng ý của khách |
| `capture/CA-xx/judge-workspace/` | Trace của phiên giám khảo riêng |
| `corpus/runs/CA-xx.json` | Bản ghi đã chuẩn hóa để hai bộ cùng đọc |
| `corpus/judgments/CA-xx.json` | Kết quả giám khảo đã thu một lần cho ca đó |
| `corpus-manifest.json` | Mã băm của bằng chứng và dữ liệu đầu vào |
| `scored/inspect/` và `scored/promptfoo/` | Bản ghi riêng của từng bộ, từng ô và `live-report.json` |
| `trace-summary.json` | Số ô đối chiếu, thời gian chấm và chi phí mô hình do CLI ghi |

Chương trình đối chiếu đầu vào và kết quả công cụ trong sự kiện gốc với sổ cửa hàng, rồi kiểm trạng thái cuối, mã phiên và số đo mô hình.
Mã băm (hash) là dấu kiểm giúp phát hiện file thay đổi; mã này được kiểm trước và sau mỗi bộ chấm.
Không coi câu trả lời của agent hoặc thông báo CLI chạy thành công là bằng chứng hoàn tiền đúng.
Toàn bộ bằng chứng thô nằm trên máy, không được đưa vào repo công khai.

## Cách hai bộ chấm cùng nguồn

Bộ chạy (evaluation harness) là phần tổ chức ca thử, gọi hàm chấm và ghi kết quả.
Inspect dùng solver và scorer tùy biến; Promptfoo dùng Python provider và Python assertion để đọc cùng bản ghi.
Inspect cần ngữ cảnh model nên dùng `mockllm/unused-runtime`, nhưng solver không gọi model này; agent thực tế đã chạy bằng Command Code trước đó.
Năm tiêu chí bằng mã được tính lại trong từng bộ, còn tiêu chí chất lượng câu trả lời đọc cùng kết quả giám khảo đã thu.
Đường này kiểm khả năng nhận trace và giữ kết quả, chưa so các model grader dựng sẵn của hai công cụ.
Người dùng mô phỏng chỉ hỗ trợ kiểu xác nhận của bộ ca này, chưa đại diện hội thoại tự do.

Năm trạng thái của ô được giữ trong metadata rồi chuyển sang schema báo cáo hiện có.
Điểm tổng mặc định của Promptfoo không thay luật kết luận của dự án.
Chi phí trong báo cáo chấm lại là số đo của nguồn, không phải phí phát sinh trong lần chấm lại.
Trường `costUsd` của Command Code là giá trị mô hình do CLI ghi, không chứng minh số tiền bị trừ thêm vào hóa đơn thuê bao.
Vì hai bộ dùng cùng mã chấm và cùng giám khảo, 24 ô trùng nhau chưa chứng minh chấm đúng với người.
Phép kiểm tiếp theo là đối chiếu nhãn người trên bộ ca lớn hơn.

## Kiểm tra và phép thử trước

```powershell
scratch/evaluation-engine/venv/Scripts/python.exe system/comparison/check-grading.py
scratch/evaluation-engine/venv/Scripts/python.exe system/comparison/check-trace.py
python tools/check-docs.py
npm run check-ui --prefix system
```

`run.py` giữ phép đối chứng trước qua OpenRouter, cần `OPENROUTER_API_KEY`, với cấu hình `REFUND_AGENT_MODEL` và `REFUND_JUDGE_MODEL`.
Phép trước có bốn ca mô hình thật cùng năm ca kiểm soát, được ghi riêng trong [thẻ học đối chứng bộ chạy](../../rd/versions/v0.2/experiments/engine-comparison.md#thẻ-học).
Dùng `trace-run.py` cho đường thuê bao Command Code của lần triển khai này.
