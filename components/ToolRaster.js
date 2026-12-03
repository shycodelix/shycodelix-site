"use client";
import { useRef, useState } from "react";
import { simulate } from "../lib/color";
import FileDrop from "./FileDrop";
import { mediaType } from "../lib/tools";

/* ---------------------------------------------------------------------------
   TOOLS/ — RASTER.TXT

   One picture, four decisions, and no upload: dithering, pixelation, what a
   colour-blind visitor sees, and a crop to a social preset. The image never
   leaves this tab; the download is a blob of the canvas in front of you.
   --------------------------------------------------------------------------- */

const RATIOS = [["Free", 0], ["16:9", 16 / 9], ["4:5", 4 / 5], ["1:1", 1], ["9:16", 9 / 16]];
const BLIND = [["None", ""], ["Protanopia", "protan"], ["Deuteranopia", "deutan"], ["Tritanopia", "tritan"], ["Achromatopsia", "achromatopsia"]];
const DITHER = [["None", "none"], ["Ordered 4×4", "ordered"], ["Floyd–Steinberg", "floyd"]];
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map((row) => row.map((value) => value / 16));

const MAX = 900;

function draw(source, { ratio, pixelate, blind, dither }) {
  let width = Math.max(1, Math.round(source.width * Math.min(1, MAX / Math.max(source.width, source.height))));
  let height = Math.max(1, Math.round(source.height * Math.min(1, MAX / Math.max(source.width, source.height))));
  let sx = 0;
  let sy = 0;
  let sw = source.width;
  let sh = source.height;

  if (ratio) {
    if (sw / sh > ratio) {
      sw = Math.round(sh * ratio);
      sx = Math.round((source.width - sw) / 2);
    } else {
      sh = Math.round(sw / ratio);
      sy = Math.round((source.height - sh) / 2);
    }
    width = Math.max(1, Math.round(sw * Math.min(1, MAX / Math.max(sw, sh))));
    height = Math.max(1, Math.round(sh * Math.min(1, MAX / Math.max(sw, sh))));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(source, sx, sy, sw, sh, 0, 0, width, height);
  const image = context.getImageData(0, 0, width, height);
  const { data } = image;
  const step = Math.max(1, Math.round(pixelate));

  // One colour per block, and every pixel in the block takes it: pixelation is
  // an average, not a sample of the corner.
  if (step > 1) {
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let dy = 0; dy < step && y + dy < height; dy += 1) {
          for (let dx = 0; dx < step && x + dx < width; dx += 1) {
            const i = ((y + dy) * width + x + dx) * 4;
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count += 1;
          }
        }
        r /= count;
        g /= count;
        b /= count;
        for (let dy = 0; dy < step && y + dy < height; dy += 1) {
          for (let dx = 0; dx < step && x + dx < width; dx += 1) {
            const i = ((y + dy) * width + x + dx) * 4;
            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
          }
        }
      }
    }
  }

  if (blind) {
    for (let i = 0; i < data.length; i += 4) {
      const out = simulate({ r: data[i], g: data[i + 1], b: data[i + 2] }, blind);
      data[i] = out.r;
      data[i + 1] = out.g;
      data[i + 2] = out.b;
    }
  }

  if (dither === "ordered") {
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = (y * width + x) * 4;
        const threshold = BAYER[y % 4][x % 4] * 255;
        for (let c = 0; c < 3; c += 1) data[i + c] = data[i + c] > threshold ? 255 : 0;
      }
    }
  } else if (dither === "floyd") {
    // One channel of grey, and the error each pixel makes is pushed into the
    // three it has not reached yet.
    const grey = new Float32Array(width * height);
    for (let i = 0; i < width * height; i += 1) {
      grey[i] = data[i * 4] * 0.2126 + data[i * 4 + 1] * 0.7152 + data[i * 4 + 2] * 0.0722;
    }
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const at = y * width + x;
        const old = grey[at];
        const next = old < 128 ? 0 : 255;
        const error = old - next;
        if (x + 1 < width) grey[at + 1] += (error * 7) / 16;
        if (y + 1 < height) {
          if (x > 0) grey[at + width - 1] += (error * 3) / 16;
          grey[at + width] += (error * 5) / 16;
          if (x + 1 < width) grey[at + width + 1] += error / 16;
        }
        data[at * 4] = next;
        data[at * 4 + 1] = next;
        data[at * 4 + 2] = next;
      }
    }
  }

  context.putImageData(image, 0, 0);
  return canvas;
}

export default function ToolRaster({ onBack }) {
  const [settings, setSettings] = useState({ ratio: 0, pixelate: 1, blind: "", dither: "none" });
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);
  const canvas = useRef(null);
  const source = useRef(null);

  const set = (key) => (event) => setSettings((current) => ({ ...current, [key]: event.target.value }));

  function paint() {
    const element = canvas.current;
    if (!element || !source.current) return;
    const drawn = draw(source.current.image, {
      ratio: settings.ratio,
      pixelate: Number(settings.pixelate),
      blind: settings.blind,
      dither: settings.dither,
    });
    element.width = drawn.width;
    element.height = drawn.height;
    element.getContext("2d").drawImage(drawn, 0, 0);
    setReady(true);
  }

  function read(picked) {
    if (!picked) return;
    if (!mediaType(picked).startsWith("image/")) {
      setNote("That is not an image. A raster tool works on a picture.");
      return;
    }
    const image = new Image();
    const url = URL.createObjectURL(picked);
    image.onload = () => {
      source.current = { image };
      setNote(`${image.width}×${image.height}, read in this tab`);
      URL.revokeObjectURL(url);
      paint();
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setNote("That image could not be decoded in this tab.");
    };
    image.src = url;
  }

  function download() {
    const element = canvas.current;
    if (!element || !ready) {
      setNote("There is nothing to download yet.");
      return;
    }
    element.toBlob((blob) => {
      if (!blob) {
        setNote("This browser refused to write the PNG.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "raster.png";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  }

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>RASTER.TXT</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-row">
        <FileDrop
          title="Image input"
          description="Image formats · up to 100 MiB"
          buttonLabel="Choose an image"
          inputLabel="Choose a local image"
          accept={["image/*"]}
          onFiles={(files) => read(files[0])}
        />
        <button type="button" className="px-btn" onClick={paint}>Draw it again</button>
        <button type="button" className="px-btn" onClick={download}>Download the PNG</button>
      </div>

      <div className="wb-row">
        {RATIOS.map(([label, value]) => (
          <button
            key={label}
            type="button"
            className="px-btn"
            aria-pressed={settings.ratio === value}
            onClick={() => setSettings((current) => ({ ...current, ratio: value }))}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="wb-grid3">
        <div>
          <label className="tool-label" htmlFor="wb-dither">Dither</label>
          <select id="wb-dither" className="tool-input" value={settings.dither} onChange={set("dither")}>
            {DITHER.map(([label, value]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div>
          <label className="tool-label" htmlFor="wb-blind">Colour blindness</label>
          <select id="wb-blind" className="tool-input" value={settings.blind} onChange={set("blind")}>
            {BLIND.map(([label, value]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div>
          <label className="tool-label" htmlFor="wb-pixelate">Pixelate · {settings.pixelate}</label>
          <input
            id="wb-pixelate"
            className="tool-input"
            type="range"
            min="1"
            max="24"
            step="1"
            value={settings.pixelate}
            onChange={set("pixelate")}
            onMouseUp={paint}
            onTouchEnd={paint}
          />
        </div>
      </div>

      <div className="wb-stage">
        <canvas ref={canvas} width="320" height="180" aria-label="The result of the raster tool" />
        {!ready && <p className="wb-note">A photograph, and three decisions. Nothing here is uploaded, and nothing is kept after the window closes.</p>}
      </div>

      {note && <p className="wb-note" role="status">{note}</p>}
    </div>
  );
}
