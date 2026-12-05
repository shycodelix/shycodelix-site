import { chromium, request } from "playwright";

/* ---------------------------------------------------------------------------
   The motion contract, checked.

   Two decisions have no test and both are load-bearing: the reader never reduces
   its motion, and the desktop always skips the boot under reduced motion. This
   visits both with `reducedMotion: "reduce"` and fails when either flips.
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
  await reader.goto(`${base}/`, { waitUntil: "domcontentloaded" });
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
  const booting = await desktop.evaluate(() => !!document.querySelector(".boot"));
  check("reduced motion skips the boot screen", !booting);
  const desk = await desktop.evaluate(() => !!document.querySelector(".desk[data-pixel='8bit']"));
  check("the desktop renders with the boot skipped", desk);

  // Three overlays cover the desk and must take the keyboard with them, then
  // give it back: a focus that stays behind a full-screen overlay is a tab
  // order with a hole in it.
  const keys = await browser.newPage({ reducedMotion: "no-preference" });
  const keyErrors = [];
  const keyConsole = [];
  keys.on("pageerror", (error) => keyErrors.push(error.message));
  keys.on("console", (message) => {
    if (message.type() === "error") keyConsole.push(message.text());
  });
  await keys.goto(`${base}/os/desktop/`, { waitUntil: "domcontentloaded" });
  await keys.waitForTimeout(2400);
  // A desktop that does not render is not a motion question, so it fails here
  // with whatever the page said rather than as a locator timeout thirty
  // seconds later, which says only that the button was missing. The boot
  // boundary records its own failure on the window, so a boot that crashed is
  // named instead of guessed at.
  const started = await keys.waitForSelector(".startbtn", { timeout: 10000 }).then(() => true).catch(() => false);
  const bootNote = started ? "" : await keys.evaluate(() => window.__shyBootError || "").catch(() => "");
  check(
    "the desktop leaves the boot screen and its taskbar is there",
    started,
    [...keyErrors, ...keyConsole, bootNote].filter(Boolean).join(" | ") || "none",
  );
  if (!started) throw new Error(`The desktop did not render: ${[...keyErrors, ...keyConsole, bootNote].filter(Boolean).join(" | ") || "no page error"}`);
  // Focused, not clicked: a click on the Start button opens its menu, and the
  // question here is only whether the overlay hands the keyboard back to
  // whatever had it before.
  await keys.focus(".startbtn");
  await keys.keyboard.press("F9");
  await keys.waitForTimeout(400);
  const insideBoss = await keys.evaluate(() => !!document.activeElement.closest(".px-boss"));
  check("the boss key takes focus into itself", insideBoss);
  await keys.keyboard.press("Escape");
  await keys.waitForTimeout(500);
  const back = await keys.evaluate(() => document.activeElement.classList.contains("startbtn"));
  check("closing the boss key gives focus back", back);

  // The bin is the one undo on the desk, so it gets the one flow a visitor
  // would regret losing: open a window, close it, restore it from the bin.
  // The welcome note is dismissed first, now that its button closes anything:
  // an open dialog the flow never asked for is noise behind every click.
  const welcome = keys.locator('.win[data-win="welcome"]');
  await welcome.waitFor({ state: "attached", timeout: 10000 });
  await welcome.getByRole("button", { name: "Just looking around" }).click();
  await welcome.waitFor({ state: "detached", timeout: 5000 });
  await keys.click('.ico:has-text("about_me.txt")');
  await keys.locator('.win[data-win="about"]:not(.hid):not(.out)').waitFor({ state: "visible", timeout: 5000 });
  await keys.click('.win[data-win="about"] button[aria-label="Close"]');
  await keys.locator('.win[data-win="about"]').waitFor({ state: "detached", timeout: 5000 });
  const gone = await keys.evaluate(() => !document.querySelector('.win[data-win="about"]'));
  await keys.click(".startbtn");
  // The menu either opens or the check says so: a timeout on the button below
  // would say only that a locator was missing, not whether the menu itself
  // appeared.
  const menuOpen = await keys.waitForSelector(".start", { timeout: 5000 }).then(() => true).catch(() => false);
  if (!menuOpen) {
    const deskState = await keys.evaluate(() => ({
      startbtn: !!document.querySelector(".startbtn"),
      windows: [...document.querySelectorAll(".win")].map((el) => el.getAttribute("data-win")),
    }));
    check("the Start menu opens for the bin flow", false, JSON.stringify(deskState));
    throw new Error(`The Start menu did not open: ${JSON.stringify(deskState)}`);
  }
  await keys.click('.start button:has-text("Recycle Bin")');
  await keys.waitForTimeout(400);
  const listed = await keys.evaluate(() => !!document.querySelector('.win[data-win="bin"]'));
  await keys.click('.win[data-win="bin"] button:has-text("Restore")');
  await keys.locator('.win[data-win="about"]:not(.hid):not(.out)').waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
  const restoreState = await keys.evaluate(() => ({
    windows: [...document.querySelectorAll(".win")].map((el) => ({ id: el.getAttribute("data-win"), className: el.className })),
    bin: document.querySelector('.win[data-win="bin"] .wbody')?.innerText.slice(0, 240) || "missing",
  }));
  const returned = await keys.evaluate(() => !!document.querySelector('.win[data-win="about"]:not(.hid):not(.out)'));
  check(
    "a closed window returns from the bin",
    gone && listed && returned,
    `closed:${gone} listed:${listed} restored:${returned} state:${JSON.stringify(restoreState)} errors:${[...keyErrors, ...keyConsole].join(" | ")}`,
  );

  // Corrupt saved state is the crash the desk used to have: a layout the
  // schema refuses must leave the desk standing, not replace it with the
  // route's error page. The value here is a truncated layout, seeded the way a
  // half-written write would leave one.
  const corrupt = await keys.evaluate(() => {
    localStorage.setItem("shycodelix.desktop", '{"wins":[{"id":"about","x":12,"y":24},{"id":"abou');
    return true;
  });
  await keys.reload({ waitUntil: "domcontentloaded" });
  await keys.waitForTimeout(1800);
  const deskStanding = await keys.evaluate(() => !!document.querySelector(".desk[data-pixel='8bit']") && !!document.querySelector(".startbtn"));
  check("a corrupt saved layout does not take the desk down", corrupt && deskStanding);
  await keys.evaluate(() => localStorage.removeItem("shycodelix.desktop"));

  // The work filter is a place: a shared `?discipline=` link must actually
  // filter the list, not just arrive at it.
  const work = await browser.newPage();
  await work.goto(`${base}/work/`, { waitUntil: "domcontentloaded" });
  await work.waitForTimeout(500);
  const all = await work.evaluate(() => document.querySelectorAll(".cs-index-item").length);
  await work.goto(`${base}/work/?discipline=Production`, { waitUntil: "domcontentloaded" });
  await work.waitForTimeout(500);
  const filtered = await work.evaluate(() => document.querySelectorAll(".cs-index-item").length);
  check("the work filter reads the address", filtered > 0 && filtered < all, `${filtered} of ${all} shown`);

  // A control with no accessible name is a control a screen reader calls
  // "button": it is the one failure a contrast sweep cannot see.
  for (const [name, page] of [["desktop", keys], ["reader", reader]]) {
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
