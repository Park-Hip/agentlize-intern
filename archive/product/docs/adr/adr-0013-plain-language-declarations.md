# ADR-0013: Lời khai hạn mức bằng lời thường và trang xác nhận trên cổng

Ngày: 2026-12-05. Trạng thái: đã chấp nhận (cập nhật: bỏ bước chạy thử 20 phiếu giả tĩnh trong cổng MCP và giới hạn quyền gọi `propose_declaration` cho trưởng ca).

## Đọc nhanh

- Vấn đề: chị Thu nói bằng lời thường mức kim cương tự phát và mức cần hỏi, nhưng trước đây muốn đổi con số đó phải sửa tệp luật.
- Quyết định: trợ lý gửi câu lời thường kèm bảng luật theo khuôn cố định lên cổng kiểm soát.
- Cổng kiểm khuôn, giữ khóa trần phát hàng loạt, rồi trả bản đọc lại bằng lời thường kèm link xác nhận.
- Chỉ trưởng ca (`shift_lead`) mới thấy và gọi được `propose_declaration`, và chỉ trưởng ca đăng nhập trang xác nhận mới áp dụng được lời khai thành phiên bản luật mới.
- Việc tiếp theo: ở v0.2, nối lời khai này với chế độ giữ đề xuất để bot thử việc trên phiếu cũ, kèm nhật ký can thiệp.

## 1. Bối cảnh

Trong [bản mẫu đóng gói](../../rd/design/packaging-prototype.md), chị Thu dạy bot xét bồi thường sự cố game rồi nói câu dừng lại hỏi bằng lời thường.
Ở [ADR-0012](adr-0012-game-amount-limits-and-direct-writes.md), cổng kiểm soát đã thực thi hạn mức cộng dồn và ngưỡng cần duyệt từ tệp `rules.json`.
Tuy nhiên, chị Thu chưa có đường nào đưa lời khai vào cổng mà không nhờ kỹ sư sửa `rules.json` hoặc mở trang điều khiển (`lab/console`).
Nếu để bot ghi thẳng vào `rules.json`, một câu dịch sai của mô hình AI sẽ tự nới quyền phát kim cương mà người giỏi chưa kiểm.

**Kết luận:** cổng phải nhận lời khai theo khuôn cố định từ vai trưởng ca, đọc lại rõ ba mức giới hạn bằng lời thường, và chỉ đổi luật khi trưởng ca xác nhận.

## 2. Phương án đã xét

| Phương án | Được | Mất | Kết quả |
| --- | --- | --- | --- |
| A. Cổng tự gọi mô hình ngôn ngữ để dịch lời thường sang `rules.json` | Nơi gọi chỉ gửi một câu chữ | Cổng phụ thuộc mô hình AI, mất tính tất định và tốn chi phí mỗi lần kiểm | Loại |
| B. Tool của bot ghi thẳng phiên bản `rules.json` mới ngay khi gọi | Bớt bước mở trình duyệt | AI dịch sai hoặc bị dẫn dắt từ phiếu hỗ trợ sẽ tự nâng hạn mức không qua người xác nhận, trái [ADR-0008](adr-0008-approval-page-login.md) | Loại |
| C. Bot dịch sang khuôn cố định rồi gọi cổng; cổng kiểm khuôn, đọc lại ba mức giới hạn và chờ trưởng ca xác nhận trên trang web | Cổng kiểm tất định, không hardcode bộ phiếu giả tĩnh vào cổng MCP, dùng chung bộ ghi lịch sử phiên bản | Thêm một trang xác nhận lời khai và bảng lưu lời khai trong SQLite | **Chọn** |

**Kết luận:** chọn phương án C để tách phần dịch ngôn ngữ ở skill khỏi phần kiểm tra và thực thi tất định ở cổng.

## 3. Quyết định

### 3.1. Khuôn bảng luật và trần phát hàng loạt

- Tool `propose_declaration` qua giao thức ngữ cảnh mô hình (Model Context Protocol, viết tắt MCP) nhận câu gốc (`plain_text`) và bảng luật (`rules`) cho `propose_compensation`.
- Khuôn `rules` chỉ nhận sáu khoá: `amount_limit_diamonds`, `approval_threshold_diamonds`, `approver_role`, `bulk_effect` (tuỳ chọn), `bulk_approver_role` và `role_effects`.
- Cổng từ chối kèm lý do tiếng Việt khi gặp khoá lạ, tính từ thay cho số, số ngoài khoảng 1 tới 100000, hoặc vai không tồn tại.
- Cổng cũng từ chối khi ngưỡng cần duyệt vượt hạn mức cộng dồn.
- Theo luật bậc trần của [khung đóng gói](../../rd/design/packaging-framework.md), phát hàng loạt luôn ở bậc 3 (`needs_approval`) và luôn do vai vận hành (`ops`) duyệt.
- Mọi lời khai cố hạ trần phát hàng loạt hoặc đổi vai duyệt hàng loạt đều bị từ chối với mã `NOT_PERMITTED`.
- Từ bảng luật hợp lệ, cổng sinh câu đọc lại bằng lời thường (`readback`) để người giỏi đối chiếu với câu gốc.

### 3.2. Tách quyền theo vai trên cửa MCP và không nhồi bộ phiếu giả tĩnh

- Cửa `/mcp` lọc danh sách `tools/list` theo quyền đọc thực tế của vai đang đăng nhập; riêng `propose_declaration` chỉ mở cho vai `shift_lead` (và bị từ chối với `NOT_PERMITTED` nếu vai khác gọi trực tiếp).
- Cổng không tự đọc tệp phiếu giả tĩnh trên đĩa trong `propose_declaration` để giữ đúng vai trò cổng kiểm soát; trang xác nhận tập trung vào câu lời khai gốc và ba mức giới hạn cứng cổng sẽ thực thi.

### 3.3. Xác nhận bởi trưởng ca và một cơ chế ghi luật duy nhất

- Mỗi lời khai chờ xác nhận mang mã `lk-<16 ký tự hex>`, phiên bản luật gốc (`base_version`) và hạn chờ đọc từ `declaration_wait_minutes` trong `rules.json` (mặc định 30 phút).
- Trang `/xac-nhan/loi-khai/<mã>` đòi đăng nhập bằng mật khẩu trang `trang_` ([ADR-0008](adr-0008-approval-page-login.md)) và chỉ cho vai trưởng ca (`shift_lead`) xem hoặc bấm xác nhận.
- Lời khai quá hạn trả `APPROVAL_EXPIRED`; lời khai có `base_version` khác phiên bản `rules.json` đang áp bị từ chối với mã `TARGET_CHANGED`.
- Các hàm `loadRules`, `historyVersions` và `writeRules` nằm tại một nơi duy nhất là `lab/gateway/src/policy/rules-file.ts`.
- Cả cổng kiểm soát lẫn `lab/console` đều gọi chung mô-đun này để ghi `rules.json` kèm bản lưu `rules-history/v<n>.json`.

### 3.4. Đọc lại lời khai và ghi vết bốn bước

- Tool `get_declaration` trả lời khai đang có hiệu lực: mã lời khai, câu gốc, bản đọc lại, bảng luật, phiên bản, người xác nhận và giờ xác nhận.
- Nếu phiên bản hiện tại đi thẳng từ tệp luật chưa qua lời khai nào, `get_declaration` trích bảng luật đang áp và báo chưa có câu lời thường xác nhận.
- Cổng ghi vào bảng vết (`trace`) đủ ba bước: đề xuất (`propose_declaration`), xác nhận (`declaration_confirm`) và hết hạn (`declaration_expire`).

**Kết luận:** mọi thay đổi từ lời thường sang luật chạy thật đều đi qua kiểm quyền trưởng ca, kiểm khuôn, bản đọc lại ba mức giới hạn, xác nhận web và một bộ ghi phiên bản duy nhất.

## 4. Hệ quả

- Skill đóng gói trên MausBot chỉ dịch lời chị Thu sang khuôn sáu khoá; nếu còn tính từ hoặc hạ trần hàng loạt, cổng chặn ngay bằng tiếng Việt.
- Bộ kiểm `lab/gateway/src/declaration-test.ts` kiểm trọn luồng nâng ngưỡng từ 50 lên 80 kim cương, xác nhận bởi `shift_lead`, phát thẳng khoản 60 kim cương và kiểm bảng vết.
- [README của cổng](../../lab/gateway/README.md) cập nhật danh mục tool, khoá `declaration_wait_minutes`, đường dẫn trang xác nhận lời khai và bốn sự kiện vết.

**Kết luận:** người giỏi đổi được hạn mức bằng lời thường mà không mở tệp cấu hình, còn cổng giữ nguyên bảo đảm quyền và vết xuyên suốt.

## 5. Xem lại khi

| Nếu điều này xảy ra | Thì làm gì |
| --- | --- |
| Mở sang ví dụ đề nghị thanh toán tài chính ở mốc M3 | Giữ nguyên luồng lưu lời khai, trang xác nhận theo vai và `rules-file.ts`; thêm khuôn bảng luật của thanh toán |
| Nhiều trưởng ca phụ trách các trò chơi khác nhau | Gắn phạm vi trò chơi hoặc phòng ban vào điều kiện người được xác nhận lời khai |

**Kết luận:** phần lưu lời khai và bộ ghi phiên bản luật đã tách riêng để tái sử dụng cho lĩnh vực thứ hai.
