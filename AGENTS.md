# AGENTS.md

Guidance for agents working in this repository.

## 1. Context

R&D repository for **AgentLize Next Gen AI 2026** (Appota Group), an 8 week internship program starting 09/11/2026.

- **Product goal.** Since the 2026-11-30 mentor sync, the program serves one product: an enterprise AI platform sold as B2B SaaS, used inside Appota first and then sold to other companies.
  The platform gives each company its own workspace, many AI models in one place, company knowledge by permission, employee-made Skills that colleagues reuse, Agents that combine Skills, connectors to outside software, and a central AI budget.
- **This repo's part.** One deep problem inside that platform, in the area of connecting AI to outside software with permission and action control.
  That area is **Track 01 - AI Platform & MCP** of the program, so its acceptance criteria still apply.
- **Central question of the current phase.** Which single problem in that area does the Lab solve, small enough to finish in the remaining weeks and real enough to show a demo with before and after numbers?
- **Reusable asset.** The **AI Operations Connector Lab** in `lab/`: a control gateway that checks the requester's permission on every read and write, routes risky writes to the right approver and writes each change once, tested on simulated systems.

Business value comes first in every document: who is stuck, why it matters, what changes for them, and how that is measured.
The technology serves that story; it is never the story.

The authoritative program source is `docs/program/Appota_AgentLize_Next_Gen_AI_RnD_8_Tuan_2026_Cap_Nhat.txt`, the program document as plain text.
Read it for the full acceptance criteria, the R&D framework and the week by week plan.

## 2. Current state

The work runs in phases; `docs/milestones.md` records what each phase asked, what it concluded, its git tag and its evidence, so start there.
The current phase is `product`: the problem is not chosen yet.
The candidates, the shared criteria and the recommendation are in `rd/problem/problem-candidates.md`; the evidence behind them is in `rd/problem/business-pain.md`, `rd/research/enterprise-ai-platforms.md` and `rd/research/agent-action-safety.md`.
Once the problem is chosen, a product PRD replaces `rd/problem/prd-ai-platform.md` as the shared set of requirements; until then SR1-SR8 there still govern `lab/`.

The `lab/` prototype passed milestones 1-3 in Thổ Thần desktop and an OAuth journey with MausBot; `lab/README.md` lists its packages and what each one does.
The Thổ Thần host facts are in section 2.1 of `rd/research/tho-than-platform.md`; Thổ Thần web cannot enable a custom skill yet (#65), so acceptance runs in the desktop app only.
The write-safety phase closed on 2026-11-30 without its measurement and without ADR-0009; its documents are in `archive/write-safety/`.

Stack and architecture are recorded in ADR-0001 to ADR-0011 in `docs/adr/` (ADR-0009 was never written), and the lab implements all of them.
Read the ADRs that touch an area before changing its business logic.

The company ecosystem is recorded in `docs/context/appota-ai-ecosystem.md` (AgentLize control plane, Thổ Thần AI execution plane, Kdata infrastructure, business data owners).
It is context for where the work lands, not a decision on stack or architecture, and it needs Kevin to confirm it.

## 3. Way of working

- **Customer and problem first.** Start from a named user who is stuck, the evidence that the problem is real, and what the market already solves; only then design.
- **One problem, deep.** Pick one important problem in the platform and solve it for real, rather than covering many directions thinly.
- **Prototype first, in the real host.** Build the smallest thing that runs inside a real AI client (Thổ Thần, MausBot), then measure it.
- **Evidence before claims.** A baseline and a test suite exist before any claim of success; show results as before and after numbers.
- **Make it visible.** Every result has a demo a non-technical reader understands: an interface, a diagram, a video or a side by side comparison.
- **Research on demand.** Read an outside system only to answer a question the work raises, with a time box, and record what was learned in the document it changes.
- **Package at the end.** Docs, test suite, demo, follow up backlog, and what it takes to sell the result to another company.
- No comments in code

## 4. Definition of done

For the chosen problem:

- The problem names its users, the evidence that it hurts, and what existing products already solve.
- A demo runs in a real AI client and shows the same scenarios with and without the Lab's solution.
- The result is measured against a baseline, with its limits and failures stated, and a note on how it would be packaged for another company.

For Track 01, which still applies:

- A comparison of at least three architectural models exists before the approach is chosen.
- Permission checks, write operations, failures and reruns are tested, and a second agent is shown reusing the same tools.
- Latency, stability and cost (where measurable) are reported, together with a conclusion on when MCP is the wrong choice.

Three kinds of value must survive: Research Finding, Experimental Evidence, Reusable Asset.

Every artifact needs an owner, a definition of done and verifiable evidence.

## 5. Data boundary

- Use simulated data, public data, or sources that are explicitly permitted.
- Never put sensitive internal information, real credentials or customer data into the POC, logs, test fixtures or commits.
- The repo is public. Internal messages and documents about the product (the mentor's product brief, internal specs and PRDs) stay on the intern's machine, git-ignored in `docs/context/`; public docs describe the product direction only in general terms.
- Never mention a colleague's R&D (their prototypes, documents or results) in docs, ADRs, issues, PRs or commits.
  Every design choice stands on the Lab's own evidence: the program document, public sources, the Lab's probes and tests, or the mentor's review.

## 6. Commands

Check that every relative link in the docs resolves, no em dash slipped in, and file names follow section 8.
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

### Lab POC

The lab is an npm workspace in `lab/` and needs Node 22 or newer.

```
cd lab
npm install
npm run lint
npm test
npm run sr
npm start
```

`npm run lint` type-checks the workspace; `npm test` builds, then runs every `*-test.js` file, including a smoke test of the five services.
`npm run test:oauth-browser` builds, then drives a real Chrome over the demo's HTTPS on its fixed ports; it is separate from `npm test` because it needs a browser and cannot share those ports with another test file.
`npm run test:oauth-docker` builds an image and runs the gateway behind an HTTPS facade and a client container on a private Docker network, then checks discovery, authorize, token, MCP and revoke from inside the client container; it needs Docker running and stops both containers when done, see `lab/oauth-demo/docker/README.md`.
`npm run sr` runs the same tests once and prints one row per requirement SR1-SR8 from `lab/scripts/sr-map.json`; it exits 1 when a requirement has no test or a failing test.
`npm start` opens the gateway on 127.0.0.1:8790, the fake directory on 8791, the fake task list on 8792, the fake leave system on 8794 and the console on 8793.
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
- **Examples come from the Lab.** Use the employee directory and the task list (for example: assign task T-12 to an employee, change a task status, look up an employee's phone number).
  For product questions, tell the same story from the customer's side: who in the company is stuck, what they do today, and what changes for them.
  Use another domain (payments, refunds) only when the Lab cannot show the point, and say why.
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
- **One set of criteria across documents.** All comparisons and proposals judge against the same requirements (currently SR1-SR8 in `rd/problem/prd-ai-platform.md`, until the product PRD replaces them). Do not invent a parallel list. If the set changes, update it at the source.
  Choosing the problem itself uses the eight criteria of `rd/problem/problem-candidates.md`, the only other list.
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
  milestones.md  the phases of the prototype, their tags and conclusions; start here
rd/              the R&D work of the current phase, grouped by topic
  problem/       business pain, problem candidates, requirements (PRD), glossary
  research/      the market and the systems the Lab plugs into: AI platforms, agent action safety, Thổ Thần, Lark, OAuth
  design/        specs and plans for the current build (created with the first spec of a phase)
  evaluation/    how the measurements work; measurement results of every phase in results/
  checks/        scripts that re-verify quoted claims, one per document: <doc-slug>.sh
archive/         documents of closed phases, one folder per phase, see docs/milestones.md
lab/             prototype code
tools/           doc-check and merge-check scripts
scratch/         agent working files and raw captures (git-ignored)
```

Rules:

- Put a document in the folder of its topic. File names carry no number or step.
  Add a new topic folder only when it will hold at least two documents.
- A finding that changes the direction goes into the current phase of `docs/milestones.md`, which links to the detailed document.
- When a phase closes, tag its last commit with the phase name, push the tag, add the phase to `docs/milestones.md`, and move the documents that only this phase used to `archive/<phase>/`.
  A document the next phase still uses stays in `rd/`.
- Files in `archive/` are frozen: only fix their paths and links.
- Reports handed to the program are Lark docs, and the repo keeps no copy. A report links to the repo documents it summarizes.
- File names are lowercase ASCII kebab-case with a short English slug, for example `option-comparison.md`. Content stays Vietnamese.
- Files whose name GitHub fixes (`.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/`) keep that name.
- Two exceptions allow a number or date:
  - `adr-0001-<slug>.md`, never renumbered.
  - A measurement result in `rd/evaluation/results/`: a `.json` summary and a matching `.samples.ndjson.gz`, both named with the measurement date first and the 7 character commit measured last, and written by the command itself.
    `npm run measure` writes `<YYYY-MM-DD>-<scenario>-<target>-<variant>-<commit>`, and `npm run assistant` writes `<YYYY-MM-DD>-assistant-<door>-<job>-<plan>-<commit>`; the target, variant and plan segments are dropped when absent.
- No version or draft markers in file names (`v2`, `final`, `old`). Version history is git. A document that is replaced is deleted, not kept beside the new one.
- A summary page for a document sits next to it with the same slug (`<slug>.md` and `<slug>.html`).
- Every claim that rests on an external quote has a script in `rd/checks/`, named after its document, that can re-verify it. An archived document keeps its script in `archive/<phase>/checks/`.
- Generated files are not committed, except a measurement result in `rd/evaluation/results/` (commit it with the change it measures).

## 9. Issues and pull requests

The remote is `Park-Hip/agentlize-intern` on GitHub.
Plans and decisions live in the repo (ADR, spec, `docs/milestones.md`); issues track the work and link to them.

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
