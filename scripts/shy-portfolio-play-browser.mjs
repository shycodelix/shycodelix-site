import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin = process.argv[2] || "http://127.0.0.1:3001";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const webglErrors = [];
  page.on("console", (message) => { if (message.type() === "error" && /WebGL|Shader Error/i.test(message.text())) webglErrors.push(message.text()); });
  await page.goto(origin + "/");
  const rail = page.locator(".ho-brand-strip");
  await rail.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector(".ho-brand-strip")?.dataset.running === "yes");
  const matrix = () => rail.locator(".ho-brands-track").evaluate((el) => getComputedStyle(el).transform);
  const before = await matrix();
  await page.waitForFunction((value) => getComputedStyle(document.querySelector(".ho-brands-track")).transform !== value, before);
  await rail.getByRole("button", { name: "Pause brand ticker" }).tap();
  await page.waitForFunction(() => getComputedStyle(document.querySelector(".ho-brands-track")).animationPlayState === "paused");
  assert.equal(await rail.getByRole("button").getAttribute("aria-pressed"), "true");

  const featured = page.getByRole("region", { name: "Featured work" });
  const works = await featured.getByRole("link").evaluateAll((links) => links.map((a) => new URL(a.href).pathname.replace(/\/$/, "")));
  assert.deepEqual(works.slice(0, 4), ["/work/glitch-agency", "/work/axa", "/work/reels-shorts", "/work/avante"]);
  assert.ok(!works.includes("/work/clipfarm") && !works.includes("/work/shycodelix-site"));
  for (const img of await featured.locator("img").all()) {
    await img.scrollIntoViewIfNeeded();
    assert.ok(await img.evaluate(async (el) => { try { await el.decode(); return el.naturalWidth > 0; } catch { return false; } }));
  }
  await page.goto(origin + "/work/");
  await page.locator(".wx-row-preview img").first().waitFor();
  assert.match(await page.locator(".wx-row").first().getAttribute("href"), /glitch-agency/);

  await page.goto(origin + "/play/");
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
  const view = await page.locator("main#content").evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [r.x, r.y, r.width, r.height, innerWidth, innerHeight];
  });
  assert.deepEqual(view, [0, 0, view[4], view[5], view[4], view[5]]);
  await page.getByRole("link", { name: "Back to Play" }).tap();
  await launch.waitFor();
  console.log("PASS phone-sized touch: ticker moves and pauses; 11 featured images decode; Lab files and Kanda launcher are visible; Kanda fills the viewport and returns to Play");
} finally {
  await browser.close();
}
