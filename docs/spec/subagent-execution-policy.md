# Subagent execution policy

## Purpose

Defines the two cross-cutting behaviors the plugin applies to role subagents at
runtime: the shared contract injected into every role session's system prompt,
and forced background dispatch for every call that dispatches a role agent.

## Global Constraints

- The contract is injected only when `event.agent` is one of `ROLE_IDS`; other
  sessions receive no contract text.
- The contract requires evidence-first reports, artifact fidelity, no git
  writes, hard guardrails, honest uncertainty, no drive-by refactors, and
  English reports.
- Calls whose tool is not `subagent`/`task`, whose input is not a plain object,
  or whose agent is not a role id pass through unmutated; the matching case
  returns a new copy.

## Requirements

### Contract injected into role sessions

Setup SHALL register a `ctx.session.hook("context")` listener that, when
`event.agent` is one of `ROLE_IDS`, pushes
`{ type: "text", text: SUBAGENT_CONTRACT }` onto `event.system`; sessions for
any other agent SHALL receive no contract text.

#### Role session gets the contract

- **WHEN** a session context event fires with `agent = "omos-planner"`
- **THEN** the system text list gains the full SUBAGENT_CONTRACT block

#### Non-role session unaffected

- **WHEN** a session context event fires with an agent id outside `ROLE_IDS`
- **THEN** no contract text is pushed

### Contract content is a fixed block

SUBAGENT_CONTRACT SHALL require evidence-first reports, artifact fidelity, no
git writes, hard guardrails, honest uncertainty, no drive-by refactors, and
English reports; its required git-safety phrase remains exact for the contract
test.

#### Single source of truth

- **WHEN** any role needs the contract
- **THEN** it comes from one shared block, not from copies in `agents/*.md`

#### Enumeration covers working-tree mutations

- **WHEN** the contract's git clause is read
- **THEN** the parenthetical lists all nine commands (add, commit, push, stash,
  checkout, switch, reset, restore, clean) and the text states that mutation of
  the working tree or refs is never allowed while `git show`/`git diff` against
  committed state is the comparison path

#### Report language is pinned

- **WHEN** the contract text is read
- **THEN** its final sentence requires every report in English regardless of the
  session's reply language

### Role dispatch forced into the background

The execute.before hook SHALL force background dispatch for role agents on both
subagent and legacy task tools by returning a shallow copy, while passing
through unrelated tools and inputs unchanged.

#### Explicit foreground request overridden

- **WHEN** a `subagent` call inputs
  `{ agent: "omos-verifier", background: false }`
- **THEN** the hook input becomes `{ agent: "omos-verifier", background: true }`

#### Legacy task tool and field recognized

- **WHEN** a `task` call inputs `{ subagent_type: "omos-implementer" }`
- **THEN** the returned copy has `background: true`

### Non-role and non-dispatch calls pass through unmutated

The dispatch rewrite SHALL return the identical input value (reference equality)
when the tool is not `subagent`/`task`, when the input is not a plain object,
when no role-name field is present, or when the named agent is not a role id;
the matching case returns a new copy and SHALL never mutate the argument object.

#### Explore agent unaffected

- **WHEN** a `subagent` call inputs `{ agent: "explore", background: false }`
- **THEN** the hook returns the same object reference, `background` still
  `false`

#### Input never mutated

- **WHEN** the helper forces background on an object
- **THEN** the original object is unchanged after the call
