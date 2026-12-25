export const WORLD_DOOR = "/os/desktop/";

// R-252: software WebGL on CI can slow the studio to under 1 fps. Penthouse
// clamps simulation dt to 0.09 s per frame, so reaching Enter Room 03 takes
// 14 rendered frames: 42.4 s at 0.33 fps. 120 s covers down to ~0.12 fps and
// is a ceiling for the Playwright wait, not a sleep; the wait itself requires
// the studio state target to become Enter Room 03.
export const ROOM07_WALK_TIMEOUT_MS = 120000;
export const ROOM07_WALK_TIMEOUT_REASON = "software WebGL can render the studio below 1 fps; the clamped 0.09 s frame budget needs 14 frames to walk to Enter Room 03";

// The map projects x and z in metres at ten SVG units per metre. Wait for a
// fresh simulation sample so a frozen HUD can't pass a return-position check.
// Frozen means ten seconds without one new step. A software-rendered page that
// is only slow keeps the wait alive, up to a minute.
export async function floorPosition(scene) {
  const steps = Number(await scene.getAttribute("data-steps"));
  return scene.evaluate(async (el, start) => {
    const began = performance.now();
    let seen = start, moved = began;
    while (Number(el.dataset.steps) < start + 8) {
      const now = performance.now(), at = Number(el.dataset.steps);
      if (at !== seen) { seen = at; moved = now; }
      if (now - moved > 10000 || now - began > 60000) throw new Error(`The penthouse stopped stepping: ${at - start} of 8 steps in ${Math.round((now - began) / 1000)} s, ${document.visibilityState}`);
      await new Promise(requestAnimationFrame);
    }
    const point = el.querySelector('svg[aria-label="Floor plan"] circle');
    return { x: point.cx.baseVal.value / 10 - 9, z: point.cy.baseVal.value / 10 - 8 };
  }, steps);
}

// The old Room 07 link starts Kanda Afterlight in the studio. Walk to the shelf and wait for the
// original room to render, not just the archive dialog's loading state.
export async function enterRoom07(page, timeout = ROOM07_WALK_TIMEOUT_MS) {
  const studio = page.locator('[data-engine="avante-room-step"][data-zone="studio"][data-ready="ready"]');
  await studio.waitFor({ timeout });
  // Mount precedes the first settled scene. Require a drawn frame with
  // real geometry before testing pointer focus at the native buffer size.
  await page.waitForFunction(() => {
    const canvas = document.querySelector('[data-engine="avante-room-step"][data-zone="studio"] canvas');
    return Number(canvas?.dataset.calls)>0 && Number(canvas?.dataset.triangles)>0;
  }, null, { timeout });
  // A restored Terminal can still own the keyboard. Focus the walkable canvas.
  await studio.locator("canvas").click({ timeout });
  const before = await studio.evaluate((el) => ({
    frames: Number(el.dataset.frames) || 0,
    steps: Number(el.dataset.steps) || 0,
  }));
  const started = Date.now();
  await page.keyboard.down("w");
  try {
    // Assert the app state: the HUD target is Enter Room 03 and the fixed-step
    // simulation advanced at least one step while W is held.
    await page.waitForFunction((start) => {
      const el = document.querySelector('[data-engine="avante-room-step"][data-zone="studio"][data-ready="ready"]');
      return el?.dataset.target === "Enter Room 03" && Number(el.dataset.steps) > start.steps;
    }, before, { timeout });
  } finally {
    await page.keyboard.up("w");
  }
  const during = await studio.evaluate((el) => ({
    frames: Number(el.dataset.frames) || 0,
    steps: Number(el.dataset.steps) || 0,
    target: el.dataset.target || "",
  }));
  const waitedMs = Date.now() - started;
  const frames = Math.max(0, during.frames - before.frames);
  const fps = waitedMs > 0 ? frames / (waitedMs / 1000) : 0;
  console.log(`room07 walk: ${frames} frames in ${(waitedMs / 1000).toFixed(2)} s (${fps.toFixed(2)} fps), steps +${during.steps - before.steps}, target=${during.target}`);
  const open = studio.getByRole("button", { name: /Enter Room 03/ });
  await open.waitFor({ state: "visible", timeout });
  const position = await floorPosition(studio);
  await open.click({ timeout });
  const archive = studio.getByRole("dialog", { name: "Room 03 studio" });
  const room = archive.locator('[data-room="room07"][data-ready="true"]');
  await room.locator("canvas").waitFor({ timeout });
  await page.waitForFunction(() => document.querySelector('[data-room="room07"][data-ready="true"]') !== null && window.__room07?.ready === true, null, { timeout });
  return { studio, archive, room, position, walk: { frames, waitedMs, fps, steps: during.steps - before.steps } };
}

export async function openWorld(page, { origin, search = "", app = "openworld", waitFor, timeout = 30000, walkTimeout = ROOM07_WALK_TIMEOUT_MS } = {}) {
  const query = search ? `?${search}` : "";
  await page.goto(`${origin}${WORLD_DOOR}${query}#${app}`, { waitUntil: "domcontentloaded", timeout });
  if (app === "openworld" && !waitFor) await enterRoom07(page, walkTimeout);
  else await page.waitForSelector(waitFor || '[data-engine="avante-room-step"] canvas', { timeout });
  return page;
}
