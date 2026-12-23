# 6. Common Failures

Symptom, diagnosis, and action for every failure the plugin reports. The order
follows where each failure is met: first inside a session, then at `make codex`
and `make check`, then at release. Sources: the failure paths of the code and
the scenarios of the [specification](../spec/index.md).

## In a session

- **`openspec_validate` answers `UNAVAILABLE`** — symptom: the report starts
  with `UNAVAILABLE: openspec CLI not found in PATH`; diagnosis:
  `command -v openspec` prints nothing in the environment the host process
  starts with; action: install the CLI — `npm install -g @fission-ai/openspec`
  or `brew install openspec` — restart the host so its process sees the new
  PATH, and call the tool again; escalation: none, the report carries the same
  offer (`core/openspec.ts:36-38`).
- **`VALID: nothing to validate (no changes or specs found)` in a project that
  has them** — symptom: on Codex the report describes the plugin cache;
  diagnosis: the bundled server runs with the plugin root as its working
  directory, so the call went out without an absolute `cwd`
  (`codex/mcp-server.mjs:13-18`); action: call
  `mcp__openspec__openspec_validate` with `cwd` set to the project's absolute
  path, as the rendered skills instruct; on OpenCode the tool takes no `cwd` and
  validates the session location — start the session in the project root
  instead; escalation: none.
- **`ERROR: openspec validate … failed: …`** — symptom: the report starts with
  `ERROR:`; diagnosis: run the command printed in the report by hand in the
  project directory — an unknown change id or a directory without `openspec/`
  gives no report; action: correct the id, or run the flow inside an initialized
  project; escalation: none (`core/openspec.ts:166-170`).
- **`INVALID: could not parse openspec validate output`** — symptom: the report
  is that line alone; diagnosis: `openspec validate --all --json` by hand does
  not print the `{ items, summary }` JSON that `core/openspec.ts:61-63` reads;
  action: note `openspec --version` and open an issue — the gate is tested
  against a stub binary, so a changed shape is seen on a real project first;
  escalation: the maintainer.
- **Codex: `spawn_agent` reports an unknown agent** — symptom: a flow stops with
  that message when it dispatches a role; diagnosis:
  `ls ~/.codex/agents/omos-*.toml` lists fewer than seven files, or files left
  by an earlier plugin version; action: mention `$oh-my-openspec:omos-setup` —
  from a checkout, `node plugins/oh-my-openspec/assets/install-agents.mjs` —
  then restart the session; escalation: none (`codex/skills.ts:33`,
  [README.md](../../README.md#codex-cli)).
- **The installer exits 1 and reports
  `target differs — kept as-is, rerun with --force to replace`** — symptom: one
  or more role files are refused; diagnosis: a file with a role's name sits in
  `~/.codex/agents/` without the `# managed-by:` first line, so it is not ours
  (`codex/install-agents.mjs:44-49`); action: rename your file to customize a
  role under another name — the installer never plans a name it does not own —
  or rerun with `--force` to overwrite; escalation: none.
- **The installer warns that Node is older than v22.18 and `/mcp` lists no
  `openspec` server** — symptom: the warning line, then the tool is missing;
  diagnosis: `node --version` on the PATH Codex starts with prints less than
  22.18; action: upgrade Node and restart the session — the bundled server
  imports TypeScript through type stripping (`codex/install-agents.mjs:27-28`,
  `:188-190`); escalation: none.
- **OpenCode refuses to load the plugin:
  `vendor/openspec tree does not match its manifest — run `make sync``** —
  symptom: the error names this plugin; diagnosis: a local checkout whose vendor
  tree was partly synced or edited by hand — a published package cannot carry
  it, because `make check` makes the same comparison; action: `make sync`, which
  needs git and network; never edit `vendor/`; escalation: none
  (`opencode/index.ts:85-94`).

## At `make codex` and `make check`

- **`bundle drift: file(s) differ from a fresh render […] — run `make
  codex` and commit`** — symptom: `npm test` fails "Bundle matches fresh render
  byte-for-byte" after a change to `agents/*.md`, `skills/*/SKILL.md`,
  `codex/setup-skill.md`, `core/prompts.ts`, `codex/mcp-server.mjs`, or
  `core/openspec.ts`; diagnosis: the committed `plugins/` is no longer a render
  of the sources; action: `make codex`, then commit `plugins/` with the sources;
  escalation: none (`tests/codex-bundle.test.ts:310-337`).
- **`codex/skills: substitution key missing from skills/<id>/SKILL.md — expected to find:`**
  — symptom: the render or the test stops on that error; diagnosis: a sentence
  pinned in `SUBSTITUTIONS` was edited in its flow skill; action: update the
  entry in `codex/skills.ts` to the new bytes, or delete it when the sentence is
  gone, then `make codex`; escalation: none (`codex/skills.ts:62-100`,
  `:195-197`).
- **`codex/skills: rendered body of skills/<id>/SKILL.md still names a /omos.* slash command after the phrase table and the token pass`**
  — symptom: the render fails on a flow skill, or
  `codex/render: vendored body of …` fails on a vendored one; diagnosis: a
  `/omos.` reference outside the six command names, which the token pass cannot
  rewrite; action: reword the source, or add a phrase-table entry that carries a
  `$oh-my-openspec:omos-<flow>` mention; escalation: the maintainer when the
  text is upstream's (`codex/skills.ts:153-161`, `codex/render.ts:151-160`).
- **`sync-vendor: vendor/ is not in sync with @fission-ai/openspec@<version>`**
  — symptom: `make check` lists the drifted files under
  `Fix: make sync, then commit vendor/`; diagnosis: the pinned CLI renders
  different bytes than `vendor/openspec/`; action: `make sync`, review the
  `vendor/**` diff, commit it with the pin; the exit 2 variants —
  `openspec init failed` and `CLI produced no skills directory` — mean the
  sandbox generation failed: check `git --version` and access to GitHub, which
  the upstream CLI needs to clone its skill sources; escalation: the maintainer
  when the upstream tag is missing (`scripts/sync-vendor.mjs:8-16`, `:88-103`,
  `:172-210`).
- **`mirror: package.json version <a> != vendored <b>`** — symptom:
  `scripts/check.mjs` prints that line; diagnosis: `version` was edited by hand,
  or a sync changed `generatedBy` without the mirror; action: never set
  `version` in a feature branch — the daily vendor-sync pull request moves both;
  in the documented migration case set `version` to `manifest.generatedBy` on
  the migration branch; escalation: the maintainer (`scripts/check.mjs:180-192`,
  [CONTRIBUTING.md](../../CONTRIBUTING.md#publishing)).

## At release

- **`tag <name> does not match package.json version <version>`** — symptom: the
  publish workflow fails at "Tag must match package.json version"; diagnosis:
  the tag was cut before the mirror bump merged, or typed with another number;
  action: delete the tag, `git checkout master && git pull`, tag
  `v$(node -p "require('./package.json').version")`, push it again; escalation:
  none (`.github/workflows/publish.yml:19-25`).
- **A merged fix has no release** — symptom: npm still serves the previous
  version; diagnosis: not a failure — the version equals the vendored OpenSpec
  version, so plugin code ships inside the next mirror bump; action: wait for
  the daily vendor-sync pull request or dispatch the workflow by hand; when
  upstream has not released there is no publishable number; escalation: the
  maintainer ([ADR 0004](../adr/0004-mirror-the-vendored-openspec-version.md)).
