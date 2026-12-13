/* The motion rules, as tests that fail on the old code:
   - no route ships a reduced-motion switch, and the motion system never lowers
     itself; a rule that hides `.marquee`/`.curtain` must be a print rule only.
   - the ambient loop is one requestAnimationFrame call site, writes transform
     only, and its arithmetic is bounded and monotonic.
   - `/lab` is a door to the desk, not a page.
   - the corner mark turns on the reading routes and not over the desk's glass.
   Each assertion names the commit it guards. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import fc from "fast-check";
import { offsetFor } from "../lib/ambientMath.js";

const root = new URL("../", import.meta.url).pathname;

function files(dir, out = []) {
  for (const name of readdirSync(join(root, dir))) {
    const rel = join(dir, name);
    const st = statSync(join(root, rel));
    if (st.isDirectory()) files(rel, out);
    else if (/\.(css|js)$/.test(name)) out.push(rel);
  }
  return out;
}

const sheets = files("app").concat(files("components"), files("lib"));

test("no stylesheet or module switches motion off for prefers-reduced-motion (aafb556d)", () => {
  const offenders = sheets.filter((f) => /prefers-reduced-motion/.test(readFileSync(join(root, f), "utf8")));
  assert.deepEqual(offenders, []);
});

test("the motion system never lowers itself and has no reduce branch (67b6f710)", async () => {
  const { motionAllowed } = await import("../packages/motion/index.js");
  assert.equal(motionAllowed(), true);
  const src = readFileSync(join(root, "packages/motion/index.js"), "utf8");
  assert.doesNotMatch(src, /matchMedia\(|prefers-reduced-motion/);
});

test("one requestAnimationFrame loop, and it writes transform only (ambient)", () => {
  const src = readFileSync(join(root, "components/Ambient.js"), "utf8");
  const callbacks = [...src.matchAll(/requestAnimationFrame\(([A-Za-z]+)\)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(callbacks)], ["frame"], "one loop, one callback");
  assert.match(src, /style\.transform = `translate3d\(/);
  assert.doesNotMatch(src, /style\.(width|height|top|left|margin) =/);
});

test("offsetFor stays inside its bounds and is monotonic in scroll", () => {
  fc.assert(
    fc.property(
      fc.double({ min: 0, max: 20000, noNaN: true }),
      fc.double({ min: 0, max: 20000, noNaN: true }),
      fc.double({ min: 1, max: 4000, noNaN: true }),
      fc.integer({ min: 200, max: 2000 }),
      (scrollY, top, height, vh) => {
        const v = offsetFor(scrollY, top, height, vh);
        assert.ok(v >= -1 && v <= 1, `bounded: ${v}`);
        assert.ok(offsetFor(scrollY + 1, top, height, vh) >= v, "monotonic");
      },
    ),
  );
});

test("an element centred in the viewport sits at rest", () => {
  fc.assert(
    fc.property(fc.double({ min: 0, max: 9000, noNaN: true }), fc.integer({ min: 1, max: 3000 }), (top, height) => {
      const vh = 900;
      const scroll = top + height / 2 - vh / 2;
      assert.ok(Math.abs(offsetFor(scroll, top, height, vh)) < 1e-9);
    }),
  );
});

test("/lab is a door to the desk (aafb556d)", () => {
  const src = readFileSync(join(root, "app/lab/page.js"), "utf8");
  assert.match(src, /redirect\("\/os\/desktop"\)/);
  assert.doesNotMatch(src, /<main|<section/);
});

test("the corner mark turns on the reading routes and never over the desk (ambient)", () => {
  const src = readFileSync(join(root, "components/CornerBars.js"), "utf8");
  assert.match(src, /pathname\.startsWith\("\/os\/"\) \? "" : "amb-spin"/);
  const css = readFileSync(join(root, "app/ambient.css"), "utf8");
  assert.match(css, /ambSpin [\d.]+s linear infinite/);
});

function test(name, fn) {
  const t = globalThis.__tests || (globalThis.__tests = []);
  t.push([name, fn]);
}

const list = globalThis.__tests;
const fails = [];
for (const [name, fn] of list) {
  try {
    await fn();
    console.log(`ok   ${name}`);
  } catch (error) {
    fails.push(name);
    console.log(`FAIL ${name}\n     ${error.message.split("\n")[0]}`);
  }
}
export default fails.length;
