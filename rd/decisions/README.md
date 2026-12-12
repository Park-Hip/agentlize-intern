# Quyết định

Ngày: 2026-12-11. Trạng thái: chỉ giữ quyết định đổi cách chấm hoặc khó đảo ngược; nhiều kết luận còn dựa vào suy luận chưa đo, xem cột "Căn cứ yếu nhất".

## Đọc nhanh

- Mỗi quyết định lớn của dự án là một file ADR (bản ghi quyết định, architecture decision record) trong thư mục này.
- Quyết định lớn là quyết định đổi cách chấm agent hoặc khó đảo ngược; lựa chọn nhỏ hơn chỉ là một dòng trong `plan.md` hoặc `system/README.md`.
- Quyết định đi từ đề xuất sang đã chấp nhận khi được duyệt; nếu vòng có thí nghiệm, kèm số đo của ta.
- Mỗi ADR có bảng căn cứ: mỗi lý do trỏ tới bằng chứng, một ràng buộc của dự án, hoặc ghi thẳng là suy luận của ta.
- Cột "Căn cứ yếu nhất" cho biết lý do yếu nhất mà kết luận của ADR dựa vào, để thấy ngay quyết định nào còn đứng trên suy luận.
- ADR giữ lý do; khung đánh giá hiện hành nằm ở [framework.md](../framework.md).

## Danh mục

| Mã | Quyết định | Căn cứ yếu nhất | Trạng thái |
| --- | --- | --- | --- |
| [ADR-0014](adr-0014-sample-refund-agent.md) | Agent mẫu là trợ lý hoàn tiền mô phỏng | Thấp | Đã chấp nhận |
| [ADR-0015](adr-0015-criteria-and-roles.md) | Mười nhóm tiêu chí, mỗi nhóm một vai trò, ba nhóm là cổng | Vừa | Đã chấp nhận |
| [ADR-0017](adr-0017-cell-states.md) | Mỗi ô có một trong năm trạng thái | Vừa | Đã chấp nhận |
| [ADR-0018](adr-0018-verdict-rule.md) | Kết luận theo cổng, không có trọng số mặc định | Thấp | Đã chấp nhận |
| [ADR-0020](adr-0020-simulated-report-file.md) | Giao diện đọc kết quả từ một file báo cáo JSON | Thấp | Đã chấp nhận |
| [ADR-0021](adr-0021-measurement-method.md) | Chọn cách đo của từng tiêu chí theo bằng chứng | Vừa | Đã chấp nhận |
| [ADR-0023](adr-0023-sample-agent-criteria.md) | Bảy nhóm tiêu chí áp dụng cho trợ lý hoàn tiền | Thấp | Đã chấp nhận |
| [ADR-0031](adr-0031-expectation-led-agent-page.md) | Kỳ vọng nối tới tiêu chí và ca thử trên trang agent năm tab | Thấp | Đã chấp nhận |
| [ADR-0025](adr-0025-answers-before-process.md) | Trình bày câu trả lời trước quy trình, và chỉ ghi ADR cho quyết định lớn | Thấp | Đã chấp nhận |

ADR-0001 đến ADR-0013 thuộc giai đoạn trước và nằm ở `archive/product/docs/adr/`.

## Đã xóa

ADR bị thay hoặc không còn là quyết định lớn thì được xóa, theo [ADR-0025](adr-0025-answers-before-process.md).
Số của nó được giữ ở bảng dưới và không dùng lại; nội dung cũ xem bằng `git log --all -- rd/decisions/<tên file>`.

| Mã | Quyết định | Vì sao xóa |
| --- | --- | --- |
| ADR-0016 | Năm màn hình theo thứ tự chấm | Bị thay bởi [ADR-0024 (đã thay bởi ADR-0031)](adr-0031-expectation-led-agent-page.md) |
| ADR-0019 | Hướng dẫn từng bước làm nổi từng vùng của giao diện | Bị thay bởi [ADR-0024 (đã thay bởi ADR-0031)](adr-0031-expectation-led-agent-page.md) |
| ADR-0024 | Luồng sáu màn của v0.1 | Bị thay bởi [ADR-0031](adr-0031-expectation-led-agent-page.md) |
| ADR-0022 | Giao diện v0.1 là một trang web tĩnh không cần bước build | Lựa chọn kỹ thuật dễ đảo ngược, nay là một dòng trong [system/README.md](../../system/README.md#thành-phần) |

## Trạng thái

| Trạng thái | Nghĩa |
| --- | --- |
| Đề xuất | Có căn cứ từ nguồn hoặc suy luận, chưa được duyệt |
| Đã chấp nhận | Người làm R&D đã duyệt; ghi ngày, lý do, và số đo nếu có, ở dòng trạng thái |

Dòng trạng thái của file và cột trạng thái ở bảng trên phải khớp nhau.

## Căn cứ

Mỗi dòng của bảng căn cứ có mã `C1`, `C2`..., một điều ta dựa vào, bằng chứng và độ tin.
Cột bằng chứng là một trong ba loại:

| Loại | Cột bằng chứng ghi | Độ tin |
| --- | --- | --- |
| Bằng chứng | Link tới một ý trong [answers.md](../answers.md), phát hiện `### FN` của hồ sơ case, mục nguồn có dòng `Nguồn:` trong `raw/`, hoặc thẻ học | Không cao hơn độ tin của bằng chứng: vừa với một ý, cao với thẻ học hoặc ý có thẻ học, thấp với một phát hiện đơn lẻ |
| Ràng buộc | `Ràng buộc:` kèm link tới yêu cầu của dự án, kế hoạch vòng, câu hỏi hoặc ADR khác | Ràng buộc |
| Suy luận | `Suy luận của ta` | Thấp |

Bảng tổng hợp hay đề xuất của ta trong `raw/` không phải bằng chứng; cần ý nào thì link tới mục nguồn hoặc ý trong `answers.md` chứa ý đó.
Ô "Được" của phương án chọn và ô "Mất" của mỗi phương án bị loại nêu lý do bằng mã C.
Dòng "Kết luận" nêu các mã C mà lựa chọn dựa vào; căn cứ yếu nhất trong các mã đó là giá trị của cột "Căn cứ yếu nhất".
Thứ tự từ mạnh tới yếu là ràng buộc, cao, vừa, thấp.
Một ADR có kết luận dựa vào suy luận vẫn được duyệt, nhưng dòng trạng thái ghi rõ "chưa đo".

## Cách viết

Tên file là `adr-NNNN-<slug>.md`, số tăng dần và không dùng lại.
Mỗi file theo khung:

```markdown
# ADR-NNNN: <Quyết định trong một câu>

Ngày: YYYY-MM-DD. Trạng thái: đề xuất; <đang chờ gì>.

## Đọc nhanh

- Vấn đề, quyết định, hệ quả và việc tiếp theo, mỗi ý một câu.
- Căn cứ: <độ mạnh của các lý do trong một câu, nói rõ ý nào là suy luận>.

## 1. Bối cảnh

Quyết định này phục vụ Q-NN (tên ngắn).
<Vấn đề trong vài câu; lý do đặt ở bảng căn cứ, không viết lại ở đây.>

## 2. Căn cứ

| Mã | Điều ta dựa vào | Bằng chứng | Độ tin |
| --- | --- | --- | --- |
| C1 | <một ý> | [<tên ý>](../answers.md#<tên-ý>) | Vừa |
| C2 | <một ý> | Ràng buộc: <link> | Ràng buộc |
| C3 | <một ý> | Suy luận của ta | Thấp |

## 3. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. <...> | <...> (C1) | <...> (C3) | **Chọn** |
| B. <...> | <...> | <...> (C2) | Loại |

**Kết luận:** chọn A vì <...> (C1, C3).

## 4. Quyết định

Ta sẽ <...>.

## 5. Hệ quả

<Cả hệ quả tốt lẫn xấu; hệ quả thường là bối cảnh của ADR sau.>

## 6. Xem lại khi

<Điều kiện làm quyết định này cần xem lại.>
```

Khi một quyết định được duyệt, sửa dòng trạng thái thành `Trạng thái: đã chấp nhận ngày YYYY-MM-DD; <lý do, kèm số đo nếu vòng có thí nghiệm>.` và sửa cột ở bảng trên; nếu kết luận dựa vào suy luận, dòng trạng thái ghi thêm "chưa đo".
Khi một quyết định bị thay, ADR mới ghi trong phần bối cảnh nó thay ADR nào; ADR cũ được xóa và thêm vào bảng "Đã xóa".
PR nào đổi khung đánh giá thì sửa cả [framework.md](../framework.md).
