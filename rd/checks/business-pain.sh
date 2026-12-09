#!/usr/bin/env bash
# Kiểm chéo nguồn cho rd/problem/business-pain.md (doanh nghiệp vướng ở đâu khi đưa AI vào công việc).
# Mỗi dòng kiểm một câu trích: mở URL, bỏ thẻ HTML, gộp khoảng trắng, so khớp nguyên văn.
# Cách chạy: bash rd/checks/business-pain.sh
# Ngày chạy đầu: 2026-11-30.

set -u
PASS=0
FAIL=0

norm() { sed -e 's/<[^>]*>//g' | tr -s ' \n\t' ' '; }

check() { # $1 url, $2 câu trích, $3 nhãn nguồn; thử lại tới 3 lần vì vài trang lúc trả trang chặn máy
  local body attempt
  for attempt in 1 2 3; do
    body=$(curl -sL --compressed --max-time 45 -A "Mozilla/5.0" "$1" 2>/dev/null | norm)
    case "$body" in
      *"$2"*)
        printf 'PASS    | %s\n' "$3"
        PASS=$((PASS + 1))
        return
        ;;
    esac
  done
  if [ -z "$body" ]; then
    printf 'BLOCKED | %-46s | %s\n' "$3" "$1"
  else
    printf 'MISS    | %-46s | %s\n' "$3" "$1"
  fi
  FAIL=$((FAIL + 1))
}

check "https://okta.com/newsroom/articles/ai-agents-at-work-2026-agentic-enterprise-security" \
  "of knowledge workers reported using unsanctioned AI tools at work" \
  "Okta: 52% dùng AI chưa được phép"
check "https://learn.microsoft.com/en-us/microsoft-agent-365/admin/agent-registry-overview" \
  "Shared agents can become ownerless" \
  "Microsoft: agent chia sẻ mồ côi"
check "https://natlawreview.com/press-releases/menlo-ventures-2026-state-enterprise-ai-report-enterprise-ai-spending-hits" \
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

check "https://digitalstrategy-ai.com/mckinsey-state-of-ai-2026" \
  "only 37% report positive EBIT impact, unchanged from 2025" \
  "McKinsey 2026: 37% có đóng góp lợi nhuận, không đổi (trang gốc chặn máy, kiểm bản trích lại)"
check "https://digitalstrategy-ai.com/mckinsey-state-of-ai-2026" \
  "Nearly three-quarters of high performers report fundamentally redesigning workflows" \
  "McKinsey 2026: nhóm thu nhiều thiết kế lại quy trình (trang gốc chặn máy, kiểm bản trích lại)"
check "https://fortune.com/2025/08/18/mit-report-95-percent-generative-ai-pilots-at-companies-failing-cfo" \
  "about 5% of AI pilot programs achieve rapid revenue acceleration" \
  "MIT NANDA: khoảng 5% thử nghiệm tăng doanh thu nhanh"
check "https://fortune.com/2025/08/18/mit-report-95-percent-generative-ai-pilots-at-companies-failing-cfo" \
  "empowering line managers" \
  "MIT NANDA: giao quyền cho quản lý trực tiếp"
check "https://endive-grapefruit-26bk.squarespace.com/insights/fchszazz6p7gyc1jj5l3wkwtjhufr5" \
  "5% currently have all the relevant agent controls in place" \
  "BCG 2026: 5% có kiểm soát agent (trang gốc chặn máy, kiểm bản trích lại)"
check "https://creativestrategies.com/research/microsofts-new-work-data-has-a-surprise-ai-is-expanding-human-agency-not-shrinking-it/" \
  "(67% vs. 32%)" \
  "Microsoft WTI 2026: tổ chức 67% so với cá nhân 32% (trang gốc chặn máy, kiểm bản trích lại)"
check "https://creativestrategies.com/research/microsofts-new-work-data-has-a-surprise-ai-is-expanding-human-agency-not-shrinking-it/" \
  "a 30-point lift in trust in agentic AI" \
  "Microsoft WTI 2026: quản lý làm gương, tin agent hơn 30 điểm (trang gốc chặn máy, kiểm bản trích lại)"
check "https://ey.com/en_gl/newsroom/2026/12/ey-survey-organizations-with-connected-ai-agent-controls-more-likely-to-report-greater-savings-and-to-reinvest-in-growth" \
  "virtually all (99%) have experienced an AI agent issue or near miss" \
  "EY 2026: 99% gặp sự cố agent"
check "https://ey.com/en_gl/newsroom/2026/12/ey-survey-organizations-with-connected-ai-agent-controls-more-likely-to-report-greater-savings-and-to-reinvest-in-growth" \
  "Set authority according to consequence" \
  "EY 2026: thẩm quyền theo hậu quả"
check "https://newsroom.ibm.com/2026-10-14-ibm-study-eight-in-ten-emea-enterprises-escalate-ai-incidents-to-board-or-c-suite-as-ai-agents-test-governance" \
  "selected by just 17% of all respondents" \
  "IBM EMEA 2026: người chịu trách nhiệm chỉ 17%"
check "https://venturebeat.com/orchestration/the-share-of-enterprises-trusting-ai-agents-to-make-production-changes-on-their-own-has-fallen-from-75-to-56-vb-intelligence-finds" \
  "rose from 20% in July to 42% in August" \
  "VentureBeat 2026: giữ người duyệt 20% lên 42%"
check "https://www.cio.com/article/4178628/many-autonomous-agents-doomed-by-governance-failures.html" \
  "40% of enterprises to demote or decommission autonomous AI agents" \
  "Gartner 2026-05: 40% hạ cấp hoặc gỡ agent (trang gốc chặn máy, kiểm bản trích lại)"
check "https://www.cio.com/article/4178628/many-autonomous-agents-doomed-by-governance-failures.html" \
  "approvals can degrade under time pressure or approval fatigue" \
  "Gartner 2026-05: duyệt xuống cấp vì mỏi (trang gốc chặn máy, kiểm bản trích lại)"
check "https://tech.co/news/gartner-steps-governing-ai-agents" \
  "Businesses Will Have Over 150,000 AI Agents by 2028, Says Gartner" \
  "Gartner 2026-04: 150.000 agent năm 2028 (trang gốc chặn máy, kiểm bản trích lại)"
check "https://www.postman.com/state-of-api/2026/" \
  "23.8% already run it in production" \
  "Postman 2026: 23,8% chạy MCP thật"
check "https://www.postman.com/state-of-api/2026/" \
  "39.7%" \
  "Postman 2026: 39,7% chưa xử lý danh tính agent"
check "https://mcpprobe.tech/research/state-of-mcp-security" \
  "55.7% of the remote MCP servers we could assess in the official MCP registry answer without any login" \
  "mcpprobe 2026-11: 55,7% không cần đăng nhập"
check "https://techcommunity.microsoft.com/blog/microsoft-security-blog/the-state-of-mcp-security-in-2026/4531327" \
  "The protocol deliberately does not enforce security for you" \
  "Microsoft 2026-06: MCP không tự thực thi an ninh"
check "https://feishu.hk/news/ban5" \
  "built and managed uniformly by the administrator" \
  "Lark aily: quản trị viên dựng và quản"

echo
echo "Kết quả: $PASS đạt, $FAIL chưa đạt."
[ "$FAIL" -eq 0 ]
