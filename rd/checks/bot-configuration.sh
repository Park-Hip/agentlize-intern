#!/usr/bin/env bash
set -euo pipefail
python - <<'PY'
import urllib.request
page = urllib.request.urlopen('https://agentskills.io/specification', timeout=30).read().decode()
for term in ('SKILL.md', 'YAML', 'description', 'metadata', 'allowed-tools', 'Experimental'):
    assert term in page, f'Missing specification term: {term}'
print('PASS: Agent Skills format and optional experimental tool declaration')
PY
