# Domain Docs

Ngày: 2026-12-16. Trạng thái: cấu hình sẵn cho các skill kỹ thuật; sửa trực tiếp file này khi đổi cấu trúc tài liệu miền.

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root: the canonical vocabulary.
  Use these terms exactly and follow the `_Avoid_` lists.
- **`rd/framework.md`**: the current evaluation framework and its operating rules.
- **`rd/decisions/`**: read the ADRs that touch the area you are about to work in.
  ADRs for this repo live in `rd/decisions/` only.
  Do not create `docs/adr/`.

If any of these files do not exist, proceed silently.
Do not flag their absence and do not suggest creating them upfront.
The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

## File structure

Single-context repo:

```
/ 
├── GLOSSARY.md
├── AGENTS.md
├── rd/
│   ├── framework.md
│   └── decisions/
└── system/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`.
Do not drift to synonyms the glossary lists under `_Avoid_`.
Operating rules (how criteria are measured, thresholds, the verdict rule) live in `rd/framework.md`, not in the glossary.

If the concept you need is not in the glossary yet, that is a signal: either you are inventing language the project does not use (reconsider) or there is a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts an existing ADR in `rd/decisions/`, but worth reopening because..._
