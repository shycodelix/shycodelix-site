/**
 * Accessibility sweep, with axe-core.
 *
 * The contrast sweeps judge colour and the motion contract judges movement;
 * neither reads the accessibility tree. This one does: landmarks, names,
 * roles, form labels, heading order, `aria-*` that contradicts what is on
 * screen — the failures a screen reader meets before a colour does.
 *
 * It walks the surfaces that are their own layout (the reader, the work
 * index, a case study, the desktop) plus the walked room and the streamed
 * world, where a label gets dropped.
 *
 * axe-core is not a dependency of this site — it is a check that runs in CI, so
 * it is installed there and resolved here at run time:
 *
 *   npm install --no-save axe-core@4.14.1
 *   npm run build && node scripts/serve-static.mjs out &
 *   node scripts/a11y-audit.mjs
 *
 * `color-contrast` is switched off deliberately: axe cannot composite text over
 * a photograph, and this site's reader is most of its text. That rule has three
 * sweeps of its own and they measure the composited page.
 *
 * A `critical` violation fails the run. `serious` ones are printed and counted;
 * pass `--strict` to fail on those too.
 */
import { chromium } from "playwright";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";

const require = createRequire(import.meta.url);
const BASE = (process.argv.find((a) => a.startsWith("http")) || "http://127.0.0.1:3001").replace(/\/$/, "");
const STRICT = process.argv.includes("--strict");

let source;
try {
  source = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");
} catch {
  console.error(
    "axe-core is not installed. It is a check rather than something the site ships:\n"
    + "  npm install --no-save axe-core@4.14.1",
  );
  process.exit(1);
}

const ROUTES = [
  ["/", "the reader home"],
  ["/reader-mode/", "the reader"],
  ["/work/", "the work index"],
  ["/work/red-bull-wings-cup/", "Red Bull Wings Cup case study"],
  ["/work/pubg-mobile/", "PUBG Mobile case study"],
  ["/work/lilith/", "lilith case study"],
  ["/work/ti11/", "TI11 case study"],
  ["/work/shycodelix-site/", "site case study"],
  ["/work/vcl-ph/", "VCL Philippines case study"],
  ["/work/avante/", "Avante case study"],
  ["/links/", "the Links page"],
  ["/os/", "the world route, which redirects to the desk"],
  ["/os/desktop/", "the desktop, with ROOM_07.EXE closed"],
  // The agent terminal is the desk's window with the most chrome of its own: the
  // permission pill, the lane pill that opens the picker, the profile pill and
  // the picker's rows are labels inside the same surface the desk has always
  // held, and a window inside a compliant shell is not compliant by inheritance.
  ["/os/desktop/?app=terminal", "the desktop with the agent terminal open"],
];
const VIEWPORTS = [
  { width: 320, height: 800 },
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"];

// One audit, as a function the page can call. Returning plain objects keeps
// the result small enough to cross the bridge without a serialisation cliff.
const RUN = ([tags]) => window.axe.run(document, {
  runOnly: { type: "tag", values: tags },
  rules: { "color-contrast": { enabled: false } },
}).then((results) => ({
  violations: results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    helpUrl: v.helpUrl,
    nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
    count: v.nodes.length,
  })),
  incomplete: results.incomplete.length,
  passes: results.passes.length,
}));

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const consoleErrors = [];
const httpErrors = [];
page.on("pageerror", (error) => consoleErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});
page.on("response", (response) => {
  if (response.status() >= 400) httpErrors.push(`${response.status()} ${response.url()}`);
});

// The exported site has no API routes. Keep the desktop chat's optional lane
// probe deterministic in this local static audit without masking other requests.
if (["localhost", "127.0.0.1"].includes(new URL(BASE).hostname)) {
  await page.route("**/api/llm/health", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ status: "ok", providers: [] }),
  }));
}

const failures = [];
let surfaces = 0;
let incompleteTotal = 0;
let passes = 0;
let expandedTextChecks = 0;

async function audit(where) {
  await page.addScriptTag({ content: source });
  const results = await page.evaluate(RUN, [TAGS]);
  surfaces += 1;
  incompleteTotal += results.incomplete;
  passes += results.passes;

  const worst = results.violations.filter((v) => v.impact === "critical" || (STRICT && v.impact === "serious"));
  failures.push(...worst.map((v) => ({ where, ...v })));

  const serious = results.violations.filter((v) => v.impact === "serious").length;
  const other = results.violations.length - serious - worst.length;
  console.log(
    `  ${where}: ${results.violations.length} violation(s)`
    + ` (${results.violations.filter((v) => v.impact === "critical").length} critical, ${serious} serious, ${other} moderate/minor)`
    + `, ${results.incomplete} needing a human, ${results.passes} rules passed`,
  );

  for (const violation of results.violations) {
    const mark = violation.impact === "critical" ? "FAIL" : "note";
    console.log(`    ${mark} [${violation.impact}] ${violation.id} — ${violation.help} (${violation.count} node${violation.count === 1 ? "" : "s"})`);
    for (const node of violation.nodes) console.log(`         ${node}`);
  }
}

async function checkReflow(where) {
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  const widest = Math.max(widths.document, widths.body);
  if (widest <= widths.viewport + 1) return;
  // A width with no address is a width that costs an hour: name the widest
  // visible descendant that spills past the viewport, so the fix starts at an
  // element rather than a number. Elements wider than the document can come
  // from a transform; those are named with their actual box, not blamed.
  const culprits = await page.evaluate((viewport) => {
    const out = [];
    for (const el of document.body.querySelectorAll("*")) {
      const box = el.getBoundingClientRect();
      if (box.width < 2 || box.right <= viewport + 1) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.position === "fixed") continue;
      out.push({
        name: el.tagName.toLowerCase()
          + (typeof el.className === "string" && el.className
            ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".")
            : ""),
        width: Math.round(box.width),
        spill: Math.round(box.right - viewport),
      });
    }
    out.sort((a, b) => b.spill - a.spill);
    return out.slice(0, 6).map((el) => `${el.name} (${el.width}px wide, ${el.spill}px past the viewport)`);
  }, widths.viewport);
  failures.push({
    where,
    id: "horizontal-overflow",
    impact: "serious",
    help: `Content overflows ${widths.viewport}px viewport to ${widest}px${culprits.length ? ` — widest: ${culprits.join("; ")}` : ""}`,
    helpUrl: "",
    nodes: ["html", "body"],
    count: 1,
  });
}

async function checkDoubleText(where) {
  const scaling = await page.evaluate(() => {
    const root = document.documentElement;
    const original = root.style.fontSize;
    const before = parseFloat(getComputedStyle(document.body).fontSize);
    root.style.fontSize = `${parseFloat(getComputedStyle(root).fontSize) * 2}px`;
    return { original, before, after: parseFloat(getComputedStyle(document.body).fontSize) };
  });
  if (scaling.after < scaling.before * 1.9) {
    failures.push({
      where,
      id: "text-resize-200-percent",
      impact: "serious",
      help: `Body text did not scale to 200% (${scaling.before}px to ${scaling.after}px)`,
      helpUrl: "",
      nodes: ["html", "body"],
      count: 1,
    });
  }
  await checkReflow(`${where} with 200% root text`);
  // Clipping the page could hide overflow from scrollWidth. Measure the text itself.
  if (new URL(page.url()).pathname === "/work/red-bull-wings-cup/") {
    const spills = await page.locator(".st-sec-in h2").evaluateAll((headings) => {
      if (!headings.length) return ["No case-study headings found"];
      return headings.flatMap((heading) => {
        const range = document.createRange();
        range.selectNodeContents(heading);
        const { left, right, width } = range.getBoundingClientRect();
        return width && left >= 0 && right <= document.documentElement.clientWidth
          ? [] : [`${heading.textContent} spans ${left}–${right}px`];
      });
    });
    if (spills.length) failures.push({
      where, id: "case-heading-reflow", impact: "serious", help: "Heading text must fit at 200%",
      helpUrl: "", nodes: spills, count: spills.length,
    });
  }
  await page.evaluate((original) => {
    if (original) document.documentElement.style.fontSize = original;
    else document.documentElement.style.removeProperty("font-size");
  }, scaling.original);
}

for (const [path, name] of ROUTES) {
  for (const viewport of VIEWPORTS) {
    const where = `${name} at ${viewport.width}×${viewport.height}`;
    console.log(`\n${where} (${path})`);
    await page.setViewportSize(viewport);
    await page.goto(`${BASE}${path}`, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(path.startsWith("/os/desktop") ? 2100 : 1400);
    await audit(where);
    await checkReflow(where);
    if (viewport.width === 320) {
      await checkDoubleText(where);
      expandedTextChecks += 1;
    }
  }
}

// The desk was re-shelled: `components/desktop/DesktopShell.js` is a new app
// set (Finder, Terminal, Code, Preview, Settings…) whose windows carry
// `data-window` and whose deep link is `?app=`, and the old `?win=…` tool
// windows are gone with it. The plain desk is audited in ROUTES above; the
// old TOOLS/RASTER/FREEMILK deep-link surfaces have no subject to audit, so
// their sections are retired here rather than failing on windows that cannot
// open. The re-shelled desk's logic gate is `scripts/check-desktop.mjs`.

// The walked room is its own surface with controls of its own, so it gets the
// same dedicated pass the tool windows get: axe, reflow, and the two facts
// axe cannot see — that the sticks and Use are thumb-sized, and that the
// canvas carries a name a screen reader can say.
{
  // Room 07 is its own surface with its own controls, so it gets a dedicated
  // pass: axe, reflow at 320, and the two facts axe cannot see — that the
  // canvas carries a name a screen reader can say, and that the five skills it
  // was built from are readable in the HUD.
  const where = "Room 07 at 320×800";
  console.log(`\n${where} (ROOM_07.EXE on the desk)`);
  await page.setViewportSize({ width: 320, height: 800 });
  const { openWorld } = await import("./lib/open-world.mjs");
  await openWorld(page, { origin: BASE, timeout: 45000 });
  await page.waitForSelector('[data-room="room07"][data-ready="true"]', { timeout: 45000 });
  await page.waitForTimeout(1200);
  await audit(where);
  await checkReflow(where);
  const room = await page.evaluate(() => {
    const root = document.querySelector('[data-room="room07"]');
    const named = (el) => el && (el.getAttribute("aria-label") || "").trim();
    const skills = [...(root?.querySelectorAll("ul li") || [])].map((li) => li.textContent.trim());
    return {
      canvasName: named(root?.querySelector('[role="img"]')),
      skills,
      title: root?.querySelector("h2")?.textContent?.trim() || "",
    };
  });
  if (!room.canvasName) {
    failures.push({ where, id: "room-canvas-unnamed", impact: "serious", help: "The room's canvas has no accessible name.", helpUrl: "", nodes: ['[data-room="room07"] [role="img"]'], count: 1 });
  }
  if (room.skills.length !== 5) {
    failures.push({ where, id: "room-skills-missing", impact: "serious", help: `The room lists ${room.skills.length} skills, not the five it was built from.`, helpUrl: "", nodes: ['[data-room="room07"] ul'], count: 1 });
  }
  if (!room.title) {
    failures.push({ where, id: "room-title-missing", impact: "serious", help: "The room has no readable title.", helpUrl: "", nodes: ['[data-room="room07"] h2'], count: 1 });
  }
}

await browser.close();

console.log(
  `\n${surfaces} surfaces across 320–1440px: ${passes} rules passed, ${incompleteTotal} items axe could not judge, `
  + `${expandedTextChecks} 200% text/reflow checks, ${failures.length} failing violation(s)${STRICT ? " (strict: serious counts)" : " (critical counts)"}. `
  + `${consoleErrors.length} console error(s).`,
);

if (failures.length) {
  console.log("\nFailures:");
  for (const failure of failures) {
    console.log(`  ${failure.where}: ${failure.id} (${failure.impact}) — ${failure.help}`);
    for (const node of failure.nodes) console.log(`    ${node}`);
    console.log(`    ${failure.helpUrl}`);
  }
}

if (consoleErrors.length) console.error(`\nBrowser console errors:\n  ${consoleErrors.join("\n  ")}`);
if (httpErrors.length) console.error(`\nHTTP error responses:\n  ${httpErrors.join("\n  ")}`);
// The home page's own gate: a reveal that is visible, opaque sections, the chip
// inside its line, a real portrait, no plate drawn empty. It prints its numbers
// here, in the job that already has a browser and a served export.
const { runHomeReaderGate } = await import("./home-reader-gate.mjs");
const homeFailures = await runHomeReaderGate(`${BASE}/`);

process.exit(failures.length || consoleErrors.length || homeFailures ? 1 : 0);
