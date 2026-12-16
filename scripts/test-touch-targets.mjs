// The phone layout's two rules, read out of the stylesheet: a target is at
// least 44 px, and a key glyph is not shown where there is no keyboard.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../app/creator-room.css", import.meta.url), "utf8");
const phone = (() => {
  // Several phone blocks exist; the rules live in whichever one made sense.
  const blocks = [];
  let at = css.indexOf("@media (max-width: 48rem)");
  while (at >= 0) {
    const end = css.indexOf("\n}", at);
    blocks.push(css.slice(at, end > 0 ? end : undefined));
    at = css.indexOf("@media (max-width: 48rem)", at + 1);
  }
  assert.ok(blocks.length, "the phone media query is gone");
  return blocks.join("\n");
})();

test("touch: every action button is at least 44 px", () => {
  assert.match(phone, /\.rw-actions \.rw-btn[^{]*\{[^}]*min-height:\s*44px/, "action buttons have no 44 px height");
  assert.match(phone, /\.rw-actions \.rw-btn[^{]*\{[^}]*min-width:\s*44px/, "action buttons have no 44 px width");
});

test("touch: no key glyphs on a phone", () => {
  assert.match(phone, /kbd[^{]*\{[^}]*display:\s*none/, "key glyphs are still drawn in the phone layout");
});
