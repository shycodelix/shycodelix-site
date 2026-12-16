/* ---------------------------------------------------------------------------
   Three ways for the room to fill a screen, as data.

   - `windowed`: the room sits in its frame, with its HUD, as it ships.
   - `borderless`: the frame and the HUD go, the canvas keeps its size and its
     renderer. No reload, no re-init.
   - `fullscreen`: the same as borderless, plus the browser's own full screen.

   F cycles the three. Shift+F (or the Remember button) writes the mode down;
   a plain cycle does not, so a visitor who pressed F once does not find the
   room in full screen next week. That is the whole rule the test holds: the
   mode survives a reload **only** if it was set as the saved mode.

   Nothing here touches the DOM: `enter`/`exit` are handed an element, and a
   browser that refuses is a mode that stayed transient, not a crash.
   --------------------------------------------------------------------------- */

export const DISPLAY_MODES = ["windowed", "borderless", "fullscreen"];

/** Where the saved mode lives. One key, one value. */
export const DISPLAY_KEY = "shy.room.display";

export function isDisplay(mode) {
  return DISPLAY_MODES.includes(mode);
}

/** The next mode, and the one after `fullscreen` is `windowed` again. */
export function nextDisplay(mode) {
  const at = DISPLAY_MODES.indexOf(mode);
  return DISPLAY_MODES[(at < 0 ? 0 : at + 1) % DISPLAY_MODES.length];
}

/** Which mode a stored value means. A wrong value is `windowed`, never a crash. */
export function readDisplay(store, key = DISPLAY_KEY) {
  try {
    const saved = store?.getItem(key);
    return isDisplay(saved) ? saved : "windowed";
  } catch {
    return "windowed";
  }
}

/** Write the mode down as the saved one. A store that refuses is not an error. */
export function saveDisplay(store, mode, key = DISPLAY_KEY) {
  if (!isDisplay(mode)) return false;
  try {
    store?.setItem(key, mode);
    return true;
  } catch {
    return false;
  }
}

/** Forget the saved mode, so the next load is windowed. */
export function clearDisplay(store, key = DISPLAY_KEY) {
  try {
    store?.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/**
 * The mode a load should start in, and whether it came from the store.
 *
 * A saved `fullscreen` is a request the browser will refuse on load without a
 * gesture, so it comes back as `borderless`: the room fills the page, and the
 * browser's own full screen is one key away.
 */
export function loadDisplay(store, key = DISPLAY_KEY) {
  const saved = readDisplay(store, key);
  if (saved === "fullscreen") return { mode: "borderless", saved, fromStore: true, refused: "fullscreen needs a gesture" };
  return { mode: saved, saved, fromStore: saved !== "windowed", refused: null };
}

/** Is the element the browser's full-screen element? */
export function isFullscreen(element) {
  if (!element) return false;
  const doc = element.ownerDocument;
  return Boolean(doc && doc.fullscreenElement === element);
}

/**
 * Ask for the browser's full screen. Answers whether the element is now the
 * full-screen element; a refusal is `false`, not a throw.
 */
export async function enterFullscreen(element) {
  if (!element || typeof element.requestFullscreen !== "function") return false;
  try {
    await element.requestFullscreen({ navigationUI: "hide" });
    return isFullscreen(element);
  } catch {
    return false;
  }
}

/** Leave the browser's full screen, if it is ours. */
export async function exitFullscreen(element) {
  if (!isFullscreen(element)) return true;
  try {
    await element.ownerDocument.exitFullscreen();
    return true;
  } catch {
    return false;
  }
}

/**
 * The mode to show, given the transient mode and what the browser actually did.
 *
 * `fullscreen` is only shown when the browser really is in full screen; a refused
 * request falls back to `borderless`, so the page never claims a mode it is not
 * in. This is the one place the two can disagree, and it settles it.
 */
export function shownDisplay({ mode, fullscreen = false }) {
  if (mode === "fullscreen" && !fullscreen) return "borderless";
  return isDisplay(mode) ? mode : "windowed";
}
