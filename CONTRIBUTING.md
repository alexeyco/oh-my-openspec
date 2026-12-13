# Contributing

## Proposing a change

Open a pull request against `master` and fill in the pull request template: the
purpose and scope of the change, and the verification you ran.

## Branch naming

- Never push to `master`.
- Use `type/<kebab-desc>` for branch names, with a type of `feat`, `fix`,
  `docs`, `refactor`, `test`, or `chore`.

## Commit messages

No conventional prefixes (`feat:`, `fix:`, …). Write the subject in the past
tense, for example `Added omos-plan skill`,
`Fixed validateProject empty-report check`. Keep the subject under 72 characters
and write no description body.

## Validation

`make check` is the command a change must pass, and CI runs the same target. It
verifies the Markdown formatting, runs `scripts/check.mjs`, verifies the
vendored OpenSpec skills against the pinned CLI, typechecks the plugin, and runs
the test suite. It installs the dependencies with `npm ci` when `package.json`
or `package-lock.json` changed:

```sh
make check
```

Tests require Node 22.20 or newer (default type stripping). `make fmt` formats
every source file and `make format` only the Markdown; run the matching one
before committing.

## Development

Test locally without publishing (local installs are not copied, edits are live):

```sh
# sandbox opencode.jsonc
{ "plugins": ["/absolute/path/to/oh-my-openspec"] }
```

Point OpenCode at the absolute path; edits take effect on the next session or
`/reload` — no copying, no reinstall. The full local setup for both hosts, with
the first-run proof and the reset, is in
[Run Locally](docs/runbook/run-locally.md).

- Keep `package.json` `files` in sync when adding paths. Assets are read at
  runtime relative to `import.meta.dirname`.
- Permission/tool scoping is intentionally absent from agent frontmatter —
  behavior is bounded by role prompt + injected `SUBAGENT_CONTRACT` + the
  OpenSpec artifacts themselves.

## Vendored OpenSpec skills

`vendor/openspec/` is generated, never hand-edited:

- `make sync` runs `scripts/sync-vendor.mjs`: it drives the CLI pinned in
  `devDependencies` (`@fission-ai/openspec`), renders all workflow skills for
  the `opencode` tool into a throwaway project, and copies them
  byte-identically.
- `scripts/sync-vendor.mjs --check` (part of `make check`) fails when the tree
  drifts from the pinned CLI version.
- Sandbox generation requires git and network access to GitHub: CLI ≥ 2.1 clones
  the skill sources (`git clone --depth 1 --branch v<version>`) in the fresh
  sandbox on every `make sync` and `--check` run.
- A daily CI workflow installs the latest CLI, runs `make sync`, mirrors the new
  CLI version into the plugin `version`, re-renders the Codex bundle after the
  mirror (the bundle's `plugin.json` and role TOML markers carry the plugin
  version), and opens a PR when anything changes.
  Dependabot deliberately **excludes** `@fission-ai/openspec` — dependency bump,
  re-vendor, and version mirror must land atomically in that PR.
- When an upstream adds a workflow, a sync PR teaches the plugin about it
  without a code change: the plugin discovers vendored skills from
  `vendor/openspec/manifest.json`, not a hardcoded list.

The release that ships a sync and its rollback are in
[Deploy and Rollback](docs/runbook/deploy-and-rollback.md); the daily review and
the monthly comparison check are in
[Routine Operations](docs/runbook/routine-operations.md).

## Layout

```
oh-my-openspec/
├── index.ts                     # shim: export { default } from "./opencode/index.ts"
├── package.json                 # opencode plugin (exports "." → ./opencode/index.ts)
├── core/                        # framework-agnostic logic
│   ├── markdown.ts              # frontmatter parse/validate (uses `yaml` package)
│   ├── roles.ts                 # load agents/*.md into RoleAsset[]
│   ├── vendor.ts                # vendored-skills manifest + on-disk discovery
│   ├── openspec.ts              # openspec CLI wrapper + validation report formatting
│   └── prompts.ts               # command instruction texts + SUBAGENT_CONTRACT
├── opencode/
│   ├── index.ts                 # plugin entry: agents + skills + commands + contract injection + openspec_validate
│   └── background.ts            # forceBackgroundEvent pure helper
├── agents/                      # 7 role definitions, shared markdown
│   ├── omos-researcher.md       # facts + quality bar (read-only)
│   ├── omos-planner.md          # change artifacts (plan) / baseline specs (baseline) / wave table (waves)
│   ├── omos-critic.md           # mechanical + editorial review: CLEAN or NEEDS-FIX
│   ├── omos-implementer.md      # exactly one task group
│   ├── omos-verifier.md         # scenarios verified by execution
│   ├── omos-reviewer.md         # diff vs proposal, spec delta, design
│   └── omos-retrospector.md     # run evidence → ≤8 cited prompt defects
├── skills/
│   ├── omos-init/SKILL.md       # flow: discovery → capability map → baseline specs → critique → approval
│   ├── omos-plan/SKILL.md       # flow: interview → research → draft → critique → validate
│   ├── omos-quick/SKILL.md      # flow: short interview → focused research → plan → apply
│   ├── omos-apply/SKILL.md      # flow: waves → verify → review → report
│   └── omos-retro/SKILL.md      # flow: evidence bundle → retrospector → relay
├── codex/                       # Codex bundle sources: render.ts, skills.ts, agents.ts, toml.ts,
│                                # manifest.ts, mcp-server.mjs, install-agents.mjs, setup-skill.md
├── plugins/oh-my-openspec/      # GENERATED — the Codex plugin bundle, via `make codex`
├── vendor/openspec/             # GENERATED — skills/ + manifest.json, via `make sync`
├── docs/
│   ├── spec/                    # behavior specification (docs/spec/index.md)
│   ├── architecture/            # arc42 document + adr/ (the decisions)
│   ├── runbook/                 # configuration, local setup, release, routine operations, failures
│   ├── using-both.md            # the plugin next to a project-level `openspec init`
│   ├── glossary.md              # terms used across the docs
│   └── gallery/banner.svg       # hero banner (upstream-style dither + neon)
├── scripts/
│   ├── check.mjs                # repo sanity checks behind `make check`
│   ├── sync-vendor.mjs          # regenerate/verify vendor/openspec/
│   ├── check-comparison.mjs     # README comparison freshness (monthly workflow)
│   └── spec-check.mjs           # specification format gate behind `make spec-check`
├── tests/                       # node --test, TypeScript files run via node type-stripping
├── Makefile  tsconfig.json  .gitignore  .prettierignore
├── .agents/plugins/             # marketplace.json — this repo as the Codex marketplace
├── .github/                     # workflows/{ci,publish,vendor-sync,comparison-freshness,
│                                # hol-plugin-scanner}.yml, dependabot.yml, ISSUE_TEMPLATE/,
│                                # PULL_REQUEST_TEMPLATE.md
├── README.md  AGENTS.md  CONTRIBUTING.md  LICENSE
```

## Testing

- Test runner: `node --test "tests/**/*.test.ts"` (TypeScript via Node type
  stripping).
- Tests live in `tests/` and mirror the `core/` module structure;
  `tests/assets.test.ts` guards the real repo assets (agents, flow skills,
  vendor tree) against the adapter's invariants.
- No external test frameworks — use `node:test` and `node:assert`.

## Publishing

The plugin `version` in `package.json` mirrors the vendored OpenSpec version and
is **machine-owned**: it moves only in the daily `vendor-sync` workflow PR — the
same PR that re-vendors `vendor/openspec/` and self-heals a mirror mismatch
without vendor drift — or in a migration change that moves the vendored CLI's
layout in a way that breaks vendoring, major or minor alike (the one documented
exception, first applied by the OpenSpec 2.0 migration, applied again by this
2.1 migration). Such a migration re-vendors `vendor/openspec/` and bumps
`version` to the regenerated `manifest.generatedBy` in its own branch, keeping
the mirror invariant true through the migration. `scripts/check.mjs` fails any
PR where `version != manifest.generatedBy`. Never edit `version` in a feature
branch outside the migration exception — no CHANGELOG file either; merged PRs
and npm history are the record.

1. The daily workflow opens `Release vX.Y.Z — vendored OpenSpec skills` whenever
   upstream changes. Review the `vendor/**` diff, merge to `master`.
2. Tag what is now the canonical version and push the tag:

   ```sh
   git checkout master && git pull
   git tag vX.Y.Z && git push origin vX.Y.Z
   ```

3. The `publish` workflow checks the tag against `package.json` and runs
   `npm publish --provenance`.

Consequence of strict mirroring: plugin code merged between two skill releases
is not published on its own — it ships inside the next mirror bump. For a fix
that cannot wait, dispatch the workflow manually; if upstream has not released,
no PR with a publishable number appears, and npm forbids re-publishing the same
version — hold the tag until the CLI catches up. Choose the wait deliberately;
it is the price of `version == skills version`.

## Catalog listing metadata

The Codex marketplace listing comes from the generated manifest. It includes the
required listing fields: `longDescription`, `developerName`, `category`, and
`capabilities`. The square `codex/assets/icon.svg` is referenced by both `logo`
and `composerIcon`. The bundled MCP server uses local `stdio`, so the listing
does not include `websiteURL`, `supportURL`, `privacyPolicyURL`, or
`termsOfServiceURL`. Those four accessible HTTPS URLs are required when an
attached remote MCP app is submitted for public MCP review; they are not
required for the current local `stdio` package.
