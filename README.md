# AgentLize Next Gen AI 2026 - AI agent evaluation R&D

R&D repository of the AgentLize Next Gen AI 2026 internship (Appota Group).
The current problem, since 2026-12-09, is a general method to evaluate the quality of AI agents and a system that scores any agent against it.
Program rules and how to work in this repo are in [AGENTS.md](AGENTS.md).

## Where things are

- [GLOSSARY.md](GLOSSARY.md): canonical terms for agent evaluation and the synonyms to avoid.
- [rd](rd/README.md): the R&D loop, with the current [evaluation framework](rd/framework.md), the [questions](rd/questions.md) and their [answers](rd/answers/README.md).
- [system](system/README.md): code of the evaluation system; v0.1 holds the report contract, a simulated report and a guided web UI over it.

Every document, prototype and the Lab module of the earlier scope is frozen in `archive/`.
Each archived phase is marked with a git tag, so `git show <tag>:<path>` opens the exact snapshot.

- [archive/product](archive/product) (tag `product`): the packaging problem and its research, the Egg Bot v0.1 prototype on MausBot, the bot-builder UI prototype, the Lab control gateway with its fake systems, and ADR-0001 to ADR-0013.
- [archive/write-safety](archive/write-safety) (tag `write-safety`): writing once into target systems such as Lark, the OAuth plan and MausBot compatibility studies, the old PRD with requirements SR1-SR8, and the open problems list.
- [archive/baseline](archive/baseline) (tag `baseline`): the first prototype spec, the milestone 1-3 acceptance runs in Thổ Thần, outbox crash benchmarks, and the Q2 report.
- [archive/research](archive/research) (tag `research`): choosing how to connect, the option comparison, the first market survey, MCP overview, and the Thổ Thần probe.

Other places:

- [docs/program](docs/program): the official 8 week program text.
- `docs/context/`: Appota company context, kept local and git-ignored because it transcribes internal material.

Reports handed to the program are Lark docs; the repo keeps no copy.

## Commands

```
python tools/check-docs.py    # links, em dash, file names, R&D loop rules
python tools/check-merge.py   # conflicts with main and with open PRs
python system/report/check-report.py   # report files match the schema and the verdict rule
npm run check-ui --prefix system       # the UI in real Chrome: six-step flow, tour, phone and dark mode
```
