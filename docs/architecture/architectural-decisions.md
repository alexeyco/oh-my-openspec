# §9 Architecture Decisions

The decisions that shaped the structure. Each record carries its context, the
decision, and its consequences.

- **[ADR 0001](../adr/0001-author-prompts-once-and-render-them-per-host.md) —
  Author prompts once and render them per host.** The role files, the flow
  skills, and the prompt texts are the only copies; Codex reads a deterministic
  render, and a test proves the render is fresh.
- **[ADR 0002](../adr/0002-keep-core-free-of-host-imports.md) — Keep `core/`
  free of host imports.** `core/` imports Node builtins and `yaml` only; the
  adapters import from it, never the reverse.
- **[ADR 0003](../adr/0003-delegate-validation-to-the-upstream-openspec-cli.md)
  — Delegate validation to the upstream `openspec` CLI.** One tool wraps the CLI
  and formats its report; the plugin never re-implements the rules.
- **[ADR 0004](../adr/0004-mirror-the-vendored-openspec-version.md) — The plugin
  version is the vendored OpenSpec version.** One number, moved by one daily
  pull request, checked by the build.
- **[ADR 0005](../adr/0005-ship-a-self-contained-codex-bundle-with-its-own-mcp-server.md)
  — Ship a self-contained Codex bundle with its own MCP server.** Codex copies
  one directory; the bundle carries everything it needs and takes the project
  directory as a tool argument.

All five were reconstructed on 2026-12-12 from the code and the documents in
force; none was written down as a record at the time of the decision.

## Decisions recorded elsewhere

- **Strict mirroring has a price** — code merged between two upstream releases
  ships inside the next mirror bump, and a version cannot be published twice.
  The trade-off and the manual-dispatch fallback are in
  [CONTRIBUTING.md](../../CONTRIBUTING.md#publishing).
- **The migration exception** — a change that moves the vendored CLI's layout
  may re-vendor and bump `version` in its own branch
  ([CONTRIBUTING.md](../../CONTRIBUTING.md#publishing)).
- **Vendored frontmatter stays verbatim** — normalizing it to `name` and
  `description` is a fallback that lands only if the Codex loader rejects the
  extra keys (`codex/render.ts:104-108`).
