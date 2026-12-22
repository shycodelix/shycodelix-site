export const WORLD_DOOR = "/os/desktop/";

// The map projects x and z in metres at ten SVG units per metre. Wait for a
// fresh simulation sample so a frozen HUD can't pass a return-position check.
export async function floorPosition(scene) {
  const steps = Number(await scene.getAttribute("data-steps"));
  return scene.evaluate(async (el, start) => {
    const deadline = performance.now() + 10000;
    while (Number(el.dataset.steps) < start + 8) {
      if (performance.now() > deadline) throw new Error("The penthouse stopped stepping");
      await new Promise(requestAnimationFrame);
    }
    const point = el.querySelector('svg[aria-label="Floor plan"] circle');
    return { x: point.cx.baseVal.value / 10 - 9, z: point.cy.baseVal.value / 10 - 8 };
  }, steps);
}

// The old Room 07 link starts Kanda Afterlight in the studio. Walk to the shelf and wait for the
// original room to render, not just the archive dialog's loading state.
export async function enterRoom07(page, timeout = 30000) {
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
  const open = studio.getByRole("button", { name: /Enter Room 07/ });
  await page.keyboard.down("w");
  try {
    await open.waitFor({ timeout });
  } finally {
    await page.keyboard.up("w");
  }
  const position = await floorPosition(studio);
  await open.click({ timeout });
  const archive = studio.getByRole("dialog", { name: "Room 07 studio" });
  const room = archive.locator('[data-room="room07"][data-ready="true"]');
  await room.locator("canvas").waitFor({ timeout });
  return { studio, archive, room, position };
}

export async function openWorld(page, { origin, search = "", app = "openworld", waitFor, timeout = 30000 } = {}) {
  const query = search ? `?${search}` : "";
  await page.goto(`${origin}${WORLD_DOOR}${query}#${app}`, { waitUntil: "domcontentloaded", timeout });
  if (app === "openworld" && !waitFor) await enterRoom07(page, timeout);
  else await page.waitForSelector(waitFor || '[data-engine="avante-room-step"] canvas', { timeout });
  return page;
}
