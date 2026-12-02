import { ImageResponse } from "next/og";

export const alt = "shycodelix OS — an 8-bit pixel desktop";
export const dynamic = "force-static";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const win = { display: "flex", flexDirection: "column", border: "3px solid #120b1e", background: "#efe9d8" };

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "linear-gradient(160deg, #3d7fc4, #86c8e8 58%, #a9dcc4)", padding: 40 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#1A63C4", color: "#FFFFFF", fontSize: 22, padding: "10px 16px", border: "3px solid #1450A8" }}>
          <div style={{ display: "flex" }}>shycodelix OS</div>
          <div style={{ display: "flex", background: "#FF7A1A", color: "#1E1633", padding: "6px 18px", border: "3px solid #1E1633" }}>open to work</div>
        </div>

        <div style={{ display: "flex", flex: 1, gap: 18, marginTop: 24, marginBottom: 20 }}>
          <div style={{ ...win, width: 360 }}>
            <div style={{ display: "flex", background: "#1F6BD0", color: "#FFFFFF", fontSize: 18, padding: "7px 12px" }}>README.TXT</div>
            <div style={{ display: "flex", flexDirection: "column", padding: 18, gap: 8, color: "#1E1633" }}>
              <div style={{ display: "flex", fontSize: 40 }}>8-bit desktop</div>
              <div style={{ display: "flex", fontSize: 19 }}>pixel windows, a working terminal</div>
              <div style={{ display: "flex", fontSize: 19 }}>four games · four savers · a boss key</div>
            </div>
          </div>

          <div style={{ ...win, flex: 1 }}>
            <div style={{ display: "flex", background: "#1F6BD0", color: "#FFFFFF", fontSize: 18, padding: "7px 12px" }}>TOOLS</div>
            <div style={{ display: "flex", flexDirection: "column", padding: 16, gap: 7, color: "#1E1633", fontSize: 17 }}>
              <div style={{ display: "flex" }}>JSON.TXT · DATA.TXT · CAPTION.TXT</div>
              <div style={{ display: "flex" }}>COLOR.TXT · IMAGE.TXT · DEV.TXT</div>
              <div style={{ display: "flex" }}>GENERATE.EXE · MONEY.XLS</div>
              <div style={{ display: "flex", marginTop: 6, color: "#5C5C5C", fontSize: 15 }}>eight utilities, zero uploads</div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#1A63C4", border: "3px solid #1450A8", padding: "8px 16px" }}>
          <div style={{ display: "flex", background: "#3C9B3C", color: "#FFFFFF", border: "3px solid #14560F", padding: "6px 20px", fontSize: 18 }}>Start</div>
          <div style={{ display: "flex", color: "#FFFFFF", fontSize: 18 }}>shy-jble.freemilk.app</div>
        </div>
      </div>
    ),
    size
  );
}
