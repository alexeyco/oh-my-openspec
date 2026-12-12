# Runbook

What to do when `oh-my-openspec` misbehaves, and how it is configured, tried
from a checkout, released, and kept current. The plugin is no service to
operate: it runs inside a host, its "production" is npm and the Codex
marketplace, and its operator is the maintainer for releases and the user for
their own install.

- [Configuration](configuration.md)
- [Run Locally](run-locally.md)
- [Deploy and Rollback](deploy-and-rollback.md)
- [Routine Operations](routine-operations.md)
- [Common Failures](common-failures.md)

Not written, by decision:

- Overview — the plugin has no runtime facts of its own; its identity is the
  [README](../../README.md) and its structure the
  [architecture document](../architecture/index.md).
- Health and Observability — the plugin writes no log and has no endpoint; its
  health signal is the `openspec_validate` report, and CI's is `make check`.
