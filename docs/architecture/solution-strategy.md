# §4 Solution Strategy

Six decisions shape the structure; each maps to the building blocks of §5 and to
a decision in §9.

1. **Author each prompt once and render it per host** (ADR 0001). The sources
   are `agents/*.md`, `skills/*/SKILL.md`, `core/prompts.ts`, and
   `codex/setup-skill.md`. OpenCode registers them directly; `codex/render.ts`
   renders them for Codex.
2. **Keep the logic in a host-agnostic core** (ADR 0002). `core/` holds the
   frontmatter parser, the role and vendor loaders, the prompt texts, and the
   CLI wrapper; `opencode/` and `codex/` are thin adapters over it.
3. **Generate the rest, and prove it fresh** (ADR 0001, ADR 0004). `vendor/` and
   `plugins/` are written by `scripts/sync-vendor.mjs` and `codex/render.ts` and
   byte-compared on every `make check`.
4. **Discover instead of enumerating.** Vendored skills come from the directory
   and the manifest (`core/vendor.ts:19-49`), so an upstream workflow addition
   needs no code change.
5. **Make every gate mechanical** (ADR 0003). `openspec_validate` runs the
   upstream CLI; a render throws on a missing substitution key or a surviving
   `/omos.` alias; `scripts/check.mjs` fails on a stale layout.
6. **The plugin version is the vendored version** (ADR 0004). One number moves
   in one place, the daily sync pull request.

The strategy rests on one split. What a role or a flow _says_ is content, read
at load time or rendered into the bundle; what the plugin _does_ is a small
amount of code that loads, checks, registers, and spawns. A change to the first
never touches the second.
