# Behavior specification

What `oh-my-openspec` does, as observable scenarios: the roles, flows, and
commands it registers for OpenCode, the Codex bundle it generates, the vendored
upstream skills, and the repository's release and CI gates. Terms are in the
[glossary](../glossary.md).

## Capabilities

- [Agent role contracts](agent-role-contracts.md) — the behavioral contracts of
  the seven role prompts
- [Codex host integration](codex-host-integration.md) — the generated Codex
  plugin bundle and its marketplace delivery
- [Comparison freshness](comparison-freshness.md) — the monthly check of the
  README comparison against npm and GitHub
- [OpenCode configuration guidance](opencode-configuration-guidance.md) — the
  guide to OpenCode permissions, configuration scope, and model variants
- [Orchestration flows](orchestration-flows.md) — the plan, init, quick, apply,
  and retro flows and their gates
- [Public positioning](public-positioning.md) — the sourced, dated README
  comparison and section order
- [Release publishing](release-publishing.md) — the tag-driven npm release and
  the CI gates behind it
- [Role registration](role-registration.md) — the seven role files and how they
  become host agents
- [Skill registration](skill-registration.md) — the flow and vendored skills and
  the vendor integrity gate
- [Slash commands](slash-commands.md) — the six `/omos.*` commands and the
  prompts they build
- [Specification validation](spec-validation.md) — the `openspec_validate` tool
  and its report format
- [Subagent execution policy](subagent-execution-policy.md) — contract injection
  and background dispatch for role subagents
- [Vendor sync](vendor-sync.md) — vendoring the upstream OpenSpec skills from
  the pinned CLI

## Out of Scope

- Implementing validation rules in the plugin: they are delegated to the
  upstream `openspec` CLI.
- Git writes: flows never commit, push, or branch; that stays with the user.
- A changelog: releases are version tags and npm.
