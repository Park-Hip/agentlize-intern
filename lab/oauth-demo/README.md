# Ứng dụng thử OAuth dùng chung client

Ngày: 2026-11-28. Trạng thái: chạy được trên HTTPS thật với hai client và hai người; phép thử tự động 20 mục đạt.

## Đọc nhanh

- Một ứng dụng thử để hai người kết nối riêng rồi dùng chung bộ công cụ của Lab.
- Thẻ truy cập nằm ở máy chủ ứng dụng; trình duyệt chỉ giữ cookie phiên.
- Mỗi người có thẻ riêng, nên Hoa và Nam không bao giờ dùng nhầm thẻ của nhau.
- Hai client đăng ký trước của cổng cùng chạy trên một bộ mã, mỗi client một tên miền riêng.
- Không gọi mô hình và không tiêu credit; kịch bản cố định chỉ đọc dữ liệu.

## 1. Chạy

Từ thư mục `lab/`:

```
npm run oauth-demo
```

Lệnh dựng mã, chạy ba hệ thống giả trên cổng nội bộ, chạy cổng Lab trong tiến trình này, mở một lớp HTTPS công khai cho cổng, rồi mở hai ứng dụng thử. Tất cả chỉ nghe trên máy, không mở ra mạng ngoài.
Dữ liệu chạy nằm trong `lab/.data/oauth-demo`, dưới thư mục `lab/.data` đã bị bỏ qua trong git.

| Địa chỉ | Việc |
| --- | --- |
| `https://gateway.localhost:8790` | Cổng Lab qua HTTPS: máy cấp quyền, trang đăng nhập, trang đồng ý, trang ngắt kết nối |
| `https://app-a.localhost:8795` | Ứng dụng thử cho client `lab-demo-a` |
| `https://app-b.localhost:8796` | Ứng dụng thử cho client `lab-demo-b` |

Lệnh in ra mật khẩu trang `trang_...` cho sáu nhân vật, đúng một lần và không ghi ra đĩa. Trình duyệt phải tin chứng chỉ thử: lệnh in dấu vân tay SPKI để mở Chrome với `--ignore-certificate-errors-spki-list=<dấu vân tay>`; không cài CA vào kho hệ điều hành.

Các cổng `8795` và `8796` là cố định vì cổng Lab đăng ký đúng hai địa chỉ callback đó (`DEFAULT_OAUTH_CLIENTS` trong `gateway/src/oauth/provider.ts`). Cổng `8790` cũng cố định vì nó là issuer đã cấu hình.

## 2. Đi một vòng

1. Mở `https://app-a.localhost:8795`.
2. Bấm liên kết **Kết nối Nguyễn Thị Hoa (NV-02)**.
3. Cổng Lab hiện trang đăng nhập giả lập; chọn nhân vật, dán mật khẩu trang của Hoa.
4. Cổng hiện trang đồng ý: tên ứng dụng, nhân vật, phạm vi và trần dữ liệu. Bấm **Cho phép**.
5. Ứng dụng nhận mã ở địa chỉ callback đã đăng ký, đổi mã lấy thẻ ở máy chủ, đọc `id_token` đã ký để biết là ai, rồi lưu thẻ theo mã nhân viên.
6. Bấm **Tra danh bạ: tìm anh Minh** hoặc **Xem task T-12**: máy chủ gọi `/mcp` bằng thẻ của Hoa.

Làm lại các bước 2 tới 5 với **Lê Hoàng Nam (NV-05)** trong một cửa sổ ẩn danh thứ hai, rồi quay lại Hoa và bấm lại một nút. Hai người vẫn nhận đúng dữ liệu theo vai của mình vì mỗi lần gọi chọn thẻ theo mã nhân viên trên thẻ kết nối, không theo người liên kết cuối.

Mở `https://app-b.localhost:8796` và lặp lại một người: client thứ hai có phiên, lần cấp quyền và bộ công cụ riêng, cùng trần dữ liệu.

## 3. Thẻ nằm ở đâu

Ứng dụng giữ mọi bí mật ở máy chủ:

- Bí mật của từng client đọc từ tệp khoá OAuth lúc chạy của cổng (`oauth-keys/keys.json`), không có trong mã nguồn.
- Thẻ truy cập và phiên của cổng không đi qua trình duyệt. Ứng dụng chỉ đặt một cookie phiên `HttpOnly; Secure` chứa một giá trị ngẫu nhiên; máy chủ đối chiếu giá trị đó với bộ nhớ của tiến trình.
- `state`, mã kiểm PKCE và issuer dự kiến do máy chủ giữ, gắn với phiên đã khởi tạo, có hạn và dùng một lần.

Khởi động lại ứng dụng là mất mọi thẻ trong bộ nhớ, nên mỗi người phải kết nối lại. Đó là hành vi cố ý: chưa lưu thẻ ra đĩa ở mốc này.

## 4. Phép thử

```
npm test -w @lab/tests -- --test-name-pattern "demo"
```

Phép thử chạy cổng Lab thật và hai ứng dụng thật trên chứng chỉ sinh lúc chạy, đi qua chuyển hướng thật, và kiểm các điều sau:

- Discovery trên HTTPS khai cùng một issuer và endpoint HTTPS ở cả hai tài liệu.
- Một người kết nối được, thẻ nằm ở máy chủ, không có trong trang hay cookie.
- Hoa kết nối trước, Nam sau, rồi mỗi người hỏi lại và nhận đúng dữ liệu theo thẻ của mình.
- Hỏi bằng tên một người chưa kết nối bị từ chối trước khi gọi công cụ.
- Hai client giữ hai lần cấp quyền riêng và cùng gọi được bộ công cụ.
- State sai, state dùng lại, `iss` lạ và từ chối đồng ý đều bị chặn và không để lại thẻ.
- Thu hồi một lần cấp quyền làm hỏng thẻ đó ngay lần gọi sau.
- Ngắt kết nối một người không đụng tới người còn lại trên cùng client.

Bộ kiểm trình duyệt thật chạy riêng, vì nó mở Chrome trên các cổng cố định của ứng dụng thử:

```
npm run test:oauth-browser
```

Lệnh này mở Chrome thật trên macOS, Linux hoặc Windows, tin đúng chứng chỉ sinh lúc chạy qua `--ignore-certificate-errors-spki-list`, và đi hết hành trình người dùng: Hoa kết nối, đọc danh bạ, soạn đề xuất T-12 rồi tự bấm Gửi; 30 task của chị Lan chờ Quang duyệt; Nam kết nối cùng client nhưng không đổi được người phụ trách; thẻ chỉ đọc không soạn được; callback sai `iss` và từ chối đồng ý đều bị chặn; trang và cookie không mang thẻ. Nó cần Chrome cài sẵn; đặt `LAB_CHROME_PATH` để chỉ đúng tệp chạy.

## 5. Giới hạn

- Chưa lưu thẻ qua nhiều tiến trình và chưa có tự gia hạn; đó là mốc sau.
- Chứng chỉ chỉ hợp với các tên `*.localhost`; để nhận client ngoài phải quyết định cách đăng ký và chứng chỉ riêng.
- Ứng dụng chỉ gọi hai kịch bản đọc cố định; chưa soạn đề xuất vì mốc này chỉ chứng minh danh tính và việc dùng lại công cụ.

## Mã nguồn

| Tệp | Việc |
| --- | --- |
| `src/app.ts` | Hai ứng dụng trên hai tên miền: kết nối, callback, chạy kịch bản, ngắt kết nối |
| `src/oauth-client.ts` | Đọc discovery, dựng URL cấp mã, đổi mã và kiểm `iss` |
| `src/id-token.ts` | Kiểm chữ ký `id_token` theo JWKS rồi đọc nhân vật từ `sub` |
| `src/mcp-client.ts` | Gọi `/mcp` bằng thẻ của một người, chỉ tin chứng chỉ thử |
| `src/store.ts` | Phiên trình duyệt, lượt kết nối dùng một lần và thẻ theo từng client |
| `src/https/cert.ts` | Sinh chứng chỉ tự ký lúc chạy bằng ASN.1 tối thiểu |
| `src/https/front.ts` | Lớp HTTPS cho cổng, chuyển tiếp scheme và host công khai |
| `src/runner.ts` | Dựng ba hệ thống giả, cổng, lớp HTTPS và hai ứng dụng |
| `src/provision.ts` | Đọc bí mật client từ tệp khoá và cấp mật khẩu trang qua kho của cổng |
