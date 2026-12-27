import assert from "node:assert/strict";
import { chromium } from "playwright";

/* R-474: one real portfolio-to-play journey, in a phone touch pass and a
   desktop keyboard pass. Everything below is a live user-flow assertion in
   Chromium; no screenshot is treated as proof. The frozen local build is the
   only origin used, with no provider keys or outbound calls. */

const origin = process.argv[2] || "http://127.0.0.1:3001";
const expectedWorks = [
  "/work/glitch-agency", "/work/axa", "/work/reels-shorts", "/work/drippy-lab",
  "/work/avante", "/work/pubg-mobile", "/work/acadarena", "/work/abaddon",
  "/work/ti11", "/work/lionne", "/work/polaris",
];

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function assertNoOverflow(page, label) {
  const [scrollWidth, innerWidth] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(scrollWidth <= innerWidth + 1, `${label} overflows horizontally: ${scrollWidth} > ${innerWidth}`);
}

async function tabTo(page, selector, max = 200) {
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate((sel) => {
      const active = document.activeElement;
      return Boolean(active && active.matches(sel));
    }, selector);
    if (hit) return i;
  }
  assert.fail(`keyboard Tab did not reach ${selector} within ${max} stops`);
}

try {
  /* ---------- 390: touch journey ---------- */
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const webglErrors = [];
  page.on("console", (message) => { if (message.type() === "error" && /WebGL|Shader Error/i.test(message.text())) webglErrors.push(message.text()); });
  await page.goto(origin + "/");
  await assertNoOverflow(page, "home 390");
  const rail = page.locator(".ho-brand-strip");
  await rail.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector(".ho-brand-strip")?.dataset.running === "yes");
  const matrix = () => rail.locator(".ho-brands-track").evaluate((el) => getComputedStyle(el).transform);
  const before = await matrix();
  await page.waitForFunction((value) => getComputedStyle(document.querySelector(".ho-brands-track")).transform !== value, before);
  const toggle = rail.getByRole("button", { name: "Pause brand ticker" });
  await toggle.tap();
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".ho-brands-track")).animationPlayState === "paused");
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  const pausedAt = await matrix();
  await toggle.tap();
  await page.waitForFunction(() => document.querySelector(".ho-brand-strip")?.dataset.running === "yes");
  await page.waitForFunction((value) => getComputedStyle(document.querySelector(".ho-brands-track")).transform !== value, pausedAt);
  assert.equal(await toggle.getAttribute("aria-pressed"), "false");

  const featured = page.getByRole("region", { name: "Featured work" });
  const works = await featured.getByRole("link").evaluateAll((links) => links.map((a) => new URL(a.href).pathname.replace(/\/$/, "")));
  assert.deepEqual(works, expectedWorks, "featured work follows the frozen newest-first chronology");
  assert.deepEqual(await featured.locator(".ho-work-tag").evaluateAll((tags) => tags.map((tag) => tag.textContent.trim().split(" ")[0])),
    expectedWorks.map((_, i) => String(i + 1).padStart(2, "0")), "featured row numbers are continuous 01-11");
  assert.ok(!works.includes("/work/clipfarm") && !works.includes("/work/shycodelix-site"));
  for (const img of await featured.locator("img").all()) {
    await img.scrollIntoViewIfNeeded();
    assert.ok(await img.evaluate(async (el) => { try { await el.decode(); return el.naturalWidth > 0; } catch { return false; } }));
  }
  await page.goto(origin + "/work/");
  await assertNoOverflow(page, "work 390");
  await page.locator(".wx-row-preview img").first().waitFor();
  assert.match(await page.locator(".wx-row").first().getAttribute("href"), /glitch-agency/);

  await page.goto(origin + "/play/");
  await assertNoOverflow(page, "play 390");
  const launch = page.getByRole("link", { name: /Kanda Afterlight/ });
  await launch.waitFor();
  const box = await launch.boundingBox();
  const h = await page.evaluate(() => window.innerHeight);
  assert.ok(box && box.y >= 0 && box.y + box.height <= h, "Kanda launch is initially visible without scrolling");
  assert.equal(await page.locator(".lab-grid .lab-file").count(), 8);
  await launch.tap();
  await page.waitForURL("**/penthouse/");
  await page.locator('[data-ready="ready"]').waitFor();
  await page.waitForFunction(() => Number(document.querySelector('[data-engine="avante-room-step"] canvas')?.dataset.calls) > 0);
  assert.deepEqual(webglErrors, []);
  await assertNoOverflow(page, "penthouse 390");
  const view = await page.locator("main#content").evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [r.x, r.y, r.width, r.height, innerWidth, innerHeight];
  });
  assert.deepEqual(view, [0, 0, view[4], view[5], view[4], view[5]]);
  await page.getByRole("link", { name: "Back to Play" }).tap();
  await launch.waitFor();
  assert.match(page.url(), /\/play\/?$/, "Back to Play returns to the Play route");

  /* ---------- 1440: keyboard focus/activation, history, failed image ---------- */
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  desktop.on("console", (message) => { if (message.type() === "error" && /WebGL|Shader Error/i.test(message.text())) webglErrors.push(message.text()); });
  await desktop.goto(origin + "/");
  await desktop.locator(".ho-brands-toggle").waitFor();
  await tabTo(desktop, ".ho-brands-toggle");
  assert.equal(await desktop.evaluate(() => document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent.trim()), "Pause brand ticker");
  const focusRing = await desktop.evaluate(() => {
    const style = getComputedStyle(document.activeElement);
    return [style.outlineStyle, parseFloat(style.outlineWidth), parseFloat(style.outlineOffset), style.outlineColor];
  });
  assert.notEqual(focusRing[0], "none", "brand ticker keyboard focus ring is visible");
  assert.ok(focusRing[1] >= 2 && focusRing[2] >= 2 && focusRing[3] !== "rgba(0, 0, 0, 0)", "focus ring has a visible outline and offset");
  await desktop.keyboard.press("Space");
  await desktop.waitForFunction(() => getComputedStyle(document.querySelector(".ho-brands-track")).animationPlayState === "paused");
  assert.equal(await desktop.locator(".ho-brands-toggle").getAttribute("aria-pressed"), "true");
  const pausedDesktop = await desktop.locator(".ho-brands-track").evaluate((el) => getComputedStyle(el).transform);
  await desktop.keyboard.press("Space");
  await desktop.waitForFunction(() => document.querySelector(".ho-brand-strip")?.dataset.running === "yes");
  await desktop.waitForFunction((value) => getComputedStyle(document.querySelector(".ho-brands-track")).transform !== value, pausedDesktop);
  assert.equal(await desktop.locator(".ho-brands-toggle").getAttribute("aria-pressed"), "false");

  await desktop.goto(origin + "/");
  await desktop.locator(".ho-work").first().waitFor();
  await tabTo(desktop, ".ho-work");
  assert.equal(await desktop.evaluate(() => document.activeElement?.matches(".ho-work:focus-visible")), true, "featured work takes keyboard focus");
  await desktop.keyboard.press("Enter");
  await desktop.waitForURL("**/work/glitch-agency/");
  await desktop.locator(".st-title").waitFor();
  assert.match(await desktop.locator(".st-title").textContent(), /Glitch Agency/);
  await desktop.goBack();
  await desktop.waitForURL((url) => url.pathname === "/");
  await desktop.getByRole("region", { name: "Featured work" }).waitFor();
  assert.match(await desktop.locator(".ho-work").first().getAttribute("href"), /glitch-agency/);
  await assertNoOverflow(desktop, "home 1440 after back");

  await desktop.goto(origin + "/work/");
  await desktop.locator(".wx-row").first().waitFor();
  const allRows = await desktop.locator(".wx-row").count();
  const lane = desktop.getByRole("button", { name: "Video Edits" });
  await lane.focus();
  await desktop.keyboard.press("Enter");
  await desktop.waitForURL(/lane=video/);
  const laneRows = await desktop.locator(".wx-row").count();
  assert.ok(laneRows > 0 && laneRows < allRows, "work lane filter narrows the list");
  await desktop.goBack();
  await desktop.waitForURL((url) => url.pathname === "/");

  /* One deliberately failed featured image: the row keeps its link, title and
     grey placeholder, other images still decode, and the page does not overflow. */
  const fallback = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await fallback.route("**/avante/kv.jpg", (route) => route.fulfill({ status: 404, contentType: "text/plain", body: "missing" }));
  await fallback.goto(origin + "/");
  const failed = fallback.locator('.ho-work:has(img[src="/avante/kv.jpg"])');
  await failed.waitFor();
  await fallback.waitForFunction(() => {
    const img = document.querySelector('img[src="/avante/kv.jpg"]');
    return Boolean(img && img.complete && img.naturalWidth === 0);
  });
  assert.equal(await failed.locator(".ho-work-title").evaluate((el) => [...el.children].map((part) => part.textContent.trim()).join(" ")), "Avante Esports founding and brand");
  assert.match(await failed.getAttribute("href"), /^\/work\/avante\/?$/);
  const media = await failed.locator(".ho-work-media").evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { height: rect.height, width: rect.width, background: getComputedStyle(el).backgroundColor };
  });
  assert.ok(media.height > 60 && media.width > 100, "failed image row keeps its card box");
  assert.equal(media.background, "rgb(237, 237, 237)");
  for (const img of await fallback.locator(".ho-work-media img:not([src='/avante/kv.jpg'])").all()) {
    await img.scrollIntoViewIfNeeded();
    assert.ok(await img.evaluate(async (el) => { try { await el.decode(); return el.naturalWidth > 0; } catch { return false; } }));
  }
  await failed.focus();
  await fallback.keyboard.press("Enter");
  await fallback.waitForURL("**/work/avante/");
  await fallback.goBack();
  await fallback.waitForURL((url) => url.pathname === "/");
  await assertNoOverflow(fallback, "home 1440 with one failed image");

  /* 1440 keyboard Kanda launch and return keep the existing controls. */
  await desktop.goto(origin + "/play/");
  const desktopLaunch = desktop.getByRole("link", { name: /Kanda Afterlight/ });
  await desktopLaunch.waitFor();
  await tabTo(desktop, ".lab-kanda");
  await desktop.keyboard.press("Enter");
  await desktop.waitForURL("**/penthouse/");
  await desktop.locator('[data-ready="ready"]').waitFor();
  await desktop.waitForFunction(() => Number(document.querySelector('[data-engine="avante-room-step"] canvas')?.dataset.calls) > 0);
  await assertNoOverflow(desktop, "penthouse 1440");
  assert.deepEqual(webglErrors, []);
  const back = desktop.getByRole("link", { name: "Back to Play" });
  await back.focus();
  await desktop.keyboard.press("Enter");
  await desktopLaunch.waitFor();
  await assertNoOverflow(desktop, "play 1440");

  console.log("PASS R-474 live user-flow assertions (no screenshots used as proof):");
  console.log("  390 touch: ticker moves, pauses and resumes; 11 featured works in frozen chronology decode; Lab has 8 files; Kanda launch and Back to Play; no mobile overflow on home, work, play, penthouse");
  console.log("  1440 keyboard: ticker has a visible focus ring and Space pauses/resumes; first featured work activates by Enter; Back returns home; lane filter uses replaceState and Back returns home; one failed featured image keeps its grey box, title and link while the rest decode; Kanda launches by keyboard and Back to Play returns; no overflow");
} finally {
  await browser.close();
}
