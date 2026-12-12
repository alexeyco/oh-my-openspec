# Delegate validation to the upstream `openspec` CLI

## Context

OpenSpec changes and specifications have rules: required sections, delta
formats, scenario wording. Those rules belong to upstream OpenSpec and change
with its releases. A plugin that re-implemented them would fork the rules and
age with every upstream release. The flows still need a gate that does not
depend on the model's own judgment.

## Decision

The plugin exposes one tool, `openspec_validate`, which runs
`openspec validate <id> --json` or `openspec validate --all --json` in the
session's project directory and formats the JSON report into one text: `VALID`,
`INVALID` with numbered violations, `UNAVAILABLE` when the binary is missing, or
`ERROR` when the CLI failed without a report (`core/openspec.ts:116-172`). The
plugin must not re-implement or fork the rules ([AGENTS.md](../../AGENTS.md)).
OpenCode registers the tool directly (`opencode/index.ts:235-262`); Codex gets
it from the bundled MCP server (`codex/mcp-server.mjs`).

## Status

Accepted. Reconstructed on 2026-12-12 from `core/openspec.ts`,
`opencode/index.ts`, and [AGENTS.md](../../AGENTS.md).

## Consequences

- A new upstream rule applies the moment the user's CLI updates; the plugin
  needs no release.
- The gate depends on `openspec` being on the PATH of the host process. When it
  is not, every gate answers `UNAVAILABLE` with an install offer.
- The report format depends on the CLI's `--json` shape. The parser reads it
  defensively (`core/openspec.ts:61-63`), and the tests run the gate against a
  stub binary on PATH (`tests/openspec.test.ts:1-2`), so a changed shape is
  noticed on a real project first.
- The validation the flows talk about is whatever the user's CLI version checks,
  not what the vendored skills describe, when the two differ.
