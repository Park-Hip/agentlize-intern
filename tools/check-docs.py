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
NAME_EXEMPT = {"README.md", "AGENTS.md", "CLAUDE.md", "CHANGELOG.md", "SKILL.md", "pull_request_template.md", "GLOSSARY.md", "GLOSSARY-MAP.md"}  # last two fixed by Agent Skills; GLOSSARY names fixed by domain-modeling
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
ADR_ROW = re.compile(r"^\|\s*\[ADR-(\d{4})\]\(([^)\s]+)\)\s*\|[^|]*\|\s*$")
ADR_STATE = re.compile(r"^Ngày: \S+ Trạng thái: (đề xuất|đã chấp nhận)\b(.*)$")
DELETED_ROW = re.compile(r"^\|\s*ADR-(\d{4})\s*\|")
STRENGTH = {"thấp": 0, "vừa": 1, "cao": 2, "ràng buộc": 3}
FINDING_LINK = re.compile(
    r"\]\(((?:\.\./)*(?:case-studies/[a-z0-9-]+\.md#f\d+"
    r"|versions/v\d+\.\d+(?:\.\d+)?/experiments/[a-z0-9-]+\.md#thẻ-học"
    r"|raw/[a-z0-9-]+\.md#[^)\s]+))\)"
)
FINDING_HEAD = re.compile(r"^###\s+(F\d+)\s*$")
SECTION_HEAD = re.compile(r"^#{1,3}\s")
LEARNING_LINK = re.compile(r"\]\((?:\.\./)*versions/v\d+\.\d+(?:\.\d+)?/experiments/[a-z0-9-]+\.md#thẻ-học\)")
ANSWERS = RD / "answers"
ANSWER_LINES = ("Trả lời:", "Còn mở:")
ANSWER_TITLE = re.compile(r"^# Q-(\d{2})\b")
ANSWER_NOT_CLAIMS = {"Đọc nhanh", "Đã tìm hiểu"}
REVIEW_SECTIONS = ("Đọc nhanh", "Quyết định đã đổi", "Đã làm và đã đo", "Chuyển sang vòng sau", "Sửa vòng R&D")
TEST_CARD = ("Ta tin rằng:", "Ta kiểm bằng:", "Ta đo:", "Đúng nếu:")
LEARNING_CARD = ("Ta đã thấy:", "Ta học được:", "Vì vậy ta sẽ:")
ENTRY_FILES = ("framework.md", "questions.md", "decisions/README.md", "versions/*/plan.md")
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


def evidence_strength(target: str, claims: dict):
    """The strongest confidence a link can back, or None when it does not point to evidence:
    a claim of an answer gives the strength its findings support, a learning card gives high,
    a single finding gives low."""
    m = re.search(r"(?:^|/)answers/([a-z0-9-]+\.md)#(.+)$", target)
    if m:
        return claims.get(f"{m.group(1)}#{m.group(2)}")
    if re.search(r"(?:^|/)versions/v\d+\.\d+(?:\.\d+)?/experiments/[a-z0-9-]+\.md#thẻ-học$", target):
        return STRENGTH["cao"]
    if re.search(r"(?:^|/)case-studies/[a-z0-9-]+\.md#f\d+$", target):
        return STRENGTH["thấp"]
    m = re.search(r"(?:^|/)raw/([a-z0-9-]+\.md)#(.+)$", target)
    if m:
        raw = RD / "raw" / m.group(1)
        if not raw.is_file() or m.group(2) in source_sections(raw):
            return STRENGTH["thấp"]
    return None


def check_short_decision(rel: str, text: str) -> list:
    lines = [line for _, line in prose_lines(text)]
    problems = []
    state = next((m for m in (ADR_STATE.match(line) for line in lines[:META_WINDOW]) if m), None)
    if not state or state.group(1) != "đã chấp nhận":
        problems.append(f"{rel}: a short ADR records an accepted decision; keep open research in rd/raw/")
    body = []
    for line in lines[3:]:
        if line.startswith("## "):
            break
        body.append(line)
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", "\n".join(body).strip()) if p.strip()]
    summary = " ".join(paragraphs)
    summary = LINK.sub("source", summary)
    summary = re.sub(r"`[^`]*`", "value", summary)
    sentences = [s for s in re.split(r"[.!?]+(?:\s+|$)", summary) if s.strip()]
    if len(paragraphs) != 1 or not 1 <= len(sentences) <= 3:
        problems.append(f"{rel}: open directly with one paragraph of 1-3 sentences: context, decision and why")
    return problems


def check_decisions(published: set) -> tuple:
    problems, codes, rows, deleted = [], set(), {}, {}
    index = DECISIONS / "README.md"
    if index.is_file():
        section = None
        for n, line in prose_lines(index.read_text(encoding="utf-8")):
            if line.startswith("## "):
                section = line[3:].strip()
            row = ADR_ROW.match(line)
            if row:
                code, target = row.groups()
                if code in rows:
                    problems.append(f"rd/decisions/README.md:{n}: ADR-{code} is indexed twice")
                rows[code] = (n, target)
            gone = DELETED_ROW.match(line)
            if gone and section == "Đã xóa":
                deleted[gone.group(1)] = n
    for code, n in deleted.items():
        if code in rows:
            problems.append(f"rd/decisions/README.md:{n}: ADR-{code} is listed as deleted and in the index")
        if list(DECISIONS.glob(f"adr-{code}-*.md")):
            problems.append(f"rd/decisions/README.md:{n}: ADR-{code} is listed as deleted but its file still exists")
    for path in sorted(DECISIONS.glob("*.md")):
        if path.name == "README.md" or path.resolve() not in published:
            continue
        rel = path.relative_to(ROOT).as_posix()
        name = ADR_NAME.match(path.name)
        if not name:
            problems.append(f"{rel}: a decision file is named adr-NNNN-<slug>.md")
            continue
        code = name.group(1)
        if code in codes:
            problems.append(f"{rel}: ADR-{code} is used by more than one file")
        codes.add(code)
        text = path.read_text(encoding="utf-8")
        lines = text.splitlines()
        if not lines or not lines[0].startswith(f"# ADR-{code}: "):
            problems.append(f"{rel}:1: title must start with '# ADR-{code}: '")
        problems += check_short_decision(rel, text)
        if code not in rows:
            problems.append(f"{rel}: has no row in rd/decisions/README.md")
        else:
            n, target = rows[code]
            if target != path.name:
                problems.append(f"rd/decisions/README.md:{n}: ADR-{code} links {target}, expected {path.name}")
    for code, (n, _) in rows.items():
        if code not in codes:
            problems.append(f"rd/decisions/README.md:{n}: ADR-{code} has no file")
    archived = {m.group(1) for p in ROOT.glob("archive/**/adr-*.md") for m in [ADR_NAME.match(p.name)] if m}
    return problems, codes | archived | set(deleted)


def sections_of(lines: list) -> dict:
    """Lines under each '## ' heading, keyed by the heading text."""
    out, current = {}, None
    for line in lines:
        if line.startswith("## "):
            current = line[3:].strip()
            out.setdefault(current, [])
        elif current:
            out[current].append(line)
    return out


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


def check_answers(questions: set, published: set) -> tuple:
    """Every question has a file in rd/answers/ titled by its code, with an answer and what is still open,
    and every claim under it links at least one finding. Returns the problems, the strength each claim can
    back, and the findings the claims cite."""
    problems, claims, cited_all, seen = [], {}, set(), {}
    for path in sorted(ANSWERS.glob("*.md")):
        if path.name == "README.md" or path.resolve() not in published:
            continue
        rel = path.relative_to(ROOT).as_posix()
        lines = [line for _, line in prose_lines(path.read_text(encoding="utf-8"))]
        title = ANSWER_TITLE.match(lines[0]) if lines else None
        if not title:
            problems.append(f"{rel}:1: title must be '# Q-NN (tên ngắn)'")
            continue
        code = title.group(1)
        if code in seen:
            problems.append(f"{rel}: Q-{code} already has an answer in {seen[code]}")
        seen[code] = rel
        if code not in questions:
            problems.append(f"{rel}: Q-{code} has no row in rd/questions.md")
        sections = sections_of(lines)
        problems += [f"{rel}: 'Đọc nhanh' needs a line starting with '{p}'" for p in ANSWER_LINES
                     if not any(line.startswith(p) for line in sections.get("Đọc nhanh", []))]
        for name, body in sections.items():
            if name in ANSWER_NOT_CLAIMS:
                continue
            cited = {re.sub(r"^(?:\.\./)*", "", target) for line in body for target in FINDING_LINK.findall(line)
                     if evidence_strength(target, {}) is not None}
            if not cited:
                problems.append(f"{rel}: claim '{name}' needs a link to a finding (raw section with a 'Nguồn:' line, case finding or learning card)")
            key = f"{path.name}#{slug(name)}"
            if key in claims:
                problems.append(f"{rel}: claim '{name}' has the same heading as another claim")
            learned = any(LEARNING_LINK.search(line) for line in body)
            claims[key] = STRENGTH["cao"] if learned else STRENGTH["vừa"] if len(cited) >= 2 else STRENGTH["thấp"]
            cited_all.update(cited)
    problems += [f"rd/questions.md: Q-{code} has no file in rd/answers/" for code in sorted(questions - set(seen))]
    return problems, claims, cited_all


def funnel(published: set, cited: set, claims: dict, decisions: int) -> str:
    """How much of the research reaches the framework: findings recorded, findings cited by answers or by the
    reports of decisions, claims, decisions."""
    reported = set()
    reports = list(DECISIONS.glob("adr-*.md")) + list((RD / "raw").glob("*.md"))
    for p in sorted(reports):
        if p.resolve() in published:
            section = sections_of([line for _, line in prose_lines(p.read_text(encoding="utf-8"))]).get("Báo cáo", [])
            for line in section:
                for target in LINK.findall(line):
                    part, _, anchor = target.partition("#")
                    if not anchor or re.match(r"^[a-z]+:", target):
                        continue
                    destination = (p.parent / unquote(part)).resolve() if part else p.resolve()
                    try:
                        normalized = destination.relative_to(RD).as_posix() + "#" + anchor
                    except ValueError:
                        continue
                    if FINDING_LINK.search(f"[finding]({normalized})"):
                        reported.add(normalized)
    findings = 0
    for p in sorted((RD / "raw").glob("*.md")):
        if p.name != "README.md" and p.resolve() in published:
            findings += len(source_sections(p))
    for p in sorted((RD / "case-studies").glob("*.md")):
        if p.name != "README.md" and p.resolve() in published:
            findings += sum(1 for _, line in prose_lines(p.read_text(encoding="utf-8")) if FINDING_HEAD.match(line))
    return (f"R&D funnel: {findings} findings recorded, {len(cited)} cited in answers, {len(reported)} cited in research reports, "
            f"{len(claims)} claims, {decisions} ADRs")


def check_experiment(path: Path) -> list:
    """An experiment states its test card before it runs; a learning card, once written, updates a decision."""
    text = path.read_text(encoding="utf-8")
    lines = [line for _, line in prose_lines(text)]
    rel = path.relative_to(ROOT).as_posix()
    problems = []
    if "## Thẻ thử" not in lines:
        problems.append(f"{rel}: an experiment needs a '## Thẻ thử' section")
    problems += [f"{rel}: test card needs a '{f}' line" for f in TEST_CARD if not any(line.startswith(f) for line in lines)]
    if "## Thẻ học" in lines:
        problems += [f"{rel}: learning card needs a '{f}' line" for f in LEARNING_CARD if not any(line.startswith(f) for line in lines)]
        if not any(line.startswith("Vì vậy ta sẽ:") and ADR_LINK.search(line) for line in lines):
            problems.append(f"{rel}: 'Vì vậy ta sẽ:' needs a link to an ADR in rd/decisions/")
    return problems


def check_rd_loop(published: set) -> list:
    problems = []
    if not RD.is_dir():
        return problems
    def mine(pattern):
        return sorted(p for p in RD.glob(pattern) if p.name != "README.md" and p.resolve() in published)
    questions = RD / "questions.md"
    known = set()
    if questions.is_file():
        known = {m.group(1) for _, line in prose_lines(questions.read_text(encoding="utf-8"))
                 if line.startswith("| Q-") for m in [QUESTION_CODE.search(line)] if m}
    found, claims, cited = check_answers(known, published)
    problems += found
    found, known_decisions = check_decisions(published)
    problems += found
    for path in mine("versions/*/experiments/*.md"):
        problems += check_experiment(path)
    for path in mine("versions/*/review.md"):
        problems += check_review(path)
    for path in mine("case-studies/*.md"):
        problems += check_case_study(path)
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
                    problems.append(f"{rel}:{n}: ADR-{code} has no file in rd/decisions/, no row under 'Đã xóa', and is not in archive/")
    for pattern in ENTRY_FILES:
        for p in RD.glob(pattern):
            count = len(p.read_text(encoding="utf-8").splitlines())
            if count > MAX_ENTRY_LINES:
                problems.append(f"{p.relative_to(ROOT).as_posix()}: entry file has {count} lines, keep it under {MAX_ENTRY_LINES} and link details")
    decisions = len([p for p in DECISIONS.glob("adr-*.md") if p.resolve() in published])
    print(funnel(published, cited, claims, decisions))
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
