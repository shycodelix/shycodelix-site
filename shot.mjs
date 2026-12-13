import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader"] });
for (const [name, url, w, h] of [["reader-390", "/reader-mode/", 390, 844], ["reader-1440", "/reader-mode/", 1440, 900], ["work-1440", "/work/", 1440, 900], ["work-390", "/work/", 390, 844], ["desk-1440", "/os/desktop/", 1440, 900]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  try {
    await p.goto("http://127.0.0.1:3010" + url, { waitUntil: "domcontentloaded", timeout: 45000 });
    // Wait for paint, not a clock: the body first, then a frame with a ground
    // behind the text. A shot taken before the first paint is a white rectangle.
    await p.waitForSelector("main, .page, .desk, body > *", { timeout: 30000 });
    await p.evaluate(() => document.fonts && document.fonts.ready);
    await p.waitForTimeout(1200);
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.waitForTimeout(800);
    await p.screenshot({ path: `qa/after/${name}.png`, timeout: 40000 });
    console.log(name, "ok");
  } catch (e) { console.log(name, "FAILED", String(e).slice(0, 90)); }
  await p.close();
}
await b.close();
