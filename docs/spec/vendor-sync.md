# Vendor sync

## Purpose

Bundles OpenSpec's OpenCode workflow skills verbatim so that installing
`oh-my-openspec` from npm is enough: a user never runs `openspec init` to get
the upstream skills. A sync script renders the skills from the pinned CLI into
`vendor/openspec/`, and a daily workflow keeps the pin, the vendor tree, and the
plugin version together.

## Global Constraints

- The pinned CLI is the `@fission-ai/openspec` devDependency; it runs inside a
  throwaway sandbox.
- The vendor tree is `vendor/openspec/manifest.json` plus byte-identical
  `skills/<id>/` file trees; only directories containing `SKILL.md` are
  collected.
- `node scripts/sync-vendor.mjs --check` writes nothing and exits 1 on drift,
  listing each difference as `+`, `-`, or `~` followed by "Fix: make sync, then
  commit vendor/".
- Generation failures exit 2.
- The package version matches the vendored manifest; Dependabot leaves the
  dependency to the vendor-sync workflow; vendor files stay excluded from
  formatting.

## Requirements

### Generation runs the pinned CLI in a throwaway sandbox

The sync script SHALL run the pinned OpenSpec CLI in an isolated sandbox and
generate project-scoped skills from the configured workflow list.

#### Sandbox generation

- **WHEN** `node scripts/sync-vendor.mjs` runs with the pinned CLI 2.1 installed
- **THEN** the script executes `config set profile custom`,
  `config set workflows <12 ids>`, and
  `init --tools opencode --no-animation --scope project <tmpdir>` against a
  throwaway home and project, and executes no `config set delivery` command

#### CLI resolution and sandbox prerequisites

- **WHEN** sync or check mode starts
- **THEN** the script resolves the pinned CLI through its package `bin` field,
  creates a fresh temporary sandbox with fake `HOME` and `OPENSPEC_TELEMETRY=0`,
  and requires git and network access for CLI 2.1's first source clone

#### Shared skills location

- **WHEN** the sandboxed `init` succeeds under CLI 2.1 with `--scope project`
- **THEN** the script reads generated skills from `<proj>/.agents/skills/`, and
  exits 2 with "sync-vendor: CLI produced no skills directory" when that
  directory is absent — neither the global `$HOME/.agents/skills` nor the 1.x
  path `<proj>/.opencode/skills` is ever consulted

#### init rather than update

- **WHEN** a maintainer asks why the script calls `openspec init`
- **THEN** the header comment records that `update` refreshes files only for
  tools already recorded in project config, while `init` is the command that
  creates the tool files for a freshly configured tool set, names
  `.agents/skills/` as the render location the script reads, and records that
  `--scope project` pins rendering into the sandbox project because CLI 2.1
  defaults to the global scope

### The vendor tree is a byte-identical copy plus a manifest

Generated skill files, including nested resources, SHALL be copied without
transformation, and the manifest SHALL record package metadata and sorted skill
ids. Only skill directories containing `SKILL.md` SHALL be collected.

#### Write mode replaces the tree

- **WHEN** sync runs without `--check`
- **THEN** `vendor/openspec/skills/` is deleted and rewritten from the generated
  buffers, and `manifest.json` is written with `generatedBy` equal to the CLI
  package version

#### Manifest records generated package and skills

- **WHEN** sync writes the generated vendor tree
- **THEN** `manifest.json` records `package`, `version`, `generatedBy`, and the
  sorted skill ids

#### Non-skill entries are skipped

- **WHEN** the generated `.agents/skills/` directory contains the
  `.openspec-target` marker file alongside the 13 `openspec*` skill directories
- **THEN** the marker is excluded from `vendor/openspec/` and from the
  manifest's skill list, and sync writes exactly the 13 skill directories

#### Post-write self-guard

- **WHEN** the directory ids on disk do not equal the manifest's sorted skill
  list immediately after writing
- **THEN** the script reports "manifest and vendor/ tree diverged" and exits 2

### Check mode detects drift without writing

`node scripts/sync-vendor.mjs --check` SHALL regenerate in the sandbox, compare
against the committed tree and manifest, write nothing, and exit 1 listing each
difference as a `+` (new upstream), `-` (removed upstream), or `~` (changed)
line followed by "Fix: make sync, then commit vendor/".

#### Clean tree passes

- **WHEN** the committed skill trees match the generated paths and bytes and the
  on-disk manifest matches the expected one
- **THEN** the script prints "vendor/ in sync with <pkg>@<version> (<n> skills)"
  and exits 0

#### Drift fails with a fix hint

- **WHEN** any skill file, including a nested resource, differs, is missing, is
  extra, or the manifest disagrees
- **THEN** the script writes one `+`/`-`/`~` line per difference to stderr and
  exits 1 without modifying `vendor/`

### Generation failures abort with exit 2

When the CLI cannot be resolved, the script SHALL print a diagnostic and exit 2
before any sandbox is created. When `init` fails or no skills directory is
produced — both after the `mkdtemp` work directory exists — it SHALL
additionally remove that directory before exiting 2.

#### CLI init failure

- **WHEN** any of the sandboxed `config`/`init` commands throws
- **THEN** the script logs the CLI stdout/stderr, removes the work directory,
  and exits 2

### The mirror invariant keeps pin, vendor, and plugin version together

The package version SHALL match the vendored manifest. vendor-sync SHALL install
the latest CLI and open a PR when the vendor tree or mirror version drifts;
Dependabot SHALL leave this dependency to that workflow and vendor files remain
excluded from formatting.

#### Daily sync PR

- **WHEN** the scheduled run (cron `17 6 * * *` or manual dispatch) detects
  vendor drift or a version mismatch
- **THEN** it mirrors the manifest's `generatedBy` into `package.json` and opens
  a "Release vX.Y.Z — vendored OpenSpec skills" PR against `master`

#### Mismatched mirror fails local checks

- **WHEN** `node scripts/check.mjs` runs while `package.json` version differs
  from `manifest.generatedBy`
- **THEN** it reports the mirror failure and exits 1
