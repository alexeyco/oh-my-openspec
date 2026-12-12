# Author prompts once and render them per host

## Context

oh-my-openspec runs on two hosts with different extension formats: OpenCode
loads Markdown agents and skills from the npm package; Codex loads a plugin
directory with its own manifests, TOML agents, and mention-based skills. Two
sets of prompts would drift apart, and nothing would notice.

## Decision

There is one copy of every prompt: `agents/*.md` for the roles,
`skills/*/SKILL.md` for the flows, `core/prompts.ts` for the command texts and
the shared subagent contract, and `codex/setup-skill.md` for the one skill that
exists for Codex alone. OpenCode registers the sources directly
(`opencode/index.ts:66-122`). `codex/render.ts` renders them into the Codex
bundle in one deterministic pass, and `tests/codex-bundle.test.ts` byte-compares
the committed bundle with a fresh render. A Codex-specific sentence in a flow
skill is replaced through an exact-match phrase table; a key that vanishes from
the source fails the render (`codex/skills.ts:62-100`).

## Status

Accepted. Reconstructed on 2026-12-12 from `codex/render.ts`, `codex/skills.ts`,
and `tests/codex-bundle.test.ts`.

## Consequences

- A prompt edit is made once; `make codex` carries it to Codex and a stale
  bundle fails `make check`.
- The line breaks of `agents/` and `skills/*/SKILL.md` are load-bearing for the
  phrase table, so Prettier must leave them alone.
- The OpenCode sources carry a little Codex-unfriendly text that the phrase
  table has to rewrite; each such sentence is a table entry that must be kept in
  step with the source.
- Counts stated in prose about the bundle and the vendor tree are not derived
  from the sources; the tests pin them, the docs can lag (§11, item 5).
