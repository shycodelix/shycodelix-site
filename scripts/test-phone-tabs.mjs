// The phone's three sections, as the page can be read: a tab row, three tabs,
// three panels, and a row that respects the safe area. If a tab or its panel
// goes missing, this fails.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const phone = readFileSync(new URL("../components/openworld/Phone.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../app/creator-room.css", import.meta.url), "utf8");

test("phone: three tabs, each with a panel", () => {
  for (const id of ["map", "missions", "music"]) {
    assert.match(phone, new RegExp(`id: "${id}"`), `the ${id} tab is gone`);
    // The buttons are generated, so the template is what must exist, together
    // with the id in the list above.
    assert.match(phone, /id=\{`ow-tab-\$\{entry\.id\}`\}/, "the tab buttons have no ids");
    assert.match(phone, new RegExp(`id=\\"ow-panel-${id}\\"`), `the ${id} panel is gone`);
    assert.match(phone, new RegExp(`role="tabpanel"[^>]*id="ow-panel-${id}"`), `the ${id} panel is not a tabpanel`);
  }
  assert.match(phone, /role="tablist"/, "the tab row is gone");
});

test("phone: one panel at a time", () => {
  assert.match(phone, /tab === "map" &&/, "the map panel is not gated on the tab");
  assert.match(phone, /tab === "missions" &&/, "the missions panel is not gated on the tab");
  assert.match(phone, /tab === "music" &&/, "the music panel is not gated on the tab");
});

test("phone: the tab row stays inside the safe area", () => {
  assert.match(css, /\.ow-phone-tabs \{[^}]*safe-area-inset-left/, "the tab row ignores the left inset");
  assert.match(css, /\.ow-phone-tabs button \{[^}]*min-height: 44px/, "a tab is smaller than a thumb");
});
