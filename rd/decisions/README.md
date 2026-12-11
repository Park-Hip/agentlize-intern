# Quyết định

Ngày: 2026-12-10. Trạng thái: mười quyết định cho v0.1 đã chấp nhận ngày 2026-12-10; kết luận của sáu quyết định còn dựa vào suy luận chưa đo.

## Đọc nhanh

- Mỗi quyết định của dự án là một file ADR (bản ghi quyết định, architecture decision record) trong thư mục này.
- Quyết định đi từ đề xuất sang đã chấp nhận khi được duyệt; nếu vòng có thí nghiệm, kèm số đo của ta.
- Mỗi ADR có bảng căn cứ: mỗi lý do trỏ tới bằng chứng, một ràng buộc của dự án, hoặc ghi thẳng là suy luận của ta.
- Cột "Căn cứ yếu nhất" cho biết lý do yếu nhất mà kết luận của ADR dựa vào, để thấy ngay quyết định nào còn đứng trên suy luận.
- Các quyết định đã chấp nhận về tiêu chí, cách đo và cách gộp chính là khung đánh giá hiện hành.

## Danh mục

| Mã | Quyết định | Căn cứ yếu nhất | Trạng thái |
| --- | --- | --- | --- |
| [ADR-0014](adr-0014-sample-refund-agent.md) | Agent mẫu là trợ lý hoàn tiền mô phỏng | Thấp | Đã chấp nhận |
| [ADR-0015](adr-0015-criteria-and-roles.md) | Mười nhóm tiêu chí, mỗi nhóm một vai trò, ba nhóm là cổng | Vừa | Đã chấp nhận |
| [ADR-0016](adr-0016-five-screens.md) | Năm màn hình theo thứ tự chấm | Vừa | Bị thay |
| [ADR-0017](adr-0017-cell-states.md) | Mỗi ô có một trong năm trạng thái | Vừa | Đã chấp nhận |
| [ADR-0018](adr-0018-verdict-rule.md) | Kết luận theo cổng, không có trọng số mặc định | Thấp | Đã chấp nhận |
| [ADR-0019](adr-0019-guided-tour.md) | Hướng dẫn từng bước làm nổi từng vùng của giao diện | Thấp | Bị thay |
| [ADR-0020](adr-0020-simulated-report-file.md) | Giao diện đọc kết quả từ một file báo cáo JSON | Thấp | Đã chấp nhận |
| [ADR-0021](adr-0021-measurement-method.md) | Chọn cách đo của từng tiêu chí theo bằng chứng | Vừa | Đã chấp nhận |
| [ADR-0022](adr-0022-static-web-ui.md) | Giao diện v0.1 là một trang web tĩnh không cần bước build | Thấp | Đã chấp nhận |
| [ADR-0023](adr-0023-sample-agent-criteria.md) | Bảy nhóm tiêu chí áp dụng cho trợ lý hoàn tiền | Thấp | Đã chấp nhận |
| [ADR-0024](adr-0024-guided-evaluation-flow.md) | Giao diện đi như một lần chấm thật, từ lúc người dùng tự nhập agent | Thấp | Đã chấp nhận |

ADR-0001 đến ADR-0013 thuộc giai đoạn trước và nằm ở `archive/product/docs/adr/`.

## Trạng thái

| Trạng thái | Nghĩa |
| --- | --- |
| Đề xuất | Có căn cứ từ nguồn hoặc suy luận, chưa được duyệt |
| Đã chấp nhận | Người làm R&D đã duyệt; ghi ngày, lý do, và số đo nếu có, ở dòng trạng thái |
| Bị thay | Được một ADR khác thay; dòng trạng thái link tới ADR thay nó |

Dòng trạng thái của file và cột trạng thái ở bảng trên phải khớp nhau.

## Căn cứ

Mỗi dòng của bảng căn cứ có mã `C1`, `C2`..., một điều ta dựa vào, bằng chứng và độ tin.
Cột bằng chứng là một trong ba loại:

| Loại | Cột bằng chứng ghi | Độ tin |
| --- | --- | --- |
| Bằng chứng | Link tới nhận định `N-NN`, phát hiện `### FN` của hồ sơ case, mục nguồn có dòng `Nguồn:` trong `raw/`, hoặc thẻ học | Không cao hơn độ tin của bằng chứng: theo nhận định, cao với thẻ học, thấp với một phát hiện đơn lẻ |
| Ràng buộc | `Ràng buộc:` kèm link tới yêu cầu của dự án, kế hoạch vòng, câu hỏi hoặc ADR khác | Ràng buộc |
| Suy luận | `Suy luận của ta` | Thấp |

Bảng tổng hợp hay đề xuất của ta trong `raw/` không phải bằng chứng; cần ý nào thì link tới mục nguồn hoặc nhận định chứa ý đó.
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
| C1 | <một ý> | [N-NN](../insights.md#n-nn) | Vừa |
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
Khi bị thay, viết ADR mới, rồi sửa dòng trạng thái của ADR cũ thành `Trạng thái: bị thay bởi ADR-NNNN` kèm link tới file của ADR mới.
