import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader"] });
for (const u of ["/reader-mode/", "/work/"]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => console.log("err", u, String(e).slice(0, 120)));
  await p.goto("http://127.0.0.1:3010" + u, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(6000);
  console.log(u, await p.evaluate(() => JSON.stringify({
    text: document.body.innerText.slice(0, 60),
    bg: getComputedStyle(document.body).backgroundColor,
    fixed: [...document.querySelectorAll("body > *")].map((n) => `${n.className || n.tagName}:${getComputedStyle(n).position}:${getComputedStyle(n).opacity}:${getComputedStyle(n).backgroundColor}`).slice(0, 8),
  })));
  await p.close();
}
await b.close();
