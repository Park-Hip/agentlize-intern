#!/usr/bin/env bash
# Kiểm các điểm đối chiếu từ tài liệu công khai, không cần tài khoản.
# Cách chạy: bash archive/write-safety/checks/enterprise-bot-integration.sh

set -u
failures=0

check() {
  local url=$1 body marker
  shift
  if ! body=$(curl -fsSL --max-time 25 "$url"); then
    printf 'BLOCKED | %s\n' "$url"
    failures=$((failures + 1))
    return
  fi
  body=$(printf '%s' "$body" | sed -e 's/<[^>]*>//g' | tr -s ' \r\n\t' ' ')
  for marker in "$@"; do
    if [[ $body == *"$marker"* ]]; then
      printf 'PASS    | %s\n' "$marker"
    else
      printf 'MISS    | %s | %s\n' "$marker" "$url"
      failures=$((failures + 1))
    fi
  done
}

check 'https://mausbot.com/pricing' 'Business self-hosted' 'Admin console: people, activity and usage' 'AI model usage isn'
check 'https://mausbot.com/enterprise' 'Coming soon' 'A chat panel you embed in your app'
check 'https://docs.openmausbot.com/docs/self-hosting/deploy-vps' 'custom MCP servers' 'an emailed code'
check 'https://docs.openmausbot.com/docs/connected-apps' 'Composio'
check 'https://raw.githubusercontent.com/milind-soni/OpenMausBot/main/docs/approval-levels.md' \
  'Every bot and conversation starts at **Full access**' 'On a hosted company workspace the default stays Ask'
check 'https://x.ai/news/grok-bot-1-0' 'Team Bots are available on Team and Enterprise plans'
check 'https://docs.x.ai/grok-bot/teams-and-enterprises' \
  'SCIM 2.0' 'all of that user' 'Allow Shared Logins' 'Enforce Auto-review' \
  'Apply to MCP servers' 'Action Recording' 'Data Retention'
check 'https://docs.x.ai/grok-bot/private-networks' 'Team Setup Scripts'
check 'https://docs.x.ai/grok-bot/security-faq' 'can a Bot still reach that service in the browser'
check 'https://docs.openclaw.ai/gateway/security/trust-model' 'run separate gateways'
check 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/security-and-governance' 'Data policy controls'
check 'https://www.microsoft.com/en/customers/story/27675-servicenow-microsoft-copilot-studio?icid=customer-story' \
  'Center of Excellence using the Power Platform'

if (( failures > 0 )); then
  exit 1
fi
