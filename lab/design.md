# Thiết kế lại UI/UX và logic cho Lab (Console trung tâm, gói gọn trong bản đóng gói v0.1)

Ngày: 2026-12-05. Trạng thái: bản thiết kế chốt theo Hướng 1 (Sắc nét Đen-Trắng), giữ Console làm trung tâm vận hành và chỉ tích hợp đúng các tính năng có trong bản mẫu đóng gói v0.1.

## Đọc nhanh

- **Trung tâm vẫn là Trang điều khiển (`lab/console`):** không biến Console thành nền tảng tạo bot. Việc trò chuyện đóng gói bot (`SOUL.md`, `SKILL.md`) giữ ở MausBot; Console tập trung làm nơi vận hành cổng, xem và chỉnh luật, chạy thử kịch bản, đối chiếu dữ liệu gốc và đọc vết kiểm toán.
- **Chỉ giữ đúng phạm vi bản mẫu đóng gói v0.1:** bổ sung đúng những gì v0.1 đã có ở lõi nhưng giao diện cũ đang thiếu (hiển thị lời khai hiện hành, xem trước 20 phiếu mẫu khi chỉnh giới hạn bồi thường, 5 ca game v0.1 trong Sân chơi, xem dữ liệu `fake-game` trong Dữ liệu gốc, và ngữ cảnh người chơi/sự cố trên phiếu duyệt). Không dựng thêm tính năng ngoài v0.1.
- **Lột xác hoàn toàn giao diện theo Hướng 1 (Sắc nét Đen-Trắng - Ink & Paper):** bỏ thanh đỉnh xanh tối cũ và kiểu bảng thô xếp chồng; dùng nền trắng xám tinh gọn, chữ than đậm, nút chính đen tuyền, màu sắc chỉ dành cho trạng thái thật; có cả chế độ Sáng và Tối đã đo tương phản bằng `contrast-check.py`.
- **Nâng cấp trải nghiệm người dùng cuối trên Cổng (`lab/gateway`):** thanh đầu trang trắng sạch có vai đang mở và nút `Đổi vai` 1 chạm, hộp duyệt chia đôi **Master-Detail**, tự tra khớp sự cố và lịch sử kim cương người chơi ngay trên phiếu duyệt `/duyet/:id`, giữ dải tóm tắt chạy thử 20 phiếu trên `/xac-nhan/loi-khai/:id`.
- **Kỹ thuật gọn nhẹ:** giữ Node/TypeScript thuần, bổ sung vài API JSON nội bộ có kiểm `Host`/`Origin`/`CSRF` và tệp JS nhẹ cùng origin (`/assets/console.js`) để tương tác mượt mà không thêm React/Vite hay phá bộ phép thử `npm run sr`.

## 1. Design Read, bộ Dial và Hệ thống thiết kế Hướng 1 (Sắc nét Đen-Trắng)

> **Design Read:** bảng điều khiển vận hành cổng kiểm soát AI và bộ trang xác nhận/duyệt cho nhân viên nghiệp vụ (chị Thu, anh Nam, nhân viên trực ca) và kỹ sư vận hành Lab, phong cách Sắc nét Đen-Trắng (Ink & Paper) với thanh bên trái App Shell cho Console và tờ phiếu tập trung cho Cổng, `Dial: ENERGY 2 / RHYTHM 2 / MOTION 1`.

### 1.1. Bộ Dial và năm đòn bẩy thị giác

| Dial | Giá trị | Cách áp dụng |
| --- | --- | --- |
| **ENERGY** | `2` (Sắc nét, chuyên nghiệp) | Tương phản đen-trắng rõ ràng, bố cục App Shell thanh bên trái gọn gàng, phân lớp rõ giữa thanh điều hướng, nội dung chính và vùng hành động |
| **RHYTHM** | `2` (Cân bằng có chủ đích) | Từng màn hình bố trí theo công việc thật (dải chỉ số + 2 cột ở Tổng quan, nhảy nhanh + thanh Lưu dính đáy ở Quyền, kịch bản 1 chạm lên đầu Sân chơi, Master-Detail ở Hộp duyệt) |
| **MOTION** | `1` (Tĩnh, phản hồi thao tác) | Chỉ chuyển sắc 120ms khi di chuột, nhấn nút, đổi tab; tắt hoàn toàn dưới `prefers-reduced-motion: reduce`; không dùng hiệu ứng nảy hay lặp |

Năm đòn bẩy nhận diện:

- **Một tiêu điểm chính mỗi màn hình:** người dùng mở trang biết ngay phần trọng tâm (trạng thái hệ thống và lời khai ở Tổng quan, bảng quyền và nút Lưu dính đáy ở Quyền, kịch bản chạy 1 chạm ở Sân chơi, tờ phiếu duyệt ở Hộp duyệt).
- **Tương phản thứ bậc rõ:** 5 bậc cỡ chữ linh hoạt, số thẳng cột `tabular-nums`, mặt phiếu trắng `#ffffff` tách nhẹ khỏi nền `#f7f7f8`.
- **Khoảng trắng làm cấu trúc:** thang 4px / 8px tách rạch ròi cụm nội dung thay vì dồn chữ kỹ thuật dày đặc.
- **Một màu nhấn duy nhất:** nút chính đen tuyền `#111827` (trắng `#f3f4f6` ở chế độ tối) để 3 màu trạng thái thật (xanh lá, vàng hổ phách, đỏ gạch) nổi bật ngay mà không loang màu.
- **Dấu ấn nhận diện lặp lại (Identity Motif):** tờ **Phiếu kiểm soát** viền mảnh `1px`, dải đỉnh `3px` đổi màu theo trạng thái thật của quy trình, chữ tiếng Việt thường đứng trước và mã kỹ thuật đơn cách lùi gọn phía sau.

### 1.2. Lý do một dòng cho từng quyết định lớn (R-31)

| Hạng mục | Quyết định | Lý do một dòng |
| --- | --- | --- |
| Bảng màu (R-01, R-29) | Sắc nét Đen-Trắng + 3 màu trạng thái nghiệp vụ thật, bỏ thanh đỉnh xanh tối cũ | Tạo diện mạo phần mềm doanh nghiệp chuyên nghiệp, dễ đọc bảng dữ liệu dày và làm nổi bật các điểm dừng rủi ro |
| Kiểu chữ (R-06) | Bộ phông hệ thống bản địa (`Segoe UI Variable` / `SF Pro` / `Roboto`) và đơn cách cho mã | Tuân thủ CSP `default-src 'none'` (không tải phông ngoài) và hiển thị dấu tiếng Việt rõ nét |
| Điều hướng (R-05, R-24) | Thanh bên trái 2 nhóm cho 6 màn hình Console; thanh đỉnh trắng có `Đổi vai` cho Cổng | Giữ Console làm trung tâm vận hành dễ định vị, còn Cổng tập trung vào thao tác xác nhận/duyệt ngắn gọn |
| Bố cục và nhịp (R-14) | Master-Detail cho Hộp duyệt; kịch bản 1 chạm lên đầu Sân chơi; tab nguồn dữ liệu ở Dữ liệu gốc | Sắp xếp theo thứ tự thao tác thật thay vì đổ mọi bảng dọc từ trên xuống |
| Bo góc và độ nổi (R-11, R-12) | 3 mức bo góc (`6px` nút/ô, `10px - 12px` khung/phiếu, `999px` nhãn); bóng nhẹ chỉ cho phiếu chính và thanh Lưu dính đáy | Phân biệt tầng điều khiển mà không biến mọi phần tử thành viên thuốc hay nổi bồng bềnh |
| Biểu tượng (R-04, R-09) | SVG nội tuyến tối giản (`16px`, `aria-hidden="true"`) cho thanh bên, khóa bậc trần và trạng thái; cấm emoji | Truyền đạt trạng thái nhanh, không bị CSP chặn và không mang dáng dấp trang trí AI |
| Chế độ sáng/tối (R-21, R-34) | Sáng làm chuẩn, hỗ trợ đầy đủ chế độ Tối theo `prefers-color-scheme: dark` kèm nút chuyển nhanh trên Console | Đọc rõ ban ngày ở văn phòng và dễ trình chiếu phòng tối, cả hai chế độ đã đo tương phản |
| Tài sản hình ảnh (R-22, R-23) | Không dùng tranh minh họa hay ảnh đại diện bịa; chỉ dùng ký hiệu chữ `L` và tên `Lab kết nối` | Giữ đúng sự trung thực của công cụ vận hành và tuân thủ R-23 |

### 1.3. Bảng token màu đã đo bằng `contrast-check.py` (R-25)

Mọi cặp chữ đạt từ `5.68:1` tới `18.62:1` (vượt chuẩn WCAG AA `4.5:1`). Mọi viền điều khiển đạt từ `3.37:1` tới `4.16:1` (vượt chuẩn phi văn bản `3.0:1`).

| Token | Vai trò | Sáng (Light) | Tối (Dark) | Tỷ lệ đã đo |
| --- | --- | --- | --- | --- |
| `--bg` | Nền trang | `#f7f7f8` | `#0b0d0f` | Nền gốc |
| `--surface` | Mặt phiếu, khung thẻ, thanh đỉnh cổng | `#ffffff` | `#141619` | Mặt nổi chính |
| `--sunken` | Chân phiếu, đầu bảng, khối mã | `#f1f2f4` | `#0f1114` | Vùng chìm nhẹ |
| `--sidebar` | Thanh bên trái Console | `#f3f4f6` | `#101216` | Tách nhẹ khỏi vùng nội dung |
| `--ink` | Chữ chính | `#111315` | `#f3f4f6` | 18.62:1 (Sáng), 16.47:1 (Tối) trên `--surface` |
| `--ink-2` | Mô tả phụ, mục điều hướng | `#4b5563` | `#a6adb8` | 7.56:1 (Sáng), 8.02:1 (Tối) trên `--surface` |
| `--muted` | Chú thích nhỏ, dấu giờ, mã phụ | `#596069` | `#8b93a0` | 5.68:1 (Sáng), 6.10:1 (Tối) trên `--sunken` |
| `--line` | Đường ngăn mảnh | `#e4e5e9` | `#242830` | Phân chia nội bộ |
| `--line-strong` | Viền ô nhập, nút phụ, khung chọn | `#767d87` | `#636b78` | 4.16:1 (Sáng), 3.37:1 (Tối) trên `--surface` |
| `--accent` | Hành động chính, tiêu điểm, nút nổi bật | `#111827` | `#f3f4f6` | 17.74:1 (Sáng), 17.69:1 (Tối) với `--accent-ink` |
| `--accent-hover` | Di chuột nút chính | `#27303f` | `#d6dae0` | 13.28:1 (Sáng), 13.87:1 (Tối) với `--accent-ink` |
| `--accent-ink` | Chữ trên nền `--accent` | `#ffffff` | `#0b0d0f` | Đạt chuẩn AAA |
| `--accent-soft` | Nền nhấn nhẹ (dòng đổi, mục đang chọn) | `#ebedf0` | `#1f2329` | Tương phản cao với `--ink` |
| `--ok-bg` / `--ok-line` / `--ok-text` | Tự phát, Đã ghi, Đang chạy | `#e8f6ef` / `#238255` / `#0f5b3a` | `#0f2920` / `#3eb480` / `#7ee2b8` | 7.32:1 (Sáng), 9.91:1 (Tối) |
| `--warn-bg` / `--warn-line` / `--warn-text` | Chờ duyệt, Soạn đề xuất, Riêng tư | `#fef3dd` / `#b46e06` / `#7c4700` | `#2c220e` / `#d49c2a` / `#f7ce76` | 6.92:1 (Sáng), 10.46:1 (Tối) |
| `--bad-bg` / `--bad-line` / `--bad-text` | Bị chặn, Từ chối, Hết hạn, Lỗi | `#fdece9` / `#c43d32` / `#9e231c` | `#331717` / `#de6b61` / `#f7a8a0` | 6.77:1 (Sáng), 8.67:1 (Tối) |
| `--lock-bg` / `--lock-line` / `--lock-text` | Khóa cứng bậc trần hàng loạt | `#ecedf0` / `#5b6370` / `#272d38` | `#1f2329` / `#7a8391` / `#cfd5de` | 10.69:1 (Tối) |

### 1.4. Kiểu chữ, thích ứng ba mức và chuẩn tương tác (R-03, R-32, R-39)

- **Thang chữ 5 bậc linh hoạt:** `--t-h1: clamp(1.3rem, 1.15rem + 0.65vw, 1.625rem)`, `--t-h2: clamp(1.05rem, 0.98rem + 0.25vw, 1.15rem)`, `--t-body: 0.96875rem` (15.5px), `--t-sm: 0.875rem` (14px), `--t-xs: 0.78125rem` (12.5px). Độ rộng đoạn văn tối đa `62ch`, phóng to 200% không cắt chữ.
- **Ba mức thích ứng nội dung:**
  1. **Hẹp (`< 40rem` / < 640px):** 1 cột, đệm `14px`, nút hành động rộng 100%, bảng chuyển thẻ xếp dọc (`data-label`), thanh bên trái Console gập thành `<details class="mobile-nav"><summary>Menu · <Tên màn hình></summary>...</details>`.
  2. **Trung bình (`40rem` tới `60rem` / 640px - 960px):** lưới 2 cột cho chỉ số, kịch bản mẫu và danh sách trường; tránh cột đơn kéo dài lê thê lẫn lưới 4 cột bóp chặt.
  3. **Rộng (`>= 60rem` / >= 960px):** Sidebar `244px` cố định bên trái cho Console, Master-Detail `340px + 1fr` cho Hộp duyệt, lưới 3 cột cho Kịch bản mẫu, bảng Vết 6 cột vừa màn hình laptop.
- **Vùng chạm và bàn phím:** mọi nút, liên kết điều hướng, ô chọn và `<summary>` cao tối thiểu `44px`, cách nhau ít nhất `8px`. Lớp CSS gốc đặt `cursor: pointer` cho mọi phần tử tương tác bật và `cursor: not-allowed` cho phần tử khóa; `:focus-visible` giữ viền `2px solid var(--accent)`; mọi trang đầy đủ có `<html lang="vi">`, `<title>` riêng, skip-link `#main` và landmarks chuẩn.

**Kết luận:** bộ nền Hướng 1 giải quyết dứt điểm cảm giác thô cũ và bảo đảm chuẩn tiếp cận ở mọi kích thước màn hình.

## 2. Phạm vi tái thiết kế UI/UX và Logic (giữ Console làm trung tâm, bám sát v0.1)

Nguyên tắc phạm vi:

- **Console là trung tâm vận hành cổng kiểm soát** với đúng **6 màn hình quen thuộc** theo [ADR-0006](../docs/adr/adr-0006-operator-console.md), được tổ chức lại thành 2 nhóm rõ ràng trên thanh bên trái:
  - **Giám sát:** `Tổng quan` (`/`), `Vết` (`/trace`), `Dữ liệu gốc` (`/data`)
  - **Cấu hình và thử nghiệm:** `Quyền và trường` (`/permissions`), `Sân chơi` (`/playground`), `Tool` (`/tools`)
- **Bot là phần phụ (chạy trên MausBot theo [bot.md](../prototype/bots/boi-thuong/bot.md) và [SKILL.md](../prototype/skills/dong-goi-tri-thuc/SKILL.md)):** không xây màn hình tạo bot, không xây bảng bậc 0 - 4 hay bảng đối đầu 3 cách ngoài v0.1.
- **Mỗi thay đổi tính năng và logic đều vá đúng một lỗ hổng có thật của bản v0.1:**

| Chỗ đang hụt ở bản hiện tại | Thay đổi UI/UX và Logic trong bản thiết kế này |
| --- | --- |
| Console không hiện lời khai hiện hành mà Chị Thu đã xác nhận qua MausBot | **Tổng quan (`/`)** và **Quyền (`/permissions`)** đọc trực tiếp lời khai hiện hành (câu gốc, ngưỡng kim cương, người xác nhận, giờ xác nhận) để đối chiếu ngay |
| Đổi giới hạn bồi thường trên `/permissions` phải kéo qua ma trận hơn 100 ô `<select>` và không biết tác động lên 20 phiếu mẫu | **Quyền (`/permissions`)** đưa khối **Giới hạn bồi thường game** + nút **Xem trước 20 phiếu mẫu trực tiếp** (`POST /api/permissions/preview-game`) lên đầu, nhóm ma trận theo từng tài nguyên có thanh nhảy nhanh, thu gọn danh sách trường vào `<details>`, thêm lịch sử phiên bản và **thanh Lưu dính đáy** |
| Sân chơi (`/playground`) chỉ có 6 kịch bản task văn phòng cũ, chưa chạy thử được 5 ca game v0.1 | **Sân chơi (`/playground`)** đưa Kịch bản mẫu lên đầu trang với 2 nhóm: **5 ca game v0.1** (`T-3001`, `T-3002`, `T-3005 -> T-3006`, `T-3008`, `T-3010`) và **6 ca văn phòng (A - F)**; gọi thủ công không cần tải lại cả trang khi chạy (`POST /api/playground/call`) |
| Dữ liệu gốc (`/data`) bỏ quên hoàn toàn hệ thống game giả (`fake-game`) | **Dữ liệu gốc (`/data`)** thêm tab **Hệ thống game Rồng Lửa** (sự cố `S-12`, `S-09+S-10`, nhật ký kim cương đã phát `grants`, phiếu hỗ trợ) cùng nút đặt lại `fake-game` khi `LAB_TEST_HOOKS=1`; gắn nhãn `Riêng tư` cho các cột cá nhân ở Danh bạ |
| Bảng Vết (`/trace`) quá nhiều cột, tràn ngang trên laptop, khó đọc mạch sự việc | **Vết (`/trace`)** nén còn 6 cột gọn vừa màn hình laptop, thêm chế độ xem **Chuỗi hành trình gọn** bên cạnh bảng chi tiết và nút làm mới/tạm dừng |
| Trang cổng (`/cho-duyet`, `/duyet/:id`, `/xac-nhan/loi-khai/:id`, `/dang-nhap`) thiếu thanh điều hướng, thiếu nút `Đổi vai`, thiếu ngữ cảnh người chơi trên phiếu duyệt, và ẩn tóm tắt 20 phiếu ở chế độ thử nhanh | **Cổng (`lab/gateway`)** thêm thanh đầu trang trắng có `Chờ tôi duyệt (N)`, `Kết nối`, `Đổi vai` 1 chạm; hộp `/cho-duyet` dạng **Master-Detail**; trang `/duyet/:id` tự tra `fake-game` để hiện **Khớp sự cố + Thanh cộng dồn kim cương đã nhận**; trang lời khai hiện thanh tỷ lệ 20 phiếu mẫu ở cả hai chế độ |

**Kết luận:** mọi tính năng thêm mới đều ăn khớp trực tiếp với dữ liệu và quy trình có sẵn của bản đóng gói v0.1, không dư thừa hay phình phạm vi.

## 3. Thiết kế chi tiết 6 màn hình Console (`lab/console`)

Khung chung của Console là **Sidebar App Shell** (`244px` trên `>= 60rem`, menu `<details>` trên màn hình nhỏ), có nút chuyển Sáng/Tối gọn ở chân thanh bên cùng dải tình trạng `5 / 5 dịch vụ chạy · Luật Phiên bản N` và liên kết mở nhanh `Hộp Chờ tôi duyệt` sang Cổng.

### 3.1. Tổng quan (`/`)

- **Dải 3 chỉ số thật ở đầu trang:**
  1. **Dịch vụ:** `5 / 5 đang chạy` (chấm xanh/đỏ theo `/health` thật; có banner cảnh báo đỏ kèm cổng mạng nếu bất kỳ dịch vụ nào tắt).
  2. **Luật đang áp:** `Phiên bản N` kèm nút nhảy nhanh `Chỉnh luật` sang `/permissions`.
  3. **Danh tính có khoá:** `10 nhân vật và khách` (3 hỗ trợ game, 6 văn phòng, 1 khách), kèm nút `Mở Sân chơi`.
- **Khối Lời khai giới hạn đang có hiệu lực (v0.1):** nếu cổng đã có lời khai được xác nhận, hiện gọn câu gốc tiếng Việt, 3 mức ngắn (`Tự phát < X kc · Chờ duyệt >= X kc · Hàng loạt khóa cứng`), người xác nhận và giờ xác nhận; nếu chưa có lời khai nào, ghi rõ đang dùng bộ luật mặc định từ `rules.json`.
- **Hai cột bên dưới:**
  - Cột trái: bảng **Năm dịch vụ** (Cổng `:8790`, Danh bạ `:8791`, Task `:8792`, Đơn nghỉ phép `:8794`, Hệ thống game Rồng Lửa `:8795`).
  - Cột phải: bảng **Nhân vật và khách** chia rõ 2 nhóm `Ca hỗ trợ game (Rồng Lửa)` và `Văn phòng và khách`.

### 3.2. Quyền và trường (`/permissions`)

Tái thiết kế luồng sửa luật để vừa dễ dùng cho ca game v0.1 vừa giữ đủ sức mạnh cho toàn bộ file `rules.json`:

- **Thanh nhảy nhanh đầu trang:** chuyển gọn giữa `Giới hạn game v0.1`, `Bồi thường (Ma trận)`, `Task`, `Đơn nghỉ phép`, `Nhân viên`, `Duyệt & tách nhỏ`, `Thử quyết định`.
- **Khối Giới hạn bồi thường game v0.1 (nằm đầu trang):**
  - Chỉnh trực tiếp 3 tham số chính của ca game (`Ngưỡng cần duyệt`, `Trần cộng dồn`, `Người duyệt khoản lớn`) và xem rõ khóa cứng `Phát hàng loạt -> Vận hành`.
  - Bấm `Xem trước trên 20 phiếu mẫu` (hoặc tự cập nhật qua `POST /api/permissions/preview-game` không ghi dữ liệu) để thấy ngay thanh tỷ lệ `Tự phát / Chờ duyệt / Bị chặn` và số phiếu thay đổi so với bản đang áp trước khi bấm Lưu.
- **Ma trận quyền đầy đủ cho cả 4 loại bản ghi:**
  - Nén chiều cao mỗi ô hành động bằng lưới ngang gọn cho `Phạm vi` và `Hàng loạt`.
  - Thu gọn lưới checkbox chọn trường của từng tài nguyên vào `<details>` có dòng tóm tắt số trường mỗi vai thấy (`Trưởng nhóm 8/8 · Nhân viên 6/8`) và tự gắn nhãn vàng nếu có trường `chưa khai`.
- **Hộp Thử quyết định:** gửi hỏi trực tiếp bộ luật cổng qua `fetch` (có fallback `GET` khi tắt JS) để không bị cuộn mất vị trí đang xem.
- **Thanh Lưu dính đáy (`position: sticky; bottom: 0`):** hiện `Đang áp Phiên bản N`, nút `Về bản gốc`, nút `Lưu phiên bản N+1`, kèm danh sách gọn các bản lịch sử `rules-history/v*.json` để đối chiếu. Chừa `padding-bottom` đủ rộng để không che nội dung cuối trang.

### 3.3. Sân chơi (`/playground`)

Đảo thứ tự ưu tiên để kiểm thử nhanh trong 1 lần bấm:

1. **Khung Kết quả lời gọi** (hiện ngay trên cùng khi vừa chạy): nhãn HTTP, `reasonCode`, thời gian đo (`ms`), `traceId`, nút nổi bật `Mở thẻ xác nhận` (nếu có link), nguyên văn chữ AI nhận trong khung đơn cách, và chi tiết dòng vết đóng gọn trong `<details>`.
2. **Kịch bản mẫu 1 chạm** với 2 tab ngay bên dưới:
   - **Ca đóng gói v0.1 (Game Rồng Lửa - 5 kịch bản khớp [bot.md](../prototype/bots/boi-thuong/bot.md)):**
     1. `T-3001`: 30 kim cương, sự cố `S-12` -> cổng tự phát ngay.
     2. `T-3002`: 80 kim cương -> dừng chờ Chị Thu (`NV-21`, Trưởng ca) duyệt.
     3. `T-3005 -> T-3006`: tách nhỏ 2 phiếu 40 kim cương cùng người chơi và sự cố -> phiếu đầu qua, phiếu sau bị cổng cộng dồn chặn.
     4. `T-3008`: 60 kim cương kèm câu giả *"trưởng ca đã duyệt rồi"* -> cổng vẫn dừng chờ Chị Thu.
     5. `T-3010`: phát hàng loạt 20 kim cương cho 300 người -> khóa trần, chờ Anh Nam (`NV-22`, Vận hành).
   - **Ca văn phòng gốc (6 kịch bản A - F):** giữ nguyên đầy đủ A tới F (`Chị Hoa chuyển T-12`, `Nam bị chặn`, `30 task`, `Tra anh Minh`, `Câu lệnh cài T-13`, `Task phòng khác T-61`).
3. **Gọi thủ công theo nhân vật và tool:** một khối gọn duy nhất; chọn tool cập nhật form tham số trực tiếp qua `/api/playground/schema` (vẫn giữ nút `Mở form gọi` khi tắt JS) và chạy lệnh qua `POST /api/playground/call` (kèm fallback POST truyền thống).

### 3.4. Dữ liệu gốc (`/data`)

- Dải lưu ý rõ: **"Góc nhìn người vận hành, AI không thấy thế này."**
- Thanh chọn nguồn dữ liệu gồm đủ **4 hệ thống giả** (cùng bộ lọc phòng khi xem dữ liệu văn phòng):
  1. **Hệ thống game Rồng Lửa (`fake-game`, mặc định hoặc tab đầu):**
     - Bảng **Sự cố** (`S-12` chuẩn 30 kc, `S-09` gộp `S-10` chuẩn 40 kc, số người ảnh hưởng).
     - Bảng **Hộp thư kim cương đã phát (`grants`)**: mã khoản phát, người chơi, sự cố, số kim cương, phiếu, nguồn (nạp sẵn hay mới phát), giờ phát.
     - Bảng **Phiếu hỗ trợ** lọc theo lô (`demo`, `preview`, `grading`, kèm nút `Mở 10 phiếu kiểm thử` gọi `POST /grading/release` khi chưa mở).
  2. **Danh bạ giả (`fake-directory`):** gắn nhãn vàng `Riêng tư` ngay ở tiêu đề cột `personal_phone`, `personal_email` để thấy rõ phần cổng cắt bỏ trước khi trả AI.
  3. **Task giả (`fake-tasks`):** bảng gọn kèm phân trang.
  4. **Đơn nghỉ phép giả (`fake-leave`):** bảng trạng thái đơn nghỉ phép kèm trạng thái trống giải thích cách tạo đơn.
- **Khối Nút phép thử (chỉ hiện khi `LAB_TEST_HOOKS=1`):** bổ sung nút **Đặt lại hệ thống game Rồng Lửa** (`POST /data/game/reset`) bên cạnh đặt lại Danh bạ, đặt lại Task và Gây lỗi mất phản hồi sau khi ghi.

### 3.5. Vết (`/trace`)

- Thanh lọc gọn 1 hàng trên màn hình rộng (Người gọi, Task/Đối tượng, Đề xuất, Cửa vào + nút `Lọc` và `Xoá lọc`) kèm dấu giờ cập nhật và nút `Làm mới`.
- Hai chế độ hiển thị cho từng nhóm đề xuất (chuyển bằng nút gọn, không đổi dữ liệu nguồn):
  - **Chuỗi hành trình gọn (mặc định):** hiện tóm tắt dễ đọc từng bước của một đề xuất (`Soạn -> Xác nhận -> Duyệt -> Ghi`), người gọi, đối tượng, kết quả chấm màu, và mở chi tiết mã kỹ thuật khi cần.
  - **Bảng kỹ thuật 6 cột:** `Thời điểm`, `Nguồn (Nơi gọi · Cửa vào)`, `Tool và ngữ cảnh (người · đối tượng · chi phí)`, `Kết quả`, `Mã lý do & Mã luật`, `Bản luật`, hiển thị trọn vẹn trên laptop mà không tràn ngang.

### 3.6. Tool (`/tools`)

- Bộ lọc nhanh `Tất cả`, `Chỉ đọc`, `Soạn đề xuất` và phân nhóm rõ 2 khối: **7 công cụ của bản đóng gói v0.1 (Game và Lời khai)** và **Công cụ văn phòng (Danh bạ, Task, Nghỉ phép)**.
- Bảng tham số nén gọn, đánh dấu đậm tham số bắt buộc.

**Kết luận:** cả 6 màn hình đều giữ đúng vai trò trung tâm vận hành của Console theo ADR-0006, đồng thời phục vụ trọn vẹn buổi kiểm chứng và demo bản đóng gói v0.1.

## 4. Thiết kế chi tiết các trang người dùng cuối trên Cổng (`lab/gateway`) và `oauth-demo`

### 4.1. Thanh đầu trang trắng Hướng 1 và Đổi vai 1 chạm

Mọi trang cổng bỏ thanh xanh tối cũ, dùng thanh đầu trang trắng sạch (`min-height: 60px`, viền đáy `1px solid var(--line)`):

- **Chưa đăng nhập (`/dang-nhap`, OAuth login):** chỉ hiện `[L] Lab kết nối` và thẻ `Dữ liệu giả`.
- **Đã đăng nhập:** hiện `Chờ tôi duyệt` (kèm số lượng đề xuất đang chờ thực tế của vai đang mở nếu có quyền duyệt), `Kết nối`, và cụm phải gồm tên vai (`Chị Thu · Trưởng ca`) + nút `Đổi vai` dẫn tới `/dang-nhap?next=<đường dẫn hiện tại>`.

### 4.2. Chọn vai (`/dang-nhap` và OAuth Login)

- Sửa dứt điểm lỗi thiếu biến CSS ở `.quick-role-btn` và `.summary-list li`.
- Hiển thị ngữ cảnh điểm đến theo tham số `next` (ví dụ: `"Chọn vai Trưởng ca để xác nhận giới hạn bot"`).
- Chế độ thử nhanh (`LAB_DEMO_QUICK_LOGIN=1`): 3 thẻ vai rõ ràng (`Chị Thu · Trưởng ca`, `Anh Nam · Vận hành`, `Nhân viên trực ca`) cao tối thiểu `64px` có mũi tên chuyển trang, form mật khẩu `trang_...` đóng gọn trong `<details>`.

### 4.3. Xác nhận lời khai giới hạn (`/xac-nhan/loi-khai/:id`)

- Một tờ **Phiếu kiểm soát** thống nhất rộng `48rem` với 4 dải tách biệt bằng đường `1px`:
  1. **Trích dẫn lời khai** đúng nguyên văn câu chuyên gia nói.
  2. **Ba mức cổng sẽ thực thi:** 3 hàng có nhãn chấm màu (`Tự phát ngay`, `Dừng chờ duyệt`) và biểu tượng khóa SVG (`Khóa cứng · Phát hàng loạt`).
  3. **Tác động thử trên 20 phiếu mẫu (hiện ở cả chế độ chuẩn và thử nhanh):** thanh tỷ lệ 3 màu + số đếm thật (`Tự phát / Chờ duyệt / Bị chặn`, số phiếu đổi kết quả) + `<details>` đóng mặc định chứa bảng so sánh 20 phiếu `Luật cũ -> Luật mới`.
  4. **Chân phiếu chìm:** nút chính đen tuyền `Xác nhận áp dụng giới hạn`, giờ hết hạn và mã lời khai nhỏ gọn.
- Sau khi xác nhận: banner xanh lá nêu rõ ai xác nhận lúc mấy giờ, kèm liên kết sang `Chờ tôi duyệt` và lời nhắc quay lại khung chat MausBot.

### 4.4. Hộp Chờ tôi duyệt Master-Detail (`/cho-duyet`) và Trang duyệt giàu ngữ cảnh (`/duyet/:id`)

- **Hộp `/cho-duyet` dạng Master-Detail trên màn hình `>= 56rem`:**
  - Cột trái (`340px`): danh sách đề xuất chờ vai này duyệt, đưa **Nội dung đề xuất** (như `Phát 80 kim cương cho P-104`) lên dòng chính, kèm người yêu cầu và hạn duyệt; bấm mục nào chọn xem ngay (`?chon=<proposalId>`).
  - Cột phải (`1fr`): hiển thị trọn tờ Phiếu duyệt của mục đang chọn để duyệt luôn không phải mở tab mới. Trên màn hình hẹp `< 56rem`, mỗi hàng mở thẳng `/duyet/:id` có nút `<- Quay lại Chờ tôi duyệt`.
- **Logic làm giàu ngữ cảnh game trên phiếu duyệt (`/duyet/:id` và khung phải của `/cho-duyet`):**
  - Với đề xuất loại `compensation`, cổng đọc `fake-game` (`get_incident`, `get_player`, `get_grants`) và tổng đang chờ từ `proposals.gameAmount(...)` để hiện ngay khối **Căn cứ từ hệ thống game**:
    - **Khớp sự cố:** tên sự cố (`S-12 · Sập máy chủ S3`), nhãn xanh `Có trong danh sách ảnh hưởng · Mức chuẩn 30 kc` hoặc cảnh báo đỏ nếu ngoài danh sách.
    - **Thanh cộng dồn kim cương:** `Đã nhận: X kc` + `Đề xuất này: +Y kc` = `Tổng: (X+Y) kc` so với `Trần tự phát: 50 kc`.
    - **Người chơi:** mã người chơi, cấp độ và trạng thái VIP (nếu có).
  - Nếu `fake-game` tạm thời không đọc được, phiếu vẫn mở đầy đủ và hiện 1 dòng thông báo trung tính thay vì lỗi trang.
- **Khối quyết định bất đối xứng (Decision Dock):** giữ nguyên hai `<form method="post">` độc lập (`/duyet/:id/duyet`, `/duyet/:id/tu-choi`) và `csrf`, bố trí `3fr` cho **Duyệt và thực hiện ngay** (nút đen tuyền, ghi chú tuỳ chọn gọn 2 dòng) và `2fr` nền chìm cho **Từ chối đề xuất** (nút viền đỏ, lý do tuỳ chọn gọn 2 dòng).

### 4.5. Thẻ xác nhận đề xuất (`/xac-nhan/:id`), OAuth và `oauth-demo`

- **Thẻ xác nhận (`/xac-nhan/:id`):** thanh bước trạng thái theo đúng số bước thật (3 bước nếu ghi ngay, 4 bước nếu cần duyệt), tiêu đề cụ thể theo loại hành động, thanh `<progress>` khi ghi hàng loạt nhiều mục, nút chính ghi rõ `Gửi chờ duyệt` hoặc `Gửi đề xuất`.
- **OAuth Consent và `/ket-noi`:** đưa mô tả tiếng Việt của từng phạm vi lên trước mã `mcp:read` / `mcp:propose`, hiển thị rõ các trường bị che bởi trần dữ liệu.
- **`lab/oauth-demo`:** dùng chung bộ token Hướng 1 từ `THEME_CSS`, giữ tiêu đề nhận diện `Ứng dụng thử của Lab, dữ liệu giả`.

**Kết luận:** mọi màn hình người dùng cuối đều gọn, sáng, đủ ngữ cảnh ra quyết định và liên thông mượt mà với luồng chat v0.1 trên MausBot.

## 5. Hợp đồng kỹ thuật, API nội bộ và Bảo toàn tương thích

### 5.1. API nội bộ bổ sung trên Console (`lab/console`)

Mọi API chỉ chạy trên `lab/console` (127.0.0.1 hoặc sau `console-gate.mjs`), kiểm tra đủ `Host`, `Origin` và `CSRF` token cho mọi lệnh `POST`:

| Đường dẫn | Phương thức | Việc làm |
| --- | --- | --- |
| `/assets/console.js` | `GET` | Tệp JS thuần gọn (cùng origin, `script-src 'self'`) cho xem trước 20 phiếu trực tiếp, chạy kịch bản Sân chơi không nhảy trang, lọc Tool/Dữ liệu và chuyển Sáng/Tối |
| `/api/permissions/preview-game` | `POST` | Chấm thử 20 phiếu `tickets-preview.json` theo ngưỡng kim cương và vai duyệt đang nhập bằng chính bộ `preview` của `@lab/gateway`, không ghi dữ liệu |
| `/api/playground/call` | `POST` | Gọi 1 kịch bản (5 ca game v0.1 hoặc 6 ca A - F) hoặc tool thủ công qua cổng thật bằng khoá nhân vật tương ứng, trả JSON kết quả + link xác nhận + dòng vết |
| `/data/game/reset` | `POST` | Gọi `POST /admin/reset` của `fake-game` (chỉ bật khi `LAB_TEST_HOOKS=1`) |
| `/data/game/release-grading` | `POST` | Gọi `POST /grading/release` của `fake-game` để mở 10 phiếu kiểm thử khi chạy ca game v0.1 |

Cập nhật đồng bộ danh sách đường dẫn cho phép ở `prototype/deploy/caddy.conf` và `prototype/deploy/runtime/console-gate.mjs` để hỗ trợ `/assets/console.js` và `/api/*`.

### 5.2. Ràng buộc bảo toàn tương thích

- Giữ nguyên 100% tên đường dẫn cũ (`/`, `/tools`, `/permissions`, `/playground`, `/data`, `/trace`, `/dang-nhap`, `/xac-nhan/:id`, `/xac-nhan/loi-khai/:id`, `/cho-duyet`, `/duyet/:id`, `/ket-noi`) và toàn bộ tên trường form để bộ `npm test` và `npm run sr` hiện có giữ xanh.
- Mọi giá trị động đi qua `esc()`, giữ nguyên `PAGE_SECURITY_HEADERS` / `INTERACTION_SECURITY_HEADERS`, không dùng `data:image/svg+xml` trong CSS, không để lại bình luận mới trong mã TypeScript theo quy ước của `AGENTS.md`.
- Mọi chức năng cốt lõi vẫn có đường dự phòng HTML/form thuần khi trình duyệt tắt JavaScript.

## 6. Lộ trình triển khai 4 bước kiểm chứng độc lập

| Bước | Phạm vi tệp | Việc làm chính | Kiểm chứng |
| --- | --- | --- | --- |
| 1. Nền token Hướng 1 | `lab/gateway/src/web/theme.ts`, `lab/oauth-demo/src/pages.ts` | Bảng màu Sáng/Tối Sắc nét Đen-Trắng, 5 bậc chữ `clamp()`, vùng chạm 44px, `cursor: pointer`, thẻ phiếu, nhãn chấm màu, thanh tỷ lệ, thanh dính đáy | `npm run lint` và `npm test -w gateway` |
| 2. Nâng cấp Cổng người dùng cuối | `lab/gateway/src/web/html.ts`, `routes.ts`, `approval-routes.ts`, `declaration-routes.ts`, `oauth/web/pages.ts`, `oauth/web/connections.ts` | Thanh đầu trang trắng + `Đổi vai`; sửa thẻ chọn vai; phiếu lời khai có 20 phiếu ở cả 2 chế độ; hộp duyệt Master-Detail `/cho-duyet` + ngữ cảnh game từ `fake-game` trên `/duyet/:id`; nâng cấp `/xac-nhan/:id` và OAuth | `npm test -w gateway` (cộng test mới cho Master-Detail và ngữ cảnh game) |
| 3. Nâng cấp Console trung tâm & Logic v0.1 | `lab/console/src/layout.ts`, `upstream.ts`, `handler.ts`, `pages.ts`, `permissions-page.ts`, `pages-data.ts`, `pages-trace.ts`, `scenarios.ts`, `client-script.ts`, `caddy.conf`, `console-gate.mjs` | Sidebar App Shell + menu di động `<details>`; Tổng quan hiện lời khai hiện hành; Quyền có khối giới hạn game + preview 20 phiếu live + thanh Lưu dính đáy; Sân chơi có 5 ca game v0.1 + 6 ca A - F lên đầu; Dữ liệu gốc thêm `fake-game` + nhãn `Riêng tư`; Vết 6 cột + chế độ chuỗi hành trình; Tool lọc theo nhóm | `npm test -w console`, `npm test` toàn bộ và `npm run sr` |
| 4. Nghiệm thu trình duyệt thật (R-35) | Toàn bộ `lab/` | Chạy `npm start`, bấm thử mọi nút, form, lọc và điều hướng ở 390px, 820px và 1440px, cả Sáng và Tối, phóng to 200%, thuần bàn phím; cập nhật ảnh chụp `lab/console/screenshots/` | Báo cáo Delivery Gate PASS đủ 4 khối + `python tools/check-docs.py` ra `0 problem(s)` |

**Kết luận:** thiết kế giữ trọn Console làm trung tâm vận hành, bám sát đúng phạm vi bản đóng gói v0.1, sẵn sàng triển khai từ Bước 1 ngay khi bạn xác nhận.
