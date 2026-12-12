# Specification validation

## Purpose

Defines the `openspec_validate` tool: a mechanical contract gate that delegates
all spec and change validation rules to the upstream `openspec` CLI instead of
re-implementing them. Every outcome is returned as tool content; the tool never
throws at the host.

## Global Constraints

- Exactly one tool named `openspec_validate`; its input is an object with an
  optional string `change`, and a blank `change` counts as absent.
- CLI arguments: `validate <changeId> --json` with a change id, otherwise
  `validate --all --json`; the working directory is `ctx.location?.directory`,
  falling back to `process.cwd()`.
- Report shapes: `VALID …`, `INVALID …` with numbered issues, `UNAVAILABLE …`,
  `ERROR …`.
- A non-zero exit whose stdout still parses is trusted; only unparseable output
  yields
  `ERROR: openspec <args> failed: <trimmed stderr-or-stdout, or exit <code>>`.

## Requirements

### Single tool with optional change selector

The plugin SHALL register exactly one tool named `openspec_validate` whose input
is an object with an optional string property `change`; a blank (whitespace-only
or empty) `change` SHALL be treated as absent, and the working directory for CLI
calls SHALL be `ctx.location?.directory` falling back to `process.cwd()`.

#### Blank change falls back to full-project validation

- **WHEN** the tool executes with `change: "   "`
- **THEN** no change id is passed and the CLI runs
  `openspec validate --all --json`

### CLI invocation is never a rejection path

Running the CLI SHALL resolve all process outcomes: a missing binary (ENOENT)
yields the missing-CLI state, other spawn errors preserve their message, and
process completion returns exit status and captured output. A missing CLI SHALL
surface the install hint as UNAVAILABLE.

#### Missing CLI yields UNAVAILABLE, not a crash

- **WHEN** the `openspec` binary is not in PATH and the tool is called
- **THEN** the tool returns content starting
  `UNAVAILABLE: openspec CLI not found in PATH` and offers install instructions

### Defensive parsing of the JSON report

Parsing the JSON report SHALL never throw: non-JSON or non-object stdout yields
an empty item list and a failure count of `-1`; item entries lacking a string
`id` or boolean `valid` are skipped; issue fields default `level` to `"ERROR"`,
`path` to `"file"`, `message` to `""`, and a non-string item `type` becomes
`"unknown"`; the failure count is taken from `summary.totals.failed` when a
number, otherwise recomputed as the count of invalid items.

#### Garbage stdout marked unparseable

- **WHEN** the CLI prints non-JSON to stdout
- **THEN** parsing returns `failed: -1` and the report becomes
  `INVALID: could not parse openspec validate output`

### Report format is a fixed one-look shape

The report SHALL start with the defined VALID or INVALID header, then globally
numbered issue lines with item type, id, level, path, and message; invalid items
without details receive the fixed fallback line.

#### Numbered issues across items

- **WHEN** two invalid items report 1 and 2 issues respectively and no other
  items exist
- **THEN** the header is `INVALID: 2 of 2 item(s) failed` (M is the total item
  count) and the three issue lines are numbered 1., 2., 3. in item order

### Exit status is judged by the JSON report, not the code

The tool SHALL run `openspec validate <changeId> --json` when a change id is
given and `openspec validate --all --json` otherwise. A non-zero exit whose
stdout still parses to items is trusted and formatted normally; only when
nothing parses (no items and a failure count of `-1`) SHALL it return
`ERROR: openspec <args> failed: <trimmed stderr-or-stdout, or exit <code>>`.

#### Failed validation exits non-zero but is formatted

- **WHEN** `openspec validate --all --json` exits 1 with a valid JSON report of
  failing items
- **THEN** the tool returns the `INVALID: …` report, not an `ERROR:` line

### Outcome is content, never a throw

The tool's execute SHALL return the validation string as `{ content: report }`
for every path — valid, invalid, unavailable, unparseable, or errored — so a
call can never fail the host through this tool.

#### Caller always receives a report

- **WHEN** any execution of `openspec_validate` completes
- **THEN** the result is a content string beginning `VALID`, `INVALID`,
  `UNAVAILABLE`, or `ERROR`, and no exception propagates
