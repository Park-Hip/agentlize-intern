#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
python - "$@" <<'PY'
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import unicodedata

sys.stdout.reconfigure(encoding="utf-8")
document = Path(sys.argv[1] if len(sys.argv) > 1 else "rd/research/bot-creation-flow.md").read_text(encoding="utf-8")
source_section = document.split("## Nguồn và đoạn đối chiếu", 1)[1]
checks = re.findall(r"\| \[([^\]]+)\]\((https://[^)]+)\) \| [^|]+ \| `([^`]+)` \|", source_section)
cli = shutil.which("tinyfish.cmd" if os.name == "nt" else "tinyfish")
if not cli or not checks:
    sys.exit("TinyFish CLI or source checks are unavailable")

def normalize(text):
    return " ".join(unicodedata.normalize("NFC", text).split())

failures = 0
for offset in range(0, len(checks), 6):
    batch = checks[offset:offset + 6]
    try:
        result = subprocess.run(
            [cli, "fetch", "content", "get", *[url for _, url, _ in batch]],
            capture_output=True, text=True, encoding="utf-8", timeout=120,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        print(f"BLOCKED | TinyFish fetch | {type(exc).__name__}")
        failures += len(batch)
        continue
    if result.returncode:
        print(f"BLOCKED | TinyFish fetch | exit {result.returncode}")
        try:
            failure = json.loads(result.stdout)
            print(f"TinyFish error code: {failure.get('code', 'unknown')}")
        except json.JSONDecodeError:
            print("TinyFish process failed before returning API JSON")
        failures += len(batch)
        continue
    try:
        response = json.loads(result.stdout)
    except json.JSONDecodeError:
        print("BLOCKED | TinyFish returned invalid JSON")
        failures += len(batch)
        continue
    pages = {page["url"]: page for page in response.get("results", [])}
    for error in response.get("errors", []):
        print(f"FETCH ERROR | {error.get('url', 'unknown URL')}")
        failures += 1
    for name, url, quote in batch:
        page = pages.get(url)
        if not page or not page.get("text"):
            print(f"BLOCKED | {name} | {url}")
            failures += 1
        elif page.get("final_url", url) != url:
            print(f"REDIRECT | {name} | {page.get('final_url')}")
            failures += 1
        elif normalize(quote) not in normalize(page["text"]):
            print(f"MISS | {name} | {url}")
            failures += 1
        else:
            print(f"PASS | {name}")
print(f"{len(checks)} source checks; {failures} problem(s)")
sys.exit(1 if failures else 0)
PY
