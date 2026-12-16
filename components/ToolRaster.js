"use client";
import { useEffect, useRef, useState } from "react";
import FileDrop from "./FileDrop";
import { mediaType } from "../lib/tools";
import { engineLabel, engineState, imagePipeline, reset } from "../lib/wasm/client";

/* ---------------------------------------------------------------------------
   TOOLS/ — RASTER.TXT

   One picture, four decisions, and no upload: dithering, pixelation, what a
   colour-blind visitor sees, and a crop to a social preset. The image never
   leaves this tab; the download is a blob of the canvas in front of you.
   --------------------------------------------------------------------------- */

const RATIOS = [["Free", 0], ["16:9", 16 / 9], ["4:5", 4 / 5], ["1:1", 1], ["9:16", 9 / 16]];
const BLIND = [["None", ""], ["Protanopia", "protan"], ["Deuteranopia", "deutan"], ["Tritanopia", "tritan"], ["Achromatopsia", "achromatopsia"]];
const DITHER = [["None", "none"], ["Ordered 4×4", "ordered"], ["Floyd–Steinberg", "floyd"]];

// The numbers the worker and the crate both understand. Keeping them here, next
// to the select, is what stops the two lists drifting.
const BLIND_INDEX = { "": 0, protan: 1, deutan: 2, tritan: 3, achromatopsia: 4 };
const DITHER_INDEX = { none: 0, ordered: 1, floyd: 2 };

const MAX = 900;

// Crop and scale are canvas work: cheap, and the one thing the browser is
// better at than anything else. Every pixel-by-pixel decision after that goes
// to the engine — Rust when the module is built, the same operations in JS
// inside the same worker when it is not, and on this thread only if the browser
// has no worker at all.
function prepare(image, { ratio }) {
  let width = Math.max(1, Math.round(image.width * Math.min(1, MAX / Math.max(image.width, image.height))));
  let height = Math.max(1, Math.round(image.height * Math.min(1, MAX / Math.max(image.width, image.height))));
  let sx = 0;
  let sy = 0;
  let sw = image.width;
  let sh = image.height;

  if (ratio) {
    if (sw / sh > ratio) {
      sw = Math.round(sh * ratio);
      sx = Math.round((image.width - sw) / 2);
    } else {
      sh = Math.round(sw / ratio);
      sy = Math.round((image.height - sh) / 2);
    }
    width = Math.max(1, Math.round(sw * Math.min(1, MAX / Math.max(sw, sh))));
    height = Math.max(1, Math.round(sh * Math.min(1, MAX / Math.max(sw, sh))));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d", { willReadFrequently: true }).drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
  return canvas;
}

export default function ToolRaster({ onBack }) {
  const [settings, setSettings] = useState({ ratio: 0, pixelate: 1, blind: "", dither: "none" });
  const [note, setNote] = useState("");
  const [engineNote, setEngineNote] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [progress, setProgress] = useState(null);
  const [compareAt, setCompareAt] = useState(50);
  const [imageSize, setImageSize] = useState({ width: 320, height: 180 });
  const [degraded, setDegraded] = useState(false);
  const canvas = useRef(null);
  const sourceCanvas = useRef(null);
  const source = useRef(null);
  // A slower run must never paint over a newer one: the slider fires on every
  // release, and a worker answer can arrive after the next draw has started.
  const runId = useRef(0);
  const control = useRef(null);
  const paintRef = useRef(null);

  useEffect(() => () => control.current?.abort(), []);

  // The badge in the folder header is the long version of this; here it matters
  // because this is the tool holding the file — and the only place that can
  // offer the retry, since a dead worker has to be thrown away to start again.
  useEffect(() => {
    const update = (event) => {
      setDegraded(event.detail?.engine === "main");
      // reset() ends the run and clears the client's record; the engine
      // panel's "Last task" line follows it, so this tool's own timing must
      // not survive it either — that was the one reading left claiming a run
      // was still done.
      if (event.detail?.engine === "unknown" && !event.detail?.last) setEngineNote("");
    };
    window.addEventListener("shy:engine", update);
    setDegraded(engineState().engine === "main");
    return () => window.removeEventListener("shy:engine", update);
  }, []);

  // Seconds, while the strip is there: a stalled run should look stalled.
  useEffect(() => {
    if (!busy) {
      setElapsed(0);
      return undefined;
    }
    const started = Date.now();
    setElapsed(0);
    const tick = setInterval(() => setElapsed(Date.now() - started), 100);
    return () => clearInterval(tick);
  }, [busy]);

  // R is this tool's own key: run the picture again without reaching for the
  // button. It stays out of a field's way, the way `/` does in the folder.
  useEffect(() => {
    const onKey = (event) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || "");
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        paintRef.current?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const set = (key) => (event) => setSettings((current) => ({ ...current, [key]: event.target.value }));

  async function paint() {
    const element = canvas.current;
    if (!element || !source.current) return;
    const token = (runId.current += 1);
    control.current?.abort();
    control.current = new AbortController();

    const sheet = prepare(source.current.image, settings);
    element.width = sheet.width;
    element.height = sheet.height;
    const context = element.getContext("2d", { willReadFrequently: true });
    context.drawImage(sheet, 0, 0);
    const original = sourceCanvas.current;
    original.width = sheet.width;
    original.height = sheet.height;
    original.getContext("2d").drawImage(sheet, 0, 0);
    setImageSize({ width: sheet.width, height: sheet.height });
    setProgress(null);
    setReady(true);
    setBusy(true);

    const frame = context.getImageData(0, 0, sheet.width, sheet.height);
    const signal = control.current.signal;
    try {
      // `frame.data` is transferred, not copied: from here the worker owns it.
      const out = await imagePipeline(
        {
          rgba: frame.data,
          width: sheet.width,
          height: sheet.height,
          block: Number(settings.pixelate) || 1,
          blind: BLIND_INDEX[settings.blind] || 0,
          dither: DITHER_INDEX[settings.dither] || 0,
        },
        {
          signal,
          onProgress: (value) => {
            if (token === runId.current) setProgress(value);
          },
        }
      );
      if (token !== runId.current) return;
      context.putImageData(
        new ImageData(new Uint8ClampedArray(out.rgba), sheet.width, sheet.height),
        0,
        0
      );
      setEngineNote(`Processed in ${out.ms}ms · ${engineLabel(out.engine)}`);
    } catch (error) {
      if (token !== runId.current) return;
      setNote(String(error?.message || "The raster engine could not finish this picture."));
    } finally {
      // Only the newest run owns the strip: an aborted one must not switch it
      // off while the one that replaced it is still working.
      if (token === runId.current) setBusy(false);
    }
  }

  paintRef.current = paint;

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

  function stop() {
    control.current?.abort();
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
        <button type="button" className="px-btn" onClick={paint} title="Run the picture again (R)">Draw it again</button>
        {busy && <button type="button" className="px-btn" onClick={stop}>Stop</button>}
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

      <div className="wb-stage" aria-busy={busy || undefined}>
        <div className="wb-compare" style={{ aspectRatio: `${imageSize.width} / ${imageSize.height}` }}>
          <canvas ref={canvas} width="320" height="180" aria-label="Processed result" />
          <canvas
            ref={sourceCanvas}
            width="320"
            height="180"
            aria-label="Original image"
            style={{ clipPath: `inset(0 ${100 - compareAt}% 0 0)` }}
          />
          <i className="wb-divider" aria-hidden="true" style={{ left: `${compareAt}%` }} />
        </div>
        <div className="wb-compare-labels" aria-hidden="true"><span>Source</span><span>Result</span></div>
        <label className="tool-label" htmlFor="wb-compare">Source / result divider</label>
        <input
          id="wb-compare"
          className="tool-input wb-compare-range"
          type="range"
          min="0"
          max="100"
          value={compareAt}
          disabled={!ready}
          aria-valuetext={`Source ${compareAt}%, result ${100 - compareAt}%`}
          onChange={(event) => setCompareAt(Number(event.target.value))}
        />
      </div>

      {busy && (
        <div className="wb-progress">
          <i
            aria-hidden="true"
            style={progress === null ? undefined : { "--wb-progress": Math.round(progress) }}
          />
          <span role="status">
            {progress === null ? "Processing" : `Processing ${Math.round(progress)}%`}
            {elapsed > 0 ? ` · ${(elapsed / 1000).toFixed(1)}s` : ""}
          </span>
        </div>
      )}

      {!ready && (
        <p className="wb-note">
          A photograph, and three decisions. Nothing here is uploaded, and nothing is kept
          after the window closes.
        </p>
      )}

      {degraded && (
        <p className="wb-note" role="status">
          This browser has no worker, so the picture was processed on this thread.{" "}
          <button
            type="button"
            className="px-btn"
            onClick={() => {
              reset();
              setDegraded(false);
            }}
          >
            Try the worker again
          </button>
        </p>
      )}

      {note && <p className="wb-note" role="status">{note}</p>}
      {engineNote && <p className="wb-note" role="status">{engineNote}</p>}
    </div>
  );
}
