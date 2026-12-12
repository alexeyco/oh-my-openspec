# §11 Risks and Technical Debt

Ordered by the cost of leaving it as it is.

1. **The orchestration is only as good as the model's reading of the prompts.**
   The flows are instructions executed by the host's model; the one mechanical
   gate is `openspec_validate`. A role that ignores its prompt is caught by that
   gate or by the user, never by a test. Accepted: prompts are the product, and
   the contract injection of §8.2 is the mitigation.

2. **No host runs in CI.** The OpenCode adapter has one test
   (`tests/opencode.test.ts`); the Codex path is verified by the acceptance
   checklist in [Routine Operations](../runbook/routine-operations.md), last on
   Codex CLI 0.164.0. A host update can break registration or the `.mcp.json`
   launch form without failing a test.

3. **Type-unsafe casts at the host boundary.** The adapter passes `as never` to
   `ctx.session.prompt` and `ctx.tool.transform` (`opencode/index.ts:166`,
   `:169`, `:253`, `:259`), so a change in the `@opencode/plugin` signatures
   would not be caught by `tsc`.

4. **Validation depends on the host's PATH.** The `openspec` CLI is not bundled;
   a user whose OpenCode server process lacks it gets `UNAVAILABLE` on every
   gate. The report offers an install command, which is the accepted remedy.

5. **Counts in prose are not derived from the sources.** The tests pin the
   bundle at 33 files, twenty skills, and thirteen vendored skills
   (`tests/codex-bundle.test.ts:42-43`); the README and the Codex host and skill
   registration specs repeat the numbers by hand. The next upstream skill
   addition needs no code change (ADR 0001), so nothing will force the prose to
   follow.

6. **Strict version mirroring delays plugin fixes.** A fix merged between two
   upstream releases waits for the next sync bump. Accepted and documented in
   [CONTRIBUTING.md](../../CONTRIBUTING.md#publishing).

7. **Vendoring needs git and network in every CI run.** The upstream CLI clones
   its skill sources from GitHub at a tag (`scripts/sync-vendor.mjs:8-16`), so a
   missing upstream tag or a network failure fails `make check` even when
   nothing vendored changed.

8. **The comparison check is large and hand-pinned.**
   `scripts/check-comparison.mjs` and its test are 2 876 lines, more than a
   quarter of the repository's TypeScript and JavaScript, to check one README
   table; the expected package versions are literals in
   `.github/workflows/comparison-freshness.yml:44-46` and change by hand.

9. **Legacy names in the background helper.** `opencode/background.ts:9-14`
   matches the `task` tool and the `subagent_type` field "to cover older hosts";
   nothing records when they can be dropped.

10. **The renderer's wipe guard is untested.** `codex/render.ts:265-283` refuses
    to wipe a non-empty directory that is not a bundle; no test in
    `tests/codex-bundle.test.ts` exercises that refusal.
