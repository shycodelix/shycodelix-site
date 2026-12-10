/* ---------------------------------------------------------------------------
   The five ways out of the room, and how a person asks for one.

   Looking at a prop and pressing E is the reference's gesture, and it stays. But
   a pointer that cannot aim — a coarse pointer, a software renderer at 2 fps, a
   keyboard-only visitor — needs a way in that does not depend on the crosshair.
   So the same five destinations also answer to the number keys 1 to 5 and to the
   list in the pause menu.

   This module is the one place that mapping lives, so the scene, the HUD and the
   test all agree on which key opens what.
   --------------------------------------------------------------------------- */

import { DESTINATIONS } from "./layout.js";

/** The keys 1 to 5, in the destinations' own order. */
export const DESTINATION_KEYS = Object.freeze(["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"]);

/** The number shown next to a destination in the HUD and in the pause menu. */
export function destinationNumber(destination) {
  return DESTINATIONS.findIndex((d) => d.id === destination.id) + 1;
}

/** The destination a prop opens, or null. */
export function destinationForProp(prop) {
  return DESTINATIONS.find((d) => d.prop === prop) || null;
}

/** The destination a number key opens, or null. */
export function destinationForKey(code) {
  const index = DESTINATION_KEYS.indexOf(code);
  return index < 0 ? null : DESTINATIONS[index];
}

/** The path part of a destination's href, for checking the page exists. */
export function hrefPath(href) {
  const path = String(href).split("?")[0].split("#")[0];
  return path || "/";
}

/** Every destination as `{ key, number, label, href }`, for a HUD list. */
export function destinationList() {
  return DESTINATIONS.map((destination, index) => ({
    key: DESTINATION_KEYS[index],
    number: index + 1,
    id: destination.id,
    label: destination.label,
    prompt: destination.prompt,
    href: destination.href,
    prop: destination.prop,
  }));
}
