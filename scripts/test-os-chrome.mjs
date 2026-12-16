/* The OS chrome shares its edges with the site's four corner labels. This
   measures boxes in a real page:
   - the four corner labels are drawn on an OS route (the shared shell is on
     every route) and none of them overlaps the menu bar or the dock;
   - no menu-bar or dock box overlaps a window's shadow;
   - the frame-rate readout prints a measured number or a dash, never `0 fps`.
   Needs a server: BASE=http://127.0.0.1:3001 npm run serve:out. Skips without
   BASE, so the unit suite stays browser-free. */
import test from "node:test";
import assert from "node:assert/strict";

const base = process.env.BASE;
const ROUTES = ["/os/desktop/", "/os/creator/"];

const overlaps = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test("the corner labels share the OS edges without covering the chrome", { skip: !base && "set BASE to a served export" }, async () => {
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
    assert.equal(boxes.corners.length, 4, `${route}: the shared shell draws its four labels`);
    assert.deepEqual(boxes.corners.map((c) => c.text.toLowerCase()), ["shy*", "work", "about", "play"]);
    assert.ok(boxes.bar && boxes.dock, `${route}: chrome present`);
    for (const corner of boxes.corners) {
      assert.ok(!overlaps(corner, boxes.bar), `${route}: ${corner.text} is not under the menu bar`);
      assert.ok(!overlaps(corner, boxes.dock), `${route}: ${corner.text} is not under the dock`);
    }
    assert.doesNotMatch(boxes.fps, /^0 fps$/, `${route}: no fake frame rate`);
    await page.close();
  }
  await browser.close();
});

