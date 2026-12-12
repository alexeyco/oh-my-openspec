# 2. Configuration

The plugin reads no configuration of its own: `Plugin.define` takes an id and a
`setup` function, and `setup` never reads `ctx.options`
(`opencode/index.ts:56-60`). Every setting that changes what the plugin does
belongs to a host. The plugin has no secrets.

## OpenCode

Configuration sources merge, and plugin arrays apply from lowest to highest
precedence ([OpenCode plugins documentation](https://opencode.ai/docs/plugins)):

```text
~/.config/opencode/opencode.jsonc
./opencode.jsonc
./.opencode/opencode.jsonc
```

- **`agents.<role>.model`** — string, no default. `provider/model`, plus
  `#variant` for a model-specific reasoning variant; `<role>` is one of
  `omos-critic`, `omos-implementer`, `omos-planner`, `omos-researcher`,
  `omos-reviewer`, `omos-retrospector`, `omos-verifier`. Unset means the role
  inherits the parent session's model; the role files pin nothing on purpose.
- **`agents.<role>.permissions`** — array of `{ action, resource, effect }`,
  empty by default. Rules are evaluated in order and the last matching rule
  wins; a role's rules are appended after the global ones.
- **`plugins`** — array of package names or directories; it loads the plugin.
  `"oh-my-openspec@X.Y.Z"` stays pinned. `"oh-my-openspec"` is unpinned:
  OpenCode checks npm for updates at startup without changing the installed
  package, so an update is picked up by bumping the entry or reinstalling. A
  directory — absolute, or relative to the config file — loads a checkout
  ([Run Locally](run-locally.md)).
- **`permissions`** — array, the global rules; they are evaluated before a
  role's own.

A role prompt guides the model; only a permission rule controls a tool action.
"Read-only" in a prompt is not access control. Denying `shell` to a research
role also stops its repository inspection commands, so deny the actions you
mean, not everything.

When a change applies: plugin list changes under a watched config directory
reload by themselves, and a local checkout's edits show on `/reload` or the next
session; `opencode service restart` restarts the service
([OpenCode plugins documentation](https://opencode.ai/docs/plugins),
[CONTRIBUTING.md](../../CONTRIBUTING.md#development)). When a changed role
`model` or `permissions` entry applies is not recorded in this repository's
sources — unverified; start a new session to be sure.

A minimal configuration that loads one pinned version and denies `edit` to the
researcher:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["oh-my-openspec@2.4.0"],
  "agents": {
    "omos-researcher": {
      "permissions": [{ "action": "edit", "resource": "*", "effect": "deny" }],
    },
  },
}
```

## Codex CLI

- **`PATH`** — must hold the `openspec` CLI and Node 22.18 or newer; the bundled
  MCP server imports TypeScript directly.
- **`~/.codex/agents/omos-*.toml`** — seven files written by the installer, each
  starting with `# managed-by: oh-my-openspec@<version>`. They carry `name`,
  `description`, and `developer_instructions` only: no model, sandbox, or
  approval keys, which Codex sessions inherit (`codex/agents.ts:6-8`). A managed
  file is overwritten by the next install; to customize a role, write an agent
  file under another name.
- **`~/.codex/config.toml`** — the MCP approval, recorded by Codex under
  `[plugins."oh-my-openspec@oh-my-openspec".mcp_servers."openspec"]` the first
  time the server is approved. The installer never writes this file
  (`codex/install-agents.mjs:6-8`).
