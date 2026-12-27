// R-495: real input → simulation. Walk left from the door, then hold back-left
// against an outside corner. The walker must slide round it, not stay pinned.
// Usage: node scripts/kanda-corner-browser.mjs <origin> [mobile|desktop]
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { floorPosition } from "./lib/open-world.mjs";
import { stickPoint } from "./lib/touch-stick.mjs";

const [origin = "http://127.0.0.1:3001", only] = process.argv.slice(2);
const VIEWS = { mobile: [390, 844], desktop: [1440, 900] }, timeout = 60000;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function run(name) {
  const [width, height] = VIEWS[name], mobile = name === "mobile";
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
  page.setDefaultTimeout(timeout);
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  try {
    assert.ok((await page.goto(origin + "/penthouse/", { waitUntil: "domcontentloaded" }))?.ok());
    const scene = page.locator('[data-engine="avante-room-step"]');
    await scene.and(page.locator('[data-ready="ready"][data-avatar="ready"]')).waitFor();
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, p) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ ...p, id: 1 }] : [] });
    const steps = async () => Number(await scene.getAttribute("data-steps"));

    const left = await stickPoint(scene, "left"), down = await stickPoint(scene, "down");
    if (mobile) await touch("touchStart", left); else await page.keyboard.down("a");
    await page.waitForFunction(() => document.querySelector('svg[aria-label="Floor plan"] circle').cx.baseVal.value / 10 - 9 < -2.3, null, { timeout });
    if (mobile) await touch("touchMove", { x: (left.x + down.x) / 2, y: (left.y + down.y) / 2 }); else await page.keyboard.down("s");
    // Three simulated seconds of the same lean, however slowly the page draws.
    const began = await steps(), start = await floorPosition(scene);
    await page.waitForFunction((n) => Number(document.querySelector('[data-engine="avante-room-step"]').dataset.steps) >= n, began + 180, { timeout });
    if (mobile) await touch("touchEnd"); else { await page.keyboard.up("s"); await page.keyboard.up("a"); }
    const end = await floorPosition(scene), at = (p) => `${p.x.toFixed(2)}, ${p.z.toFixed(2)}`;
    assert.ok(end.z > 7.2, `held at the corner: ${at(start)} → ${at(end)}`);
    assert.deepEqual(errors, []);
    console.log("PASS", name, "slides round the corner", at(start), "→", at(end));
  } finally { await page.close(); }
}

try {
  for (const name of only ? [only] : Object.keys(VIEWS)) await run(name);
} finally { await browser.close(); }
