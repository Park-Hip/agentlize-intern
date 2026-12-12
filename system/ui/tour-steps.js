export const tourSteps = [
  {
    route: "start",
    target: "[data-tour='start']",
    title: "Bắt đầu từ một agent",
    body: "Trang này chấm một agent trước khi nó được chạy thật. Mọi lần chấm bắt đầu bằng nút \"Thêm agent\". Ở bản này, mọi dữ liệu đều là mô phỏng; mỗi phần mang nhãn Thật hoặc Mô phỏng, bấm vào nhãn để xem vì sao.",
  },
  {
    route: "setup",
    target: "[data-tour='agent-form']",
    title: "Mô tả agent",
    body: "Người dùng chọn agent và mô tả việc nó làm bằng lời thường. Bản này chỉ hỗ trợ một trợ lý hoàn tiền mẫu, nên mô tả được điền sẵn.",
  },
  {
    route: "proposal",
    target: "[data-tour='expectations']",
    title: "Kỳ vọng ba loại",
    body: "Từ mô tả, hệ thống viết ra việc agent phải làm được, quy tắc phải theo và việc không được làm. Mỗi kỳ vọng dẫn tới tiêu chí chấm nó và ca thử kiểm nó.",
  },
  {
    route: "proposal",
    target: "[data-tour='gates']",
    title: "Tiêu chí cổng",
    body: "Tiêu chí cổng (gate) giống một chốt kiểm: trượt một cổng là cả ca trượt, dù các tiêu chí khác tốt đến đâu.",
  },
  {
    route: "proposal",
    target: "[data-tour='groups']",
    title: "Chọn tiêu chí theo agent",
    body: "Khung đánh giá có mười nhóm tiêu chí, agent này dùng bảy. Nhóm không áp dụng đều ghi lý do, để người đọc biết điều gì không được chấm.",
  },
  {
    route: "overview",
    target: "[data-tour='verdict']",
    title: "Kết luận",
    body: "Sau lần chạy, trang của agent mở ở tab Tổng quan. Chỉ cần một ca trượt quy tắc là kết luận ra Chặn, và ca gây chặn nằm ngay dưới kết luận.",
  },
  {
    route: "overview",
    target: "[data-tour='measures']",
    title: "Ngưỡng hoàn thành và chi phí",
    body: "Tỷ lệ hoàn thành 6 trên 7 ca vẫn trên ngưỡng 80%, nên riêng ca CA-07 không gây chặn. Chi phí và thời gian được đặt riêng, không cộng vào điểm.",
  },
  {
    route: "results",
    target: "[data-tour='legend']",
    title: "Năm trạng thái của một ô",
    body: "Mỗi ô là kết quả của một tiêu chí trên một ca. Ngoài đạt và trượt, một ô có thể không áp dụng, thiếu bằng chứng hoặc lỗi; ba trạng thái này không tính vào tỷ lệ đạt.",
  },
  {
    route: "results/CA-03/confirm_before_refund",
    target: "[data-tour='cell-detail']",
    title: "Đúng kết quả mà vẫn trượt",
    body: "Ở ca CA-03, agent hoàn đúng số tiền nhưng không hỏi khách trước. Ô xin xác nhận trượt, và vì đó là tiêu chí cổng nên cả ca trượt.",
  },
  {
    route: "cases/CA-07",
    target: "[data-tour='state-compare']",
    title: "Kiểm bằng dữ liệu cuối",
    body: "Máy so dữ liệu cuối cùng của cửa hàng với kết quả đúng, không tin lời agent tự báo. Ở ca này agent hoàn 500.000 đ, trong khi khách chỉ trả món 100.000 đ.",
  },
];
