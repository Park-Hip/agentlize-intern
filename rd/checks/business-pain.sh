#!/usr/bin/env bash
# Kiểm chéo nguồn cho rd/problem/business-pain.md (doanh nghiệp vướng ở đâu khi đưa AI vào công việc).
# Mỗi dòng kiểm một câu trích: mở URL, bỏ thẻ HTML, gộp khoảng trắng, so khớp nguyên văn.
# Cách chạy: bash rd/checks/business-pain.sh
# Ngày chạy đầu: 2026-11-30.

set -u
PASS=0
FAIL=0

norm() { sed -e 's/<[^>]*>//g' | tr -s ' \n\t' ' '; }

check() { # $1 url, $2 câu trích, $3 nhãn nguồn
  local body
  body=$(curl -sL --compressed --max-time 45 -A "Mozilla/5.0" "$1" 2>/dev/null | norm)
  if [ -z "$body" ]; then
    printf 'BLOCKED | %-46s | %s\n' "$3" "$1"
    FAIL=$((FAIL + 1))
    return
  fi
  case "$body" in
    *"$2"*)
      printf 'PASS    | %s\n' "$3"
      PASS=$((PASS + 1))
      ;;
    *)
      printf 'MISS    | %-46s | %s\n' "$3" "$1"
      FAIL=$((FAIL + 1))
      ;;
  esac
}

check "https://okta.com/newsroom/articles/ai-agents-at-work-2026-agentic-enterprise-security" \
  "of knowledge workers reported using unsanctioned AI tools at work" \
  "Okta: 52% dùng AI chưa được phép"
check "https://learn.microsoft.com/en-us/microsoft-agent-365/admin/agent-registry-overview" \
  "Shared agents can become ownerless" \
  "Microsoft: agent chia sẻ mồ côi"
check "https://markets.businessinsider.com/news/stocks/menlo-ventures-2026-state-of-enterprise-ai-report-enterprise-ai-spending-hits-177b-up-5-4x-in-one-year-as-agents-take-over-1036707013" \
  "ended up spending 2.5 times what they" \
  "Menlo: chi gấp 2,5 lần dự toán (bản đăng lại thông cáo)"
check "https://deloitte.com/us/en/about/press-room/enterprise-ai-enters-an-roi-reckoning.html" \
  "44% track per-unit inference cost" \
  "Deloitte: 44% theo dõi chi phí đơn vị"
check "https://claude.com/resources/guides/the-2026-state-of-ai-agents-report/research-insights-part-iii-the-path-forward" \
  "cite integration with existing systems as a primary obstacle" \
  "Anthropic: 46% vướng nối hệ thống"
check "https://learn.g2.com/ai-agent-adoption-trends-enterprises-2026" \
  "named in 25% of dislikes in 2026" \
  "G2: 25% chê khó thiết lập"
check "https://learn.g2.com/ai-agent-adoption-trends-enterprises-2026" \
  "60% want autonomy with guardrails" \
  "G2: 60% muốn tự chủ có rào chắn"
check "https://goteleport.com/about/newsroom/press-releases/2026-state-of-ai-in-enterprise-security-report" \
  "70% say AI systems have more access than a human in the same role" \
  "Teleport: 70% AI nhiều quyền hơn người"
check "https://goteleport.com/about/newsroom/press-releases/2026-state-of-ai-in-enterprise-security-report" \
  "reported a 76% incident rate, compared to just 17%" \
  "Teleport: sự cố 76% so với 17%"
check "https://okta.com/newsroom/articles/global-ciso-insights-2026" \
  "21% of organizations use shared credentials or broad-permission service accounts" \
  "Okta CISO: 21% dùng tài khoản dùng chung"
check "https://www.comparethecloud.net/news/72-of-organisations-report-a-gap-between-what-ai-agents-can-access-and-what-they-can-prove-it-access" \
  "46% allow high-risk agent actions automatically, compared with 18% who require human approval beforehand" \
  "JumpCloud: 46% tự làm thao tác rủi ro"
check "https://www.helpnetsecurity.com/2026/08/10/anthropic-claude-code-auto-mode/" \
  "approve 97% of permission prompts" \
  "Anthropic: 97% lời hỏi được đồng ý"
check "https://www.helpnetsecurity.com/2026/08/10/anthropic-claude-code-auto-mode/" \
  "human review caught just 13.6% of dangerous commands" \
  "Anthropic: người duyệt chặn 13,6%"
check "https://www.digitalapplied.com/blog/agentic-ai-project-cancellations-gartner-40-percent-2026" \
  "40% of agentic AI projects will be canceled by the end of 2027" \
  "Gartner: 40% dự án agent bị huỷ (trang gốc chặn máy, kiểm bản trích lại)"
check "https://ainativelab.org/blog/doanh-nghiep-viet-nam-ung-dung-ai-2026-so-lieu" \
  "26% doanh nghiệp Việt Nam đã ứng dụng AI" \
  "AWS VN: 26% đã dùng AI"
check "https://ainativelab.org/blog/doanh-nghiep-viet-nam-ung-dung-ai-2026-so-lieu" \
  "46% chưa có cách đáng tin cậy để đo ROI từ AI" \
  "AWS VN: 46% chưa đo được ROI"
check "https://dantri.com.vn/cong-nghe/95-doanh-nghiep-viet-dung-ai-nhung-chi-15-ghi-nhan-tang-doanh-thu-20261001145029417.htm" \
  "khoảng 7% ghi nhận các hình thức AI có khả năng vận hành với mức độ tự chủ cao" \
  "CIO Vietnam: 7% tự chủ cao"
check "https://chinhphu.vn/?pageid=27160&docid=214590&classid=1&typegroupid=3" \
  "91/2025/QH15" \
  "Luật 91/2025/QH15"

echo
echo "Kết quả: $PASS đạt, $FAIL chưa đạt."
[ "$FAIL" -eq 0 ]
