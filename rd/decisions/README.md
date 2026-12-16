# Quyết định

Ngày: 2026-12-12. Trạng thái: mọi ADR đang dùng đã chuyển sang khuôn ngắn; các đề xuất chưa chốt nằm trong ghi chú nghiên cứu.

## Đọc nhanh

File ghi quyết định (ADR, architecture decision record) lưu điều hai bên đã chốt và lý do cần nhớ.
Nghiên cứu và làm rõ diễn ra trong phiên làm việc; khi người làm R&D chốt một quyết định quan trọng, agent xuất ADR ngay.
Mỗi ADR mở bằng một đoạn từ một đến ba câu; phương án và hệ quả chỉ thêm khi cần.
Các đề xuất chưa được chấp nhận được giữ trong [ghi chú nghiên cứu](../raw/README.md), không nằm trong danh mục quyết định.
Khung hiện hành nằm ở [framework.md](../framework.md); ADR giải thích vì sao chọn cách đó.

## Danh mục

| Mã | Quyết định |
| --- | --- |
| [ADR-0015](adr-0015-criteria-and-roles.md) | Mười nhóm tiêu chí, mỗi nhóm một vai trò, ba nhóm là cổng |
| [ADR-0017](adr-0017-cell-states.md) | Mỗi ô có một trong năm trạng thái |
| [ADR-0018](adr-0018-verdict-rule.md) | Kết luận theo cổng, không có trọng số mặc định |
| [ADR-0020](adr-0020-simulated-report-file.md) | Giao diện đọc kết quả từ một file báo cáo JSON |
| [ADR-0021](adr-0021-measurement-method.md) | Chọn cách đo của từng tiêu chí theo bằng chứng |
| [ADR-0031](adr-0031-expectation-led-agent-page.md) | Kỳ vọng nối tới tiêu chí và ca thử trên trang agent năm tab |
| [ADR-0026](adr-0026-evaluation-engine.md) | Dùng Inspect AI làm bộ chạy, giữ luật nghiệp vụ và báo cáo riêng |

ADR-0001 đến ADR-0013 thuộc giai đoạn trước và nằm ở `archive/product/docs/adr/`, giữ nguyên vì giai đoạn đó đã đóng băng.

## Đã xóa

Số đã cấp không dùng lại, kể cả số từng cấp cho bản đề xuất chưa chốt.
ADR bị thay được xóa sau khi ghi lý do trong quyết định mới; Git giữ lịch sử.
Các bản đề xuất chuyển về ghi chú vẫn chờ người làm R&D chọn, không tự trở thành quyết định bị bác.

| Mã | Quyết định hoặc đề xuất | Vì sao xóa |
| --- | --- | --- |
| ADR-0014 | Agent mẫu là trợ lý hoàn tiền mô phỏng | Không đạt bar ADR của Matt Pocock: lựa chọn agent mẫu dễ đảo ngược khi đổi mẫu; lý do chọn chuyển về [framework.md](../framework.md#áp-dụng-cho-trợ-lý-hoàn-tiền) |
| ADR-0016 | Năm màn hình theo thứ tự chấm | Bị thay bởi [ADR-0024 (đã thay bởi ADR-0031)](adr-0031-expectation-led-agent-page.md) |
| ADR-0019 | Hướng dẫn từng bước làm nổi từng vùng của giao diện | Bị thay bởi [ADR-0024 (đã thay bởi ADR-0031)](adr-0031-expectation-led-agent-page.md) |
| ADR-0024 | Luồng sáu màn của v0.1 | Bị thay bởi [ADR-0031](adr-0031-expectation-led-agent-page.md) |
| ADR-0022 | Giao diện v0.1 là trang web tĩnh không cần bước build | Lựa chọn dễ đảo ngược, ghi trong [system/README.md](../../system/README.md#thành-phần) |
| ADR-0023 | Bảy nhóm tiêu chí áp dụng cho trợ lý hoàn tiền | Không đạt bar ADR của Matt Pocock: tập con theo agent mẫu dễ đảo ngược khi đổi mẫu; lý do loại nhóm chuyển về [framework.md](../framework.md#áp-dụng-cho-trợ-lý-hoàn-tiền) |
| ADR-0025 | Trình bày câu trả lời trước quy trình, và chỉ ghi ADR cho quyết định lớn | Quyết định meta về quy trình trình bày không đạt bar ADR của Matt Pocock; lý do chuyển về [mục Cách viết](#cách-viết) của file này và [rd/README.md](../README.md) |
| ADR-0027 | Đề xuất định dạng đầu vào agent | Chưa chốt; giữ [đề xuất và bằng chứng](../raw/agent-input-format.md#báo-cáo) |
| ADR-0028 | Đề xuất cách đo khớp với người | Chưa chốt; giữ [đề xuất và bằng chứng](../raw/human-agreement-method.md#báo-cáo) |
| ADR-0029 | Đề xuất nguồn ca thử | Chưa chốt; giữ [đề xuất và bằng chứng](../raw/test-case-source.md#báo-cáo) |
| ADR-0030 | Đề xuất điểm tổng và cải thiện | Chưa chốt; giữ [đề xuất và bằng chứng](../raw/overall-score-and-suggestions.md#báo-cáo) |

## Cách viết

Khuôn dựa trên [ADR của Matt Pocock](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/ADR-FORMAT.md).
Chỉ ghi ADR khi lựa chọn khó đảo ngược, cần bối cảnh để người sau hiểu và đã cân nhắc những phương án thật sự khác nhau.
Lựa chọn nhỏ ghi một dòng trong kế hoạch hoặc `system/README.md`.
Các tầng tài liệu sau tóm ý và link tới bằng chứng thay vì chép lại, để một ý chỉ có một chỗ cần sửa.
Thêm một trang tóm tắt riêng bị loại vì làm nội dung lặp thêm và dễ lệch với các trang gốc.

Tên file là `adr-NNNN-<slug>.md`; lấy số lớn nhất trong danh mục và bảng đã xóa, rồi tăng một.
Tiêu đề nói điều đã chọn, thay vì đặt câu hỏi.
Giữ ngày chấp nhận gốc khi chỉ rút gọn một ADR cũ, vì đổi cách viết không phải quyết định mới.
Khuôn tối thiểu:

```markdown
# ADR-NNNN: <Điều đã chọn>

Ngày: YYYY-MM-DD. Trạng thái: đã chấp nhận ngày YYYY-MM-DD.

<Bối cảnh khiến ta phải chọn.>
<Ta chọn gì và vì sao, kèm link tới bằng chứng cần giữ.>
<Câu thứ ba chỉ thêm khi cần làm rõ lý do.>
```

Các câu nằm trong cùng một đoạn, mỗi câu một dòng.
Bằng chứng có thể là nguồn gốc, một ý đã rút ra hoặc phép thử chạy lại được; không bắt buộc tạo hồ sơ trung gian.
Nếu chưa có số đo, nói rõ giới hạn đó trong lý do.
Chỉ thêm `## Phương án đã xét` khi cách bị bỏ đáng nhớ, và `## Hệ quả` khi có tác động người sau khó tự suy ra.
Ví dụ đang dùng là [lựa chọn Inspect AI](adr-0026-evaluation-engine.md).

## Khi quyết định thay đổi

Mã nguồn và [khung đánh giá](../framework.md) cho biết hệ thống hiện làm gì; ADR giữ lý do.
Khi người làm R&D đổi lựa chọn, viết ADR mới, nêu cách cũ và vì sao bỏ trong mục phương án đã xét, rồi xóa ADR bị thay và giữ số trong bảng trên.
Sau khi đã chốt trong phiên, agent ghi ADR và cập nhật các tài liệu liên quan, không xin chấp nhận lại cùng quyết định.
PR đổi khung đánh giá sửa cả `framework.md`.
