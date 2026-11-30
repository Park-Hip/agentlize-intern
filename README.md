# AgentLize Next Gen AI 2026 - Track 01 (AI Platform & MCP)

R&D repository for one problem inside an enterprise AI platform: letting AI work in a company's software on behalf of employees, with the right permission and the right approver.
The platform is meant to be used inside Appota first and then sold to other companies as B2B SaaS.
Program rules and how to work in this repo are in [AGENTS.md](AGENTS.md).

Owner of every artifact in this repo: Phạm Bách Hiệp. Mentor: Kevin.

## Where things are

Start with [the phases](docs/milestones.md): what each phase asked, what it concluded, and what is open now.

The current phase, choosing the problem for the product:

| Topic | Folder | Contents |
| --- | --- | --- |
| Problem | [rd/problem](rd/problem) | [Business pain](rd/problem/business-pain.md), [problem candidates](rd/problem/problem-candidates.md), [PRD - AI Platform](rd/problem/prd-ai-platform.md) with requirements SR1-SR8 of the gateway, [bảng thuật ngữ](rd/problem/glossary.md) |
| Market and systems | [rd/research](rd/research) | [Enterprise AI platforms](rd/research/enterprise-ai-platforms.md), [agent action safety](rd/research/agent-action-safety.md), [Thổ Thần platform](rd/research/tho-than-platform.md), [Lark Open API](rd/research/lark-open-api.md), [OAuth authorization](rd/research/oauth-authorization.md), [external OAuth clients](rd/research/oauth-client-compatibility.md) |
| Evaluation | [rd/evaluation](rd/evaluation) | [How the measurements work](rd/evaluation/measurements-explained.md), and the [results](rd/evaluation/results) of every phase |
| Source checks | [rd/checks](rd/checks) | One script per document that re-opens the cited URLs |
| Reusable asset | [lab](lab) | AI Operations Connector Lab: gateway, fake systems, `/mcp`, OAuth, tests ([README](lab/README.md)) |

Closed phases:

- [archive/research](archive/research): choosing how to connect, the option comparison, the first market survey, MCP overview, and the Thổ Thần probe.
- [archive/baseline](archive/baseline): the first prototype spec, the milestone 1-3 acceptance runs in Thổ Thần, and the Q2 report.
- [archive/write-safety](archive/write-safety): writing once into target systems such as Lark, its options and measurement plan, the OAuth plan, and the open problems list.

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
