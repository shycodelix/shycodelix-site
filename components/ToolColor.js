"use client";
import { useState } from "react";

/* ---------------------------------------------------------------------------
   TOOLS/ — COLOR.TXT

   A contrast ratio, a gradient and a shadow, each one a value you can paste.
   The ratio is the WCAG one: two relative luminances, the lighter over the
   darker, plus 0.05 on both ends. Nothing is posted and nothing is saved.
   --------------------------------------------------------------------------- */

function rgbOf(value) {
  const hex = String(value).trim().replace(/^#/, "");
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return null;
  const full = hex.length === 3 ? [...hex].map((ch) => ch + ch).join("") : hex;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]) {
  const channel = (value) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratioOf(fg, bg) {
  const a = luminance(fg);
  const b = luminance(bg);
  const [high, low] = a > b ? [a, b] : [b, a];
  return (high + 0.05) / (low + 0.05);
}

export default function ToolColor({ say }) {
  const [fg, setFg] = useState("#16161a");
  const [bg, setBg] = useState("#f7f7f4");
  const [angle, setAngle] = useState("135");
  const [to, setTo] = useState("#e56537");
  const [shadow, setShadow] = useState({ x: "0", y: "18", blur: "38", spread: "-26", alpha: "0.35" });
  const [copied, setCopied] = useState("");

  const fore = rgbOf(fg);
  const back = rgbOf(bg);
  const ratio = fore && back ? ratioOf(fore, back) : null;
  const gradient = `linear-gradient(${angle}deg, ${fg}, ${to})`;
  const shadowCss = `box-shadow: ${shadow.x}px ${shadow.y}px ${shadow.blur}px ${shadow.spread}px ${fg}${Math.round(Number(shadow.alpha) * 255).toString(16).padStart(2, "0")};`;

  const copy = async (value, which) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setTimeout(() => setCopied(""), 1400);
    } catch {
      setCopied("no-clipboard");
    }
  };

  const pass = (value) => (ratio === null ? "-" : ratio >= value ? "pass" : "fail");

  return (
    <div className="px-game tool">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>COLOR.TXT</b>
        <span>WCAG, gradient, shadow</span>
      </div>

      <div className="tool-row">
        <label className="tool-field">
          <span>Foreground</span>
          <input className="tool-colour" type="color" value={fg} onChange={(event) => setFg(event.target.value)} />
        </label>
        <label className="tool-field">
          <span>Background</span>
          <input className="tool-colour" type="color" value={bg} onChange={(event) => setBg(event.target.value)} />
        </label>
        <button type="button" className="px-btn" onClick={() => { setFg(bg); setBg(fg); }}>Swap</button>
      </div>

      <p className="tool-preview" style={{ color: fg, background: bg }}>
        The quick brown fox queues one more.
      </p>

      {ratio ? (
        <div className="tool-row">
          <span className="tool-badge">{ratio.toFixed(2)}:1</span>
          <span className="tool-meta">AA normal {pass(4.5)} · AAA normal {pass(7)} · AA large {pass(3)}</span>
        </div>
      ) : (
        <p className="tool-error" role="status">A colour is #rgb or #rrggbb.</p>
      )}

      <div className="tool-block">
        <label className="tool-label" htmlFor="tool-color-angle">Gradient ({angle}deg)</label>
        <div className="tool-row">
          <input id="tool-color-angle" className="tool-input" type="range" min="0" max="360" value={angle} onChange={(event) => setAngle(event.target.value)} />
          <input className="tool-colour" type="color" value={to} onChange={(event) => setTo(event.target.value)} aria-label="Gradient end colour" />
          <button type="button" className="px-btn" onClick={() => copy(gradient, "gradient")}>
            {copied === "gradient" ? "Copied" : "Copy gradient"}
          </button>
        </div>
        <div className="tool-gradient" style={{ background: gradient }} aria-hidden="true" />
        <code className="tool-code">{gradient}</code>
      </div>

      <div className="tool-block">
        <p className="tool-label">Shadow</p>
        <div className="tool-row">
          {[
            ["x", "X"],
            ["y", "Y"],
            ["blur", "Blur"],
            ["spread", "Spread"],
            ["alpha", "Opacity"],
          ].map(([key, label]) => (
            <label key={key} className="tool-field">
              <span>{label}</span>
              <input
                className="tool-input"
                value={shadow[key]}
                onChange={(event) => setShadow((current) => ({ ...current, [key]: event.target.value }))}
                inputMode="decimal"
              />
            </label>
          ))}
        </div>
        <div className="tool-shadow-demo" style={{ boxShadow: `${shadow.x}px ${shadow.y}px ${shadow.blur}px ${shadow.spread}px ${fg}` }}>
          <span>eyebrow / 01</span>
        </div>
        <code className="tool-code">{shadowCss}</code>
        <button type="button" className="px-btn" onClick={() => copy(shadowCss, "shadow")}>
          {copied === "shadow" ? "Copied" : "Copy shadow"}
        </button>
      </div>

      <p className="tool-note">
        WCAG contrast is computed here from the two colours you picked; nothing
        is sampled from the screen, and nothing is uploaded. Type is unreadable at
        3:1 long before a checker says so, but the checker says it first.
      </p>
    </div>
  );
}
