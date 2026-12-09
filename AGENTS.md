# AGENTS.md

Guidance for agents working in this repository.

## 1. Context

R&D repository for **AgentLize Next Gen AI 2026** (Appota Group), an 8 week internship program starting 09/11/2026.

- **Product goal.** The program serves one product: an enterprise AI platform sold as B2B SaaS, used inside Appota first and then sold to other companies.
  Its aim is that employees in any department package their own work into bots, share them with colleagues, and hand real work to them.
- **The approach changed on 2026-12-01.** The project now starts from users and business value.
  Technology is a tool, not the subject: no new R&D on write safety, idempotency or OAuth unless a user question needs it.
- **This repo's problem.** A non-technical employee says in plain words what a shared bot may do, up to what limit, and who approves, so colleagues dare to hand it real work.
  The full statement, the market and the measures are in `rd/problem/problem-statement.md`.
- **Central question of the current phase.** Can non-technical employees package a multi-step job into a bot, share it, and trust it with real work; what stops them, and what must the product do about it?
- **The Lab is the prototype's execution backend.** `lab/` holds the control gateway built in the earlier phases and has been reopened to enforce plain-language declarations for the packaging prototype (`fake-game`, ADR-0012 and ADR-0013).
  Work in `lab/` serves the prototype and user-facing questions, not standalone infrastructure R&D.
- **Lark docs are the official record; the repo is internal.** Mentors read only Lark docs.
  Documents in this repo are the intern's working notes: drafts, evidence and analysis behind the Lark docs.
  A finding reaches the mentor only when it is written into a Lark doc.

Business value comes first in every document: who is stuck, why it matters, what changes for them, and how that is measured.

The authoritative program source is `docs/program/Appota_AgentLize_Next_Gen_AI_RnD_8_Tuan_2026_Cap_Nhat.txt`: acceptance criteria, R&D framework and week by week plan.

## 2. Current state

The current phase is `product`, building fast in small versions: v0.1 lets the mentor package a bot on MausBot plus the Lab gateway in about five minutes, and the next version starts only after the mentor confirms the direction:

- **Problem:** `rd/problem/problem-statement.md` (the problem, five bottlenecks, market, two simulated examples and measures), `rd/problem/business-pain.md` and `rd/problem/glossary.md`.
- **Research:** `rd/research/enterprise-ai-platforms.md`, `rd/research/agent-action-safety.md`, `rd/research/knowledge-packaging.md` and `rd/research/bot-building-practices.md`.
- **R&D loop:** `rd/README.md` defines five steps (ask, study, decide, test with people, learn); `rd/questions.md` is the spine that links each question to its study, design and user test, with its status and conclusion.
- **UI prototype:** `prototypes/bot-builder/` is a standalone clickable page where an employee hands a meeting-summary job to a bot; its design is `rd/design/bot-syncup-tutorial.md` and `rd/design/bot-configuration.md`.
- **Design and prototype:** `rd/design/packaging-framework.md`, `rd/design/game-compensation-case.md` and `rd/design/packaging-prototype.md`, backed by `eggbot/` (one folder per version with the spec copied from Lark, skills, bot templates and HTTPS stack) and `lab/` (`fake-game`, ADR-0012 and ADR-0013); the v0.1 scope and what moves to v0.2 are in section 3 of `rd/design/packaging-prototype.md`.

The examples are simulated: game customer support granting items and compensation (the demo story), and a payment request in finance (the test that the mechanism moves to another domain by declaration only).
Overlap with existing products in the example is fine; the contribution is the plain-language declaration and its enforcement, not the bot itself.

Three earlier technical phases are closed in `archive/`, each marked by a git tag: `research` (choosing the thin gateway over five connection options), `baseline` (milestones 1-3 in Thổ Thần desktop, outbox crash tests and the Q2 MCP vs function-calling comparison), and `write-safety` (target-system write-once analysis, Lark and Thổ Thần studies, the old SR1-SR8 PRD, and OAuth with MausBot; closed when the program pivoted to product).
ADR-0001 to ADR-0013 in `docs/adr/` record the stack and the prototype's declaration design (ADR-0009 was never written).
Read the ADRs that touch an area before changing the lab.

`docs/context/appota-ai-ecosystem.md` describes where the work lands in the company; it transcribes an internal slide, so it stays local and git-ignored (section 5), and it is context, not a decision, until Kevin confirms it.

## 3. Way of working

- **Build on research.** Before starting research, read `rd/README.md`, the question in `rd/questions.md` and the studies it links.
  Each study is one self-contained file in `rd/research/` with its own sources and findings; after it, update the question's status, conclusion and next step, and the affected design documents.
  A direction counts as validated only after real users tried it, not when market documents support it.
- **Users and business first.** Start from a named user who is stuck, what they do today, the evidence that it hurts, and what the market already solves; only then design.
- **One problem, deep.** Solve one important problem for real rather than covering many directions thinly.
- **Prototype the experience, test with real people.** Build the smallest thing a non-technical person can click through, then watch 5 to 8 of them use it.
  Simulated data is fine; simulated users are not.
- **Measure user outcomes.** A baseline (how people do it today) exists before any claim; report task success, time, mistakes and trust as before and after numbers.
- **Make it visible.** Every result has a demo a non-technical reader understands: an interface, a diagram, a video or a side by side comparison.
- **Research on demand.** Read an outside product or system only to answer a question the work raises, with a time box, and record the answer in the document it changes.
- **Technology only when asked.** Touch `lab/` only when a user-facing question needs it, and say which question.
- **Package at the end.** Docs, demo, user test results, business case, follow up backlog, and what it takes to sell the result to another company.
- No comments in code.

## 4. Definition of done

For the problem:

- The problem names its users, what they do today, the evidence that it hurts, and what existing products already solve.
- A prototype that non-technical people can use shows the same scenarios the old way and the new way.
- At least 5 non-technical people tried it; task success, time, declaration mistakes and trust are reported with their limits.
- The same mechanism is shown in a second domain by changing only the declaration.
- A business case states who buys, who uses, how value is measured, and how it would be sold to another company.

For Track 01, which the program still lists:

- The acceptance criteria (three architecture models compared; permission, write, failure and rerun tests; a second agent reusing the tools; latency, stability and cost; when MCP is the wrong choice) are met by the evidence of the closed phases.
  The mapping is in section 9 of `rd/problem/problem-statement.md`; no new technical work is planned for it.

Three kinds of value must survive: Research Finding, Experimental Evidence, Reusable Asset.
Every artifact needs an owner, a definition of done and verifiable evidence.

## 5. Data boundary

- Use simulated data, public data, or sources that are explicitly permitted.
- Never put sensitive internal information, real credentials or customer data into the POC, logs, test fixtures or commits.
- The repo is public. Internal messages and documents about the product (the mentor's product brief, internal specs and PRDs) stay on the intern's machine, git-ignored in `docs/context/`; public docs describe the product direction only in general terms.
- Never mention a colleague's R&D (their prototypes, documents or results) in docs, ADRs, issues, PRs or commits.
  Every design choice stands on the Lab's own evidence: the program document, public sources, the Lab's probes and tests, or the mentor's review.

## 6. Commands

Check that every relative link in the docs resolves, no em dash slipped in, file names follow section 8, and every question code `Q-NN` under `rd/` has one row in `rd/questions.md`.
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

Re-run the source quote checks of the current documents, one script per document (they open the cited URLs, so they need network).

```
for f in rd/checks/*.sh; do bash "$f"; done
```

### Lab module

`lab/` has been reopened as the execution backend for the packaging prototype (`fake-game`, ADR-0012 and ADR-0013); run these whenever a change touches `lab/`.
It is an npm workspace and needs Node 22 or newer.

```
cd lab
npm install
npm run lint
npm test
npm run sr
npm start
```

`npm run lint` type-checks the workspace; `npm test` builds, then runs every `*-test.js` file, including a smoke test of the six services.
`npm run test:oauth-browser` builds, then drives a real Chrome over the demo's HTTPS on its fixed ports; it is separate from `npm test` because it needs a browser and cannot share those ports with another test file.
`npm run test:oauth-docker` builds an image and runs the gateway behind an HTTPS facade and a client container on a private Docker network, then checks discovery, authorize, token, MCP and revoke from inside the client container; it needs Docker running and stops both containers when done, see `lab/oauth-demo/docker/README.md`.
`npm run sr` runs the same tests once and prints one row per requirement SR1-SR8 from `lab/scripts/sr-map.json`; it exits 1 when a requirement has no test or a failing test.
`npm start` opens the gateway on 127.0.0.1:8790, the fake directory on 8791, the fake task list on 8792, the fake leave system on 8794, the fake game system on 8795 and the console on 8793.
Run one package's tests with `npm test -w <folder>` (for example `npm test -w console`), or a subset with `npm test -w gateway -- --test-name-pattern policy`.
Runtime data lives in `lab/.data` (git-ignored); the gateway reads its live rules from `rules.json` there, so `lab/gateway/policy/rules.json` is only the base copy.

The other commands (keys and page passwords, trace, measure, assistant, oauth-demo, tunnel) are listed in `lab/README.md`, and each package's own README explains its command.
Read them before changing the lab.
`npm run assistant` spends real model credit: it needs `LAB_MODEL_API_KEY`, refuses to run in Vietnamese peak hours without `--allow-peak`, and stops when the balance falls under 0.20 USD.
`npm run tunnel` exposes the gateway's `/mcp` for at most 45 minutes; the latest acceptance script that uses it is `archive/baseline/milestone-3-tho-than.md`.

`archive/research/mcp-probe` is the throwaway MCP server that recorded how Thổ Thần behaves as an MCP host, not a lab component; see its `README.md`.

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
  Use the two simulated examples of `rd/problem/problem-statement.md`: game customer support granting items and compensation, and a payment request in finance.
  Use the Lab's employee directory and task list only when the point is about the lab module itself.
- **Explain every term on first use** with one everyday sentence, keeping the English term in parentheses.
  Example: "chống ghi trùng (idempotency): gửi lại cùng một lệnh thì hệ thống không làm thêm lần nữa".
  Prefer the Vietnamese wording after that. Keep shared terms in `rd/problem/glossary.md` and reuse them across reports.
- **Codes always carry a name.** Write "SR6 (không ghi trùng)", never a bare "SR6". Do not use a code before the section that defines it.
- **One sentence, one idea.** Aim for at most about 25 words. Name who does what ("agent gửi lệnh", "người duyệt bấm duyệt"), and avoid abstract nouns as the subject.
- **No talking about the document itself.** Cut sentences such as "phần này không trả lời...", "đọc như giả thuyết", "sai phạm trù". Say the point directly.
- **Hedge once, not everywhere.** Inside the body, use "có thể" or "tùy" only when the condition is named.
- **One metadata line under the title.** Every report carries exactly one line, `Ngày: YYYY-MM-DD. Trạng thái: <một câu ngắn>.`, placed under the title and before the first section.
  `Ngày` is the day the content was last revised, not the day the file was touched.
  Do not add an owner, mentor, revision or version line: the intern owns every artifact, and git holds the history.
  `python tools/check-docs.py` rejects those lines.
- **Every section ends with "so what".** A conclusion, a decision, or a concrete next check. A section that only lists considerations is not finished.
- **One set of criteria across documents.** All proposals and comparisons judge against the measures in section 7 of `rd/problem/problem-statement.md`, until the product PRD replaces them. Do not invent a parallel list. If the set changes, update it at the source.
  SR1-SR8 in `archive/write-safety/prd-ai-platform.md` describe only the lab module.
- **Readability check before submitting.** A non-technical reader should be able to read "Đọc nhanh" in 2 minutes and answer the three questions above. An engineer should be able to trace every claim to a source, a number or a test.

## 8. Repository layout and naming

```
.github/         issue forms and the pull request template, see section 9
README.md        map of the repo
AGENTS.md        this file
docs/
  program/       the official program document, read only
  context/       company context; internal documents stay local and git-ignored (section 5)
  adr/           one file per decision: adr-0001-<slug>.md
rd/              the R&D work of the current phase, grouped by topic
  problem/       business pain, the problem statement, the product PRD, glossary
  users/         personas, today's journeys, user test plans and results (created when user testing starts after the prototype)
  README.md      the R&D loop: five steps, question status, evidence grades
  questions.md   one row per question Q-NN: who is stuck, the decision, status, conclusion, next step
  research/      one self-contained study per topic: question, sources, findings, what follows
  design/        packaging framework, reference case and prototype spec
  evaluation/    how the measurements work; measurement results of every phase in results/
  checks/        scripts that re-verify quoted claims, one per document: <doc-slug>.sh
  raw/           filtered raw captures kept verbatim, one folder per document that uses them: raw/<doc-slug>/
archive/         documents of closed phases (research, baseline, write-safety), one folder per phase
prototypes/      clickable UI prototypes for user tests, one folder per prototype: page, sample assets, check script and verification record
eggbot/          the packaging prototype Egg Bot on MausBot, one folder per version (v0.1/): spec copied from Lark, skills, bot templates and HTTPS deployment
lab/             the control gateway, fake systems (including fake-game), OAuth and tests for the prototype
tools/           doc-check and merge-check scripts
scratch/         agent working files and unfiltered raw captures (git-ignored)
```

Rules:

- Put a document in the folder of its topic. File names carry no number or step.
  Add a new topic folder only when it will hold at least two documents.
- When a phase closes, tag its last commit with the phase name, push the tag, and move the documents that only this phase used to `archive/<phase>/`.
  A document the next phase still uses stays in `rd/`.
- Files in `archive/` are frozen: only fix their paths and links.
- Everything shown to mentors is a Lark doc, and the repo keeps no copy of it, with one exception: each Egg Bot version keeps `eggbot/<version>/spec.md`, a copy of its Lark spec updated in the same pull request as every Lark edit.
  A Lark doc stands on its own: it carries its evidence (numbers, images, videos, outside sources) inline and never sends the reader to a repo document.
- File names are lowercase ASCII kebab-case with a short English slug, for example `option-comparison.md`. Content stays Vietnamese.
- Files whose name GitHub fixes (`.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/`) keep that name.
- Two exceptions allow a number or date:
  - `adr-0001-<slug>.md`, never renumbered.
  - A measurement result in `rd/evaluation/results/`: a `.json` summary and a matching `.samples.ndjson.gz`, both named with the measurement date first and the 7 character commit measured last, and written by the command itself.
    `npm run measure` writes `<YYYY-MM-DD>-<scenario>-<target>-<variant>-<commit>`, and `npm run assistant` writes `<YYYY-MM-DD>-assistant-<door>-<job>-<plan>-<commit>`; the target, variant and plan segments are dropped when absent.
- No version or draft markers in file names (`v2`, `final`, `old`); the only version folders are `eggbot/<version>/`, one per released prototype version. Version history is git. A document that is replaced is deleted, not kept beside the new one.
- A summary page for a document sits next to it with the same slug (`<slug>.md` and `<slug>.html`).
- Every claim that rests on an external quote has a script in `rd/checks/`, named after its document, that can re-verify it. An archived document keeps its script in `archive/<phase>/checks/`.
- A raw capture worth keeping goes to `rd/raw/<doc-slug>/` after filtering (no credentials, machine paths, real participant names or internal documents; copyrighted pages only as summaries and short quotes), with the tool, query, date and source URL at the top. It is never edited afterwards, and `tools/check-docs.py` checks only its file name; the rules are in `rd/raw/README.md`.
- Question codes `Q-NN` are issued in `rd/questions.md`, never reused, and always written with a short name; they stay inside the repo, Lark docs use the name.
- Generated files are not committed, except a measurement result in `rd/evaluation/results/` (commit it with the change it measures).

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
- A shared piece that several issues need (the CSRF check of a form, an export of `@lab/gateway`, a page header) is its own issue and merges first.
  A rule written under "Quy ước chung" does not deliver the code: when the code does not exist yet, the issues that need it depend on the issue that builds it.
- Hot files are the files every feature of an area has to edit: a router, the navigation, a shared test file, an export list such as `lab/gateway/src/lib.ts`, and the status lines of `AGENTS.md` and `lab/README.md`.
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
