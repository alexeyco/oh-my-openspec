# 7. Routine Operations

The recurring work that keeps the plugin current. One owner role per entry: the
maintainer, unless an entry says the user.

## Daily — the vendor-sync pull request

- **Cadence** — 06:17 UTC, or by manual dispatch
  (`.github/workflows/vendor-sync.yml`).
- **Automation** — installs `@fission-ai/openspec@latest`, runs
  `node scripts/sync-vendor.mjs`, mirrors `manifest.generatedBy` into
  `package.json` `version`, runs `make codex`, and opens
  `Release vX.Y.Z — vendored OpenSpec skills` on `chore/vendor-openspec-skills`
  when the tree or the mirror changed.
- **Steps** — review the `vendor/openspec/skills/**` diff, which is the entire
  upstream change surface, together with the pin and the regenerated `plugins/`;
  merge to `master`; release as in
  [Deploy and Rollback](deploy-and-rollback.md).
- **Verify** — the pull request's CI is green; no pull request means upstream
  did not change.
- **When the workflow fails** — do by hand what it does, then open the pull
  request yourself:

  ```sh
  npm install --save-dev --no-audit --no-fund @fission-ai/openspec@latest
  node scripts/sync-vendor.mjs
  node -p "JSON.parse(require('fs').readFileSync('vendor/openspec/manifest.json','utf8')).generatedBy"
  make codex
  ```

  Set `version` in `package.json` to the printed number, on the same branch:
  this is the vendor-sync change made by hand, the only place besides the
  migration exception where that field moves.

## Before a release that touches the Codex bundle

- **Cadence** — before tagging, when the change touched `agents/*.md`,
  `skills/*/SKILL.md`, `codex/setup-skill.md`, `core/prompts.ts`,
  `codex/mcp-server.mjs`, or `core/openspec.ts`.
- **Steps** — the acceptance checklist, in a scratch repository unless noted;
  last executed end to end on Codex CLI 0.164.0:

  1. `codex plugin marketplace add alexeyco/oh-my-openspec` — the marketplace
     appears in `codex plugin marketplace list`.
  2. `codex plugin add oh-my-openspec@oh-my-openspec` — the plugin is listed,
     twenty skills are visible, and the plugin cache holds the rendered bundle
     files including the vendored skill resources.
  3. Approve the `openspec` MCP server and restart — `/mcp` shows `openspec`
     live, and a `mcp__openspec__openspec_validate` call with `cwd` set to the
     scratch repository reports about that repository, not the plugin cache.
  4. `$oh-my-openspec:omos-setup` — seven `~/.codex/agents/omos-*.toml` exist; a
     second run reports seven skips. Modify one managed file and rerun — it is
     updated, not refused.
  5. `$oh-my-openspec:omos-plan <idea>` in a scratch repository with `openspec/`
     initialized — `openspec/changes/<id>/` is created and the final report
     prints `VALID` for the scratch repository.
  6. `$oh-my-openspec:omos-archive <id>` in a scratch repository without
     project-level skills — the change archives through the bundled
     `$openspec-archive-change`.
  7. In the plugin repository, `make check` prints `check: ok`, and
     `npm pack --dry-run` lists no `codex/` or `plugins/` entry.

- **Verify** — every step behaves as written; a failing step blocks the release.

## Monthly — the README comparison

- **Cadence** — day 1 of the month, 06:00 UTC
  (`.github/workflows/comparison-freshness.yml`).
- **Automation** — runs `node scripts/check-comparison.mjs` against npm and
  GitHub and creates or updates the single `comparison-drift` issue.
- **Steps** — for each item in the issue, update the README `## Comparison`
  cells and their dates, and update the expected values in the workflow's
  `EXPECT_PACKAGES`, `ABSENT_PACKAGES`, and `SINGLE_COMMIT_REPO` entries. Use
  `-` for `ABSENT_PACKAGES` when every package name is registered.
- **Verify** — run the check by hand with the same three values:

  ```sh
  EXPECT_PACKAGES=<name@version,...> ABSENT_PACKAGES=<name,...> \
    SINGLE_COMMIT_REPO=<owner/repo@YYYY-MM-DD> \
    node scripts/check-comparison.mjs
  ```

  `comparison-check: ok` and exit 0 mean clean. Whether a clean run closes the
  issue by itself is not recorded in the repository — close it by hand after the
  next clean run.

## As they arrive — Dependabot pull requests

- **Cadence** — when Dependabot opens one, for every dependency and action
  except `@fission-ai/openspec`, which it deliberately excludes.
- **Steps** — review, run `make check`, merge.
- **Verify** — the pull request's CI is green.
- **Note** — a bump of `@fission-ai/openspec` outside the vendor-sync pull
  request fails `make check`; move it there instead.

## After an upgrade — the user's step

- **Cadence** — after `codex plugin marketplace upgrade`, or after installing a
  newer npm release.
- **Steps** — Codex: mention `$oh-my-openspec:omos-setup` again to refresh the
  seven role files. OpenCode: nothing; roles and skills ship inside the package.
- **Verify** — the installer reports zero conflicts.

## Backups

None. The repository keeps no state outside git and npm; there is nothing to
back up or restore.
