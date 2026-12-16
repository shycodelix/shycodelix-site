import { createRequire } from "node:module";
import { SITE_HOST } from "../lib/site/canonical.js";
const require = createRequire(import.meta.url);
const { createElement: h } = require("react");
const { ImageResponse } = require("next/og");

/* The cards are re-cut at twice the size a share network renders them (1200×630),
   so a 2× screen sees a native 2400×1260 card and not an upscaled one. The design
   is still authored at 1200×630 and scaled as a whole, so every measurement in the
   layout keeps meaning what it says. */
const CARD_W = 1200;
const CARD_H = 630;
const CARD_SCALE = 2;

/** Wrap a card's element in the scale frame and render it at the full pixel size. */
function render(element) {
  const frame = h(
    "div",
    { style: { width: CARD_W * CARD_SCALE, height: CARD_H * CARD_SCALE, display: "flex" } },
    h(
      "div",
      { style: { width: CARD_W, height: CARD_H, display: "flex", transform: `scale(${CARD_SCALE})`, transformOrigin: "top left" } },
      element,
    ),
  );
  return new ImageResponse(frame, { width: CARD_W * CARD_SCALE, height: CARD_H * CARD_SCALE });
}

/* One share card per case study, drawn with the case study palette so a link in
   Discord or X looks like the page it opens. Kept in one place because the cards
   differ only in copy: a card for the index overrides the eyebrow and the foot
   rather than growing a second drawing. */

export function caseStudyCard({ label, kicker, title, stat, statLabel, meta, eyebrow, foot }) {
  return render(
    h("div", {
      style: {
        width: "100%", height: "100%", display: "flex", flexDirection: "column",
        background: "linear-gradient(160deg, #171226 0%, #100c18 62%)",
        padding: "54px 64px 40px", color: "#f3ecf7",
      },
    },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: "#8a82a8" } },
        h("div", { style: { display: "flex" } }, eyebrow || `Case study / ${label}`),
        h("div", { style: { display: "flex" } }, "shycodelix")
      ),
      h("div", { style: { display: "flex", height: 1, background: "rgba(243,236,247,0.14)", marginTop: 20 } }),
      h("div", { style: { display: "flex", flex: 1, gap: 44, marginTop: 48, alignItems: "flex-start" } },
        h("div", { style: { display: "flex", flexDirection: "column", flex: 1 } },
          h("div", { style: { display: "flex", fontSize: 23, letterSpacing: 1.4, textTransform: "uppercase", color: "#ff7a1a" } }, kicker),
          h("div", { style: { display: "flex", fontSize: 86, lineHeight: 0.94, letterSpacing: -3, marginTop: 20 } }, title)
        ),
        h("div", { style: { display: "flex", flexDirection: "column", width: 330, borderLeft: "1px solid rgba(243,236,247,0.14)", paddingLeft: 38 } },
          h("div", { style: { display: "flex", fontSize: 74, lineHeight: 1, letterSpacing: -2, color: "#ff7a1a" } }, stat),
          h("div", { style: { display: "flex", fontSize: 21, lineHeight: 1.35, color: "#8a82a8", marginTop: 12 } }, statLabel),
          h("div", { style: { display: "flex", flexDirection: "column", marginTop: 28, gap: 9 } },
            ...meta.map((m) => h("div", { key: m, style: { display: "flex", fontSize: 20, color: "#c9c0da" } }, m))
          )
        )
      ),
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(243,236,247,0.14)", paddingTop: 20, fontSize: 21, color: "#8a82a8" } },
        h("div", { style: { display: "flex" } }, "Esports operations / content / Philippines"),
        h("div", { style: { display: "flex", color: "#f3ecf7" } }, foot || "Read the case study")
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
