/* Main contact email and the one secondary Gmail link. Each test names the
   invariant it guards. Run: node --test scripts/test-contact-email.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import * as fc from "fast-check";
import "./import-shim.mjs";

const { profile, avante, avanteMail } = await import("../app/data.js");
const { profileLine } = await import("../data/resume.js");
const { HOME_EMAIL } = await import("../lib/home-data.js");

const MAIN = "adam@glitch.inc";
const GMAIL = "shycodelix@gmail.com";
const ROOT = new URL("..", import.meta.url).pathname;

function sourceFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (dir.endsWith("/app") && name === "api") continue;
      out.push(...sourceFiles(full));
    } else if (/\.(js|jsx|mjs|css)$/.test(name)) {
      out.push(full);
    }
  }
  return out;
}

const relative = (full) => full.slice(ROOT.length);

test("every data source that feeds the main contact uses adam@glitch.inc", () => {
  const sources = {
    "profile.email": profile.email,
    "profileLine.email": profileLine.email,
    "HOME_EMAIL": HOME_EMAIL,
    "avante.cta.cc": avante.cta.cc,
  };
  fc.assert(
    fc.property(fc.constantFrom(...Object.keys(sources)), (key) => {
      assert.equal(sources[key], MAIN, `${key} is the main email`);
      return true;
    }),
    { numRuns: Object.keys(sources).length },
  );
  assert.match(avanteMail, /cc=adam@glitch\.inc(&|$)/);
  assert.doesNotMatch(avanteMail, /shycodelix\.com/);
});

test("the Gmail is gone from every public source except /about and /links", () => {
  const hits = ["app", "components", "lib", "data"]
    .flatMap((dir) => sourceFiles(join(ROOT, dir)))
    .filter((file) => readFileSync(file, "utf8").includes(GMAIL))
    .map(relative)
    .sort();
  assert.deepEqual(hits, ["app/about/page.js", "app/links/page.js"]);
});

test("every hardcoded public mail link shows adam@glitch.inc", () => {
  const files = [
    "app/changelog/page.js",
    "app/work/case-studies.js",
    "components/Terminal.js",
    "components/desktop/DesktopShell.js",
    "components/Notepad.js",
  ];
  fc.assert(
    fc.property(fc.constantFrom(...files), (file) => {
      const src = readFileSync(join(ROOT, file), "utf8");
      assert.ok(src.includes(MAIN), `${file} names the main email`);
      assert.ok(!src.includes(GMAIL), `${file} drops the Gmail`);
      return true;
    }),
    { numRuns: files.length },
  );
});

test("the Gmail stays a small plain 'also at' link on /about and /links only", () => {
  for (const [file, cls] of [["app/about/page.js", "ab-also"], ["app/links/page.js", "lb-also"]]) {
    const src = readFileSync(join(ROOT, file), "utf8");
    assert.match(src, new RegExp(`className="${cls}"`), `${file} has the secondary line`);
    const at = src.indexOf(cls);
    const around = src.slice(at, at + 240);
    assert.match(around, /also at/);
    assert.match(around, new RegExp(`href="mailto:${GMAIL.replace(/\./g, "\\.")}"`), `${file} Gmail mailto has no subject`);
    assert.doesNotMatch(around, /mailto:shycodelix@gmail\.com\?/);
  }
});
