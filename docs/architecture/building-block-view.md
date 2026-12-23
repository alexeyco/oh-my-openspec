# §5 Building Block View

## 5.1 Level 1 — the package

```mermaid
flowchart TB
  subgraph SRC["Prompt sources"]
    A["agents/*.md — seven roles"]
    K["skills/*/SKILL.md — five flows"]
    SS["codex/setup-skill.md"]
  end
  subgraph CORE["core/ — Node builtins and yaml only"]
    M["markdown.ts"]
    R["roles.ts"]
    V["vendor.ts"]
    O["openspec.ts"]
    PR["prompts.ts"]
  end
  subgraph OC["opencode/ — OpenCode adapter"]
    I["index.ts"]
    BG["background.ts"]
  end
  subgraph CX["codex/ — renderer and bundle runtime"]
    RE["render.ts"]
    SK["skills.ts"]
    AG["agents.ts"]
    TM["toml.ts"]
    MF["manifest.ts"]
    MC["mcp-server.mjs"]
    IA["install-agents.mjs"]
  end
  H["OpenCode host"] --> I
  I --> CORE
  I --> BG
  RE --> CORE
  RE --> SRC
  SV["scripts/sync-vendor.mjs"] --> VD["vendor/openspec/ — generated"]
  RE --> VD
  RE --> PL["plugins/oh-my-openspec/ — generated"]
```

| Block                     | Responsibility                                                                             | Size                | Proven by                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `index.ts`                | Entry shim for local directory installs                                                    | 2 lines             | —                                                                                                                          |
| `opencode/`               | The OpenCode adapter: registers roles, skills, commands, the tool, and the two hooks       | 331 lines           | `tests/opencode.test.ts`, `tests/background.test.ts`                                                                       |
| `core/`                   | Host-agnostic logic: frontmatter, role and vendor loading, prompt texts, CLI wrapper       | 558 lines           | `tests/markdown.test.ts`, `tests/roles.test.ts`, `tests/prompts.test.ts`, `tests/openspec.test.ts`, `tests/vendor.test.ts` |
| `codex/`                  | The bundle renderer and the two programs that ship inside the bundle                       | 1 513 lines         | `tests/codex-*.test.ts`                                                                                                    |
| `agents/`                 | Seven role prompts                                                                         | 7 files, 506 lines  | `tests/assets.test.ts`                                                                                                     |
| `skills/`                 | Five flow skills                                                                           | 5 files, 569 lines  | `tests/assets.test.ts`                                                                                                     |
| `codex/setup-skill.md`    | The source of the `$omos-setup` skill                                                      | 1 file              | `tests/codex-skills.test.ts`                                                                                               |
| `vendor/openspec/`        | Generated: thirteen upstream skills with resources and `manifest.json`                     | 19 files            | `tests/assets.test.ts`, `scripts/sync-vendor.mjs --check`                                                                  |
| `plugins/oh-my-openspec/` | Generated: the Codex bundle                                                                | 38 files            | `tests/codex-bundle.test.ts`                                                                                               |
| `scripts/`                | Repository gates: `check.mjs`, `sync-vendor.mjs`, `check-comparison.mjs`, `spec-check.mjs` | 1 965 lines         | `tests/comparison.test.ts`, `make check`                                                                                   |
| `tests/`                  | `node:test` suites, TypeScript through type stripping                                      | 15 files, 183 tests | `npm test`                                                                                                                 |

## 5.2 Level 2 — `core/`

| Module        | Exports                                                                                      | Used by                                                                                 |
| ------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `markdown.ts` | `parseMarkdown`, `validateRoleDoc`, `validateSkillDoc`                                       | both adapters, `scripts/check.mjs` reads the same frontmatter shape with its own parser |
| `roles.ts`    | `ROLE_IDS`, `loadRoles` — `agents/*.md` sorted by id                                         | `opencode/index.ts`, `codex/render.ts`                                                  |
| `prompts.ts`  | Six command descriptions, six `*Instruction` builders, `archiveSkillId`, `SUBAGENT_CONTRACT` | `opencode/index.ts`, `codex/skills.ts`, `codex/render.ts`                               |
| `openspec.ts` | `runOpenspec`, `parseValidation`, `formatValidation`, `validateProject`                      | `opencode/index.ts`, `codex/mcp-server.mjs`                                             |
| `vendor.ts`   | `loadVendorManifest`, `listVendoredSkillIds`, `VENDOR_ROOT`                                  | `opencode/index.ts`                                                                     |

`loadRoles` and the instruction builders are pure reads of files and strings;
`validateProject` is the only function in the package that spawns a process
(`core/openspec.ts:21`).

## 5.3 Level 2 — `codex/`

| Module               | Role in the bundle                                                                                                    | Copied or rendered           |
| -------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `render.ts`          | `renderBundle({ out })`: computes every file, then writes the sorted tree                                             | stays in the repo            |
| `skills.ts`          | Renders the five flow skills, the `omos-archive` wrapper, and `omos-setup`; holds the phrase table and the token pass | stays in the repo            |
| `agents.ts`          | Renders one role as a TOML document with the contract baked in                                                        | stays in the repo            |
| `toml.ts`            | A TOML emitter for the subset the bundle needs                                                                        | stays in the repo            |
| `manifest.ts`        | Renders `.codex-plugin/plugin.json` and `.mcp.json`                                                                   | stays in the repo            |
| `mcp-server.mjs`     | The stdio MCP server exposing `openspec_validate` with a `cwd` argument                                               | copied, one import rewritten |
| `install-agents.mjs` | Installs the role TOMLs into `~/.codex/agents/`                                                                       | copied verbatim              |

## 5.4 Level 3 — the generated bundle

```text
plugins/oh-my-openspec/
├── .codex-plugin/plugin.json     rendered by codex/manifest.ts
├── .mcp.json                     rendered by codex/manifest.ts
├── assets/
│   ├── agents/omos-*.toml        seven, rendered by codex/agents.ts
│   ├── icon.svg                  copied from codex/assets/icon.svg
│   ├── install-agents.mjs        verbatim copy
│   ├── mcp-server.mjs            copy, one import rewritten
│   └── openspec-core.ts          verbatim copy of core/openspec.ts
├── skills/<id>/SKILL.md          twenty: omos-init, omos-plan, omos-quick,
                                  omos-apply, omos-retro, omos-archive,
                                  omos-setup, and thirteen vendored
└── skills/<id>/references/       vendored resources where present
```

The renderer computes all content before it touches the output directory
(`codex/render.ts:16-18`), wipes a directory only when it already holds a bundle
(`:269-287`), and writes generated text LF-only with a trailing newline, copying
vendored resources byte-for-byte (`:302-315`).
