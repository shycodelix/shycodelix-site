"use client";
import { useEffect, useRef, useState } from "react";
import { ASCII_LOOKS, asciiLook } from "../lib/ascii-look";
import { alphaBounds, asciiArt, bytes as humanBytes, fitBox } from "../lib/nerd";
import { nameFor, saveBlob } from "../lib/save";
import FileDrop from "./FileDrop";
import { mediaType } from "../lib/tools";
import { imageTrim } from "../lib/wasm/client";

/* ---------------------------------------------------------------------------
   TOOLS/ — PIXELS.EXE

   One picture and the four things a picture is usually needed for: make it
   smaller, cut the transparent margin off it, turn it into a favicon set, and
   write it as a data URI. The browser's own decoder and encoder do the work;
   the file is never read as bytes and never leaves the tab.

   Aspect lock is a real switch, not a caption: locked fits the whole picture
   into the box, unlocked fills the box and crops the overflow.
   --------------------------------------------------------------------------- */

const FORMATS = [
  ["image/webp", "WebP", "webp"],
  ["image/avif", "AVIF", "avif"],
  ["image/jpeg", "JPEG", "jpg"],
  ["image/png", "PNG", "png"],
];

const TABS = ["Compress", "Trim", "ASCII", "Favicon", "Data URI"];
const FAVICONS = [16, 32, 48, 180, 192, 512];

export default function ToolImageLab({ onBack, initialPayload }) {
  const [tab, setTab] = useState("Compress");
  const [meta, setMeta] = useState(null);
  const [format, setFormat] = useState("image/webp");
  const [quality, setQuality] = useState(0.82);
  const [box, setBox] = useState({ w: "", h: "" });
  const [lock, setLock] = useState(true);
  const [trim, setTrim] = useState(false);
  const [mark, setMark] = useState("");
  const [out, setOut] = useState(null);
  const [icons, setIcons] = useState([]);
  const [dataUri, setDataUri] = useState("");
  const [ascii, setAscii] = useState("");
  const [asciiWidth, setAsciiWidth] = useState("96");
  const [look, setLook] = useState("original");
  const [note, setNote] = useState("");
  // Which read produced the trim box: the engine's, this thread's own, or none
  // yet — a visitor pressing Trim at once should know which one answered.
  const [trimSource, setTrimSource] = useState(null);

  const image = useRef(null);
  const trimBox = useRef(null);
  const canvas = useRef(null);
  const fileName = useRef("image");
  const urls = useRef([]);

  const remember = (url) => {
    urls.current.push(url);
    return url;
  };

  useEffect(() => () => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function pick(picked) {
    if (!picked) return;
    if (!mediaType(picked).startsWith("image/")) {
      setNote("That is not an image. A picture is what this window reads.");
      return;
    }
    fileName.current = picked.name;
    const url = remember(URL.createObjectURL(picked));
    const element = new Image();
    element.onload = () => {
      image.current = element;
      setMeta({ w: element.naturalWidth, h: element.naturalHeight, size: picked.size, type: picked.type || "unknown" });
      setBox({ w: String(element.naturalWidth), h: String(element.naturalHeight) });
      setOut(null);
      setIcons([]);
      setDataUri("");
      setAscii("");
      setNote(`${element.naturalWidth}×${element.naturalHeight} · ${humanBytes(picked.size)}, read in this tab`);

      // The trim box is measured once, here, so `draw()` stays synchronous and
      // Trim is immediate. The engine counts the alpha off the main thread; the
      // local read is the fallback and finds the same box.
      trimBox.current = null;
      setTrimSource(null);
      const probe = document.createElement("canvas");
      probe.width = element.naturalWidth;
      probe.height = element.naturalHeight;
      const context = probe.getContext("2d", { willReadFrequently: true });
      context.drawImage(element, 0, 0);
      const frame = context.getImageData(0, 0, probe.width, probe.height);
      const local = alphaBounds(frame.data, probe.width, probe.height);
      imageTrim({ rgba: frame.data, width: probe.width, height: probe.height })
        .then((found) => {
          if (image.current !== element) return;
          trimBox.current = found.box?.length === 4
            ? { x: found.box[0], y: found.box[1], width: found.box[2], height: found.box[3] }
            : local;
          setTrimSource(found.box?.length === 4 ? "engine" : "local");
        })
        .catch(() => {
          if (image.current === element) { trimBox.current = local; setTrimSource("local"); }
        });
    };
    element.onerror = () => setNote("The browser cannot decode that file.");
    element.src = url;
  }

  useEffect(() => {
    if (initialPayload?.file) pick(initialPayload.file);
  }, [initialPayload?.token]);

  // The two fields stay in step while the lock is on: a width writes the height
  // it implies, so the box can never stretch the picture.
  function setWidth(value) {
    const element = image.current;
    const next = { ...box, w: value };
    const width = Number(value);
    if (lock && element && width > 0) {
      next.h = String(Math.max(1, Math.round((width * element.naturalHeight) / element.naturalWidth)));
    }
    setBox(next);
  }

  function setHeight(value) {
    const element = image.current;
    const next = { ...box, h: value };
    const height = Number(value);
    if (lock && element && height > 0) {
      next.w = String(Math.max(1, Math.round((height * element.naturalWidth) / element.naturalHeight)));
    }
    setBox(next);
  }

  function stamp(target, width, height) {
    const text = mark.trim();
    if (!text || !target) return;
    const context = target.getContext("2d");
    const size = Math.max(11, Math.round(width / 26));
    context.font = `600 ${size}px system-ui, -apple-system, sans-serif`;
    context.textBaseline = "bottom";
    context.textAlign = "right";
    const measured = context.measureText(text);
    const pad = Math.round(size * 0.7);
    context.fillStyle = "rgba(0, 0, 0, 0.34)";
    context.fillRect(width - measured.width - pad * 1.7, height - size - pad * 1.5, measured.width + pad * 1.3, size + pad);
    context.fillStyle = "rgba(255, 255, 255, 0.92)";
    context.fillText(text, width - pad, height - pad);
  }

  // The box the picture lives in: the one measured when it arrived, or — if the
  // engine has not answered yet — the same read, on this thread, once.
  function pictureBox(element) {
    if (trimBox.current) return trimBox.current;
    const probe = document.createElement("canvas");
    probe.width = element.naturalWidth;
    probe.height = element.naturalHeight;
    const context = probe.getContext("2d", { willReadFrequently: true });
    context.drawImage(element, 0, 0);
    return alphaBounds(context.getImageData(0, 0, probe.width, probe.height).data, probe.width, probe.height);
  }

  function draw() {
    const element = image.current;
    const target = canvas.current;
    if (!element || !target) {
      setNote("Choose an image first.");
      return null;
    }
    let sourceX = 0;
    let sourceY = 0;
    let sourceW = element.naturalWidth;
    let sourceH = element.naturalHeight;

    if (trim) {
      const found = pictureBox(element);
      sourceX = found.x;
      sourceY = found.y;
      sourceW = found.width;
      sourceH = found.height;
    }

    const fitted = fitBox(sourceW, sourceH, Number(box.w) || sourceW, Number(box.h) || sourceH, lock);
    target.width = fitted.width;
    target.height = fitted.height;
    const context = target.getContext("2d");
    context.clearRect(0, 0, target.width, target.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(
      element,
      sourceX, sourceY, sourceW, sourceH,
      Math.round((target.width - fitted.drawWidth) / 2),
      Math.round((target.height - fitted.drawHeight) / 2),
      fitted.drawWidth, fitted.drawHeight
    );
    stamp(target, target.width, target.height);
    return target;
  }

  function encode(target) {
    return new Promise((resolve) => target.toBlob(resolve, format, Number(quality)));
  }

  async function run() {
    const target = draw();
    if (!target) return;
    const blob = await encode(target);
    if (!blob || blob.type !== format) {
      const label = (FORMATS.find(([type]) => type === format) || ["", "that format"])[1];
      setNote(`This browser cannot encode ${label}. Choose WebP, JPEG or PNG instead.`);
      return;
    }
    if (out?.url) URL.revokeObjectURL(out.url);
    const extension = (FORMATS.find(([type]) => type === blob.type) || ["", "", "png"])[2];
    setOut({ url: remember(URL.createObjectURL(blob)), size: blob.size, w: target.width, h: target.height, blob, extension });
    setNote(`${target.width}×${target.height} · ${humanBytes(blob.size)} · ${trim ? "trimmed, " : ""}made in this tab`);
  }

  async function asDataUri() {
    const target = draw();
    if (!target) return;
    const blob = await encode(target);
    if (!blob || blob.type !== format) {
      setNote("This browser cannot encode that format. Choose WebP, JPEG or PNG instead.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setDataUri(String(reader.result || ""));
    reader.onerror = () => setNote("The browser would not read the blob back.");
    reader.readAsDataURL(blob);
  }

  function makeAscii() {
    const element = image.current;
    if (!element) {
      setNote("Choose an image first.");
      return;
    }
    const columns = Math.max(20, Math.min(160, Number(asciiWidth) || 96));
    const rows = Math.max(1, Math.min(160, Math.round((columns * element.naturalHeight) / element.naturalWidth / 2)));
    const sample = document.createElement("canvas");
    sample.width = columns;
    sample.height = rows;
    const context = sample.getContext("2d", { willReadFrequently: true });
    context.drawImage(element, 0, 0, columns, rows);
    setAscii(asciiLook(asciiArt(context.getImageData(0, 0, columns, rows).data, columns, rows), look));
    setNote(`${columns} columns · ${rows} rows of ASCII, drawn in this tab`);
  }

  async function makeIcons() {
    const element = image.current;
    if (!element) {
      setNote("Choose an image first.");
      return;
    }
    const made = [];
    for (const size of FAVICONS) {
      const square = document.createElement("canvas");
      square.width = size;
      square.height = size;
      const context = square.getContext("2d");
      const scale = Math.max(size / element.naturalWidth, size / element.naturalHeight);
      const w = element.naturalWidth * scale;
      const h = element.naturalHeight * scale;
      context.drawImage(element, (size - w) / 2, (size - h) / 2, w, h);
      const blob = await new Promise((resolve) => square.toBlob(resolve, "image/png"));
      if (blob) made.push({ size, url: remember(URL.createObjectURL(blob)), bytes: blob.size });
    }
    setIcons(made);
    setNote(`${made.length} PNG icons, square-cropped from the middle of the picture.`);
  }

  const copy = async (value, which) => {
    try {
      await navigator.clipboard.writeText(value);
      setNote(which);
    } catch {
      setNote("This browser will not copy without a click on the field itself.");
    }
  };

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>PIXELS.EXE</b>
        <span>nothing leaves this tab</span>
      </div>

      <FileDrop
        title="Image input"
        description="Image formats · up to 100 MiB"
        buttonLabel="Choose an image"
        inputLabel="Choose a local image"
        accept={["image/*"]}
        onFiles={(files) => pick(files[0])}
      />
      {meta && <span className="wb-note">{meta.w} × {meta.h} · {humanBytes(meta.size)} · {meta.type}</span>}

      <div className="wb-row" role="group" aria-label="Pixels tabs">
        {TABS.map((name) => (
          <button key={name} type="button" className="px-btn" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>

      {tab === "Compress" && (
        <>
          <div className="wb-grid3">
            <div>
              <label className="tool-label" htmlFor="px-w">Width</label>
              <input id="px-w" className="tool-input" value={box.w} onChange={(event) => setWidth(event.target.value)} inputMode="numeric" />
            </div>
            <div>
              <label className="tool-label" htmlFor="px-h">Height</label>
              <input id="px-h" className="tool-input" value={box.h} onChange={(event) => setHeight(event.target.value)} inputMode="numeric" />
            </div>
            <div>
              <label className="tool-label" htmlFor="px-format">Format</label>
              <select id="px-format" className="tool-input" value={format} onChange={(event) => setFormat(event.target.value)}>
                {FORMATS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>

          <div className="wb-row">
            <label className="tool-label" htmlFor="px-lock" style={{ flex: "0 0 auto" }}>
              <input id="px-lock" type="checkbox" checked={lock} onChange={(event) => setLock(event.target.checked)} /> Aspect lock
            </label>
            <label className="tool-label" htmlFor="px-quality" style={{ flex: "0 0 auto" }}>Quality {Math.round(Number(quality) * 100)}</label>
            <input id="px-quality" className="tool-input" type="range" min="0.4" max="1" step="0.02" value={quality} onChange={(event) => setQuality(event.target.value)} />
          </div>

          <div className="wb-row">
            <label className="tool-label" htmlFor="px-mark" style={{ flex: "0 0 auto" }}>Watermark</label>
            <input id="px-mark" className="tool-input" value={mark} onChange={(event) => setMark(event.target.value)} placeholder="shy* — leave empty for none" />
          </div>

          <div className="wb-row">
            <button type="button" className="px-btn" onClick={run}>Make the file</button>
            {out && (
              <button type="button" className="px-btn" onClick={() => saveBlob(out.blob, nameFor(fileName.current, out.extension))}>
                Download {out.w} × {out.h} · {humanBytes(out.size)}
              </button>
            )}
          </div>
          <p className="wb-note">
            Locked fits the whole picture inside the box; unlocked fills the box and crops the
            overflow. Either way the browser re-encodes it, so EXIF, GPS and the camera's own
            metadata are gone — a stripped file is the one this tool writes.
          </p>
        </>
      )}

      {tab === "Trim" && (
        <>
          <div className="wb-row">
            <label className="tool-label" htmlFor="tr-trim" style={{ flex: "0 0 auto" }}>
              <input id="tr-trim" type="checkbox" checked={trim} onChange={(event) => setTrim(event.target.checked)} /> Trim the transparent edge
            </label>
            <button type="button" className="px-btn" onClick={run}>Trim and download</button>
          </div>
          <p className="wb-note">
            The trim reads the alpha channel to find the box the picture actually lives in, then
            draws only that. A JPEG has no alpha, so it is its own box and trims to itself.
          </p>
          <p className="wb-note" role="status">
            {trimSource === "engine"
              ? "The box was measured by the engine."
              : trimSource === "local"
                ? "The engine did not answer, so the box came from this thread's own read."
                : "The box is still being measured; the first trim uses the local read."}
          </p>
        </>
      )}

      {tab === "ASCII" && (
        <>
          <div className="wb-row">
            <label className="tool-label" htmlFor="px-ascii-width" style={{ flex: "0 0 auto" }}>Columns</label>
            <input id="px-ascii-width" className="tool-input tool-input-short" type="number" min="20" max="160" value={asciiWidth} onChange={(event) => setAsciiWidth(event.target.value)} />
            <label className="tool-label" htmlFor="px-ascii-look" style={{ flex: "0 0 auto" }}>Look</label>
            <select id="px-ascii-look" className="tool-input tool-input-short" value={look} onChange={(event) => setLook(event.target.value)}>
              {ASCII_LOOKS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <button type="button" className="px-btn" onClick={makeAscii}>Generate ASCII art</button>
            {ascii && <button type="button" className="px-btn" onClick={() => saveBlob(new Blob([ascii], { type: "text/plain;charset=utf-8" }), nameFor(fileName.current, "txt"))}>Download text</button>}
            {ascii && <button type="button" className="px-btn" onClick={() => copy(ascii, "ASCII art copied.")}>Copy</button>}
          </div>
          {ascii && <textarea id="px-ascii-out" className="tool-area wb-ascii" value={ascii} readOnly rows={Math.min(24, ascii.split("\n").length)} spellCheck="false" aria-label="ASCII image art" />}
          <p className="wb-note">Dark pixels use denser characters. The source stays local.</p>
        </>
      )}

      {tab === "Favicon" && (
        <>
          <div className="wb-row">
            <button type="button" className="px-btn" onClick={makeIcons}>Cut the favicon set</button>
            <span className="wb-note">{FAVICONS.join(" · ")} px, PNG</span>
          </div>
          {icons.length > 0 && (
            <ul className="wb-thumbs">
              {icons.map((icon) => (
                <li key={icon.size}>
                  <a href={icon.url} download={`icon-${icon.size}.png`}>
                    <img src={icon.url} alt={`${icon.size} pixel icon`} width={icon.size} height={icon.size} />
                  </a>
                  <code>{icon.size}px · {humanBytes(icon.bytes)}</code>
                </li>
              ))}
            </ul>
          )}
          <p className="wb-note">
            A square crop from the middle, one PNG per size. Tap one to keep it; the browser
            downloads from the blob it already holds.
          </p>
        </>
      )}

      {tab === "Data URI" && (
        <>
          <div className="wb-row">
            <button type="button" className="px-btn" onClick={asDataUri}>Write the data URI</button>
            {dataUri && <button type="button" className="px-btn" onClick={() => copy(dataUri, "Data URI copied. It is as long as the file is.")}>Copy it</button>}
          </div>
          {dataUri && (
            <>
              <textarea className="tool-area" value={dataUri} readOnly rows={5} spellCheck="false" aria-label="The data URI" />
              <p className="wb-note">{humanBytes(dataUri.length)} of text · {format.replace("image/", "").toUpperCase()}</p>
            </>
          )}
          <p className="wb-note">A data URI is the file itself in a string. It belongs in a stylesheet, not in a chat.</p>
        </>
      )}

      <div className="wb-stage">
        <canvas ref={canvas} width="320" height="180" aria-label="The image after its settings" />
      </div>

      {note && <p className="wb-note" role="status">{note}</p>}
    </div>
  );
}
