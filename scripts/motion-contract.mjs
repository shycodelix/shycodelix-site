import { chromium, request } from "playwright";

/* ---------------------------------------------------------------------------
   The motion contract, checked.

   Two decisions have no test and both are load-bearing: the reader never reduces
   its motion, and the desktop always plays its boot. This visits both with
   `reducedMotion: "reduce"` emulated and fails when either flips — under the
   always-plays policy the emulation must change nothing.
   --------------------------------------------------------------------------- */

const base = process.env.BASE || "http://127.0.0.1:3001";
const checks = [];
// Every check is printed the moment it is decided: a script that throws before
// the summary has always printed nothing, and a log that ends on a timeout says
// only that the button was missing.
const check = (name, ok, detail = "") => {
  checks.push({ name, ok, detail });
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !detail ? "" : ` (${detail})`}`);
};

const browser = await chromium.launch();
// The API client is a request context of its own, not `browser.request` — that
// has never existed, and reading a file here must not need a page.
const api = await request.newContext({ baseURL: base });
try {
  const reader = await browser.newPage({ reducedMotion: "reduce" });
  // The reader is the home now, and `/reader-mode/` is the same page on its own
  // address; the contract reads the second one so a redirect or a canonical on
  // `/` can never be mistaken for the reader having stopped moving.
  await reader.goto(`${base}/reader-mode/`, { waitUntil: "domcontentloaded" });
  await reader.waitForTimeout(900);

  const motion = await reader.evaluate(() => document.documentElement.getAttribute("data-rd-motion"));
  check("the reader keeps data-rd-motion=full under reduced motion", motion === "full", `got ${motion}`);

  const scroll = await reader.evaluate(() => typeof window.__rdScrollTo === "function");
  check("the reader's Lenis handle is published", scroll);

  const field = await reader.evaluate(() => {
    const canvas = document.querySelector(".page.rd canvas");
    return !!canvas && canvas.width > 0 && canvas.height > 0;
  });
  check("the reader's field canvas is drawn", field);

  // The oversized section titles are a scrubbed GSAP `x`. A CSS animation that
  // animated `transform` with a fill mode outranks that inline style and pinned
  // the title at its start — the reader's most visible glitch. This reads the
  // computed transform at two destinations, so a title that stops tracking the
  // scroll fails the push instead of waiting to be noticed.
  const titleX = () =>
    reader.evaluate(() => {
      const el = document.querySelector(".rd-motion-title-text");
      if (!el) return null;
      const value = getComputedStyle(el).transform;
      if (!value || value === "none") return 0;
      const parts = value.match(/matrix(?:3d)?\(([^)]+)\)/)?.[1]?.split(",").map(Number);
      if (!parts) return null;
      return parts.length === 6 ? parts[4] : parts[12];
    });
  await reader.evaluate(() => window.__rdScrollTo?.("work"));
  await reader.waitForTimeout(1200);
  const titleStart = await titleX();
  await reader.evaluate(() => window.__rdScrollTo?.("lab"));
  await reader.waitForTimeout(2600);
  const titleEnd = await titleX();
  check(
    "the oversized title tracks the scroll",
    typeof titleStart === "number" && typeof titleEnd === "number" && Math.abs(titleEnd - titleStart) > 4,
    `at work:${titleStart} at lab:${titleEnd}`
  );

  // robots.txt and sitemap.xml are the two files a crawler reads before any
  // page, and neither is a page the sweeps ever open.
  const robots = await api.get("/robots.txt");
  check("robots.txt is served", robots.status() === 200, `got ${robots.status()}`);
  const robotsType = robots.headers()["content-type"] || "";
  check("robots.txt is served as text", robotsType.includes("text/plain"), robotsType);
  const sitemap = await api.get("/sitemap.xml");
  const xml = await sitemap.text();
  check("sitemap.xml is served", sitemap.status() === 200, `got ${sitemap.status()}`);
  const sitemapType = sitemap.headers()["content-type"] || "";
  check("sitemap.xml is served as XML", sitemapType.includes("xml"), sitemapType);
  check("the sitemap lists the case studies", xml.includes("/work/shycodelix-site"), "shycodelix-site is missing from the sitemap");

  const desktop = await browser.newPage({ reducedMotion: "reduce" });
  await desktop.goto(`${base}/os/desktop/`, { waitUntil: "domcontentloaded" });
  await desktop.waitForTimeout(700);
  // The re-shelled desk has no boot screen at all: its mount IS the absence of
  // one. The shell is `main.desk` with the glass attribute, and a deep link can
  // name the app the desk opens first (`?app=`, the desk's own share address).
  const desk = await desktop.evaluate(
    () => !!document.querySelector('.desk[data-shell="glass"]') && !document.querySelector(".boot"),
  );
  check("the desktop mounts with no boot screen", desk);
  const firstWindow = await desktop.locator('.desk-win[data-window="finder"]').count();
  check("the desk opens its first window on mount", firstWindow === 1);
  // The dock is the desk's launcher: an item opens a window of its app, and the
  // window's own close light is the one control that must get it gone again.
  await desktop.locator('.desk-dock-item[aria-label="Open Terminal"]').click();
  await desktop.locator('.desk-win[data-window="terminal"]').waitFor({ timeout: 8000 });
  await desktop.locator('.desk-win[data-window="terminal"] .desk-win-light[data-kind="close"]').click();
  await desktop.locator('.desk-win[data-window="terminal"]').waitFor({ state: "detached", timeout: 8000 });
  // The detach itself is the assertion: the waitFor above throws if the window
  // survived its close light. This records the outcome — a call without the
  // `ok` argument reads as a failure whatever happened.
  check("the dock launches and the window closes", true);
  // Escape closes the top window: the keyboard's own way out of the desk.
  await desktop.keyboard.press("Escape");
  await desktop.locator(".desk-win").first().waitFor({ state: "detached", timeout: 8000 }).catch(() => {});
  const windowsLeft = await desktop.locator(".desk-win").count();
  check("Escape closes the top window", windowsLeft === 0, `${windowsLeft} window(s) left`);

  // Corrupt saved state is the crash the desk used to have: the settings key
  // the schema refuses must leave the desk standing, not replace it with the
  // route's error page. Two halves of the same failure, because they are two
  // different code paths: a truncated blob is unparseable JSON, and a
  // well-formed blob of the wrong shape is the schema's refusal. A desk that
  // survives one and not the other is a desk with a hole in it.
  await desktop.evaluate(() => {
    localStorage.setItem("shy.desk.settings.v2", '{"theme":"paper","accent":"min');
  });
  await desktop.reload({ waitUntil: "domcontentloaded" });
  await desktop.waitForTimeout(1200);
  const deskStanding = await desktop.evaluate(() => !!document.querySelector('.desk[data-shell="glass"]'));
  check("a corrupt saved setting does not take the desk down", deskStanding);

  await desktop.evaluate(() => {
    localStorage.setItem("shy.desk.settings.v2", '{"theme":42,"accent":7,"motion":"sometimes"}');
  });
  await desktop.reload({ waitUntil: "domcontentloaded" });
  await desktop.waitForTimeout(1200);
  const deskAgainstTypes = await desktop.evaluate(() => !!document.querySelector('.desk[data-shell="glass"]'));
  check("a well-formed setting of the wrong shape does not take the desk down", deskAgainstTypes);

  // The third shape: valid JSON that is not an object at all. A schema that
  // reads keys off an array or a number throws on the first property, and that
  // throw at mount is the route's error page instead of a desk.
  await desktop.evaluate(() => {
    localStorage.setItem("shy.desk.settings.v2", "[]");
  });
  await desktop.reload({ waitUntil: "domcontentloaded" });
  await desktop.waitForTimeout(1200);
  const deskAgainstArray = await desktop.evaluate(() => !!document.querySelector('.desk[data-shell="glass"]'));
  check("a saved setting that is not an object does not take the desk down", deskAgainstArray);
  await desktop.evaluate(() => localStorage.removeItem("shy.desk.settings.v2"));

  // The work filter is a place: a shared `?lane=` link must actually filter
  // the list, not just arrive at it. It probes `.wx-row`, the row the index
  // renders now — the old `.cs-index-item` markup is gone, and a probe that
  // counts 0 on both pages passes a filter that does nothing.
  const work = await browser.newPage();
  await work.goto(`${base}/work/`, { waitUntil: "domcontentloaded" });
  await work.waitForTimeout(500);
  const all = await work.evaluate(() => document.querySelectorAll(".wx-row").length);
  await work.goto(`${base}/work/?lane=${encodeURIComponent("video edits")}`, { waitUntil: "domcontentloaded" });
  await work.waitForTimeout(500);
  const filtered = await work.evaluate(() => document.querySelectorAll(".wx-row").length);
  check("the work filter reads the address", filtered > 0 && filtered < all, `${filtered} of ${all} shown`);

  // A control with no accessible name is a control a screen reader calls
  // "button": it is the one failure a contrast sweep cannot see.
  for (const [name, page] of [["desktop", desktop], ["reader", reader]]) {
    const unnamed = await page.evaluate(() => [...document.querySelectorAll("button, a[href]")]
      .filter((el) => !(el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent || "").trim())
      .map((el) => el.outerHTML.slice(0, 70)));
    check(`every control on the ${name} has a name`, unnamed.length === 0, unnamed.join(" | "));
  }
} finally {
  await api.dispose();
  await browser.close();
}

const failed = checks.filter((item) => !item.ok).length;
if (failed) {
  console.error(`${failed} motion check${failed === 1 ? "" : "s"} failed`);
  process.exit(1);
}
console.log(`${checks.length} motion checks passed`);
