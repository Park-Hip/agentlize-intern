# Tương thích client MCP bên ngoài: MausBot đăng ký thế nào

Ngày: 2026-11-29. Trạng thái: đã chạy MausBot thật 0.1.186 vào cổng Lab trong Docker; đúng người theo từng lần đăng nhập, nhưng bản để bàn chưa giữ được nhiều người.

## Đọc nhanh

- Câu hỏi: ứng dụng bên ngoài như MausBot có nối được vào cổng Lab không, và nối bằng cách nào.
- Đã kiểm bản MausBot cài trên máy, không chỉ đọc nhãn hỗ trợ công cụ.
- Bản này đăng ký động được hoặc dùng mã ứng dụng đăng ký trước, không dùng được tài liệu định danh ứng dụng.
- Lab đã dựng nhánh đăng ký trước và đã chứng minh HTTPS từ trong container Docker, 27/27 mục kiểm đạt.
- Ngày 2026-11-29, bản MausBot thật 0.1.186 đã đăng nhập vào cổng Lab trong Docker: mỗi người đọc dữ liệu đúng quyền, người ngoài quyền nhận câu "không tìm thấy", và thu hồi thì lượt gọi sau bị chặn.
- Một điểm chặn thật: trên máy để bàn, một máy chủ chỉ giữ một lần đăng nhập, nên người thứ hai đăng nhập sẽ thay chỗ người thứ nhất.

## 1. Câu hỏi, phạm vi và cách kiểm

MausBot là ứng dụng agent tự cài, một client MCP bên ngoài mà Lab muốn nhận.
Câu hỏi: bản MausBot cụ thể dùng cách đăng ký nào, quay về địa chỉ nào, và có giữ kết nối riêng theo từng người không.
Phạm vi là chiều ứng dụng gọi vào cổng `/mcp` của Lab; chiều ngược lại không thuộc lần kiểm này.

Thời gian kiểm ban đầu giới hạn 4 giờ theo issue.
Lần này kiểm bản cài tại máy, đọc mã đi kèm bản cài và chạy chính mã đó với một máy chủ cấp quyền giả trên `127.0.0.1`.
Không cần tài khoản trả phí, không cần gói doanh nghiệp, không gọi mô hình nên chi phí bằng 0.

| Điều | Giá trị quan sát được |
| --- | --- |
| Bản cài | `OpenMausBot.exe`, FileVersion `0.1.184` |
| Mã đi kèm | `resources/server`, đọc được dạng ESM, không nén |
| Mốc nguồn để trích | tag `v0.1.184`, tức `aa64baefae8d94c5b032b4e0745b3d7fb7a07658` |
| Bản mới nhất đã xem | `v0.1.186` |
| Tệp OAuth của client | `server/mcp-oauth.js`, `mcp-oauth-discovery.js`, `mcp-oauth-store.js` |
| Tài khoản cần có | không, cho toàn bộ phép kiểm dưới đây |

Dữ liệu thô, lệnh chạy lại và mã băm của ba tệp nằm ở `scratch/oauth-client-compatibility/` (không commit).
Mã băm chứng minh phép kiểm chạy đúng mã trong bản cài, không phải một bản chép.

**Kết luận:** câu trả lời dưới đây dựa trên bản cài thật, nên dùng được làm bằng chứng cho issue #186.

## 2. Ba cách đăng ký, và bản này dùng cách nào

Đăng ký trước (pre-registration) là Lab khai mã ứng dụng và địa chỉ quay về trước khi kết nối.
Tài liệu định danh ứng dụng (Client ID Metadata Document) là một tệp JSON ở địa chỉ HTTPS, dùng chính địa chỉ đó làm mã ứng dụng.
Đăng ký động (Dynamic Client Registration) là ứng dụng tự xin một mã mới qua API lúc kết nối.

Bản cài 0.1.184 chỉ có hai đường: đăng ký động, hoặc dùng ứng dụng đã đăng ký trước.
Nó không đọc trường `client_id_metadata_document_supported` ở đâu cả, nên gặp máy chủ chỉ nhận tài liệu định danh thì dừng.

| Máy chủ cấp quyền công bố | Bản 0.1.184 làm gì | Quan sát |
| --- | --- | --- |
| Có `registration_endpoint` | Tự đăng ký một ứng dụng mới cho mỗi lượt đăng nhập | Đăng nhập được; hai người tạo hai mã ứng dụng |
| Chỉ có tài liệu định danh, không có đăng ký động | Dừng với lỗi `no-registration` | Không đăng nhập được |
| Chỉ nhận ứng dụng đăng ký trước | Dùng mã ứng dụng đã khai trong cấu hình | Đăng nhập được |

Với đường đăng ký động, ứng dụng xin đúng ba điều: loại `authorization_code` và `refresh_token`, kiểu trả `code`, và cách xác thực `none`.
Cách xác thực `none` nghĩa là nó tự nhận mình là ứng dụng công khai, không giữ bí mật.
Đó là điều hợp lý cho ứng dụng chạy trên máy người dùng, và cũng là điều Lab phải chấp nhận nếu muốn nhận client kiểu này.

Bản mới nhất 0.1.186 đã nhận ra trường tài liệu định danh, nhưng chỉ để báo rõ là chưa hỗ trợ.
Vì vậy kết luận "chưa dùng được tài liệu định danh" vẫn đúng ở bản mới nhất đã phát hành.

**Kết luận:** chọn đăng ký trước cho Lab; đăng ký động là đường dự phòng, tài liệu định danh chưa dùng được.

## 3. Địa chỉ quay về và nơi đổi token

Địa chỉ quay về của một ứng dụng đăng ký trước là một cổng cố định trên máy chạy MausBot: `http://127.0.0.1:<cổng>/mcp-oauth/callback`.
Cổng không cố định toàn cục mà tính từ địa chỉ máy chủ MCP, nên mỗi máy chủ có một cổng riêng.
Ba ví dụ tính được trên máy này:

| Địa chỉ máy chủ MCP | Địa chỉ quay về |
| --- | --- |
| `https://lab.example.test/mcp` | `http://127.0.0.1:35582/mcp-oauth/callback` |
| `https://127.0.0.1:8790/mcp` | `http://127.0.0.1:31472/mcp-oauth/callback` |
| `http://127.0.0.1:8790/mcp` | `http://127.0.0.1:20757/mcp-oauth/callback` |

Lab phải đăng ký đúng cổng đó trước, và MausBot hiện cổng cần đăng ký ngay trong màn hình cấu hình.
Nếu cổng đang bị chương trình khác giữ, lượt đăng nhập dừng và báo rõ, chứ không đổi sang cổng khác.

Token đổi ở phía máy chủ ứng dụng, không ở trình duyệt.
Trình duyệt chỉ mang mã cấp quyền về cổng trên; máy chủ MausBot đổi mã lấy token, rồi giữ token trong tệp riêng chỉ chủ máy đọc được.
Token không nằm trong tệp cấu hình chung và không trả ra qua API.

Với ứng dụng giữ bí mật, MausBot gửi bí mật bằng Basic ở đầu yêu cầu đổi token.
Với ứng dụng công khai, nó gửi mã ứng dụng trong thân yêu cầu và không có bí mật.
Cả hai trường hợp đều gửi kèm bí mật PKCE và địa chỉ tài nguyên, đúng hợp đồng ở [kế hoạch, mục 3](../../archive/write-safety/oauth-plan.md#3-hợp-đồng-giao-thức-tối-thiểu).

**Kết luận:** Lab đăng ký trước đúng địa chỉ `127.0.0.1:<cổng>/mcp-oauth/callback`; đó là điều kiện cần để lượt đăng nhập đầu tiên chạy được.

## 4. Một người hay nhiều người trên cùng một máy

Đây là điểm chặn quan trọng nhất, và nó khác giữa bản để bàn và bản nhóm.

Trên một bản để bàn, mỗi tên máy chủ chỉ giữ một bản ghi đăng nhập.
Bản ghi đó chứa token, và lần đăng nhập sau ghi đè lần trước.
Kiểm bằng cách cho chị Hoa đăng nhập rồi anh Nam đăng nhập cùng một máy chủ: sau bước thứ hai, chỗ giữ token chỉ còn token của anh Nam.

| Bước | Token đang giữ cho máy chủ đó |
| --- | --- |
| Chị Hoa đăng nhập | `token-for-hoa` |
| Anh Nam đăng nhập | `token-for-nam` |
| Số bản ghi cho máy chủ | 1 |

Nghĩa là một client_id vẫn giữ được grant riêng của Hoa và của Nam ở phía Lab, nhưng MausBot để bàn không giữ nổi cả hai ở phía nó.
Muốn hai người cùng dùng thì phải hai máy, hoặc hai tên máy chủ trỏ tới hai địa chỉ khác nhau.

Bản nhóm thì khác: mỗi thành viên có một bộ quản lý đăng nhập riêng, lưu ở tệp riêng theo người.
Mã nguồn ghi rõ là "a manager of their own, so flows and tokens never meet another person's".
Điều này đúng cho bản nhóm chạy trên máy chủ, chưa kiểm bằng lần chạy thật vì cần một nhóm có tài khoản.

Điều này chạm thẳng vào SR1 (danh tính và một cửa ghi) và SR8 (dùng lại, quyền theo người).
Nếu Lab nhận một client để bàn cho nhiều người, hai người dùng chung một máy sẽ lẫn danh tính ở phía client.
Cổng vẫn đúng người theo token nhận được, nhưng client không còn giữ được token của cả hai.

**Kết luận:** một người trên mỗi bản để bàn; nhiều người chỉ khi dùng bản nhóm, và điều đó phải kiểm riêng trước khi hứa.

## 5. Mạng, TLS và cách đọc lỗi

Client chạy trong tiến trình MausBot, không phải trong trình duyệt, nên nó tự gọi mạng.
Vì vậy địa chỉ Lab phải tới được từ chính máy chạy MausBot, không chỉ từ trình duyệt của người dùng.

Một số điều kiện làm client từ chối ngay, không có màn hình đăng nhập để người dùng thấy:

| Điều kiện | Kết quả | Đọc ra là lỗi gì |
| --- | --- | --- |
| Máy chủ không trả về thông tin cấp quyền | Từ chối | Báo máy chủ không hỗ trợ đăng nhập OAuth |
| Thông tin cấp quyền thiếu PKCE S256 | Từ chối | Cùng câu báo trên, không nói rõ thiếu PKCE |
| Issuer trong thông tin khác địa chỉ đã hỏi | Từ chối | Cùng câu báo trên |
| Không kết nối được tới máy chủ | Từ chối | Cùng câu báo trên |

Điểm đáng chú ý: lỗi mạng và lỗi cấu hình đều ra cùng một câu "máy chủ này không hỗ trợ đăng nhập OAuth".
Vì vậy khi Lab chưa nối được, không thể đọc câu báo của MausBot để biết là lỗi DNS, lỗi TLS hay lỗi metadata.
Người kiểm phải tự tách ba lớp: gọi được địa chỉ chưa, chứng chỉ có tin không, rồi metadata có đúng không.

Về chứng chỉ: các lời gọi OAuth dùng `fetch` mặc định của Node, không nhận tệp CA riêng cho từng lời gọi.
Muốn tin một CA thử thì phải đặt biến môi trường cho cả tiến trình, ví dụ `NODE_EXTRA_CA_CERTS`.
Điều này chưa kiểm trên bản cài, nên ghi là chưa biết chứ không phải đã đạt.

**Kết luận:** địa chỉ Lab phải tới được từ máy chạy MausBot, và mọi lỗi trước khi đăng nhập đều ra một câu chung, nên phải tự tách lớp khi chẩn đoán.

## 6. Đề xuất: một phương án trước

Đề xuất đúng một phương án: **Lab thêm một ứng dụng đăng ký trước cho MausBot**, loại công khai, không bí mật.

Lý do chọn đường này:

- Bản cài 0.1.184 đăng nhập được bằng ứng dụng đăng ký trước, đã kiểm chạy thật.
- Đó là thay đổi cấu hình, không phải thêm endpoint mới, nên không mở thêm bề mặt tấn công.
- Nó hợp với mặc định hiện tại của Lab: đăng ký động vẫn tắt, và chưa công bố hỗ trợ tài liệu định danh, đúng [kế hoạch, mục 9.1](../../archive/write-safety/oauth-plan.md#91-client-bên-ngoài-đăng-ký-thế-nào).
- Không phải triển khai CIMD hay DCR, nằm ngoài phạm vi issue này.

Mức trần hợp lý cho ứng dụng này là mức thấp nhất, tức lớp dữ liệu nội bộ chung, không gồm số điện thoại hay địa chỉ nhà.
Ứng dụng tự cài trên máy người dùng không đáng tin để nhận dữ liệu cá nhân, đúng [ADR-0010](../product/docs/adr/adr-0010-client-data-ceiling.md).

Cấu hình Lab cần cho ứng dụng đó:

| Trường | Giá trị |
| --- | --- |
| Mã ứng dụng | một mã cố định, ví dụ `mausbot-desktop` |
| Địa chỉ quay về | `http://127.0.0.1:<cổng>/mcp-oauth/callback`, cổng tính từ địa chỉ `/mcp` của Lab |
| Cách xác thực | `none`, ứng dụng công khai, bắt buộc PKCE S256 |
| Phạm vi cho phép | `mcp:read` và `mcp:propose`, không có phạm vi ghi trực tiếp |
| Mức trần dữ liệu | mức thấp nhất, chỉ dữ liệu nội bộ chung |
| Kiểu client | công khai, không giữ bí mật |

Điều kiện đạt cho issue #186:

- Lượt đăng nhập từ bản MausBot cài thật hoàn tất, đổi được token, gọi được một công cụ đọc.
- Đăng nhập bằng cổng đã đăng ký đúng, sai cổng thì bị từ chối.
- Token chỉ dùng được cho `/mcp`, không dùng được cho cửa khóa cũ.

Rào cản phải ghi rõ, không giấu: mỗi bản để bàn chỉ giữ một người.
Muốn chứng minh hai người, phải dùng bản nhóm hoặc hai máy, và phải kiểm riêng.

**Kết luận:** chọn đăng ký trước, ứng dụng công khai, mức trần thấp nhất; đây là đường duy nhất vừa có bằng chứng chạy thật vừa nằm trong phạm vi.

## 7. Nhánh đã dựng trong Lab (issue #186)

Lab đã thêm đúng một nhánh: ứng dụng đăng ký trước, công khai, không bí mật.
Không bật tài liệu định danh và không bật đăng ký động, đúng kết luận mục 2.

| Điều | Cách dựng trong Lab |
| --- | --- |
| Mã ứng dụng | `mausbot-desktop`, đổi được bằng `LAB_OAUTH_EXTERNAL_CLIENT_ID` |
| Callback | `LAB_OAUTH_EXTERNAL_CALLBACKS`, mỗi mục là một cổng hoặc một địa chỉ đầy đủ; cổng trần thành `http://127.0.0.1:<cổng>/mcp-oauth/callback` |
| Cách xác thực | `none`, ứng dụng công khai; bí mật không nằm trong tệp khóa cho ứng dụng này |
| PKCE | Bắt buộc S256; thiếu `code_challenge` hoặc `code_challenge_method` khác `S256` thì không cấp mã |
| Phạm vi | `mcp:read` và `mcp:propose`, không có `openid` và không có ghi trực tiếp |
| Hồ sơ | `user_device`, mức trần `internal_general`; ids công khai không nhận mức trần cao hơn |
| Discovery | Hai tài liệu cùng liệt kê `client_secret_basic` và `none`, vẫn không có `registration_endpoint` và `client_id_metadata_document_supported` |

Ứng dụng đăng ký trước được thêm vào danh sách client chỉ khi có callback khai trong biến môi trường; không khai thì cổng giữ đúng hai ứng dụng thử như trước.
Mã ứng dụng công khai không tự nhận mức trần cao: bộ kiểm từ chối một ứng dụng công khai khai trần trên `internal_general`, hoặc mượn hồ sơ `tho-than-desktop`.

Thay đổi nằm ở `lab/gateway/src/oauth/clients/` và các điểm nối `provider.ts`, `runtime-config.ts`, `discovery.ts`, `server.ts`.
Bộ kiểm của nhánh nằm cùng thư mục, gồm cả case âm: sai callback, sai cách xác thực, thiếu PKCE, trần quá cao, một grant đã thu hồi vẫn bị chặn, và hai tài liệu discovery khớp nhau.

Chạy lại:

```bash
cd lab
npm run lint
npm test
npm run sr
```

**Kết luận:** nhánh đăng ký trước đã chạy và có case âm; đây là bằng chứng của Lab, không phải một lần đăng nhập từ MausBot thật, mà việc đó thuộc #187 và một lần chạy thật.

## 8. Ma trận kiểm và điều còn thiếu

Ma trận dưới đây là phần Lab cần chạy ở issue #186 và #187.
Cột "Đã kiểm" nói lần này kiểm được tới đâu trên bản cài, không phải Lab đã đạt.

| Phép kiểm | Cách làm | Đã kiểm | Điều kiện đạt |
| --- | --- | --- | --- |
| Khám phá thông tin cấp quyền | Trỏ MausBot vào `/mcp` của Lab, xem có hiện nút Đăng nhập | Một phần, bằng máy chủ giả | Hiện nút Đăng nhập, không báo thiếu OAuth |
| Đăng ký trước đúng cổng | Điền mã ứng dụng và cổng đã đăng ký | Đã kiểm trong MausBot 0.1.186, mục 9.1 | Đổi được token, gọi được công cụ |
| Cổng sai bị từ chối | Cố tình đăng ký sai cổng | Chưa | Lượt đăng nhập dừng, không cấp token |
| PKCE bắt buộc | Bỏ `code_challenge` khỏi yêu cầu cấp mã | Chưa | Lab từ chối, đúng SR5 (không chắc thì chặn) |
| Tài nguyên đúng `/mcp` | Đổi `resource` sang địa chỉ khác | Chưa | Lab từ chối, token không dùng được ở cửa khác |
| Token theo người | Hoa và Nam đăng nhập | Đã kiểm trên client, thấy chặn | Trên bản nhóm: hai token riêng, thu hồi Nam không ảnh hưởng Hoa |
| Mạng từ máy client | Gọi từ chính máy hoặc container chạy MausBot | Đã kiểm: MausBot gọi HTTPS tới cổng Docker, mục 9.1 | Tới được HTTPS của Lab, tin đúng CA thử |
| Tin CA thử | Đặt `NODE_EXTRA_CA_CERTS` cho tiến trình | Đạt: `NODE_EXTRA_CA_CERTS`, không tắt TLS, mục 9.1 | Không tắt kiểm TLS mà vẫn đăng nhập được |
| Thu hồi | Ngắt kết nối trên trang `/ket-noi` của Lab; chưa thử ngắt từ trong MausBot | Đã kiểm: ngắt trên `/ket-noi`, lượt sau bị 401, mục 9.1 | Token bị thu hồi ở Lab, gọi công cụ bị chặn |

Ba điều chưa kiểm được trong 4 giờ, ghi lại thành rào cản cụ thể:

- **Lượt đăng nhập thật vào Lab**: Lab chưa có máy chủ cấp quyền; việc này thuộc #180 tới #184.
- **Tin CA thử trên máy chạy MausBot**: cần biết tiến trình nào gọi mạng và biến môi trường nào tới được nó.
- **Bản nhóm nhiều người**: cần một nhóm có tài khoản và máy chủ; không có trong môi trường hiện tại.

Những điều này không làm H1 trượt: chúng là việc của issue sau, không phải kết quả lần kiểm này.

**Kết luận:** phần đã có bằng chứng là đăng ký, callback, giới hạn một người và HTTPS từ trong container; phần còn thiếu là một lượt đăng nhập MausBot thật, xem mục 9.

## 9. Nghiệm thu HTTPS từ trong container (issue #187)

Cổng Lab đã dựng một fixture Docker để chứng minh điều mục 5 để ngỏ: một client gọi được HTTPS từ chính nơi nó chạy, không phải từ máy chủ Lab.
Fixture nằm ở `lab/oauth-demo/docker/`, dùng lại chứng chỉ và lớp HTTPS của #183; hướng dẫn chạy và checklist tay ở `lab/oauth-demo/docker/README.md`.

Cách dựng:

- Tên DNS trong mạng thử là `lab-gateway`, không phải `*.localhost`; chứng chỉ sinh lúc chạy có SAN đúng tên này.
- Chỉ lớp HTTPS ra tới mạng `testnet`; cổng Lab và ba hệ thống giả vẫn chỉ nghe `127.0.0.1`.
- Client tin CA lúc chạy qua `NODE_EXTRA_CA_CERTS` và qua bộ `fetch` tin đúng CA; không tắt kiểm TLS.
- Cổng tự tắt sau 15 phút; không mở đường hầm và không mở cổng ra máy chủ.

Kết quả ngày 2026-11-29, Docker Desktop 28.3.0 (nhân Linux), Node 22 trong ảnh:

| Điều được kiểm | Kết quả |
| --- | --- |
| Hai tài liệu discovery khai cùng issuer và endpoint; không có `registration_endpoint`; có `none` và S256 | đạt |
| Metadata tài nguyên khai đúng `https://lab-gateway:8443/mcp` | đạt |
| Sai chứng chỉ bị từ chối | đạt |
| Sai issuer bị từ chối | đạt |
| `authorize` và `token` từ chối `resource` khác | đạt |
| Hoa đăng nhập, callback loopback nhận mã, đổi mã được, không có refresh token | đạt |
| Hoa và Nam cùng đọc; Hoa đọc lại sau khi Nam kết nối | đạt |
| Nam bị từ chối task ngoài phòng | đạt |
| Thu hồi Nam thì Nam bị chặn, Hoa vẫn đọc được | đạt |
| Vết ghi đúng người, đúng client, hai grant khác nhau, không có token thô | đạt |

Tổng cộng 27/27 mục đạt, mã thoát 0.
Lệnh chạy lại: `cd lab && npm run test:oauth-docker`.

Điều đã đạt và điều chưa đạt:

- Đã đạt: đường HTTPS từ trong container, tin CA theo cấu hình, các trường hợp sai bị chặn, một client giữ hai grant và thu hồi một người không ảnh hưởng người kia.
- Đã đạt: checklist tay bằng bản MausBot thật 0.1.186, ghi ở mục 9.1 bên dưới.
- Chưa đạt: nhiều người trên một bản để bàn, và việc Hoa vẫn đọc được sau khi thu hồi Nam ở phía MausBot; giới hạn một người ở mục 4 vẫn còn.

Checklist tay ở mục 6 của `lab/oauth-demo/docker/README.md` đã được chạy; kết quả ở mục 9.1.
Nếu MausBot không hỗ trợ một bước thì ghi "chưa tương thích" thay vì đạt, và bảng 9.1 giữ đúng cách ghi đó.

### 9.1. Kết quả chạy MausBot thật (bản 0.1.186)

Ngày 2026-11-29, người phụ trách chạy checklist tay ở mục 6 của `lab/oauth-demo/docker/README.md` bằng bản MausBot để bàn 0.1.186 trên Windows, nối vào cổng Lab trong Docker ở `https://localhost:8443/mcp`.
Bản khảo sát ở mục 1 là 0.1.184; lần chạy này dùng 0.1.186, nên kết quả gắn với bản 0.1.186.
Dữ liệu thô (kết quả, vết cổng, danh sách grant, ảnh màn hình) nằm ở `scratch/mausbot-manual/`, không commit.

| Bước | Kết quả | Bằng chứng |
| --- | --- | --- |
| Cấu hình callback | Cổng callback đã đăng ký trước, CA đặt qua `NODE_EXTRA_CA_CERTS`, không tắt kiểm TLS | `compose.override.json`, `launch-mausbot.cmd` (CA chỉ nêu tên `ca.crt`, không chép nội dung) |
| Đăng nhập Hoa | Đạt; Hoa (NV-02) gọi `find_employee` và nhận kết quả | `hoa-directory.png`, `hoa-trace.txt` |
| Đăng nhập Nam | Nam (NV-05) đăng nhập được nhưng thay chỗ Hoa; bản để bàn chỉ giữ một lần đăng nhập cho mỗi máy chủ | `nam-task.png` |
| Hỏi xen kẽ | Chưa tương thích; đổi từ Hoa sang Nam phải đăng xuất Hoa trên kết nối này | `results.json` |
| Nam hỏi ngoài quyền | Nam hỏi task T-61 ngoài phòng Vận hành và nhận câu "không tìm thấy task"; vết ghi `NOT_PERMITTED` `out_of_scope`; không lộ dữ liệu của task đó | `nam-denied.png`, `gateway-trace.txt` |
| Thu hồi Nam | Lần chạy này ghi nhận `401 KEY_INVALID`; PR #207 đã sửa: lượt bị từ chối nay ghi `KEY_REVOKED`, người yêu cầu, ứng dụng và grant đã thu hồi, không ghi token ([PR #207](https://github.com/Park-Hip/agentlize-intern/pull/207)) | `nam-revoked.png`, `gateway-trace.txt`, `grants.json` |
| Hoa sau thu hồi | Chưa tương thích trong MausBot vì bản để bàn không còn giữ token của Hoa; phía cổng đã đạt 27/27 qua `npm run test:oauth-docker` | `results.json` |
| Vết gateway | Lượt được phép ghi đúng người và đúng client, với hai grant khác nhau cho Hoa và Nam; không thấy mẫu bí mật rõ ràng; lỗi lượt sau thu hồi đã được sửa qua PR #207: từ chối ghi `KEY_REVOKED` cùng người yêu cầu, ứng dụng và grant đã thu hồi, không ghi token | `gateway-trace.txt`, `grants.json`, [PR #207](https://github.com/Park-Hip/agentlize-intern/pull/207) |

Lỗi vết sau thu hồi của #200 đã được sửa trong [PR #207](https://github.com/Park-Hip/agentlize-intern/pull/207): lượt bị từ chối ghi `KEY_REVOKED`, người yêu cầu, ứng dụng và grant đã thu hồi, không ghi token.

**Kết luận:** MausBot hoạt động đúng theo từng người qua ứng dụng công khai đăng ký trước, nhưng chưa tương thích cho nhiều người trên một bản để bàn; đây là điểm chặn từ #185, ghi là chặn chứ không ghi là đạt.

## 10. Kiểm lại bằng chứng

Các trích dẫn nguồn ngoài được kiểm lại bằng một lệnh:

```bash
bash archive/write-safety/checks/oauth-client-compatibility.sh
```

Script mở từng tệp đã ghim ở tag `v0.1.184` và tag `v0.1.186`, so khớp nguyên văn sau khi bỏ thẻ và gộp khoảng trắng.
Script kiểm câu chữ của nguồn, không kiểm một lượt đăng nhập thật.
Phép kiểm chạy thật nằm ở `scratch/oauth-client-compatibility/`, giữ lại để chạy lại khi cần.

Bản cài đổi rất nhanh, nên mọi kết luận ở đây gắn với số bản.
Bản 0.1.186 đã khác bản 0.1.184 ở phần nhận ra tài liệu định danh, nên phải đọc lại khi nâng bản.

**Kết luận:** khảo sát gắn với bản 0.1.184, lần chạy thật gắn với bản 0.1.186 ở mục 9.1; nâng bản thì chạy lại script và đọc lại mục 2 và mục 4 trước khi giữ kết luận.
