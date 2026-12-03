#!/usr/bin/env bash
# Kiểm chéo nguồn cho rd/design/packaging-framework.md (khung đóng gói tri thức của người giỏi thành bot).
# Mỗi dòng kiểm một câu trích: mở URL, bỏ thẻ HTML, gộp khoảng trắng, so khớp nguyên văn.
# Cách chạy: bash rd/checks/packaging-framework.sh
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

FP="https://raw.githubusercontent.com/Park-Hip/fanplay-studio"

check "https://global.toyota/en/company/vision-and-philosophy/production-system/" \
  "rather than starting with a machine from the beginning, you must first try doing it thoroughly by hand" \
  "Toyota: làm kỹ bằng tay trước khi dùng máy"
check "https://blog.danslimmon.com/2019/07/15/do-nothing-scripting-the-key-to-gradual-automation/" \
  "It feeds the user a step at a time and waits for them to complete each step manually." \
  "Slimmon: kịch bản không làm gì"
check "$FP/luat-viet-truoc/docs/factory/luat-viet-truoc.md" \
  "Chúng là giả thuyết về cách làm, chưa phải tri thức rút ra từ việc thật." \
  "Fanplay: luật viết trước là giả thuyết"
check "$FP/luat-viet-truoc/docs/factory/luat-viet-truoc.md" \
  "| **Tổng** | **100** | **12** | **12** | **76** |" \
  "Fanplay: 100 luật, 76 lời dặn"
check "$FP/luat-viet-truoc/docs/factory/luat-viet-truoc.md" \
  "Mọi luật về việc không đảo ngược được (A5, CH10, CH12, BU15, RV13, PG1) đều thuộc nhóm đó" \
  "Fanplay: sáu luật không đảo ngược là lời dặn"
check "$FP/main/docs/factory/van-hanh.md" \
  "chứng minh từng \"lần tuyển\" bằng một việc thật trước khi thêm bot" \
  "Fanplay: tuyển bot sau một việc thật"
check "$FP/main/docs/factory/van-hanh.md" \
  "Builder và Reviewer chuyển **Auto** trong worktree của mình" \
  "Fanplay: lộ trình tuần 2 chuyển Auto"
check "$FP/main/docs/factory/van-hanh.md" \
  "Hai Builder chạy song song hai game." \
  "Fanplay: lộ trình tuần 3 chạy song song"
check "$FP/main/docs/factory/van-hanh.md" \
  "Chỉ đi tiếp sang tuần sau khi tuần hiện tại không có lỗi nào lọt qua Reviewer" \
  "Fanplay: điều kiện qua tuần"
check "$FP/main/docs/nghien-cuu/factory-tu-dong/01-thang-tu-dong.md" \
  "Lên L2 khi [ĐX]: 3 game liên tiếp" \
  "Fanplay: lên L2 cần 3 game"
check "$FP/main/docs/nghien-cuu/factory-tu-dong/01-thang-tu-dong.md" \
  "Lùi về L0 cho bước nào có lỗi lọt" \
  "Fanplay: lùi theo từng bước ở L1"
check "$FP/main/docs/nghien-cuu/factory-tu-dong/README.md" \
  "chưa dựng bot tự chạy" \
  "Fanplay: nghiên cứu khuyên chưa dựng bot"
check "$FP/main/docs/nghien-cuu/factory-tu-dong/README.md" \
  "MausBot, GitHub Actions và Temporal chỉ cần khi lên L2 trở đi." \
  "Fanplay: MausBot chỉ cần từ L2"
check "$FP/main/bots/builder.md" \
  "**Approval:** Ask trong tuần đầu, sau đó Auto trong worktree" \
  "Fanplay: charter Builder ghi cứng theo tuần"

echo "---"
echo "Đạt: $PASS. Chưa đạt: $FAIL."
[ "$FAIL" -eq 0 ]
