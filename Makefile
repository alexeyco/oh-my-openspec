.DEFAULT_GOAL := help

# Requires the prettier CLI (3.x) on PATH for format and format-check;
# printWidth and proseWrap come from .prettierrc.

.PHONY: help
help: ## Show available targets
	@awk 'BEGIN { FS = "## " } /^[a-zA-Z0-9_-]+:.* ##/ \
	{ sub(/:.*/, "", $$1); printf "  %-16s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

.PHONY: fmt
fmt: ## Format every source file with prettier through npx
	@npx --yes prettier@3 --write .

.PHONY: format
format: ## Rewrite every Markdown file with Prettier
	prettier --write "**/*.md"

.PHONY: format-check
format-check: ## Verify Markdown formatting without changing files
	prettier --check "**/*.md"

# scripts/spec-check.mjs states every rule it enforces; it needs only Node
# built-ins.
.PHONY: spec-check
spec-check: ## Verify the specification format
	node scripts/spec-check.mjs

.PHONY: check
check: node_modules format-check spec-check ## Run repo sanity checks (same as CI)
	@node scripts/check.mjs
	@node scripts/sync-vendor.mjs --check
	@npm run typecheck --silent
	@npm test --silent

.PHONY: sync
sync: node_modules ## Re-vendor OpenSpec skills from the installed CLI
	@node scripts/sync-vendor.mjs

.PHONY: codex
codex: node_modules ## Regenerate the Codex plugin bundle under plugins/
	@node codex/render.ts

node_modules: package.json package-lock.json
	@npm ci --silent
	@touch node_modules
