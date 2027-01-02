// R-465: call the lift, cross the lobby, stand on the street, come home to the
// same spot. The guide's answer goes along to the street, but the lift's own cue
// wins in the lift. Real keys and touch; no state is injected.
// Usage: node scripts/kanda-street-browser.mjs <origin> [mobile|landscape|map|desktop] [shot-prefix]
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { floorPosition } from "./lib/open-world.mjs";
import { stickPoint } from "./lib/touch-stick.mjs";

const [origin = "http://127.0.0.1:3001", only, shots] = process.argv.slice(2), timeout = 90000;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

const PHONES = { mobile: { width: 390, height: 844 }, landscape: { width: 844, height: 390 } };

/** Every control and line of text: whole, on screen, clear of the others, and on top where it is pressed. */
const layoutFaults = (street) => street.evaluate((el) => {
  const text = el.querySelector("footer [role=status]"), range = document.createRange(); range.selectNodeContents(text);
  const buttons = [...el.querySelectorAll("button")], parts = [...buttons.map((b) => [b.innerText.trim(), b]), ["stick", el.querySelector("[data-stick]")], ["subtitle", range], ["place", el.querySelector("strong").parentElement]];
  if (el.dataset.ready === "ready") parts.push(["map", el.querySelector("svg")]);
  const boxes = parts.map(([name, part]) => [name, part.getBoundingClientRect()]), faults = [];
  boxes.forEach(([name, a], i) => {
    if (!a.width || !a.height || a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) faults.push(`${name} is off screen`);
    for (const [other, b] of boxes.slice(i + 1)) if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) faults.push(`${name} overlaps ${other}`);
  });
  for (const part of [...buttons, el.querySelector("[data-stick]"), text]) {
    const b = part.getBoundingClientRect(), top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    if (!part.contains(top)) faults.push(`${part.innerText || "stick"} is covered by ${top?.outerHTML.slice(0, 60)}`);
  }
  if (text.scrollWidth > text.clientWidth + 1 || text.scrollHeight > text.clientHeight + 1) faults.push("subtitle is cut off");
  return faults;
});

async function run(name) {
  const mobile = name in PHONES;
  const page = await browser.newPage({ viewport: PHONES[name] || { width: 1440, height: 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: shots ? 2 : 1 });
  page.setDefaultTimeout(timeout);
  const errors = []; page.on("pageerror", (e) => errors.push(e.message));
  try {
    assert.ok((await page.goto(origin + "/penthouse/", { waitUntil: "domcontentloaded" }))?.ok());
    const scene = page.locator('[data-engine="avante-room-step"]');
    await scene.and(page.locator('[data-ready="ready"][data-avatar="ready"]')).waitFor();
    const yaw = () => scene.locator('svg[aria-label="Floor plan"] path').evaluate((el) => +/rotate\(([-\d.e]+)/.exec(el.getAttribute("transform"))[1]);
    const place = async () => { const { x, z } = await floorPosition(scene); return { x, z, yaw: await yaw() }; };
    const cdp = mobile ? await page.context().newCDPSession(page) : null;
    const hold = async (root, direction, key, until, arg) => {
      if (mobile) await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...await stickPoint(root, direction), id: 1 }] }); else await page.keyboard.down(key);
      try { await page.waitForFunction(until, arg, { timeout: 45000 }).catch(async () => assert.fail(`walking ${direction} got stuck: ${await root.evaluate((el) => JSON.stringify([el.dataset, el.querySelector("[data-stick]").dataset.active, el.querySelector("[data-stick] b").style.transform, el.querySelector('svg circle').cx.baseVal.value, el.querySelector('svg circle').cy.baseVal.value]))}`)); } finally { if (mobile) await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); else await page.keyboard.up(key); }
    };
    const press = (button) => mobile ? button.tap() : button.click();
    const seen = (want) => scene.getByRole("button", { name: want });

    // Clear the bench, then cross the foyer to the lift.
    if (!mobile) await scene.locator("canvas").first().focus();
    await hold(scene, "up", "w", () => Number(document.querySelector('svg[aria-label="Floor plan"] circle').cy.baseVal.value) / 10 - 8 < 5.7);
    // A slow machine can stop late, past the lift's reach. Step back, as a player would.
    if ((await floorPosition(scene)).z < 4.9) await hold(scene, "down", "s", () => Number(document.querySelector('svg[aria-label="Floor plan"] circle').cy.baseVal.value) / 10 - 8 > 4.9);
    await hold(scene, "left", "a", () => document.querySelector('[data-engine="avante-room-step"]').dataset.target === "Call elevator");
    const before = await place();
    await press(seen(/Call elevator/));

    const street = page.getByRole("dialog", { name: "Seoul street" }), at = (attr, want) => page.waitForFunction(([a, w]) => document.querySelector('dialog[aria-label="Seoul street"]')?.dataset[a] === w, [attr, want], { timeout });
    await street.and(page.locator('[data-ready="ready"]')).waitFor();
    if (name === "map") { await street.locator("canvas").evaluate((el) => el.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()); await at("ready", "map");
      // A lost canvas paints white with a broken-picture mark. The map stands in for it, so it must not show.
      assert.equal(await street.locator("canvas").evaluate((el) => getComputedStyle(el).opacity), "0", "the dead 3D picture is hidden behind the map"); }
    await street.evaluate((el) => {
      window.__placeTransitions = [];
      let last = el.dataset.place;
      new MutationObserver(() => {
        if (el.dataset.place === last) return;
        last = el.dataset.place;
        window.__placeTransitions.push({ place: last, lift: el.dataset.lift, z: Number(el.dataset.z) });
      }).observe(el, { attributes: true, attributeFilter: ["data-place"] });
    });
    // Hold run from inside the car: the lobby threshold must stay shut until the lift is open.
    if (mobile) await press(street.getByRole("button", { name: "Jog" }));
    const runDown = async () => {
      if (mobile) await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...await stickPoint(street, "up"), id: 1 }] });
      else { await page.keyboard.down("Shift"); await page.keyboard.down("w"); }
    };
    const runUp = async () => {
      if (mobile) { await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await press(street.getByRole("button", { name: "Jog" })); }
      else { await page.keyboard.up("w"); await page.keyboard.up("Shift"); }
    };
    await runDown();
    try { await at("lift", "open"); } finally { await runUp(); }
    if (shots) await page.screenshot({ path: `${shots}-${name}-lift.png` });
    const says = () => street.locator("footer [role=status]").innerText(), answer = /[가-힣].*미터 · .+ m on foot/;
    const clear = async (where) => { const faults = await layoutFaults(street); assert.equal(faults.length, 0, `${where}: ${faults.join("; ")}`); };
    await clear("lift");
    const pos = (axis) => street.evaluate((el, a) => Number(el.dataset[a]), axis);
    const past = (z) => [([a, b]) => { const v = Number(document.querySelector('dialog[aria-label="Seoul street"]').dataset.z); return a < 0 ? v < b : v > b; }, z];
    if (!mobile) await street.locator("canvas").focus();
    // Walk up to the guide; jog only once past it.
    await hold(street, "up", "w", () => [...document.querySelectorAll('dialog[aria-label="Seoul street"] button')].some((b) => b.innerText.includes("Ask the way")));
    const first = await street.evaluate(() => window.__placeTransitions[0]);
    assert.ok(first, "the lobby threshold fires once on the way out");
    assert.deepEqual([first.place, first.lift], ["lobby", "open"], "the lobby threshold opens only after the lift is open");
    // The guide answers, in Korean with English after it.
    await press(street.getByRole("button", { name: /Ask the way/ })); await page.waitForFunction(() => /미터 · .* m on foot/.test(document.querySelector('dialog[aria-label="Seoul street"] footer')?.innerText || ""), null, { timeout });
    const told = await says(); await clear("guide");
    if (shots) await page.screenshot({ path: `${shots}-${name}-lobby.png` });
    await press(street.getByRole("button", { name: "Jog" })); if (!mobile) await street.locator("canvas").focus();
    await hold(street, "up", "w", ...past([1, 188])); await at("place", "street");
    assert.equal(await street.getByRole("button", { name: /Ride|Ask/ }).count(), 0, "no prompts for closed shops");
    assert.match(told, answer); assert.equal(await says(), told, "the guide's answer is still there to follow on the street"); await clear("street");
    if (name !== "map") {
      // A right position over an empty picture is still a broken street.
      const png = (await street.locator("canvas").screenshot({ scale: "css" })).toString("base64"), look = await street.evaluate((el) => el.dataset.pitch);
      const shades = await page.evaluate(async (data) => {
        const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob()), c = new OffscreenCanvas(bitmap.width, bitmap.height), g = c.getContext("2d"); g.drawImage(bitmap, 0, 0);
        const { data: px } = g.getImageData(Math.round(bitmap.width * 0.4), Math.round(bitmap.height * 0.25), Math.round(bitmap.width * 0.25), Math.round(bitmap.height * 0.55)), found = new Set();
        for (let i = 0; i < px.length; i += 4) found.add(`${px[i] >> 3},${px[i + 1] >> 3},${px[i + 2] >> 3}`);
        return found.size;
      }, png);
      assert.ok(shades > 40, `the street is drawn (${shades} shades, pitch ${look})`);
    }
    const calls = await street.locator("canvas").evaluate((el) => `${el.dataset.calls} draw calls, ${el.dataset.triangles} triangles`);
    if (shots) await page.screenshot({ path: `${shots}-${name}-street.png` });
    if (name === "desktop") {
      await street.locator("canvas").focus();
      await hold(street, "up", "w", () => Number(document.querySelector('dialog[aria-label="Seoul street"]').dataset.z) > 210.2);
      await hold(street, "left", "a", () => Number(document.querySelector('dialog[aria-label="Seoul street"]').dataset.x) > 173.6);
      await hold(street, "up", "w", () => Number(document.querySelector('dialog[aria-label="Seoul street"]').dataset.z) > 212.5);
      await press(street.getByRole("button", { name: /순환|Loop/ }));
      await at("destination", "loop");
      await page.waitForFunction(() => (document.querySelector('dialog[aria-label="Seoul street"] svg polyline')?.getAttribute("points") || "").trim().split(/\s+/).length >= 9, null, { timeout });
      assert.equal(await street.getByRole("button", { name: /순환|Loop/ }).count(), 1, "the kiosk offers the existing loop");
      if (shots) await page.screenshot({ path: `${shots}-${name}-loop.png` });
      await press(street.getByRole("button", { name: /광장|Plaza/ }));
      await at("destination", "plaza");
      await page.waitForFunction(() => (document.querySelector('dialog[aria-label="Seoul street"] svg polyline')?.getAttribute("points") || "").trim().split(/\s+/).length >= 10, null, { timeout });
      assert.equal(await street.getByRole("button", { name: /광장|Plaza/ }).count(), 1, "the kiosk offers the tower plaza loop");
      if (shots) await page.screenshot({ path: `${shots}-${name}-plaza.png` });
      await street.locator("canvas").focus();
      await hold(street, "down", "s", () => Number(document.querySelector('dialog[aria-label="Seoul street"]').dataset.z) < 210.6);
      await hold(street, "right", "d", () => Number(document.querySelector('dialog[aria-label="Seoul street"]').dataset.x) < 160.5);
    }
    await hold(street, "down", "s", ...past([-1, 169.4])); await at("place", "lift");
    const crossings = await street.evaluate(() => window.__placeTransitions);
    assert.deepEqual(crossings.map(({ place: next }) => next), ["lobby", "street", "lobby", "lift"], "each threshold fires once per transition");
    assert.ok(crossings.every(({ lift }) => lift === "open"), "crossings happen only with the lift open");
    // Back in the lift, the way home is the cue: the old answer must not hide it.
    const ride = street.getByRole("button", { name: /Ride up home/ }); await ride.waitFor();
    if (shots) await page.screenshot({ path: `${shots}-${name}-return.png` });
    const cue = await says();
    assert.match(cue, /ride back up/, `the lift says how to get home, not "${cue}"`); assert.doesNotMatch(cue, answer); await clear("return lift");
    const cab = { x: await pos("x"), z: await pos("z") };
    await press(ride);
    await street.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement?.tagName === "CANVAS", null, { timeout: 5000 }).catch(() => assert.fail("focus returns to the penthouse view"));
    assert.deepEqual(await place(), before, "same x, z and view at home"); assert.deepEqual(await place(), before, "and nothing drifts");
    // Again, leaving by Escape or the button from the lift.
    await press(seen(/Call elevator/)); await street.waitFor();
    if (mobile) await press(street.getByRole("button", { name: "Return to Skyhouse" })); else await page.keyboard.press("Escape");
    await street.waitFor({ state: "detached" }); assert.deepEqual(await place(), before, "the early way home is exact too");
    assert.deepEqual(errors, []);
    console.log("PASS", name, "lift, lobby, guide, street and exact return", JSON.stringify({ before, cab }), calls);
  } finally { await page.close(); }
}

try {
  const failed = [];
  for (const name of only ? [only] : ["mobile", "landscape", "map", "desktop"]) await run(name).catch((e) => { failed.push(name); console.error("FAIL", name, e.message.split("\n")[0], /browser\.mjs:\d+/.exec(e.stack)?.[0]); });
  assert.deepEqual(failed, [], "R-465 street checks failed");
} finally { await browser.close(); }
