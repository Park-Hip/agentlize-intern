# AGENTS.md

Guidance for agents working in this repository.

## 1. Context

R&D repository for **AgentLize Next Gen AI 2026** (Appota Group), an 8 week internship program starting 09/11/2026.

- **The scope and the problem changed on 2026-12-09.** The intern will provide the new scope and problem; until then no document in this repo describes the current problem.
  Do not restart work from the archived problem, prototypes or Lab without being asked.
- **Lark docs are the official record; the repo is internal.** Mentors read only Lark docs.
  Documents in this repo are the intern's working notes: drafts, evidence and analysis behind the Lark docs.
  A finding reaches the mentor only when it is written into a Lark doc.

Business value comes first in every document: who is stuck, why it matters, what changes for them, and how that is measured.

The authoritative program source is `docs/program/Appota_AgentLize_Next_Gen_AI_RnD_8_Tuan_2026_Cap_Nhat.txt`: acceptance criteria, R&D framework and week by week plan.

## 2. Current state

Nothing is active: every earlier document, prototype and the Lab module is frozen in `archive/`, one folder per closed phase, each marked by a git tag.

- `product` (tag `product`): the packaging problem (a non-technical employee states in plain words what a shared bot may do), its research and question list, the Egg Bot v0.1 prototype on MausBot, the bot-builder UI prototype, the Lab control gateway with its fake systems, and ADR-0001 to ADR-0013.
  Start from `archive/product/rd/README.md` and `archive/product/rd/questions.md`.
- `write-safety` (tag `write-safety`): target-system write-once analysis, Lark and Thổ Thần studies, the old SR1-SR8 PRD, and OAuth with MausBot.
- `baseline` (tag `baseline`): milestones 1-3 in Thổ Thần desktop, outbox crash tests and the Q2 MCP vs function-calling comparison.
- `research` (tag `research`): choosing the thin gateway over five connection options.

`docs/context/` holds local, git-ignored company context (section 5); it is context, not a decision.

## 3. Way of working

- **Build on research.** Before starting research, check what the archive already answers; reuse its evidence instead of redoing it.
  A direction counts as validated only after real users tried it, not when market documents support it.
- **Users and business first.** Start from a named user who is stuck, what they do today, the evidence that it hurts, and what the market already solves; only then design.
- **One problem, deep.** Solve one important problem for real rather than covering many directions thinly.
- **Prototype the experience, test with real people.** Build the smallest thing a non-technical person can click through, then watch 5 to 8 of them use it.
  Simulated data is fine; simulated users are not.
- **Measure user outcomes.** A baseline (how people do it today) exists before any claim; report task success, time, mistakes and trust as before and after numbers.
- **Make it visible.** Every result has a demo a non-technical reader understands: an interface, a diagram, a video or a side by side comparison.
- **Research on demand.** Read an outside product or system only to answer a question the work raises, with a time box, and record the answer in the document it changes.
- **Technology only when asked.** Build or reopen technical components only when a user-facing question needs them, and say which question.
- **Package at the end.** Docs, demo, user test results, business case, follow up backlog, and what it takes to sell the result to another company.
- No comments in code.

## 4. Definition of done

The definition of done for the new problem is set together with its scope.

For Track 01, which the program still lists, the acceptance criteria are met by the evidence of the closed phases; the mapping is in section 9 of `archive/product/rd/problem/problem-statement.md`, and no new technical work is planned for it.

Three kinds of value must survive: Research Finding, Experimental Evidence, Reusable Asset.
Every artifact needs an owner, a definition of done and verifiable evidence.

## 5. Data boundary

- Use simulated data, public data, or sources that are explicitly permitted.
- Never put sensitive internal information, real credentials or customer data into the POC, logs, test fixtures or commits.
- The repo is public. Internal messages and documents about the product (the mentor's product brief, internal specs and PRDs) stay on the intern's machine, git-ignored in `docs/context/`; public docs describe the product direction only in general terms.
- Never mention a colleague's R&D (their prototypes, documents or results) in docs, ADRs, issues, PRs or commits.
  Every design choice stands on the Lab's own evidence: the program document, public sources, the Lab's probes and tests, or the mentor's review.

## 6. Commands

Check that every relative link in the docs resolves, no link points to a git-ignored file, no em dash slipped in, and file names follow section 8.
Run it before every commit.

```
python tools/check-docs.py
```

Check that the branch still merges into `main`, and list the open pull requests that edit the same files.
Run it before opening a PR and after every rebase.
It exits 1 on a conflict with `main`, and prints a conflict with another open PR as a warning, because that one blocks whichever PR merges second.

```
python tools/check-merge.py
```

The commands of the archived Lab, prototypes and quote checks are in the archived `AGENTS.md` at tag `product` (`git show product:AGENTS.md`).

## 7. Writing conventions

- Never use an em dash. Use a plain hyphen.
- Every report carries evidence: a link, a number, or a command that can be rerun. "Currently researching" is not a result.

### 7.1. Two audiences, plain language

Every report has two readers: strong engineers, and readers who are not technical (managers, business owners, mentors from other tracks).
Write so the non-technical reader gets the point and the engineer loses nothing.

- **Open with a plain summary.** Each report starts with "Đọc nhanh": at most 5 short sentences or bullets that answer: what is the problem, what do we propose or conclude, what happens next.
  No codes (SR1, I1...), no acronyms, no English jargon in this part.
- **Technical depth goes after.** Codes, tables, sources and edge cases live in later sections. The plain summary must stay true without them.
- **Examples come from the user's day.** Tell the story from the customer's side: who is stuck, what they do today, and what changes for them.
- **Explain every term on first use** with one everyday sentence, keeping the English term in parentheses.
  Example: "chống ghi trùng (idempotency): gửi lại cùng một lệnh thì hệ thống không làm thêm lần nữa".
  Prefer the Vietnamese wording after that, and reuse the same term across reports.
- **Codes always carry a name.** Write "SR6 (không ghi trùng)", never a bare "SR6". Do not use a code before the section that defines it.
- **One sentence, one idea.** Aim for at most about 25 words. Name who does what ("agent gửi lệnh", "người duyệt bấm duyệt"), and avoid abstract nouns as the subject.
- **No talking about the document itself.** Cut sentences such as "phần này không trả lời...", "đọc như giả thuyết", "sai phạm trù". Say the point directly.
- **Hedge once, not everywhere.** Inside the body, use "có thể" or "tùy" only when the condition is named.
- **One metadata line under the title.** Every report carries exactly one line, `Ngày: YYYY-MM-DD. Trạng thái: <một câu ngắn>.`, placed under the title and before the first section.
  `Ngày` is the day the content was last revised, not the day the file was touched.
  Do not add an owner, mentor, revision or version line: the intern owns every artifact, and git holds the history.
  `python tools/check-docs.py` rejects those lines.
- **Every section ends with "so what".** A conclusion, a decision, or a concrete next check. A section that only lists considerations is not finished.
- **One set of criteria across documents.** All proposals and comparisons judge against the measures of the current problem statement. Do not invent a parallel list. If the set changes, update it at the source.
- **Readability check before submitting.** A non-technical reader should be able to read "Đọc nhanh" in 2 minutes and answer the three questions above. An engineer should be able to trace every claim to a source, a number or a test.

## 8. Repository layout and naming

```
.github/         issue forms and the pull request template, see section 9
README.md        map of the repo
AGENTS.md        this file
docs/
  program/       the official program document, read only
  context/       company context; internal documents stay local and git-ignored (section 5)
archive/         closed phases, one folder per phase (product, write-safety, baseline, research), frozen
tools/           doc-check and merge-check scripts
scratch/         agent working files and unfiltered raw captures (git-ignored)
```

The layout for the new scope is added here when its first documents arrive.

Rules:

- Put a document in the folder of its topic. File names carry no number or step.
  Add a new topic folder only when it will hold at least two documents.
- When a phase closes, tag its last commit with the phase name, push the tag, and move everything that only this phase used to `archive/<phase>/`, keeping its folder structure so relative links still resolve.
- Files in `archive/` are frozen: only fix their paths and links.
- Everything shown to mentors is a Lark doc, and the repo keeps no copy of it.
  A Lark doc stands on its own: it carries its evidence (numbers, images, videos, outside sources) inline and never sends the reader to a repo document.
- File names are lowercase ASCII kebab-case with a short English slug, for example `option-comparison.md`. Content stays Vietnamese.
- Files whose name GitHub fixes (`.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/`) keep that name.
- ADR files are named `adr-NNNN-<slug>.md` and never renumbered; a new ADR continues after ADR-0013.
- No version or draft markers in file names (`v2`, `final`, `old`). Version history is git. A document that is replaced is deleted, not kept beside the new one.
- Every claim that rests on an external quote has a script that can re-verify it, named after its document.
- Generated files are not committed.

## 9. Issues and pull requests

The remote is `Park-Hip/agentlize-intern` on GitHub.
Plans and decisions live in the repo (ADR, spec); issues track the work and link to them.

Issues:

- One issue per outcome, with a definition of done and a way to verify it. Use the forms in `.github/ISSUE_TEMPLATE/`: `feature`, `bug`, `research`, `task`.
- Break a large outcome into a checklist inside the issue, or into sub-issues when a step needs its own discussion or PR.
- Skip the issue for a change that fits in one small PR and about an hour of work. The PR description is then the record.
- A `research` issue names the question, the time box and the document the answer goes into (section 3).
- Each issue has one assignee and belongs to the milestone of its week (`Tuần 3`), so the weekly report can list closed issues and merged PRs as evidence.
- An issue is also a prompt for a coding agent. Write it so a person or an agent can act on it without asking, and keep section 5 data out of it.

Parallel work:

- Two issues run at the same time only when their write scopes do not overlap: the files each one creates or edits, listed in the issue form.
  When they overlap, run them one after the other, or stack the second branch on the first.
- A shared piece that several issues need (the CSRF check of a form, a shared export, a page header) is its own issue and merges first.
  A rule written under "Quy ước chung" does not deliver the code: when the code does not exist yet, the issues that need it depend on the issue that builds it.
- Hot files are the files every feature of an area has to edit: a router, the navigation, a shared test file, an export list, and the status lines of `AGENTS.md`.
  At most one open PR edits a hot file at a time.
  When every new feature must edit the same hot file, give the area an extension point in its own PR, so a feature arrives as new files.
- Docs that describe the current state point to where features live instead of listing each feature, so two features never edit the same sentence.

Branches and pull requests:

- Do not push to `main`. Branch from it as `<issue>-<slug>` (for example `12-employee-lookup`, the name GitHub's "Create a branch" gives) and keep the branch short-lived.
- One purpose per PR, small enough to review in one sitting. Use `.github/pull_request_template.md`.
- PR titles follow the commit style: a short imperative English sentence.
- The last PR of an issue says `Closes #<n>`; earlier ones say `Refs #<n>`. A dependent chain of PRs can use GitHub stacked PRs (`gh stack`, installed with `gh extension install github/gh-stack`).
- After any PR merges, rebase every open branch on the new `main` and run `python tools/check-merge.py`.
  Resolve a conflict in favour of what already merged, and never keep two implementations of the same thing.
- Squash merge, after `python tools/check-docs.py`, `python tools/check-merge.py` and the relevant tests pass.
- An agent working an issue opens the PR and keeps its description current. It never merges its own PR; the intern reviews and merges.
