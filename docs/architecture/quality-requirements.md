# §10 Quality Requirements

Each scenario is a test that exists; the names are quoted as they run under
`npm test` — 183 tests in 15 files.

## Q1 — One source per artifact

| Scenario                                                                             | Evidence                                                                                                                                           |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| The committed bundle equals a fresh render, byte for byte                            | "Bundle matches fresh render byte-for-byte", `tests/codex-bundle.test.ts`                                                                          |
| The bundled validation core equals `core/openspec.ts`                                | "assets/openspec-core.ts byte-equals core/openspec.ts, fresh and committed"                                                                        |
| A bundled vendored skill's body equals its vendor source                             | "each bundled vendored skill's body equals its vendor source byte-for-byte"                                                                        |
| The role files are exactly `ROLE_IDS` and each parses under the frontmatter contract | "agents/ contains exactly the ROLE_IDS", "every role has mode=subagent, description, and a non-empty body", `tests/assets.test.ts`                 |
| The vendor manifest lists exactly the skill directories on disk                      | "manifest lists exactly the skill directories on disk"                                                                                             |
| The role TOMLs keep the three keys and end with the shared contract                  | "keeps exactly the three keys and round-trips hostile values", "developer instructions end with the shared contract", `tests/codex-agents.test.ts` |

## Q2 — The same behavior on both hosts

| Scenario                                                                         | Evidence                                                                                                                                                               |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The Codex archive skill routes by id count as OpenCode does                      | "Archive surface mirrors OpenCode", `tests/codex-skills.test.ts`                                                                                                       |
| The MCP tool's description and `change` property equal the OpenCode registration | "is anchored to the OpenCode tool registration", `tests/codex-mcp.test.ts`                                                                                             |
| The `UNAVAILABLE` text is the same on both hosts                                 | "anchors the UNAVAILABLE stub to core's formatting"                                                                                                                    |
| No `/omos.` alias survives a render                                              | "Rendered bodies advertise no slash commands", "Removed substitution key fails the build"                                                                              |
| Role dispatch is forced into the background                                      | "forces background for a matching role on subagent dispatch", "overrides an explicit background:false", "never mutates the original input", `tests/background.test.ts` |

## Q3 — Gates are mechanical

| Scenario                                                              | Evidence                                                                                  |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| An unparseable CLI report is `INVALID`, never a silent pass           | "returns failed=-1 on unparseable output", `tests/openspec.test.ts`                       |
| Violations are numbered and an invalid item without details is named  | "numbers violations in INVALID reports", "flags invalid items without issue details"      |
| The bundle tree has exactly the expected files                        | "writes exactly the expected bundle tree"                                                 |
| The comparison check reports drift and unreachable sources distinctly | `tests/comparison.test.ts`: "comparison check: core cases", "class cases", "retry policy" |

## Q4 — Upstream owns the rules

| Scenario                                                     | Evidence                                                                                           |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| The tool reports what the CLI reported and adds nothing      | "VALID report from exit-0 CLI", "Tool call returns the one-look report", `tests/codex-mcp.test.ts` |
| The vendored skills are byte-identical to upstream output    | `node scripts/sync-vendor.mjs --check` in `make check`                                             |
| Every vendored skill parses and is named after its directory | "every vendored skill parses and name equals directory", `tests/assets.test.ts`                    |

## Q5 — No git writes

The plugin spawns one external program, `openspec` (`core/openspec.ts:21`), and
the bundle's two programs copy files and read stdin. No plugin code calls git;
this was verified by reading `core/`, `opencode/`, `codex/`, and `index.ts`, not
by a test.

## Q6 — Generated trees are deterministic

| Scenario                                             | Evidence                                                                                             |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| TOML output is LF-only with a trailing newline       | "emits key = triple-quote blocks with LF endings and a trailing newline", `tests/codex-toml.test.ts` |
| Hostile values round-trip through a real TOML parser | "round-trips hostile values through a TOML parse"                                                    |

## Q7 — No model pins

| Scenario                             | Evidence                                                             |
| ------------------------------------ | -------------------------------------------------------------------- |
| A role file with `model` is rejected | "rejects model pins", `tests/roles.test.ts`                          |
| A role file with `color` is rejected | "rejects color — subagents ship no colors", `tests/markdown.test.ts` |
| The repository holds no pins         | `scripts/check.mjs` check 6, "No model pins"                         |

## Installer safety

| Scenario                                                   | Evidence                                                                                                                                                          |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fresh, identical, and conflicting targets are told apart   | "plans a copy for every absent target (fresh)", "plans a skip for a byte-identical target", "plans a conflict for a differing target and reports non-zero status" |
| A managed target is updated, whatever the marker's version | "plans an update for a differing managed target with an older marker version"                                                                                     |
| A marker outside the first line is not managed             | "treats a marker outside the first line as unmanaged (conflict)", all in `tests/codex-install.test.ts`                                                            |
