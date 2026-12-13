/* The one door, for the checks.

   The room has one way in: the desk, then ROOM_07.EXE. The desk still reads
   `?app=openworld`, so a caller passes a query as `search` and the window opens
   on the way in. */

export const WORLD_DOOR = "/os/desktop/";

export async function openWorld(page, { origin, search = "", waitFor = '[data-room="room07"] canvas', timeout = 30000 } = {}) {
  const query = search ? `?${search}` : "";
  await page.goto(`${origin}${WORLD_DOOR}${query}`, { waitUntil: "domcontentloaded", timeout });
  // The wallpaper icon is hidden below 640px on purpose (app/desktop.css) —
  // the Dock carries the app there — so the door is whichever of the two is
  // actually visible. Waiting for the icon alone timed out at 320px and took
  // the whole audit down with it.
  const dock = page.locator('.desk-dock-item[aria-label="Open ROOM_07.EXE"]');
  await dock.waitFor({ state: "visible", timeout });
  await dock.click();
  await page.waitForSelector(waitFor, { timeout });
  return page;
}
