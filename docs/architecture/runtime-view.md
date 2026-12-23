# §6 Runtime View

## 6.1 OpenCode loads the plugin

```mermaid
sequenceDiagram
  participant H as OpenCode host
  participant A as opencode/index.ts
  participant R as core/roles.ts
  participant V as core/vendor.ts
  H->>A: import the default export, call setup(ctx)
  A->>R: loadRoles(agents/)
  R-->>A: seven RoleAsset, sorted by id
  A->>V: loadVendorManifest(), listVendoredSkillIds()
  V-->>A: manifest and directories on disk
  A->>H: ctx.agent.transform — seven subagents
  A->>H: ctx.skill.transform — eighteen skills, then ctx.skill.reload()
  A->>H: ctx.session.hook(context)
  A->>H: ctx.tool.hook(execute.before)
  A->>H: ctx.command.transform — six commands, then ctx.command.reload()
  A->>H: ctx.tool.transform — openspec_validate, then ctx.tool.reload()
```

1. The entry resolves through `package.json` `exports` to `opencode/index.ts`; a
   local directory install goes through the `index.ts` shim (`index.ts:1`).
2. `loadRoles` reads every `agents/*.md`; the file name is the role id and
   `validateRoleDoc` enforces the frontmatter contract (`core/roles.ts:26-40`,
   `core/markdown.ts:48-83`).
3. The vendored tree must match its manifest — same count, same order — or setup
   throws
   `oh-my-openspec: vendor/openspec tree does not match its manifest — run `make
   sync` (`opencode/index.ts:85-94`).
4. Skills are added with
   `Skill.Info.make({ id, name, description, path, content })`, where `content`
   is the body without its frontmatter (`opencode/index.ts:96-122`).
5. The `context` hook pushes `SUBAGENT_CONTRACT` into `event.system` whenever
   `event.agent` names a role (`:129-137`).
6. The `execute.before` hook passes every `subagent` or `task` call through
   `forceBackgroundEvent`, which sets `background: true` for a role target and
   returns the input untouched otherwise (`:141-143`,
   `opencode/background.ts:39-65`).
7. The tool runs `validateProject` with
   `cwd = ctx.location?.directory ?? process.cwd()` — the directory OpenCode
   reports as the session location — and an optional change id (`:60`,
   `:254-260`).

## 6.2 `/omos.plan <idea>` end to end

```mermaid
sequenceDiagram
  participant U as User
  participant O as Orchestrator session
  participant S as Role subagent
  participant T as openspec_validate
  participant C as openspec CLI
  U->>O: /omos.plan add search
  O->>O: planInstruction(text), prompt with skill omos-plan
  O->>S: subagent omos-researcher — background forced
  S-->>O: report, contract injected into its system prompt
  O->>S: omos-planner, then omos-critic, until the artifacts stand
  O->>T: openspec_validate({ change })
  T->>C: spawn openspec validate change --json
  C-->>T: JSON report, non-zero exit when items fail
  T-->>O: VALID, INVALID, UNAVAILABLE, or ERROR line
```

- The command calls
  `ctx.session.prompt({ text: planInstruction(text), skills: [{ id: "omos-plan" }] })`;
  the host runs the skill body as the orchestrator's instructions
  (`opencode/index.ts:172-182`).
- The flows live in `skills/*/SKILL.md` and dispatch roles through the host's
  `subagent` tool; the plugin only forces the background flag.
- `validateProject` runs `openspec validate <id> --json`, or
  `validate --all --json` without an id (`core/openspec.ts:152-159`).
- A missing CLI answers `UNAVAILABLE:` with an install offer (`:36-38`,
  `:160-162`); unparseable output answers
  `INVALID: could not parse openspec validate output` (`:122-124`); a failure
  with no report answers `ERROR: openspec … failed: …` (`:166-170`); otherwise
  the report is `VALID: N item(s) passed` or `INVALID: N of M item(s) failed`
  with numbered violations (`:128-147`).
- `/omos.archive` binds `openspec-archive-change` for zero or one id and
  `openspec-bulk-archive-change` for two or more (`core/prompts.ts:130-139`).

## 6.3 `make codex` renders the bundle

1. Read `package.json` `version` once; it feeds `plugin.json` and the
   `# managed-by:` markers (`codex/render.ts:71-80`).
2. Render every file in memory: two manifests and the icon, seven role TOMLs,
   five flow skills through `renderFlowSkill`, `omos-setup`, the `omos-archive`
   wrapper from `core/prompts.ts`, the thirteen vendored skills through the
   substitution pipeline and their nested resources verbatim, the MCP server
   with its import rewritten, and two verbatim copies (`:204-263`).
3. Sort by path, refuse a CR in generated text, and add a missing trailing
   newline to generated text (`:294-310`).
4. Prepare the output directory: create it, reuse it when empty, refuse a
   non-bundle directory, wipe and recreate a bundle (`:269-287`).
5. Write the files (`:312-315`).

## 6.4 Codex installs and runs the flow

```mermaid
sequenceDiagram
  participant U as User
  participant X as Codex CLI
  participant G as Git marketplace
  participant M as mcp-server.mjs
  participant I as install-agents.mjs
  U->>X: codex plugin marketplace add alexeyco/oh-my-openspec
  X->>G: read .agents/plugins/marketplace.json
  U->>X: codex plugin add oh-my-openspec@oh-my-openspec
  X->>X: copy plugins/oh-my-openspec into the plugin cache
  X->>M: start from .mcp.json, cwd is the plugin root
  U->>X: $omos-setup
  X->>I: run assets/install-agents.mjs
  I-->>U: copied, skipped, updated, or refused per file
  U->>X: $oh-my-openspec:omos-plan add search
  X->>M: tools/call openspec_validate({ cwd, change })
```

- The server starts with its working directory at the plugin root, which is why
  the tool takes an explicit `cwd` and falls back to `process.cwd()`
  (`codex/mcp-server.mjs:13-18`, `:189`).
- The installer plans each of the seven files as `copy`, `skip`, `update`, or a
  refused conflict by comparing bytes and the `# managed-by: oh-my-openspec@`
  first line; a refusal exits 1, a usage error exits 2
  (`codex/install-agents.mjs:86-134`).
- Role dispatch uses `spawn_agent`, `send_input`, `wait_agent`, and
  `close_agent`; the bundle ships no hooks and no slash aliases
  (`codex/manifest.ts:5-7`, [README.md](../../README.md#codex-cli)).

## 6.5 The daily vendor sync

1. `.github/workflows/vendor-sync.yml` installs `@fission-ai/openspec@latest`
   and runs `scripts/sync-vendor.mjs` (lines 25–27).
2. The script prepares a throwaway HOME and project, configures the custom
   profile with the explicit twelve-workflow list, runs
   `openspec init --tools opencode --scope project`, and copies
   `.agents/skills/` byte-identically into `vendor/openspec/skills/`;
   `manifest.json` records the package, the CLI version, and the skill list
   (`scripts/sync-vendor.mjs:8-19`).
3. The workflow mirrors `manifest.generatedBy` into `package.json` `version`,
   runs `make codex`, and opens a pull request on `chore/vendor-openspec-skills`
   when the tree or the mirror changed
   (`.github/workflows/vendor-sync.yml:29-83`).
4. Every pull request runs `make check`, which includes
   `node scripts/sync-vendor.mjs --check`: any drift between the installed CLI,
   the manifest, and the tree fails the build without writing (`Makefile`
   `check`, `scripts/sync-vendor.mjs:5-6`).
