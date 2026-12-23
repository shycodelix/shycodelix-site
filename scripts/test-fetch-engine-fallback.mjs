/* R-294: fetch-engine public tarball fallback and clear skip proof.
   Run: node --test scripts/test-fetch-engine-fallback.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const lock = JSON.parse(readFileSync(join(ROOT, "engine.lock.json"), "utf8"));
const REV = lock.revision;

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "avante-fetch-fallback-"));
  mkdirSync(join(dir, "src/crates/avante-engine"), { recursive: true });
  writeFileSync(join(dir, "src/crates/avante-engine/Cargo.toml"), "[package]\nname = \"fixture\"\nversion = \"0.0.0\"\n");
  mkdirSync(join(dir, "src/registry"), { recursive: true });
  writeFileSync(join(dir, "src/registry/absorb-ledger.json"), "{}\n");
  const tarball = join(dir, "engine.tgz");
  execFileSync("tar", ["-czf", tarball, "-C", join(dir, "src"), "."]);
  const bin = join(dir, "bin");
  mkdirSync(bin);
  const realGit = execFileSync("which", ["git"], { encoding: "utf8" }).trim();
  const shim = join(bin, "git");
  writeFileSync(shim, `#!/usr/bin/env bash\nfor a in "$@"; do case "$a" in clone|fetch) echo "fake git: private clone blocked" >&2; exit 128;; esac; done\nexec ${realGit} "$@"\n`);
  chmodSync(shim, 0o755);
  return { dir, tarball, bin };
}

test("fetch-engine falls back to the public tarball when git clone and fetch fail", () => {
  const f = fixture();
  const cache = join(f.dir, "cache");
  const run = spawnSync("bash", ["scripts/fetch-engine.sh"], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, AVANTE_ENGINE_CACHE: cache, AVANTE_ENGINE_TARBALL_URL: `file://${f.tarball}`, PATH: `${f.bin}:${process.env.PATH}` },
  });
  assert.equal(run.status, 0, run.stderr);
  const dir = run.stdout.trim();
  assert.equal(dir, join(cache, REV));
  assert.match(run.stderr, /read public tarball/, "fallback says it used the public read");
  assert.ok(existsSync(join(dir, "crates/avante-engine/Cargo.toml")), "fallback tree has the pinned Cargo manifest");
  assert.equal(readFileSync(join(dir, ".avante-engine-revision"), "utf8").trim(), REV, "marker names the exact locked revision");
});

test("site test skips with a clear reason when both git and public read fail", () => {
  const f = fixture();
  const cache = join(f.dir, "cache-fail");
  const run = spawnSync(process.execPath, ["--test", "--test-name-pattern=Kanda provenance fixture matches", "scripts/test-kanda-dressing.mjs"], {
    cwd: ROOT,
    encoding: "utf8",
    env: (() => { const env = { ...process.env, AVANTE_ENGINE_CACHE: cache, AVANTE_ENGINE_TARBALL_URL: `file://${join(f.dir, "missing.tgz")}`, PATH: `${f.bin}:${process.env.PATH}` }; delete env.NODE_TEST_CONTEXT; return env; })(),
  });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout + run.stderr, /Kanda provenance fixture skipped: engine checkout unavailable/);
  assert.match(run.stdout + run.stderr, /skipped 1/);
});
