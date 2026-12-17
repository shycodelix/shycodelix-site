// Inspect the export in both motion modes and change the preference in place.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const [origin, folder] = process.argv.slice(2);
if (folder) mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: width > 640 ? 900 : 844 } });
    for (const [route, name] of [["/", "home"], ["/work/", "work"]]) {
      await page.goto(new URL(route, origin).href, { waitUntil: "domcontentloaded" });
      const track = page.locator(".yx-track");
      await track.waitFor();
      const sample = () => track.evaluate(el => getComputedStyle(el, "::before").transform);
      const first = await sample();
      await page.waitForFunction(before => getComputedStyle(document.querySelector(".yx-track"), "::before").transform !== before, first);
      await page.evaluate(() => document.fonts.ready);
      const toggle = page.getByRole("button", {name:"Background motion"});
      await toggle.focus();
      await page.keyboard.press("Space");
      await page.waitForFunction(() => document.documentElement.hasAttribute("data-yx-paused"));
      await track.evaluate(el => Promise.all(el.getAnimations({subtree:true}).map(a=>a.ready)));
      assert.equal(await track.evaluate(el=>getComputedStyle(el,"::before").animationPlayState),"paused");
      await page.keyboard.press("Space");
      await page.waitForFunction(() => !document.documentElement.hasAttribute("data-yx-paused"));
      const geometry = () => page.evaluate(() => [innerWidth,document.documentElement.scrollWidth,document.querySelector("h1").offsetHeight]);
      const sizes = await geometry();
      assert.ok(sizes[1] <= width+1);
      if (folder) await page.screenshot({path:folder+"/"+name+"-"+width+".png"});
      await page.emulateMedia({ reducedMotion:"reduce" });
      await page.waitForFunction(() => [...document.querySelectorAll(".ho-reel")].every(v=>v.paused));
      assert.equal(await track.evaluate(el=>getComputedStyle(el,"::before").animationName),"none");
      assert.deepEqual(await geometry(),sizes);
      assert.deepEqual(await page.locator(".rt").evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName)),[]);
      await page.reload({waitUntil:"domcontentloaded"});
      await track.waitFor();
      assert.equal(await page.locator("h1").evaluate(el=>getComputedStyle(el).opacity),"1");
      if(name==="work"){
        const link=page.locator(".wx-row").first();
        await link.focus();
        await page.keyboard.press("Enter");
        await page.waitForURL(/\/work\/[^/]+\//);
      }
      await page.emulateMedia({ reducedMotion:"no-preference" });
      console.log("PASS",name,width,"moves, keyboard pause, static reduced motion, stable layout");
    }
    await page.close();
  }
} finally { await browser.close(); }
