# Glossary

Terms used across the oh-my-openspec documentation.

- **Baseline** — the set of a project's main capability specifications as it
  exists before a change; the init flow writes it from observed behavior.
- **Bundle** — the generated Codex plugin directory under `plugins/`,
  byte-identical to a fresh render.
- **Capability** — one area of behavior with its own main specification; a
  change's deltas name the capabilities it touches.
- **Change** — one proposed unit of work under `openspec/changes/<id>/`, holding
  the proposal, spec deltas, design, and tasks.
- **DEFERRED** — the marker an implementer writes for a task outside its
  authority; manual acceptance tasks cannot be deferred.
- **Delta** — a block of ADDED, MODIFIED, REMOVED, or RENAMED requirements that
  a change applies to one capability's specification.
- **Finding** — one numbered, severity-ranked issue reported by the critic,
  reviewer, or retrospector.
- **Flow** — one of the five orchestration skills, started by an `/omos`
  command, that dispatches roles and never writes artifacts itself.
- **Gate** — a check that stops a flow when it fails, such as
  `openspec_validate` returning INVALID.
- **Host** — the coding agent application the plugin runs in: OpenCode, or Codex
  through the generated bundle.
- **Manual acceptance** — a task whose verification is the user's own check
  rather than an automated test.
- **Orchestrator** — the session that runs a flow: it interviews the user,
  dispatches role subagents, and relays their reports.
- **Role** — one of the seven subagents, defined by a prompt under `agents/`,
  each read-only or write-bounded.
- **Task group** — one numbered group of tasks in `tasks.md`, the unit one
  implementer works on.
- **Vendored skills** — the upstream OpenSpec workflow skills copied
  byte-identically under `vendor/openspec/`.
- **Wave** — one batch of implementer subagents dispatched in parallel during
  apply.
