# AGENTS.md

Guidance for agents working in this repository.

## 1. Context

R&D repository of the intern in **AgentLize Next Gen AI 2026** (Appota Group), an 8 week program that started on 2026-11-09.
The program document is `docs/program/Appota_AgentLize_Next_Gen_AI_RnD_8_Tuan_2026_Cap_Nhat.txt`.

- **Current problem:** a general method to evaluate the quality of AI agents, and a system that scores any agent against it.
  The scope is still being agreed with the mentor; questions and the plan of each version live in `rd/`.
- **Archive:** earlier phases are frozen in `archive/<phase>/`, each tagged in git (`product`, `write-safety`, `baseline`, `research`).
  Reuse their evidence, but do not restart their work unless asked.
- **Lark docs are the official record.** Mentors read only Lark docs; the repo holds the working notes and code behind them.

## 2. Way of working

- Solve one problem deeply. Start from who uses the result and what changes for them.
- Follow the R&D loop in `rd/README.md`: one version of about a week at a time; decide the minimum, build and measure first, then write findings into answers and the framework, and close the version with a review.
  Research and clarify a decision question in the working session: agree on the question, options and criteria, look up facts, and discuss the remaining choices with the intern.
  When the intern confirms a significant decision, output a short ADR in `rd/decisions/` and update the affected docs without asking for the same approval again.
  Intermediate research files and reports are optional; keep reusable evidence or unfinished proposals in `rd/raw/` only when they need to survive the session.
  Write each finding once; later layers link to it or directly to its primary source.
- Check the archive before new research. Research with a question and a time box.
- Back every claim with evidence: a link, a number, or a command that can be rerun.
- Give every result a demo a non-technical reader understands.
- No comments in code.

## 3. Data boundary

- The repo is public. Use simulated, public or explicitly permitted data, never real credentials, customer data or sensitive internal information.
- Internal messages and documents (mentor briefs, specs, PRDs) stay on the intern's machine in `docs/context/`, git-ignored. Public docs describe them only in general terms.
- Never mention a colleague's R&D in docs, issues, PRs or commits.

## 4. Commands

```
python tools/check-docs.py    # before every commit: links, em dash, file names, metadata line, R&D loop rules
python tools/check-merge.py   # before opening a PR and after every rebase: conflicts with main and open PRs
python system/report/check-report.py   # after changing a report or its schema: schema and verdict rule
python system/report/test-check-report.py   # after changing the report checker
npm run check-ui --prefix system       # after changing the UI or a report: six-step flow, tour, phone and dark mode
```

Commands of the archived Lab and prototypes are in `git show product:AGENTS.md`.
After changing the docs checker, run `python tools/test-check-docs.py`.

## 5. Writing

Docs are in Vietnamese and have two readers: engineers and non-technical managers.

- Under the title, write exactly one line: `Ngày: YYYY-MM-DD. Trạng thái: <một câu ngắn>.` No owner, version or revision lines.
- Open with "Đọc nhanh": at most 5 plain sentences on the problem, the conclusion and the next step, with no codes or jargon.
  ADRs use the short format in `rd/decisions/README.md`: open directly with 1-3 sentences instead of a "Đọc nhanh" section.
- Explain each term on first use in one everyday sentence, keeping the English term in parentheses.
- Write one idea per sentence and one sentence per line. Never use an em dash.
- End each section with a conclusion, a decision or the next check.

## 6. Layout and naming

```
GLOSSARY.md     canonical terms for agent evaluation; framework.md holds the operating rules
.github/        issue forms and the pull request template
docs/program/   the official program document, read only
docs/context/   internal company context, git-ignored
docs/agents/    agent skill configuration: issue tracker, triage labels, domain docs
rd/             the R&D loop: framework, questions, answers, decisions, raw, case studies, versions
system/         code of the evaluation system, created when building starts
archive/        closed phases, frozen
tools/          doc and merge checks
scratch/        working files and raw captures, git-ignored
```

- A new topic folder needs at least two files.
- File names are lowercase kebab-case English slugs, with no number, step or version marker (`v2`, `final`). A replaced document is deleted; git keeps the history.
  The only version marker is a folder `rd/versions/vX.Y/`, which holds the plan, experiments and review of that iteration; each finished version gets the git tag `vX.Y`.
  An upgrade of a closed version that opens no new research question is a folder `rd/versions/vX.Y.Z/` with the same files and the tag `vX.Y.Z`.
- Record an ADR when a decision is hard to reverse, needs context to explain, and involves genuine alternatives; its format is in `rd/decisions/README.md`.
  ADRs live in `rd/decisions/`, named `adr-NNNN-<slug>.md` and numbered after the highest existing or deleted number.
  Research alone does not require an ADR; smaller choices are one line in the version plan or `system/README.md`.
  A replaced ADR is deleted and its number kept in the "Đã xóa" table.
  A PR that changes the evaluation framework also updates `rd/framework.md`.
- Generated files are not committed.
- Files in `archive/` change only to fix paths and links.
  When a phase closes, tag its last commit with the phase name, push the tag, and move its files to `archive/<phase>/` with their structure.

## 7. Issues and pull requests

The remote is `Park-Hip/agentlize-intern` on GitHub.

- One issue per outcome, from a form in `.github/ISSUE_TEMPLATE/`, with a definition of done, a way to verify it, and the milestone of its week; an issue of an R&D version takes the milestone of the week that holds the version deadline. A change of about an hour needs no issue.
- Two issues run in parallel only when the files they edit do not overlap.
- Never push to `main`. Branch as `<issue>-<slug>`, keep one purpose per PR, use the PR template, and title it with a short imperative English sentence.
- The last PR of an issue says `Closes #<n>`; earlier ones say `Refs #<n>`.
- After a PR merges, rebase the open branches on `main` and rerun `check-merge`. Squash merge once both checks pass.
- An agent opens and updates its PR but never merges it; the intern reviews and merges.

## Agent skills

### Issue tracker

Issues live in GitHub (`Park-Hip/agentlize-intern`) via the `gh` CLI.
See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
See `docs/agents/triage-labels.md`.

### Domain docs

Single-context.
See `docs/agents/domain.md`.
