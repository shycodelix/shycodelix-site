/* Browser contract for the editorial motion pass, against any preview or local build.
   Usage: node scripts/yx-motion-browser.mjs http://127.0.0.1:3410 /tmp/yx-captures */
import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const origin = process.argv[2] || "http://127.0.0.1:3410";
const captures = process.argv[3];
if (captures) mkdirSync(captures, { recursive: true });
const chrome = process.env.CHROME_PATH;
const browser = await chromium.launch({ executablePath: chrome && existsSync(chrome) ? chrome : undefined, headless: true });
const routes = [["/", "home"], ["/about/", "about"], ["/work/", "work"], ["/work/acadarena/", "case"], ["/links/", "links"], ["/changelog/", "record"]];
const signatures = { about: "yxSignatureDrift", case: "yxSignatureDrift", links: "yxSignatureDrift", record: "yxSignatureDrift" };
try {
  for (const width of process.env.YX_MOBILE_ONLY ? [390] : [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width === 1440 ? 900 : 844 } });
    for (const [path, scene] of routes) {
      const res = await page.goto(new URL(path, origin).href, { waitUntil: "domcontentloaded" });
      assert.ok(res?.ok(), `${path} returned ${res?.status()}`);
      const field = page.locator(`[data-yx-scene="${scene}"]`);
      await field.waitFor({ state: "visible" });
      await field.scrollIntoViewIfNeeded();
      const orbit = field.locator(".yx-field-orbit");
      await page.waitForFunction((current) => {
        const el = document.querySelector(`[data-yx-scene="${current}"] .yx-field-orbit`);
        return el?.getAnimations().some((a) => a.playState === "running" && a.currentTime > 100);
      }, scene);
      assert.equal(await field.getAttribute("aria-hidden"), "true");
      assert.equal(await field.evaluate((el) => getComputedStyle(el).pointerEvents), "none");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${path} overflowed at ${width}`);
      if (captures) {
        await page.evaluate(async () => {
          const title = document.querySelector("h1");
          if (!title) return;
          await document.fonts.ready;
          const animations = [...title.getAnimations({ subtree: true }), ...(document.querySelector(".rt")?.getAnimations() || [])];
          await Promise.all(animations.filter((animation) => animation.effect?.getTiming().iterations !== Infinity).map((animation) => animation.finished.catch(() => {})));
        });
        await page.screenshot({ path: join(captures, `${scene}-${width}.png`) });
      }
      if (signatures[scene]) {
        const signature = field.locator(".yx-signature");
        await signature.waitFor({ state: "visible", timeout: 3500 });
        const animation = () => signature.evaluate((el) => getComputedStyle(el).animationName);
        assert.equal(await animation(), signatures[scene], `${scene} should have its own moving accent`);
        const button = page.getByRole("button", { name: "Background motion" });
        await button.click();
        await page.waitForFunction(() => document.documentElement.hasAttribute("data-yx-paused"));
        assert.equal(await signature.evaluate((el) => getComputedStyle(el).animationPlayState), "paused");
        await button.click();
        await page.emulateMedia({ reducedMotion: "reduce" });
        assert.equal(await animation(), "none", `${scene} respects reduced motion`);
        assert.ok(await page.getByRole("heading", { level: 1 }).first().isVisible(), "readable with motion off");
        await page.emulateMedia({ reducedMotion: "no-preference" });
      }
      if (scene === "home") {
        const button = page.getByRole("button", { name: "Background motion" });
        await button.click();
        assert.equal(await button.getAttribute("aria-pressed"), "true");
        await orbit.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.ready)));
        assert.equal(await orbit.evaluate((el) => getComputedStyle(el).animationPlayState), "paused");
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => document.documentElement.hasAttribute("data-yx-paused"));
        await button.click();
        assert.equal(await button.getAttribute("aria-pressed"), "false");
      }
      console.log(`PASS ${path} ${width}: ${scene} moves without changing layout`);
    }
    const labResponse = await page.goto(new URL("/lab/", origin).href, { waitUntil: "domcontentloaded" });
    assert.ok(labResponse?.ok(), "Lab redirect loads");
    const lab = page.locator('.desk[data-surface="lab"] [data-layout="desktop"]');
    await lab.waitFor({ state: "visible" });
    assert.equal(await lab.getByRole("button").count(), 8, "eight files directly on the desktop");
    assert.equal(await page.locator(".desk-win").count(), 0, "no folder blocking the first view");
    assert.equal(await page.getByRole("toolbar", { name: "Dock" }).getByRole("button").count(), width === 390 ? 4 : 5, "compact dock");
    if (captures) await page.screenshot({ path: join(captures, `lab-${width}.png`) });
    const file = lab.getByRole("button").first();
    await file.focus();
    await page.keyboard.press("Enter");
    const close = page.locator(".desk-win").getByRole("button", { name: /^Close / });
    await close.waitFor({ state: "visible" });
    await page.waitForFunction(() => {
      const image = document.querySelector(".desk-win .preview-stage img");
      return image?.complete && image.naturalWidth > 0;
    });
    if (captures) await page.screenshot({ path: join(captures, `lab-preview-${width}.png`) });
    await close.click();
    assert.equal(await page.locator(".desk-win").count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Lab does not horizontally overflow");
    console.log(`PASS Lab ${width}: keyboard preview and close work in place`);
    if (width === 390) {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(new URL("/links/", origin).href, { waitUntil: "domcontentloaded" });
      await page.addStyleTag({ content: "html { font-size: 200% !important }" });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Links still reflows at 320px with doubled root text");
      console.log("PASS Links 320: 200% root text reflows");
    }
    await page.close();
  }
} finally {
  await browser.close();
}
