#!/usr/bin/env bash
# Kiểm chéo nguồn cho rd/design/game-compensation-case.md (ca tham chiếu bồi thường người chơi sau sự cố).
# Mỗi dòng kiểm một câu trích: mở URL, bỏ thẻ HTML, gộp khoảng trắng, so khớp nguyên văn.
# Cách chạy: bash rd/checks/game-compensation-case.sh
# Ngày chạy đầu: 2026-12-03.

set -u
PASS=0
FAIL=0

norm() { sed -e 's/<[^>]*>//g' -e 's/&nbsp;/ /g' -e "s/&#39;/'/g" -e 's/&#x27;/'"'"'/g' | tr -s ' \n\t' ' '; }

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

check "https://grep.ai/case-studies/shopmonkey" \
  "Research jobs in first 30 days" \
  "GREP AI: khuôn case study Shopmonkey"
check "https://nghichthuyhan.vnggames.com/tin-tuc/inform/thong-bao-khac-phuc-su-co-gan-day.html" \
  "rà soát và đền bù Mã May Mắn" \
  "VNG: rà soát và đền bù"
check "https://developers.hiveplatform.ai/en/latest/operation/billing/hiveitem" \
  "you can upload up to 100,000 requests" \
  "Hive: phát hàng loạt 100.000"
check "https://instadesk.com/blog/instadesk-agent-assistant-service" \
  "Agents occasionally give incorrect compensation promises" \
  "Instadesk: hứa bồi thường sai"
check "https://instadesk.com/blog/instadesk-agent-assistant-service" \
  "Improper compensation promise incidents fall by over 82%" \
  "Instadesk: giảm hơn 82%"
check "https://biz.chosun.com/en/en-it/2025/07/10/HDJB6BBXTREM5PSMUB6MP5SPFA" \
  "had sold a total of 16 of them for approximately 5 million won" \
  "Netmarble: 16 món, 5 triệu won"
check "https://austa.ai/articles/refund-tool-hijack-game-support" \
  "issue small comp for crashed sessions, lost servers, missed events" \
  "Austa: cấp 1 cần phát bồi thường nhỏ"
check "https://austa.ai/articles/refund-tool-hijack-game-support" \
  "Hard caps outside the LLM" \
  "Austa: hạn mức cứng ngoài mô hình"
check "https://eesel.ai/blog/ai-for-gaming-customer-support" \
  "flag refunds and account changes for a person straight away" \
  "eesel: chuyển hoàn tiền cho người"
check "https://eesel.ai/blog/ai-for-gaming-customer-support" \
  "write 432 drafts" \
  "eesel: 432 bản nháp"
check "https://getmacha.com/blog/helpshift-complete-guide" \
  "handles 70%+ of conversations autonomously" \
  "Macha: Helpshift tự xử lý trên 70%"
check "https://helpshift.com/blog/care-ai" \
  "checks the entitlement data, identifies the cause, and grants the items directly" \
  "Helpshift: tự phát đồ thiếu"
check "https://helpshift.com/customers/atlas-reality" \
  "CSAT (3.5 to 4.4)" \
  "Atlas Reality: điểm hài lòng 3,5 lên 4,4"
check "https://helpshift.com/customers/atlas-reality" \
  "AI Resolution Rate" \
  "Atlas Reality: tỉ lệ AI tự giải quyết"
check "https://helpshift.com/customers/atlas-reality"   "independently configured and deployed Care AI in under two weeks"   "Atlas Reality: tự dựng dưới hai tuần"
check "https://eesel.ai/blog/ai-for-gaming-customer-support"   "read about 1,200 tickets and conversations in a month"   "eesel: khoảng 1.200 phiếu một tháng"
check "https://helpshift.com/blog/automation-in-free-to-play-games" \
  "average resolution times drop by up to 89%" \
  "Helpshift: thời gian giải quyết giảm tới 89%"

echo
echo "Kết quả: $PASS đạt, $FAIL chưa đạt."
[ "$FAIL" -eq 0 ]
