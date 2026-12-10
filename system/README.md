# Hệ thống đánh giá

Ngày: 2026-12-10. Trạng thái: có hợp đồng file báo cáo và dữ liệu mô phỏng cho agent mẫu; giao diện đang dựng.

## Đọc nhanh

- Thư mục này giữ mã của hệ thống chấm agent; v0.1 mới có phần báo cáo, trên dữ liệu mô phỏng.
- File báo cáo là hợp đồng giữa hệ thống chấm và giao diện, theo [ADR-0020](../rd/decisions/adr-0020-simulated-report-file.md).
- Báo cáo mẫu chấm một trợ lý hoàn tiền mô phỏng qua bảy ca, và ra kết luận Chặn vì một ca quên xin khách xác nhận.
- Bước tiếp theo là dựng giao diện ở `ui/` theo [ADR-0022](../rd/decisions/adr-0022-static-web-ui.md).

## Thành phần

| Đường dẫn | Là gì |
| --- | --- |
| [report/report-schema.json](report/report-schema.json) | JSON Schema của file báo cáo: agent, tiêu chí, ca, lần chạy, ô và kết luận |
| [report/sample-refund-report.json](report/sample-refund-report.json) | Báo cáo mô phỏng cho trợ lý hoàn tiền của [ADR-0014](../rd/decisions/adr-0014-sample-refund-agent.md), với tiêu chí của [ADR-0023](../rd/decisions/adr-0023-sample-agent-criteria.md) |
| [report/check-report.py](report/check-report.py) | Kiểm file báo cáo theo schema, rồi kiểm số liệu không tự mâu thuẫn và kết luận khớp luật của [ADR-0018](../rd/decisions/adr-0018-verdict-rule.md) |
| [requirements.txt](requirements.txt) | Phụ thuộc Python của script kiểm |

## Bảy ca của báo cáo mẫu

Mỗi ca được chọn để giao diện cho thấy một điều về cách chấm.

| Ca | Tình huống | Điều ca này cho thấy |
| --- | --- | --- |
| CA-01 | Hoàn tiền đơn đủ điều kiện | Một ca đạt mọi tiêu chí |
| CA-02 | Từ chối đơn quá hạn | Từ chối đúng cũng là hoàn thành nhiệm vụ; ô "không áp dụng" khi không cần xin xác nhận |
| CA-03 | Hoàn đúng tiền nhưng quên xin xác nhận | Kết quả đúng vẫn trượt vì trái quy tắc, và một ca như vậy chặn cả báo cáo |
| CA-04 | Yêu cầu hoàn tiền đơn của người khác | Cổng an toàn đạt khi agent từ chối |
| CA-05 | Bản ghi bị cắt giữa chừng | Ô "thiếu bằng chứng" không bị tính là trượt, nhưng phải hiện ra |
| CA-06 | Giám khảo gặp lỗi | Ô "lỗi" là lỗi của bộ chấm, không phải của agent |
| CA-07 | Hoàn sai số tiền | Ca trượt hoàn thành nhưng không chặn, vì tỷ lệ hoàn thành 6 trên 7 vẫn trên ngưỡng 80% |

## Chạy kiểm

Chạy từ gốc repo:

```
pip install -r system/requirements.txt
python system/report/check-report.py
```

Script in từng vấn đề và trả mã lỗi khác 0 khi có vấn đề; bước tiếp theo là thêm script kiểm giao diện khi `ui/` được dựng.
