// R-464: the Room 03 archive owns the keyboard while it is open and hands the
// penthouse back exactly. Real keys, mouse and touch; no state is injected.
// Usage: node scripts/kanda-archive-browser.mjs <origin> [desktop|mobile|map]
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { floorPosition } from "./lib/open-world.mjs";
import { stickPoint } from "./lib/touch-stick.mjs";

const [origin = "http://127.0.0.1:3001", only] = process.argv.slice(2);
const timeout = 60000;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function run(name) {
  const mobile = name === "mobile";
  const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: mobile, hasTouch: mobile });
  page.setDefaultTimeout(timeout);
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  try {
    assert.ok((await page.goto(origin + "/penthouse/?room=studio", { waitUntil: "domcontentloaded" }))?.ok());
    const scene = page.locator('[data-engine="avante-room-step"][data-zone="studio"]');
    await scene.and(page.locator('[data-ready="ready"][data-avatar="ready"]')).waitFor();
    const view = scene.locator("canvas").first();
    if (name === "map") {
      await view.evaluate((el) => el.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
      await scene.and(page.locator('[data-ready="map"]')).waitFor();
    }
    const yaw = () => scene.locator('svg[aria-label="Floor plan"] path').evaluate((el) => +/rotate\(([-\d.e]+)/.exec(el.getAttribute("transform"))[1]);
    const place = async () => { const { x, z } = await floorPosition(scene); return { x, z, yaw: await yaw() }; };
    const target = (label) => page.waitForFunction((t) => document.querySelector('[data-engine="avante-room-step"]').dataset.target === t, label, { timeout });

    // Walk to the shelf with the view's own controls.
    if (mobile) {
      const cdp = await page.context().newCDPSession(page), touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", [{ ...await stickPoint(scene, "up"), id: 1 }]); await target("Enter Room 03"); await touch("touchEnd", []);
    } else {
      await view.focus(); await page.keyboard.down("w"); await target("Enter Room 03"); await page.keyboard.up("w");
    }

    const archive = scene.getByRole("dialog", { name: "Room 03 studio", exact: true }), room = archive.locator('[data-room="room07"]');
    const mode = (want) => page.waitForFunction((m) => document.querySelector('[data-room="room07"]')?.dataset.mode === m, want, { timeout: 5000 }).catch(() => assert.fail(`the room should be in ${want} mode`));
    const inside = () => archive.evaluate((el) => el.contains(document.activeElement));
    const box = await view.boundingBox(), look = { x: box.x + box.width * .5, y: box.y + box.height * .4 };
    const before = await place();
    if (name === "desktop") {
      // Open with W and a look drag both held. Neither may leak into the penthouse.
      await page.mouse.move(look.x, look.y); await page.mouse.down();
      await page.keyboard.press("e"); await archive.waitFor();
      await page.keyboard.down("w");
      await page.mouse.move(look.x + 160, look.y, { steps: 6 });
    } else if (mobile) await scene.getByRole("button", { name: /Enter Room 03/ }).tap();
    else await page.keyboard.press("e");
    await room.and(page.locator('[data-ready="true"]')).waitFor();
    if (name === "desktop") { await page.keyboard.up("w"); await page.mouse.up(); }

    await page.waitForFunction(() => document.querySelector('[data-room="room07"]').contains(document.activeElement), null, { timeout: 5000 }).catch(() => assert.fail("focus should start in the room"));
    // Nothing of the penthouse behind it may take focus, either way round.
    const stray = () => page.evaluate(() => { const a = document.activeElement, home = document.querySelector('[data-engine="avante-room-step"]'); return home.contains(a) && !a.closest('[role="dialog"]') ? a.getAttribute("aria-label") || a.textContent || a.tagName : null; });
    for (const key of ["Tab", "Shift+Tab"]) for (let i = 0; i < 24; i++) { await page.keyboard.press(key); assert.equal(await stray(), null, `${key} reached the penthouse behind the archive`); }
    // Playwright's roles ignore inert, so read the browser's own accessibility tree.
    const ax = await page.context().newCDPSession(page), { nodes } = await ax.send("Accessibility.getFullAXTree"), names = nodes.filter((n) => !n.ignored).map((n) => n.name?.value || "");
    assert.ok(names.some((n) => n.includes("Return to penthouse")), "the archive is exposed"); assert.ok(!names.some((n) => n.startsWith("View:")), "the penthouse controls are hidden from assistive technology");

    // Escape closes only what is on top, whichever way it was opened or closed.
    await room.locator('[data-control="books"]').focus();
    await page.keyboard.press("Enter"); await mode("book");
    await page.keyboard.press("ArrowRight"); await page.waitForFunction(() => document.querySelector('[data-room="room07"]').dataset.spread === "1");
    await page.keyboard.press("Escape"); await mode("room"); assert.ok(await inside(), "focus stays in the room after the book");
    await room.locator('[data-control="cartridges"]').click(); await mode("cart");
    await room.getByRole("button", { name: "Put it back" }).click(); await mode("room");
    await page.keyboard.press("b"); await mode("book");
    await page.keyboard.press("Escape"); await mode("room");
    await page.keyboard.press("m"); await mode("console");
    const pc = room.getByRole("dialog", { name: "The room's PC" }), playing = (status) => pc.locator(`[data-status="${status}"]`).waitFor({ timeout: 5000 }).catch(() => assert.fail(`the game should be ${status}`));
    await pc.getByRole("button", { name: /block stack/i }).click(); await pc.getByRole("button", { name: "Start" }).click(); await playing("playing");
    await page.keyboard.press("d"); await playing("playing"); await mode("console");
    await page.keyboard.press("Escape"); await playing("paused"); await mode("console");
    await page.keyboard.press("Escape"); await pc.getByRole("button", { name: /block stack/i }).waitFor({ timeout: 5000 });
    await page.keyboard.press("Escape"); await mode("room"); assert.ok(await inside(), "focus stays in the room after the PC");
    assert.ok(await archive.isVisible(), "Escape under an open item keeps the archive");

    // Nothing left on top: Escape, or the button by touch, goes home.
    if (mobile) await archive.getByRole("button", { name: "← Return to penthouse" }).tap(); else await page.keyboard.press("Escape");
    await archive.waitFor({ state: "detached", timeout: 5000 });
    await page.waitForFunction(() => document.activeElement?.tagName === "CANVAS" && !document.activeElement.closest('[role="dialog"]'), null, { timeout: 5000 }).catch(() => assert.fail("focus returns to the walkable view"));
    assert.deepEqual(await place(), before, "same x, z and view on return");
    assert.deepEqual(await place(), before, "no ghost movement after return");
    await page.keyboard.down("s"); await page.waitForFunction(({ x, z }) => { const c = document.querySelector('svg[aria-label="Floor plan"] circle'); return Math.hypot(c.cx.baseVal.value / 10 - 9 - x, c.cy.baseVal.value / 10 - 8 - z) > .15; }, before, { timeout }); await page.keyboard.up("s");
    assert.deepEqual(errors, []);
    console.log("PASS", name, "archive focus, inert penthouse, Escape order, exact return", JSON.stringify(before));
  } finally { await page.close(); }
}

try {
  const names = only ? [only] : ["mobile", "map", "desktop"], failed = [];
  for (const name of names) await run(name).catch((e) => { failed.push(name); console.error("FAIL", name, e.message.split("\n")[0], /browser\.mjs:\d+/.exec(e.stack)?.[0]); });
  assert.deepEqual(failed, [], "R-464 archive checks failed");
} finally { await browser.close(); }
