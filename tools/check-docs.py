#!/usr/bin/env python3
"""Check Markdown docs: relative links resolve, no em dash, file names follow the convention, the R&D loop rules of rd/README.md hold,
and no link points to a file git ignores.

Run from anywhere: python tools/check-docs.py
Exit code 1 when any problem is found.
"""
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", ".claude", ".lavish", "scratch", "dist", "node_modules", "__pycache__"}
LINK = re.compile(r"(?<!\!)\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
NAME_OK = re.compile(r"^(?:\d{4}-\d{2}-\d{2}-)?[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+$")
RESULTS_DIR = ROOT / "archive" / "product" / "rd" / "evaluation" / "results"
RESULTS_NAME_OK = re.compile(
    r"^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*-[0-9a-f]{7}(?:\.json|\.samples\.ndjson\.gz)$"
)
NAME_EXEMPT = {"README.md", "AGENTS.md", "CLAUDE.md", "CHANGELOG.md", "SKILL.md", "pull_request_template.md"}  # last two: names fixed by Agent Skills / GitHub
NAME_EXEMPT_DIRS = {"program"}  # original program documents keep their official names
EM_DASH = "—"
META_LINE = re.compile(r"^Ngày: \d{4}-\d{2}-\d{2}\. Trạng thái: \S")
META_FORBIDDEN = re.compile(
    r"^(?:[-*>]\s*)?(?:\*\*)?"
    r"(?:Owner|Mentor|Revision|Phiên bản|Người phụ trách|Chủ sở hữu|Ngày cập nhật|Ngày kiểm tra|Ngày nghiên cứu|Ngày đọc ảnh)"
    r"(?:\*\*)?\s*:"
)
META_WINDOW = 20  # the metadata line lives in this many first lines, under the title
RD = ROOT / "rd"
QUESTION_CODE = re.compile(r"\bQ-(\d{2})\b")
DECISIONS = RD / "decisions"
ADR_CODE = re.compile(r"\bADR-(\d{4})\b")
ADR_NAME = re.compile(r"^adr-(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$")
ADR_LINK = re.compile(r"\]\((?:\.\./)*(?:decisions/)?adr-\d{4}-[a-z0-9-]+\.md(?:#[^)\s]*)?\)")
ADR_ROW = re.compile(r"^\|\s*\[ADR-(\d{4})\]\(([^)\s]+)\)\s*\|[^|]*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$")
ADR_STATE = re.compile(r"^Ngày: \S+ Trạng thái: (đề xuất|đã chấp nhận|bị thay)\b(.*)$")
ADR_SECTIONS = ("Đọc nhanh", "Bối cảnh", "Căn cứ", "Phương án đã xét", "Quyết định", "Hệ quả", "Xem lại khi")
ADR_HEAD = re.compile(r"^## (?:\d+\. )?(.+?)\s*$")
GROUND_ROW = re.compile(r"^\|\s*C(\d+)\s*\|[^|]*\|([^|]*)\|\s*([^|]+?)\s*\|$")
GROUND_CODE = re.compile(r"\bC(\d+)\b")
OPTION_ROW = re.compile(r"^\|\s*[A-Z]\.[^|]*\|([^|]*)\|([^|]*)\|\s*([^|]+?)\s*\|$")
STRENGTH = {"thấp": 0, "vừa": 1, "cao": 2, "ràng buộc": 3}
REASONING = "Suy luận của ta"
CONSTRAINT = "Ràng buộc:"
FINDING_LINK = re.compile(
    r"\]\(((?:\.\./)*(?:case-studies/[a-z0-9-]+\.md#f\d+"
    r"|versions/v\d+\.\d+/experiments/[a-z0-9-]+\.md#thẻ-học"
    r"|raw/[a-z0-9-]+\.md#[^)\s]+))\)"
)
FINDING_HEAD = re.compile(r"^###\s+(F\d+)\s*$")
SECTION_HEAD = re.compile(r"^#{1,3}\s")
MIN_FINDINGS_PER_INSIGHT = 2
FROZEN = re.compile(r"^Ngày: \S+ Trạng thái: đóng băng\b")
SPIKE_HOURS = re.compile(r"\b\d+ giờ\b")
SPIKE_LINES = (
    ("Câu hỏi:", QUESTION_CODE, "'Câu hỏi: Q-NN (tên ngắn) <câu hỏi của lượt>'"),
    ("Quyết định mở khóa:", ADR_LINK, "'Quyết định mở khóa: [ADR-NNNN](../decisions/adr-nnnn-<slug>.md)'"),
    ("Hạn giờ:", SPIKE_HOURS, "'Hạn giờ: <N> giờ'"),
    ("Điều kiện dừng:", re.compile(r"\S"), "'Điều kiện dừng: <khi nào câu trả lời đủ để quyết>'"),
)
INSIGHT_CODE = re.compile(r"\bN-(\d{2})\b")
INSIGHT_HEAD = re.compile(r"^### N-(\d{2})$")
INSIGHT_ROW = re.compile(r"^\|\s*\[N-(\d{2})\]\(#n-(\d{2})\)\s*\|[^|]*\|[^|]*\|\s*([^|]+?)\s*\|\s*([^|]*?)\s*\|$")
CONFIDENCE = re.compile(r"^Độ tin: (cao|vừa|thấp)\b")
LEARNING_LINK = re.compile(r"\]\((?:\.\./)*versions/v\d+\.\d+/experiments/[a-z0-9-]+\.md#thẻ-học\)")
REVIEW_SECTIONS = ("Đọc nhanh", "Quyết định đã đổi", "Đã làm và đã đo", "Chuyển sang vòng sau", "Sửa vòng R&D")
TEST_CARD = ("Ta tin rằng:", "Ta kiểm bằng:", "Ta đo:", "Đúng nếu:")
LEARNING_CARD = ("Ta đã thấy:", "Ta học được:", "Vì vậy ta sẽ:")
ENTRY_FILES = ("questions.md", "decisions/README.md", "versions/*/plan.md")
MAX_ENTRY_LINES = 150


def candidates():
    """Tracked files plus new files git would add; git-ignored runtime files never count."""
    try:
        out = subprocess.run(
            ["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
            cwd=ROOT, capture_output=True, check=True,
        ).stdout.decode("utf-8")
        return [ROOT / name for name in out.split("\0") if name]
    except (OSError, subprocess.CalledProcessError):
        return list(ROOT.rglob("*"))


def files():
    for p in sorted(set(candidates())):
        if p.is_file() and not (set(p.relative_to(ROOT).parts) & SKIP_DIRS):
            yield p


def slug(heading: str) -> str:
    s = heading.strip().lower()
    s = re.sub(r"[^\w\s-]", "", s)
    return re.sub(r"\s", "-", s)


def anchors(path: Path) -> set:
    out = set()
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r"#{1,6}\s+(.*)", line)
        if m:
            out.add(slug(m.group(1)))
    return out


def prose_lines(text: str):
    """Yield (line number, line) outside fenced code blocks."""
    in_code = False
    for n, line in enumerate(text.splitlines(), 1):
        if line.lstrip().startswith("```"):
            in_code = not in_code
            continue
        if not in_code:
            yield n, line


def check_findings(path: Path) -> list:
    """Every '### FN' finding links to its evidence and keeps a number unique in its file."""
    problems, seen = [], set()
    rel = path.relative_to(ROOT).as_posix()
    current, start, linked = None, 0, False
    for n, line in list(prose_lines(path.read_text(encoding="utf-8"))) + [(0, "# ")]:
        if SECTION_HEAD.match(line):
            if current and not linked:
                problems.append(f"{rel}:{start}: finding {current} needs a link to its evidence")
            m = FINDING_HEAD.match(line)
            current, start, linked = (m.group(1) if m else None), n, False
            if current in seen:
                problems.append(f"{rel}:{n}: finding {current} is numbered twice in this file")
            if current:
                seen.add(current)
        elif current and LINK.findall(line):
            linked = True
    return problems


_SOURCE_SECTIONS = {}


def source_sections(path: Path) -> set:
    """Anchors of the sections of a raw file that quote a source, i.e. have a 'Nguồn:' line."""
    if path not in _SOURCE_SECTIONS:
        found, current = set(), None
        for _, line in prose_lines(path.read_text(encoding="utf-8")):
            head = re.match(r"#{1,6}\s+(.*)", line)
            if head:
                current = slug(head.group(1))
            elif current and line.startswith("Nguồn:"):
                found.add(current)
        _SOURCE_SECTIONS[path] = found
    return _SOURCE_SECTIONS[path]


def evidence_strength(target: str, insights: dict):
    """The strongest confidence a link can back, or None when it does not point to evidence:
    an insight gives its own confidence, a learning card gives high, a single finding gives low."""
    m = re.search(r"(?:^|/)insights\.md#n-(\d{2})$", target)
    if m:
        return STRENGTH.get(insights.get(m.group(1)), 0) if m.group(1) in insights else None
    if re.search(r"(?:^|/)versions/v\d+\.\d+/experiments/[a-z0-9-]+\.md#thẻ-học$", target):
        return STRENGTH["cao"]
    if re.search(r"(?:^|/)case-studies/[a-z0-9-]+\.md#f\d+$", target):
        return STRENGTH["thấp"]
    m = re.search(r"(?:^|/)raw/([a-z0-9-]+\.md)#(.+)$", target)
    if m:
        raw = RD / "raw" / m.group(1)
        if not raw.is_file() or m.group(2) in source_sections(raw):
            return STRENGTH["thấp"]
    return None


def check_grounds(rel: str, sections: dict, insights: dict) -> tuple:
    """The evidence table of an ADR: every reason is evidence, a project constraint or our reasoning,
    with a confidence its evidence supports; every reason is used, and the chosen option, each rejected
    option and the conclusion name their reasons. Returns the problems, the weakest reason the
    conclusion rests on, and whether the conclusion rests on our reasoning."""
    problems, grounds, reasoning = [], {}, set()
    if "Căn cứ" not in sections:
        return problems, None, False
    for n, line in sections["Căn cứ"]:
        row = GROUND_ROW.match(line)
        if not row:
            continue
        code, evidence, level = row.group(1), row.group(2).strip(), row.group(3).strip().lower()
        if code in grounds:
            problems.append(f"{rel}:{n}: C{code} is used twice in the evidence table")
        grounds[code] = level
        if evidence.startswith(REASONING):
            reasoning.add(code)
            if level != "thấp":
                problems.append(f"{rel}:{n}: C{code} is our reasoning, so its confidence is 'Thấp'")
        elif evidence.startswith(CONSTRAINT):
            if not LINK.search(evidence):
                problems.append(f"{rel}:{n}: C{code} needs a link to the requirement after 'Ràng buộc:'")
            if level != "ràng buộc":
                problems.append(f"{rel}:{n}: C{code} is a constraint, so its confidence is 'Ràng buộc'")
        else:
            targets = LINK.findall(evidence)
            if not targets:
                problems.append(f"{rel}:{n}: C{code} needs evidence links, 'Ràng buộc: <link>' or 'Suy luận của ta'")
            ceiling = None
            for target in targets:
                strength = evidence_strength(target, insights)
                if strength is None:
                    problems.append(
                        f"{rel}:{n}: C{code} links {target}, which is not evidence; link an insight, a case finding, "
                        f"a raw section with a 'Nguồn:' line or a learning card"
                    )
                else:
                    ceiling = max(strength, ceiling or 0)
            if level not in ("cao", "vừa", "thấp"):
                problems.append(f"{rel}:{n}: C{code} confidence is 'Cao', 'Vừa' or 'Thấp'")
            elif ceiling is not None and STRENGTH[level] > ceiling:
                allowed = next(k for k, v in STRENGTH.items() if v == ceiling)
                problems.append(f"{rel}:{n}: C{code} says '{level}' but its evidence supports at most '{allowed}'")
    if not grounds:
        problems.append(f"{rel}: the '## Căn cứ' section needs a table row per reason: | C1 | <ý> | <bằng chứng> | <độ tin> |")
    cited = set()
    for name, rows in sections.items():
        if name == "Căn cứ":
            continue
        for n, line in rows:
            for code in GROUND_CODE.findall(line):
                cited.add(code)
                if code not in grounds:
                    problems.append(f"{rel}:{n}: C{code} is not in the evidence table")
    problems += [f"{rel}: C{code} is never used as a reason" for code in grounds if code not in cited]
    if not any(line.startswith("- Căn cứ:") for _, line in sections.get("Đọc nhanh", [])):
        problems.append(f"{rel}: 'Đọc nhanh' needs a line '- Căn cứ: <độ mạnh của các lý do>'")
    options = sections.get("Phương án đã xét", [])
    for n, line in options:
        option = OPTION_ROW.match(line)
        if not option:
            continue
        gains, losses, verdict = option.groups()
        if "Chọn" in verdict and not GROUND_CODE.search(gains):
            problems.append(f"{rel}:{n}: the chosen option names its reasons in 'Được', e.g. (C1)")
        if "Loại" in verdict and not GROUND_CODE.search(losses):
            problems.append(f"{rel}:{n}: a rejected option names the reason it lost in 'Mất', e.g. (C2)")
    conclusion = next((line for _, line in options if line.startswith("**Kết luận:**")), "")
    reasons = set(GROUND_CODE.findall(conclusion)) & set(grounds)
    if not reasons:
        problems.append(f"{rel}: needs a '**Kết luận:**' line naming the reasons it rests on, e.g. (C1, C2)")
    levels = [grounds[c] for c in reasons if grounds[c] in STRENGTH]
    weakest = min(levels, key=STRENGTH.get) if levels else None
    return problems, weakest, bool(reasons & reasoning)


def check_decisions(published: set, insights: dict) -> tuple:
    """Every ADR in rd/decisions/ is named and titled by its number, has the ADR sections and an evidence
    table, a known state and weakest reason that match the index in decisions/README.md, and a superseded
    ADR links its replacement."""
    problems, codes, rows = [], set(), {}
    index = DECISIONS / "README.md"
    if index.is_file():
        for n, line in prose_lines(index.read_text(encoding="utf-8")):
            row = ADR_ROW.match(line)
            if row:
                rows[row.group(1)] = (n, row.group(2), row.group(3).lower(), row.group(4).lower())
    for path in sorted(DECISIONS.glob("*.md")):
        if path.name == "README.md" or path.resolve() not in published:
            continue
        rel = path.relative_to(ROOT).as_posix()
        name = ADR_NAME.match(path.name)
        if not name:
            problems.append(f"{rel}: a decision file is named adr-NNNN-<slug>.md")
            continue
        code = name.group(1)
        codes.add(code)
        lines = path.read_text(encoding="utf-8").splitlines()
        if not lines or not lines[0].startswith(f"# ADR-{code}: "):
            problems.append(f"{rel}:1: title must start with '# ADR-{code}: '")
        state = next((m for m in (ADR_STATE.match(l) for l in lines[:META_WINDOW]) if m), None)
        if not state:
            problems.append(f"{rel}: status must start with 'đề xuất', 'đã chấp nhận' or 'bị thay'")
        elif state.group(1) == "bị thay" and not ADR_LINK.search(state.group(2)):
            problems.append(f"{rel}: a superseded ADR links the ADR that replaced it, e.g. 'bị thay bởi [ADR-0022](adr-0022-<slug>.md)'")
        sections, current = {}, None
        for n, line in prose_lines("\n".join(lines)):
            head = ADR_HEAD.match(line)
            if head:
                current = head.group(1)
                sections.setdefault(current, [])
            elif current:
                sections[current].append((n, line))
        problems += [f"{rel}: needs a '## {s}' section" for s in ADR_SECTIONS if s not in sections]
        found, weakest, on_reasoning = check_grounds(rel, sections, insights)
        problems += found
        if state and state.group(1) == "đã chấp nhận" and on_reasoning and "chưa đo" not in state.group(2):
            problems.append(f"{rel}: an accepted ADR whose conclusion rests on our reasoning says 'chưa đo' in its status")
        if code not in rows:
            problems.append(f"{rel}: has no row in rd/decisions/README.md")
        else:
            n, target, row_weakest, row_state = rows[code]
            if target != path.name:
                problems.append(f"rd/decisions/README.md:{n}: ADR-{code} links {target}, expected {path.name}")
            if weakest and row_weakest != weakest:
                problems.append(f"rd/decisions/README.md:{n}: ADR-{code} index says weakest '{row_weakest}' but its conclusion rests on '{weakest}'")
            if state and row_state != state.group(1):
                problems.append(f"rd/decisions/README.md:{n}: ADR-{code} index says '{row_state}' but the file says '{state.group(1)}'")
    for code, (n, _, _, _) in rows.items():
        if code not in codes:
            problems.append(f"rd/decisions/README.md:{n}: ADR-{code} has no file")
    archived = {m.group(1) for p in ROOT.glob("archive/**/adr-*.md") for m in [ADR_NAME.match(p.name)] if m}
    return problems, codes | archived


def check_spike(path: Path) -> list:
    """A research pass that is not frozen opens with its question, the decision it unlocks,
    its time box and its stop condition."""
    lines = path.read_text(encoding="utf-8").splitlines()
    if any(FROZEN.match(line) for line in lines[:META_WINDOW]):
        return []
    rel = path.relative_to(ROOT).as_posix()
    return [
        f"{rel}: a research pass needs {example}, or a frozen status"
        for prefix, pattern, example in SPIKE_LINES
        if not any(line.startswith(prefix) and pattern.search(line[len(prefix):]) for line in lines)
    ]


def check_case_study(path: Path) -> list:
    """A case study ends in findings: a '## Phát hiện' section with at least one '### FN'."""
    lines = [line for _, line in prose_lines(path.read_text(encoding="utf-8"))]
    rel = path.relative_to(ROOT).as_posix()
    problems = check_findings(path)
    if "## Phát hiện" not in lines:
        problems.append(f"{rel}: a case study needs a '## Phát hiện' section")
    elif not any(FINDING_HEAD.match(line) for line in lines[lines.index("## Phát hiện"):]):
        problems.append(f"{rel}: '## Phát hiện' needs at least one '### FN' finding")
    return problems


def check_review(path: Path) -> list:
    """A version review follows the template in rd/README.md."""
    lines = [line for _, line in prose_lines(path.read_text(encoding="utf-8"))]
    rel = path.relative_to(ROOT).as_posix()
    version = path.parent.name
    problems = []
    if not lines or lines[0] != f"# Tổng kết {version}":
        problems.append(f"{rel}:1: title must be '# Tổng kết {version}'")
    return problems + [f"{rel}: needs a '## {s}' section" for s in REVIEW_SECTIONS if f"## {s}" not in lines]


def check_insights(path: Path) -> tuple:
    """Every insight is a '### N-NN' section with at least two findings, a confidence (high only with
    a learning card of ours) and a 'Nên làm:' line; the index table lists each one with the same
    confidence and the same ADRs."""
    problems, rows, sections = [], {}, {}
    current = None
    for n, line in list(prose_lines(path.read_text(encoding="utf-8"))) + [(0, "## ")]:
        row = INSIGHT_ROW.match(line)
        if row:
            code, anchor, confidence, leads = row.groups()
            if code != anchor:
                problems.append(f"rd/insights.md:{n}: N-{code} links #n-{anchor}")
            if code in rows:
                problems.append(f"rd/insights.md:{n}: N-{code} has two rows")
            rows[code] = (n, confidence.lower(), set(ADR_CODE.findall(leads)))
            continue
        if line.startswith("#"):
            current = None
            if line.startswith("### "):
                head = INSIGHT_HEAD.match(line)
                if not head:
                    problems.append(f"rd/insights.md:{n}: an insight heading is '### N-NN'")
                elif head.group(1) in sections:
                    problems.append(f"rd/insights.md:{n}: N-{head.group(1)} is used twice")
                else:
                    current = head.group(1)
                    sections[current] = {"line": n, "cited": set(), "confidence": None, "learned": False, "acts": None}
            continue
        if current:
            s = sections[current]
            for target in FINDING_LINK.findall(line):
                if evidence_strength(target, {}) is not None:
                    s["cited"].add(target)
                elif line.startswith("- "):
                    problems.append(f"rd/insights.md:{n}: {target} is our own synthesis; a finding links a raw section with a 'Nguồn:' line")
            s["learned"] |= bool(LEARNING_LINK.search(line))
            if line.startswith("Độ tin:"):
                m = CONFIDENCE.match(line)
                s["confidence"] = m.group(1) if m else "?"
            if line.startswith("Nên làm:") and (ADR_LINK.search(line) or QUESTION_CODE.search(line)):
                s["acts"] = (s["acts"] or set()) | set(ADR_CODE.findall(line))
    for code, s in sections.items():
        where = f"rd/insights.md:{s['line']}: N-{code}"
        if len(s["cited"]) < MIN_FINDINGS_PER_INSIGHT:
            problems.append(
                f"{where} needs links to at least {MIN_FINDINGS_PER_INSIGHT} findings "
                f"(raw/<file>.md#<source section>, case-studies/<file>.md#fN or versions/vX.Y/experiments/<file>.md#thẻ-học), found {len(s['cited'])}"
            )
        if s["confidence"] is None or s["confidence"] == "?":
            problems.append(f"{where} needs a line 'Độ tin: <cao, vừa hoặc thấp>; <vì sao>.'")
        elif s["confidence"] == "cao" and not s["learned"]:
            problems.append(f"{where} has 'Độ tin: cao' but links no learning card (versions/vX.Y/experiments/<file>.md#thẻ-học)")
        if s["acts"] is None:
            problems.append(f"{where} needs a 'Nên làm:' line linking an ADR [ADR-NNNN](decisions/adr-nnnn-<slug>.md) or naming a question Q-NN")
        if code not in rows:
            problems.append(f"{where} has no row in the index table")
            continue
        n, confidence, leads = rows[code]
        if s["confidence"] not in (None, "?") and confidence != s["confidence"]:
            problems.append(f"rd/insights.md:{n}: N-{code} index says '{confidence}' but the section says '{s['confidence']}'")
        if s["acts"] is not None and leads != s["acts"]:
            problems.append(
                f"rd/insights.md:{n}: N-{code} index leads to {sorted(leads)} but 'Nên làm:' links {sorted(s['acts'])}"
            )
    for code, (n, _, _) in rows.items():
        if code not in sections:
            problems.append(f"rd/insights.md:{n}: N-{code} has no '### N-{code}' section")
    return problems, {code: s["confidence"] for code, s in sections.items()}


def check_experiment(path: Path) -> list:
    """An experiment states its test card before it runs; a learning card, once written, updates a decision."""
    text = path.read_text(encoding="utf-8")
    lines = [line for _, line in prose_lines(text)]
    rel = path.relative_to(ROOT).as_posix()
    problems = []
    if "## Thẻ thử" not in lines:
        problems.append(f"{rel}: an experiment needs a '## Thẻ thử' section")
    problems += [f"{rel}: test card needs a '{f}' line" for f in TEST_CARD if not any(l.startswith(f) for l in lines)]
    if "## Thẻ học" in lines:
        problems += [f"{rel}: learning card needs a '{f}' line" for f in LEARNING_CARD if not any(l.startswith(f) for l in lines)]
        if not any(l.startswith("Vì vậy ta sẽ:") and ADR_LINK.search(l) for l in lines):
            problems.append(f"{rel}: 'Vì vậy ta sẽ:' needs a link to an ADR in rd/decisions/")
    return problems


def check_rd_loop(published: set) -> list:
    """The R&D loop in rd/README.md: decisions are well-formed, research passes are spikes,
    experiments carry test and learning cards, case studies end in findings, reviews follow the template,
    insights match their index and point to a decision, ADR reasons trace to evidence, every Q, ADR and N code
    exists, and entry files stay short."""
    problems = []
    if not RD.is_dir():
        return problems
    def mine(pattern):
        return sorted(p for p in RD.glob(pattern) if p.name != "README.md" and p.resolve() in published)
    insights = RD / "insights.md"
    known_insights = {}
    if insights.is_file() and insights.resolve() in published:
        found, known_insights = check_insights(insights)
        problems += found
    found, known_decisions = check_decisions(published, known_insights)
    problems += found
    for path in mine("raw/*.md"):
        problems += check_spike(path)
    for path in mine("versions/*/experiments/*.md"):
        problems += check_experiment(path)
    for path in mine("versions/*/review.md"):
        problems += check_review(path)
    for path in mine("case-studies/*.md"):
        problems += check_case_study(path)
    questions = RD / "questions.md"
    known = set()
    if questions.is_file():
        known = {m.group(1) for _, line in prose_lines(questions.read_text(encoding="utf-8"))
                 if line.startswith("| Q-") for m in [QUESTION_CODE.search(line)] if m}
    for p in sorted(RD.rglob("*.md")):
        if p.resolve() not in published:
            continue
        rel = p.relative_to(ROOT).as_posix()
        for n, line in prose_lines(p.read_text(encoding="utf-8")):
            for code in QUESTION_CODE.findall(line):
                if code not in known:
                    problems.append(f"{rel}:{n}: Q-{code} has no row in rd/questions.md")
            for code in ADR_CODE.findall(line):
                if code not in known_decisions:
                    problems.append(f"{rel}:{n}: ADR-{code} has no file in rd/decisions/ or archive/")
            for code in INSIGHT_CODE.findall(line):
                if code not in known_insights:
                    problems.append(f"{rel}:{n}: N-{code} has no section in rd/insights.md")
    for pattern in ENTRY_FILES:
        for p in RD.glob(pattern):
            count = len(p.read_text(encoding="utf-8").splitlines())
            if count > MAX_ENTRY_LINES:
                problems.append(f"{p.relative_to(ROOT).as_posix()}: entry file has {count} lines, keep it under {MAX_ENTRY_LINES} and link details")
    return problems


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    problems = []
    published = {c.resolve() for c in candidates()}
    problems += check_rd_loop(published)
    for p in files():
        rel = p.relative_to(ROOT).as_posix()
        name_ok = RESULTS_NAME_OK.match(p.name) if p.parent == RESULTS_DIR else NAME_OK.match(p.name)
        if p.name not in NAME_EXEMPT and not p.name.startswith(".") and not (set(p.relative_to(ROOT).parts) & NAME_EXEMPT_DIRS) and not name_ok:
            problems.append(f"{rel}: file name must be lowercase ASCII kebab-case (optional YYYY-MM-DD- prefix)")
        if p.suffix != ".md":
            continue
        text = p.read_text(encoding="utf-8")
        if EM_DASH in text:
            problems.append(f"{rel}: contains an em dash")
        parts = set(p.relative_to(ROOT).parts)
        if ("rd" in parts or "docs" in parts or p.name == "spec.md" and "eggbot" in parts) and "program" not in parts:
            head = text.splitlines()[:META_WINDOW]
            found = sum(1 for line in head if META_LINE.match(line))
            if found != 1:
                problems.append(
                    f"{rel}: needs exactly one 'Ngày: YYYY-MM-DD. Trạng thái: ...' line in the first {META_WINDOW} lines, found {found}"
                )
            for n, line in enumerate(head, 1):
                bad = META_FORBIDDEN.match(line)
                if bad:
                    problems.append(
                        f"{rel}:{n}: drop the {bad.group(0).strip()} line, keep only one 'Ngày: ... Trạng thái: ...' line"
                    )
        in_code = False
        for n, line in enumerate(text.splitlines(), 1):
            if line.lstrip().startswith("```"):
                in_code = not in_code
            if in_code:
                continue
            for target in LINK.findall(line):
                if re.match(r"^[a-z]+:", target):
                    continue
                path_part, _, frag = target.partition("#")
                dest = p if not path_part else (p.parent / unquote(path_part)).resolve()
                if not dest.exists():
                    problems.append(f"{rel}:{n}: broken link {target}")
                elif dest.is_file() and dest not in published:
                    problems.append(f"{rel}:{n}: link to a git-ignored file {target}, which is missing on GitHub")
                elif frag and dest.suffix == ".md" and slug(unquote(frag)) not in anchors(dest):
                    problems.append(f"{rel}:{n}: missing anchor #{frag} in {dest.name}")
    for msg in problems:
        print(msg)
    print(f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
