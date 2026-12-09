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
FINDING_LINK = re.compile(r"\]\(((?:\.\./)*sources/[a-z0-9-]+\.md#f\d+)\)")
MIN_FINDINGS_PER_INSIGHT = 2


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


def check_rd_loop(published: set) -> list:
    """The R&D loop in rd/README.md: every source note has a raw capture of the same name,
    every insight cites enough findings, and every question code exists in questions.md."""
    problems = []
    if not RD.is_dir():
        return problems
    raw = {p.stem for p in (RD / "raw").glob("*") if p.resolve() in published and p.name != "README.md"}
    for note in sorted((RD / "sources").glob("*.md")):
        if note.name != "README.md" and note.resolve() in published and note.stem not in raw:
            problems.append(f"rd/sources/{note.name}: no raw capture rd/raw/{note.stem}.* for this source")
    insights = RD / "insights.md"
    if insights.is_file():
        current, cited = None, set()
        for n, line in list(prose_lines(insights.read_text(encoding="utf-8"))) + [(0, "### ")]:
            if line.startswith("### ") or n == 0:
                if current and len(cited) < MIN_FINDINGS_PER_INSIGHT:
                    problems.append(
                        f"rd/insights.md:{current}: an insight needs links to at least {MIN_FINDINGS_PER_INSIGHT} findings (sources/<source>.md#fN), found {len(cited)}"
                    )
                current, cited = n, set()
            elif current:
                cited.update(FINDING_LINK.findall(line))
    questions = RD / "questions.md"
    known = set()
    if questions.is_file():
        known = {m.group(1) for _, line in prose_lines(questions.read_text(encoding="utf-8"))
                 if line.startswith("| Q-") for m in [QUESTION_CODE.search(line)] if m}
    for p in sorted(RD.rglob("*.md")):
        if p.resolve() not in published:
            continue
        for n, line in prose_lines(p.read_text(encoding="utf-8")):
            for code in QUESTION_CODE.findall(line):
                if code not in known:
                    problems.append(f"{p.relative_to(ROOT).as_posix()}:{n}: Q-{code} has no row in rd/questions.md")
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
