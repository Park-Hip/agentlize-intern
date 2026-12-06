# Egg Bot

Egg Bot is the packaging prototype: a shift lead hands compensation work to a bot on MausBot the way they would brief a new hire, and the Lab gateway enforces the limit they state in one sentence.

Each version lives in its own folder and keeps everything that version runs on:

- `spec.md`: a copy of the version's Lark spec, which is the official record for the mentor.
- `skills/`: the skills attached to the bot on MausBot.
- `bots/`: the reference bot profile after packaging.
- `deploy/`: the HTTPS stack that runs the gateway and the fake systems next to MausBot.

| Version | Spec (Lark) | Spec (repo copy) | Deployment | Status |
| --- | --- | --- | --- | --- |
| v0.1 | [Spec Egg Bot v0.1](https://ujptln1aq91x.jp.larksuite.com/docx/Y2zkdppdboK1uWxiUVBjsGH4pPh) | [spec.md](v0.1/spec.md) | [deploy/README.md](v0.1/deploy/README.md) | Running on the server, final four-step dry run before handoff |

## Rules

- The Lark doc is the source.
  Every edit to it is copied into `spec.md` in the same pull request, and an edit made in the repo first is applied to Lark before merging.
- The technical notes behind each spec (architecture, build status, risks) stay in [rd/design/packaging-prototype.md](../rd/design/packaging-prototype.md).
- A new version starts as a new folder copied from the previous one, only after the mentor confirms the direction.
  A released version's folder changes only to fix what is running on the server.
- The `lab/` gateway and fake systems are shared by every version; a version's `deploy/` builds them from `lab/`.
