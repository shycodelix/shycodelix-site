/* The one door, for the checks.

   Every harness that used to load the world's old route now opens the desk and
   presses AVANTE_OPEN_WORLD.EXE, because that is the only way a visitor gets
   in. The world still reads `?debug=1` and the review flags off the URL, so a
   caller passes them as `search` and the desk carries them through. */

export const WORLD_DOOR = "/os/desktop/";

export async function openWorld(page, { origin, search = "", waitFor = "canvas", timeout = 30000 } = {}) {
  const query = search ? `?${search}` : "";
  await page.goto(`${origin}${WORLD_DOOR}${query}`, { waitUntil: "domcontentloaded", timeout });
  const icon = await page.waitForSelector(".desk-icon", { timeout });
  await icon.click();
  await page.waitForSelector(waitFor, { timeout });
  return page;
}
