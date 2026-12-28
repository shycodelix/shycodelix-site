/* The editorial home's invariants, as data and source properties.
   Run: node --test scripts/test-home-sections.mjs

   Guards the parts a screenshot cannot: eleven real works in chronology, every
   missing metric left as the literal marker rather than invented, every work
   row carrying a pill, two title lines, three real skills and existing media,
   the three pillars numbered continuously from (01.01) to (03.06), the 26
   client wall names, the seven reveal sections in reading order, one h1, the
   measured boxes and colours, no link to the reference site, and a reduced-motion-safe ticker. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as fc from "fast-check";
import {
  HOME_CLIENTS,
  HOME_PILLARS,
  HOME_STATEMENT,
  HOME_VIDEO,
  HOME_WORKS,
  MARKS,
  WALL_ORDER,
  WORDMARKS,
} from "../lib/home-data.js";

const root = new URL("../", import.meta.url).pathname;
const view = readFileSync(root + "components/HomeView.js", "utf8");
const ticker = readFileSync(root + "components/BrandTicker.js", "utf8");
const css = readFileSync(root + "app/home.css", "utf8");
const data = readFileSync(root + "lib/home-data.js", "utf8");
const brandWall = readFileSync(root + "app/brandWall.js", "utf8");

const EXPECTED_SLUGS = [
  "glitch-agency", "axa", "reels-shorts", "drippy-lab", "avante", "pubg-mobile", "acadarena",
  "abaddon", "ti11", "lionne", "polaris",
];

test("eleven featured works newest first, with real media and fields", () => {
  assert.equal(HOME_WORKS.length, 11);
  assert.deepEqual(HOME_WORKS.map((work) => work.slug), EXPECTED_SLUGS);
  assert.equal(new Set(HOME_WORKS.map((work) => work.slug)).size, 11);
  fc.assert(
    fc.property(fc.constantFrom(...HOME_WORKS), (work) => {
      assert.ok(existsSync(root + "public" + work.og), `${work.slug}: ${work.og} missing`);
      assert.ok(existsSync(root + "public" + work.media), `${work.slug}: ${work.media} missing`);
      assert.ok(work.name && work.client && work.copy, `${work.slug}: incomplete copy`);
      assert.ok(work.pill, `${work.slug}: pill tag missing`);
      assert.ok(work.line1 && work.line2, `${work.slug}: two-line title missing`);
      assert.notEqual(work.line1, work.line2, `${work.slug}: two distinct title lines`);
      assert.equal(work.skills.length, 3, `${work.slug}: three grey skill lines`);
      for (const skill of work.skills) assert.ok(skill.trim().length > 0, `${work.slug}: empty skill line`);
      assert.ok(!/%/.test(work.copy), `${work.slug}: a made-up percentage would show here`);
      assert.ok(["9–12th · The International 2022", "(fill: numbers)"].includes(work.metric), `${work.slug}: unexpected metric ${work.metric}`);
    }),
    { numRuns: 60 },
  );
  assert.ok(existsSync(root + "public" + HOME_VIDEO.webm), "webm video exists");
  assert.ok(existsSync(root + "public" + HOME_VIDEO.mp4), "mp4 video exists");
});

test("a work without a measured number keeps the (fill: numbers) marker in data", () => {
  const marked = HOME_WORKS.filter((work) => work.metric === "(fill: numbers)");
  assert.equal(marked.length, 10);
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

const NEW_MARK_DIMS = {
  "Glitch Agency": ["glitch-agency-mark.svg", 200, 200],
  "ArcherPerezz": ["archerperezz.png", 1600, 492],
  "AXA Philippines": ["axa-philippines-mark.svg", 100, 100],
  "Whatnot": ["whatnot.svg", 512, 99],
  "Abaddon Esports": ["abaddon-esports-mark.png", 2048, 2048],
  "Lionne Esports": ["lionne-esports.png", 2049, 2049],
  "Polaris Esports": ["polaris-esports.png", 4551, 951],
  "Alorica": ["alorica.svg", 443, 127],
  "IntouchCX": ["intouchcx.svg", 241, 37],
  "Nooga Taxi": ["nooga-taxi.png", 1500, 400],
  "Gazoop": ["gazoop.png", 250, 200],
};

test("the 26 clients follow WALL_ORDER and each name resolves to exactly one mark or wordmark", () => {
  assert.equal(MARKS.length, 21);
  assert.equal(WORDMARKS.length, 5);
  assert.deepEqual(WORDMARKS, ["UNITY Productions", "FIFINE", "Zendee", "Seyrah", "Abcidef"]);
  assert.equal(WALL_ORDER.length, 26);
  assert.equal(new Set(WALL_ORDER).size, 26);
  assert.equal(HOME_CLIENTS.length, 26);
  assert.equal(new Set(HOME_CLIENTS).size, 26);
  assert.deepEqual(HOME_CLIENTS, WALL_ORDER);
  assert.deepEqual([...MARKS.map((mark) => mark.name), ...WORDMARKS].sort(), [...WALL_ORDER].sort());
  fc.assert(
    fc.property(fc.constantFrom(...WALL_ORDER), (name) => {
      const marks = MARKS.filter((mark) => mark.name === name);
      const words = WORDMARKS.filter((word) => word === name);
      assert.equal(marks.length + words.length, 1, `${name}: exactly one mark or wordmark`);
      assert.equal(WALL_ORDER.filter((entry) => entry === name).length, 1, `${name}: once in WALL_ORDER`);
      assert.ok(existsSync(root + "public" + (marks[0]?.src || "/brands/PROVENANCE.md")), `${name}: asset exists`);
    }),
    { numRuns: 84 },
  );
  fc.assert(
    fc.property(fc.constantFrom(...MARKS), (mark) => {
      assert.ok(existsSync(root + "public" + mark.src), `${mark.name}: ${mark.src} missing`);
      assert.ok(["dark", "light"].includes(mark.ink), `${mark.name}: ink is dark or light`);
    }),
    { numRuns: 60 },
  );
  for (const [name, [file, width, height]] of Object.entries(NEW_MARK_DIMS)) {
    const mark = MARKS.find((entry) => entry.name === name);
    assert.ok(mark, `${name}: mark present`);
    assert.equal(mark.src, `/brands/${file}`, `${name}: supplied file path`);
    assert.equal(mark.width, width, `${name}: native width`);
    assert.equal(mark.height, height, `${name}: native height`);
    assert.ok(existsSync(root + "public/brands/" + file), `${name}: ${file} missing`);
  }
  assert.equal(MARKS.find((mark) => mark.name === "IntouchCX").ink, "light");
  assert.equal(MARKS.find((m) => m.name === "Avante Esports").src, "/brands/avante-esports.svg", "Avante uses the re-cropped padded source mark");
  assert.ok(css.includes("filter: grayscale(1) brightness(0) invert(1)"), "every mark is one colour");
  assert.ok(!/ho-mark\[data-ink="dark"\][^}]*background:\s*#fff/i.test(css), "no white tile behind dark marks");
  assert.ok(brandWall.includes("export const MARKS") && brandWall.includes("export const WORDMARKS") && brandWall.includes("export const WALL_ORDER"));
});

test("each client name shows in exactly one visible list on the home, and every WALL_ORDER name resolves to a mark or a wordmark", () => {
  // One wall and one marquee; the rolling names list and footer mark/word wall are gone.
  assert.equal((view.match(/className="ho-clients-wall"/g) || []).length, 1, "one clients wall");
  assert.equal((view.match(/<BrandTicker/g) || []).length, 1, "one brands marquee");
  assert.doesNotMatch(view, /ho-client-roll|ho-client-name|ho-foot-wall|ho-foot-mark|ho-foot-word/);
  assert.doesNotMatch(css, /\.ho-client-roll|\.ho-client-name|\.ho-foot-wall|\.ho-foot-mark|\.ho-foot-word/);
  const wallBlock = view.slice(view.indexOf('className="ho-clients-wall"'), view.indexOf('className="ho-clients-media"'));
  assert.equal((wallBlock.match(/WALL_ORDER\.map/g) || []).length, 1, "wall maps WALL_ORDER once");
  assert.match(wallBlock, /ho-mark/);
  assert.match(wallBlock, /ho-wordmark/);
  // The kinetic brand strip lives inside the clients section, above the grid,
  // and appears exactly once.
  const clientsStart = view.indexOf('className="ho-clients"');
  const clientsEnd = view.indexOf('</Reveal>', clientsStart);
  const clientsBlock = view.slice(clientsStart, clientsEnd);
  const marqueeAt = clientsBlock.indexOf('<BrandTicker brands={HOME_CLIENTS}');
  assert.ok(marqueeAt > -1, "marquee is inside the clients section");
  assert.ok(marqueeAt < clientsBlock.indexOf('className="ho-clients-wall"'), "marquee sits above the logo grid");
  assert.equal((view.match(/<BrandTicker/g) || []).length, 1, "kinetic strip appears exactly once");
  assert.equal((view.match(/ho-foot-marquee/g) || []).length, 0, "old footer strip is removed");
  const marqueeBlock = ticker;
  assert.match(marqueeBlock, /\[0, 1\]\.map/, "brands marquee has two loop copies");
  assert.match(marqueeBlock, /brands\.map/);
  assert.deepEqual(HOME_CLIENTS, WALL_ORDER);
  const wallSlots = WALL_ORDER.map((name) => {
    if (MARKS.filter((mark) => mark.name === name).length === 1) return { kind: "mark", name };
    if (WORDMARKS.filter((word) => word === name).length === 1) return { kind: "wordmark", name };
    return null;
  });
  assert.ok(wallSlots.every(Boolean), "every WALL_ORDER name resolves");
  fc.assert(
    fc.property(fc.constantFrom(...WALL_ORDER), (name) => {
      assert.equal(wallSlots.filter((slot) => slot && slot.name === name).length, 1, `${name}: exactly one visible wall slot`);
    }),
    { numRuns: 84 },
  );
});

test("the home sections run hero, intro, play, featured work, what i do, clients, close, footer", () => {
  const order = ["ho-hero", "ho-intro", "ho-play-sec", "ho-featured", "ho-what", "ho-clients", "ho-close", "ho-foot"];
  const at = order.map((name) => view.indexOf(`className="${name}`));
  at.forEach((index, i) => assert.ok(index > -1, `${order[i]} missing`));
  assert.deepEqual([...at].sort((a, b) => a - b), at, "sections are in reading order");
  assert.equal((view.match(/<h1\b/g) || []).length, 1, "one h1 on the page");
  assert.equal((view.match(/className="ed-head ho-head/g) || []).length, 3, "three editorial heads");
  assert.equal((view.match(/<Reveal\b/g) || []).length, 7, "seven reveal sections");
});

test("the home carries its named design parts: kinetic hero, inline statement, work rows, orange rows, logo wall", () => {
  // hero: centred kinetic statement with inline image/video tiles and clipped edge pieces
  assert.match(view, /ho-kinetic/);
  assert.match(view, /ho-k-row-1[\s\S]*ho-k-word/);
  assert.match(view, /ho-hero-pieces/);
  assert.match(view, /ho-k-chip[\s\S]*<Reel/);
  // intro: italic serif words, inline media tiles, orange pill word
  assert.match(view, /ed-stmt-alt/);
  assert.match(view, /ho-stmt-media/);
  assert.match(view, /ho-stmt-pill/);
  // words are atomic inline-blocks so a phone wraps the statement instead of clipping it
  assert.match(css, /\.ho-stmt-unit\s*\{[^}]*display:\s*inline-block/s);
  assert.match(css, /\.ho-stmt \.ed-stmt-word\s*\{[^}]*margin-right:\s*0/s);
  // featured work rows: pill tag, two-line title, client, three grey skills, round arrow
  assert.match(view, /ho-work-tag/);
  assert.match(view, /ho-work-title/);
  assert.match(view, /ho-work-client/);
  assert.match(view, /ho-work-skills/);
  assert.match(view, /ho-work-arrow/);
  // what i do: big numbered rows and image chips
  assert.match(view, /ho-do-n/);
  assert.match(view, /ho-do-chips/);
  // clients and footer: big type and logo wall
  assert.match(view, /ho-clients-wall/);
  assert.match(ticker, /ho-brands-marquee/);
  assert.doesNotMatch(view, /ho-client-roll|ho-foot-wall/);
  // nav: bottom corners are about left and play right, with the old labels gone
  assert.doesNotMatch(view + data, /href="\/os\/desktop">lab/);
});

test("the measured boxes, colours and 129px headings are stated at 1440", () => {
  assert.ok(HOME_STATEMENT.length > 100);
  assert.doesNotMatch(view + data + css, /yanxinzhang\.com/i, "no link to the reference site");
  // headings: 129px Outfit at 1440
  assert.match(css, /\.ho-head\s*\{[^}]*font-family:\s*var\(--ed-display\)[^}]*font-size:\s*clamp\(46px,\s*8\.9584vw,\s*129px\)[^}]*font-weight:\s*600/s);
  assert.match(css, /@media \(min-width: 1440px\)\s*\{\s*\.ho-head\s*\{\s*font-size:\s*129px;/s);
  // full-bleed colours: featured white, what-i-do orange rgb(255,98,0), clients black
  assert.match(css, /--ed-orange:\s*rgb\(255,\s*98,\s*0\)/);
  assert.match(css, /--ho-black:\s*#000000/);
  assert.match(css, /\.ho-featured\s*\{[^}]*height:\s*2072px[^}]*background:\s*var\(--ed-paper\)/s);
  assert.match(css, /\.ho-what\s*\{[^}]*height:\s*1217px[^}]*background:\s*var\(--ed-orange\)/s);
  assert.match(css, /\.ho-clients\s*\{[^}]*height:\s*1491px[^}]*background:\s*var\(--ho-black\)/s);
  // the eight sections sum to 7592; the R-275 ledger adds 178.5 flow offset
  // (page height 7771) and the three colour sections land at the measured y values
  const heights = {
    "ho-hero": 900,
    "ho-intro": 620,
    "ho-play-sec": 299,
    "ho-featured": 2072,
    "ho-what": 1217,
    "ho-clients": 1491,
    "ho-close": 420,
    "ho-foot": 573,
  };
  assert.equal(Object.values(heights).reduce((a, b) => a + b, 0), 7592);
  const ledgerOffset = 178.5;
  assert.equal(heights["ho-hero"] + ledgerOffset, 1078.5);
  assert.equal(1078.5 + heights["ho-intro"], 1698.5);
  assert.equal(1698.5 + heights["ho-play-sec"], 1997.5);
  assert.equal(1997.5 + heights["ho-featured"], 4069.5);
  assert.equal(4069.5 + heights["ho-what"], 5286.5);
  assert.equal(5286.5 + heights["ho-clients"], 6777.5);
  assert.equal(6777.5 + heights["ho-close"], 7197.5);
  assert.equal(7197.5 + heights["ho-foot"], 7770.5);
  assert.equal(Math.round(7592 + ledgerOffset), 7771);
  for (const [name, height] of Object.entries(heights)) {
    if (name === "ho-foot") assert.match(css, /\.page\.cr \.ho-foot\s*\{[^}]*height:\s*573px/s);
    else assert.match(css, new RegExp(`\\.${name}\\s*\\{[^}]*height:\\s*${height}px`, "s"), `${name} height ${height}px`);
  }
  assert.match(readFileSync(root + "app/yx-motion.css", "utf8"), /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.ho-brands-toggle/);
  // labels invert on the orange and black sections
  assert.match(view, /className="ho-what"[^>]*data-cb-invert="true"/);
  assert.match(view, /className="ho-clients"[^>]*data-cb-invert="true"/);
  assert.match(view, /className="ho-foot"[^>]*data-cb-invert="true"/);
  assert.match(css, /body:has\(\.ho-page\) \.cb\[data-invert="true"\]\s*\{[^}]*color:\s*#ffffff/s);
});

test("the home's orange band, pill and closing block keep text at AA contrast", () => {
  // Ink on the accent pill: 5.4:1. The faint .56 alpha was 4.54:1; the darker
  // .88 on the orange band is ~5.8:1. The closing line is ink, not accent orange.
  assert.match(css, /\.ho-stmt-pill\s*\{[^}]*background:\s*var\(--ed-accent\)[^}]*color:\s*var\(--ed-ink\)/s);
  assert.match(css, /\.ho-do-list\s*\{[^}]*color:\s*rgba\(11,\s*11,\s*11,\s*0\.88\)/s);
  assert.match(css, /\.page\.cr \.ho-close \.cr-close-line\s*\{[^}]*color:\s*var\(--ed-ink\)/s);
  assert.match(css, /\.page\.cr \.ho-close \.cr-close-lead\s*\{[^}]*color:\s*rgba\(11,\s*11,\s*11,\s*0\.72\)/s);
});

test("featured work rows clear the four fixed corner labels at 1440 and 390", () => {
  // Measured label boxes on the live page (layout width excludes the 15px scrollbar):
  //   1440: left labels end at 114, right labels start at 1322 (tl/tr/bl/br = 84/91/102/82).
  //    390: left labels end at 101, right labels start at 283 (tl/tr/bl/br = 73/80/89/72).
  assert.match(css, /\.ho-works\s*\{[^}]*padding:\s*0\s+48px/s);
  assert.match(css, /@media \(max-width: 900px\)[\s\S]*?\.ho-works\s*\{[^}]*padding:\s*0\s+76px\s+0\s+84px/s);
  const desktop = { left: 72 + 48, right: 1425 - (72 + 48) };
  const phone = { left: 20 + 84, right: 375 - (20 + 76) };
  assert.ok(desktop.left >= 114, `1440 row left ${desktop.left} clears left labels`);
  assert.ok(desktop.right <= 1322, `1440 row right ${desktop.right} clears right labels`);
  assert.ok(phone.left >= 101, `390 row left ${phone.left} clears left labels`);
  assert.ok(phone.right <= 283, `390 row right ${phone.right} clears right labels`);
});

test("invariant: no corner label overlaps intro text at 390 and 1440", () => {
  // Invariant: the four fixed corner labels never cover the intro statement.
  // Fixed labels sweep vertically as the page scrolls, so the safe proof is
  // horizontal clearance for the whole intro text column at every scrollY.
  // Measured label boxes (same boxes as the works-row invariant above):
  //   1440: left labels end at 114, right labels start at 1322.
  //    390: left labels end at 101, right labels start at 283.
  // The intro uses the same safe column as the work rows at 1440 (x 120–1305)
  // and the same 20px page gutter plus 84/76px gutters on a phone (x 104–279).
  assert.match(
    css,
    /\.ho-intro\s*\{[^}]*padding:\s*44px\s+calc\(var\(--ho-gutter\)\s*\+\s*48px\)\s+40px/s,
  );
  assert.match(
    css,
    /@media \(max-width: 900px\)[\s\S]*?\.ho-intro\s*\{[^}]*padding:\s*44px\s+96px\s+40px\s+104px/s,
  );

  const cases = [
    { name: "1440", width: 1425, leftLabelsEnd: 114, rightLabelsStart: 1322, left: 72 + 48, right: 1425 - (72 + 48) },
    { name: "390", width: 375, leftLabelsEnd: 101, rightLabelsStart: 283, left: 104, right: 375 - 96 },
  ];
  for (const c of cases) {
    assert.ok(c.left >= c.leftLabelsEnd, `${c.name}: intro text left ${c.left} clears left labels at ${c.leftLabelsEnd}`);
    assert.ok(c.right <= c.rightLabelsStart, `${c.name}: intro text right ${c.right} clears right labels at ${c.rightLabelsStart}`);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 12000 }), (scrollY) => {
        // The four fixed label boxes sit at the viewport corners; their vertical
        // band is 44px tall, 12px from the top or bottom edge. Test the intro
        // text column against every label's horizontal band at any scroll.
        const labelRects = [
          { left: 12, right: c.leftLabelsEnd, top: 12, bottom: 56 },
          { left: c.rightLabelsStart, right: c.width - 12, top: 12, bottom: 56 },
          { left: 12, right: c.leftLabelsEnd, top: 844 - 56, bottom: 844 - 12 },
          { left: c.rightLabelsStart, right: c.width - 12, top: 844 - 56, bottom: 844 - 12 },
        ];
        const text = { left: c.left, right: c.right, top: 900 - scrollY, bottom: 1520 - scrollY };
        for (const label of labelRects) {
          const hitsX = text.left < label.right && text.right > label.left;
          const hitsY = text.top < label.bottom && text.bottom > label.top;
          assert.equal(hitsX && hitsY, false, `${c.name}: label overlaps intro at scrollY ${scrollY}`);
        }
      }),
      { numRuns: 30 },
    );
  }
});

test("the kinetic strip tiles keep their own size after the shared tile rule", () => {
  // Regression: .ho-tile { width:100%; height:100% } came after .ho-strip-tile,
  // so at 1440 each strip tile grew to 1401px and pushed the collage off-canvas.
  const tileAt = css.indexOf(".ho-tile {");
  const imgAt = css.indexOf(".ho-tile img {");
  const stripAt = css.indexOf(".ho-strip-tile {", imgAt);
  assert.ok(tileAt > -1 && imgAt > -1 && stripAt > imgAt, "strip size rule is restated after .ho-tile");
  const block = css.slice(stripAt, css.indexOf("}", stripAt) + 1);
  assert.match(block, /width:\s*clamp\(132px,\s*15\.5vw,\s*224px\)/);
  assert.match(block, /height:\s*clamp\(112px,\s*12\.5vw,\s*180px\)/);
  assert.match(css, /\.ho-strip-tile-1\s*\{[^}]*width:\s*clamp\(150px,\s*18vw,\s*262px\)/s);
  assert.match(css, /\.ho-strip-tile-4\s*\{[^}]*width:\s*clamp\(130px,\s*15vw,\s*218px\)/s);
});
