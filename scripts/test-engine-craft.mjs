/**
 * The anti-slop rules. A gate is only worth having if its own verdicts are
 * tested: a pattern that starts matching its own documentation would fail the
 * site for nothing.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CRAFT_RULES, TIERS, craftReport, ruleOf, scanSource } from "../packages/avante-engine/src/craft.js";

const scan = (source) => scanSource(source, "fixture.css");
const ids = (findings) => findings.map((finding) => finding.rule);

test("placeholder copy is a floor finding, with its line", () => {
  const findings = scan("body { color: red; }\n/* TODO: real copy */\np { content: \"Lorem ipsum\"; }");
  assert.deepEqual(ids(findings), ["placeholder-copy", "placeholder-copy"]);
  assert.equal(findings[0].tier, TIERS.FLOOR);
  assert.equal(findings[0].line, 2);
  assert.equal(findings[1].line, 3);
});

test("a gradient headline is a floor finding", () => {
  const findings = scan(".h1 { background: linear-gradient(#fff, #000); background-clip: text; }");
  assert.deepEqual(ids(findings), ["gradient-text"]);
  assert.equal(findings[0].pass, undefined);
  assert.ok(findings[0].why.includes("gradient"));
});

test("the default violet is a floor finding, a chosen accent is not", () => {
  assert.deepEqual(ids(scan(".x { color: #8b5cf6; }")), ["slop-accent"]);
  // Both utility names are hits: a from-purple/to-indigo pair is two findings.
  assert.deepEqual(ids(scan(".x { background: linear-gradient(from-purple-500, to-indigo-600); }")), ["slop-accent", "slop-accent"]);
  assert.deepEqual(ids(scan(".x { color: #ff7a1a; }")), []);
});

test("a zero-offset halo is a reflex, an offset shadow is not", () => {
  assert.deepEqual(ids(scan(".x { text-shadow: 0 0 12px #fff; }")), ["zero-offset-glow"]);
  assert.equal(scan(".x { text-shadow: 0 0 12px #fff; }")[0].tier, TIERS.REFLEX);
  assert.deepEqual(ids(scan(".x { text-shadow: 0 1px 4px #000; }")), []);
  assert.deepEqual(ids(scan(".x { box-shadow: 0 0 0 1px #000; }")), [], "a zero-blur ring is a border");
});

test("tracked capitals are reported at finish, not blocked", () => {
  const findings = scan(".lab { text-transform: uppercase; letter-spacing: 0.08em; }");
  assert.deepEqual(ids(findings), ["tracked-caps"]);
  assert.equal(findings[0].tier, TIERS.FINISH);
});

test("a clean file has no findings and the report passes", () => {
  const report = craftReport([
    { path: "a.css", source: ".a { color: #ff7a1a; border: 1px solid #000; }" },
    { path: "b.css", source: ".b { box-shadow: 0 8px 24px rgba(0,0,0,.4); }" },
  ]);
  assert.equal(report.findings.length, 0);
  assert.equal(report.pass, true);
});

test("one floor finding fails the report, counting each tier", () => {
  const report = craftReport([
    { path: "a.css", source: ".a { text-shadow: 0 0 8px #fff; }" },
    { path: "b.css", source: "/* coming soon */ .b { color: #7c3aed; }" },
  ]);
  assert.equal(report.floor, 2);
  assert.equal(report.reflex, 1);
  assert.equal(report.finish, 0);
  assert.equal(report.pass, false);
  assert.ok(report.findings.every((finding) => finding.path === "a.css" || finding.path === "b.css"));
});

test("the rules are frozen, named, and each carries a reason", () => {
  assert.ok(Object.isFrozen(CRAFT_RULES));
  for (const rule of CRAFT_RULES) {
    assert.match(rule.id, /^[a-z][a-z-]+$/);
    assert.ok(Object.values(TIERS).includes(rule.tier));
    assert.ok(rule.why.length > 10);
    assert.ok(rule.pattern.global, `${rule.id} must be global`);
  }
  assert.equal(ruleOf("gradient-text").tier, TIERS.FLOOR);
  assert.equal(ruleOf("nope"), null);
});

test("a rule scanning twice finds the same occurrences", () => {
  // A shared lastIndex is the classic way a global regex skips the second file.
  assert.equal(scan(".x { color: #8b5cf6; }").length, 1);
  assert.equal(scan(".x { color: #8b5cf6; }").length, 1);
});
