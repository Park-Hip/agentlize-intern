#!/usr/bin/env bash
# Kiểm chéo nguồn cho rd/research/bot-building-practices.md (cách các nền tảng khuyên tạo bot giữ một việc).
# Mỗi dòng kiểm một câu trích: mở URL, bỏ thẻ HTML, gộp khoảng trắng, so khớp nguyên văn.
# Cách chạy: bash rd/checks/bot-building-practices.sh
# Ngày chạy đầu: 2026-12-03.
# Dòng BROWSER: grok.com/guides chặn curl; câu trích đã kiểm bằng trình duyệt thật (TinyFish) ngày 2026-12-03, mở link để kiểm lại.

set -u
PASS=0
FAIL=0

norm() { sed -e 's/<[^>]*>//g' -e 's/&nbsp;/ /g' -e "s/&#39;/'/g" -e 's/&#x27;/'"'"'/g' | tr -s ' \n\t' ' '; }

walled() { # $1 url, $2 câu trích, $3 nhãn nguồn: trang chặn curl bằng trang thử thách, chỉ kiểm được bằng trình duyệt thật
  printf 'BROWSER | %-46s | %s | "%s"
' "$3" "$1" "$2"
}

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

G=https://docs.grok.com/grok-bot
M=https://docs.openmausbot.com/docs
RAW=https://raw.githubusercontent.com/milind-soni/OpenMausBot/main/docs

check "$G/how-grok-bot-works" "Most Bots work best with one clear job" "Grok Bot: một bot một việc"
check "$G/how-grok-bot-works" "Give work its own Bot when it has its own sources" "Grok Bot: tách bot khi có nguồn, lịch, duyệt riêng"
walled "https://grok.com/guides/bot/grok-bot-for-admins" "A different schedule or output format alone doesn't justify another Bot." "Grok Bot admin: lịch khác chưa đủ tách bot"
check "$G/create-a-team-bot" "A sentence is enough." "Grok Bot: một câu mô tả việc là đủ để bắt đầu"
check "$G/skills-routines-and-automations" "The learned skill is a draft." "Grok Bot: skill học từ làm mẫu là bản nháp"
check "$G/bots" "Memory is not a source of truth" "Grok Bot: bộ nhớ không phải nguồn sự thật"
check "$G/skills-routines-and-automations" "Private skills are one library shared by all your Bots." "Grok Bot: thư viện skill chung"
check "$G/skills-routines-and-automations" "A test run performs real work." "Grok Bot: chạy thử là làm thật"
check "$G/how-grok-bot-works" "Describe an action in plain words" "Grok Bot: luật hỏi trước bằng lời thường"
check "$G/how-grok-bot-works" "rules on anything you can't undo" "Grok Bot: hỏi trước việc không đảo ngược"
check "$G/how-grok-bot-works" "has no account or credentials of its own" "Grok Bot: bot không có tài khoản riêng"
check "$G/vault" "you can't limit an item to one Bot" "Grok Bot: kho mật khẩu không giới hạn theo bot"
walled "https://grok.com/guides/bot/grok-bot-for-marketing" "Add Project Manager after the handoffs hurt, not before." "Grok Bot marketing: thêm điều phối khi bàn giao đã đau"
walled "https://grok.com/guides/bot/grok-bot-for-engineering" "No long prompts. Just chat." "Grok Bot engineering: không prompt dài"
check "$M/features/bots-and-tasks" "Create separate bots when the role or access should differ." "MausBot: tách bot khi vai hoặc quyền khác"
check "$M/features/skills" "Skills are instructions, not permissions." "MausBot: skill không phải quyền"
check "$M/connected-apps/multiple-accounts" "a grant covers every account of that service on the installation" "MausBot: quyền công cụ phủ mọi tài khoản"
check "$RAW/approval-levels.md" "Every bot and conversation starts at" "MausBot: mặc định toàn quyền"
check "$RAW/org-library.md" "An update never raises approval, switches a routine on, or adds a" "MausBot: cập nhật gói không nâng quyền"
check "$RAW/team-sharing.md" "Routines always arrive paused" "MausBot: mẫu chia sẻ đến với lịch chạy tạm dừng"
check "https://mausbot.com/blog/meet-mausbot" "give your first bot one small job" "MausBot: bot đầu tiên một việc nhỏ"
check "https://openmausbot.com/blog/grok-bot-vs-openmausbot" "it does not learn by watching you" "MausBot: không học bằng xem làm mẫu"
check "$M/getting-started/first-bot" "Do not change files yet." "MausBot: chẩn đoán trước khi sửa"
check "https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/autonomous-agents" "Test thoroughly and roll out gradually" "Copilot Studio: thử kỹ, mở dần"
check "https://docs.lindy.ai/teammate/teach-a-task" "Show a complete example." "Lindy: làm mẫu trọn một ca"
check "https://docs.lindy.ai/teammate/routines" "dry-run it twice" "Lindy: chạy khô hai lần"
check "https://docs.dust.tt/docs/user-documentation/agents/skills/skills-overview" "Skills keep a version history." "Dust: skill có lịch sử phiên bản"
check "https://docs.glean.com/agents/agent-development-lifecycle/test-and-launch-your-agent" "Golden set testing is complete and passed." "Glean: bộ ca chuẩn phải qua"
check "https://docs.glean.com/agents/overview/when-to-use-an-agent" "Start with a narrow outcome." "Glean: bắt đầu từ kết quả hẹp"
check "https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices" "under 500 lines" "Anthropic: SKILL.md dưới 500 dòng"
check "https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices" "Set appropriate degrees of freedom" "Anthropic: độ tự do vừa phải"

check "$G/skills-routines-and-automations" "records visible computer interaction for up to ten minutes" "Grok Bot: ghi làm mẫu tối đa mười phút"
check "$M/features/skills" "turn the current conversation into a skill" "MausBot: /learn biến cuộc chat thành skill"
check "$M/getting-started/first-bot" "lets you describe the job in one sentence" "MausBot: Set me up tả việc bằng một câu"
check "https://docs.lindy.ai/integrations/overview" "Asks in Slack before writing" "Lindy: hỏi trước khi ghi"
check "https://relevanceai.com/docs/build/agents/build-your-agent/tools" "Let Agent Decide" "Relevance AI: duyệt theo công cụ"
check "https://dust.tt/blog/the-continuous-improvement-loop" "agent should have a named person responsible for it" "Dust: mỗi agent một người chịu trách nhiệm"
check "https://dust.tt/blog/the-continuous-improvement-loop" "just stop using the agent" "Dust: người dùng bỏ đi không báo"
check "https://dust.tt/blog/how-to-write-ai-agent-instructions" "If your instructions exceed 1,000 words" "Dust: hướng dẫn quá 1.000 từ"
check "https://docs.glean.com/agents/agent-development-lifecycle/evaluate-agent-quality" "a curated collection of representative prompts paired with their ideal outcomes" "Glean: bộ ca chuẩn"
check "https://docs.glean.com/agents/agent-development-lifecycle/evaluate-agent-quality" "Permission testing is mandatory for any agent shared beyond a personal scope" "Glean: kiểm quyền bắt buộc"
check "https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/agent-design-canvas-framework" "Ownership differs across teams" "Copilot Studio: tách khi người chủ khác"
check "https://www.intercom.com/help/en/articles/10521711-batch-test-fin-ai-agent" "automatically generate up to 50 questions based on your most recent customer conversations" "Intercom: ca thử sinh từ hội thoại gần đây"
check "https://decagon.ai/blog/decagon-simulations" "Upload historical transcripts from conversations where AI or human agents struggled and turn them into grounded test cases" "Decagon: ca thử từ hội thoại cũ"
check "https://sierra.ai/blog/simulations-the-secret-behind-every-great-agent" "Historical coaching transcripts" "Sierra: ca thử từ lịch sử hướng dẫn"
check "https://support.freshdesk.com/support/solutions/articles/50000014350-deploy-email-ai-agent-in-shadow-mode" "adds the generated response as a private note for agents to review" "Freshdesk: chạy bóng thành ghi chú nội bộ"
check "https://support.zendesk.com/hc/en-us/articles/9462994470810-Testing-an-AI-agent-before-publishing-it-for-customers-Legacy" "When testing your AI agent, real tickets are created" "Zendesk: chạy thử tạo phiếu thật"

echo
echo "Kết quả: $PASS đạt, $FAIL chưa đạt."
[ "$FAIL" -eq 0 ]
