# 3. Run Locally

How a checkout of this repository runs in a real OpenCode or Codex CLI without
publishing. Local installs are not copied: an edit is live on the next reload.

## Prerequisites

- Node.js 22.20 or newer — `node --version` (`package.json` `engines`).
- OpenCode v2, the plugin API this package is written against.
- The `openspec` CLI on `PATH`, for the validation gate.
- git and network access to GitHub: `make check` re-vendors in a sandbox and the
  upstream CLI clones its skill sources (`scripts/sync-vendor.mjs:8-16`).
- Optional: Codex CLI, to try the generated bundle.

## Steps

```sh
npm ci
make check
```

`make check` installs the dependencies itself when `package.json` or
`package-lock.json` changed.

OpenCode — point a configuration at the absolute path of the checkout:

```jsonc
{ "plugins": ["/absolute/path/to/oh-my-openspec"] }
```

Codex CLI — register the checkout as a local marketplace and install from it:

```sh
make codex
codex plugin marketplace add /absolute/path/to/oh-my-openspec
codex plugin add oh-my-openspec@oh-my-openspec
node codex/install-agents.mjs --source plugins/oh-my-openspec/assets/agents
```

Approve the `openspec` MCP server when Codex prompts, then restart the session.

## First-run proof

- OpenCode: the command list shows `/omos.plan`, and the tools include
  `openspec_validate`.
- Codex: `/mcp` lists `openspec`, and `ls ~/.codex/agents/omos-*.toml` prints
  seven files.

Both proofs are the manual steps recorded in the repository, last executed end
to end on Codex CLI 0.164.0; no host session was started while this section was
written — unverified.

## Gotchas

- A local directory install resolves through `index.ts` at the root, which hosts
  probe for; npm installs resolve through `package.json` `exports`
  (`index.ts:1`).
- A configured local path must be a directory; a path to a file is skipped
  ([OpenCode plugins documentation](https://opencode.ai/docs/plugins)).
- `make check` fails without git or network access, even when nothing vendored
  changed — see [Common Failures](common-failures.md).

## Reset

```sh
rm -rf node_modules && npm ci
codex plugin remove oh-my-openspec@oh-my-openspec
```

The second command takes the same `plugin@marketplace` selector as
`codex plugin add`; it was not run while this section was written — unverified.
