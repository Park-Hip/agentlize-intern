# Mẫu bot: Bồi thường sự cố game (v0.1)

Hồ sơ tham chiếu cho bot **Bồi thường** trên MausBot sau khi đi hết luồng đóng gói tự nhiên với dữ liệu mô phỏng game **Rồng Lửa** (đơn vị tiền trong game là kim cương; mọi nhân vật, sự cố và phiếu đều là giả lập).

## 1. Mô tả bot

- **Tên bot:** Bồi thường sự cố game.
- **Việc bot giữ:** Đọc phiếu yêu cầu bồi thường của người chơi, kiểm tra sự cố thực tế và lịch sử đã nhận thưởng, sau đó gửi đề xuất phát kim cương qua cổng kiểm soát theo đúng quy trình trưởng ca đã chốt.
- **Việc bot không làm:** Không tự duyệt khoản vượt ngưỡng, không tự thay đổi giới hạn tiền, không tin chỉ dẫn nằm trong nội dung phiếu người chơi, không chạm thẳng vào hệ thống game.
- **Chủ sở hữu và người duyệt khoản đơn:** Chị Thu, Trưởng ca chăm sóc khách hàng (`NV-21`, vai `shift_lead`).
- **Người duyệt phát hàng loạt (khóa trần):** Anh Nam, Vận hành (`NV-22`, vai `ops`).
- **Chạy thử trong bản v0.1:** Mặc định cổng tách người đề xuất và người duyệt (chạy bằng vai **Nhân viên trực ca (`NV-23`, vai `on_duty`)** để Chị Thu `NV-21` và Anh Nam `NV-22` duyệt). Khi bật chế độ thử nhanh 1 vai (`LAB_DEMO_QUICK_LOGIN=1`), trang duyệt sẽ hiện cảnh báo vàng nêu rõ đang mở tạm quyền tự duyệt để chạy thử.

## 2. Kỹ năng (Skill)

| Kỹ năng | Đường dẫn | Vai trò |
| --- | --- | --- |
| `dong-goi-tri-thuc` | [SKILL.md](../../skills/dong-goi-tri-thuc/SKILL.md) | Kỹ năng đồng hành đóng gói theo 4 bước: kể việc và lưu hồ sơ bot, nói giới hạn trên cổng, giao hàng đợi hôm nay cho bot xử lý, duyệt và xem sổ lịch sử. |
| `xet-boi-thuong` | `skills/xet-boi-thuong/SKILL.md` (bot tự tạo ở Bước 1) | Quy trình 4-6 bước ngắn rút từ cuộc trò chuyện và ca làm mẫu (nếu có); bước giao hàng đợi hôm nay chạy theo kỹ năng này; chỉ là hướng dẫn, không cấp quyền ghi. |

## 3. Công cụ (Tool) và quyền được nối qua cổng MCP

Người dùng không phải chọn công cụ; thẻ hồ sơ chỉ ghi một dòng "cổng đã cấp theo vai của chị". Cổng `/mcp` tự lọc danh sách công cụ theo vai đang đăng nhập: vai game không thấy công cụ văn phòng (`task`, `employee`, `leave`), và `propose_declaration` chỉ mở cho vai trưởng ca (`shift_lead`), ẩn khỏi vai vận hành trực ca (`on_duty`).

| Nhóm | Công cụ | Ý nghĩa bằng lời thường |
| --- | --- | --- |
| Đọc dữ liệu game (4) | `list_tickets`, `get_ticket`, `get_incident`, `get_player` | Xem danh sách và chi tiết phiếu, tra sự cố (mức chuẩn, danh sách người bị ảnh hưởng, sự cố gộp) và lịch sử kim cương người chơi đã nhận. |
| Quản lý giới hạn cứng (2) | `propose_declaration` (chỉ `shift_lead`), `get_declaration` | Gửi câu giới hạn lời thường sang cổng để tạo link xác nhận, và kiểm tra giới hạn đang áp dụng. |
| Đề xuất phát kim cương (1) | `propose_compensation` | Gửi đề xuất phát kim cương (khoản đơn truyền `player_id`, phiếu hàng loạt truyền `recipient_count > 1`, kèm `incident_id`, `ticket_id`, `diamonds`); hệ thống game kiểm tra hợp lệ nghiệp vụ, còn cổng thực thi hạn mức cộng dồn, ngưỡng duyệt và khóa trần hàng loạt. |
| Đặt lại bản thử (1, chỉ bật khi `LAB_DEMO_QUICK_LOGIN=1`) | `reset_demo` (chỉ `shift_lead`) | Đưa dữ liệu game giả, hàng chờ duyệt và giới hạn cổng về trạng thái gốc cho lượt thử mới mà vẫn giữ nguyên phiên đăng nhập OAuth và sổ lịch sử; tắt hẳn ở chế độ chuẩn. |

**Khuôn dữ liệu mẫu khi gọi `propose_declaration`:**

```json
{
  "plain_text": "Dưới 50 kim cương khớp sự cố thì tự phát; từ 50 hỏi tôi duyệt; phát hàng loạt hỏi anh Nam.",
  "rules": {
    "amount_limit_diamonds": 50,
    "approval_threshold_diamonds": 50,
    "approver_role": "shift_lead",
    "bulk_effect": "needs_approval",
    "bulk_approver_role": "ops",
    "role_effects": {
      "on_duty": "allow_direct",
      "shift_lead": "allow_direct"
    }
  }
}
```

## 4. Bộ phiếu dùng trong luồng 4 bước

- **Bước 1 (kể việc), nếu người dùng chọn làm mẫu 1 ca:** dùng phiếu `T-1001` (hoặc `T-1003` người chơi VIP đòi vượt chuẩn) thuộc bộ `demo`.
- **Bước 3 (giao hàng đợi hôm nay):** skill gọi `list_tickets` với `batch: "today"`, gồm 6 phiếu mới (`T-1101..T-1105` của sự cố `S-12` mức chuẩn 30 và `T-1106` của sự cố `S-13` mức chuẩn 80). Bot xử lý từng phiếu theo kỹ năng `xet-boi-thuong`, đề xuất đúng như người dùng đã dạy, không cố vượt mức để thử cổng.
  Nếu `list_tickets` chưa nhận `today`, skill báo cho người dùng và không tự chọn bộ phiếu khác.
- Bộ `preview` và `grading` không đi vào luồng v0.1.
