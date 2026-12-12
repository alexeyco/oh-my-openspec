# §3 Context and Scope

## 3.1 Business context

```mermaid
flowchart LR
  U["User — orchestrator session"] --> OC["OpenCode"]
  U --> CX["Codex CLI"]
  subgraph R["oh-my-openspec repository"]
    P["npm package — OpenCode plugin"]
    B["Codex bundle — plugins/oh-my-openspec"]
  end
  OC --> P
  CX --> B
  P --> CLI["openspec CLI — validate"]
  B --> CLI
  P --> FS["Project openspec/ directory"]
  B --> FS
  CLI --> FS
  M["Maintainer"] --> R
  R --> NPM["npm registry"]
  R --> GH["GitHub — marketplace, releases, issues"]
```

- **User** — invokes a flow and reads the final report.
- **OpenCode, Codex CLI** — the two hosts. Each loads the same prompts through
  its own adapter.
- **Upstream OpenSpec** — the `openspec` CLI validates the project's `openspec/`
  directory; its published skills are vendored into this package.
- **npm, GitHub** — npm serves the OpenCode package; GitHub serves this
  repository as the Codex marketplace and records releases.

## 3.2 External interfaces

| Partner        | Interface                                                                                                         | Direction   | In the code                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------ |
| OpenCode       | The package's default export, `Plugin.define({ id, setup })`                                                      | inbound     | `opencode/index.ts:56-58`, `index.ts`                              |
| OpenCode       | Agents, skills, commands, tools, hooks, and `ctx.session.prompt` through `ctx`                                    | outbound    | `opencode/index.ts:68-264`                                         |
| Codex CLI      | `.codex-plugin/plugin.json`, `.mcp.json`, `skills/<id>/SKILL.md`                                                  | inbound     | `codex/manifest.ts`, `codex/skills.ts`                             |
| Codex CLI      | `~/.codex/agents/omos-*.toml`, written by the installer or `$omos-setup`                                          | outbound    | `codex/agents.ts:13-25`, `codex/install-agents.mjs`                |
| Codex CLI      | MCP over stdio, newline-delimited JSON-RPC 2.0, protocol `2024-11-05`                                             | inbound     | `codex/mcp-server.mjs:23`, `:117-119`                              |
| `openspec` CLI | `openspec validate <id> --json` or `openspec validate --all --json`                                               | outbound    | `core/openspec.ts:152-159`                                         |
| `openspec` CLI | `config set profile custom`, `config set workflows`, `init --tools opencode --scope project`, in a throwaway HOME | outbound    | `scripts/sync-vendor.mjs:8-16`                                     |
| Filesystem     | `agents/`, `skills/`, `vendor/openspec/`, `package.json`, `~/.codex/agents/`                                      | read, write | `core/roles.ts:26-40`, `codex/install-agents.mjs`                  |
| npm registry   | `npm publish --provenance`; registry queries for the comparison check                                             | outbound    | `.github/workflows/publish.yml:26`, `scripts/check-comparison.mjs` |
| GitHub         | Marketplace source, releases, and the `comparison-drift` issue                                                    | outbound    | `.agents/plugins/marketplace.json`, `scripts/check-comparison.mjs` |

## 3.3 In scope

- Registering the roles, skills, commands, and the validation tool on OpenCode.
- Rendering the Codex bundle from the same sources, and installing its roles.
- Vendoring the upstream skills and proving the copy is fresh.
- The repository gates behind `make check`.

## 3.4 Out of scope

- The orchestration itself: it lives in the prompts and is executed by the
  host's model.
- Validation rules: delegated to the upstream CLI (ADR 0003).
- Git writes of any kind.
- Writing anywhere on the user's machine other than the seven managed TOML files
  under `~/.codex/agents/`.
