# AgentLize Next Gen AI 2026 - enterprise AI platform R&D

R&D repository for one problem inside an enterprise AI platform: letting employees in any department package their work into bots, share them, and dare to hand them real work.
The project starts from users and business value; the control gateway built in earlier phases is now a secondary module.
The platform is meant to be used inside Appota first and then sold to other companies as B2B SaaS.
Program rules and how to work in this repo are in [AGENTS.md](AGENTS.md).

Owner of every artifact in this repo: Phạm Bách Hiệp. Mentor: Kevin.

## Where things are

Start with [the phases](docs/milestones.md): what each phase asked, what it concluded, and what is open now.

The current phase, the product problem:

| Topic | Folder | Contents |
| --- | --- | --- |
| Problem | [rd/problem](rd/problem) | [The problem](rd/problem/problem-statement.md), [business pain](rd/problem/business-pain.md), [bảng thuật ngữ](rd/problem/glossary.md) |
| Market | [rd/research](rd/research) | [Enterprise AI platforms](rd/research/enterprise-ai-platforms.md), [agent action safety](rd/research/agent-action-safety.md), [knowledge packaging](rd/research/knowledge-packaging.md), [bot-building practices](rd/research/bot-building-practices.md) |
| Design | [rd/design](rd/design) | [Packaging framework](rd/design/packaging-framework.md), [game compensation case](rd/design/game-compensation-case.md), [packaging prototype](rd/design/packaging-prototype.md) |
| Evaluation | [rd/evaluation](rd/evaluation) | [How the lab measurements work](rd/evaluation/measurements-explained.md), and the [results](rd/evaluation/results) of every phase |
| Source checks | [rd/checks](rd/checks) | One script per document that re-opens the cited URLs |
| Prototype | [prototype](prototype) | Packaging prototype assets and [HTTPS deployment stack](prototype/deploy/README.md) next to MausBot |
| Lab module | [lab](lab) | The frozen control gateway, fake systems, `/mcp`, OAuth and tests ([README](lab/README.md)); used only when a demo needs it |

Closed phases:

- [archive/research](archive/research): choosing how to connect, the option comparison, the first market survey, MCP overview, and the Thổ Thần probe.
- [archive/baseline](archive/baseline): the first prototype spec, the milestone 1-3 acceptance runs in Thổ Thần, and the Q2 report.
- [archive/write-safety](archive/write-safety): writing once into target systems such as Lark, its options and measurement plan, the OAuth plan and studies, the Thổ Thần and Lark Open API studies, the old PRD with requirements SR1-SR8, and the open problems list.

Other places:

- [docs/adr](docs/adr): one file per architecture decision.
- [docs/program](docs/program): the official 8 week program text.
- [docs/context](docs/context): Appota AI ecosystem.

Reports handed to the program are Lark docs; the repo keeps no copy.

## Commands

```
python tools/check-docs.py    # links, em dash, file names
python tools/check-merge.py   # conflicts with main and with open PRs
```
