/* The one door, for the checks.

   The room has one way in: the desk, then ROOM_07.EXE. The desk reads `#openworld`
   on first paint (and `?app=openworld`), so the door is a link that cannot 404,
   and no dock click is needed — ROOM_07.EXE is reached from Launchpad and
   Spotlight, not from the seven-item dock. */

export const WORLD_DOOR = "/os/desktop/";

export async function openWorld(page, { origin, search = "", app = "openworld", waitFor = '[data-room="room07"] canvas', timeout = 30000 } = {}) {
  // A hash, not a query: the static router cannot turn it into a 404, and the
  // shell opens the named app on first paint.
  const query = search ? `?${search}` : "";
  await page.goto(`${origin}${WORLD_DOOR}${query}#${app}`, { waitUntil: "domcontentloaded", timeout });
  await page.waitForSelector(waitFor, { timeout });
  return page;
}
