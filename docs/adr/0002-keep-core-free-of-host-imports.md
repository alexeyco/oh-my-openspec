# Keep `core/` free of host imports

## Context

The frontmatter parsing, the role and vendor loading, the prompt texts, and the
`openspec` CLI wrapper are needed by the OpenCode adapter, by the Codex
renderer, and by the MCP server that ships inside the Codex bundle. The bundle
cannot carry `node_modules`, and the same logic has to run under `node:test`
without a host.

## Decision

`core/` imports Node builtins and the `yaml` package only. The adapters import
from `core/`; `core/` never imports from `opencode/`, `codex/`, or `plugins/`
([AGENTS.md](../../AGENTS.md)). The bundle ships `core/openspec.ts` as a
verbatim copy next to the MCP server, which is the only way that program can
reach it from the plugin cache (`codex/render.ts:60-69`, `:244-254`).

## Status

Accepted. Reconstructed on 2026-12-12 from [AGENTS.md](../../AGENTS.md),
`core/`, and `codex/render.ts`.

## Consequences

- Every module in `core/` is tested with files, strings, and a stubbed process;
  no test needs a host.
- The MCP server on Codex and the tool on OpenCode produce the same report
  because they call the same `validateProject`.
- Anything that needs a host API — registration, hooks, sessions — belongs to an
  adapter and is tested less thoroughly, because no host runs in the tests (§11,
  item 2).
