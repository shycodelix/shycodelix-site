import { chromium } from "playwright";
const b = await chromium.launch();
for (const [name, w, h] of [["live-reader-1440", 1440, 900], ["live-reader-390", 390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await p.goto("https://shycodelix.vercel.app/reader-mode/", { waitUntil: "networkidle", timeout: 90000 });
  await p.waitForSelector(".page.rd.rv", { timeout: 60000 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.scrollTo(0, 900));
  await p.waitForTimeout(900);
  const check = await p.evaluate(() => {
    const r = (s) => document.querySelector(s)?.getBoundingClientRect();
    const hit = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const corners = [r(".cb-bl"), r(".cb-br")].filter(Boolean);
    const band = getComputedStyle(document.body, "::after").height;
    const texts = [...document.querySelectorAll(".page.rd p, .page.rd li, .page.rd h2, .page.rd a")];
    const underCorner = texts.filter((n) => corners.some((c) => hit(c, n.getBoundingClientRect()))).map((n) => n.textContent.trim().slice(0, 40));
    const chips = r(".rv-theme");
    const title = r(".rd-motion-title");
    return { band, chipsOverLabel: hit(chips, title), underCorner: underCorner.slice(0, 4), dpr: window.devicePixelRatio };
  });
  console.log(name, JSON.stringify(check));
  await p.screenshot({ path: `qa/live/${name}.png`, fullPage: false });
  await p.close();
}
await b.close();
