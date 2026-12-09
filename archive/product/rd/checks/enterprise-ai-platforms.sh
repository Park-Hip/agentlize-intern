#!/usr/bin/env bash
# Kiểm chéo nguồn cho rd/research/enterprise-ai-platforms.md (nền tảng AI cho doanh nghiệp làm được gì và còn hở ở đâu).
# Mỗi dòng kiểm một câu trích: mở URL, bỏ thẻ HTML, gộp khoảng trắng, so khớp nguyên văn.
# Cách chạy: bash rd/checks/enterprise-ai-platforms.sh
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

check "https://docs.glean.com/security/security-principles" \
  "Agents execute with the identity and permissions of the signed-in user who triggered the run" \
  "Glean: agent chạy bằng quyền người kích hoạt"
check "https://docs.glean.com/security/security-principles" \
  "Run without user confirmation" \
  "Glean: tắt bước hỏi cho từng thao tác"
check "https://support.claude.com/en/articles/13119606-provision-and-manage-skills-for-your-organization" \
  "every later version goes through the same review" \
  "Claude: duyệt từng phiên bản skill"
check "https://docs.dust.tt/docs/user-documentation/admins/tools-management/personal-vs-shared-credentials" \
  "You want user actions to be attributed to the correct person" \
  "Dust: đăng nhập riêng để ghi đúng tên"
check "https://openai.com/index/chatgpt-enterprise-spend-controls" \
  "configure limits for specific groups, and create individual overrides" \
  "OpenAI: hạn mức theo nhóm và theo người"
check "https://learn.microsoft.com/en-us/microsoft-copilot-studio/configure-sharing-agents-embedded-maker-credentials" \
  "might cause an action to run with the maker" \
  "Microsoft: agent chia sẻ chạy bằng quyền người tạo"
check "https://learn.microsoft.com/en-us/microsoft-copilot-studio/configure-sharing-agents-embedded-maker-credentials" \
  "block an agent while the agent is running" \
  "Microsoft: không chặn lúc agent chạy"
check "https://docs.langdock.com/en/admin/manage-integrations/manage-action-access" \
  "stays off until you turn it on in" \
  "Langdock: công tắc mặc định tắt"
check "https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133462" \
  "to use the MCP credentials of the user who runs it" \
  "NVD: CVE-2026-133462"
check "https://learn.microsoft.com/en-us/microsoft-copilot-studio/flows-advanced-approvals" \
  "Multistage approvals are available exclusively in agent flows" \
  "Microsoft: duyệt nhiều bước chỉ trong luồng cố định"
check "https://raw.githubusercontent.com/devsecopsmaturitymodel/DevSecOps-MaturityModel-data/main/src/assets/YAML/default/AgenticAI/Isolation.yaml" \
  "high-risk ones by two independent people" \
  "OWASP: hai người duyệt việc rủi ro cao"
check "https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise" \
  "extends access beyond the Skill itself" \
  "Anthropic: skill gọi MCP là rủi ro cao"

echo
echo "Kết quả: $PASS đạt, $FAIL chưa đạt."
[ "$FAIL" -eq 0 ]
