# Bảng thuật ngữ

Ngày: 2026-12-03. Trạng thái: bảng thuật ngữ dùng chung, bổ sung các khái niệm của khung đóng gói.

Thuật ngữ dùng chung cho mọi tài liệu trong repo.
Trong bài viết, ưu tiên tên tiếng Việt; tên tiếng Anh để trong ngoặc ở lần dùng đầu.

| Tiếng Việt                  | Tiếng Anh                          | Nghĩa đời thường                                                                                       |
| --------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Agent                       | Agent                              | Chương trình AI nhận yêu cầu bằng lời rồi tự gọi công cụ để làm việc.                                  |
| Tool                        | Tool                               | Một chức năng agent được phép gọi, ví dụ "tìm nhân viên" hay "cập nhật task".                          |
| Prompt                      | Prompt                             | Đoạn chữ hướng dẫn gửi kèm cho AI. AI có thể hiểu sai hoặc bỏ qua nó.                                   |
| Bộ nối                      | Connector                          | Phần code đứng giữa agent và hệ thống nghiệp vụ, nhận lời gọi tool rồi gọi hệ thống thật.              |
| Bộ tiếp hợp hệ thống        | System adapter                     | Phần code của cổng nói chuyện với một hệ thống nghiệp vụ: bản ghi có trường nào, đọc và ghi thế nào.   |
| Mô tả tool                  | Tool contract, schema              | Tên tool, các tham số và kiểu dữ liệu của từng tham số.                                                |
| Cổng kiểm soát              | Gateway, PEP                       | Cửa duy nhất mọi lệnh đọc và ghi phải đi qua; nơi thực thi luật quyền.                                 |
| Bộ luật quyền               | Policy engine, PDP                 | Nơi trả lời "cho phép, từ chối, hay cần duyệt" cho từng lệnh.                                          |
| Danh mục tool               | Registry                           | Danh sách tool đang có, mô tả của chúng và nơi chúng được phép gọi tới.                                |
| Danh tính                   | Identity                           | Thông tin cho biết ai đang yêu cầu (subject) và bên nào đang thực hiện (actor).                        |
| Duyệt                       | Approval                           | Một người có quyền xác nhận trước khi lệnh rủi ro cao được ghi.                                        |
| Dấu vân tay nội dung        | Hash, digest                       | Một chuỗi ngắn tính từ nội dung lệnh; nội dung đổi một chữ thì dấu vân tay đổi theo.                   |
| Không chắc thì chặn         | Fail-closed                        | Khi không xác định được quyền, hệ thống từ chối thay vì cho qua.                                       |
| Gửi lại                     | Retry                              | Gửi lại một lệnh khi lần trước không nhận được phản hồi.                                               |
| Chống ghi trùng             | Idempotency                        | Gửi lại cùng một lệnh thì hệ thống không làm thêm lần nữa, chỉ trả lại kết quả cũ.                     |
| Hàng đợi lệnh ghi           | Outbox                             | Bảng các lệnh ghi đã được duyệt; một vòng chạy nền gửi từng lệnh và gửi lại khi chưa rõ kết quả.       |
| Vết xuyên suốt              | Trace                              | Chuỗi bản ghi nối người yêu cầu, quyết định, thay đổi và chi phí của cùng một yêu cầu.                 |
| Sổ ghi vết                  | Observability                      | Thành phần thu và lưu các vết xuyên suốt.                                                              |
| Lần đo đầu tiên             | Baseline                           | Kết quả đo trên cách làm đơn giản nhất, dùng làm mốc so sánh.                                          |
| p50, p95                    | p50, p95 latency                   | Thời gian mà 50% (hoặc 95%) số lần chạy nhanh hơn.                                                     |
| Tốc độ xử lý                | Throughput                         | Số yêu cầu xử lý được mỗi giây.                                                                        |
| Token                       | Token                              | Đơn vị tính lượng chữ model đọc và viết, cũng là đơn vị tính tiền.                                     |
| Tài khoản dịch vụ           | Service account                    | Tài khoản cấp cho một chương trình, không cho người, ví dụ `svc-agent`.                                |
| Quyền thực tế               | Effective permission               | Quyền của người yêu cầu khi agent làm thay; nếu tác vụ tự khai báo phạm vi hẹp hơn thì lấy phần chung. |
| Nơi gọi                     | Host                               | Phần mềm người dùng mở để nói chuyện với agent, ví dụ khung chat Thổ Thần hay một công cụ lập trình.  |
| Trang điều khiển            | Console                            | Trang chỉ mở trên máy chạy cổng, để người vận hành xem tool, sửa quyền, gọi thử và xem vết.          |
| Sân chơi                    | Playground                         | Màn hình của trang điều khiển để chọn một nhân vật, gọi thử một tool và xem đúng câu trả lời AI nhận. |
| Lớp dữ liệu                 | Data class                         | Mức nhạy cảm của dữ liệu, năm mức từ số liệu tổng hợp ẩn danh tới dữ liệu thanh toán.                  |
| Hồ sơ ứng dụng              | Client profile                     | Bản khai một loại ứng dụng AI được nối thế nào, gồm mức dữ liệu cao nhất nó được nhận.                 |
| Chủ dữ liệu                 | Data owner                         | Người, thường là trưởng phòng, chịu trách nhiệm về một nguồn dữ liệu và duyệt thay đổi lên nó.         |
| Cấp quyền cho ứng dụng      | OAuth                              | Người dùng cho một ứng dụng quyền gọi hệ thống khác mà không đưa mật khẩu cho ứng dụng đó.            |
| Token truy cập              | Access token                       | Chuỗi bí mật gửi kèm lời gọi để dùng quyền đã cấp, khác token tính lượng chữ của mô hình.              |
| Token gia hạn               | Refresh token                      | Bí mật dài hạn dùng để xin token truy cập mới mà không đăng nhập lại.                                  |
| Lần cấp quyền               | Authorization grant                | Bản ghi ổn định cho việc một người cho một ứng dụng dùng một phạm vi quyền.                            |
| Mã cấp quyền                | Authorization code                 | Mã ngắn hạn dùng một lần để ứng dụng đổi lấy token ở phía máy chủ.                                     |
| Máy chủ cấp quyền           | Authorization server               | Nơi kiểm đăng nhập, hỏi đồng ý và cấp token cho ứng dụng.                                              |
| Máy chủ tài nguyên          | Resource server                    | Nơi giữ công cụ hoặc dữ liệu và kiểm token trước khi cho truy cập.                                    |
| Ứng dụng giữ được bí mật    | Confidential client                | Ứng dụng có máy chủ giữ bí mật riêng, không giao bí mật đó cho trình duyệt hay người cài ứng dụng.      |
| Bảo vệ mã bằng bí mật riêng | PKCE                               | Mỗi lượt kết nối giữ thêm một bí mật, khiến người chỉ đánh cắp mã không đổi được token.                |
| Tài nguyên nhận token       | Resource, audience                 | Địa chỉ hệ thống được phép nhận token; token của hệ thống này không tự dùng được ở hệ thống khác.     |
| Thông tin khám phá          | Discovery metadata                 | Bản khai để ứng dụng tìm đúng nơi cấp quyền và biết các cách kết nối được hỗ trợ.                      |
| Nền tảng gom AI             | AI aggregator, AI workspace        | Sản phẩm cho nhân viên dùng nhiều mô hình AI trong một chỗ, dưới sự quản lý của công ty.               |
| Không gian của doanh nghiệp | Tenant, workspace                  | Phần riêng của một công ty khách hàng trên nền tảng, gồm người dùng, phòng ban, quyền và dữ liệu.      |
| Skill                       | Skill                              | Gói hướng dẫn và công cụ một nhân viên đóng gói từ cách làm của mình, để AI và đồng nghiệp dùng lại.   |
| Trợ lý chia sẻ              | Shared agent, shared skill         | Agent hay skill do một người tạo rồi cho người khác dùng; mỗi lần chạy phải dùng quyền của người chạy.  |
| Khoá mô hình riêng          | BYOK, bring your own key           | Công ty dùng tài khoản mô hình AI của chính mình trên nền tảng, thay vì mua lượt dùng qua nền tảng.     |
| Duyệt theo mức rủi ro       | Risk-tiered approval               | Thao tác nhỏ, đảo ngược được thì chạy ngay; thao tác rủi ro cao mới chờ đúng người duyệt.              |
| Hai người duyệt             | Four-eyes principle                | Thao tác rủi ro cao cần một người thứ hai, độc lập với người yêu cầu, đồng ý trước khi chạy.           |
| Bot nghiệp vụ               | Job bot, packaged workflow         | Một con bot giữ một việc, gồm bốn phần: việc giữ, cách làm, lúc chạy và chỗ dừng lại hỏi.             |
| Lời khai của bot            | Bot declaration, agent manifest    | Điều người tạo bot nói bằng lời thường: bot được làm gì, tới mức nào, ai duyệt khi vượt mức.           |
| Giao việc cho bot           | Delegation                         | Để bot làm việc thật thay mình, ghi vào dữ liệu thật, chứ không chỉ đọc và soạn nháp.                 |
| Tự chủ theo từng thao tác   | Per-action autonomy                | Mỗi thao tác có mức riêng: tự làm, hỏi một người duyệt, hay hỏi cấp cao hơn.                           |
| Bot mồ côi                  | Orphaned agent                     | Bot vẫn chạy và giữ quyền sau khi người tạo đã nghỉ việc hay đổi vị trí, không ai chịu trách nhiệm.   |
| Hạn mức cứng                | Hard cap                           | Giới hạn nằm ngoài mô hình AI, ví dụ mỗi người chơi mỗi ngày; lời lẽ khéo đến đâu cũng không vượt được. |
| Người thử                   | Test participant                   | Người thật, không làm kỹ thuật, được mời dùng bản mẫu để đo xem sản phẩm có dùng được không.           |
| Người giỏi                  | Subject-matter expert              | Người làm một việc tốt nhất trong đội, có cách làm và phán đoán đáng đóng gói vào bot.                 |
| Chỗ dừng lại hỏi            | Escalation boundary                | Phần thứ tư của bot: việc nào tự làm, việc nào hỏi ai, giới hạn tới đâu, ai không được làm gì.         |
| Bản mô tả công việc của bot | Bot charter                        | Bốn phần của một bot viết ra như bản mô tả công việc cho một nhân viên mới.                            |
| Vòng đời đóng gói           | Packaging lifecycle                | Tám chặng từ chọn việc, làm mẫu, rút luật tới giao quyền và bảo trì bot.                               |
| Làm mẫu                     | Demonstration, worked example      | Người giỏi tự làm trọn một ca và kể lại từng quyết định, trước khi có bot.                             |
| Tuyển bot                   | Hiring a bot                       | Giao cho bot một bước việc đã được làm mẫu, bắt đầu ở bậc soạn nháp trở xuống.                         |
| Thang giao quyền            | Autonomy ladder                    | Năm bậc cho từng bước việc: người làm, bot đọc, bot soạn nháp, bot xin xác nhận, bot tự làm trong hạn mức. |
| Bậc trần                    | Autonomy ceiling                   | Bậc cao nhất một thao tác được lên; việc không đảo ngược được dừng ở bậc xin xác nhận.                 |
| Hậu kiểm                    | Post-hoc review, sampling          | Người xem lại một phần việc bot đã tự làm, sau khi làm, để bắt lỗi lọt.                                |
| Nhật ký can thiệp           | Intervention log                   | Mỗi lần người phải chen vào việc của bot thì ghi một dòng: bước nào, vì sao, tốn mấy phút.             |
| Lỗi lọt                     | Escaped defect                     | Lỗi người phát hiện sau khi bước kiểm của bot đã báo đạt.                                              |
| Khoá                        | Lock, guardrail                    | Cách chặn một loại lỗi tái diễn: chặn bằng công cụ, bài chấm, một bước trong cách làm, hay câu chữ.    |
| Nguồn gốc luật              | Rule provenance                    | Mỗi luật của bot ghi nó đến từ lần làm mẫu, lần can thiệp, tài liệu bắt buộc, hay chỉ là giả thuyết.   |
| Tri thức đã đóng gói        | Packaged knowledge                 | Số luật của bot có nguồn thật và còn đứng sau lần chạy gần nhất.                                       |
