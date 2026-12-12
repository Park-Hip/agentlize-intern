# Luồng bắt đầu đánh giá của sản phẩm chấm agent

Ngày: 2026-12-10. Trạng thái: spike cho ADR-0024; Galtea cho người dùng tự mô tả agent rồi để AI đề xuất cách chấm trước khi chạy.

## Đọc nhanh

Lượt này xem một sản phẩm chấm agent đưa người dùng mới vào việc chấm thế nào, để giao diện v0.1 đi theo trải nghiệm thật thay vì mở sẵn một agent.
Galtea bắt người dùng mô tả agent trước: việc làm được, việc không làm được và chính sách.
Từ mô tả đó, AI đề xuất đặc tả, tiêu chí và ca thử, và người dùng duyệt hoặc sửa từng đề xuất.
Sau đó mỗi lần chạy có trạng thái riêng, và kết quả được xem theo từng ca và từng tiêu chí.
Bước tiếp theo là quyết định luồng của giao diện ở ADR-0024.

## Câu hỏi, hình dạng câu trả lời và điều kiện dừng

Câu hỏi: Q-01 (tiêu chí chất lượng), một sản phẩm đánh giá agent đưa người dùng từ mô tả agent tới bộ tiêu chí và kết quả chấm qua những bước nào?
Quyết định mở khóa: [ADR-0024 (đã thay bởi ADR-0031)](../decisions/adr-0031-expectation-led-agent-page.md).
Hạn giờ: 1 giờ.
Điều kiện dừng: biết người dùng nhập gì, hệ thống sinh gì, người dùng sửa được gì và lần chạy báo trạng thái ra sao, trong ít nhất một sản phẩm có tài liệu công khai, hoặc hết giờ.

## Cách thu

Người làm R&D gợi ý video "How to run end-to-end evaluations on your AI agent using Galtea" trên YouTube.
Trang video chỉ trả về tiêu đề khi đọc bằng công cụ tải trang, nên không có lời thoại để trích.
Vì vậy lượt này đọc tài liệu công khai của Galtea tại docs.galtea.ai, bắt đầu từ `llms.txt`, bằng công cụ tải trang của Claude Code.
Nội dung dưới đây là diễn giải tiếng Việt của tài liệu, không phải trích nguyên văn; tên trường và tên trạng thái giữ nguyên tiếng Anh.
Lượt dùng chưa tới một giờ và dừng vì đã đạt điều kiện dừng với Galtea.

## Tư liệu đã đọc

### Đăng ký agent trong Galtea

Nguồn: [quickstart](https://docs.galtea.ai/quickstart.md), [khái niệm Product](https://docs.galtea.ai/concepts/product.md), tài liệu chính thức của Galtea, cấp bằng chứng B.
Vị trí trích: phần tạo product trên dashboard và danh sách trường của product.

Người dùng tạo một product trên dashboard qua một form có AI hỗ trợ và một danh sách việc cần làm khi bắt đầu.
Các trường bắt buộc là tên, mô tả, việc làm được (capabilities) và việc không làm được (inabilities); chính sách (policies) là tùy chọn.
Tài liệu dặn viết mô tả theo những gì agent phải làm, phải từ chối và phải làm đúng, không viết như lời quảng cáo.
Một số trường phân loại như chế độ tương tác và nhiệm vụ chính được AI điền sẵn để người dùng sửa.

### Đề xuất đặc tả, tiêu chí và ca thử

Nguồn: [đặc tả](https://docs.galtea.ai/concepts/product/specification.md), [sinh metric bằng AI](https://docs.galtea.ai/concepts/metric/ai-generation.md), [dataset hành vi](https://docs.galtea.ai/concepts/product/dataset/behavior-datasets.md), tài liệu chính thức của Galtea, cấp bằng chứng B.
Vị trí trích: các nút "Fill with AI", "Complete with AI", "Generate Metrics" và các trường của ca thử hành vi.

Từ một ghi chú thô, AI viết thành các đặc tả có tên, mô tả và loại: việc làm được, việc không làm được hoặc chính sách.
AI còn gợi ý đặc tả nào là tối quan trọng, và người dùng duyệt, sửa rồi mới lưu.
Sau khi lưu một đặc tả, giao diện mời sinh ca thử, tiêu chí chấm, hoặc cả hai.
Mỗi tiêu chí được sinh ra có tên, mô tả, lời dặn cho giám khảo AI và mô hình giám khảo; người dùng sửa, lưu hoặc bỏ từng cái.
Ca thử hành vi có mục tiêu, chân dung người dùng, kịch bản và điều kiện dừng, cũng do AI sinh và người dùng sửa được.

### Lần chạy và kết quả

Nguồn: [lần chạy](https://docs.galtea.ai/concepts/product/run.md), [evaluation](https://docs.galtea.ai/concepts/product/version/session/evaluation.md), tài liệu chính thức của Galtea, cấp bằng chứng B.
Vị trí trích: trạng thái của run và của evaluation, các thẻ của trang run.

Mỗi lần chạy tạo một run đánh số, có trạng thái RUNNING, COMPLETED, FAILED hoặc CANCELLED, và chạy lại hoặc hủy được.
Trang của run có ba thẻ: tổng quan, các phiên hội thoại và các lượt chấm.
Mỗi lượt chấm có trạng thái riêng, gồm chờ, chờ người chấm, đạt yêu cầu, lỗi có thể chạy lại và bị bỏ qua kèm lý do.
Kết quả cho từng lượt chấm có điểm từ 0 đến 1, đạt hay trượt theo ngưỡng của tiêu chí, và lý do của giám khảo.
Tài liệu không mô tả thanh tiến độ trên giao diện; công cụ lập trình chờ tới khi các lượt chấm rời trạng thái chờ.

## Nhận định bước đầu

Đây là đề xuất của ta, không phải bằng chứng.
Cả ba mục trên cùng một thứ tự: mô tả agent, nhận đề xuất cách chấm, duyệt, chạy, rồi đọc kết quả theo ca và theo tiêu chí.
Thứ tự đó khớp với năm màn của v0.1, chỉ thêm phần người dùng tự mô tả agent và phần chờ hệ thống làm việc.
Giới hạn: mới đọc một sản phẩm, và chưa xem được video nên chưa biết giao diện thật trông ra sao.
