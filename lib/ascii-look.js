/**
 * R-202: apply the absorbed ascii-magic-art part (MIT, kept whole in
 * vendor/ascii-magic-art) to the Image Lab ASCII tab.
 *
 * The vendor runtime owns the glyph looks and the ink ramp. This adapter only
 * gives it the plain text frame the lab already draws, with `all` so every
 * cell is restyled, and `mono` because the lab exports plain text.
 */
import { restyle } from "../vendor/ascii-magic-art/runtime/glyphs.js";

export const ASCII_LOOKS = Object.freeze([
  Object.freeze({ id: "original", label: "Original" }),
  Object.freeze({ id: "ascii", label: "ASCII ramp" }),
  Object.freeze({ id: "blocks", label: "Blocks" }),
  Object.freeze({ id: "dots", label: "Dots" }),
]);

export const ASCII_LOOK_DEFAULT = "original";

export function asciiLook(text, look = ASCII_LOOK_DEFAULT) {
  const frame = String(text ?? "");
  if (!frame || look === "original") return frame;
  return restyle(frame, null, { look, all: true, mono: true });
}
