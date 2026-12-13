import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader"] });
const jobs = [
  ["reader-390", "/reader-mode/", 390, 844, false],
  ["reader-1440-nojs", "/reader-mode/", 1440, 900, true],
  ["work-1440", "/work/", 1440, 900, false],
];
for (const [name, url, w, h, nojs] of jobs) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: !nojs });
  const p = await ctx.newPage();
  try {
    await p.goto("http://127.0.0.1:3009" + url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await p.waitForTimeout(nojs ? 800 : 3500);
    await p.screenshot({ path: `qa/after/${name}.png`, timeout: 40000, fullPage: false });
    console.log(name, "ok");
  } catch (e) { console.log(name, "FAILED", String(e).slice(0, 100)); }
  await ctx.close();
}
await b.close();
