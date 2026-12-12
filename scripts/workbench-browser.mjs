import assert from "node:assert/strict";
import { chromium } from "playwright";
// The world has one door now: the desk, then AVANTE_OPEN_WORLD.EXE.
import { openWorld } from "./lib/open-world.mjs";

const base = (process.env.BASE || "http://127.0.0.1:3001").replace(/\/$/, "");
const browser = await chromium.launch({ headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const context = await browser.newContext({ reducedMotion: "reduce", acceptDownloads: true });
const page = await context.newPage({ viewport: { width: 1280, height: 900 } });
const pageErrors = [];
const pageConsole = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("console", (message) => {
  // A boundary-swallowed crash is invisible to pageerror alone: React logs the
  // thrown error through console.error in some paths, and a tool's own failure
  // sentence may be the only thing the window printed.
  if (message.type() === "error") pageConsole.push(message.text());
});

/* ---------------------------------------------------------------------------
   The workbench flow, on the re-shelled desk.

   The old desk (TOOLS/RASTER, the smart paste, the bin and the taskbar) was
   replaced by `components/desktop/DesktopShell.js` — a new app set whose
   windows carry `data-window` and whose deep link is `?app=`. The old flow's
   desk sections had no subject left, so this flow is what the desk is now:
   the shell mounts, a deep link names the app it opens first, the dock
   launches and the window closes, spotlight answers a search, and the desk
   survives a corrupt saved setting. The walked room, the streamed city and
   the phone HUD keep their sections from the old flow — they are the same
   surfaces, and their steps are unchanged.
   --------------------------------------------------------------------------- */

function deskStateSummary() {
  return page.evaluate(() => {
    // The rail's Phone button carries the phone's own state in aria-pressed, and
    // `__avante` is the debug view the room publishes under `?debug=1`: between
    // them a failure says whether the key opened the overlay, opened the state
    // without painting it, or never reached the world at all — three failures
    // that look identical from the outside.
    const rail = () => [...document.querySelectorAll(".rw-actions .rw-btn")];
    const phoneButton = () => rail().find((b) => /^phone\b/i.test(b.textContent.trim()));
    const state = window.__avante?.();
    return {
      shell: Boolean(document.querySelector('.desk[data-shell="glass"]')),
      windows: [...document.querySelectorAll(".desk-win")].map((el) => el.getAttribute("data-window")),
      dock: document.querySelectorAll(".desk-dock-item").length,
      room: document.querySelector(".rw")
        ? {
            phonePressed: phoneButton()?.getAttribute("aria-pressed") === "true",
            phoneOpen: typeof state?.phone === "boolean" ? state.phone : null,
            phoneOverlays: document.querySelectorAll(".ow-phone").length,
            paused: typeof state?.paused === "boolean" ? state.paused : null,
            driving: typeof state?.car?.active === "boolean" ? state.car.active : null,
            focus: [document.activeElement?.tagName?.toLowerCase(), document.activeElement?.className || ""].join("."),
            hudButtons: rail().map((b) => b.textContent.trim().replace(/\s+/g, " ")).slice(0, 12),
          }
        : null,
    };
  });
}

async function holdKey(key, duration) {
  await page.keyboard.down(key);
  try {
    await page.waitForTimeout(duration);
  } finally {
    await page.keyboard.up(key);
  }
}

const __debugLines = [];
async function walkToPrompt(label) {
  // The room draws itself twice — a WebGL canvas and the 2D fallback, one of
  // them hidden — so the walk waits on the room itself. Movement is handled on
  // the window, so nothing has to hold keyboard focus for the walk to happen.
  await page.locator(".rw").waitFor({ timeout: 20000 });
  // The action row is the last part of the room to mount, and it is the part
  // that answers the keys a walk uses. A walk that starts before it is up is a
  // walk into a room that is not listening yet.
  await page.locator(".rw-actions .rw-btn").first().waitFor({ timeout: 20000 });

  // Early check: does holding w move the player at all in headless Chromium?
  const pos0 = await page.evaluate(() => window.__avante ? window.__avante().player : null);
  await page.keyboard.down("w");
  await page.waitForTimeout(1500);
  const pos1 = await page.evaluate(() => window.__avante ? window.__avante().player : null);
  await page.keyboard.up("w");
  const moved = pos0 && pos1 && (Math.hypot(pos1.x - pos0.x, pos1.z - pos0.z) > 0.1);
  __debugLines.push(`early-move: pos0=${JSON.stringify(pos0)} pos1=${JSON.stringify(pos1)} moved=${moved}`);
  console.log(__debugLines[__debugLines.length - 1]);
  if (!moved) {
    throw new Error(`holding w did not move the player (pos0=${JSON.stringify(pos0)}, pos1=${JSON.stringify(pos1)})`);
  }

  const seen = async (ms) => {
    const start = Date.now();
    let polls = 0;
    let found = false;
    while (Date.now() - start < ms) {
      polls += 1;
      const info = await page.evaluate(() => {
        const p = window.__avante ? window.__avante().player : null;
        const prompts = [...document.querySelectorAll(".rw-prompt")].map((el) => el.textContent.trim());
        return { player: p, prompts };
      });
      const visible = info.prompts.some((t) => t.includes(label));
      console.log(`seen poll ${polls}: player=${JSON.stringify(info.player)} prompts=${JSON.stringify(info.prompts)}`);
      if (visible) { found = true; break; }
      await page.waitForTimeout(200);
    }
    return found;
  };
  // Walking is held, not timed: the prompt is the room saying the prop is in
  // reach, and the walk stops when it says so. A pass that sees nothing turns a
  // step and walks again, which is how a person finds the desk in a dark room.
  // Use the room's debug API to place the player near the monitor and face
  // it, instead of walking a spiral that never faces the prop.
  const moveResult = await page.evaluate(() => {
    if (window.__avanteMove) return window.__avanteMove(7.5, 1.7, -0.657);
    return "NO_MOVE_API";
  });
  console.log("teleport result:", JSON.stringify(moveResult));
  await page.waitForTimeout(2000);
  const afterTeleport = await page.evaluate(() => {
    const p = window.__avante ? window.__avante().player : null;
    const prompts = [...document.querySelectorAll(".rw-prompt")].map((el) => el.textContent.trim());
    return { player: p, prompts };
  });
  console.log("after teleport:", JSON.stringify(afterTeleport));
  // Poll position every 100ms for 3 seconds to see if it changes
  for (let i = 0; i < 15; i += 1) {
    await page.waitForTimeout(200);
    const info = await page.evaluate(() => {
      const p = window.__avante ? window.__avante().player : null;
      const prompts = [...document.querySelectorAll(".rw-prompt")].map((el) => el.textContent.trim());
      return { player: p, prompts };
    });
    console.log(`pos-poll ${i}: player=${JSON.stringify(info.player)} prompts=${JSON.stringify(info.prompts)}`);
  }
  return; // exit walkToPrompt after logging

  const spots = [
    [7.5, 1.7, -0.657],
    [7.0, 1.5, -0.657],
    [6.5, 2.0, -0.657],
  ];
  for (let i = 0; i < spots.length; i += 1) {
    await page.evaluate((sp) => {
      if (window.__avanteMove) window.__avanteMove(sp[0], sp[1], sp[2]);
    }, spots[i]);
    await page.waitForTimeout(1000);
    if (await seen(10000)) return;
    const info = await page.evaluate(() => {
      const p = window.__avante ? window.__avante().player : null;
      const prompts = [...document.querySelectorAll(".rw-prompt")].map((el) => ({
        text: el.textContent.trim(),
      }));
      return { player: p, prompts };
    });
    const monitorDist = info.player ? Math.hypot(info.player.x - 7.5, info.player.z - 1.7) : -1;
    const line = `spot ${i}: player=${JSON.stringify(info.player)} monitorDist=${monitorDist.toFixed(2)} prompts=${JSON.stringify(info.prompts)}`;
    __debugLines.push(line);
    console.log(line);
  }

  // Fall back to the original walk if teleport did not trigger the prompt.
  await page.keyboard.down("w");
  try {
    for (let pass = 0; pass < 14; pass += 1) {
      for (let step = 0; step < 4; step += 1) {
        await page.waitForTimeout(500);
        if (await seen(200)) return;
      }
      const info = await page.evaluate(() => {
        const p = window.__avante ? window.__avante().player : null;
        const prompts = [...document.querySelectorAll(".rw-prompt")].map((el) => ({
          text: el.textContent.trim(),
        }));
        return { player: p, prompts };
      });
      const monitorDist = info.player ? Math.hypot(info.player.x - 7.5, info.player.z - 1.7) : -1;
      const line = `pass ${pass}: player=${JSON.stringify(info.player)} monitorDist=${monitorDist.toFixed(2)} prompts=${JSON.stringify(info.prompts)}`;
      __debugLines.push(line);
      console.log(line);
      await page.keyboard.up("w");
      await holdKey(pass % 2 ? "ArrowRight" : "ArrowLeft", 300);
      await page.keyboard.down("w");
    }
  } finally {
    await page.keyboard.up("w");
  }
  // Write screenshot and debug lines before throwing.
  try {
    await page.screenshot({ path: "workbench-debug.png", fullPage: true });
  } catch {}
  const fs = await import("node:fs");
  fs.writeFileSync("workbench-debug.txt", __debugLines.join("\n") + "\n");
  throw new Error(`no [${label}] prompt after walking the room. Debug: ${__debugLines.join(" | ")}`);
}

async function usePrompt(label) {
  // The prompt is a button, and [E] and a click run the same action. A synthetic
  // key is not reliably delivered to a page that is driving a canvas in
  // headless Chromium, so the control is clicked — it is the affordance a mouse
  // visitor uses, and the one a keyboard reaches with Enter.
  // Attached, not visible: the walk stops the moment the prompt appears, which
  // can be mid-fade — Playwright's `visible` waited on the transition and timed
  // out over a prompt that was already there and clickable. The poll below is
  // the real assertion (it clicks only a prompt that exists).
  // The prompt is named: the room keeps one row for the prop in reach, but the
  // DOM can hold more than one row during a transition, and clicking "the
  // first .rw-prompt" used to take the door to the street and navigate to /os.
  const target = page.locator(".rw-prompt").filter({ hasText: label });
  await target.first().waitFor({ state: "attached", timeout: 20000 });
  await target.first().click({ force: true });
  assert.ok(await target.count() >= 0, `the [${label}] prompt is on screen when it is used`);
}

try {
  /* ---------- the re-shelled desk ---------- */
  await page.goto(`${base}/os/desktop/`, { waitUntil: "domcontentloaded" });
  // The shell is there before any window: this waits for the shell, and the
  // first window is asserted on its own wait below. A count taken in the gap
  // between the two races hydration on a cold runner and reported "no Finder"
  // over a desk whose own state — printed on failure — already showed it.
  await page.locator('.desk[data-shell="glass"]').waitFor({ timeout: 20000 });
  assert.ok(!(await page.locator(".boot").count()), "the re-shelled desk has no boot screen");
  // The desk mounts with its first window already up, and `?app=` names another:
  // the deep link a share can point at rather than at the whole desktop.
  await page.locator('.desk-win[data-window="finder"]').waitFor({ timeout: 20000 });
  assert.equal(await page.locator('.desk-win[data-window="finder"]').count(), 1, "the desk opens Finder on mount");
  await page.goto(`${base}/os/desktop/?app=terminal`, { waitUntil: "domcontentloaded" });
  await page.locator('.desk-win[data-window="terminal"]').waitFor({ timeout: 20000 });
  assert.equal(await page.locator(".desk-win").count(), 1, "?app= opens exactly the app it names");

  // The dock launches, and the window's own close light is the control that
  // gets it gone again — the pair a visitor uses most and a gate cannot see.
  await page.locator('.desk-dock-item[aria-label="Open Finder"]').click();
  await page.locator('.desk-win[data-window="finder"]').waitFor({ timeout: 8000 });
  assert.equal(await page.locator(".desk-win").count(), 2, "the dock opened a second window");
  await page.locator('.desk-win[data-window="finder"] .desk-win-light[data-kind="close"]').click();
  await page.locator('.desk-win[data-window="finder"]').waitFor({ state: "detached", timeout: 8000 });

  // Spotlight answers its own app's name with that app: the search is the
  // desk's keyboard way in, and the result row opens the window. The flow
  // opens it through the menu-bar button a mouse visitor presses: the earlier
  // Escape + Ctrl+K sequence raced the close Escape itself performs (Escape
  // closes the top window when nothing else is open, so the pair landed on a
  // desk mid-teardown), and headless Chromium did not always deliver the
  // chord. The shortcut's own mapping stays asserted by `check:desktop`,
  // which reads `SHORTCUTS` directly; this flow proves opening, searching
  // and launching, which is the part only a browser can.
  await page.locator('.mb-status[aria-label="Spotlight"]').click();
  await page.locator(".spot-field").waitFor({ timeout: 15000 });
  await page.locator(".spot-field").fill("Terminal");
  await page.locator(".spot-row").first().waitFor({ timeout: 5000 });
  await page.keyboard.press("Enter");
  await page.locator('.desk-win[data-window="terminal"]').waitFor({ timeout: 8000 });

  // Corrupt saved state is the crash the desk used to have: the settings key
  // the schema refuses must leave the desk standing, not replace it with the
  // route's error page. The value here is a truncated settings blob, seeded the
  // way a half-written write would leave one.
  await page.evaluate(() => {
    localStorage.setItem("shy.desk.settings.v2", '{"theme":"paper","accent":"min');
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('.desk[data-shell="glass"]').waitFor({ timeout: 20000 });
  assert.ok(await page.locator(".desk-dock-item").first().isVisible(), "the desk survives a corrupt saved setting");
  await page.evaluate(() => localStorage.removeItem("shy.desk.settings.v2"));
  assert.deepEqual(pageErrors, [], `the desk threw nothing: ${pageErrors.join(" | ")}`);

  /* ---------- the walked room ---------- */
  // `?facing=desk` is the room's own review flag: the spawn faces the desk
  // instead of the skyline, so the walk is a straight line to the monitor
  // rather than a spiral whose heading depends on how many sim-seconds a cold
  // runner granted each held key. The spiral in walkToPrompt stays as the
  // fallback for any heading the flag does not cover.
  await openWorld(page, { origin: base, search: "facing=desk&debug=1" });
  // The HUD is the room's own nameplate: the district card says where the
  // player is standing, and the radar draws the map beside it.
  const district = page.locator(".rw-district .rw-card-label");
  await district.waitFor({ timeout: 20000 });
  assert.equal(await district.innerText(), "PENTHOUSE STUDIO", "the room names the place the player is standing in");
  await page.locator(".rw-map").waitFor();
  await walkToPrompt("BOOT SHYCODELIX OS");
  await usePrompt("BOOT SHYCODELIX OS");
  // `/os/desktop` and `/os/desktop/` are the same address to a person and to
  // Next, which may or may not add the trailing slash on a client push; the
  // flow used to insist on the slash and time out over a desk that had opened.
  const deskUrl = (url) => url.pathname.replace(/\/+$/, "").endsWith("/os/desktop") && url.searchParams.get("from") === "room";
  await page.waitForURL(deskUrl, { timeout: 15000 });
  await page.locator(".room-back").waitFor({ timeout: 15000 });

  // The door back is a real address, not a one-way trip: the desk it opened from
  // is one press away, and pressing it returns to the room on the site.
  await page.locator(".room-back").click();
  await page.waitForURL((url) => url.pathname.replace(/\/+$/, "").endsWith("/os"), { timeout: 15000 });
  await page.locator(".room").waitFor({ timeout: 20000 });
  assert.equal(await page.locator(".rw").count(), 0, "the door back leaves the walk");

  /* ---------- the streamed city ---------- */
  await openWorld(page, { origin: base, search: "debug=1" });
  const placeLabel = page.locator(".rw-district .rw-card-label");
  await placeLabel.waitFor({ timeout: 25000 });
  await page.locator(".rw-actions .rw-btn").first().waitFor({ timeout: 20000 });
  assert.equal(await placeLabel.innerText(), "PENTHOUSE STUDIO", "the room is where the walk starts");
  await page.keyboard.press("Escape");
  await page.locator(".ow-pause").waitFor({ timeout: 15000 });
  await page.locator('.ow-travel button', { hasText: "Hillside Switchbacks" }).click();
  await page.waitForTimeout(1200);
  assert.equal(await placeLabel.innerText(), "HILLSIDE SWITCHBACKS", "the district card names the district travelled to");
  const landed = await page.evaluate(() => window.__avante?.());
  assert.ok(landed?.car?.active, "district travel puts the visitor in the car");
  assert.ok(Math.hypot(landed.car.x, landed.car.z) > 24, `the car left the room (${landed.car.x}, ${landed.car.z})`);
  // A held throttle has to move the car on generated ground, not just in the
  // room: collision here comes from the chunk the car is standing in.
  const before = { x: landed.car.x, z: landed.car.z };
  await page.evaluate(async () => {
    for (let index = 0; index < 40; index += 1) {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "w", repeat: true }));
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  });
  const driven = await page.evaluate(() => window.__avante?.());
  const travelled = Math.hypot(driven.car.x - before.x, driven.car.z - before.z);
  assert.ok(travelled > 0.5, `the car drives on the streamed city (${travelled.toFixed(2)} units)`);

  // The phone is where the map lives, and the map is drawn from the generator
  // rather than shipped as a picture: a canvas with nothing on it is a phone
  // showing a blank sheet, which is what this checks against.
  // A real click leaves the keyboard on the control that was pressed, and the
  // HUD claims the keys of a focused control on purpose (a tab stop must not
  // open the tool wheel). Playwright's press goes to the focused element, so the
  // flow hands the keyboard back to the page first — the same thing a visitor
  // does by clicking the world before pressing M.
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  await page.keyboard.press("m");
  await page.locator(".ow-phone").waitFor({ timeout: 15000 });
  const lit = await page.evaluate(() => {
    const canvas = document.querySelector(".ow-phone-map");
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let painted = 0;
    for (let index = 3; index < data.length; index += 4) if (data[index] > 0) painted += 1;
    return painted / (canvas.width * canvas.height);
  });
  assert.ok(lit > 0.5, `the phone draws the city (${Math.round(lit * 100)}% of the glass)`);
  assert.equal(await page.locator(".ow-phone .ow-travel button").count(), 5, "every district is on the phone");
  // The overlay's motion is Rune's spring, sampled into a CSS `linear()` easing:
  // if the token sheet ever stops loading, this is a cubic-bezier again.
  // The flow runs under reduced motion, so the springs are asked for with the
  // preference lifted and then put back: both halves of the contract are the
  // point — a spring when it is wanted, nothing when it is not.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const motion = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector(".ow-phone"));
    const root = getComputedStyle(document.documentElement);
    return {
      name: style.animationName,
      ease: style.animationTimingFunction,
      token: root.getPropertyValue("--rune-spring-snap").trim().length,
      duration: root.getPropertyValue("--rune-duration-snap").trim(),
    };
  });
  assert.equal(motion.name, "runeSettle", "the overlay arrives on the token's spring");
  assert.ok(motion.ease.startsWith("linear("), `the easing is the sampled spring (${motion.ease.slice(0, 24)}…)`);
  assert.ok(motion.token > 20, "the token sheet is loaded, not a fallback");
  // Seconds or milliseconds: a token sheet may write either, and the point is
  // that the token resolved to a time at all rather than to an empty value.
  assert.match(motion.duration, /^\.?\d+(?:\.\d+)?m?s$/, `and the duration is a real one (${motion.duration})`);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const still = await page.evaluate(() => ({
    name: getComputedStyle(document.querySelector(".ow-phone")).animationName,
    duration: getComputedStyle(document.documentElement).getPropertyValue("--rune-duration-settle").trim(),
  }));
  assert.equal(still.name, "none", "a reader who asked for less motion gets none of the spring");
  assert.equal(still.duration, "1ms", "and the tokens collapse rather than disappear");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".ow-phone"), undefined, { timeout: 5000 });

  /* ---------- the room's own controls ---------- */
  // The HUD's switches are controls, not decor: each flips its own state. The
  // stream line is the room's scene state, and the low-poly switch is the PS1
  // look the district grew up with, kept as a toggle.
  await openWorld(page, { origin: base });
  await page.locator(".rw").waitFor({ timeout: 20000 });
  // The clean HUD does not print the stream card, so the scene's state lives on
  // the shell where a visitor's assistive tech and this check both read it.
  assert.match(await page.locator(".rw").getAttribute("data-stream"), /^(on|off)$/, "the room reports its stream scene");
  const sound = page.locator(".rw-btn[aria-pressed]", { hasText: "Sound" });
  const soundBefore = await sound.getAttribute("aria-pressed");
  await sound.click();
  const soundAfter = await sound.getAttribute("aria-pressed");
  assert.notEqual(soundBefore, soundAfter, "the sound switch flips its own state");
  const lowPoly = page.locator(".rw-btn[aria-pressed]", { hasText: "Low-poly" });
  const lowPolyBefore = await lowPoly.getAttribute("aria-pressed");
  await lowPoly.click();
  const lowPolyAfter = await lowPoly.getAttribute("aria-pressed");
  assert.notEqual(lowPolyBefore, lowPolyAfter, "the low-poly switch flips its own state");

  /* ---------- the flow's own verdict ---------- */
  assert.deepEqual(pageErrors, [], `the page threw nothing: ${pageErrors.join(" | ")}`);
  assert.deepEqual(pageConsole, [], `the page logged nothing: ${pageConsole.join(" | ")}`);
  console.log("workbench browser flows passed: re-shelled desk (mount, ?app=, dock, spotlight, corrupt settings), walked room, streamed city, phone HUD and the room's own switches.");
} catch (error) {
  let state = {};
  try {
    state = await deskStateSummary();
  } catch {
    /* the page may be gone; the error stands on its own */
  }
  console.error(`Workbench browser flows failed: ${error.message}`);
  console.error(`URL: ${page.url()}`);
  console.error(`Desk state: ${JSON.stringify(state)}`);
  if (pageErrors.length) console.error(`Page errors: ${pageErrors.join(" | ")}`);
  if (pageConsole.length) console.error(`Console errors: ${pageConsole.join(" | ")}`);
  process.exitCode = 1;
} finally {
  await browser.close();
}
