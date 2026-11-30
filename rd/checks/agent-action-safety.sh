#!/usr/bin/env bash
# Kiểm chéo nguồn cho rd/research/agent-action-safety.md (AI làm thay người trong phần mềm khác).
# Mỗi dòng kiểm một câu trích: mở URL, bỏ thẻ HTML, gộp khoảng trắng, so khớp nguyên văn.
# Cách chạy: bash rd/checks/agent-action-safety.sh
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

check "https://docs.dust.tt/docs/user-documentation/admins/tools-management/personal-vs-shared-credentials" \
  "You want user actions to be attributed to the correct person" \
  "Dust: đăng nhập riêng để ghi đúng tên"
check "https://modelcontextprotocol.io/extensions/auth/enterprise-managed-authorization" \
  "Enterprise-Managed Authorization" \
  "MCP: phần mở rộng quản quyền doanh nghiệp"
check "https://docs.glean.com/administration/platform/mcp/elicitations" \
  "posting in a company-wide channel are the same" \
  "Glean: duyệt phải xem tham số"
check "https://www.helpnetsecurity.com/2026/08/10/anthropic-claude-code-auto-mode/" \
  "approve 97% of permission prompts" \
  "Anthropic: 97% lời hỏi được đồng ý"
check "https://raw.githubusercontent.com/devsecopsmaturitymodel/DevSecOps-MaturityModel-data/main/src/assets/YAML/default/AgenticAI/Isolation.yaml" \
  "high-risk ones by two independent people" \
  "OWASP: hai người duyệt việc rủi ro cao"
check "https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2026-133462" \
  "to use the MCP credentials of the user who runs it" \
  "NVD: CVE-2026-133462"
check "https://learn.microsoft.com/en-us/microsoft-copilot-studio/configure-sharing-agents-embedded-maker-credentials" \
  "might cause an action to run with the maker" \
  "Microsoft: agent chia sẻ chạy bằng quyền người tạo"

echo
echo "Kết quả: $PASS đạt, $FAIL chưa đạt."
[ "$FAIL" -eq 0 ]
