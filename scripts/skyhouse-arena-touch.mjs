import assert from "node:assert/strict";
import { chromium } from "playwright";
import { stickPoint } from "./lib/touch-stick.mjs";
import { STUDIO_GAMES } from "../lib/penthouse/studio-games.js";

const origin = process.argv[2] || "http://127.0.0.1:3001";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
  });
  const cdp = await page.context().newCDPSession(page);
  async function hold(button) {
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    assert.ok(box && box.width >= 44 && box.height >= 44, "control has a touch-sized hit area");
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart", touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
  }
  const push = async (direction) => cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart", touchPoints: [await stickPoint(world, direction)],
  });
  const release = (cancel = false) => cdp.send("Input.dispatchTouchEvent", {
    type: cancel ? "touchCancel" : "touchEnd", touchPoints: [],
  });

  assert.ok((await page.goto(origin + "/penthouse/?room=studio"))?.ok());
  const world = page.locator('[data-engine="avante-room-step"]');
  await world.locator('canvas').waitFor();
  await page.locator('[data-ready="ready"]').waitFor();
  const studio = world.getByRole("button", { name: /Use Studio PC/ });
  await push("up");
  try {
    await page.waitForFunction(() => document.querySelector('svg[aria-label="Floor plan"] circle').cx.baseVal.value > 160);
  } finally { await release(); }
  await push("right");
  try { await studio.waitFor(); } finally { await release(); }
  await studio.tap();

  const pc = page.getByRole("dialog", { name: "Skyhouse Studio PC" });
  const installed = pc.getByRole("list", { name: "Installed games" });
  await installed.waitFor();
  assert.equal(await installed.getByRole("button").count(), 12);
  for (const { id, title } of STUDIO_GAMES) {
    await installed.getByRole("button", { name: title }).tap();
    await pc.frameLocator('iframe').locator('[data-cartridge="' + id + '"] .px-game, [data-cartridge="' + id + '"] > :not([role="status"])').first().waitFor();
    if (id !== "arena") {
      await pc.getByRole("button", { name: "Game library" }).tap();
      await installed.waitFor();
    } else {
      const arena = pc.frameLocator('iframe');
      await arena.getByRole("button", { name: "Strafe duel" }).tap();
      const left = arena.getByRole("button", { name: "Strafe left" });
      const right = arena.getByRole("button", { name: "Strafe right" });
      await left.waitFor({ timeout: 5000 });
      const hp = arena.locator(".ava-hp i");
      async function run(button, cancel) {
        await arena.getByRole("button", { name: "Enter the arena" }).tap();
        await hold(button);
        // Stay down through the rival's first attack. Once lifted, the next attack must hit.
        await new Promise((resolve) => setTimeout(resolve, 1850));
        assert.match(await hp.getAttribute("style"), /100%/);
        await release(cancel);
        await arena.locator('.ava-hp i[style*="82%"]').waitFor({ timeout: 2700 });
        await arena.getByRole("group", { name: "Duel mode" }).getByRole("button", { name: "End round" }).tap();
        await arena.getByRole("button", { name: "Back to the ready room" }).tap();
      }
      await run(left, false);
      await run(right, true);
      await pc.getByRole("button", { name: "Game library" }).tap();
      await installed.waitFor();
    }
  }
  await pc.getByRole("button", { name: "Back to penthouse" }).tap();
  await pc.waitFor({ state: "detached" });
  console.log("PASS touch-only studio navigation; all 12 cartridge bodies mount; Arena strafes in both directions and releases after lift or cancel");
} finally {
  await browser.close();
}
