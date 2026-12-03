#!/usr/bin/env bash
# Kiểm chéo nguồn cho rd/research/knowledge-packaging.md (các đội đóng gói tri thức của người giỏi thành bot).
# Mỗi dòng kiểm một câu trích: mở URL, bỏ thẻ HTML, gộp khoảng trắng, so khớp nguyên văn.
# Trang chặn tải tự động được đọc qua dịch vụ đọc trang r.jina.ai (check_reader).
# Cách chạy: bash rd/checks/knowledge-packaging.sh
# Ngày chạy đầu: 2026-12-03.

set -u
PASS=0
FAIL=0

norm() { sed -e 's/<[^>]*>//g' | tr -s ' \n\t' ' '; }

match() { # $1 nội dung, $2 câu trích, $3 nhãn nguồn, $4 url
  if [ -z "$1" ]; then
    printf 'BLOCKED | %-46s | %s\n' "$3" "$4"
    FAIL=$((FAIL + 1))
    return
  fi
  case "$1" in
    *"$2"*)
      printf 'PASS    | %s\n' "$3"
      PASS=$((PASS + 1))
      ;;
    *)
      printf 'MISS    | %-46s | %s\n' "$3" "$4"
      FAIL=$((FAIL + 1))
      ;;
  esac
}

declare -A PAGES

fetch() { # $1 url thật để tải; đọc lại từ bộ nhớ đệm, thử tối đa 3 lần khi trang trả về rỗng
  local body="" try
  if [ -n "${PAGES[$1]+x}" ]; then
    printf '%s' "${PAGES[$1]}"
    return
  fi
  for try in 1 2 3; do
    body=$(curl -sL --compressed --max-time 60 -A "Mozilla/5.0" "$1" 2>/dev/null | norm)
    [ -n "$body" ] && break
    sleep $((try * 3))
  done
  PAGES[$1]=$body
  printf '%s' "$body"
}

check() { # $1 url, $2 câu trích, $3 nhãn nguồn
  fetch "$1" >/dev/null
  match "${PAGES[$1]}" "$2" "$3" "$1"
}

check_reader() { # $1 url, $2 câu trích, $3 nhãn nguồn
  fetch "https://r.jina.ai/$1" >/dev/null
  match "${PAGES[https://r.jina.ai/$1]}" "$2" "$3" "$1"
}

check_reader "https://x.ai/news/grok-bot-for-enterprise" \
  "To teach a Bot a workflow, have it follow along once" \
  "Grok Bot: dạy bằng cách cho bot đi theo một lần"
check_reader "https://x.ai/news/grok-bot-sales" \
  "The people who know each job best help build and maintain the Bot" \
  "xAI bán hàng: người hiểu việc nhất bảo trì bot"
check_reader "https://x.ai/news/grok-bot-sales" \
  "cannot use Quote Bot to approve their own discount" \
  "xAI bán hàng: không tự duyệt chiết khấu"
check_reader "https://x.ai/news/grok-bot-sales" \
  "require human review whenever we" \
  "xAI bán hàng: người xem lại khi tiêu chí chưa rõ"
check_reader "https://x.ai/news/grok-bot-sales" \
  "the rationale, and the DRI" \
  "xAI bán hàng: phê duyệt kèm lý do và người chịu trách nhiệm"
check_reader "https://x.ai/news/grok-bot-sales" \
  "rate limits to prevent unintended changes at scale" \
  "xAI bán hàng: giới hạn tần suất"
check_reader "https://x.ai/news/team-bots" \
  "two years building a library of skills for working with more than 45,000 tables" \
  "Data Bot: thư viện kỹ năng hai năm"
check_reader "https://x.ai/news/team-bots" \
  "We built a Team Bot in 24 hours" \
  "Harper: dựng bot trong 24 giờ"
check_reader "https://x.ai/news/data-bot" \
  "approve or reject them before Data Bot shares that knowledge" \
  "Data Bot: người quản lý duyệt điều bot học"
check_reader "https://x.ai/news/data-bot" \
  "about 70 hours of work" \
  "Data Bot: khoảng 70 giờ việc"
check_reader "https://x.ai/news/data-bot" \
  "checking for holidays or logging changes" \
  "Data Bot: kiểm ngày lễ trước khi kết luận"
check_reader "https://x.ai/bot/guides/grok-bot-for-engineering" \
  "Think of Grok Bot as a highly capable engineering intern" \
  "Kỹ sư xAI: bot như thực tập sinh giỏi"
check_reader "https://x.ai/bot/guides/grok-bot-for-engineering" \
  "If the review is highly confident and the blast radius" \
  "Kỹ sư xAI: tự gộp khi vùng ảnh hưởng nhỏ"
check_reader "https://x.ai/bot/guides/grok-bot-for-engineering" \
  "my head of operations, and the only bot on the team" \
  "Kỹ sư xAI: bot vận hành Jenny"
check "https://docs.x.ai/grok-bot/teams-and-enterprises" \
  "Start new roles with read-only" \
  "Tài liệu Grok Bot: bắt đầu bằng chỉ đọc"
check "https://docs.x.ai/grok-bot/teams-and-enterprises" \
  "for actions that touch accounts, money, or shared resources" \
  "Tài liệu Grok Bot: cho phép một lần"
check "https://docs.x.ai/grok-bot/teams-and-enterprises" \
  "Only team admins can share Bots" \
  "Tài liệu Grok Bot: chỉ quản trị viên chia sẻ"
check "https://dailytech.ai/grok-data-bot-analytics-case-study" \
  "does not publish a task-by-task baseline" \
  "DailyTech: 70 giờ không có đường cơ sở"
check "https://claude.com/resources/articles/how-anthropic-uses-claude-legal" \
  "know how to code." \
  "Anthropic pháp chế: luật sư không biết code"
check "https://claude.com/resources/articles/how-anthropic-uses-claude-legal" \
  "turnaround dropped from two to three days down to 24 hours" \
  "Anthropic pháp chế: hai, ba ngày xuống 24 giờ"
check_reader "https://augury.com/blog/ai/theyre-ready-to-talk-ganesh-iyer-on-capturing-what-plant-experts-know" \
  "We got about half a page" \
  "Augury: viết được nửa trang"
check_reader "https://augury.com/blog/ai/theyre-ready-to-talk-ganesh-iyer-on-capturing-what-plant-experts-know" \
  "Give people a way to talk" \
  "Augury: nói 45 phút"
check_reader "https://augury.com/blog/ai/theyre-ready-to-talk-ganesh-iyer-on-capturing-what-plant-experts-know" \
  "it credits the process manager by name" \
  "Augury: ghi tên người đã dạy"
check_reader "https://augury.com/blog/ai/theyre-ready-to-talk-ganesh-iyer-on-capturing-what-plant-experts-know" \
  "labels the answer unverified" \
  "Augury: nhãn chưa xác minh"
check "https://feishu.cn/customers/Wondfo2026_ai_case" \
  "人走，经验不走" \
  "Wondfo: người đi, kinh nghiệm không đi"
check "https://feishu.cn/customers/Telpo202606_ai_case" \
  "35 分钟的信息收集压缩到 3 分钟" \
  "Telpo: 35 phút xuống 3 phút"
check "https://decagon.ai/blog/from-sops-to-agent-operating-procedures" \
  "They expect the reader to fill in gaps, use judgment, and draw on experience" \
  "Decagon: quy trình cho người giả định người đọc tự lấp chỗ trống"
check "https://decagon.ai/case-studies/perplexity" \
  "the people closest to customers should be able to shape how the AI agent behaves" \
  "Perplexity: người gần khách nhất định hình agent"
check "https://decagon.ai/case-studies/perplexity" \
  "78% deflection rate" \
  "Perplexity: 78% không cần người"
check "https://decagon.ai/case-studies/checkatrade" \
  "increased direct resolution from 5% to 12%" \
  "Checkatrade: 5% lên 12%"
check "https://www.intercom.com/blog/procedures-simulations-updates" \
  "is a leap of faith" \
  "Intercom: bước nhảy lòng tin"
check "https://www.intercom.com/blog/procedures-simulations-updates" \
  "Fin drafts a complete Procedure using your conversation history" \
  "Intercom: AI soạn quy trình từ lịch sử hội thoại"
check "https://intercom.help/intercom/en/articles/12599460-practical-examples-of-fin-procedures" \
  "Think of Fin as a new teammate" \
  "Intercom Help: coi agent như đồng nghiệp mới"
check "https://ramp.com/blog/its-time-to-rewrite-your-expense-policy-for-ai-insights-from-10000-expense-policies" \
  "Three out of four in-policy expenses get approved without a human" \
  "Ramp: ba phần tư không cần người"
check "https://ramp.com/blog/its-time-to-rewrite-your-expense-policy-for-ai-insights-from-10000-expense-policies" \
  "roughly 100% more transactions flagged" \
  "Ramp: chính sách mơ hồ gấp đôi việc cho người"
check "https://ramp.com/blog/its-time-to-rewrite-your-expense-policy-for-ai-insights-from-10000-expense-policies" \
  "agent-unsure rates decline by roughly 60%" \
  "Ramp: không chắc giảm 60%"
check "https://ramp.com/blog/its-time-to-rewrite-your-expense-policy-for-ai-insights-from-10000-expense-policies" \
  "a daily meal cap is only specified in 66% of policies" \
  "Ramp: 66% có trần tiền ăn"
check "https://ramp.com/blog/its-time-to-rewrite-your-expense-policy-for-ai-insights-from-10000-expense-policies" \
  "Only 7% specify an allowable flight amount" \
  "Ramp: 7% có mức vé máy bay"
check "https://openai.com/index/morgan-stanley/" \
  "Advisors and prompt engineers grade" \
  "Morgan Stanley: cố vấn chấm điểm"
check "https://openai.com/index/morgan-stanley/" \
  "98% adoption" \
  "Morgan Stanley: 98% dùng"
check_reader "https://www.microsoft.com/en/customers/story/26836-agco-corp-word" \
  "About 900 employees immediately raised their hands" \
  "AGCO: 900 người xin làm người dựng bot"
check_reader "https://www.microsoft.com/en/customers/story/26836-agco-corp-word" \
  "experts to become AI experts overnight" \
  "AGCO: chuyên gia không phải thành chuyên gia AI"
check_reader "https://www.microsoft.com/insidetrack/blog/our-customer-zero-guide-enabling-agent-creation-across-microsoft-365-copilot-copilot-studio-and-foundry" \
  "inactivity threshold that triggers alerts and automated cleanup" \
  "Microsoft: dọn bot không hoạt động"
check_reader "https://www.microsoft.com/insidetrack/blog/our-customer-zero-guide-enabling-agent-creation-across-microsoft-365-copilot-copilot-studio-and-foundry" \
  "Scale oversight with risk and impact" \
  "Microsoft: review theo rủi ro"
check "https://www.helpshift.com/customers/bytro/" \
  "Manages 17K Monthly Tickets with a Lean Team" \
  "Bytro: 17.000 phiếu mỗi tháng"
check "https://www.klarna.com/international/press/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month/" \
  "700 full-time agents" \
  "Klarna: phần việc của 700 nhân viên"
check "https://ai-first.company/evidence/cases/klarna-ai-customer-service" \
  "a too predominant" \
  "Klarna: chi phí quá chi phối"
check "https://abc.net.au/news/2025-08-21/cba-backtracks-on-ai-job-cuts-as-chatbot-lifts-call-volumes/105679492" \
  "backtracks on AI job cuts" \
  "Commonwealth Bank: rút lại việc cắt người"
check_reader "https://arstechnica.com/ai/2025/04/cursor-ai-support-bot-invents-fake-policy-and-triggers-user-uproar" \
  "no such policy existed, and Sam was a bot" \
  "Cursor: bot tự bịa chính sách"
check_reader "https://arstechnica.com/ai/2025/04/cursor-ai-support-bot-invents-fake-policy-and-triggers-user-uproar" \
  "Air Canada was ordered to honor a refund policy invented by its own chatbot" \
  "Air Canada: buộc giữ lời chatbot"
check "https://anthropic.com/research/project-vend-1" \
  "was cajoled via Slack messages into providing numerous discount codes" \
  "Project Vend: bot bị nói khéo đưa mã giảm giá"
check "https://anthropic.com/research/project-vend-2" \
  "we rediscovered that bureaucracy" \
  "Project Vend: thủ tục có lý do tồn tại"
check "https://anthropic.com/research/project-vend-2" \
  "the same underlying model" \
  "Project Vend: bot CEO cùng mô hình"
check_reader "https://www.anthropic.com/research/agents-judgment-calls" \
  "lean 86% of the time" \
  "Anthropic: nghe theo agent 86% số lần"
check "https://arxiv.org/abs/2601.15153" \
  "206% improvement in output quality" \
  "arXiv: chất lượng tăng 206%"

echo "---"
echo "Đạt: $PASS. Chưa đạt: $FAIL."
[ "$FAIL" -eq 0 ]
