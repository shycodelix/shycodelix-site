import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

test("R-214: cu token layer carries the pinned MIT cu values and is loaded after site tokens", () => {
  const cu = read("app/cu-tokens.css");
  assert.match(cu, /harrycresswell\/cu/);
  assert.match(cu, /af17d371cd89ef79223bd705e732249529a77ef7/);
  assert.match(cu, /--cu-space-m: clamp\(1\.50rem, calc\(1\.37rem \+ 0\.65vw\), 1\.88rem\);/);
  assert.match(cu, /--cu-space-xl: clamp\(3\.00rem, calc\(2\.74rem \+ 1\.30vw\), 3\.75rem\);/);
  assert.match(cu, /--cu-step-1: clamp\(1\.20rem, calc\(1\.07rem \+ 0\.63vw\), 1\.56rem\);/);
  assert.match(cu, /--cu-font-size-meta: var\(--cu-step--1\);/);
  assert.match(cu, /--cu-line-height-compact: 1\.2;/);
  const layout = read("app/layout.js");
  assert.ok(layout.indexOf('import "./tokens.css";') < layout.indexOf('import "./cu-tokens.css";'), "cu layer loads after Shy tokens");
  assert.doesNotMatch(cu, /transition:|animation:|@keyframes|--dur-/, "cu token layer carries no motion");
});

test("R-214: only the .ho-featured section reads the cu tokens; motion stays unchanged", () => {
  const css = read("app/home.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
  const cuRules = rules.filter((rule) => /var\(--cu-/.test(rule.body));
  assert.ok(cuRules.length >= 4, "cu tokens are used");
  for (const rule of cuRules) {
    const selectors = rule.selector.split(",").map((s) => s.trim()).filter(Boolean);
    for (const selector of selectors) {
      assert.match(selector, /^\.ho-featured\b/, `cu token use is scoped to .ho-featured: ${selector}`);
    }
    assert.doesNotMatch(rule.body, /transition|animation|--dur-|--ease-/, `cu rule keeps motion unchanged: ${rule.selector}`);
  }
  for (const file of readdirSync(join(ROOT, "app")).filter((name) => name.endsWith(".css"))) {
    if (file === "cu-tokens.css" || file === "home.css") continue;
    assert.doesNotMatch(read(`app/${file}`), /var\(--cu-/, `${file} does not read cu tokens`);
  }
  const view = read("components/HomeView.js");
  assert.match(view, /className="ho-featured ed-sec--featured"/);
  assert.match(view, /className="[^"]*ho-featured-head/);
});
