import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import eslintConfig from "../eslint.config.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const listedVendorFiles = (folder, cwd = root) => execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", folder], { cwd, encoding: "utf8" })
  .trim().split("\n").filter(Boolean).map((path) => path.slice(folder.length + 1));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");

test("eslint ignores third-party vendor repos and still lints first-party code", () => {
  const ignores = eslintConfig.flatMap((entry) => entry.ignores ?? []);
  for (const required of ["vendor/agent-skills/**", "vendor/claude-quickstarts/**"]) {
    assert.ok(ignores.includes(required), `eslint must ignore ${required}`);
  }
  const covered = (file) => ignores.some((pattern) => pattern === file || (pattern.endsWith("/**") && file.startsWith(pattern.slice(0, -2))));
  for (const file of [
    "vendor/agent-skills/scripts/quality-gate.mjs",
    "vendor/claude-quickstarts/computer-use-demo/.claude/hooks/foo.js",
  ]) {
    assert.equal(covered(file), true, `third-party file must not be linted: ${file}`);
  }
  for (const file of [
    "app/page.js", "components/Header.js", "lib/work.js", "scripts/vendor-agents.mjs", "public/tools/engines.js",
  ]) {
    assert.equal(covered(file), false, `first-party file must stay linted: ${file}`);
  }
});

test("vendor-agents resolves absorb-ledger where it lives and passes a clean fixture", async () => {
  const { loadAbsorbLedger, main } = await import("../scripts/vendor-agents.mjs");
  const temp = mkdtempSync(join(tmpdir(), "vendor-ledger-"));
  try {
    await assert.rejects(
      () => loadAbsorbLedger({ root: temp }),
      /absorb-ledger\.js is absent; looked in packages\/avante-engine-sdk\/src\/absorb-ledger\.js and \.cache\/avante-engine\/packages\/avante-engine-sdk\/src\/absorb-ledger\.js/,
    );
    const ledgerDir = join(temp, ".cache", "avante-engine", "packages", "avante-engine-sdk", "src");
    mkdirSync(ledgerDir, { recursive: true });
    writeFileSync(join(ledgerDir, "absorb-ledger.js"), "export function isPermissiveAbsorbLicence(spdx) { return spdx === \"MIT\"; }\n");
    const loaded = await loadAbsorbLedger({ root: temp });
    assert.equal(loaded.isPermissiveAbsorbLicence("MIT"), true);

    const folder = join(temp, "vendor", "demo");
    mkdirSync(folder, { recursive: true });
    const licence = "MIT text\n", provenance = [
      "# Provenance", "", "repo https://github.com/example/demo", "branch main", `commit ${"a".repeat(40)}`,
      "licence MIT", `sha ${sha256(licence)}`, "date 2026-01-01", "",
    ].join("\n"), demo = "export const demo = 1;\n";
    writeFileSync(join(folder, "LICENSE"), licence);
    writeFileSync(join(folder, "AVANTE-PROVENANCE.md"), provenance);
    writeFileSync(join(folder, "demo.js"), demo);
    const entry = {
      name: "demo", repo: "https://github.com/example/demo", branch: "main", commit: "a".repeat(40),
      folder: "vendor/demo", licence: "MIT", licenseFile: "LICENSE", licenseSha256: sha256(licence),
      date: "2026-01-01", ignored: ["secret.env"],
      files: { LICENSE: sha256(licence), "AVANTE-PROVENANCE.md": sha256(provenance), "demo.js": sha256(demo), "secret.env": sha256("not in git\n") },
    };
    mkdirSync(join(temp, "registry"), { recursive: true });
    writeFileSync(join(temp, "registry", "vendor-repos.json"), JSON.stringify({ schema: 1, repos: [entry] }, null, 2));
    assert.equal(await main(["--check"], { root: temp }), 0);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("vendor-agents --check names a missing ledger clearly, without an import stack", () => {
  const result = spawnSync(process.execPath, ["scripts/vendor-agents.mjs", "--check"], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /vendor-agents: absorb-ledger\.js is absent/);
  assert.doesNotMatch(result.stderr, /ERR_MODULE_NOT_FOUND|node:internal/);
});

test("vendor registry keeps every tracked vendored file and declares the 39 ignored paths", async () => {
  const { readRegistry, validateVendorRegistry, verifyRepo } = await import("../scripts/vendor-agents.mjs");
  const registry = readRegistry(root);
  let ignoredTotal = 0;
  for (const entry of registry.repos) {
    assert.ok(entry.files[entry.licenseFile], `${entry.name}: licence file must stay in the manifest`);
    assert.ok(entry.files["AVANTE-PROVENANCE.md"], `${entry.name}: provenance must stay in the manifest`);
    const tracked = listedVendorFiles(entry.folder);
    const trackedSet = new Set(tracked);
    const ignored = new Set(entry.ignored ?? []);
    ignoredTotal += ignored.size;
    for (const path of Object.keys(entry.files)) {
      if (!trackedSet.has(path)) assert.ok(ignored.has(path), `${entry.folder}/${path} is not tracked and is not declared ignored`);
    }
    for (const path of tracked) assert.ok(path in entry.files, `${entry.folder}/${path} is tracked but not in the manifest`);
    for (const path of ignored) {
      assert.ok(path in entry.files, `${entry.name}: ignored path must stay in the manifest: ${path}`);
      assert.notEqual(path, entry.licenseFile, `${entry.name}: licence cannot be ignored`);
      assert.notEqual(path, "AVANTE-PROVENANCE.md", `${entry.name}: provenance cannot be ignored`);
    }
    assert.deepEqual(verifyRepo({ root, entry }), [], `${entry.name}: verifyRepo faults`);
  }
  assert.equal(ignoredTotal, 39, "all 39 intentionally gitignored files are declared");
  const bad = { ...registry.repos[0], ignored: ["AVANTE-PROVENANCE.md"] };
  assert.throws(() => validateVendorRegistry({ repos: [bad] }, () => true), /cannot ignore/);
});


test("vendor gate counts files an applied patch adds, but not gitignored files", () => {
  const temp = mkdtempSync(join(tmpdir(), "vendor-listed-"));
  try {
    execFileSync("git", ["init", "--quiet", temp]);
    mkdirSync(join(temp, "vendor", "demo"), { recursive: true });
    writeFileSync(join(temp, ".gitignore"), "ignored.txt\n");
    writeFileSync(join(temp, "vendor", "demo", "tracked.txt"), "tracked\n");
    writeFileSync(join(temp, "vendor", "demo", "new.txt"), "new\n");
    writeFileSync(join(temp, "vendor", "demo", "ignored.txt"), "ignored\n");
    execFileSync("git", ["add", "vendor/demo/tracked.txt"], { cwd: temp });
    assert.deepEqual(listedVendorFiles("vendor/demo", temp).sort(), ["new.txt", "tracked.txt"]);
  } finally { rmSync(temp, { recursive: true, force: true }); }
});
