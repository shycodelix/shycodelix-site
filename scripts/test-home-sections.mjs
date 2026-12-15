/* The editorial home's invariants, as data and source properties.
   Run: node --test scripts/test-home-sections.mjs

   Guards the parts a screenshot cannot: thirteen real works in order, every
   missing metric left as the literal marker rather than invented, the three
   pillars numbered continuously from (01.01) to (03.06), the section order
   from hero to footer, one h1, no link to the reference site, and no
   reduced-motion branch. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import fc from "fast-check";
import {
  HOME_CLIENTS,
  HOME_PILLARS,
  HOME_STATEMENT,
  HOME_WORKS,
} from "../lib/home-data.js";

const root = new URL("../", import.meta.url).pathname;
const view = readFileSync(root + "components/HomeView.js", "utf8");
const css = readFileSync(root + "app/home.css", "utf8");
const data = readFileSync(root + "lib/home-data.js", "utf8");

const EXPECTED_SLUGS = [
  "pubg-mobile",
  "acadarena",
  "abaddon",
  "ti11",
  "lionne",
  "polaris",
  "avante",
  "drippy-lab",
  "glitch-agency",
  "axa",
  "shycodelix-site",
  "clipfarm",
  "reels-shorts",
];

test("thirteen real works, in the map's order, each with an existing card image", () => {
  assert.equal(HOME_WORKS.length, 13);
  assert.deepEqual(HOME_WORKS.map((work) => work.slug), EXPECTED_SLUGS);
  assert.equal(new Set(HOME_WORKS.map((work) => work.slug)).size, 13);
  fc.assert(
    fc.property(fc.constantFrom(...HOME_WORKS), (work) => {
      assert.ok(existsSync(root + "public" + work.og), `${work.slug}: ${work.og} missing`);
      assert.ok(work.name && work.client && work.copy, `${work.slug}: incomplete copy`);
      assert.ok(!/%/.test(work.copy), `${work.slug}: a made-up percentage would show here`);
      assert.ok(["9–12th · The International 2022", "(fill: numbers)"].includes(work.metric), `${work.slug}: unexpected metric ${work.metric}`);
    }),
    { numRuns: 40 },
  );
});

test("a work without a measured number keeps the (fill: numbers) marker in data", () => {
  const marked = HOME_WORKS.filter((work) => work.metric === "(fill: numbers)");
  assert.equal(marked.length, 12);
  assert.ok(data.includes("(fill: numbers)"));
  assert.equal(HOME_WORKS.find((work) => work.slug === "ti11").metric, "9–12th · The International 2022");
  assert.ok(!view.includes("(fill: numbers)"), "the marker is not printed on the home");
});

test("three pillars carry (01.01) through (03.06) without a gap or duplicate", () => {
  assert.deepEqual(HOME_PILLARS.map((pillar) => pillar.n), ["01", "02", "03"]);
  assert.deepEqual(HOME_PILLARS.map((pillar) => pillar.label), ["craft", "rosters", "presence"]);
  const numbers = HOME_PILLARS.flatMap((pillar) => {
    assert.equal(pillar.items.length, 6, `${pillar.label}: six sub-numbers`);
    return pillar.items.map(([n, label]) => {
      assert.ok(label.trim().length > 0);
      return n;
    });
  });
  const expected = ["01", "02", "03"].flatMap((n) => Array.from({ length: 6 }, (_, i) => `${n}.0${i + 1}`));
  assert.deepEqual(numbers, expected);
  assert.equal(new Set(numbers).size, 18);
});

test("the home sections run hero, intro, play, featured work, what i do, clients, close, footer", () => {
  const order = ["ho-hero", "ho-intro", "ho-play-sec", "ho-featured", "ho-what", "ho-clients", "ho-close", "ho-foot"];
  const at = order.map((name) => view.indexOf(`className="${name}`));
  at.forEach((index, i) => assert.ok(index > -1, `${order[i]} missing`));
  assert.deepEqual([...at].sort((a, b) => a - b), at, "sections are in reading order");
  assert.equal((view.match(/<h1\b/g) || []).length, 1, "one h1 on the page");
  assert.equal((view.match(/className="ed-head ho-head/g) || []).length, 3, "three editorial heads");
});

test("every section is wrapped in the editorial entrance motion, never reduced", () => {
  fc.assert(
    fc.property(fc.constantFrom("intro", "play-sec", "featured", "what", "clients", "close"), (section) => {
      assert.ok(view.includes(`className="ho-${section}`), `${section}: section exists`);
      return true;
    }),
    { numRuns: 6 },
  );
  for (const name of ["ho-intro", "ho-play-sec", "ho-featured", "ho-what", "ho-clients", "ho-close", "ho-foot"]) {
    assert.ok(new RegExp(`<Reveal[^>]*className="${name}`).test(view), `${name} is revealed on entry`);
  }
  assert.doesNotMatch(view + css, /prefers-reduced-motion/);
});

test("the home keeps the editorial visual rules: one accent, no reference-site link", () => {
  assert.ok(HOME_STATEMENT.length > 100);
  assert.ok(HOME_CLIENTS.length >= 12);
  assert.ok(!/yanxinzhang\.com/i.test(view + data), "no link to the reference site");
  assert.match(css, /\.page\.cr\.ho-page\s*\{[^}]*background:\s*var\(--ed-paper\)/s);
  assert.match(css, /\.page\.cr\.ho-page\s*\{[^}]*color:\s*var\(--ed-ink\)/s);
  assert.match(css, /\.ho-pill\s*\{[^}]*background:\s*var\(--ed-accent\)/s);
  // 166 / 166 / −0.04em / 600 and the 36/54 statement are stated on the home.
  assert.match(css, /\.ho-hero-title,\s*\.ho-head\s*\{[^}]*font-size:\s*clamp\(44\.967px,\s*11\.53vw,\s*166px\)[^}]*letter-spacing:\s*-0\.04em[^}]*font-weight:\s*600/s);
  assert.match(css, /\.ho-intro\s*\{[^}]*height:\s*717px/s);
});
