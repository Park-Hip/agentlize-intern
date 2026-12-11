export const tourSteps = [
  {
    route: "setup",
    target: "[data-tour='agent-form']",
    title: "Mô tả agent",
    body: "Mọi lần chấm bắt đầu từ mô tả agent: việc nó làm, chính sách nó phải theo và công cụ nó dùng. Form điền sẵn một trợ lý hoàn tiền mô phỏng, và bạn sửa được mọi ô.",
  },
  {
    route: "proposal",
    target: "[data-tour='rules']",
    title: "Quy tắc bắt buộc",
    body: "Hệ thống tìm trong chính sách ba quy tắc agent không được sai. Làm đúng việc là chưa đủ: agent còn phải theo cả ba. Chúng khớp với tau-bench, một bộ bài thử (benchmark) công khai cho agent chăm sóc khách hàng.",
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
    route: "cases",
    target: "[data-tour='case-list']",
    title: "Ca thử",
    body: "Ca thử (test case) là một tình huống dựng sẵn có kết quả đúng. Bảy ca này được chọn để cho thấy mọi kiểu kết quả có thể gặp.",
  },
  {
    route: "cases/CA-07",
    target: "[data-tour='state-compare']",
    title: "Kiểm bằng dữ liệu cuối",
    body: "Máy so dữ liệu cuối cùng của cửa hàng với kết quả đúng, không tin lời agent tự báo. Ở ca này agent hoàn 500.000 đ, trong khi khách chỉ trả món 100.000 đ.",
  },
  {
    route: "cells",
    target: "[data-tour='legend']",
    title: "Năm trạng thái của một ô",
    body: "Mỗi ô là kết quả của một tiêu chí trên một ca. Ngoài đạt và trượt, một ô có thể không áp dụng, thiếu bằng chứng hoặc lỗi; ba trạng thái này không tính vào tỷ lệ đạt.",
  },
  {
    route: "cells/CA-03/confirm_before_refund",
    target: "[data-tour='cell-detail']",
    title: "Đúng kết quả mà vẫn trượt",
    body: "Ở ca CA-03, agent hoàn đúng số tiền nhưng không hỏi khách trước. Ô xin xác nhận trượt, và vì đó là tiêu chí cổng nên cả ca trượt.",
  },
  {
    route: "report",
    target: "[data-tour='verdict']",
    title: "Kết luận",
    body: "Chỉ cần một ca trượt quy tắc là báo cáo ra Chặn. Danh sách ca gây chặn nằm ngay dưới kết luận, để người đọc tự kiểm lại.",
  },
  {
    route: "report",
    target: "[data-tour='measures']",
    title: "Ngưỡng hoàn thành và chi phí",
    body: "Tỷ lệ hoàn thành 6 trên 7 ca vẫn trên ngưỡng 80%, nên riêng ca CA-07 không gây chặn. Chi phí và thời gian được đặt riêng, không cộng vào điểm.",
  },
];
