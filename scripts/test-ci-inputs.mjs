import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("the lock matches every direct dependency and records its package", () => {
  const manifest = JSON.parse(read("package.json"));
  const { packages } = JSON.parse(read("package-lock.json"));
  for (const group of ["dependencies", "devDependencies"]) {
    assert.deepEqual(packages[""][group], manifest[group]);
    for (const name of Object.keys(manifest[group])) assert.ok(packages["node_modules/" + name]?.version, name);
  }
});

test("the test runner parses and names each suite once", () => {
  execFileSync(process.execPath, ["--check", "scripts/test.mjs"], { stdio: "pipe" });
  const names = read("scripts/test.mjs").match(/"test-[\w-]+"/g);
  assert.equal(new Set(names).size, names.length);
});

test("CI sets up each job once and gives every artifact upload a path", () => {
  const jobs = read(".github/workflows/ci.yml").split(/^  [\w-]+:$/m).slice(1);
  assert.ok(jobs.length);
  for (const job of jobs) {
    const setup = job.match(/uses: actions\/(checkout|setup-node)@/g) ?? [];
    assert.equal(setup.length, new Set(setup).size, job.split("\n")[1]);
    for (const step of job.split(/^      - /m)) {
      if (step.includes("uses: actions/upload-artifact@")) assert.match(step, /^ +path: \S/m);
    }
  }
});
