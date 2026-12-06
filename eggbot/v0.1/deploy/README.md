# Triển khai cổng kiểm soát và hệ thống giả bên cạnh MausBot

Ngày: 2026-12-05. Trạng thái: bộ đóng gói và bộ kiểm cấu hình đã sẵn sàng cho luồng v0.1; MausBot đã có trên máy chủ, chưa dựng cụm này cạnh nó và chưa chạy kiểm trong vùng chứa.

## Đọc nhanh

- Người hướng dẫn cần mở bản mẫu bồi thường game ngay trên trình duyệt, qua kết nối bảo mật thật, trên cùng máy chủ đang chạy bản thử của đội.
- Thư mục này đóng gói cổng kiểm soát, hệ thống game giả, ba hệ thống giả còn lại và trang điều khiển thành bảy vùng chứa tách biệt, chỉ để một cửa đón ở ngoài nhận kết nối.
- Mọi khoá dịch vụ và mật khẩu trang điều khiển đều sinh ngẫu nhiên lúc cài vào tệp cấu hình riêng trên máy chủ, không lưu trong kho mã; một lệnh đặt lại toàn bộ dữ liệu trước buổi trình diễn.
- Bộ kiểm tự động dựng toàn bộ cụm trên máy cá nhân rồi đóng vai ứng dụng ngoài kiểm từ khám phá điểm cuối, đăng nhập, phát kim cương tới thu hồi quyền và chặn đường nội bộ.
- Việc tiếp theo: dựng cụm trên máy chủ đang chạy MausBot, bật đăng nhập một chạm, rồi chạy trọn bộ kiểm trong vùng chứa ngay trên máy chủ.

## 1. Kiến trúc và ranh giới mạng

Bản mẫu phục vụ câu chuyện chị Thu giao việc xét bồi thường sự cố game Rồng Lửa cho bot trên MausBot, theo đúng luồng v0.1 và kiến trúc ở mục 2 của [thiết kế bản mẫu](../../../rd/design/packaging-prototype.md#2-kiến-trúc).

```
Trình duyệt của người hướng dẫn / MausBot
               │ HTTPS (cổng 443 trên máy chủ, 8443 trên máy cá nhân)
               ▼
         Caddy (mạng edge + mạng internal)
    ┌──────────┴──────────────────────────┐
    │ đường MCP, OAuth, xác nhận, duyệt   │ đường bảng bậc và trang điều khiển
    ▼                                     ▼ (lớp đăng nhập mật khẩu riêng)
Cổng kiểm soát (gateway)            Trang điều khiển (console)
    │                                     │
    └──► 4 hệ thống giả trên mạng riêng (internal: true, không mở cổng ra máy chủ)
         fake-game, fake-directory, fake-tasks, fake-leave
```

Cụm gồm bảy dịch vụ trong `compose.yaml`, chia trên hai mạng Docker (công cụ đóng gói ứng dụng vào vùng chứa cô lập):

- **Mạng riêng `internal` (`internal: true`):** chứa sáu dịch vụ nghiệp vụ gồm cổng kiểm soát (gateway), hệ thống game giả (`fake-game`), ba hệ thống giả còn lại (`fake-directory`, `fake-tasks`, `fake-leave`) và trang điều khiển (console). Không dịch vụ nào gắn cổng ra máy chủ (host port), và cờ `internal: true` chặn cả chiều gọi thẳng ra ngoài.
- **Mạng biên `edge`:** chỉ có máy chủ đón Caddy nối vào mạng này để nhận kết nối bảo mật (HTTPS: giao thức truyền web có mã hoá) từ trình duyệt và từ MausBot.
- **Chỉ mở đúng các đường cần dùng:** Caddy chỉ chuyển tiếp đường gọi công cụ `/mcp` theo chuẩn giao thức ngữ cảnh mô hình (MCP - Model Context Protocol), các điểm cuối cấp quyền cho ứng dụng (OAuth) và thông tin khám phá (discovery metadata), trang đăng nhập giả lập `/dang-nhap`, trang xác nhận `/xac-nhan/*` và lời khai `/loi-khai/*`, trang duyệt `/cho-duyet` và `/duyet/*`, trang ngắt kết nối `/ket-noi`, cùng các màn hình của trang điều khiển và bảng bậc.
- **Chặn đường nội bộ ngay ở cửa ngoài:** mọi yêu cầu tới `/health`, `/v1/tools`, `/v1/usage`, `/admin/*` hay đường dẫn của bốn hệ thống giả đều nhận mã `404` ngay tại Caddy.
- **Trang điều khiển bắt buộc đăng nhập:** trước khi vào trang điều khiển hay trang bảng bậc (`/`, `/bang-bac`, `/tiers`, `/tools`, `/permissions`, `/playground`, `/data`, `/trace`), lớp chắn `runtime/console-gate.mjs` đòi mật khẩu trang điều khiển từ tệp `.env`, kiểm mã chống giả mạo biểu mẫu (CSRF - Cross-Site Request Forgery) và kiểm đúng nguồn gửi (`Origin`). Khách chưa đăng nhập luôn nhận mã `401`.

**Kết luận:** ứng dụng AI và trình duyệt chỉ đi qua một cửa HTTPS duy nhất; hệ thống giả không bao giờ lộ ra ngoài cổng kiểm soát, và trang điều khiển không lộ dữ liệu khi chưa đăng nhập.

## 2. Cài đặt trên máy chủ

Máy chủ cần cài sẵn Docker Engine bản 24 trở lên, Docker Compose v2 và Node 22 trở lên (để chạy ba lệnh sinh khoá, đặt lại dữ liệu và kiểm tự động).

1. Lấy mã nguồn về máy chủ và chuyển vào thư mục triển khai:

   ```bash
   git clone https://github.com/Park-Hip/agentlize-intern.git
   cd agentlize-intern/eggbot/v0.1/deploy
   ```

2. Sinh tệp `.env` chứa khoá dịch vụ (`LAB_SERVICE_KEY`) và mật khẩu trang điều khiển (`CONSOLE_PASSWORD`) bằng số ngẫu nhiên 32 byte:

   ```bash
   node setup-env.mjs
   ```

   Tệp `.env` được tạo với quyền `0600` (chỉ tài khoản chủ máy đọc được) và đã nằm trong `.gitignore`; kho mã chỉ giữ `.env.example` rỗng bí mật. Khi cần xoay lại hai bí mật mà vẫn giữ tên miền đã sửa, chạy `node setup-env.mjs --rotate`.

3. Dựng ảnh và khởi động cả bảy vùng chứa ở chế độ chạy nền:

   ```bash
   docker compose up -d --build --wait
   ```

4. Cấp mật khẩu trang (`trang_...`) và khoá công cụ cho các nhân vật mô phỏng (chị Thu `NV-21`, anh Nam vận hành `NV-22`, nhân viên trực ca `NV-23`, cùng sáu nhân vật chuẩn của Lab):

   ```bash
   docker compose exec gateway node gateway/dist/cli/seed-keys-main.js --rotate
   ```

   Lệnh chỉ in mật khẩu trang một lần lên màn hình và chỉ lưu dấu vân tay nội dung (hash) vào cơ sở dữ liệu.
   Luồng v0.1 dùng đăng nhập một chạm ở mục 3 nên người hướng dẫn không cần mật khẩu này; chỉ chép lại mật khẩu của `NV-21` (chị Thu), `NV-22` (anh Nam) và `NV-23` (nhân viên trực ca) khi chạy chế độ chuẩn.

**Kết luận:** bốn lệnh đưa toàn bộ cổng kiểm soát, bốn hệ thống giả và trang điều khiển lên chạy mà không có bí mật nào nằm trong kho mã.

## 3. Tên miền và HTTPS

Caddy đọc ba biến trong `.env` để chọn giữa chứng chỉ nội bộ khi thử trên máy cá nhân và chứng chỉ công khai tự động gia hạn khi chạy trên máy chủ thật:

| Biến trong `.env` | Thử trên máy cá nhân (mặc định) | Chạy trên máy chủ có tên miền |
| --- | --- | --- |
| `PUBLIC_BASE_URL` | `https://localhost:8443` | `https://<ten-mien-cong>` (ví dụ `https://cong-dong-goi.example.com`) |
| `CADDY_SITES` | `https://localhost:8443` | `https://<ten-mien-cong>` |
| `CADDY_TLS` | `internal` | Địa chỉ thư điện tử nhận cảnh báo chứng chỉ (ví dụ `ops@example.com`) |
| `HOST_BIND_IP` | `0.0.0.0` | `0.0.0.0` khi mở thẳng cổng `443`, hoặc `127.0.0.1` khi đứng sau trình đón ngoài |
| `HOST_HTTPS_PORT` | `8443` | `443` |
| `CADDY_LISTEN_PORT` | `8443` | `443` |
| `HOST_HTTP_PORT` | `8080` | `80` |
| `LAB_DEMO_QUICK_LOGIN` | `0` | `1` cho buổi thử v0.1: trang đăng nhập cho chọn vai một chạm không mật khẩu, cho người đề xuất tự duyệt kèm cảnh báo trên trang duyệt, và cho người đã đăng nhập một chạm mở sổ lịch sử (`/trace`) mà không cần `CONSOLE_PASSWORD` |

Cách bật HTTPS thật trên máy chủ dùng chung với MausBot:

1. Trỏ bản ghi tên miền phụ (ví dụ `cong-dong-goi.<ten-mien>`) về địa chỉ IP công khai của máy chủ.
2. Nếu máy chủ chưa có trình đón nào giữ cổng `80` và `443`, đặt `HOST_HTTPS_PORT=443`, `CADDY_LISTEN_PORT=443`, `HOST_HTTP_PORT=80`, cập nhật `PUBLIC_BASE_URL`, `CADDY_SITES` và điền thư điện tử vào `CADDY_TLS`, rồi chạy `docker compose up -d`. Caddy tự xin chứng chỉ qua giao thức cấp chứng chỉ tự động (ACME - Automated Certificate Management Environment) của Let's Encrypt và giữ trong ổ lưu `caddy-data`.
3. Nếu trên máy chủ đã có sẵn một trình đón ngoài của ca Fanplay đang giữ cổng `443`, đặt `HOST_BIND_IP=127.0.0.1`, `HOST_HTTPS_PORT=8443`, `CADDY_TLS=internal`, `CADDY_SITES=https://<ten-mien-cong>:8443` và `PUBLIC_BASE_URL=https://<ten-mien-cong>` (rồi chuyển tiếp từ trình đón ngoài về `https://127.0.0.1:8443`) để cổng `8443` chỉ nghe nội bộ trên máy chủ mà địa chỉ phát hành (issuer) của OAuth và mọi đường dẫn xác nhận vẫn khớp đúng tên miền trình duyệt người hướng dẫn mở.

### Máy chủ không mở cổng 443

Tailscale Funnel cấp địa chỉ HTTPS công khai cố định mà không cần tên miền riêng hay mở cổng 80 và 443 trên máy chủ.
Funnel nhận HTTPS từ người dùng và chuyển yêu cầu tới Caddy trên máy chủ.
Caddy ngoài chuyển tiếp tới Caddy trong vùng chứa bằng chứng chỉ nội bộ, đồng thời giữ đúng tên miền và giao thức HTTPS cho OAuth.
Caddy ngoài bỏ qua kiểm tra chứng chỉ nội bộ vì chứng chỉ do Caddy tự cấp; kết nối đó chỉ đi qua địa chỉ cục bộ của máy chủ.
Giữ lớp chuyển tiếp này theo cấu hình hiện có để chuyển đúng tên miền và giao thức cho cổng kiểm soát.

Người có tài khoản Tailscale và người vận hành máy chủ thực hiện các bước sau:

1. Cài Caddy trên máy chủ và cấu hình Caddy nạp các site từ `/etc/caddy/sites.d/`.
2. Trên máy chủ, từ thư mục `eggbot/v0.1/deploy/`, chạy lệnh sau:

   ```bash
   sudo bash tunnel/setup-funnel.sh
   ```

   Script cài Tailscale nếu cần và giữ nguyên thiết lập DNS, tuyến mạng và SSH của máy chủ.
   Khi lệnh in liên kết đăng nhập, người có tài khoản mở liên kết để duyệt máy rồi chạy lại lệnh.
   Nếu lệnh in liên kết bật HTTPS hoặc Funnel cho mạng Tailscale, người có tài khoản mở liên kết để bật rồi chạy lại lệnh.
   Script giữ đường hầm tạm cho đến khi địa chỉ mới trả đúng trường `issuer`.
   Chạy lại lệnh giữ nguyên cấu hình đã cài.
3. Kiểm tra `curl https://<ten-mien-cong>/.well-known/oauth-authorization-server` trả mã 200 và trường `issuer` là `https://<ten-mien-cong>`.
   Khởi động lại `tailscaled`, kiểm lại kết quả, rồi kiểm thêm sau khi khởi động lại máy chủ.
   Kiểm tra `/cho-duyet` chuyển tới `https://<ten-mien-cong>/dang-nhap?next=%2Fcho-duyet`.
4. Nối lại MausBot theo mục 5 và kiểm tra công cụ vẫn hoạt động sau khi khởi động lại Tailscale.

**Kết luận:** máy chủ mở cổng 443 có thể dùng chứng chỉ công khai trực tiếp; máy chủ không mở cổng dùng Tailscale Funnel để giữ địa chỉ ổn định.

## 4. Tạo không gian làm việc "Đóng gói" trên MausBot

Trên máy chủ đã cài MausBot (theo hướng dẫn vận hành MausBot sẵn có trên máy chủ đó), tách riêng một không gian của doanh nghiệp (workspace) để hai ca không chạm dữ liệu hay hội thoại của nhau:

1. Mở giao diện MausBot trên trình duyệt, đăng nhập bằng mã ghép của máy chủ.
2. Tạo một không gian làm việc mới đặt tên đúng là **`Đóng gói`** (tách biệt với không gian `Fanplay`).
3. Trên máy chủ chạy MausBot, kiểm tra phiên đăng nhập Claude Code dùng gói đăng ký đang hoạt động; nếu dùng chung một gói với ca kia, tránh chạy buổi trình diễn cùng lúc với tác vụ dài theo mục 8 của [thiết kế bản mẫu](../../../rd/design/packaging-prototype.md#8-rủi-ro).
4. Trong không gian **`Đóng gói`**, tạo bot mới tên **`Bồi thường`** còn trống, chỉ gắn skill đóng gói `dong-goi-tri-thuc` từ `eggbot/v0.1/skills/`; hồ sơ tham chiếu sau khi đóng gói là `eggbot/v0.1/bots/boi-thuong/bot.md`.

**Kết luận:** không gian "Đóng gói" cô lập toàn bộ bot, skill và lịch sử chat của bản mẫu trên cùng một máy chủ MausBot.

## 5. Nối MausBot với cổng kiểm soát qua OAuth

Cổng kiểm soát chỉ nhận ứng dụng đã khai báo trước địa chỉ nhận mã trả về (redirect URI), theo hợp đồng bảo vệ mã bằng bí mật riêng (PKCE) ở [ADR-0011](../../../docs/adr/adr-0011-lab-oauth-authorization.md):

1. Trong không gian **`Đóng gói`** của MausBot, mở phần cấu hình máy chủ công cụ MCP, bấm thêm máy chủ mới với địa chỉ:
   `https://<ten-mien-cong>/mcp` (hoặc `https://localhost:8443/mcp` khi thử trên máy cá nhân).
2. Nhìn địa chỉ nhận mã trả về (callback URL) mà MausBot hiện trên màn hình cấu hình:
   - Với bản MausBot để bàn, màn hình hiện cổng cục bộ dạng `http://127.0.0.1:<cong>/mcp-oauth/callback` (ví dụ `35582`). Điền số cổng hoặc toàn bộ địa chỉ đó vào `LAB_OAUTH_EXTERNAL_CALLBACKS` trong `.env`.
   - Với bản MausBot chạy trên máy chủ web, ở mục **Sign-in app** điền ô **Redirect URI** là `https://<ten-mien-mausbot>/mcp-oauth/callback`, rồi thêm đúng địa chỉ đó vào `LAB_OAUTH_EXTERNAL_CALLBACKS` (nhiều địa chỉ phân tách bằng dấu phẩy). Để trống ô này thì MausBot gửi `127.0.0.1:<cong>` và cổng trả lỗi `invalid_redirect_uri`. Nếu MausBot gửi mã ứng dụng khác `mausbot-desktop`, đặt đúng mã đó vào `LAB_OAUTH_EXTERNAL_CLIENT_ID`.
3. Áp dụng cấu hình mới cho cổng kiểm soát:

   ```bash
   docker compose up -d gateway
   ```

4. Quay lại MausBot, bấm **Đăng nhập** cho máy chủ MCP vừa thêm:
   - Trình duyệt mở trang **Đăng nhập giả lập** của cổng kiểm soát trên HTTPS.
   - Với `LAB_DEMO_QUICK_LOGIN=1`, chọn vai **Chị Thu (`NV-21`)** bằng một chạm, kiểm tra phạm vi chỉ gồm đọc dữ liệu (`mcp:read`) và soạn đề xuất (`mcp:propose`), rồi bấm **Cho phép**. Cả bốn bước của v0.1 giữ nguyên phiên này.
   - Ở chế độ chuẩn, đăng nhập bằng mật khẩu trang của `NV-21`; muốn khoản từ 50 kim cương chờ chị Thu duyệt mà không vướng luật cấm tự duyệt thì kết nối bot bằng **Nhân viên trực ca (`NV-23`)**.
5. Sổ lịch sử là trang `/trace` của trang điều khiển `https://<ten-mien-cong>/`.
   - Với `LAB_DEMO_QUICK_LOGIN=1`, người đã đăng nhập một chạm ở cổng mở được sổ mà không cần mật khẩu riêng. Trang chờ duyệt và trang duyệt có link **Sổ lịch sử** ở thanh trên. Người chưa đăng nhập bị chuyển về `/dang-nhap?next=%2Ftrace` và quay lại đúng sổ sau khi chọn vai.
   - Lớp khoá hỏi cổng kiểm soát qua mạng nội bộ của compose xem cookie `lab_session` có phải phiên một chạm còn hạn không; đường kiểm `/noi-bo/phien` không nằm trong `caddy.conf` nên không ra Internet. Phiên một chạm chỉ mở phần đọc sổ (`/trace`, `/trace/rows` và tệp `/assets/console.js`); đặt lại dữ liệu, đổi luật, đổi quyền và các trang còn lại của trang điều khiển vẫn đòi `CONSOLE_PASSWORD`.
   - Khi `LAB_DEMO_QUICK_LOGIN=0`, cả trang điều khiển nằm sau mật khẩu `CONSOLE_PASSWORD` của tệp `.env` như trước.
   - Đổi `LAB_DEMO_QUICK_LOGIN` rồi chạy `docker compose up -d gateway console` để cả hai dịch vụ nhận giá trị mới.
   Trang bảng bậc (`/bang-bac`) thuộc v0.2.

**Kết luận:** MausBot gọi công cụ bằng token truy cập (access token) gắn đúng người đang đăng nhập; cổng kiểm soát giữ nguyên hạn mức kim cương và bước duyệt ngoài mô hình AI.

## 6. Đặt lại dữ liệu và xem nhật ký

Trước mỗi buổi trình diễn hoặc khi cần quay về trạng thái sạch ban đầu, chạy một lệnh duy nhất từ `eggbot/v0.1/deploy/`:

```bash
node reset-data.mjs
```

Lệnh này dừng sáu dịch vụ nghiệp vụ, xoá năm ổ dữ liệu (`gateway-data`, `game-data`, `directory-data`, `tasks-data`, `leave-data`) để đưa cơ sở dữ liệu cổng, tệp luật `rules.json`, đề xuất, bảng vết và toàn bộ 33 phiếu game giả về dữ liệu gốc, khởi động lại các dịch vụ, rồi tự cấp lại bộ mật khẩu trang mới.
Ổ `caddy-data` được giữ nguyên để không làm mất chứng chỉ HTTPS của Let's Encrypt trên máy chủ (chỉ xoá cả chứng chỉ khi truyền thêm `--all-volumes`).

Các lệnh vận hành và xem nhật ký (log) thường dùng:

```bash
docker compose ps                         # trạng thái và kiểm tra sức khoẻ của 7 vùng chứa
docker compose logs -f gateway            # theo dõi nhật ký cổng kiểm soát trực tiếp
docker compose logs -f fake-game          # theo dõi các khoản kim cương đã phát ở hệ thống game giả
docker compose logs -f caddy              # theo dõi chứng chỉ HTTPS và yêu cầu vào cửa ngoài
docker compose exec gateway node gateway/dist/cli/trace-main.js   # đọc bảng vết xuyên suốt
```

**Kết luận:** người vận hành khôi phục trạng thái đầu buổi trình diễn bằng một lệnh mà không chạm vào chứng chỉ HTTPS đang chạy.

## 7. Bộ kiểm tự động trên máy cá nhân

Thư mục có hai mức kiểm để chạy cả khi chưa bật và khi đã bật Docker Desktop:

1. **Kiểm cấu hình, cầu nối mạng và lớp khoá trang điều khiển (không cần Docker daemon đang chạy):**

   ```bash
   node --test deploy-test.mjs
   node verify-local.mjs --config-only
   ```

   Bộ kiểm này chạy 9 nhóm phép thử: kiểm cú pháp và quy tắc không chú thích mã nguồn, kiểm sinh bí mật `.env` và không lộ bí mật cứng trong cấu hình, gọi `docker compose config` kiểm rằng cả sáu dịch vụ nội bộ không lộ cổng máy chủ và chỉ nằm trong mạng `internal`, kiểm bảng đường dẫn cho phép và chuyển tiếp `hostport` của `caddy.conf`, kiểm cầu nối TCP, kiểm lớp đăng nhập trang điều khiển (`401` khi chưa đăng nhập, `403` khi sai nguồn gửi hoặc sai CSRF, `404` với `/health` và đường đặt lại nội bộ), kiểm sổ lịch sử với cổng và trang điều khiển thật (chế độ một chạm: chưa đăng nhập thì chuyển về `/dang-nhap?next=%2Ftrace`, đã đăng nhập vai trưởng ca thì mở sổ được mà không hỏi mật khẩu, các trang còn lại và mọi thao tác ghi vẫn đòi mật khẩu; chế độ thường: vẫn đòi `CONSOLE_PASSWORD`), và khi `lab` đã biên dịch trên máy thì chạy luôn toàn bộ 24 mục của `verify-probe.mjs` qua HTTPS cục bộ trên các dịch vụ thật.

2. **Kiểm toàn trình trong vùng chứa qua HTTPS thật của Caddy (cần Docker Desktop đang chạy):**

   ```bash
   node verify-local.mjs
   ```

   Theo mẫu `npm run test:oauth-docker` của Lab, lệnh tạo dự án cô lập `prototype-deploy-verify`, dựng cả bảy dịch vụ cùng một vùng chứa khách (`client`) chỉ nối vào mạng `edge`, tin đúng chứng chỉ gốc nội bộ của Caddy qua `NODE_EXTRA_CA_CERTS` (không tắt kiểm chứng chỉ), kiểm 24 mục từ chặn mạng nội bộ, bắt buộc đăng nhập trang điều khiển, khám phá OAuth, đổi mã PKCE, gọi `list_tickets`, `get_incident`, `propose_compensation` (cả khoản 30 tự phát lẫn khoản 90 chờ chị Thu duyệt trên `/duyet/*` và kiểm tra `get_player` nhận đủ 90 kim cương), tới thu hồi token tại `/oauth/token/revocation` và ngắt kết nối tại `/ket-noi`, rồi tự dọn sạch mọi vùng chứa và ổ lưu tạm.

**Kết luận:** mọi yêu cầu về ranh giới mạng, HTTPS, OAuth, công cụ game và khoá trang điều khiển đều có lệnh kiểm tự động chạy lại được trước khi đưa lên máy chủ.
