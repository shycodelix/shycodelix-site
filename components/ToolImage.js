"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import FileDrop from "./FileDrop";
import { mediaType } from "../lib/tools";

/* ---------------------------------------------------------------------------
   TOOLS/ — IMAGE.TXT

   A resize and a format conversion, and a colour in three notations. The file is
   read by `URL.createObjectURL` and drawn by the browser's own decoder: it is
   never read as bytes, never posted, and the object URLs are revoked with the
   window. A WebP the browser cannot encode is refused in words rather than in a
   silently empty download.
   --------------------------------------------------------------------------- */

const FORMATS = [
  ["image/png", "PNG", "png"],
  ["image/jpeg", "JPEG", "jpg"],
  ["image/webp", "WebP", "webp"],
];

function parseHex(value) {
  const hex = String(value).trim().replace(/^#/, "");
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return null;
  const full = hex.length === 3 ? [...hex].map((ch) => ch + ch).join("") : hex;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hslOf([r, g, b]) {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  const span = max - min;
  if (!span) return [0, 0, Math.round(l * 100)];
  const s = span / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === rr) h = ((gg - bb) / span) % 6;
  else if (max === gg) h = (bb - rr) / span + 2;
  else h = (rr - gg) / span + 4;
  return [Math.round((h * 60 + 360) % 360), Math.round(s * 100), Math.round(l * 100)];
}

const kb = (bytes) => `${(bytes / 1024).toFixed(bytes > 1024 * 1024 ? 0 : 1)} KB`;

export default function ToolImage({ say }) {
  const [natural, setNatural] = useState(null);
  const [width, setWidth] = useState("1600");
  const [quality, setQuality] = useState("0.9");
  const [format, setFormat] = useState("image/webp");
  const [out, setOut] = useState(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("image");
  const [colour, setColour] = useState("#e56537");
  const [copied, setCopied] = useState("");

  const image = useRef(null);
  const canvas = useRef(null);
  const urls = useRef([]);

  const remember = useCallback((url) => {
    urls.current.push(url);
    return url;
  }, []);

  // Every URL this window made goes when it does: an image the browser still
  // holds is a file the visitor thought was closed.
  useEffect(() => () => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const pick = (file) => {
    if (!file) return;
    if (!mediaType(file).startsWith("image/")) {
      setError("That is not an image. The picker lies sometimes.");
      return;
    }
    setError("");
    setOut(null);
    setName(file.name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-]+/gi, "-").toLowerCase() || "image");
    const url = remember(URL.createObjectURL(file));
    const el = new Image();
    el.onload = () => {
      image.current = el;
      setNatural({ w: el.naturalWidth, h: el.naturalHeight, size: file.size, type: file.type });
    };
    el.onerror = () => setError("The browser cannot decode that file.");
    el.src = url;
  };

  const process = () => {
    const el = image.current;
    const target = canvas.current;
    const ctx = target && target.getContext("2d");
    if (!el || !target || !ctx) {
      setError("Pick an image first.");
      return;
    }
    const max = Math.max(16, Math.min(6000, Number(width) || el.naturalWidth));
    const scale = Math.min(1, max / el.naturalWidth);
    target.width = Math.max(1, Math.round(el.naturalWidth * scale));
    target.height = Math.max(1, Math.round(el.naturalHeight * scale));
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(el, 0, 0, target.width, target.height);

    target.toBlob((blob) => {
      if (!blob) {
        setError("The browser cannot write that format. Try PNG.");
        return;
      }
      if (out) URL.revokeObjectURL(out.url);
      setOut({
        url: remember(URL.createObjectURL(blob)),
        size: blob.size,
        w: target.width,
        h: target.height,
      });
      setError("");
      say?.("Resized locally. Nothing was uploaded.");
    }, format, Number(quality));
  };

  const rgb = parseHex(colour);
  const hsl = rgb ? hslOf(rgb) : null;

  const copy = async (value, which) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setTimeout(() => setCopied(""), 1400);
    } catch {
      setCopied("no-clipboard");
    }
  };

  return (
    <div className="px-game tool">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>IMAGE.TXT</b>
        <span>zero uploads</span>
      </div>

      <FileDrop
        title="Image input"
        description="Image formats · up to 100 MiB"
        buttonLabel="Choose an image"
        accept={["image/*"]}
        onFiles={(files) => pick(files[0])}
      />
      {natural && (
        <p className="tool-meta">
          {natural.w} × {natural.h} · {kb(natural.size)} · {natural.type || "unknown type"}
        </p>
      )}

      <div className="tool-row">
        <label className="tool-field">
          <span>Max width</span>
          <input className="tool-input" value={width} onChange={(event) => setWidth(event.target.value)} inputMode="numeric" />
        </label>
        <label className="tool-field">
          <span>Quality</span>
          <input
            className="tool-input"
            type="range"
            min="0.4"
            max="1"
            step="0.05"
            value={quality}
            onChange={(event) => setQuality(event.target.value)}
          />
        </label>
        <label className="tool-field">
          <span>Format</span>
          <select className="tool-input" value={format} onChange={(event) => setFormat(event.target.value)}>
            {FORMATS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      <button type="button" className="px-btn primary" onClick={process}>Resize and convert</button>

      <canvas ref={canvas} className="tool-canvas" data-ready={out ? "true" : "false"} aria-label="Preview of the resized image" />

      {out && (
        <p className="tool-row">
          <a className="px-btn" href={out.url} download={`${name}-${out.w}x${out.h}.${(FORMATS.find(([value]) => value === format) || [])[2] || "png"}`}>
            Download {out.w} × {out.h} · {kb(out.size)}
          </a>
        </p>
      )}
      {error && <p className="tool-error" role="status">{error}</p>}

      <div className="tool-swatch">
        <label className="tool-label" htmlFor="tool-image-colour">Colour</label>
        <div className="tool-row">
          <input id="tool-image-colour" type="color" className="tool-colour" value={colour} onChange={(event) => setColour(event.target.value)} />
          <input className="tool-input" value={colour} onChange={(event) => setColour(event.target.value)} spellCheck="false" />
        </div>
        {rgb ? (
          <div className="tool-row">
            {[
              ["hex", colour.toLowerCase()],
              ["rgb", `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`],
              ["hsl", `hsl(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%)`],
            ].map(([key, value]) => (
              <button key={key} type="button" className="px-btn" onClick={() => copy(value, key)}>
                {copied === key ? "Copied" : value}
              </button>
            ))}
          </div>
        ) : (
          <p className="tool-error" role="status">A colour is #rgb or #rrggbb.</p>
        )}
      </div>

      <p className="tool-note">
        The decoder and the encoder are the browser's own, and the file is never
        read as bytes. Nothing is uploaded, so nothing can be logged.
      </p>
    </div>
  );
}
