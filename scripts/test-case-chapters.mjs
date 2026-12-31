/* The case-study chapter rail is derived from the study's own sections.
   Run: node --test scripts/test-case-chapters.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as fc from "fast-check";
import "./import-shim.mjs";

const { caseStudies, caseStudyOrder } = await import("../app/work/case-studies.js");
const { chapterStep, chapterKeyAction, pickChapter, focusChapter } = await import("../components/ChapterRailSync.js");

const root = new URL("../", import.meta.url).pathname;
const study = readFileSync(root + "app/work/CaseStudy.js", "utf8");
const css = readFileSync(root + "app/editorial.css", "utf8");
const sync = readFileSync(root + "components/ChapterRailSync.js", "utf8");

test("every case study renders one chapter link per section and a matching anchor id", () => {
  assert.match(study, /<nav className="st-chapters" aria-label="Case study sections">/);
  assert.match(study, /cs\.sections\.map\(\(section\) => \([\s\S]*?href=\{`#st-sec-\$\{section\.n\}`\}/);
  assert.match(study, /id=\{`st-sec-\$\{section\.n\}`\}/);
  assert.ok(study.indexOf("st-chapters") < study.indexOf('className="st-body"'), "the chapter rail sits before the body");
  for (const slug of caseStudyOrder) {
    const entry = caseStudies[slug];
    if (!entry) continue;
    const ids = entry.sections.map((section) => section.n);
    assert.ok(ids.length > 0, `${slug} has sections`);
    assert.equal(new Set(ids).size, ids.length, `${slug} has unique section numbers`);
    for (const id of ids) assert.ok(String(id).length > 0);
  }
});

test("chapter ids are unique for any section list and anchors stay local", () => {
  fc.assert(
    fc.property(fc.uniqueArray(fc.oneof(fc.integer({ min: 1, max: 99 }), fc.constantFrom("a", "b", "c", "d")), { minLength: 1, maxLength: 12 }), (numbers) => {
      const hrefs = numbers.map((n) => `#st-sec-${n}`);
      assert.equal(new Set(hrefs).size, hrefs.length);
      assert.ok(hrefs.every((href) => href.startsWith("#")));
      return true;
    }),
    { numRuns: 100 },
  );
  assert.doesNotMatch(study, /yanxinzhang\.com/i, "no link or copy of the reference site");
});

test("the chapter rail styles use motion tokens and never reduce motion", () => {
  assert.match(css, /\.st-chapters a\s*\{[^}]*transition:\s*color var\(--dur-fast\) var\(--ed-ease\)/s);
  assert.match(css, /\.st-chapters-label\s*\{[^}]*transition:\s*transform var\(--dur-fast\) var\(--ed-ease\)/s);
  assert.match(css, /\.st-chapters a:hover \.st-chapters-label,\s*\n\.st-chapters a:focus-visible \.st-chapters-label\s*\{[^}]*transform:\s*translateX\(4px\)/s);
  assert.match(css, /\.st-sec\s*\{[^}]*scroll-margin-top:\s*96px/s);
  assert.doesNotMatch(css.slice(css.indexOf(".st-chapters"), css.indexOf(".st-body")), /prefers-reduced-motion/);
});

test("the R-153 case collage, reveal and active rail stay wired together", () => {
  assert.match(study, /import ChapterRailSync from "..\/..\/components\/ChapterRailSync"/);
  assert.match(study, /import Reveal from "..\/..\/components\/Reveal"/);
  assert.match(study, /<ChapterRailSync sections=\{cs\.sections\.map\(\(section\) => section\.n\)\} \/>/);
  assert.match(study, /<Reveal as="section" key=\{section\.n\} id=\{`st-sec-\$\{section\.n\}`\} className="st-sec" tabIndex=\{-1\}>/);
  assert.match(study, /className="st-grid st-collage"/);
  assert.match(study, /<Reveal as="figure" key=\{photo\.src\} delay=\{Math\.min\(index, 4\) \* 70\} data-ambient="16">/);
  assert.match(study, /className="st-collage-n"/);
  assert.match(sync, /window\.addEventListener\("scroll", onScroll, \{ passive: true \}\)/);
  assert.match(sync, /aria-current/);
  assert.match(sync, /dataset\.active = "true"/);
  assert.match(sync, /hashchange/);
  assert.match(sync, /const line = window\.innerHeight \* 0\.5/);
  assert.match(css, /\.st-chapters a\[data-active="true"\]/);
  assert.match(css, /\.st-collage\s*\{[^}]*grid-template-columns:\s*repeat\(12, minmax\(0, 1fr\)\)/s);
  assert.match(css, /\.st-collage figure:nth-child\(4n \+ 2\)\s*\{[^}]*margin-top:/s);
  assert.match(css, /\.st-collage figure:hover img,\s*\n\.st-collage figure:focus-within img\s*\{[^}]*transform:\s*scale\(1\.025\)/s);
  assert.match(css, /\.st-sec-in h2\s*\{[^}]*font-size:\s*clamp\(1\.55rem, 3vw, 2\.65rem\)/s);
  assert.match(css, /\.st-sec-in p:first-of-type\s*\{[^}]*color:\s*var\(--ed-ink\)/s);
});

/* R-163: chapter keyboard path and focus handling. */

function fakeChapterDocument({ missing = false, hidden = false, ariaHidden = false, inert = false, shown = false } = {}) {
  const classes = new Set(missing ? [] : shown ? ["reveal", "in"] : ["reveal"]);
  const element = missing ? null : {
    className: "reveal st-sec",
    hidden,
    getAttribute: (name) => (name === "aria-hidden" ? (ariaHidden ? "true" : null) : null),
    hasAttribute: (name) => (name === "inert" ? inert : name === "hidden" ? hidden : false),
    closest: (selector) =>
      (hidden && selector.includes("[hidden]")) || (inert && selector.includes("[inert]")) || (ariaHidden && selector.includes("aria-hidden"))
        ? element
        : null,
    classList: {
      contains: (name) => classes.has(name),
      add: (name) => classes.add(name),
    },
    focusOptions: null,
    focus(options) { this.focusOptions = options; doc.activeElement = element; },
  };
  const doc = {
    activeElement: null,
    getElementById: (id) => (element && id === "st-sec-7" ? element : null),
  };
  return { doc, element, classes };
}

test("chapter arrow keys move between chapters, wrap inside the list and never claim Tab", () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 24 }), fc.integer({ min: 0, max: 23 }), (count, raw) => {
      const index = raw % count;
      for (const key of ["ArrowRight", "ArrowDown"]) assert.equal(chapterStep(key, index, count), (index + 1) % count);
      for (const key of ["ArrowLeft", "ArrowUp"]) assert.equal(chapterStep(key, index, count), (index - 1 + count) % count);
      assert.equal(chapterStep("Home", index, count), 0);
      assert.equal(chapterStep("End", index, count), count - 1);
      for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"]) {
        const next = chapterStep(key, index, count);
        assert.ok(Number.isInteger(next) && next >= 0 && next < count, `${key} lands on a real chapter`);
      }
      return true;
    }),
    { numRuns: 200 },
  );
  for (const key of ["Tab", "Escape", "Enter", " ", "a", "PageDown"]) {
    assert.equal(chapterStep(key, 0, 3), null, `${key} is not a chapter step`);
  }
  assert.deepEqual(chapterKeyAction(" ", 1, 3), { activate: true, next: null });
  for (const key of ["Tab", "Escape", "Enter", "a"]) {
    assert.equal(chapterKeyAction(key, 1, 3), null, `${key} passes through untouched`);
  }
  assert.equal(chapterStep("ArrowRight", 0, 0), null);
  assert.equal(chapterStep("ArrowRight", 2, 2), null);
});

test("focus moves into the active chapter only when it is visible, never into hidden content", () => {
  fc.assert(
    fc.property(
      fc.record({ missing: fc.boolean(), hidden: fc.boolean(), ariaHidden: fc.boolean(), inert: fc.boolean(), shown: fc.boolean() }),
      (state) => {
        const { doc, element, classes } = fakeChapterDocument(state);
        const moved = focusChapter(doc, 7);
        if (state.missing || state.hidden || state.ariaHidden || state.inert) {
          assert.equal(moved, false);
          assert.equal(doc.activeElement, null, "focus stays where the reader was");
        } else {
          assert.equal(moved, true);
          assert.equal(doc.activeElement, element);
          assert.deepEqual(element.focusOptions, { preventScroll: true });
          assert.ok(classes.has("in"), "a reveal chapter is shown before focus lands in it");
        }
        return true;
      },
    ),
    { numRuns: 100 },
  );
  const { doc } = fakeChapterDocument();
  assert.equal(focusChapter(doc, 8), false, "a missing chapter leaves focus on its link");
});

test("the active chapter follows focus, and falls back to the reading line", () => {
  fc.assert(
    fc.property(
      fc.array(fc.integer({ min: -400, max: 2400 }), { minLength: 1, maxLength: 10 }),
      fc.integer({ min: 200, max: 1200 }),
      fc.integer({ min: 0, max: 9 }),
      fc.boolean(),
      (offsets, line, pickAt, focused) => {
        const tops = offsets.map((top, i) => ({ id: `st-sec-${i + 1}`, top }));
        const focusedId = focused ? tops[pickAt % tops.length].id : "st-sec-404";
        const active = pickChapter({ focusedId, line, tops });
        assert.ok(tops.some((top) => top.id === active), "the active chapter always exists");
        if (focused) {
          assert.equal(active, focusedId, "a focused chapter stays active");
        } else {
          const expected = [...tops].filter((top) => top.top <= line).at(-1)?.id || tops[0].id;
          assert.equal(active, expected, "without focus the reading line decides");
        }
        return true;
      },
    ),
    { numRuns: 200 },
  );
  assert.equal(pickChapter({ focusedId: null, line: 400, tops: [] }), "");
  assert.equal(
    pickChapter({ focusedId: "st-sec-2", line: 400, tops: [{ id: "st-sec-1", top: 0 }, { id: "st-sec-2", top: 700 }] }),
    "st-sec-2",
    "an on-screen focused chapter beats the reading line",
  );
});

test("scroll and hash sync never take focus, and the rail owns its keyboard path", () => {
  assert.match(sync, /const rail = document\.querySelector\(RAIL\)/);
  assert.match(sync, /const RAIL = "\.st-chapters"/);
  assert.match(sync, /rail\?\.addEventListener\("keydown", onKey\)/);
  assert.match(sync, /rail\?\.addEventListener\("click", onRailClick\)/);
  assert.match(sync, /rail\?\.removeEventListener\("keydown", onKey\)/);
  assert.match(sync, /rail\?\.removeEventListener\("click", onRailClick\)/);
  assert.match(sync, /chapterKeyAction\(event\.key, at, ordered\.length\)/);
  assert.match(sync, /if \(!action\) return;\s*\n\s*event\.preventDefault\(\);/);
  assert.match(sync, /focusChapter\(document, id\)/);
  const spy = sync.slice(sync.indexOf("const pick = "), sync.indexOf("const onKey = "));
  assert.ok(spy.length > 0 && spy.includes("setActive"), "the scroll spy is present");
  assert.doesNotMatch(spy, /\.focus\(/, "scroll and hash sync never steal focus");
});

test("the chapter links and the focused chapter show a visible focus ring at every width", () => {
  assert.match(css, /\.st-chapters a:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--ed-ink\);[^}]*outline-offset:\s*-2px;/s);
  assert.match(css, /\.st-sec:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--ed-blue\);/s);
  assert.doesNotMatch(css.slice(css.indexOf(".st-chapters"), css.indexOf(".st-body")), /outline:\s*(?:none|0)\b/);
});


test("Glitch Agency credits the SEA creators separately from the closed FIFINE campaign", () => {
  const credit = caseStudies["glitch-agency"].sections.find((section) => section.h === "SEA creators and brand partnerships");
  assert.ok(credit, "named case chapter");
  assert.equal(credit.n, "03");
  assert.match(credit.p[0], /SEA creator portfolio at Glitch Agency includes ArcherPerezz, Zendee, Seyrah and Abcidef/);
  assert.match(credit.p[1], /closed a content marketing campaign deal with FIFINE for Seyrah/);
  assert.equal(credit.p.length, 2, "only owner-confirmed creator and campaign facts");
});
