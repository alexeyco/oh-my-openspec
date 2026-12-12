# Ship a self-contained Codex bundle with its own MCP server

## Context

Codex CLI loads plugins from a marketplace and copies only the plugin directory
into its cache; nothing outside that directory resolves at run time. Codex has
agents as TOML files under `~/.codex/agents/`, asynchronous subagents reached
through `spawn_agent`, and no slash-command surface for a plugin's commands. The
validation tool is still needed, and it must validate the session's project, not
the plugin cache.

## Decision

`make codex` renders `plugins/oh-my-openspec/` as one self-contained directory:
two manifests, twenty skills, seven role TOMLs, the icon, an installer, a
dependency-free stdio MCP server, and a verbatim copy of `core/openspec.ts` for
the server to import (`codex/render.ts:200-259`). `.mcp.json` starts the server
with `"cwd": "./"`, the launch form recorded as the only working one; because
that makes the plugin root the server's working directory, the tool takes an
optional absolute `cwd` and falls back to `process.cwd()`
(`codex/manifest.ts:7-12`, `codex/mcp-server.mjs:13-18`). Skills are invoked by
mention, `$oh-my-openspec:omos-*`; the renderer fails on any `/omos.` alias left
in a body (`codex/skills.ts:36-44`). The installer writes only the seven TOMLs,
marked `# managed-by: oh-my-openspec@<version>`, and never overwrites a file it
did not create (`codex/install-agents.mjs:1-13`).

## Status

Accepted. Reconstructed on 2026-12-12 from `codex/`,
`.agents/plugins/marketplace.json`, and [README.md](../../README.md#codex-cli).

## Consequences

- One vendor sync refreshes both hosts, and one test proves the bundle equals a
  fresh render.
- The bundle carries no npm dependency, so its TOML emitter, its JSON-RPC
  framing, and its argument parsing are hand-rolled and tested in this
  repository.
- The bundled server imports TypeScript directly, which sets the Node 22.18
  floor for Codex users.
- The same tool has two schemas — `{ change? }` on OpenCode, `{ change?, cwd? }`
  on Codex — and a test pins the Codex one to the OpenCode registration so the
  difference stays limited to `cwd`.
- Acceptance on a real Codex CLI is a manual checklist
  ([README.md](../../README.md#codex-cli)); no host runs in CI.
