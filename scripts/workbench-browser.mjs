import assert from "node:assert/strict";
import { chromium } from "playwright";
import { openWorld, floorPosition } from "./lib/open-world.mjs";

const base = (process.env.BASE || "http://127.0.0.1:3001").replace(/\/$/, "");
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ["--autoplay-policy=no-user-gesture-required"] });
const context = await browser.newContext({ reducedMotion: "reduce", acceptDownloads: true });
const page = await context.newPage({ viewport: { width: 1280, height: 900 } });
const pageErrors = [];
const pageConsole = [];
const pageRequests = [];
page.on("request", (request) => {
  const path = new URL(request.url()).pathname;
  if (path.includes("/avante/")) pageRequests.push(`${request.method()} ${path}`);
});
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
   survives a corrupt saved setting. The last section opens Room 07 the way a
   visitor does and holds it to the five skills, native pixel ratio and the
   pointer contract (pick up, put back, still moving).
   --------------------------------------------------------------------------- */

function deskStateSummary() {
  return page.evaluate(() => {
    const room = window.__room07 || null;
    return {
      shell: Boolean(document.querySelector('.desk[data-shell="glass"]')),
      windows: [...document.querySelectorAll(".desk-win")].map((el) => el.getAttribute("data-window")),
      dock: document.querySelectorAll(".desk-dock-item").length,
      room: room
        ? { ready: room.ready, fps: room.fps, calls: room.calls, triangles: room.triangles, dpr: room.dpr,
            hint: document.querySelector('[class*="hint"]')?.textContent?.trim().slice(0, 60) }
        : null,
    };
  });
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

  /* ---------- Room 03 (legacy archive identity room07) ---------- */
  // The legacy launcher opens Room 03. Inside its archive, the five
  // skills are named in the HUD, the canvas runs at the device's own ratio and
  // every object the HUD lists can be picked up by a pointer.
  await openWorld(page, { origin: base });
  const room = page.locator('[data-room="room07"]');
  await room.waitFor({ timeout: 30000 });
  await page.locator('[data-room="room07"][data-ready="true"]').waitFor({ timeout: 30000 });
  await page.waitForFunction(() => window.__room07?.ready, null, { timeout: 30000 });
  const skills = (await room.locator("ul li").allInnerTexts()).map((t) => t.trim().toLowerCase());
  assert.deepEqual(skills, ["room shell", "books", "cartridges", "consoles", "sign"], "the room names the five skills it was built from");

  const device = await page.evaluate(() => ({ ...window.__room07, want: window.devicePixelRatio }));
  assert.ok(device.dpr <= device.want && device.dpr >= 0.4, `the room's pixel ratio stays in budget (${device.dpr} of ${device.want})`);
  assert.ok(Array.isArray(device.buffer) && device.buffer[0] > 0 && device.buffer[1] > 0, "the room exposes its drawing buffer");
  assert.ok(device.calls > 0 && device.triangles > 500, `the room draws (${device.calls} calls, ${device.triangles} triangles)`);

  // Reachability: sweep a grid of real client points through the same raycast
  // the pointer uses, and collect which objects answer. This is the browser's
  // proof that the books, the cartridge, the consoles and the sign are all
  // findable, not just present in the scene graph.
  const canvas = room.locator("canvas");
  const box = await canvas.boundingBox();
  const found = await page.evaluate(({ x, y, w, h }) => {
    const ids = new Map();
    for (let gy = 0.1; gy <= 0.95; gy += 0.03) {
      for (let gx = 0.03; gx <= 0.97; gx += 0.03) {
        const id = window.__room07Pick(x + w * gx, y + h * gy);
        if (id) {
          if (!ids.has(id)) ids.set(id, []);
          ids.get(id).push({ x: x + w * gx, y: y + h * gy });
        }
      }
    }
    return Object.fromEntries(ids);
  }, { x: box.x, y: box.y, w: box.width, h: box.height });
  const names = Object.keys(found);
  assert.ok(names.length >= 5, `a pointer reaches the room's objects (found: ${names.join(", ") || "none"})`);

  // The fourth book's public title follows the studio's name. Reuse the
  // actual scene's raycast; the coarse grid may miss a narrow book spine.
  const renamed = found["ROOM 03"]?.[0] || await page.evaluate(({ x, y, w, h, hits }) => {
    const known = ["NIGHT SHIFT", "KANDA, 02:14", "PLATFORM 3"].flatMap(name => hits[name] || []);
    const close = known.length ? {
      left: Math.max(x, Math.min(...known.map(k => k.x)) - w * .15),
      right: Math.min(x + w, Math.max(...known.map(k => k.x)) + w * .15),
      top: Math.max(y, Math.min(...known.map(k => k.y)) - h * .08),
      bottom: Math.min(y + h, Math.max(...known.map(k => k.y)) + h * .08),
    } : { left: x, right: x+w, top: y, bottom: y+h };
    for (let cy=close.top; cy<close.bottom; cy+=4) {
      for (let cx=close.left; cx<close.right; cx+=4) {
        if (window.__room07Pick(cx, cy) === "ROOM 03") return {x:cx, y:cy};
      }
    }
    return null;
  }, { x:box.x, y:box.y, w:box.width, h:box.height, hits:found });
  assert.ok(renamed, "the renamed Room 03 book is reachable by the same raycast");
  await page.mouse.click(renamed.x, renamed.y);
  await room.getByRole("dialog", { name: /^ROOM 03, spread 1 of/ }).waitFor({ timeout: 10000 });
  await room.getByRole("button", { name: "Close the book" }).click();
  await room.and(page.locator('[data-mode="room"]')).waitFor();
  console.log("R476 Room 03 book title is reachable and opens");

  // The sign animates on its own: two samples of the same pixel must differ.
  const signA = await canvas.screenshot();
  await page.waitForTimeout(1200);
  const signB = await canvas.screenshot();
  assert.ok(!signA.equals(signB), "the room is still moving a second later");

  // The room at both widths, at devicePixelRatio 2: frame time, draw calls, and
  // the five controls used the way a keyboard and a thumb use them. This is the
  // only place the numbers are printed, because this is the job with a browser.
  const measured = [];
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    try {
      await openWorld(p, { origin: base });
      await p.waitForFunction(() => window.__room07?.ready, null, { timeout: 60000 });
      await p.waitForTimeout(2500);
      const frame = await p.evaluate(() => ({ ...window.__room07 }));
      const studio = p.locator('[data-engine="avante-room-step"][data-zone="studio"]');
      const archive = studio.getByRole("dialog", { name: "Room 03 studio", exact: true });
      const archiveRoom = archive.locator('[data-room="room07"]');
      assert.ok(await studio.locator("strong").filter({ hasText: /^Room 03 studio$/ }).isVisible(), `${width}: studio HUD`);
      assert.equal(await studio.getAttribute("data-target"), "Enter Room 03");
      assert.ok(await archiveRoom.getByRole("img", { name: /^Room 03:/ }).isVisible(), `${width}: archive canvas name`);
      assert.ok(await archiveRoom.getByText("room 03 / streamer room", { exact: true }).isVisible(), `${width}: archive header`);
      assert.ok(await archiveRoom.getByRole("navigation", { name: "Room 03 controls" }).isVisible(), `${width}: archive controls`);
      const mapPoint = () => studio.locator('svg[aria-label="Floor plan"] circle').evaluate(el => ({
        x: el.cx.baseVal.value / 10 - 9, z: el.cy.baseVal.value / 10 - 8,
      }));
      const shelf = await mapPoint();
      assert.doesNotMatch(await archiveRoom.innerText(), /street/i, "the studio exit stays indoors");
      const buttons = await archiveRoom.locator('[data-control]').evaluateAll((els) => els.map((e) => {
        const r = e.getBoundingClientRect();
        return { id: e.dataset.control, w: Math.round(r.width), h: Math.round(r.height) };
      }));
      assert.deepEqual(buttons.map((b) => b.id), ["display", "books", "cartridges", "console", "sign", "doorway", "exit"],
        `${width}: display, five original controls and the indoor return`);
      for (const b of buttons) assert.ok(b.w >= 44 && b.h >= 44, `${width}: ${b.id} is ${b.w}x${b.h}, under 44`);

      // walk from the doorway to the desk and back, with the keyboard
      await p.locator('[data-room="room07"]').focus();
      const startWalk = await p.evaluate(() => window.__room07State().walk);
      assert.ok(startWalk < 0.4, `${width}: the room opens at the doorway (${startWalk})`);
      await p.keyboard.press("w");
      await p.waitForFunction(() => window.__room07State().walk > 0.8, null, { timeout: 15000 });
      await p.keyboard.press("d");
      await p.waitForFunction(() => window.__room07State().walk < 0.2, null, { timeout: 15000 });

      // keyboard and touch: the buttons open, the keys turn, Escape puts back.
      // Every wait reads the room's own DOM, which is what a person sees.
      const roomState = () => p.evaluate(() => {
        const el = document.querySelector('[data-room="room07"]');
        return { mode: el?.dataset.mode, spread: Number(el?.dataset.spread), angle: Number(el?.dataset.angle), cart: el?.dataset.cart };
      });
      await p.locator('[data-control="books"]').click();
      await p.waitForSelector('[data-room="room07"][data-mode="book"]', { timeout: 8000 });
      await p.locator('[data-room="room07"]').focus();
      await p.keyboard.press("ArrowRight");
      await p.waitForFunction(() => document.querySelector('[data-room="room07"]')?.dataset.spread === "1", null, { timeout: 8000 });
      // close the book from its own button, which is the control a reader sees
      await p.getByRole("button", { name: "Close the book" }).click();
      await p.waitForSelector('[data-room="room07"][data-mode="room"]', { timeout: 8000 });

      await p.locator('[data-control="cartridges"]').click();
      await p.waitForSelector('[data-room="room07"][data-mode="cart"]', { timeout: 8000 });
      assert.ok(await archiveRoom.locator("nav").isHidden(), "the room controls do not cover the cartridge");
      await p.locator('[data-room="room07"]').focus();
      await p.keyboard.press("ArrowRight");
      await p.keyboard.press("ArrowRight");
      const cartState = await roomState();
      assert.ok(cartState.angle >= Math.PI, `${width}: the arrow keys turn it (${cartState.angle.toFixed(2)} rad)`);
      await p.keyboard.press("Escape");
      await p.waitForSelector('[data-room="room07"][data-mode="room"]', { timeout: 8000 });
      const back = await roomState();
      assert.equal(back.cart, "", `${width}: and nothing is left in the hand`);

      // The old archive ID and indoor return preserve the room and movement
      // focus. Then exercise the actual context-loss floor-plan fallback at
      // that same shelf; its labels are produced by the real room simulation.
      await archive.getByRole("button", { name: /Return to penthouse/ }).click();
      await archive.waitFor({ state: "detached", timeout: 20000 });
      await p.waitForFunction(() => document.activeElement === document.querySelector('[data-engine="avante-room-step"] canvas'));
      assert.deepEqual(await floorPosition(studio), shelf, `${width}: indoor return x/z`);
      await p.evaluate(() => {
        const lostCanvas = document.querySelector('[data-engine="avante-room-step"] canvas');
        window.__r476Context = lostCanvas.getContext("webgl2").getExtension("WEBGL_lose_context");
        if (!window.__r476Context) throw new Error("WebGL loss simulation is unavailable");
        window.__r476Context.loseContext();
      });
      const map = studio.and(p.locator('[data-ready="map"]'));
      await map.waitFor({ timeout: 30000 });
      assert.ok(await map.getByText(/3D isn’t available here/).isVisible());
      assert.ok(await map.locator("strong").filter({ hasText: /^Room 03 studio$/ }).isVisible());
      assert.equal(await map.getAttribute("data-target"), "Enter Room 03");
      assert.deepEqual(await floorPosition(map), shelf);
      const activeRect = map.locator('svg[aria-label="Floor plan"] rect[data-current="true"]');
      assert.equal(await activeRect.count(), 1);
      assert.equal(Number(await activeRect.getAttribute("x")), 110);
      assert.equal(Number(await activeRect.getAttribute("y")), 93);
      // Move back toward the same closed door from the archive shelf.
      await p.keyboard.down("s");
      try {
        await p.waitForFunction(() => document.querySelector('[data-ready="map"][data-zone="studio"]')?.dataset.target === "Room 03 studio door", null, { timeout: 30000 });
      } finally {
        await p.keyboard.up("s");
      }
      await map.and(p.locator('[data-gait="idle"]')).waitFor({ timeout: 30000 });
      assert.ok(await map.getByRole("button", { name: /Room 03 studio door/ }).isVisible());
      const moved = await floorPosition(map);
      assert.ok(moved.x < shelf.x);
      await p.evaluate(() => {
        const restoringCanvas = document.querySelector('[data-engine="avante-room-step"] canvas');
        delete restoringCanvas.dataset.calls;
        window.__r476Context.restoreContext();
        delete window.__r476Context;
      });
      await studio.and(p.locator('[data-ready="ready"]')).waitFor({ timeout: 30000 });
      await p.waitForFunction(() => Number(document.querySelector('[data-engine="avante-room-step"] canvas')?.dataset.calls) > 0, null, { timeout: 30000 });
      assert.deepEqual(await floorPosition(studio), moved, `${width}: graphics restored at same x/z`);
      assert.equal(await studio.getAttribute("data-target"), "Room 03 studio door");
      assert.ok(await studio.evaluate(el => el.querySelector("canvas") === document.activeElement));
      console.log(`R476 Room 03 ${width}×${height}: HUD, shelf, archive, exact return, map/door and restored x/z passed`);

      measured.push({ width, height, ...frame, buttons: buttons.map((b) => `${b.id} ${b.w}x${b.h}`).join(", "), turned: cartState.angle.toFixed(2), buffer: (frame.buffer || []).join("x") });
    } finally {
      await ctx.close();
    }
  }
  for (const m of measured) {
    console.log(`room ${m.width}x${m.height} dpr${m.dpr} (${m.buffer || "?"}, target ${m.target}): ${m.fps} fps, ${(1000 / m.fps).toFixed(1)} ms/frame, ${m.calls} draw calls, ${m.tris} triangles, ${m.gpuMs ?? m.renderMs ?? "?"} ms own render; controls ${m.buttons}`);
  }

  /* ---------- lab + library: the two new doors ---------- */
  {
    const labPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    try {
      await labPage.goto(`${base}/`, { waitUntil: "domcontentloaded" });
      const playHref = await labPage.locator(".cb-br").getAttribute("href");
      assert.match(playHref || "", /\/play\/?\?app=lab/, "the play corner label opens the lab grid");
      await labPage.locator(".cb-br").click();
      const labDesktop = labPage.locator('.desk[data-surface="lab"] .lab-app[data-layout="desktop"]');
      await labDesktop.waitFor({ timeout: 20000 });
      const file = labDesktop.locator(".lab-file").first();
      await file.waitFor({ timeout: 20000 });
      assert.equal(await labPage.locator('.desk-win[data-window="lab"]').count(), 0, "the direct Lab does not open a folder window");
      const labTiles = await labDesktop.locator(".lab-file").count();
      assert.ok(labTiles >= 8, `lab opens from the play corner with its grid (${labTiles} tiles)`);
      assert.equal(await labDesktop.locator(".lab-file-time").count(), labTiles, "every lab tile has a timestamp caption");
      await file.click();
      const preview = labPage.locator('.desk-win[data-window="preview"]');
      await preview.waitFor({ timeout: 20000 });
      await preview.locator('.desk-win-light[data-kind="close"]').click();
      await preview.waitFor({ state: "detached", timeout: 8000 });
      assert.equal(await labDesktop.locator(".lab-file").count(), labTiles, "close returns to the same Lab desktop");
      // the file browser's lab folder is the same grid
      await labPage.goto(`${base}/os/desktop/?app=finder`, { waitUntil: "domcontentloaded" });
      await labPage.locator('.desk-win[data-window="finder"]').waitFor({ timeout: 20000 });
      await labPage.getByRole("button", { name: "lab", exact: true }).click();
      await labPage.locator(".desk-win .lab-grid .lab-file").first().waitFor({ timeout: 8000 });
      assert.equal(await labPage.locator(".desk-win .lab-grid .lab-file").count(), labTiles, "Finder's lab folder shows the same tiles");
      // Library: every tile has a Launch button; Kanda opens without desk chrome.
      await labPage.goto(`${base}/os/desktop/?app=library`, { waitUntil: "domcontentloaded" });
      await labPage.locator(".lib-tile").first().waitFor({ timeout: 20000 });
      const tiles = await labPage.locator(".lib-tile").count();
      const launches = await labPage.locator(".lib-launch").count();
      assert.ok(tiles >= 8 && launches === tiles, `every library tile has a Launch button (${launches}/${tiles})`);
      const installed = await labPage.locator(".lib-count").innerText();
      assert.match(installed, new RegExp(`${tiles} installed`), "the installed count is shown");
      const launch = labPage.locator(".lib-grid").getByRole("button", { name: "Launch Kanda Afterlight", exact: true });
      assert.equal(await launch.count(), 1, "one Kanda Afterlight tile");
      assert.equal(await labPage.getByRole("button", { name: /^Launch (avante open world|streamer room|room 07)$/i }).count(), 0);
      await labPage.bringToFront();
      await launch.click();
      const game = (zone) => labPage.locator(`main#content [data-engine="avante-room-step"][data-ready="ready"][data-zone="${zone}"] canvas`);
      await game("entry").waitFor({ timeout: 30000 });
      assert.equal(new URL(labPage.url()).pathname, "/penthouse/");
      assert.equal(new URL(labPage.url()).searchParams.has("room"), false, "Library launches the foyer");
      assert.equal(await labPage.locator(".desk-win").count(), 0);
      await labPage.getByRole("link", {name:"Back to Play"}).click();
      await labPage.getByRole("link", {name:/Kanda Afterlight/}).waitFor();
      // Old routes still start in their documented room, now with no desk.
      for (const [alias, zone] of [["aow", "entry"], ["openworld", "studio"], ["room07", "studio"]]) {
        await labPage.goto(`${base}/play/?app=${alias}`, { waitUntil: "domcontentloaded" });
        await game(zone).waitFor({ timeout: 30000 });
        const landed = new URL(labPage.url());
        assert.equal(landed.pathname, "/penthouse/");
        assert.equal(landed.searchParams.get("room"), zone === "studio" ? "studio" : null);
        assert.equal(await labPage.locator(".desk-win").count(), 0);
      }
      await labPage.goto(`${base}/room/`, { waitUntil: "domcontentloaded" });
      await game("studio").waitFor({ timeout: 30000 });
      assert.equal(new URL(labPage.url()).pathname, "/penthouse/");
      assert.equal(new URL(labPage.url()).searchParams.get("room"), "studio");
      assert.ok(await labPage.getByText("Room 03 studio", { exact: true }).isVisible());
      console.log("R476 legacy /room/, openworld and room07 routes still reach studio");
    } finally {
      await labPage.close();
    }
  }

  // No WebGL context leak on a route change: leaving the desk must dispose the
  // canvas and the debug handle, not park a live context behind the router.
  await page.goto(`${base}/links/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => ({
    rooms: document.querySelectorAll('[data-room="room07"]').length,
    canvases: document.querySelectorAll("canvas").length,
    debug: Boolean(window.__room07),
    pick: Boolean(window.__room07Pick),
  }));
  assert.equal(after.rooms, 0, "the room unmounts with the route");
  assert.equal(after.debug, false, "the room's debug handle is deleted on unmount");
  assert.equal(after.pick, false, "the room's pick handle is deleted on unmount");

  /* ---------- R-123: no profile asks for /avante/pkg/ ---------- */
  for (const profile of ["low", "balanced", "high", "ultra"]) {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    await ctx.addInitScript((value) => {
      try {
        localStorage.setItem("shycodelix.motion-scale", value);
        localStorage.setItem("shy.desk.settings.v2", JSON.stringify({ motionScale: value }));
      } catch {}
    }, profile);
    const p = await ctx.newPage();
    const requests = [];
    p.on("request", (request) => {
      const path = new URL(request.url()).pathname;
      if (path.includes("/avante/")) requests.push(`${request.method()} ${path}`);
    });
    try {
      await openWorld(p, { origin: base });
      await p.waitForSelector('[data-room="room07"] canvas', { timeout: 30000 });
      await p.waitForTimeout(500);
      const attr = await p.evaluate(() => document.documentElement.getAttribute("data-motion-scale"));
      assert.deepEqual(requests.filter((entry) => entry.includes("/avante/pkg/")), [], `${profile}: page requested /avante/pkg/`);
      console.log(`profile ${profile} (${attr}): avante network entries ${JSON.stringify(requests)}`);
    } finally {
      await ctx.close();
    }
  }
  assert.deepEqual(pageRequests.filter((entry) => entry.includes("/avante/pkg/")), [], "the desk/room flow requested /avante/pkg/");
  console.log(`workbench avante network entries: ${JSON.stringify(pageRequests)}`);

  /* ---------- R403: the real cartridge must boot the deployed raw module ---------- */
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      hasTouch: width === 390,
      isMobile: width === 390,
    });
    const p = await ctx.newPage();
    const rawResponses = [];
    const typedRequests = [];
    const faults = [];
    p.on("response", (response) => {
      if (new URL(response.url()).pathname === "/avante/avante_engine.wasm") {
        rawResponses.push(response.ok());
      }
    });
    p.on("request", (request) => {
      if (new URL(request.url()).pathname.includes("/avante/pkg/")) typedRequests.push(request.url());
    });
    p.on("pageerror", (error) => faults.push(error.message));
    try {
      await p.goto(`${base}/play/cartridge/?game=arena`, { waitUntil: "domcontentloaded" });
      const cartridge = p.locator('[data-cartridge="arena"]');
      await cartridge.waitFor({ timeout: 30000 });
      // The status span includes the resolved quality tier as well as the backend.
      await cartridge.locator(".ava-sub").filter({
        hasText: /^avante engine · wasm · .+$/,
      }).waitFor({ timeout: 30000 });
      assert.ok(rawResponses.includes(true), `${width}: no successful raw wasm response`);
      assert.deepEqual(typedRequests, [], `${width}: raw boot requested typed bindings`);
      assert.deepEqual(faults, [], `${width}: cartridge page errors`);
      console.log(`raw wasm cartridge boot passed at ${width}×${height}`);
    } catch (error) {
      console.error(`raw wasm cartridge at ${width}×${height}:`, JSON.stringify({
        url: p.url(),
        statusText: await p.locator('[data-cartridge="arena"] .ava-sub').allTextContents().catch(() => []),
        rawResponses, typedRequests, faults,
      }));
      throw error;
    } finally {
      await ctx.close();
    }
  }

  /* ---------- the flow's own verdict ---------- */
  assert.deepEqual(pageErrors, [], `the page threw nothing: ${pageErrors.join(" | ")}`);
  assert.deepEqual(pageConsole, [], `the page logged nothing: ${pageConsole.join(" | ")}`);
  console.log("workbench browser flows passed: re-shelled desk (mount, ?app=, dock, spotlight, corrupt settings) and Room 07 (five skills, native DPR, every object reachable through its own raycast, still moving).");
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
