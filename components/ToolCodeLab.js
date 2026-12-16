"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ean13 } from "../lib/barcode";
import { MAX_BYTES, qrMatrix, qrSvg } from "../lib/qr";
import { saveBlob } from "../lib/save";

/* ---------------------------------------------------------------------------
   TOOLS/ — CODE.EXE

   Two squares and a stripe: a QR code for a link, and an EAN-13 for the thing
   that still needs a barcode. Both are drawn from modules this page computed,
   so the picture is the code rather than a picture of one.

   The QR holds 213 bytes at most. That ceiling is the file's, not the panel's —
   `lib/qr.js` says why — so the field counts bytes and says when it is full
   instead of writing a square that scans on one phone and not another.

   EAN-13 only. Code 128 needs a 107-entry pattern table, and a table written
   from memory is a barcode that beeps "no read" at a till.
   --------------------------------------------------------------------------- */

const TABS = ["QR", "EAN-13"];

const bytesOf = (text) => new TextEncoder().encode(String(text ?? "")).length;

export default function ToolCodeLab({ onBack, initialPayload }) {
  const [tab, setTab] = useState("QR");
  const [text, setText] = useState("https://shycodelix.vercel.app");
  const [scale, setScale] = useState("6");
  const [digits, setDigits] = useState("4006381333931");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (initialPayload?.kind !== "url" || !initialPayload.text) return;
    setText(initialPayload.text);
    setTab("QR");
    setNote("Pasted link is ready as a QR code.");
  }, [initialPayload?.token]);

  const qrCanvas = useRef(null);
  const barCanvas = useRef(null);

  const qr = useMemo(() => {
    try {
      return { matrix: qrMatrix(text) };
    } catch (error) {
      return { error: String(error?.message || error) };
    }
  }, [text]);

  const code = useMemo(() => {
    try {
      return { value: ean13(digits) };
    } catch (error) {
      return { error: String(error?.message || error) };
    }
  }, [digits]);

  // The square is painted from its modules: white behind, one filled rectangle
  // per dark module, with the four-module margin a reader needs to find an edge.
  useEffect(() => {
    const canvas = qrCanvas.current;
    if (!canvas || !qr.matrix) return;
    const unit = Math.max(2, Math.min(16, Number(scale) || 6));
    const quiet = 4;
    const side = (qr.matrix.size + quiet * 2) * unit;
    canvas.width = side;
    canvas.height = side;
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, side, side);
    context.fillStyle = "#000000";
    for (let y = 0; y < qr.matrix.size; y += 1) {
      for (let x = 0; x < qr.matrix.size; x += 1) {
        if (qr.matrix.modules[y][x]) {
          context.fillRect((x + quiet) * unit, (y + quiet) * unit, unit, unit);
        }
      }
    }
  }, [qr, scale]);

  // The barcode: 95 modules, the digits under it in the groups they are read in.
  useEffect(() => {
    const canvas = barCanvas.current;
    if (!canvas || !code.value) return;
    const unit = 3;
    const margin = 10;
    const barHeight = 92;
    const textHeight = 22;
    canvas.width = 95 * unit + margin * 2;
    canvas.height = barHeight + textHeight + margin;
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#000000";

    let at = margin;
    for (let i = 0; i < code.value.bits.length; i += 1) {
      const guard = i < 3 || (i >= 45 && i < 50) || i >= 92;
      if (code.value.bits[i] === "1") {
        context.fillRect(at, margin, unit, guard ? barHeight + 8 : barHeight);
      }
      at += unit;
    }

    context.font = "600 14px ui-monospace, Menlo, monospace";
    context.textBaseline = "top";
    const [lead, left, right] = code.value.groups;
    context.fillText(lead, margin + unit, barHeight + margin + 4);
    context.fillText(left, margin + 10 * unit, barHeight + margin + 4);
    context.fillText(right, margin + 52 * unit, barHeight + margin + 4);
  }, [code]);

  const copy = async (value, said) => {
    try {
      await navigator.clipboard.writeText(value);
      setNote(said);
    } catch {
      setNote("This browser will not copy without a click on the field itself.");
    }
  };

  const used = bytesOf(text);

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>CODE.EXE</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-row" role="group" aria-label="Code tabs">
        {TABS.map((name) => (
          <button key={name} type="button" className="px-btn" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>

      {tab === "QR" && (
        <>
          <label className="tool-label" htmlFor="cd-text">What the square says</label>
          <textarea
            id="cd-text"
            className="tool-area"
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={3}
            spellCheck="false"
            placeholder="A link, a line of text, a wifi blob"
          />
          <div className="wb-row">
            <label className="tool-label" htmlFor="cd-scale" style={{ flex: "0 0 auto" }}>Module {scale}px</label>
            <input
              id="cd-scale"
              className="tool-input"
              type="range"
              min="2"
              max="16"
              step="1"
              value={scale}
              onChange={(event) => setScale(event.target.value)}
            />
            <span className="wb-note">{used} of {MAX_BYTES} bytes</span>
          </div>

          {qr.error ? (
            <p className="tool-error" role="status">{qr.error}</p>
          ) : (
            <>
              <div className="wb-stage">
                <canvas ref={qrCanvas} width="200" height="200" aria-label="The QR code for this text" />
              </div>
              <dl className="wb-kv">
                <div><dt>Version</dt><dd>{qr.matrix.version}</dd></div>
                <div><dt>Modules</dt><dd>{qr.matrix.size} × {qr.matrix.size}</dd></div>
                <div><dt>Error correction</dt><dd>M, about 15% recoverable</dd></div>
              </dl>
              <div className="wb-row">
                <button
                  type="button"
                  className="px-btn"
                  onClick={() => {
                    qrCanvas.current?.toBlob((blob) => {
                      if (blob) saveBlob(blob, "qr-code.png");
                    }, "image/png");
                  }}
                >
                  Download the PNG
                </button>
                <button
                  type="button"
                  className="px-btn"
                  onClick={() => saveBlob(new Blob([qrSvg(qr.matrix, { scale: Number(scale) || 6 })], { type: "image/svg+xml" }), "qr-code.svg")}
                >
                  Download the SVG
                </button>
                <button type="button" className="px-btn" onClick={() => copy(text, "The text is copied, not the square.")}>Copy the text</button>
              </div>
            </>
          )}

          <p className="wb-note">
            Byte mode, error correction M, versions 1 to 10. A square holds 213 bytes; past that the panel says so rather than
            shrinking the text into a code that will not read.
          </p>
        </>
      )}

      {tab === "EAN-13" && (
        <>
          <label className="tool-label" htmlFor="cd-ean">Twelve digits, or thirteen with the check digit</label>
          <input
            id="cd-ean"
            className="tool-input"
            value={digits}
            onChange={(event) => setDigits(event.target.value)}
            inputMode="numeric"
            spellCheck="false"
            placeholder="4006381333931"
          />
          {code.error ? (
            <p className="tool-error" role="status">{code.error}</p>
          ) : (
            <>
              <div className="wb-stage">
                <canvas ref={barCanvas} width="305" height="124" aria-label="The EAN-13 barcode for these digits" />
              </div>
              <dl className="wb-kv">
                <div><dt>Digits</dt><dd>{code.value.digits}</dd></div>
                <div><dt>Check digit</dt><dd>{code.value.check}</dd></div>
                <div><dt>Modules</dt><dd>{code.value.bits.length}</dd></div>
              </dl>
              <div className="wb-row">
                <button
                  type="button"
                  className="px-btn"
                  onClick={() => {
                    barCanvas.current?.toBlob((blob) => {
                      if (blob) saveBlob(blob, `ean13-${code.value.digits}.png`);
                    }, "image/png");
                  }}
                >
                  Download the PNG
                </button>
                <button type="button" className="px-btn" onClick={() => copy(code.value.digits, "The digits are copied.")}>Copy the digits</button>
              </div>
            </>
          )}
          <p className="wb-note">
            The thirteenth digit is arithmetic, not a guess: twelve digits decide it, and a wrong one is named rather than
            quietly replaced.
          </p>
        </>
      )}

      {note && <p className="wb-note" role="status">{note}</p>}
    </div>
  );
}
