import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { enterRoom07, floorPosition } from "./lib/open-world.mjs";
import { stickPoint } from "./lib/touch-stick.mjs";

const origin = process.argv[2] || "http://127.0.0.1:35043";
const folder = process.argv[3];
if (folder) mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

// Playwright's tap releases immediately. Hold a real browser touch point
// until the map moves, then check the simulation keeps ticking in place.
async function walkFoyer(page, scene) {
  const session = await page.context().newCDPSession(page);
  async function hold(name, until) {
    const point = await stickPoint(scene, name);
    const from = await floorPosition(scene);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart", touchPoints: [point],
    });
    try {
      await until();
    } finally {
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }
    const stopped = await floorPosition(scene);
    assert.notDeepEqual(stopped, from, name + " moves while held");
    assert.deepEqual(await floorPosition(scene), stopped, name + " stops on release");
    return stopped;
  }

  const lights = scene.getByRole("button", { name: /Change house lighting/ });
  await hold("left", () => lights.waitFor());
  const status = scene.getByRole("status");
  for (const mode of ["sunrise", "dusk"]) {
    await lights.tap();
    assert.equal(await status.innerText(), "House lighting · " + mode);
  }
  // Step clear of the bench, then cross the foyer to the lift.
  const forward = await hold("up", () => page.waitForFunction(() =>
    document.querySelector('svg[aria-label="Floor plan"] circle').cy.baseVal.value < 137));
  assert.ok(forward.z < 5.7);
  const lift = scene.getByRole("button", { name: /Call elevator/ });
  // Stop near the center of the usable distance, rather than the first
  // transient frame where the contextual action is barely in range.
  const atLift = await hold("left", () => page.waitForFunction(() =>
    document.querySelector('svg[aria-label="Floor plan"] circle').cx.baseVal.value < 26));
  await lift.tap();
  const street = page.getByRole("dialog", { name: "Seoul street" });
  await street.getByRole("button", { name: "Return to Skyhouse" }).tap();
  await street.waitFor({ state: "detached" });
  assert.match(await status.innerText(), /Back home/);
  assert.deepEqual(await floorPosition(scene), atLift);
  assert.equal(await scene.getAttribute("data-zone"), "entry");
  console.log("PASS touch hold/release, sunrise and dusk, lift and back", atLift);
}

async function rollLoungeBall(page, scene) {
  await page.keyboard.down("w");
  try {
    await page.waitForFunction(() =>
      document.querySelector('svg[aria-label="Floor plan"] circle').cy.baseVal.value < 60);
  } finally {
    await page.keyboard.up("w");
  }
  const roll = scene.getByRole("button", { name: /Roll the lounge ball/ });
  await page.keyboard.down("a");
  try {
    await roll.waitFor();
  } finally {
    await page.keyboard.up("a");
  }
  assert.equal(await scene.getAttribute("data-zone"), "lounge");
  await roll.click();
  assert.match(await scene.getByRole("status").innerText(), /Ball rolled/);
  console.log("PASS walked to lounge and rolled the ball");
}

async function recoverGraphics(page) {
  // Use the real GPU context-loss event, not a synthetic event that leaves GL intact.
  await page.evaluate(() => {
    const canvas = document.querySelector('[data-engine="avante-room-step"] canvas');
    window.skyhouseContextTest = canvas.getContext("webgl2").getExtension("WEBGL_lose_context");
    if (!window.skyhouseContextTest) throw new Error("WebGL loss simulation is unavailable");
    window.skyhouseContextTest.loseContext();
  });
  const map = page.locator('[data-engine="avante-room-step"][data-ready="map"]');
  await map.waitFor();
  assert.match(await map.getByText(/3D isn’t available/).innerText(), /floor plan/);
  const before = await floorPosition(map);
  await page.keyboard.down("d");
  try {
    await page.waitForFunction(x =>
      document.querySelector('svg[aria-label="Floor plan"] circle').cx.baseVal.value > (x + 9) * 10 + 4,
    before.x);
  } finally {
    await page.keyboard.up("d");
  }
  await map.and(page.locator('[data-gait="idle"]')).waitFor();
  const moved = await floorPosition(map);
  const steps = Number(await map.getAttribute("data-steps"));
  await page.evaluate(() => {
    // Clear old diagnostics so the assertion requires a freshly drawn frame.
    const canvas = document.querySelector('[data-engine="avante-room-step"] canvas');
    delete canvas.dataset.calls;
    window.skyhouseContextTest.restoreContext();
    delete window.skyhouseContextTest;
  });
  const restored = page.locator('[data-engine="avante-room-step"][data-ready="ready"]');
  await restored.waitFor({ timeout: 8000 });
  await page.waitForFunction(() =>
    Number(document.querySelector('[data-engine="avante-room-step"] canvas').dataset.calls) > 0);
  assert.deepEqual(await floorPosition(restored), moved);
  assert.ok(Number(await restored.getAttribute("data-steps")) > steps);
  assert.match(await restored.getByRole("status").innerText(), /Ball rolled/);
  console.log("PASS WebGL loss, movement in map mode and actual rendering restored in the same room");
}

try {
  for (const width of [1440, 390]) {
    const mobile = width === 390;
    const page = await browser.newPage({ viewport: { width, height: mobile ? 820 : 900 }, isMobile: mobile, hasTouch: mobile });
    const response = await page.goto(new URL("/penthouse/", origin).href, { waitUntil: "domcontentloaded" });
    assert.ok(response?.ok(), "the standalone penthouse loads");
    const scene = page.locator('[data-engine="avante-room-step"][data-ready="ready"][data-avatar="ready"]');
    await scene.waitFor();
    assert.equal(await scene.locator("canvas").getAttribute("data-floor-shading"), mobile ? "textured" : "detailed");
    if (folder) await page.screenshot({ path: join(folder, `entry-${width}.png`) });
    if (mobile) await walkFoyer(page, scene);
    else {
      const start = await floorPosition(scene);
      await page.keyboard.down("w");
      await page.waitForFunction((z) => document.querySelector('svg[aria-label="Floor plan"] circle').cy.baseVal.value < (z + 8) * 10 - 6, start.z);
      await page.keyboard.up("w");
      await rollLoungeBall(page, scene);
      await recoverGraphics(page);
    }
    for (const [before, after] of [["Chase", "Eye"], ["Eye", "Portrait"]]) {
      const view = scene.getByRole("button", { name: "View: " + before });
      if (mobile) await view.tap();
      else await view.click();
      await scene.getByRole("button", { name: "View: " + after }).waitFor();
      if (folder) await page.screenshot({ path: join(folder, `${after.toLowerCase()}-${width}.png`) });
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no horizontal overflow");
    console.log(`PASS ${width}: CC0 rig, movement, chase/eye/portrait views and no overflow`);
    await page.close();
  }

  const desk = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const response = await desk.goto(new URL("/room/", origin).href, { waitUntil: "domcontentloaded" });
  assert.ok(response?.ok(), "the original Room 07 launcher is still live");
  await desk.waitForURL("**/penthouse/?room=studio");
  const { studio, archive, room, position } = await enterRoom07(desk);
  assert.doesNotMatch(await room.innerText(), /street/i);
  await room.locator('[data-control="cartridges"]').click();
  await room.getByRole("dialog", { name: /cartridge in the hand/ }).waitFor();
  await room.getByRole("button", { name: "Turn right" }).click();
  assert.ok(Number(await room.getAttribute("data-angle")) > 0);
  await room.getByRole("button", { name: "Put it back" }).click();
  await room.locator('[data-control="console"]').click();
  const pc = room.getByRole("dialog", { name: "The room's PC" });
  await pc.getByRole("button", { name: /block stack/i }).click();
  await pc.getByRole("button", { name: "Start" }).click();
  await pc.locator('[data-status="playing"]').waitFor();
  await pc.getByRole("button", { name: "Drop" }).click();
  await pc.getByRole("button", { name: "Pause" }).click();
  await pc.locator('[data-status="paused"]').waitFor();
  await pc.getByRole("button", { name: "Back to the room" }).click();
  await archive.getByRole("button", { name: "Return to penthouse" }).click();
  await archive.waitFor({ state: "detached" });
  const returned = await floorPosition(studio);
  assert.deepEqual(returned, position);
  console.log("PASS original Room 07, cartridge, Block Stack, studio x/z before and after", position, returned);
} finally {
  await browser.close();
}
