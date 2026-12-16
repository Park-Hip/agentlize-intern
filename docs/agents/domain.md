# Domain Docs

Ngày: 2026-12-16. Trạng thái: cấu hình sẵn cho các skill kỹ thuật; sửa trực tiếp file này khi đổi cấu trúc tài liệu miền.

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`rd/framework.md`**: the current evaluation framework and the vocabulary it defines.
- **`rd/decisions/`**: read the ADRs that touch the area you are about to work in.

If any of these files do not exist, proceed silently.
Do not flag their absence and do not suggest creating them upfront.
The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

## File structure

Single-context repo:

```
/ 
├── AGENTS.md
├── rd/
│   ├── framework.md
│   └── decisions/
└── system/
```

## Use the framework's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `rd/framework.md`.
Do not drift to synonyms the framework explicitly avoids.

If the concept you need is not in the framework yet, that is a signal: either you are inventing language the project does not use (reconsider) or there is a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts an existing ADR in `rd/decisions/`, but worth reopening because..._
