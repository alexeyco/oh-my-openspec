# Orchestration flows

## Purpose

Covers the five flow skills: omos-plan, omos-init, omos-quick, omos-apply, and
omos-retro. Each flow is the orchestrator's script for one command: the
orchestrator dispatches role subagents and never drafts or writes artifacts
itself, never runs git write commands, gates on `openspec_validate`, bounds its
critique loops, and confines every write to the `openspec/` tree.

## Global Constraints

- Flows: omos-plan, omos-init, omos-quick, omos-apply, omos-retro.
- Git writes remain the user's responsibility in every flow.
- When `openspec_validate` is unavailable: plan may continue critic-only with
  user consent; init and apply stop.
- Plan and init require consent before initializing a missing OpenSpec root.
- Retro is read-only and dispatches exactly one retrospector.

## Requirements

### The orchestrator dispatches, never drafts, and never writes outside the flow

Flow orchestrators SHALL dispatch role agents to write artifacts, never draft
them directly, and keep writes within each flow's permitted OpenSpec paths. Git
writes remain the user's responsibility.

#### All artifact writing goes to subagents

- **WHEN** a flow needs proposal, spec, task, or baseline-spec content written
- **THEN** the flow dispatches `omos-planner` (or another role) rather than the
  orchestrator writing the file

#### Flow bodies stay wired to the roles they dispatch

- **WHEN** a flow skill stops naming a role agent or tool it dispatches
- **THEN** the assets test fails for that skill

### The CLI precondition gates each flow with per-flow degradation

Drafting and implementation flows SHALL gate on openspec_validate. When
unavailable, plan continues critic-only only with user consent; init and apply
stop. Plan and init also require consent before initializing a missing OpenSpec
root.

#### Plan degrades to critic-only on declined install

- **WHEN** the CLI is unavailable and the user declines installing it during
  `/omos.plan`, then accepts non-mechanical validation
- **THEN** the flow continues with critic-only validation

#### Init and apply refuse to degrade

- **WHEN** the CLI is unavailable and the user declines installing it during
  `/omos.init` or `/omos.apply`
- **THEN** the flow stops

### The plan flow interviews, grills, and confirms a playback before any file write

The plan flow SHALL interview for coverage, research unknowns, run an
evidence-grounded grill, and obtain explicit confirmation of the seven-line
playback before drafting. Critique and mechanical recovery SHALL follow their
bounded rules before approval.

#### No writing before playback confirmation

- **WHEN** the plan flow reaches drafting
- **THEN** the seven-line playback has been restated and explicitly confirmed by
  the user

#### Playback recites established findings

- **WHEN** the playback is restated for confirmation
- **THEN** the `Established:` entry names up to five decision-relevant research
  findings the user is likely to re-ask, one per line, absences included

#### Ununderstood question is restated, not assumed

- **WHEN** the user indicates they did not understand an interview question, in
  any language
- **THEN** the flow re-asks it with the concrete gloss before recording any
  answer from it as `ASSUMPTION:`

#### Probe-resolvable unknown never reaches the playback

- **WHEN** research leaves an Unknown that a read-only local command can answer
  (e.g. `<binary> --help` or a no-arg subcommand that performs no action)
- **THEN** the flow re-dispatches a researcher with a `PROBE:` line instead of
  surfacing that Unknown in the §6 playback

#### Critic waits for the revision to report DONE

- **WHEN** a `NEEDS-FIX` verdict dispatches the planner revision
- **THEN** the next critic dispatch happens only after the revision reports DONE
  — the flow never batches a critic with the revision whose files it reads

#### Critique loop is bounded at three rounds

- **WHEN** the critic still returns NEEDS-FIX after 3 rounds
- **THEN** the flow presents the open findings and asks the user to accept them,
  run one final planner revise plus mechanical `openspec_validate` with no
  further critic, or stop

#### Final revise never waives INVALID

- **WHEN** the final revise chosen at loop end ends with INVALID validation
  output
- **THEN** the flow fixes the violations mechanically and re-validates until
  VALID rather than presenting INVALID artifacts for acceptance

#### Confirmed report names the branch read-only

- **WHEN** the user confirms the playback and the plan flow emits its final
  report
- **THEN** the report states the current branch from a read-only
  `git branch --show-current`-style check or says "no branch yet", and the flow
  has performed no git write

#### Next-step offers name the plugin's slash commands

- **WHEN** the confirmed plan report offers its next step
- **THEN** it names the plugin's slash command `/omos.apply <change-id>` and
  offers no skill id as a command; an upstream `openspec` CLI or vendored
  command appears only where the plugin has no equivalent command for the action

### The plan flow validates drafted changes and offers recovery for unresolved findings

After the normal critique path and before approval, the plan flow SHALL call
`openspec_validate` for the drafted change. On `INVALID`, it SHALL dispatch
`omos-planner` with the exact findings and validate again after each revision.
If findings remain or the planner cannot safely resolve them, the flow SHALL
show the findings and offer the user another planner revision or the chance to
fix them, without claiming validation passed.

#### Plan repairs and revalidates mechanical findings

- **WHEN** validation of the drafted change returns `INVALID` after critique
- **THEN** the flow sends the exact findings to the planner and revalidates the
  revised change

#### Plan offers a next step for unresolved findings

- **WHEN** a planner revision leaves findings unresolved or the planner reports
  it cannot safely resolve them
- **THEN** the flow shows the exact findings and offers another planner revision
  or the user's own fix, without claiming validation passed

### The plan flow assesses relevant risk areas

The plan flow SHALL assess relevant risk areas alongside its existing coverage
interview and SHALL NOT add requirements for irrelevant areas.

#### Plan records applicable risk areas

- **WHEN** a proposed change touches a listed risk area
- **THEN** the plan interview and playback identify the area and its constraint
  or acceptance scenario

#### Non-applicable risk areas do not expand scope

- **WHEN** a listed risk area does not apply to the proposed change
- **THEN** the plan records it as not applicable or out of scope and does not
  invent requirements for it

#### Risk applicability remains in the proposal

- **WHEN** the plan artifacts are drafted
- **THEN** `proposal.md` contains a `Risk review` section that lists each risk
  area as Applicable, Out of scope, or Unresolved and records the constraint or
  acceptance scenario for each Applicable area

#### Risk review covers the expected areas

- **WHEN** the plan records its risk review
- **THEN** it classifies non-functional behavior, security and privacy,
  compatibility and migration, concurrency, observability, and accessibility

### The init flow writes baseline specs describing observed behavior only

Init SHALL research the existing specs, confirm the capability map, and write
only evidence-backed baseline behavior. Extend mode SHALL preserve existing
specs, and unverified behavior SHALL not become a SHALL requirement.

#### Un-evidenced capability is dropped

- **WHEN** a proposed capability in the map has no researcher evidence
- **THEN** the flow drops it rather than guessing

#### Extend mode protects existing baselines

- **WHEN** `openspec/specs/` is non-empty and the user chooses extend
- **THEN** discovery skips covered capabilities and existing spec files are not
  touched

### The apply flow gates on VALID, executes one implementer per task group, and handles blockage without lowering the bar

Apply SHALL require VALID before implementation, execute one implementer per
task group in dependency-ordered waves, resolve conflicts and blockers without
lowering requirements, run manual acceptance and verification, perform the full
check suite, and review the cumulative diff.

#### Invalid change blocks implementation

- **WHEN** `openspec_validate` does not return VALID for the selected change
- **THEN** the flow stops and reports the violations instead of dispatching
  implementers

#### Implementer payload carries the full wave table

- **WHEN** a wave dispatch is built for one task group
- **THEN** the prompt quotes the full wave table, including each group's
  assigned files, not only the dispatched group's row

#### File conflict becomes a mini-wave

- **WHEN** an implementer reports `BLOCKED: file conflict`
- **THEN** the blocked group is re-dispatched alone in a follow-up mini-wave
  after its conflicting sibling completes

#### Truncation is re-dispatched, not halted on

- **WHEN** an implementer reports `BLOCKED:` caused by prompt truncation
- **THEN** the orchestrator re-dispatches that group with a numbered edit list
  of at most 150 lines referencing `file:line` locations, without treating it as
  a guardrail or plan defect

#### Manual acceptance groups gate Review

- **WHEN** a manual or eyeball acceptance group in `tasks.md` is unticked
- **THEN** the flow runs it with the user and records the confirmation before §7
  Review; no change enters Review with such a group unticked

#### Deferrals reach the user before Review

- **WHEN** one or more implementers report `DEFERRED:` lines
- **THEN** the orchestrator relays every such line verbatim to the user before
  dispatching §7 Review — except a deferral naming a task in a manual/eyeball
  acceptance group, which halts the run at the §6 gate instead

#### Mid-wave request cites an existing task

- **WHEN** the user adds a request mid-wave that a remaining `tasks.md` item
  already covers
- **THEN** the flow cites that item and dispatches no duplicate group

#### Post-final-wave full check suite run precedes Review

- **WHEN** the final wave's verifiers finish and no FAIL remains open
- **THEN** the flow performs its post-final-wave full check suite run once
  before dispatching §7 Review and cites its output in the reviewer payload

#### Reviewer sees every implementer choice

- **WHEN** §7 Review is dispatched
- **THEN** its `REVIEW FOCUS:` block quotes verbatim the `Choices:` report lines
  of every wave implementer, including `Choices: none` entries

#### Fix round runs the repo's markdown check before re-review

- **WHEN** Review returns `CHANGES-REQUESTED`, the fix round touches `openspec/`
  artifacts, and the repo has a markdown/lint check
- **THEN** the flow runs that check over the touched artifacts and pastes its
  output into the scoped re-review dispatch

#### Composited passes counted and relayed

- **WHEN** verifier reports contain `PASS (composited)` lines or
  `NO-REGRESSION-TEST:` lines
- **THEN** the Done summary counts composited passes as passes and relays every
  `NO-REGRESSION-TEST:` line verbatim

#### Done report next steps name plugin slash commands

- **WHEN** the Done report lists next steps for the user
- **THEN** each action the plugin has a command for is offered as its
  `/omos.<name>` command, no skill id is offered as a command, and upstream or
  vendored analogs appear only for actions with no plugin command

#### Branching question is answered with the convention

- **WHEN** the user asks about branching in the Done step
- **THEN** the flow cites the repo's branch-naming convention and performs no
  git write itself — branch creation and renaming stay with the user

#### Archiving stays with the user

- **WHEN** the apply flow finishes and reports next steps
- **THEN** archiving is presented as a deliberate user act and the flow has not
  run `openspec archive`

The apply flow SHALL offer the plugin archive command as its next step using
`/omos.archive <change-id>` in the shared source skill. Host adapters render
that recommendation in their native invocation form; the shared skill SHALL not
name Codex-only skill mentions.

#### Apply offers the shared archive command

- **WHEN** the apply flow completes verification and review
- **THEN** its next-step recommendation in `skills/omos-apply/SKILL.md` is
  `/omos.archive <change-id>`

### The apply flow maps scenarios to verification methods and evidence

Each acceptance scenario SHALL have a planned verification method and expected
evidence in the change tasks. The apply flow SHALL ensure verifier reports
identify the actual test, command, or manual/composited evidence used for each
scenario.

#### Verification method is planned per scenario

- **WHEN** a change is ready for implementation
- **THEN** every acceptance scenario maps to a verification method and expected
  evidence in `tasks.md`

### The apply flow supports approved plan revision when implementation reveals a mismatch

If implementation reveals a genuine mismatch with the approved behavior, scope,
design, or tasks, apply SHALL pause affected work, present the concrete finding
and proposed artifact revision to the user, and continue only after approval
when the revision changes the agreed contract. The flow SHALL update and
revalidate approved artifacts before resuming affected tasks; it SHALL not
silently widen scope.

#### Contract-changing discovery pauses for approval

- **WHEN** implementation reveals that the approved scope or observable behavior
  must change
- **THEN** apply pauses affected tasks, presents the evidence and proposed
  artifact changes, and waits for user approval before changing the contract

#### Approved plan revision is validated before work resumes

- **WHEN** the user approves a contract-changing plan revision
- **THEN** the artifacts are updated, `openspec_validate` returns VALID, and
  affected tasks are replanned before implementation resumes

#### Contract-preserving clarification is reported and checked

- **WHEN** implementation reveals a design or task clarification that preserves
  approved scope and observable behavior
- **THEN** the flow records the clarification in the relevant artifact,
  validates the change, and resumes without requesting scope approval

#### Verifier reports concrete evidence for every scenario

- **WHEN** the verifier completes a scenario
- **THEN** its report names the verification method and concrete test, command,
  or manual/composited action and observed outcome; manual or composited
  evidence is explicitly labeled

### The quick path plans one bounded behavior before code edits

The quick flow SHALL handle one externally observable behavior in one
capability, use a short interview and focused research, dispatch a planner and
critic, require mechanical validation, and obtain one compact-plan confirmation
before code edits. It SHALL omit the adversarial grill for eligible requests.

#### Eligible request reaches one compact-plan confirmation

- **WHEN** a request contains exactly one externally observable behavior in one
  capability, changes no public API or architecture, requires no data migration,
  affects no security/privacy behavior, and triage finds no material unresolved
  risk
- **THEN** `/omos.quick` uses a short interview and focused research, skips the
  adversarial grill, dispatches the planner and critic, requires
  `openspec_validate` to return `VALID`, and asks the user to confirm a compact
  plan before editing project code

#### Declined compact plan does not edit project code

- **WHEN** the user declines the compact plan
- **THEN** the flow stops before project-code edits and reports the OpenSpec
  change id and the user's next options

#### Invalid validation blocks project-code edits

- **WHEN** validation of the drafted change does not return `VALID`
- **THEN** the quick flow follows the standard plan recovery rules and does not
  begin project-code edits until the change validates

### The quick flow verifies approved tasks and leaves archive separate

After confirmation, the quick flow SHALL apply the approved tasks, verify each
scenario, run the full project check suite, review the cumulative diff, and
report the change without archiving, committing, or pushing.

#### Confirmed compact plan completes apply verification

- **WHEN** the user confirms the compact plan
- **THEN** the flow applies the approved tasks, verifies each scenario, runs the
  full project check suite, reviews the cumulative diff, and reports the change
  without archiving, committing, or pushing

#### Quick completion leaves archive as a separate action

- **WHEN** quick completes implementation, verification, checks, and review
- **THEN** it offers `/omos.archive <change-id>` as a separate next step and has
  not run the archive workflow

### The quick flow routes broad and risky requests to ordinary gates

The quick flow SHALL use ordinary plan/apply gates for multiple behaviors, broad
or multi-capability scope, public API or architecture work, data migration,
security/privacy work, or material unresolved risk.

#### Broad or risky request uses ordinary plan and apply gates

- **WHEN** triage finds multiple independent behaviors, broad scope, multiple
  capabilities, public API or architecture work, a data migration,
  security/privacy work, or a material unresolved risk
- **THEN** the flow switches to the full plan/apply gates in the same
  invocation, including the ordinary research and adversarial grill

### The archive flow syncs before archiving and repairs safely fixable post-archive spec issues

Archive SHALL validate the selected change, sync and verify required spec deltas
before moving it, then validate the resulting specs. It SHALL repair safely
fixable issues and stop without claiming success when findings remain.

#### Sync completes before archive without asking

- **WHEN** the archive flow runs for a completed change
- **THEN** it requires sync before archive without asking whether to sync

#### Sync blocker prevents archive

- **WHEN** required specification sync is blocked
- **THEN** the flow stops before archiving and reports the blocker

#### Fixable post-archive issue is repaired and revalidated

- **WHEN** post-archive validation reports an issue safely fixable within
  OpenSpec artifacts
- **THEN** the flow repairs it and runs validation again

#### Unsafe post-archive issue stops with a report

- **WHEN** an issue requires code changes or cannot be safely repaired
- **THEN** the flow stops and reports it without claiming validation passed

### Archive syncs specifications before archiving

The archive flow's shared instructions, on OpenCode and in the Codex wrapper,
SHALL sync the change's specification deltas before archiving. If required sync
is blocked, the flow SHALL stop before archiving.

#### Archive guidance requires sync without a confirmation prompt

- **WHEN** the shared archive instruction and Codex wrapper guidance are
  inspected
- **THEN** both direct the archive flow to sync specification deltas before
  archiving and contain no question asking whether to sync

#### Archive guidance stops on a required sync blocker

- **WHEN** the shared archive instruction and Codex wrapper guidance are
  inspected
- **THEN** both direct the flow to stop before archiving when required sync is
  blocked

### Archive sync gives new main specifications readable titles

When the archive guidance creates a new main capability specification under
`openspec/specs/`, it SHALL set a human-readable top-level title derived safely
from the capability's purpose or meaning and keep the machine-named path
unchanged. When sync updates an existing main capability specification, it SHALL
preserve that file's existing authored title.

#### Archive guidance requires readable titles for new specs

- **WHEN** the shared archive instruction and Codex wrapper guidance are
  inspected
- **THEN** both require a human-readable title derived from the capability
  meaning for a new `openspec/specs/<capability>/spec.md` and retain the
  machine-named path

#### Archive guidance preserves existing authored titles

- **WHEN** the shared archive instruction and Codex wrapper guidance are
  inspected
- **THEN** both require preserving an existing main specification's authored
  top-level title during sync

### Archive reviews titles before syncing and archiving

Before syncing or archiving, the archive flow SHALL review active change and
affected specification titles. It SHALL improve placeholders and machine-name
titles when supported by content, preserve readable titles, and leave historical
archives unchanged.

#### Clear placeholders are repaired before sync

- **WHEN** a selected change artifact or affected main specification has a `TBD`
  document title or a technical machine-name title with a clear readable title
  in its content
- **THEN** the archive flow replaces that title before syncing or archiving and
  leaves historical archived artifacts unchanged

#### Readable main-spec title is preserved

- **WHEN** an affected main specification already has a readable authored
  document title
- **THEN** the archive flow preserves that title while reviewing its
  specification requirement headings

#### Ambiguous title blocks archive until the user decides

- **WHEN** the archive flow cannot safely derive a readable title from the
  selected change or an affected main specification
- **THEN** it asks the user to choose a title and waits for the decision before
  syncing or archiving

### Archive title review preserves requirement merge keys

During title review, the archive flow SHALL preserve a `MODIFIED` requirement
heading exactly as it appears in the baseline specification. If the requirement
name must change, the selected change SHALL express it through
`RENAMED Requirements` with the exact `FROM:` and `TO:` names.

#### Modified requirement keeps its baseline heading

- **WHEN** a `MODIFIED` requirement has a technical or placeholder heading in
  the baseline
- **THEN** the archive flow retains that exact heading as the merge key rather
  than silently rewriting it

#### Requirement title change uses the rename form

- **WHEN** a requirement heading needs a different readable name
- **THEN** the change expresses the rename through `RENAMED Requirements` with
  exact `FROM:` and `TO:` values before syncing

### Archive validates after archiving and repairs fixable specification issues

After archive, the shared archive instruction, on every host, SHALL validate the
resulting specifications. If validation identifies a safely fixable issue in
OpenSpec artifacts, the flow SHALL repair it and run validation again. If an
issue cannot be safely fixed within OpenSpec artifacts, it SHALL stop and report
the issue.

#### Archive guidance repairs fixable post-archive issues

- **WHEN** the shared archive instruction and Codex wrapper guidance are
  inspected
- **THEN** both require safely repairing fixable OpenSpec artifact issues found
  after archive and rerunning validation

#### Archive guidance reports unfixable post-archive issues

- **WHEN** the shared archive instruction and Codex wrapper guidance are
  inspected
- **THEN** both require stopping and reporting issues that require code changes
  or cannot be safely repaired in OpenSpec artifacts, without claiming
  validation passed

### The archive flow offers help with unresolved post-archive validation findings

After attempting safe repairs to post-archive OpenSpec artifact issues and
revalidating, the archive flow SHALL show any remaining findings and proactively
offer the user help to resolve them. It SHALL stop without claiming validation
passed while findings remain.

#### Archive offers help when findings remain

- **WHEN** post-archive validation remains `INVALID` after safe repair attempts,
  or an issue cannot safely be repaired within OpenSpec artifacts
- **THEN** the flow shows the findings and offers the user help to resolve them,
  without claiming validation passed

#### Archive completes after successful repair

- **WHEN** safe repairs make post-archive validation return `VALID`
- **THEN** the flow reports the successful validation and does not offer an
  unresolved-findings recovery step

### The retro flow is read-only, single-dispatch, and relays the report verbatim

Retro SHALL compile the session evidence, dispatch one retrospector, and relay
its Markdown report verbatim. It SHALL remain read-only and stop without
inventing findings when the session has no role dispatches.

#### Single dispatch with verbatim relay

- **WHEN** the evidence bundle is compiled
- **THEN** exactly one retrospector dispatch runs and its report is presented
  without additions, as rendered Markdown

#### Empty run stops the flow

- **WHEN** the session contains no role dispatches
- **THEN** the flow reports the empty run and stops rather than inventing one to
  analyze
