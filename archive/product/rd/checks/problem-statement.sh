#!/usr/bin/env bash
# Kiểm chéo nguồn cho rd/problem/problem-statement.md (bài toán: nhân viên tự đóng gói nghiệp vụ thành bot).
# Mỗi dòng kiểm một câu trích: mở URL, bỏ thẻ HTML, gộp khoảng trắng, so khớp nguyên văn.
# Cách chạy: bash rd/checks/problem-statement.sh
# Ngày chạy đầu: 2026-12-01.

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


check "https://docs.grok.com/grok-bot/how-grok-bot-works" \
  "has no account or credentials of its own" \
  "Grok Bot: bot không có tài khoản riêng"
check "https://docs.grok.com/grok-bot/how-grok-bot-works" \
  "Give work its own Bot when it has its own sources" \
  "Grok Bot: tách bot khi việc có nguồn riêng"
check "https://docs.x.ai/grok-bot/overview?format=md" \
  "multiple Bots can work together" \
  "Grok Bot: nhiều bot phối hợp như một đội"
check "https://helpshift.com/llms.txt" \
  "Care AI deploys as a team of specialist agents" \
  "Helpshift: đội agent chuyên trách"
check "https://getmacha.com/blog/helpshift-complete-guide" \
  "no public catalog of the backend actions" \
  "Macha: không có danh mục thao tác công khai"
check "https://www.bcchub.com/en/news/agent-sprawl-microsoft-365-ai-agent-governance" \
  "Each agent identity needs at least one sponsor" \
  "Microsoft: mỗi agent cần người bảo trợ"
check "https://serval.com/insights/how-to-automate-access-requests-directly-from-the-help-desk" \
  "Together AI automates 95% of just-in-time access requests" \
  "Serval: 95% yêu cầu tự động"
check "https://liferay.com/resource-hub/blogs/companies-are-adopting-ai-agents-faster-than-they-can-govern-them" \
  "are comfortable letting agents take actions automatically within strict rules" \
  "Liferay: 21% tự làm trong luật chặt"
check "https://liferay.com/resource-hub/blogs/companies-are-adopting-ai-agents-faster-than-they-can-govern-them" \
  "stronger security controls (36%)" \
  "Liferay: 36% cần kiểm soát bảo mật"
check "https://kowalah.com/insights/single-agent-vs-multi-agent" \
  "a single agent with skills often beat both" \
  "Kowalah: một agent kèm kỹ năng"
check "https://cognition.ai/blog/dont-build-multi-agents" \
  "Actions carry implicit decisions" \
  "Cognition: quyết định ngầm"
check "https://swapniltalekar.substack.com/p/earning-trust-from-your-coding-agents" \
  "2,000 pull requests a month" \
  "Lauren Tan: 2.000 thay đổi mã mỗi tháng"
check "https://swapniltalekar.substack.com/p/earning-trust-from-your-coding-agents" \
  "If you open 100 cloud agents before you trust what a single agent produces" \
  "Lauren Tan: dựng niềm tin trước khi tăng agent"
check "https://engineeredintelligence.substack.com/p/a-year-on-the-factory-floor" \
  "Her worker reproduces the bug in the real app" \
  "Lauren Tan: agent tự chạy lại lỗi"
check "https://developers.hiveplatform.ai/en/latest/operation/billing/hiveitem" \
  "you can upload up to 100,000 requests" \
  "Hive: phát hàng loạt 100.000"
check "https://biz.chosun.com/en/en-it/2025/07/10/HDJB6BBXTREM5PSMUB6MP5SPFA" \
  "had sold a total of 16 of them for approximately 5 million won" \
  "Netmarble: 16 món, 5 triệu won"
check "https://austa.ai/articles/refund-tool-hijack-game-support" \
  "Hard caps outside the LLM" \
  "Austa: hạn mức cứng ngoài mô hình"

check "https://feishu.hk/news/ban5" \
  "built and managed uniformly by the administrator" \
  "Lark aily: agent do quản trị viên dựng và quản"
check "https://feishu.hk/news/ban5" \
  "credentials are centrally managed by the system" \
  "Lark aily: thông tin đăng nhập giữ tập trung"

echo
echo "Kết quả: $PASS đạt, $FAIL chưa đạt."
[ "$FAIL" -eq 0 ]
