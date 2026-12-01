# Nghiệm thu client ngoài qua Docker HTTPS

Ngày: 2026-11-29. Trạng thái: bộ kiểm trong container đạt 27/27 mục; phần đăng nhập MausBot thật còn chờ người chạy.

## Đọc nhanh

- Mục đích: chứng minh một ứng dụng ngoài gọi được cổng Lab qua HTTPS từ chính nơi nó chạy, không chỉ từ máy chủ Lab.
- Cách làm: dựng cổng Lab trong Docker sau một lớp HTTPS, rồi gọi từ một container khác trên cùng mạng thử.
- Chứng chỉ sinh lúc chạy có tên DNS khớp tên trong container, CA được tin theo cấu hình môi trường, không tắt kiểm TLS.
- Bộ kiểm trong container đạt 27/27 mục: discovery, cấp quyền, đổi mã, MCP, thu hồi và các trường hợp sai.
- Còn lại: người phụ trách chạy các bước đăng nhập MausBot thật ở mục 6 để ghi nhận tương thích.

## 1. Khác gì bản chạy trên máy

Bản [ứng dụng thử](../README.md) chạy mọi thứ trên máy, dùng tên `*.localhost` và cấp chứng chỉ cho các tên đó.
Máy chủ Lab tự gọi tới `gateway.localhost` được, nhưng một container thì không thấy tên đó, và chứng chỉ `*.localhost` cũng không khớp một tên máy trong mạng Docker.
Mục này dựng lại đúng lớp HTTPS đó nhưng đổi sang một tên DNS trong container là `lab-gateway`, sinh chứng chỉ cùng lúc chạy với SAN đúng tên này, và giữ nguyên mã cổng.

Bộ khung dùng lại các helper của #183, không viết bộ sinh chứng chỉ thứ hai:

- `oauth-demo/src/https/cert.ts` sinh chứng chỉ lúc chạy; mục này gọi nó với danh sách tên và địa chỉ chỉ IP do fixture truyền vào.
- `oauth-demo/src/https/front.ts` là lớp HTTPS đứng trước cổng; mục này cho nó bind địa chỉ của mạng thử thay vì loopback.
- `oauth-demo/src/ca-fetch.ts` là bộ `fetch` tin đúng một CA; cả ứng dụng thử lẫn bộ kiểm trong container dùng lại nó.

## 2. Kiến trúc và ranh giới

```
client (container)  ──HTTPS──►  gateway (container)  ──HTTP loopback──►  ba hệ thống giả
  tin CA lúc chạy                 lớp HTTPS :8443 trên 0.0.0.0            chỉ nghe 127.0.0.1
                                  cổng Lab :8790 trên 127.0.0.1
```

- Hai container nằm trên một mạng Docker riêng tên `testnet`; không container nào mở cổng ra máy chủ hay ra Internet.
- Lớp HTTPS chỉ nghe trên giao diện của mạng `testnet`, không bind `0.0.0.0` của máy chủ.
- Cổng Lab và ba hệ thống giả vẫn chỉ nghe `127.0.0.1` bên trong container, đúng ranh giới cũ.
- Ba hệ thống giả vẫn nằm sau cổng, không có cổng nào được mở ra mạng thử.
- Không dùng đường hầm; mọi thứ tắt khi lệnh chạy xong.
- Cổng tự tắt sau 15 phút nhờ biến `LAB_DOCKER_MAX_MINUTES`, nên không có tiến trình mở vô thời hạn.

**Kết luận:** chỉ lớp HTTPS ra tới mạng thử, phần còn lại giữ nguyên ranh giới.

## 3. Chứng chỉ và CA

- Tên DNS dùng bên trong container là `lab-gateway` (và một tên thứ hai `lab-gateway-alt` cho phép thử sai issuer).
- Chứng chỉ sinh lúc chạy, tự ký, có SAN đúng hai tên này; không có tệp chứng chỉ nào nằm trong repo.
- CA là chính chứng chỉ đó, ghi ra `/run/lab/ca.crt` trong volume dùng chung.
- Client tin CA qua hai đường: `NODE_EXTRA_CA_CERTS=/run/lab/ca.crt` cho cả tiến trình, và bộ `fetch` tin đúng CA đó cho từng lời gọi.
- Không đặt `NODE_TLS_REJECT_UNAUTHORIZED=0` ở bất kỳ đâu; kiểm TLS luôn bật.
- Không cài CA vào kho chứng chỉ của máy chủ hay của hệ điều hành.

Hai phép kiểm chứng minh điều này có hiệu lực:

- Một client cấu hình đúng nhưng tin một CA khác thì bị từ chối (`a client trusting the wrong certificate is refused`).
- Một client cấu hình nhầm tên máy `lab-gateway-alt` thì tài liệu discovery khai issuer `lab-gateway` và bị từ chối (`a client configured for another host refuses the wrong issuer`).

**Kết luận:** tin CA theo cấu hình môi trường, không tắt kiểm TLS, và sai chứng chỉ hay sai issuer đều bị chặn.

## 4. Chạy bộ kiểm trong container

Từ thư mục `lab/`, cần Docker đang chạy:

```
npm run test:oauth-docker
```

Lệnh dựng ảnh (hai tầng: tầng dựng có trình biên dịch cho `better-sqlite3`, tầng chạy chỉ có phần đã dựng), mở mạng `testnet`, chạy container `gateway`, đợi tệp `ready`, rồi chạy container `client`.
Mã thoát là mã của container `client`; đạt là `0`.
Lệnh luôn dọn dẹp sau khi chạy, dù đạt hay hỏng: nó gọi `docker compose down --volumes --remove-orphans` ở đầu và ở cuối, nên không còn container, mạng hay volume nào mang tên `lab-oauth-docker`.
Phần chạy và phần dọn nằm trong `scripts/oauth-docker.ts`, và mã thoát của `client` được giữ làm mã thoát của cả lệnh.

Mỗi lần chạy bắt đầu từ volume rỗng: `gateway-entry` xoá `ready`, `ca.crt`, `pages.json`, `fixture.json` và thư mục dữ liệu ngay lúc khởi động, trước khi ghi bản mới.
Nhờ vậy một lần chạy bị ngắt giữa đường không để lại tệp cũ làm client thấy `ready` trước khi cổng mới sẵn sàng.

Dọn tay nếu cần, ví dụ sau khi ngắt bằng Ctrl+C giữa lúc dựng:

```
docker compose -f oauth-demo/docker/compose.yaml down --volumes --remove-orphans
```

### 4.1. Bộ kiểm kiểm gì

| Nhóm | Mục kiểm |
| --- | --- |
| Discovery | Hai tài liệu khai cùng issuer và cùng endpoint; không công bố `registration_endpoint`; không công bố hỗ trợ tài liệu định danh; liệt kê `none` và PKCE S256 |
| Tài nguyên | Metadata tài nguyên bảo vệ khai đúng `https://lab-gateway:8443/mcp` và đúng issuer |
| Trường hợp sai | Sai chứng chỉ bị từ chối; sai issuer bị từ chối; `authorize` và `token` từ chối `resource` khác |
| Đăng nhập | Hoa hoàn tất đồng ý và callback loopback nhận mã; callback mang đúng `iss` |
| Đổi mã | Hoa đổi mã được, không có refresh token |
| MCP | Hoa và Nam cùng đọc task; Hoa đọc lại sau khi Nam kết nối; Nam bị từ chối task ngoài phòng |
| Thu hồi | Ngắt Nam thì Nam bị chặn ở lượt sau; Hoa vẫn đọc được |
| Vết | Vết ghi đúng người và đúng client; hai grant khác nhau; không có token thô trong vết |

**Kết luận:** bộ kiểm chứng minh cả đường đúng lẫn các đường sai, không chỉ một lần đổi mã thành công.

### 4.2. Kết quả lần chạy

Ngày 2026-11-29, trên Docker Desktop 28.3.0 (nhân Linux), Node 22 trong ảnh:

```
client-1   | 27/27 checks passed
client-1 exited with code 0
```

Log của cả hai container đã được che bí mật: bộ kiểm gom mọi mã cấp quyền và mật khẩu trang vào một tập rồi thay bằng `***` trước khi in; nó chỉ in đường dẫn đã lược query, không in mã hay token.

## 5. Cấu hình trong fixture

| Biến | Giá trị | Việc |
| --- | --- | --- |
| `LAB_DOCKER_PUBLIC_HOST` | `lab-gateway` | Tên DNS trong mạng thử, dùng làm issuer và tài nguyên |
| `LAB_DOCKER_PUBLIC_HOST_ALT` | `lab-gateway-alt` | Tên thứ hai, dùng cho phép thử sai issuer |
| `LAB_DOCKER_HTTPS_PORT` | `8443` | Cổng lớp HTTPS |
| `LAB_DOCKER_GATEWAY_PORT` | `8790` | Cổng nội bộ của cổng Lab (chỉ loopback) |
| `LAB_OAUTH_EXTERNAL_CALLBACKS` | `35582` | Cổng callback của MausBot, đăng ký trước cho client `mausbot-desktop` |
| `LAB_DOCKER_MAX_MINUTES` | `15` | Cổng tự tắt sau số phút này |
| `LAB_DOCKER_RUN_DIR` | `/run/lab` | Volume giữ `ca.crt`, `pages.json`, `fixture.json` và dữ liệu cổng |

Bí mật dịch vụ, bộ khoá OAuth và mật khẩu trang đều sinh lúc chạy; không có giá trị nào nằm trong repo.

**Kết luận:** mọi thứ cần cho một lần chạy đều sinh lúc chạy; repo không giữ bí mật.

## 6. Checklist tay cho phần MausBot

Phần này người phụ trách chạy bằng tay trên máy có MausBot, vì bộ kiểm tự động không thay được một lần đăng nhập thật.
Mỗi bước ghi kết quả vào bảng ở mục 6.9; ghi đúng cột, không sửa câu.

### 6.1. Cấu hình callback

1. Mở MausBot, vào phần cấu hình máy chủ MCP, thêm một máy chủ với địa chỉ `https://lab-gateway:8443/mcp` nếu máy chạy trong cùng mạng Docker; nếu không, dùng một địa chỉ HTTPS khác mà cả trình duyệt lẫn MausBot gọi tới được.
2. MausBot hiện cổng callback cần đăng ký ngay trên màn hình cấu hình; chép đúng cổng đó, ví dụ `35582`.
3. Đặt cổng đó vào `LAB_OAUTH_EXTERNAL_CALLBACKS` của cổng Lab trước khi MausBot đăng nhập.
4. Đặt CA thử cho tiến trình MausBot bằng `NODE_EXTRA_CA_CERTS` trỏ tới `/run/lab/ca.crt` (hoặc bản sao CA của lần chạy), không tắt kiểm TLS.
5. Khởi động lại MausBot sau khi đặt biến môi trường, vì chứng chỉ chỉ được đọc lúc tiến trình khởi động.

Ghi kết quả bước 1 tới 5 vào dòng "Cấu hình callback" của bảng 6.9.

### 6.2. Đăng nhập Hoa

1. Trong MausBot, bấm Đăng nhập cho máy chủ vừa thêm.
2. Trình duyệt mở trang đăng nhập giả lập của cổng Lab; chọn nhân vật **Nguyễn Thị Hoa (NV-02)**.
3. Lấy mật khẩu trang của Hoa từ tệp `/run/lab/pages.json` (khoá `NV-02`), dán vào ô mật khẩu.
4. Bấm **Đăng nhập giả lập**.
5. Ở trang đồng ý, kiểm tên ứng dụng là MausBot, tên người là Hoa, phạm vi chỉ đọc và soạn đề xuất, rồi bấm **Cho phép**.
6. Kiểm MausBot báo đã đăng nhập, và gọi thử một công cụ đọc như tra danh bạ tìm anh Minh.

### 6.3. Đăng nhập Nam

1. Trên cùng máy và cùng máy chủ đó, bấm Đăng nhập cho **Lê Hoàng Nam (NV-05)**.
2. Dán mật khẩu trang của Nam lấy từ `pages.json` (khoá `NV-05`).
3. Bấm **Cho phép** ở trang đồng ý.
4. Ghi lại MausBot còn giữ được kết nối của Hoa hay không, vì bản để bàn chỉ giữ một lần đăng nhập cho mỗi máy chủ.

### 6.4. Hỏi xen kẽ

1. Hỏi bằng Hoa một câu đọc dữ liệu, ví dụ tra danh bạ tìm anh Minh.
2. Đổi sang Nam hỏi một câu đọc dữ liệu, ví dụ xem task T-12.
3. Quay lại Hoa hỏi lại câu thứ nhất.
4. Ghi lại mỗi lượt trả lời đúng người hay bị lẫn người.

### 6.5. Nam hỏi dữ liệu không có quyền

1. Hỏi bằng Nam một task ngoài phòng Vận hành, ví dụ `T-61`.
2. Kiểm cổng trả câu "Không tìm thấy task", cùng câu với task không tồn tại.
3. Kiểm không có dữ liệu của task đó xuất hiện trong câu trả lời.

### 6.6. Thu hồi Nam

1. Mở `https://lab-gateway:8443/ket-noi` trong trình duyệt, đăng nhập giả lập bằng mật khẩu trang của Nam.
2. Bấm **Ngắt kết nối** ở dòng ứng dụng MausBot của Nam.
3. Trong MausBot, hỏi lại bằng Nam.
4. Kiểm lượt đó bị chặn với lỗi thẻ truy cập không hợp lệ.

### 6.7. Hoa vẫn làm việc

1. Trong MausBot, hỏi lại bằng Hoa.
2. Kiểm Hoa vẫn đọc được dữ liệu như trước khi thu hồi Nam.

### 6.8. Kiểm vết gateway

1. Chạy lệnh đọc vết trong container cổng, ví dụ `docker exec -it <tên-container-gateway> node gateway/dist/cli/trace-main.js`.
2. Kiểm mỗi dòng có mã nhân viên đúng người, tên ứng dụng `user_device`, mã grant khác nhau cho Hoa và Nam.
3. Kiểm không dòng nào chứa token thô, mã cấp quyền hay mật khẩu trang.

### 6.9. Nơi ghi kết quả

Ghi mỗi bước vào đúng dòng, mỗi ô một câu ngắn, kèm ngày chạy:

| Bước | Kết quả | Bằng chứng |
| --- | --- | --- |
| Cấu hình callback | cổng đã đăng ký, CA đã đặt | ảnh màn hình cấu hình MausBot |
| Đăng nhập Hoa | đạt hay lỗi | ảnh màn hình sau khi gọi công cụ |
| Đăng nhập Nam | còn Hoa hay bị thay | ảnh màn hình danh sách kết nối |
| Hỏi xen kẽ | đúng người hay lẫn | hai câu trả lời |
| Nam hỏi ngoài quyền | bị từ chối hay lộ | câu trả lời của cổng |
| Thu hồi Nam | Nam bị chặn | câu trả lời sau khi thu hồi |
| Hoa sau thu hồi | vẫn đạt | câu trả lời của Hoa |
| Vết gateway | đúng người, đúng client | đầu ra lệnh đọc vết |

Nếu MausBot không hỗ trợ một bước, ghi "chưa tương thích" kèm câu báo của MausBot, không thay bằng kết quả của ứng dụng thử.
Không dùng kết quả hai ứng dụng thử để thay cho kết quả MausBot.

**Kết luận:** phần tự động chứng minh đường HTTPS trong container; phần tay chứng minh một client thật, và chỉ ghi đạt khi client thật chạy xong.

## 7. Giới hạn

- Bộ kiểm trong container chứng minh một client gọi được qua HTTPS trong cùng mạng Docker; nó không chứng minh danh tính nhân viên công ty.
- Bản MausBot để bàn chỉ giữ một lần đăng nhập cho mỗi máy chủ; nhiều người cùng lúc cần hai máy hoặc bản nhóm, xem [tương thích client](../../../archive/write-safety/oauth-client-compatibility.md).
- Địa chỉ `lab-gateway` chỉ có nghĩa trong mạng `testnet`; máy chủ thật cần một tên và một chứng chỉ riêng, ngoài phạm vi mục này.
- Đây là môi trường thử có kiểm soát, không nối vào mạng hay dữ liệu của công ty.

**Kết luận:** mốc đã đạt là HTTPS từ trong container và đường sai bị chặn; phần client thật và nhiều người trên một máy vẫn chờ checklist tay.

## Mã nguồn

| Tệp | Việc |
| --- | --- |
| `src/docker/gateway-entry.ts` | Dựng ba hệ thống giả, cổng Lab và lớp HTTPS trên tên DNS trong container, ghi CA và mật khẩu trang ra volume |
| `src/docker/probe.ts` | Chạy từ container client: discovery, cấp quyền, đổi mã, MCP, thu hồi, kiểm vết, và các trường hợp sai |
| `docker/image.dockerfile` | Hai tầng: tầng dựng có trình biên dịch, tầng chạy chỉ có phần đã dựng |
| `docker/compose.yaml` | Mạng `testnet`, hai dịch vụ, volume dùng chung cho CA và dữ liệu |
| `../scripts/oauth-docker.ts` | Chạy `compose up` rồi luôn `compose down --volumes`, giữ mã thoát của `client` |
| `../.dockerignore` | Bỏ `node_modules`, `dist`, dữ liệu chạy khỏi ngữ cảnh dựng |
