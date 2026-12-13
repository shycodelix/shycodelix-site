/**
 * The homepage review, as properties.
 *
 * Each test is one defect measured at 390x844 on 2026-12-13. These read the
 * stylesheet and the captured markup, so they run in the build job where there
 * is no browser; the same five gates are measured in a real browser at 390 and
 * 1440 by scripts/home-reader-gate.mjs, which the accessibility job runs.
 *
 * Motion is not read or reduced here: nothing in these tests changes it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const css = await read("app/live-home/home.css");
const html = await read("app/live-home/body.html");
const motion = await read("components/HomeMotion.js");

// The last rule for a selector wins, so read that one: home.css keeps an older
// layer above the review block at the end of the file.
const rule = (selector, source = css) => {
  const at = source.lastIndexOf(selector);
  if (at < 0) return null;
  const open = source.indexOf("{", at);
  const close = source.indexOf("}", open);
  return source.slice(open + 1, close);
};

test("a reveal is visible without the observer ever firing", async () => {
  const base = rule("#live-home .reveal{");
  assert.ok(base, "the reveal has a base rule");
  assert.match(base, /opacity:1/, "at rest it is opaque, so a page with no script reads");
  assert.doesNotMatch(base, /opacity:0/, "nothing hides it by default");

  const armed = rule("#live-home[data-reveal=on] .reveal:not(.in)");
  assert.ok(armed, "hiding needs the arming attribute");
  assert.match(armed, /opacity:0/, "and only then is it hidden first");

  assert.match(motion, /setTimeout\([\s\S]{0,200}?1500\)/, "a 1.5s fallback shows every row");
  assert.match(motion, /classList\.add\("in"\)/, "the observer adds the same class");
  assert.match(motion, /removeAttribute\("data-reveal"\)/, "and the cleanup gives the page back");
});

test("no section paints a translucent black over the opposite background", async () => {
  const washes = [...css.matchAll(/background:color-mix\(in oklab,#000 ([\d.]+)%,transparent\)/g)];
  assert.deepEqual(washes.map((m) => m[1]), [], "no section fill is a percentage of black over what is behind it");
  for (const sel of ["#avante", "#career", "#lab", "#setup", ".rd-contact", ".rd-foot"]) {
    const at = css.lastIndexOf(`#live-home .page.rd ${sel}`);
    assert.ok(at > 0, `${sel} has its own fill rule`);
    const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
    assert.match(body, /background:var\(--rd-paper/, `${sel} paints one opaque colour`);
  }
});

test("the orange band is the height of its rows", async () => {
  for (const sel of ["#live-home .rd-capability-band{", "#live-home .page.rd .rd-capabilities{"]) {
    const body = rule(sel);
    if (!body) continue;
    assert.doesNotMatch(body, /(^|[;{])\s*height:/, `${sel} does not fix its height`);
    assert.doesNotMatch(body, /(^|[;{])\s*min-height:/, `${sel} does not force a minimum`);
  }
  // The band is the section; the section is a grid of eyebrow, heading, intro
  // and rows, so its height is their height plus its padding and gaps.
  const sec = rule("#live-home .page.rd .rd-capabilities{") || "";
  assert.ok(!/height:/.test(sec), "the capabilities section sizes itself");
});

test("no plate is drawn empty at 390", async () => {
  assert.doesNotMatch(html, /rd-motion-strip/, "the canvas nothing drew is gone from the markup");
  assert.doesNotMatch(css, /rd-motion-strip/, "and its rules with it");
  assert.doesNotMatch(html, /<canvas[^>]*aria-hidden="true"[^>]*><\/canvas>/, "no bare decorative canvas is left");
  const portraits = [...html.matchAll(/<figure class="rd-portrait">([\s\S]{0,400}?)<\/figure>/g)];
  assert.ok(portraits.length > 0, "the portrait is in the markup");
  for (const p of portraits) assert.match(p[1], /<img /, "and it holds a picture");
  const note = rule("@media (max-width:48rem){\n#live-home .page.rd .rd-hero-note{");
  assert.ok(note, "the note has a rule at 390");
  assert.match(note, /display:flex/, "and it is shown, not display:none");
});

test("the statement chip never covers a word", async () => {
  const chip = rule("#live-home .page.rd .rd-statement-chip{") || "";
  assert.ok(chip, "the chip has a rule");
  assert.match(chip, /height:1\.12em/, "it is a little over one em of its own line");
  assert.match(chip, /margin:0 \.6em/, "and it keeps clear of the word before it");
  assert.doesNotMatch(chip, /position:absolute/, "it stays in the flow, so it cannot sit over the sentence");
  assert.match(chip, /overflow:hidden/, "its picture is clipped to the chip");
  const label = rule("#live-home .page.rd .rd-statement-chip span{") || "";
  assert.match(label, /font-size:\.6em/, "the label is 60% of the line, not 42%");
  assert.match(label, /inset:0/, "and it fills the chip");
  assert.match(label, /display:flex/, "centred, not pushed to the baseline");
  assert.equal((html.match(/rd-statement-chip/g) || []).length, 2, "two chips, each inside its own line");
  const chips = [...html.matchAll(/<span class="rd-statement-chip"/g)].map((m) => m.index);
  const lines = [...html.matchAll(/<span class="rd-statement-line"/g)].map((m) => m.index);
  assert.equal(lines.length, 3, "the statement is three lines");
  assert.equal(chips.length, 2, "two chips");
  for (const at of chips) {
    const owner = lines.filter((l) => l < at).pop();
    assert.ok(owner !== undefined && at - owner < 260, "each chip is inside a line, so the line makes room for it");
  }
});
