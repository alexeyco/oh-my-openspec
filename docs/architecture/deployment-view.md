# §7 Deployment View

## 7.1 What runs where

```mermaid
flowchart LR
  subgraph NP["npm — oh-my-openspec"]
    PK["agents, core, docs, opencode, skills, vendor, index.ts"]
  end
  subgraph GH["GitHub — alexeyco/oh-my-openspec"]
    MK[".agents/plugins/marketplace.json"]
    PL["plugins/oh-my-openspec"]
    RL["tags v*"]
  end
  NP --> OCH["OpenCode — project or global install"]
  GH --> CXH["Codex CLI — plugin cache"]
  RL --> PUB["publish workflow — npm publish --provenance"]
  PK --> CXH
```

## 7.2 OpenCode

- The npm package is the source: there is no build step, and the package `files`
  allow-list names `agents`, `core`, `docs`, `opencode`, `skills`, `vendor`,
  `index.ts`, `README.md`, and `LICENSE` (`package.json`).
- Assets are read at runtime relative to `import.meta.dirname`
  (`opencode/index.ts:37-39`), so an npm install and a local directory install
  load the same files.
- The `openspec` CLI must be on the PATH of the OpenCode process; the tool
  answers `UNAVAILABLE` with an install offer otherwise.
- Role permissions and models are configured on the OpenCode side; the package
  pins neither ([Configuration](../runbook/configuration.md)).

## 7.3 Codex

- The marketplace is this repository: `.agents/plugins/marketplace.json` points
  at `./plugins/oh-my-openspec` with policy `AVAILABLE` / `ON_INSTALL` and
  category `Productivity`.
- Codex copies only the bundle directory into its plugin cache, so the bundle
  carries its own MCP server, validation core, and installer.
- Node 22.18 or newer on PATH, for type stripping in the bundled server.
- The seven role TOMLs live in `~/.codex/agents/` and are refreshed by rerunning
  `$omos-setup` after `codex plugin marketplace upgrade`.

## 7.4 Continuous integration and release

| Workflow                   | Trigger                             | What it does                                                                                                        |
| -------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`                   | pull request, push to `master`      | Node 22, `npm ci`, `make check`, `npm pack --dry-run`                                                               |
| `publish.yml`              | tag `v*`                            | Refuses a tag that differs from `package.json` `version`, then `npm publish --provenance --access public`           |
| `vendor-sync.yml`          | daily at 06:17 UTC, manual dispatch | Re-vendors the skills, mirrors the version, runs `make codex`, opens a pull request                                 |
| `comparison-freshness.yml` | monthly, day 1 at 06:00 UTC         | Runs `scripts/check-comparison.mjs` against the README comparison and files or updates the `comparison-drift` issue |
| `hol-plugin-scanner.yml`   | pull request, push to `master`      | Runs the HOL plugin scanner with SARIF upload                                                                       |

`make check` is the one gate behind `ci.yml` and the contributor's loop:
`format-check`, `spec-check`, `scripts/check.mjs`,
`node scripts/sync-vendor.mjs --check`, `tsc --noEmit`, and `node --test`
(`Makefile` `check`). It installs dependencies with `npm ci` on its first run.

## 7.5 Release

A release is a version tag on `master`. The version moves only in the daily sync
pull request or in the documented migration exception; the maintainer merges
that pull request, tags `v<version>`, and `publish.yml` publishes it
([CONTRIBUTING.md](../../CONTRIBUTING.md#publishing), ADR 0004).
