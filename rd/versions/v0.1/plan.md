# Kế hoạch v0.1

Ngày: 2026-12-09. Trạng thái: bản nháp; mục tiêu và phạm vi chờ chốt với mentor.

## Đọc nhanh

- v0.1 là vòng đầu: một bộ tiêu chí cơ bản và một hệ thống chấm chạy được trên một loại agent.
- Câu hỏi của vòng này là tiêu chí, cách đo và trọng số, và độ tin cậy của chính hệ thống chấm.
- Loại agent, đầu vào của hệ thống và người dùng kết quả được chốt sau buổi trao đổi với mentor.

## Câu hỏi

- Q-01 (tiêu chí chất lượng) trong [danh mục câu hỏi](../../questions.md).
- Q-02 (cách đo và trọng số).
- Q-06 (độ tin cậy của hệ thống chấm).

## Phạm vi cần chốt

| Điểm | Đề xuất | Đã chốt |
| --- | --- | --- |
| Loại agent | Một loại công ty đang có, ví dụ agent hỏi đáp theo tài liệu | Chưa |
| Đầu vào của hệ thống | Gọi agent qua API hoặc khung chat để tự chạy bộ ca thử | Chưa |
| Người dùng kết quả | Người dựng agent, cần điểm theo tiêu chí và gợi ý sửa | Chưa |
| Giai đoạn | Trước khi vận hành, chưa có nhật ký thật | Chưa |
| Dữ liệu | Dữ liệu mô phỏng hoặc công khai | Chưa |

## Tiêu chí xong

- Hệ thống nhận một agent mẫu, chạy bộ ca thử và trả điểm tổng, điểm theo từng tiêu chí, điểm mạnh, điểm yếu và gợi ý sửa.
- Điểm hệ thống chấm được so với điểm người chấm trên cùng bộ ca, có con số mức khớp.
- Mỗi tiêu chí và trọng số trong khung trỏ được tới nhận định hoặc thử nghiệm đứng sau nó.

Ngưỡng khớp cần đạt được chốt sau khi có lần đo đầu tiên.

## Thử nghiệm và tổng kết

Mỗi lần chạy hệ thống là một file trong `experiments/` của thư mục này, ghi giả thuyết, cách chạy, lệnh chạy lại và số đo.
Khi xong vòng, `review.md` so kết quả với tiêu chí xong, ghi bài học và câu hỏi cho v0.2, rồi gắn tag git `v0.1`.
