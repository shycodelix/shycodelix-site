/**
 * Reader-wide contrast sweep.
 *
 * Walks every text-bearing element in the reader on all three reading
 * surfaces, in its resting state and (for interactive elements) hovered, and
 * checks WCAG AA: 4.5:1 for normal text, 3:1 for large (>=24px, or >=18.66px
 * bold).
 *
 * Two things it gets right that a quick scan misses:
 *   - the background is composited down the ancestor chain, so text over a
 *     panel, a hovered row or a filled button is measured against what is
 *     actually behind it;
 *   - opacity is multiplied down the chain, so a 0.55 parent is accounted for
 *     rather than measured as if it were opaque.
 *
 * Usage:  bun run build && bun scripts/contrast-audit.mjs [url]
 * Exits non-zero if anything fails, so it can gate a change.
 */
import { chromium } from "playwright";
import { COLOUR_INIT } from "./lib/page-colour.mjs";

const argv = process.argv.slice(2);
const arg = (name, dflt) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split("=").slice(1).join("=") : dflt;
};
const URL = argv.find((a) => a.startsWith("http")) || "http://127.0.0.1:3001/reader-mode/";
const WIDTH = Number(arg("width", 1440));
const HEIGHT = WIDTH < 600 ? 844 : 900;
const REDUCED = argv.includes("--reduced");
// `prefers-contrast: more` swaps the tokens rather than the layout, so the
// sweep is the same walk under one more media query.
const MORE = argv.includes("--contrast-more");
// The desk is a second root for the same collector, not a second sweep: the
// workbench's own text (.wb-progress, the engine panel, the taskbar's tab)
// held to AA in the three CRT settings, reached the way a link reaches the
// folder.
const DESK = argv.includes("--desk");
// One window of the desk, rather than the whole shell: the terminal's pill bar
// and picker are text on the same glass as the desk's own, and a sweep of the
// shell alone measures none of it.
const DESK_APP = arg("desk-app", "");
// The rail's cluster is the tightest text in the reader (a 0.6rem key chip, a
// clock, a door), and at 320px it is the only navigation left. Narrowing the
// sweep to it proves the small type holds AA at the width where it is smallest.
const RAIL = argv.includes("--rail");
// The walked room is the third root: one dark surface with its own HUD, so it
// is swept once with no theme loop and no scrolling — the room is a fixed
// canvas and its text does not move with the page.
const ROOM = argv.includes("--room");
// A <details> note is text only after the click that opens it, and a closed
// one is skipped by the collector. This sweep makes that click first.
const OPEN_DETAILS = argv.includes("--open-details");
// Browser zoom is the reader's own magnification, and it is the third way the
// smallest text is reached. The colours do not change under a plain zoom — the
// ratios are the page's own — but the composite can: a background that folds
// away at a width, or a caption that ends up over media only when magnified.
// One flag turns it on, so the rail sweep can be repeated the way a low-vision
// reader reaches it.
const ZOOM = Number(arg("zoom", 100));
const ROOT = ROOM ? ".rw" : RAIL ? ".page.rd .rd-rail-actions" : DESK ? '.desk[data-shell="glass"]' : ".page.rd";
// The desk walk opens the re-shelled desk plain: the desk's own text is on one
// glass surface, so one pass is the whole of it. The room walk opens the
// first-person surface the way `?mode=room` does.
// The room walk opens the one door: the desk, then AVANTE_OPEN_WORLD.EXE.
const ORIGIN = new globalThis.URL(URL.replace(/\/$/, "") + "/").origin;
const START = DESK ? `${ORIGIN}/os/desktop/${DESK_APP ? `?app=${DESK_APP}` : ""}` : URL;
const OPEN_WORLD = ROOM;
import { existsSync } from "node:fs";
// A local Chrome when this machine has one, otherwise the browser Playwright
// installed — the hard-coded path only ever worked on one Windows machine.
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const executablePath = existsSync(CHROME) ? CHROME : undefined;
const THEMES = ["dark", "light"];
const NORMAL = 4.5;
const LARGE = 3;

const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
// One colour parser, installed before any document script: the collector, the
// hover probe and the zone script all call the same `window.__rdColour`, so a
// change to the readback cannot land in one of them and miss the others.
await page.addInitScript({ content: COLOUR_INIT });
if (REDUCED) await page.emulateMedia({ reducedMotion: "reduce" });
if (MORE) await page.emulateMedia({ contrast: "more" });
const consoleErrors = [];
page.on("pageerror", (e) => consoleErrors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") consoleErrors.push(m.text());
});

// RASTER is the panel whose chrome the sweep is for, so the desk walk opens
// the folder on it and everything .wb-* is mounted.
if (OPEN_WORLD) {
  const { openWorld } = await import("./lib/open-world.mjs");
  await openWorld(page, { origin: URL.replace(/\/$/, ""), timeout: 45000 });
} else {
  await page.goto(START, { waitUntil: "load", timeout: 45000 });
}
await page.waitForTimeout(1600);

if (ZOOM !== 100) {
  // CSS zoom on the root: the layout, the boxes and the background composite
  // all scale with it, the way a reader's own browser zoom does. It is set
  // before the page walk so every scroll step is taken in the zoomed layout.
  await page.evaluate((factor) => {
    document.documentElement.style.zoom = String(factor);
  }, ZOOM / 100);
  await page.waitForTimeout(300);
}

if (OPEN_DETAILS) {
  // The chat window's sponsor chip is a summary and a paragraph that does not
  // exist until it is opened. Type a message, send it, open the chip.
  const input = page.locator("#fmk-input");
  if (await input.count()) {
    await input.fill("what are your skills");
    await page.locator(".fmk-form button[type=submit]").click();
    await page.waitForSelector(".fmk-sponsor summary", { timeout: 15000 }).catch(() => {});
    await page.evaluate(() => {
      document.querySelectorAll("details.fmk-sponsor").forEach((d) => { d.open = true; });
    });
    await page.waitForTimeout(250);
  }
}

// The sweep samples static viewport states, not the reader's navigation motion.
// Set the native scroll position directly so Lenis' animation clock cannot leave
// the audit between positions while the contrast collector is waiting. The
// reader's clock can still put the page back on the frame after the assignment,
// and a single try lost that race on a loaded runner — `waitForFunction` then
// timed out on a position the page never held, naming no position at all. The
// position is set again until it holds, and the step says which one it lost.
const scrollToAudit = async (requested) => {
  let target = requested;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    target = await page.evaluate((top) => {
      const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      const destination = Math.max(0, Math.min(max, top));
      window.scrollTo({ top: destination, left: 0, behavior: "instant" });
      return destination;
    }, requested);
    const held = await page
      .waitForFunction((top) => Math.abs(window.scrollY - top) < 2, target, { timeout: 1200 })
      .then(() => true)
      .catch(() => false);
    if (!held) continue;
    await page.evaluate(() => new Promise(requestAnimationFrame));
    return;
  }
  throw new Error(`contrast-audit: the page would not hold the scroll position ${target}px.`);
};
const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
const pageStep = Math.max(240, Math.floor(HEIGHT * 0.8));
for (let top = 0; top < pageHeight; top += pageStep) await scrollToAudit(top);
await scrollToAudit(0);
await page.waitForTimeout(1200);

/** Collect every text element with its composited colour, background, opacity and size. */
const collect = (selector) =>
  page.evaluate(
    (sel) => {
    const root = document.querySelector(sel);
    if (!root) return { error: `no ${sel}` };
    // The parser is installed by `addInitScript` (scripts/lib/page-colour.mjs)
    // rather than declared here: this collector, the hover probe below and the
    // zone script's band read were three copies of one function, and a fix that
    // landed in two of them measured nothing in the third. Throwing rather than
    // returning `[]` is deliberate — an audit that silently lost its parser
    // would report zero failures.
    const rgba = (value) => {
      if (typeof window.__rdColour !== "function") {
        throw new Error("the colour readback was not installed — addInitScript did not run");
      }
      return window.__rdColour(value);
    };
    const rows = [];
    let overMedia = 0;
    let animated = 0;

    const describe = (el) => {
      const cls = String(el.className || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".");
      return el.tagName.toLowerCase() + (cls ? "." + cls : "");
    };
    // Where a merged row came from: the same selector and text can appear in
    // two sections, and the dedupe keeps the first, so the tail list has to
    // name the ancestors or a "span" cannot be traced to its band.
    const chainOf = (el) => {
      const parts = [];
      for (let n = el.parentElement; n && n !== document.body && parts.length < 4; n = n.parentElement) {
        parts.push(describe(n));
      }
      return parts.join(" < ");
    };

    // Every element an animation is still painting an opacity on, itself or
    // through a parent: the hero's reveal fades the whole copy in, and a line
    // inside it reads 0.92 a frame and 1.0 the next. What an animation is moving
    // is a position on a timeline, not a design value, so it is counted rather
    // than judged — and judged text is already composited with its opacity, so a
    // line softly coloured on purpose keeps its own ratio.
    const fading = new Set();
    for (const animation of document.getAnimations()) {
      if (animation.playState !== "running") continue;
      const target = animation.effect?.target;
      if (!(target instanceof Element)) continue;
      try {
        const frames = animation.effect.getKeyframes?.() || [];
        if (frames.some((frame) => frame.opacity !== undefined)) fading.add(target);
      } catch {
        fading.add(target);
      }
    }

    for (const el of root.querySelectorAll("*")) {
      const own = Array.from(el.childNodes)
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent.trim())
        .join(" ");
      if (!own) continue;
      if (el.closest("[aria-hidden='true'], [hidden], details:not([open])")) continue;
      // Captions sat over a screenshot: the pixels decide the contrast, so a
      // CSS-only measurement would be fiction either way.
      const fig = el.closest("figure");
      if (fig && fig.querySelector("img, canvas, video")) {
        overMedia++;
        continue;
      }
      // Un-revealed words in ScrollWords are a deliberate animated state, not
      // resting text; they are counted separately, not failed.
      if (el.closest(".words") && +getComputedStyle(el).opacity < 0.95) {
        const w = el.closest(".words");
        const ghost = w.getAttribute("data-ghost-count");
        w.setAttribute("data-ghost-count", String((+ghost || 0) + 1));
        continue;
      }

      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) continue;
      const box = el.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) continue;
      // Only what is on screen: the rest of the page is at a scroll-linked
      // reveal state, and a ratio taken mid-transition is fiction.
      if (box.bottom < -40 || box.top > innerHeight + 40) continue;
      // opacity 0 at rest means it is not being shown at all (still animated in,
      // or inside a collapsed panel): not a contrast question.
      let eff = 1;
      for (let n = el; n; n = n.parentElement) eff *= +getComputedStyle(n).opacity;
      if (eff < 0.05) continue;
      // The hero sequence's exit is a scrubbed fade the reader is leaving
      // through: the bar drops to its timeline's end value (0.2) and the copy
      // to its own (0.12) while the sticky screen still shows them — the same
      // deliberate animated state as ScrollWords' un-revealed words. A
      // position on the exit is counted, not judged; the resting entry
      // (opacity 1) is still judged wherever the sweep sees it.
      if (eff < 0.95 && el.closest(".rd-hero-sequence")) {
        animated++;
        continue;
      }

      // Text painted by something else (a masked word, a ghosted line lower
      // down) reports a transparent or infinitely repeated colour: the ratio
      // would be the page against itself, which is not a contrast question.
      if (/rgba\(0, 0, 0, 0\)|transparent/.test(cs.color)) continue;
      if ((cs.webkitBackgroundClip || cs.backgroundClip) === "text") continue;

      const fg = rgba(cs.color).slice(0, 3);
      if (fg.length < 3) continue;

      // Composite the background from the document root down to the element.
      // It has to be the document root and not the audited subtree's parent: a
      // subtree is still painted over the page, and `--rail` measured the dark
      // rail's own ink against the default white because the surface's
      // background sits above the subtree it was narrowed to.
      const chain = [];
      for (let n = el; n; n = n.parentElement) chain.push(n);
      let bg = [255, 255, 255];
      for (const n of chain.reverse()) {
        const c = rgba(getComputedStyle(n).backgroundColor);
        if (c.length < 3) continue;
        const a = c[3] === undefined ? 1 : c[3];
        if (a > 0) bg = bg.map((v, i) => v * (1 - a) + c[i] * a);
      }

      // composite opacity down the chain too
      let op = 1;
      for (let n = el; n; n = n.parentElement) op *= +getComputedStyle(n).opacity;

      // Below 1 the element is either mid-animation or soft on purpose: a
      // scroll-linked fade, a statement running its line in. Judging a position
      // on a timeline measures an animation, not the design — the hero byline
      // reads 2.4:1 at 0.92 and 5.4:1 a frame later, so a sweep that judged the
      // intermediate frames passed or failed on where the scroll happened to
      // sit. An animation that is still running is counted and skipped; a
      // stillness the design asked for has no running animation and is judged,
      // with its opacity composited.
      if (op < 0.999) {
        let moving = false;
        for (let n = el; n; n = n.parentElement) {
          if (fading.has(n)) {
            moving = true;
            break;
          }
        }
        if (moving) {
          animated++;
          continue;
        }
      }

      rows.push({
        sel: describe(el),
        parent: describe(el.parentElement || el),
        chain: chainOf(el),
        text: own.replace(/\s+/g, " ").slice(0, 26),
        fg: cs.color,
        fgRgb: fg,
        bg,
        opacity: +op.toFixed(3),
        size: parseFloat(cs.fontSize),
        weight: +cs.fontWeight,
        hover: false,
      });
    }
    return { rows, overMedia, animated };
  }, selector);

const srgb = (c) => {
  c /= 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
const lum = ([r, g, b]) => 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b);
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const judge = (r) => {
  const comp = r.fgRgb.map((c, i) => c * r.opacity + r.bg[i] * (1 - r.opacity));
  const cr = ratio(comp, r.bg);
  const large = r.size >= 24 || (r.size >= 18.66 && r.weight >= 700);
  const need = large ? LARGE : NORMAL;
  return { cr, large, need, ok: cr >= need };
};

let total = 0;
const failures = [];
// Hover failures are printed as they are found, which is a long list; the
// count is what matters and the worst are printed at the end, so only the
// first dozen are named inline.
let hoverQuiet = 0;

// A surface switch replays the page's own reveal, so the sweep that starts on
// the fixed 600ms wait measures the old ground under the new ink — six hero
// lines read 1.5:1 in light, at 0.91 opacity, and nothing was wrong with the
// page. The wait is for the motion itself: the reveal's finite animations have
// finished and the hero copy is fully opaque, or the cap passes and the sweep
// goes ahead on whatever is on screen.
async function settleReveal(cap = 6000) {
  await page.evaluate(
    (limit) =>
      new Promise((resolve) => {
        const start = performance.now();
        const check = () => {
          const copy = document.querySelector(".rd-hero-copy");
          const faded = !copy || Number(getComputedStyle(copy).opacity) > 0.99;
          const running = document.getAnimations().filter((animation) => {
            const timing = animation.effect?.getComputedTiming?.();
            return animation.playState === "running" && timing && Number.isFinite(timing.endTime);
          });
          if ((faded && !running.length) || performance.now() - start > limit) resolve();
          else requestAnimationFrame(check);
        };
        check();
      }),
    cap,
  );
}

// The desk is one glass surface with no scanline settings to walk: a single
// pass is the whole of it. The room is one dark surface: no switch to walk.
const SURFACES = ROOM ? ["room"] : DESK ? ["glass"] : THEMES;
for (const theme of SURFACES) {
  if (DESK) {
    // Nothing to switch: the desk's own themes live in System Settings, and the
    // sweep measures the desk as it ships.
  } else if (!ROOM) {
    // Below 48rem the chip row folds behind the HUD's "Aa" toggle, so the chip
    // is in the page but has no box for the pointer: Playwright refused it as
    // "not visible" and the 320px sweep died before measuring anything. The
    // click is dispatched inside the page instead, where a hidden button still
    // receives it and the surface changes as it would for a reader.
    const found = await page.evaluate((aria) => {
      const chip = document.querySelector(`.rd-theme-chip[aria-label="${aria}"]`);
      chip?.click();
      return Boolean(chip);
    }, `${theme[0].toUpperCase() + theme.slice(1)} reading surface`);
    if (!found) {
      console.error(`contrast-audit: the reader has no "${theme}" surface chip.`);
      process.exit(1);
    }
  }
  await page.waitForTimeout(600);
  // A surface that did not switch measures the same theme under another name,
  // which reads as a pass: the pressed chip is the proof that it did.
  if (!DESK && !ROOM) {
    const pressed = await page.evaluate(
      (aria) => document.querySelector(`.rd-theme-chip[aria-label="${aria}"]`)?.getAttribute("aria-pressed"),
      `${theme[0].toUpperCase() + theme.slice(1)} reading surface`,
    );
    if (pressed !== "true") {
      console.error(`contrast-audit: the ${theme} surface chip did not switch the page to it.`);
      process.exit(1);
    }
    // The switch replays the reveal: measure the surface, not the fade to it.
    await settleReveal();
  }

  // Park the pointer so no element is measured mid-:hover.
  await page.mouse.move(2, 2);
  await page.waitForTimeout(200);
  // Measure in place: the page is walked a screen at a time and each element
  // is judged from the step where it is on screen, so a reveal animation at
  // 0.12 opacity is never mistaken for text that cannot be read.
  const merged = new Map();
  let overMedia = 0;
  let animated = 0;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(240, Math.floor(HEIGHT * 0.75));
  for (let top = 0; top < height; top += step) {
    await scrollToAudit(top);
    await page.waitForTimeout(140);
    const pass = await collect(ROOT);
    if (pass.error) continue;
    overMedia += pass.overMedia;
    animated += pass.animated || 0;
    for (const row of pass.rows) {
      const key = `${row.sel}|${row.text}`;
      // The same text is sighted at several scroll positions, and a scrubbed
      // reveal (the hero's exit, the statement's lines) is a position on a
      // timeline, not the design: its resting state is the most-revealed one.
      // Keep that sighting rather than the first, which is where the sweep
      // happened to catch it — the bar reads 1.8:1 mid-exit and 15:1 at rest,
      // and judging the exit judged the animation, not the page.
      const seen = merged.get(key);
      if (!seen || row.opacity > seen.opacity) merged.set(key, row);
    }
  }
  await scrollToAudit(0);
  await page.waitForTimeout(300);
  // The sweep's name is the mode it asked the browser for. The page's own
  // `data-rd-theme` is the tokens it actually resolved, and the two are not the
  // same thing: the reader sets its attribute after hydration, so a sweep named
  // "dark" can be measuring the light surface's paper. One line says which
  // surface each pair was read from, because a ratio cannot say it itself —
  // and it is read before the failures are recorded, so each of them carries
  // it: a CI log is read from its tail, where the sweep's own line has gone.
  const surface = await page.evaluate(() => {
    const root = document.querySelector("[data-rd-theme]");
    const page_ = document.querySelector(".page.rd");
    const paper = page_ ? getComputedStyle(page_).getPropertyValue("--rd-paper").trim() : "";
    const ink = page_ ? getComputedStyle(page_).getPropertyValue("--rd-ink").trim() : "";
    return { theme: root ? root.getAttribute("data-rd-theme") : "unset", paper: paper || "unset", ink: ink || "unset" };
  });
  const rows = [...merged.values()];
  total += rows.length;
  const results = rows.map((r) => ({ ...r, ...judge(r) })).sort((a, b) => a.cr - b.cr);
  const bad = results.filter((r) => !r.ok);
  failures.push(...bad.map((r) => ({ theme, surface, ...r })));

  const ghosted = await page.evaluate(() =>
    Array.from(document.querySelectorAll(".words[data-ghost-count]")).map((w) => +w.getAttribute("data-ghost-count")),
  );
  await page.evaluate(() => document.querySelectorAll("[data-ghost-count]").forEach((w) => w.removeAttribute("data-ghost-count")));
  const ghostTotal = ghosted.reduce((a, b) => a + b, 0);

  console.log(`\n=== ${theme} — ${rows.length} text elements, ${bad.length} below AA (${ghostTotal} unrevealed words, ${animated} mid-transition elements and ${overMedia} over-media captions excluded) ===`);
  console.log(`    surface: data-rd-theme=${surface.theme} --rd-paper=${surface.paper} --rd-ink=${surface.ink}`);
  for (const r of results.slice(0, 6)) {
    console.log(`  ${r.ok ? "ok  " : "FAIL"} ${r.cr.toFixed(2)}:1 (need ${r.need}) ${r.size}px/${r.weight} op=${r.opacity} ${r.sel} < ${r.parent} "${r.text}"`);
  }

  // hover states: only interactive elements, and only when the colour changes
  const seen = new Set();
  const hovered = await page.evaluate((rootSelector) => {
    const out = [];
    for (const el of document.querySelectorAll(`${rootSelector} a, ${rootSelector} button, ${rootSelector} summary, ${rootSelector} [role='button']`)) {
      if (el.closest("[aria-hidden='true'], details:not([open])")) continue;
      let eff = 1;
      for (let n = el; n; n = n.parentElement) eff *= +getComputedStyle(n).opacity;
      if (eff < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      el.setAttribute("data-audit-hover", "");
      out.push({ i: out.length });
    }
    return out.length;
  }, ROOT);
  for (let i = 0; i < Math.min(hovered, 60); i++) {
    const el = page.locator("[data-audit-hover]").nth(i);
    await el.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {});
    const box = await el.boundingBox().catch(() => null);
    if (!box) continue;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2).catch(() => {});
    // Let the hover (and any magnetic/press transition it starts) settle: at
    // 120 ms the hero buttons were measured at opacity 0.12, mid-entrance,
    // which blended their ink into their ground and reported ~1.1:1 for a
    // pair that reads at 15:1 at rest.
    await page.waitForTimeout(600);
    const h = await el.evaluate((node, rootSelector) => {
      const cs = getComputedStyle(node);
      // The same installed parser as the collector: one readback, three callers.
      const rgba = (value) => {
        if (typeof window.__rdColour !== "function") {
          throw new Error("the colour readback was not installed — addInitScript did not run");
        }
        return window.__rdColour(value);
      };
      const root = document.querySelector(rootSelector);
      if (!root) return null;
      const chain = [];
      for (let n = node; n && n !== root.parentElement; n = n.parentElement) chain.push(n);
      let bg = [255, 255, 255];
      for (const n of chain.reverse()) {
        const c = rgba(getComputedStyle(n).backgroundColor);
        if (c.length < 3) continue;
        const a = c[3] === undefined ? 1 : c[3];
        if (a > 0) bg = bg.map((v, k) => v * (1 - a) + c[k] * a);
      }
      let op = 1;
      for (let n = node; n; n = n.parentElement) op *= +getComputedStyle(n).opacity;
      return {
        sel: node.tagName.toLowerCase() + (node.className ? "." + String(node.className).trim().split(/\s+/).slice(0, 2).join(".") : ""),
        text: (node.textContent || "").replace(/\s+/g, " ").trim().slice(0, 26),
        chain: (() => {
          const parts = [];
          for (let n = node.parentElement; n && n !== document.body && parts.length < 4; n = n.parentElement) {
            const cls = String(n.className || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".");
            parts.push(n.tagName.toLowerCase() + (cls ? "." + cls : ""));
          }
          return parts.join(" < ");
        })(),
        fg: cs.color, fgRgb: rgba(cs.color).slice(0, 3), bg, opacity: +op.toFixed(3),
        size: parseFloat(cs.fontSize), weight: +cs.fontWeight, hover: true,
      };
    }, ROOT).catch(() => null);
    if (!h) continue;
    // Still mid-transition after the settle: the resting sweep excludes these
    // as animated, and the hover probe holds them to the same standard rather
    // than measuring a fade as a colour.
    if (h.opacity < 0.9) continue;
    const key = h.sel + h.text;
    if (seen.has(key)) continue;
    seen.add(key);
    const j = judge(h);
    if (!j.ok) {
      failures.push({ theme, surface, ...h, ...j });
      if (hoverQuiet < 12) {
        hoverQuiet += 1;
        console.log(`  FAIL ${j.cr.toFixed(2)}:1 (need ${j.need}, hover) ${h.size}px/${h.weight} ${h.sel} "${h.text}"`);
      }
    }
  }
  await page.evaluate(() => document.querySelectorAll("[data-audit-hover]").forEach((el) => el.removeAttribute("data-audit-hover")));
}

console.log(
  `\n${total} elements checked at ${WIDTH}px${ZOOM !== 100 ? ` at ${ZOOM}% zoom` : ""}${REDUCED ? " with reduced motion" : ""}${MORE ? " with prefers-contrast: more" : ""} across ${ROOM ? "the walked room" : DESK ? "the desk's glass shell" : `${THEMES.length} surfaces`}; ${failures.length} failure(s); ${consoleErrors.length} console error(s).`,
);
if (failures.length) {
  // Worst last, and capped: a CI log is read from its tail, so the forty worst
  // are the ones worth the space it takes to print them.
  console.log("\nFailures, worst last:");
  const seen = new Set();
  const unique = failures
    .filter((f) => {
      const key = `${f.theme}|${f.sel}|${f.text}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.cr - a.cr);
  const shown = unique.slice(-40);
  if (unique.length > shown.length) console.log(`  (${unique.length - shown.length} better failures above the cut)`);
  // Each line names the surface the pair was read from, next to the sweep that
  // asked for it: the two differ when the reader hydrated into another theme,
  // and the ratio alone cannot say which paper it was measured against.
  for (const f of shown) console.log(`  ${f.cr.toFixed(2)}:1 ${f.theme} [surface ${f.surface.theme} paper ${f.surface.paper} ink ${f.surface.ink}] ${f.sel} (${f.size}px/${f.weight}, op=${f.opacity}) "${f.text}" fg ${f.fgRgb.join(",")} bg ${f.bg.map((v) => Math.round(v)).join(",")}${f.chain ? ` in ${f.chain}` : ""}`);
}
// A sweep that measured nothing is not a pass, on any root: a selector that
// matches nothing, or a collector that was handed the wrong argument, would
// otherwise report "0 failures" for a page nobody looked at.
if (total < 2) {
  const state = await page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (!root) return { root: false, scrollY, height: document.documentElement.scrollHeight };
    const candidates = [...root.querySelectorAll("*")].filter((el) =>
      [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()),
    );
    return {
      root: true,
      scrollY,
      height: document.documentElement.scrollHeight,
      candidateCount: candidates.length,
      rootStyle: {
        opacity: getComputedStyle(root).opacity,
        visibility: getComputedStyle(root).visibility,
        display: getComputedStyle(root).display,
      },
      sample: candidates.slice(0, 8).map((el) => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        const opacityChain = [];
        for (let node = el; node; node = node.parentElement) {
          const nodeClass = typeof node.className === "string" ? node.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
          opacityChain.push(
            `${node.tagName.toLowerCase()}${nodeClass ? `.${nodeClass}` : ""}:${getComputedStyle(node).opacity}`,
          );
          if (node === root) break;
        }
        return {
          tag: el.tagName,
          className: typeof el.className === "string" ? el.className : "",
          text: el.textContent.trim().slice(0, 32),
          display: style.display,
          visibility: style.visibility,
          opacity: style.opacity,
          color: style.color,
          backgroundClip: style.backgroundClip,
          box: [box.x, box.y, box.width, box.height],
          opacityChain,
          hiddenAncestor: Boolean(el.closest("[aria-hidden='true'], [hidden], details:not([open])")),
        };
      }),
    };
  }, ROOT);
  console.log(`\nNothing was measured: ${total} text element(s) found in ${ROOT} at ${WIDTH}px.`);
  console.log(`Measurement diagnostics: ${JSON.stringify(state)}`);
  if (consoleErrors.length) {
    console.log("Console errors, newest last:");
    for (const line of consoleErrors.slice(-6)) console.log(`  ${line.slice(0, 300)}`);
  }
  await browser.close();
  process.exit(1);
}

await browser.close();
process.exit(failures.length ? 1 : 0);
