# §2 Architecture Constraints

## 2.1 Technical constraints

| Constraint                                                                                                                                                                  | Source                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| The repository needs Node 22.20 or newer: tests and the MCP server import `.ts` files through Node's type stripping.                                                        | `package.json` `engines`, [CONTRIBUTING.md](../../CONTRIBUTING.md) |
| The bundled MCP server needs Node 22.18 or newer; the installer warns on an older one                                                                                       | `codex/install-agents.mjs:27-28`, `:188-190`                       |
| The OpenCode adapter is written against `@opencode/plugin` 2.x (`Plugin.define`, `ctx.agent`, `ctx.skill`, `ctx.command`, `ctx.tool`, hooks `context` and `execute.before`) | `package.json` `dependencies`, `opencode/index.ts`                 |
| `core/` imports Node builtins and `yaml` only; adapters import from `core/`, never the reverse                                                                              | [AGENTS.md](../../AGENTS.md)                                       |
| The `openspec` CLI must be on the PATH of the host process; without it the tool answers `UNAVAILABLE`                                                                       | `core/openspec.ts:21`, `:36-38`                                    |
| The OpenCode tool takes `{ change? }` only; the `cwd` argument exists on Codex alone                                                                                        | `opencode/index.ts:244-253`, `codex/mcp-server.mjs:42-52`          |
| Codex copies only the bundle directory into its plugin cache, so the bundle must be self-contained                                                                          | `codex/render.ts:60-67`                                            |
| Codex has no slash-command surface; skills are invoked by mention                                                                                                           | `codex/skills.ts:36-44`, [README.md](../../README.md#codex-cli)    |
| The `.mcp.json` launch form that works on Codex 0.164.0 is `"cwd": "./"`, relative to the plugin root                                                                       | `codex/manifest.ts:7-12`                                           |
| Vendored skill ids must equal what `openspec init --tools opencode` writes, so both can coexist in one project                                                              | `opencode/index.ts:81-84`, [docs/using-both.md](../using-both.md)  |
| The plugin version equals the vendored OpenSpec version and is machine-owned                                                                                                | [CONTRIBUTING.md](../../CONTRIBUTING.md#publishing), ADR 0004      |
| Vendoring clones the upstream skill sources from GitHub, so `make sync` needs git and network                                                                               | `scripts/sync-vendor.mjs:8-16`                                     |

## 2.2 Organizational constraints

- Upstream OpenSpec owns spec validation; the plugin delegates to the CLI and
  must not re-implement or fork its rules ([AGENTS.md](../../AGENTS.md)).
- The plugin never runs git write commands; committing belongs to the user.
- No model pins anywhere; role frontmatter carries `description` and
  `mode: subagent` only, and `core/markdown.ts:71-76` rejects `model`.
- `vendor/` and `plugins/` are generated: never edited by hand, never
  reformatted (`.prettierignore`).
- All content is in English; no promotional footers or badges in any
  outward-facing text.
- `docs/spec/` is the behavior contract: a behavior change lands in the spec and
  in a test in the same change.
- There is no changelog: merged pull requests and npm history are the record
  ([docs/spec/index.md](../spec/index.md)).
