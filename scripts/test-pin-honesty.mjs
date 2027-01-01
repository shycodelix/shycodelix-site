#!/usr/bin/env node
/* Fail-before tests for an honest engine pin: the stamp never records a null
   toolchain, check:avante rejects one, and it rejects a wasm whose digest does
   not match the lock. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function copyInto(dir, rel) {
  const target = path.join(dir, rel);
  mkdirSync(path.dirname(target), { recursive: true });
  copyFileSync(path.join(ROOT, rel), target);
}

function run(script, cwd, env = process.env) {
  return spawnSync(process.execPath, [script], { cwd, encoding: "utf8", env });
}

function checkFixture() {
  const dir = mkdtempSync(path.join(tmpdir(), "site-pin-check-"));
  for (const rel of [
    "scripts/check-avante.mjs",
    "scripts/engine-cache.mjs",
    "public/avante/avante_engine.wasm",
    "public/avante/build.json",
    "engine.lock.json",
    "packages/avante-engine/src/engine.js",
    "packages/avante-engine/src/facade.js",
    "lib/avante/engine.js",
  ]) copyInto(dir, rel);
  return dir;
}

test("pin honesty baseline: the committed lock, stamp and wasm agree", () => {
  const dir = checkFixture();
  try {
    const result = run("scripts/check-avante.mjs", dir);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /check:avante ok/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("fail-before: a stamp with a null toolchain exits non-zero", () => {
  const dir = checkFixture();
  try {
    const stampPath = path.join(dir, "public/avante/build.json");
    const stamp = JSON.parse(readFileSync(stampPath, "utf8"));
    stamp.toolchain = { rustc: null, wasmBindgen: null };
    writeFileSync(stampPath, `${JSON.stringify(stamp, null, 2)}\n`);
    const result = run("scripts/check-avante.mjs", dir);
    assert.notEqual(result.status, 0, "a null toolchain must fail check:avante");
    assert.match(result.stderr, /toolchain is missing a rustc or wasmBindgen version/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("fail-before: a wasm whose sha256 differs from the lock exits non-zero", () => {
  const dir = checkFixture();
  try {
    const lockPath = path.join(dir, "engine.lock.json");
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    lock.artifact.sha256 = "0".repeat(64);
    writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
    const result = run("scripts/check-avante.mjs", dir);
    assert.notEqual(result.status, 0, "a mismatched artifact digest must fail check:avante");
    assert.match(result.stderr, /artifact\.sha256 does not match/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function stampFixture(previousToolchain) {
  const dir = mkdtempSync(path.join(tmpdir(), "site-pin-stamp-"));
  for (const rel of [
    "scripts/stamp-avante.mjs",
    "scripts/engine-cache.mjs",
    "public/avante/avante_engine.wasm",
    "engine.lock.json",
  ]) copyInto(dir, rel);
  const lock = JSON.parse(readFileSync(path.join(dir, "engine.lock.json"), "utf8"));
  const engineDir = path.join(dir, ".cache/avante-engine", lock.revision);
  mkdirSync(path.join(engineDir, "crates/avante-engine/src"), { recursive: true });
  writeFileSync(path.join(engineDir, "crates/avante-engine/Cargo.toml"), "[package]\nname = \"avante-engine\"\n");
  writeFileSync(path.join(engineDir, "crates/avante-engine/src/lib.rs"), "pub fn fixture() {}\n");
  const wasm = readFileSync(path.join(dir, "public/avante/avante_engine.wasm"));
  writeFileSync(
    path.join(engineDir, "avante.manifest.json"),
    JSON.stringify({ artifacts: { raw: { sha256: createHash("sha256").update(wasm).digest("hex") } } }),
  );
  const stampPath = path.join(dir, "public/avante/build.json");
  writeFileSync(
    stampPath,
    `${JSON.stringify({ upstream: { repository: lock.repository, revision: lock.revision }, toolchain: previousToolchain }, null, 2)}\n`,
  );
  return { dir, stampPath };
}

test("fail-before: stamp-avante refuses to write null toolchain when no version is recorded", () => {
  const { dir } = stampFixture({ rustc: null, wasmBindgen: null });
  try {
    const result = run("scripts/stamp-avante.mjs", dir, { ...process.env, PATH: "/nonexistent" });
    assert.notEqual(result.status, 0, "missing tools with no recorded version must fail");
    assert.match(result.stderr, /refusing to write null toolchain/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("pass-after: stamp-avante keeps the recorded non-null toolchain when tools are absent", () => {
  const previous = { rustc: "rustc 1.100.1 (recorded)", wasmBindgen: "wasm-bindgen 0.2.130" };
  const { dir, stampPath } = stampFixture(previous);
  try {
    const result = run("scripts/stamp-avante.mjs", dir, { ...process.env, PATH: "/nonexistent" });
    assert.equal(result.status, 0, result.stderr);
    const stamp = JSON.parse(readFileSync(stampPath, "utf8"));
    assert.deepEqual(stamp.toolchain, previous);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
