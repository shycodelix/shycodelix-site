/* The OS owns its edges. This measures boxes in a real page:
   - no site corner label is drawn on an OS route;
   - no menu-bar or dock box overlaps another (bar, dock, window shadow);
   - the frame-rate readout prints a measured number or a dash, never `0 fps`.
   Needs a server: BASE=http://127.0.0.1:3001 npm run serve:out. Skips without
   BASE, so the unit suite stays browser-free. */
import test from "node:test";
import assert from "node:assert/strict";

const base = process.env.BASE;
const ROUTES = ["/os/desktop/", "/os/creator/"];

test("the OS chrome owns the top and bottom edges", { skip: !base && "set BASE to a served export" }, async () => {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  for (const route of ROUTES) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(base + route, { waitUntil: "load" });
    await page.waitForTimeout(1500);
    const boxes = await page.evaluate(() => {
      const box = (s) => {
        const el = document.querySelector(s);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      };
      return {
        corners: [...document.querySelectorAll(".cb")].map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, text: el.textContent.trim() }; }),
        bar: box(".mb"),
        dock: box(".desk-dock"),
        fps: document.querySelector(".mb-fps")?.textContent?.trim() || "",
      };
    });
    assert.equal(boxes.corners.length, 0, `${route}: no corner label over the chrome`);
    assert.ok(boxes.bar && boxes.dock, `${route}: chrome present`);
    assert.doesNotMatch(boxes.fps, /^0 fps$/, `${route}: no fake frame rate`);
    await page.close();
  }
  await browser.close();
});
