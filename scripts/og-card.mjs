import { createRequire } from "node:module";
import { SITE_HOST } from "../lib/site/canonical.js";
const require = createRequire(import.meta.url);
const { createElement: h } = require("react");
const { ImageResponse } = require("next/og");

/* The cards are re-cut at twice the size a share network renders them (1200×630),
   so a 2× screen sees a native 2400×1260 card and not an upscaled one. The design
   is still authored at 1200×630 and scaled as a whole, so every measurement in the
   layout keeps meaning what it says. */
export const CARD = { width: 1200, height: 630, scale: 2 };

/* The featured work row shows the same PNG with object-fit: cover. At 1440 the
   box is 330×108 and at 390 it is 92×78 (or the full card ratio in the stacked
   row). The common visible box across those crops is x 228–972 and y 118–511;
   the row's white pill sits over the top-left of that box. Every word on a
   caseStudyCard lives inside this safe box, so no crop and no pill can cut it. */
export const CARD_SAFE = { x: 250, y: 260, width: 700, height: 240 };
export const ROW_BOXES = [
  { name: "desktop", width: 330, height: 108 },
  { name: "phone", width: 92, height: 78 },
  { name: "phone-stacked", width: 190, height: 100 },
];

/** Wrap a card's element in the scale frame and render it at the full pixel size. */
function render(element) {
  const frame = h(
    "div",
    { style: { width: CARD.width * CARD.scale, height: CARD.height * CARD.scale, display: "flex" } },
    h(
      "div",
      { style: { width: CARD.width, height: CARD.height, display: "flex", transform: `scale(${CARD.scale})`, transformOrigin: "top left" } },
      element,
    ),
  );
  return new ImageResponse(frame, { width: CARD.width * CARD.scale, height: CARD.height * CARD.scale });
}

/* One share card per case study, drawn with the case study palette so a link in
   Discord or X looks like the page it opens. Kept in one place because the cards
   differ only in copy: a card for the index overrides the eyebrow and the foot
   rather than growing a second drawing. */

export function caseStudyCard({ kicker, title, stat, statLabel }) {
  return render(
    h("div", {
      style: {
        width: "100%", height: "100%", display: "flex", flexDirection: "column",
        background: "linear-gradient(160deg, #171226 0%, #100c18 62%)",
        color: "#f3ecf7",
      },
    },
      h("div", {
        style: {
          display: "flex", flexDirection: "column", justifyContent: "center",
          width: CARD_SAFE.width, height: CARD_SAFE.height,
          marginLeft: CARD_SAFE.x, marginTop: CARD_SAFE.y,
        },
      },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 22 } },
          h("div", { style: { display: "flex", flex: 1, minWidth: 0, fontSize: 16, lineHeight: 1.3, letterSpacing: 1.2, textTransform: "uppercase", color: "#ff7a1a" } }, kicker),
          h("div", { style: { display: "flex", flexShrink: 0, fontSize: 36, lineHeight: 1, letterSpacing: -1, color: "#ff7a1a" } }, stat)
        ),
        h("div", { style: { display: "flex", fontSize: 48, lineHeight: 0.98, letterSpacing: -1.8, marginTop: 14, color: "#f3ecf7" } }, title),
        h("div", { style: { display: "flex", fontSize: 16, lineHeight: 1.3, marginTop: 12, color: "#8a82a8" } }, statLabel)
      )
    )
  );
}

export function desktopCard() {
  const win = { display: "flex", flexDirection: "column", border: "3px solid #120b1e", background: "#efe9d8" };
  return render(
    h("div", { style: { width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #3d7fc4, #86c8e8 58%, #a9dcc4)", padding: 40 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#1A63C4", color: "#FFFFFF", fontSize: 22, padding: "10px 16px", border: "3px solid #1450A8" } },
        h("div", { style: { display: "flex" } }, "shycodelix OS"),
        h("div", { style: { display: "flex", background: "#FF7A1A", color: "#1E1633", padding: "6px 18px", border: "3px solid #1E1633" } }, "open to work")
      ),
      h("div", { style: { display: "flex", flex: 1, gap: 18, marginTop: 24, marginBottom: 20 } },
        h("div", { style: { ...win, width: 360 } },
          h("div", { style: { display: "flex", background: "#1F6BD0", color: "#FFFFFF", fontSize: 18, padding: "7px 12px" } }, "README.TXT"),
          h("div", { style: { display: "flex", flexDirection: "column", padding: 18, gap: 8, color: "#1E1633" } },
            h("div", { style: { display: "flex", fontSize: 40 } }, "8-bit desktop"),
            h("div", { style: { display: "flex", fontSize: 19 } }, "pixel windows, a working terminal"),
            h("div", { style: { display: "flex", fontSize: 19 } }, "four games · four savers · a boss key")
          )
        ),
        h("div", { style: { ...win, flex: 1 } },
          h("div", { style: { display: "flex", background: "#1F6BD0", color: "#FFFFFF", fontSize: 18, padding: "7px 12px" } }, "TOOLS"),
          h("div", { style: { display: "flex", flexDirection: "column", padding: 16, gap: 7, color: "#1E1633", fontSize: 17 } },
            h("div", { style: { display: "flex" } }, "JSON.TXT · DATA.TXT · CAPTION.TXT"),
            h("div", { style: { display: "flex" } }, "COLOR.TXT · IMAGE.TXT · DEV.TXT"),
            h("div", { style: { display: "flex" } }, "GENERATE.EXE · MONEY.XLS"),
            h("div", { style: { display: "flex", marginTop: 6, color: "#5C5C5C", fontSize: 15 } }, "eight utilities, zero uploads")
          )
        )
      ),
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#1A63C4", border: "3px solid #1450A8", padding: "8px 16px" } },
        h("div", { style: { display: "flex", background: "#3C9B3C", color: "#FFFFFF", border: "3px solid #14560F", padding: "6px 20px", fontSize: 18 } }, "Start"),
        h("div", { style: { display: "flex", color: "#FFFFFF", fontSize: 18 } }, SITE_HOST)
      )
    )
  );
}
