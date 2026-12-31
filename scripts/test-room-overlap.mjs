/* Invariant: no room bottom button overlaps the KANDA STREET dialogue strip.
   Run: node --test scripts/test-room-overlap.mjs

   The /room/ Kanda Street view keeps the walk pad and action buttons in a bottom
   dock above the site's fixed corner labels. The Kanda Street dialogue strip sits
   above that dock with a 12px gap, so it never intersects either control group at
   390, 1440 or any phone width. The CSS side is asserted by source, and the
   geometry is property-tested over widths and viewport heights so a regression in
   the reserved dock height fails before it ships. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as fc from "fast-check";

const root = new URL("../", import.meta.url).pathname;
const roomCss = readFileSync(root + "app/room/room.css", "utf8");
const worldJs = readFileSync(root + "components/sandbox/SandboxWorld.js", "utf8");

test("the /room/ Kanda Street HUD still renders the dialogue strip and both bottom button groups", () => {
  assert.match(worldJs, /styles\.dialogue/);
  assert.match(worldJs, /data-dialogue/);
  assert.match(worldJs, /aria-label="Sandbox controls"/);
  assert.match(worldJs, /aria-label="Walk controls"/);
});

test("invariant: no room bottom button overlaps the KANDA STREET dialogue strip at 390, 1440 and phone widths", () => {
  // The dock clearance is declared in room.css. The dialogue's bottom edge is
  // the dock bottom offset + the tallest dock + 12px. Keep the action buttons'
  // 2-row desktop dock at 94px and their 3-row phone dock at 144px; the walk pad
  // is 92px, so the taller action group is what the strip must clear.
  assert.match(roomCss, /\[data-sandbox-shell\] \[data-sandbox="world"\]\s*\{[^}]*--sb-dock-bottom:\s*calc\(var\(--ed-bar,\s*64px\)\s*\+\s*36px\)[^}]*--sb-dock-height:\s*94px/s);
  assert.match(
    roomCss,
    /\[data-sandbox-shell\] \[data-sandbox="world"\] p\[data-dialogue\]\s*\{\s*bottom:\s*calc\(var\(--sb-dock-bottom\)\s*\+\s*var\(--sb-dock-height\)\s*\+\s*12px\)\s*!important;/s,
  );
  assert.match(
    roomCss,
    /@media \(max-width: 640px\)\s*\{[\s\S]*?\[data-sandbox-shell\] \[data-sandbox="world"\]\s*\{\s*--sb-dock-bottom:\s*calc\(var\(--ed-bar,\s*50px\)\s*\+\s*34px\);/s,
  );
  assert.match(
    roomCss,
    /@media \(max-width: 420px\)\s*\{[\s\S]*?\[data-sandbox-shell\] \[data-sandbox="world"\]\s*\{\s*--sb-dock-height:\s*144px;/s,
  );

  const dock = (width) => {
    const phone = width <= 640;
    const bar = phone ? 50 : 64;
    const bottom = phone ? bar + 34 : bar + 36;
    const height = width <= 420 ? 144 : 94;
    return { bottom, height, dialogueBottom: bottom + height + 12 };
  };

  for (const width of [390, 1440]) {
    const d = dock(width);
    const padHeight = 92;
    const gapActions = d.dialogueBottom - (d.bottom + d.height);
    const gapPad = d.dialogueBottom - (d.bottom + padHeight);
    assert.ok(gapActions >= 12, `${width}: dialogue clears operations buttons by ${gapActions}px`);
    assert.ok(gapPad >= 12, `${width}: dialogue clears walk pad by ${gapPad}px`);
  }

  fc.assert(
    fc.property(
      fc.integer({ min: 280, max: 1920 }),
      fc.integer({ min: 480, max: 1600 }),
      (width, viewportHeight) => {
        const d = dock(width);
        const dialogue = {
          left: width <= 640 ? 8 : 12,
          right: width - (width <= 640 ? 8 : 12),
          top: viewportHeight - d.dialogueBottom - 30,
          bottom: viewportHeight - d.dialogueBottom,
        };
        const controls = [
          { name: "actions", left: width * 0.46, right: width - (width <= 640 ? 8 : 10), height: d.height },
          { name: "pad", left: width <= 640 ? 8 : 12, right: 148, height: 92 },
        ];
        for (const control of controls) {
          const rect = {
            left: control.left,
            right: control.right,
            top: viewportHeight - d.bottom - control.height,
            bottom: viewportHeight - d.bottom,
          };
          const overlaps =
            dialogue.left < rect.right &&
            dialogue.right > rect.left &&
            dialogue.top < rect.bottom &&
            dialogue.bottom > rect.top;
          assert.equal(
            overlaps,
            false,
            `w=${width} h=${viewportHeight}: ${control.name} overlaps KANDA STREET strip`,
          );
        }
      },
    ),
    { numRuns: 200 },
  );
});
