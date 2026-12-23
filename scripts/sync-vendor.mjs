#!/usr/bin/env node
// Vendor OpenSpec's OpenCode skills into vendor/openspec/.
//
// Usage:
//   node scripts/sync-vendor.mjs           # write vendor files
//   node scripts/sync-vendor.mjs --check   # CI: fail on any drift, no writes
//
// How it generates: a throwaway HOME gets `config set profile custom` and
// `config set workflows` with the explicit 12-workflow list, then
// `openspec init --tools opencode --no-animation --scope project` renders
// skills into a throwaway project under `.agents/skills/` — the render
// location the script reads (shared since CLI 2.0) — and the output is
// copied byte-identically. The scope flag pins rendering into the sandbox
// project because CLI 2.1 defaults `init` to the global scope
// (`$HOME/.agents/skills`) and creates no project directory. First
// generation clones the skill sources from GitHub, so git and network
// are prerequisites. The manifest records the CLI version.
//
// Why not `openspec update`: `update` refreshes files only for tools
// already recorded in project config; `init` creates them fresh.

import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const VENDOR = join(ROOT, "vendor", "openspec");
const MANIFEST_NAME = "manifest.json";
const MANIFEST_PATH = join(VENDOR, MANIFEST_NAME);
const CHECK = process.argv.includes("--check");

const pkgDir = join(ROOT, "node_modules", "@fission-ai", "openspec");
const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf-8"));
const binField = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.openspec;
if (typeof binField !== "string") {
  console.error("sync-vendor: @fission-ai/openspec has no openspec bin");
  process.exit(2);
}
const cliBin = join(pkgDir, binField);

// Explicit workflow list (core + extended) so every workflow skill renders.
const ALL_WORKFLOWS = [
  "propose",
  "explore",
  "new",
  "continue",
  "apply",
  "update",
  "ff",
  "sync",
  "archive",
  "bulk-archive",
  "verify",
  "onboard",
];

function runCli(args, env) {
  return execFileSync(process.execPath, [cliBin, ...args], {
    env: { ...process.env, ...env },
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

// ── Generate into a throwaway project ───────────────────────────────────────

const work = mkdtempSync(join(tmpdir(), "openspec-vendor-"));
const home = join(work, "home");
const proj = join(work, "proj");
mkdirSync(home, { recursive: true });
mkdirSync(proj, { recursive: true });

const env = { HOME: home, OPENSPEC_TELEMETRY: "0" };

try {
  runCli(["config", "set", "profile", "custom"], env);
  runCli(["config", "set", "workflows", JSON.stringify(ALL_WORKFLOWS)], env);
  const initCmd = ["init", "--tools", "opencode", "--no-animation"];
  runCli([...initCmd, "--scope", "project", proj], env);
} catch (err) {
  console.error(
    `sync-vendor: openspec init failed:\n${err.stdout ?? ""}${err.stderr ?? ""}`,
  );
  rmSync(work, { recursive: true, force: true });
  process.exit(2);
}

const generatedRoot = join(proj, ".agents", "skills");
if (!existsSync(generatedRoot)) {
  console.error("sync-vendor: CLI produced no skills directory");
  rmSync(work, { recursive: true, force: true });
  process.exit(2);
}

// Read regular files recursively, preserving relative paths and bytes.
function readFiles(root) {
  const files = new Map();
  if (!existsSync(root)) return files;
  for (const entry of readdirSync(root, {
    recursive: true,
    withFileTypes: true,
  })) {
    const file = join(entry.parentPath, entry.name);
    if (entry.isFile()) {
      files.set(relative(root, file).split(sep).join("/"), readFileSync(file));
    } else if (!entry.isDirectory()) {
      throw new Error(`sync-vendor: unsupported file type: ${file}`);
    }
  }
  return files;
}

const generated = new Map();
const skillIds = [];
try {
  for (const entry of readdirSync(generatedRoot, { withFileTypes: true })) {
    const dir = join(generatedRoot, entry.name);
    if (entry.isDirectory() && existsSync(join(dir, "SKILL.md"))) {
      skillIds.push(entry.name);
      for (const [path, content] of readFiles(dir)) {
        generated.set(`${entry.name}/${path}`, content);
      }
    }
  }
} catch (err) {
  console.error(
    `sync-vendor: failed to collect generated skills: ${err.message}`,
  );
  process.exitCode = 2;
} finally {
  rmSync(work, { recursive: true, force: true });
}
if (process.exitCode === 2) process.exit(2);

// ── Expected manifest ───────────────────────────────────────────────────────

const expectedManifest = {
  package: pkg.name,
  version: pkg.version,
  generatedBy: pkg.version,
  skills: skillIds.sort(),
};

function manifestOnDiskMatchesExpected() {
  if (!existsSync(MANIFEST_PATH)) return false;
  try {
    const current = JSON.parse(readFileSync(MANIFEST_PATH, "utf-8"));
    return (
      current.package === expectedManifest.package &&
      current.version === expectedManifest.version &&
      current.generatedBy === expectedManifest.generatedBy &&
      JSON.stringify([...(current.skills ?? [])].sort()) ===
        JSON.stringify(expectedManifest.skills)
    );
  } catch {
    return false;
  }
}

// ── Compare against the committed vendor tree ───────────────────────────────

const drift = [];

const skillsOut = join(VENDOR, "skills");
const committed = readFiles(skillsOut);
for (const [path, content] of generated) {
  if (!committed.has(path)) {
    drift.push(`+ skills/${path} (new upstream)`);
  } else if (!committed.get(path).equals(content)) {
    drift.push(`~ skills/${path} (changed upstream)`);
  }
}
for (const path of committed.keys()) {
  if (!generated.has(path)) {
    drift.push(`- skills/${path} (removed upstream)`);
  }
}

if (!manifestOnDiskMatchesExpected()) {
  drift.push("~ manifest.json (version or skill set differs)");
}

// ── Check mode or write mode ────────────────────────────────────────────────

if (CHECK) {
  if (drift.length > 0) {
    console.error(
      `sync-vendor: vendor/ is not in sync with ${pkg.name}@${pkg.version}:`,
    );
    for (const line of drift) console.error(`  ${line}`);
    console.error("Fix: make sync, then commit vendor/");
    process.exit(1);
  }
  console.log(
    `sync-vendor: vendor/ in sync with ${pkg.name}@${pkg.version} (${skillIds.length} skills)`,
  );
  process.exit(0);
}

rmSync(skillsOut, { recursive: true, force: true });
mkdirSync(skillsOut, { recursive: true });
for (const [path, content] of generated) {
  const file = join(skillsOut, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}
writeFileSync(MANIFEST_PATH, JSON.stringify(expectedManifest, null, 2) + "\n");

console.log(
  `sync-vendor: wrote ${skillIds.length} skill(s) from ${pkg.name}@${pkg.version}`,
);
for (const line of drift) console.log(`  ${line}`);

// Cross-file consistency guard: the manifest must describe the tree we just wrote.
{
  const ids = readdirSync(skillsOut, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  if (JSON.stringify(ids) !== JSON.stringify(expectedManifest.skills)) {
    console.error("sync-vendor: manifest and vendor/ tree diverged");
    process.exit(2);
  }
}
