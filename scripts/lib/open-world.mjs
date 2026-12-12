/* The one door, for the checks.

   Every harness that used to load the world's old route now opens the desk and
   presses AVANTE_OPEN_WORLD.EXE, because that is the only way a visitor gets
   in. The world still reads `?debug=1` and the review flags off the URL, so a
   caller passes them as `search` and the desk carries them through. */

export const WORLD_DOOR = "/os/desktop/";

export async function openWorld(page, { origin, search = "", waitFor = "canvas", timeout = 30000 } = {}) {
  const query = search ? `?${search}` : "";
  await page.goto(`${origin}${WORLD_DOOR}${query}`, { waitUntil: "domcontentloaded", timeout });
  // The wallpaper icon is hidden below 640px on purpose (app/desktop.css) —
  // the Dock carries the app there — so the door is whichever of the two is
  // actually visible. Waiting for the icon alone timed out at 320px and took
  // the whole audit down with it.
  const icon = page.locator(".desk-icon");
  const dock = page.locator('.desk-dock-item[aria-label="Open AVANTE_OPEN_WORLD.EXE"]');
  if (await icon.isVisible().catch(() => false)) {
    await icon.click();
  } else {
    await dock.waitFor({ state: "visible", timeout });
    await dock.click();
  }
  await page.waitForSelector(waitFor, { timeout });
  return page;
}
