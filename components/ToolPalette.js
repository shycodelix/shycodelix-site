"use client";
import { useEffect, useMemo, useState } from "react";
import FileDrop from "./FileDrop";
import { mediaType } from "../lib/tools";
import {
  cmykString,
  contrast,
  grade,
  gradient,
  hex,
  hslString,
  oklchString,
  paletteFrom,
  parseColor,
  rgbString,
  shades,
  simulate,
  tailwindScale,
  tints,
} from "../lib/color";

/* ---------------------------------------------------------------------------
   TOOLS/ — COLOUR.TXT

   One colour, every form it is written in, and the four questions a colour is
   actually asked: how it fades, how it reads beside another one, how it reads to
   a visitor who cannot separate two of its channels, and what a photograph is
   made of. Everything runs in this tab; nothing is uploaded.
   --------------------------------------------------------------------------- */

const FORMS = [
  ["HEX", hex],
  ["RGB", rgbString],
  ["HSL", hslString],
  ["OKLCH", oklchString],
  ["CMYK", cmykString],
];

const BLIND = [
  ["Protanopia", "protan"],
  ["Deuteranopia", "deutan"],
  ["Tritanopia", "tritan"],
  ["Achromatopsia", "achromatopsia"],
];

function Swatch({ color, label }) {
  const css = hex(color);
  return (
    <div className="wb-swatch">
      <span className="wb-chip" style={{ background: css }} aria-hidden="true" />
      <code>{label || css}</code>
    </div>
  );
}

export default function ToolPalette({ onBack, initialPayload }) {
  const [text, setText] = useState("#e56537");
  const [other, setOther] = useState("#1a1a18");
  const [palette, setPalette] = useState([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (initialPayload?.kind === "color" && initialPayload.text) setText(initialPayload.text);
  }, [initialPayload?.token]);

  const color = useMemo(() => parseColor(text) || parseColor("#e56537"), [text]);
  const second = useMemo(() => parseColor(other) || parseColor("#1a1a18"), [other]);
  const ratio = contrast(color, second);

  function readImage(picked) {
    if (!picked) return;
    if (!mediaType(picked).startsWith("image/")) {
      setNote("That is not an image. A palette comes from a picture.");
      return;
    }
    const image = new Image();
    const url = URL.createObjectURL(picked);
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 220 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      setPalette(paletteFrom(data, 8));
      setNote(`${paletteFrom(data, 8).length} colours from ${canvas.width}×${canvas.height}`);
      URL.revokeObjectURL(url);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setNote("That image could not be decoded in this tab.");
    };
    image.src = url;
  }

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>COLOUR.TXT</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-row">
        <label className="tool-label" htmlFor="wb-colour" style={{ flex: "0 0 auto" }}>Colour</label>
        <input
          id="wb-colour"
          className="tool-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="#e56537, rgb(229 101 55), hsl(16 77% 56%)"
          spellCheck="false"
          autoComplete="off"
        />
        <FileDrop
          title="Image palette"
          description="Image formats · up to 100 MiB"
          buttonLabel="Choose an image"
          inputLabel="Read a palette from an image"
          accept={["image/*"]}
          onFiles={(files) => readImage(files[0])}
        />
      </div>

      <div className="wb-preview" style={{ background: hex(color) }} aria-label={`Preview of ${hex(color)}`} />

      <div className="wb-forms">
        {FORMS.map(([name, print]) => (
          <div key={name} className="wb-form">
            <span>{name}</span>
            <code>{print(color)}</code>
          </div>
        ))}
      </div>

      <h3 className="wb-h3">Tints, shades and the sheet's scale</h3>
      <div className="wb-strip">
        {tints(color).map((value) => <Swatch key={value} color={parseColor(value)} />)}
        {shades(color).map((value) => <Swatch key={value} color={parseColor(value)} />)}
      </div>
      <div className="wb-strip">
        {tailwindScale(color).map(({ step, hex: value }) => (
          <Swatch key={step} color={parseColor(value)} label={`${step} ${value}`} />
        ))}
      </div>

      <h3 className="wb-h3">Contrast</h3>
      <div className="wb-row">
        <label className="tool-label" htmlFor="wb-other" style={{ flex: "0 0 auto" }}>Against</label>
        <input
          id="wb-other"
          className="tool-input"
          value={other}
          onChange={(event) => setOther(event.target.value)}
          spellCheck="false"
          autoComplete="off"
        />
        <b>{ratio.toFixed(2)}:1 · {grade(ratio)}</b>
      </div>
      <div className="wb-band" style={{ background: hex(color), color: hex(second) }}>
        This sentence is set in one colour on the other.
      </div>
      <p className="wb-note">{gradient(color, second)}</p>
      <div className="wb-preview" style={{ background: gradient(color, second) }} aria-label="The two colours as a gradient" />

      <h3 className="wb-h3">Colour blindness</h3>
      <div className="wb-strip">
        {BLIND.map(([label, kind]) => (
          <div key={kind} className="wb-sim">
            <span className="wb-chip" style={{ background: hex(simulate(color, kind)) }} aria-hidden="true" />
            <span className="wb-chip" style={{ background: hex(simulate(second, kind)) }} aria-hidden="true" />
            <code>{label}</code>
          </div>
        ))}
      </div>

      {palette.length > 0 && (
        <>
          <h3 className="wb-h3">From the image</h3>
          <div className="wb-strip">
            {palette.map((entry) => <Swatch key={entry.hex} color={parseColor(entry.hex)} label={`${entry.hex} · ${entry.count}`} />)}
          </div>
        </>
      )}

      {note && <p className="wb-note" role="status">{note}</p>}
    </div>
  );
}
