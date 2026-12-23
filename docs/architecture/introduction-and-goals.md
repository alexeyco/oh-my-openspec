# §1 Introduction and Goals

## 1.1 What the project is

`oh-my-openspec` is an OpenCode plugin that runs OpenSpec changes through a
multi-agent flow, plus a generated Codex CLI plugin that delivers the same flow
to Codex. The npm package is version 2.4.0.

The plugin holds no orchestration code. It registers prompts and leaves the
orchestration to the host's model:

- seven role subagents, read from `agents/*.md` (`core/roles.ts:8-16`);
- eighteen skills on OpenCode: five flow skills from `skills/` and thirteen
  vendored upstream OpenSpec skills from `vendor/openspec/skills/`
  (`opencode/index.ts:44-50`, `:96-122`);
- six commands — `/omos.init`, `/omos.plan`, `/omos.quick`, `/omos.apply`,
  `/omos.archive`, and `/omos.retro` — each one prompt builder plus a bound
  skill (`opencode/index.ts:160-227`);
- one tool, `openspec_validate`, which runs the upstream `openspec` CLI
  (`opencode/index.ts:235-262`).

A `context` hook injects one shared `SUBAGENT_CONTRACT` into every role session,
and an `execute.before` hook forces role dispatches into the background so the
orchestrator can run waves (`opencode/index.ts:129-143`).

For Codex, `make codex` renders the same sources into a self-contained plugin
bundle under `plugins/oh-my-openspec/` — twenty skills and their resources — and
a test byte-compares the committed bundle against a fresh render
(`tests/codex-bundle.test.ts:310-337`).

## 1.2 Quality goals

| ID  | Goal                                                     | Where it holds   |
| --- | -------------------------------------------------------- | ---------------- |
| Q1  | One source per artifact; every host reads a render of it | ADR 0001, §10 Q1 |
| Q2  | The same behavior on OpenCode and Codex                  | ADR 0005, §10 Q2 |
| Q3  | Gates are mechanical, not hoped for in a prompt          | ADR 0003, §10 Q3 |
| Q4  | Upstream OpenSpec owns the validation rules              | ADR 0003, §10 Q4 |
| Q5  | The plugin never runs a git write command                | §8, §10 Q5       |
| Q6  | Generated trees are deterministic and provably fresh     | ADR 0001, §10 Q6 |
| Q7  | Roles inherit the session model; no pins in the sources  | §8, §10 Q7       |

Q1, Q3, and Q6 carry the most weight: the bundle and the vendor tree are only
trustworthy because a test can prove they equal a fresh generation.

## 1.3 Stakeholders

- **User** — runs the orchestrator session, interviews with it, and stays the
  only party that commits. Needs a flow that stops at a failed gate.
- **OpenCode** — loads the npm package and provides the plugin API the adapter
  calls.
- **Codex CLI** — loads the generated bundle from this repository's marketplace
  and provides `spawn_agent` dispatch and the MCP client.
- **Upstream OpenSpec** — owns the CLI, the validation rules, and the workflow
  skills this plugin vendors.
- **Maintainer** — runs the release: the daily vendor-sync pull request, the
  version tag, and npm.
- **Contributor** — edits prompts or code and needs `make check` to catch a
  stale generated tree.
