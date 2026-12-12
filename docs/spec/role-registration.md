# Role registration

## Purpose

Defines how the plugin turns the markdown files under `agents/` into OpenCode
subagent roles: each file's frontmatter is validated against a strict shape and
its body becomes the role's system prompt. A missing, extra, or malformed role
file fails loudly rather than silently degrading the flow.

## Global Constraints

- Exactly seven role ids: `omos-researcher`, `omos-planner`, `omos-critic`,
  `omos-implementer`, `omos-verifier`, `omos-reviewer`, `omos-retrospector`.
- Frontmatter shape: a string `description` and `mode: subagent`, nothing else;
  a `color` or `model` key is an error.
- Roles are returned sorted by id; a role file without parseable frontmatter
  throws at load and aborts plugin setup.

## Requirements

### Role discovery from agents directory

The loader SHALL enumerate every file ending in `.md` in the given agents
directory, derive each role id from the filename minus the `.md` suffix, and
return the loaded roles sorted by id for deterministic ordering. Non-`.md` files
SHALL be ignored.

#### Filenames become sorted role ids

- **WHEN** the roles are loaded from a directory containing `omos-verifier.md`
  and `omos-researcher.md` plus an unrelated `notes.txt`
- **THEN** exactly two roles are returned, with ids `omos-researcher` first and
  `omos-verifier` second, and `notes.txt` is not loaded

#### Body is preserved for later trimming

- **WHEN** a role file has valid frontmatter and a body
- **THEN** the loaded asset carries the raw body (plus `id`, `path`,
  `description`, `mode`) for the adapter to use

### Role id set is pinned to seven flow roles

`ROLE_IDS` SHALL be exactly the seven ids `omos-researcher`, `omos-planner`,
`omos-critic`, `omos-implementer`, `omos-verifier`, `omos-reviewer`,
`omos-retrospector`, and the real `agents/` directory SHALL contain files
matching that set exactly — no more, no fewer — as enforced by the assets
integration test.

#### Agents directory drift fails the test gate

- **WHEN** a role file is added to or removed from `agents/` without updating
  `ROLE_IDS`
- **THEN** the "agents/ contains exactly the ROLE_IDS" assertion fails

### Role frontmatter validation

A role document's frontmatter SHALL parse to an object containing a string
`description` and a `mode` equal to the string `"subagent"`; the presence of a
`color` key or a `model` key SHALL throw. This enforces the repo rules that
subagents ship no colors and never pin models.

#### Missing or non-string description

- **WHEN** a role file's frontmatter has `description: 42` or no description at
  all
- **THEN** loading throws `role doc: frontmatter missing string 'description'`

#### Wrong mode

- **WHEN** a role file declares `mode: primary` (or any value other than
  `"subagent"`, or a non-string)
- **THEN** loading throws `role doc: frontmatter 'mode' must be "subagent"`

#### Model pin rejected

- **WHEN** a role file's frontmatter contains a `model` key
- **THEN** loading throws
  `role doc: 'model' is not allowed — roles inherit the session model`

### Malformed markdown fails loudly at load

If a role file lacks parseable `---`-delimited YAML frontmatter, the frontmatter
is not an object, or the YAML is invalid, loading SHALL throw rather than skip
the file. Because roles are loaded before any registration, such a file aborts
plugin setup.

#### Missing frontmatter delimiter

- **WHEN** a role file does not begin with a `---\n ... ---\n` frontmatter block
- **THEN** loading throws `markdown: missing or invalid YAML frontmatter`

### Registration maps roles onto host agents

During plugin setup each loaded role SHALL be registered via
`ctx.agent.transform` by updating the host agent entry: `name` is the role id,
`description` the frontmatter description, `mode` the frontmatter mode, and
`system` the file body with surrounding whitespace trimmed.

#### Registered agent shape

- **WHEN** the plugin setup runs against a valid `agents/` directory
- **THEN** for each role the host sees an agent named after the file id, in
  `subagent` mode, whose system prompt is the file body with surrounding
  whitespace stripped, and whose description comes from frontmatter
