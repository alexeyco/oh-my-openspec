# §8 Crosscutting Concepts

## 8.1 Prompt sources and the frontmatter contract

Four sources feed both hosts: `agents/*.md`, `skills/*/SKILL.md`,
`core/prompts.ts`, and `codex/setup-skill.md`. Every Markdown source starts with
YAML frontmatter, parsed by `parseMarkdown` with the `yaml` package because
vendored skills carry nested keys (`core/markdown.ts:1-5`, `:24-46`).

- A role carries `description` and `mode: subagent`; `color` and `model` are
  rejected (`core/markdown.ts:48-83`).
- A skill carries `name` and `description`; the name must equal its directory or
  the bundle cannot resolve the namespaced skill (`codex/render.ts:123-127`).
- The line breaks of `agents/` and `skills/*/SKILL.md` are load-bearing: the
  Codex phrase table matches byte-verbatim multi-line keys, so both stay out of
  Prettier (`.prettierignore`).

## 8.2 The shared subagent contract

`SUBAGENT_CONTRACT` is one text that tells a role its final message is a report,
that the OpenSpec artifacts are the contract, and that it never runs git write
commands (`core/prompts.ts:24-41`). No role file carries a copy: on OpenCode a
`context` hook pushes it into the system prompt of every role session
(`opencode/index.ts:129-137`); on Codex `renderAgentToml` appends it to
`developer_instructions` (`codex/agents.ts:18`).

## 8.3 The validation report

`openspec_validate` always answers with one text that starts with one of four
states:

| State         | Meaning                                                                  | Decided in                             |
| ------------- | ------------------------------------------------------------------------ | -------------------------------------- |
| `VALID`       | Every item passed, or there was nothing to validate                      | `core/openspec.ts:125-132`             |
| `INVALID`     | Items failed, each violation numbered; or the output could not be parsed | `core/openspec.ts:122-124`, `:128-147` |
| `UNAVAILABLE` | The `openspec` binary is not on PATH; the text offers an install         | `core/openspec.ts:36-38`, `:160-162`   |
| `ERROR`       | The CLI failed without a report, for example an unknown id               | `core/openspec.ts:166-170`             |

`openspec validate` exits non-zero when items fail; the JSON report stays
authoritative (`core/openspec.ts:163-165`).

## 8.4 Generated trees

Two trees are generated and byte-checked on every `make check`:

- `vendor/openspec/`, written by `scripts/sync-vendor.mjs`, verified by the same
  script with `--check`.
- `plugins/oh-my-openspec/`, written by `codex/render.ts`, verified by
  `tests/codex-bundle.test.ts` against a fresh render.

The renderer's rules: the file list is sorted, generated text is LF-only with a
trailing newline, vendored resources are copied byte-for-byte, JSON is
`JSON.stringify(value, null, 2) + "\n"`, and the package version is read once
(`codex/render.ts:9-14`). Both trees are excluded from Prettier, and the remedy
for a failed check is always to regenerate — `make sync` or `make codex` — never
to edit the tree.

## 8.5 Managed files

A role TOML starts with `# managed-by: oh-my-openspec@<version>`. The marker
makes a file machine-owned, whatever version follows `@`
(`codex/install-agents.mjs:44-49`). The installer plans each file before it
writes anything:

| Plan     | Condition                                                     |
| -------- | ------------------------------------------------------------- |
| `copy`   | The target is absent, or differs and `--force` is set         |
| `skip`   | The target is byte-identical                                  |
| `update` | The target differs and carries the marker                     |
| conflict | The target differs without the marker: left untouched, exit 1 |

(`codex/install-agents.mjs:86-126`.) The installer never writes
`~/.codex/config.toml` and never plans a file name it does not own (`:6-8`).

## 8.6 Dependencies

- Runtime: `@opencode/plugin` and `yaml`. `core/` uses Node builtins and `yaml`
  only.
- The bundle runtime has no npm dependencies at all: a TOML emitter for the
  needed subset (`codex/toml.ts:1-3`), newline-delimited JSON-RPC 2.0 over stdio
  (`codex/mcp-server.mjs:3`), and hand-rolled argument parsing
  (`codex/render.ts:333-357`).
- Development: `@fission-ai/openspec` — pinned, and the source the vendoring
  reads — `typescript`, and `@types/node`. Tests use `node:test` and
  `node:assert` only ([CONTRIBUTING.md](../../CONTRIBUTING.md#testing)).

## 8.7 Host adaptation pipeline

A flow skill becomes a Codex skill in four steps (`codex/skills.ts`):

1. The host header `CODEX_SKILL_HEADER` is prepended; it names the dispatch
   tools, the MCP tool, the mention form, and the TOML location (`:29`).
2. The phrase table replaces byte-verbatim, OpenCode-specific sentences with
   their Codex equivalents, per skill and in a pinned order; a key missing from
   the source fails the render (`:62-100`).
3. The token pass swaps every `/omos.<flow>` for `$oh-my-openspec:omos-<flow>`
   (`:109-116`).
4. The residual guard fails the render if any `/omos.` survives (`:153`,
   `codex/render.ts:151-160`).

Vendored skills go through steps 2 to 4 with an empty phrase table and their
frontmatter copied verbatim (`codex/render.ts:120-162`).

## 8.8 Version mirror

`package.json` `version` equals `vendor/openspec/manifest.json` `generatedBy`.
`scripts/sync-vendor.mjs` derives the expected manifest from the installed CLI
package (`:114-119`), and `scripts/check.mjs` fails a pull request where the
mirror is off ([CONTRIBUTING.md](../../CONTRIBUTING.md#publishing)). Dependabot
excludes `@fission-ai/openspec`, so the daily sync pull request is the only path
that moves it ([Deploy and Rollback](../runbook/deploy-and-rollback.md)).

## 8.9 Repository gates

`make check` runs, in order: `format-check`, `spec-check`, `scripts/check.mjs`,
`node scripts/sync-vendor.mjs --check`, `tsc --noEmit`, and `node --test`
(`Makefile` `check`). `scripts/check.mjs` checks six things: `package.json`,
`ROLE_IDS` against `agents/*.md`, the flow skills against `skills/`,
`vendor/openspec` against its manifest, that the docs referenced from the README
and CONTRIBUTING exist, and that nothing pins a model or leaves non-English
content (`scripts/check.mjs:26-220`).

## 8.10 Safety boundaries

- No git writes: the only process any plugin code spawns is `openspec`
  (`core/openspec.ts:21`); `git` is called only by the upstream CLI's own `init`
  inside the vendoring sandbox.
- The installer writes only the seven file names it owns.
- Permissions belong to the host configuration; a prompt instruction is not an
  access-control rule ([Configuration](../runbook/configuration.md)).
