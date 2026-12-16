"use client";
import { useEffect, useRef, useState } from "react";
import { bytes as humanBytes } from "../lib/nerd";
import { imagesToPdf, pdfInfo } from "../lib/pdf";
import { saveBlob } from "../lib/save";
import FileDrop from "./FileDrop";
import { mediaType } from "../lib/tools";
import { pdfImages, pdfPages } from "../lib/wasm/client";

/* ---------------------------------------------------------------------------
   TOOLS/ — PAGES.PDF

   Two directions and no upload. A stack of local images becomes one PDF, with
   each picture fitted to its own page; a PDF somebody already has is read for
   its version and its page count.

   The writer is in `lib/pdf.js`: it embeds each picture as the JPEG it already
   is, so nothing is re-compressed twice and no library is needed to write the
   four objects a page is.
   --------------------------------------------------------------------------- */

const TABS = ["Images to PDF", "Inspect"];

const SIZES = [
  ["a4", "A4 · 210 × 297 mm"],
  ["letter", "Letter · 8.5 × 11 in"],
  ["fit", "The picture's own size"],
];

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("That image could not be decoded."));
    element.src = url;
  });
}

export default function ToolPdfLab({ onBack, initialPayload }) {
  const [tab, setTab] = useState("Images to PDF");
  const [pages, setPages] = useState([]);
  const [size, setSize] = useState("a4");
  const [margin, setMargin] = useState("24");
  const [busy, setBusy] = useState(false);
  const [built, setBuilt] = useState(null);
  const [info, setInfo] = useState(null);
  const [note, setNote] = useState("");

  const urls = useRef([]);

  // Unmount, not every render: the pages in the stack are the same objects the
  // new array carries over, so a dependency on `pages` would revoke the
  // thumbnails that are still on screen.
  useEffect(() => () => {
    urls.current.forEach((value) => URL.revokeObjectURL(value));
  }, []);

  async function add(files) {
    const chosen = [...(files || [])].filter((file) => mediaType(file).startsWith("image/"));
    if (!chosen.length) {
      setNote("Those are not images. A PDF is made of pictures here.");
      return;
    }
    try {
      const made = [];
      for (const file of chosen) {
        const url = URL.createObjectURL(file);
        urls.current.push(url);
        const element = await loadImage(url);
        made.push({ id: `${file.name}-${file.size}-${made.length}`, name: file.name, url, w: element.naturalWidth, h: element.naturalHeight, bytes: file.size });
      }
      setPages((current) => [...current, ...made]);
      setBuilt(null);
      setNote(`${made.length} page${made.length === 1 ? "" : "s"} added. ${pages.length + made.length} in the stack.`);
    } catch (error) {
      setNote(String(error?.message || error));
    }
  }

  async function build() {
    if (!pages.length) {
      setNote("Add at least one picture first.");
      return;
    }
    setBusy(true);
    setNote("Laying the pages out…");
    try {
      const drawn = [];
      for (const page of pages) {
        const element = await loadImage(page.url);
        const scale = Math.min(1, 2000 / Math.max(element.naturalWidth, element.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(element.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(element.naturalHeight * scale));
        const context = canvas.getContext("2d");
        // A JPEG has no alpha, so a transparent PNG would otherwise come out
        // black on the page: the white goes on first.
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(element, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
        if (!blob) throw new Error("The browser would not encode that page.");
        drawn.push({ width: canvas.width, height: canvas.height, data: new Uint8Array(await blob.arrayBuffer()) });
      }
      const data = new Uint8Array(drawn.reduce((total, page) => total + page.data.length, 0));
      const offsets = new Uint32Array(drawn.length);
      const lengths = new Uint32Array(drawn.length);
      const widths = new Uint32Array(drawn.length);
      const heights = new Uint32Array(drawn.length);
      let at = 0;
      drawn.forEach((page, index) => {
        offsets[index] = at;
        lengths[index] = page.data.length;
        widths[index] = page.width;
        heights[index] = page.height;
        data.set(page.data, at);
        at += page.data.length;
      });
      let bytesOut;
      let writer = "JavaScript fallback";
      try {
        const result = await pdfImages({
          data,
          offsets,
          lengths,
          widths,
          heights,
          size: { a4: 0, letter: 1, fit: 2 }[size] ?? 0,
          margin: Number(margin) || 0,
        });
        if (!result.pdf?.length) throw new Error("The Rust PDF writer returned no data.");
        bytesOut = result.pdf;
        writer = result.engine === "wasm" ? "Rust" : "JavaScript worker";
      } catch {
        bytesOut = imagesToPdf(drawn, { size, margin: Number(margin) || 0 });
      }
      const blob = new Blob([bytesOut], { type: "application/pdf" });
      setBuilt({ blob, bytes: blob.size, count: drawn.length, first: drawn[0] });
      setNote(`${drawn.length} page${drawn.length === 1 ? "" : "s"} · ${humanBytes(blob.size)} · ${writer} · written in this tab`);
    } catch (error) {
      setNote(String(error?.message || error));
    } finally {
      setBusy(false);
    }
  }

  async function inspect(file) {
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const found = pdfInfo(bytes);
      // Two numbers, on purpose: `lib/pdf.js` reads the page objects and the
      // count the file declares, and the engine walks the object tree with a
      // real parser. A file that disagrees with itself is worth seeing rather
      // than picking one answer and hiding the other.
      const parsed = await pdfPages(bytes.slice()).catch(() => null);
      setInfo({ ...found, parsed: parsed ? parsed.pages : null, engine: parsed?.engine, name: file.name });
      setNote(`${found.pages} page object${found.pages === 1 ? "" : "s"} found in ${file.name}.`);
    } catch (error) {
      setInfo(null);
      setNote(String(error?.message || error));
    }
  }

  useEffect(() => {
    if (!initialPayload?.file || initialPayload.kind !== "pdf") return;
    setTab("Inspect");
    void inspect(initialPayload.file);
  }, [initialPayload?.token]);

  return (
    <div className="wb">
      <div className="wb-head">
        <button type="button" className="px-btn" onClick={onBack}>← Folders</button>
        <b>PAGES.PDF</b>
        <span>nothing leaves this tab</span>
      </div>

      <div className="wb-row" role="group" aria-label="PDF tabs">
        {TABS.map((name) => (
          <button key={name} type="button" className="px-btn" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>

      {tab === "Images to PDF" && (
        <>
          <div className="wb-row">
            <FileDrop
              title="Images for the PDF"
              description="Up to 20 images · 100 MiB total"
              buttonLabel="Add images"
              inputLabel="Add local images"
              accept={["image/*"]}
              multiple
              maxFiles={20}
              maxBytes={100 * 1024 * 1024}
              maxTotalBytes={100 * 1024 * 1024}
              onFiles={add}
            />
            {pages.length > 0 && <button type="button" className="px-btn" onClick={() => setPages([])}>Clear the stack</button>}
          </div>

          {pages.length > 0 && (
            <ul className="wb-thumbs">
              {pages.map((page) => (
                <li key={page.id}>
                  <img src={page.url} alt={page.name} />
                  <code>{page.w}×{page.h}</code>
                </li>
              ))}
            </ul>
          )}

          <div className="wb-grid2">
            <div>
              <label className="tool-label" htmlFor="pf-size">Page</label>
              <select id="pf-size" className="tool-input" value={size} onChange={(event) => setSize(event.target.value)}>
                {SIZES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div>
              <label className="tool-label" htmlFor="pf-margin">Margin, in points {size === "fit" ? "(ignored)" : ""}</label>
              <input id="pf-margin" className="tool-input" value={margin} onChange={(event) => setMargin(event.target.value)} inputMode="numeric" />
            </div>
          </div>

          <div className="wb-row">
            <button type="button" className="px-btn" onClick={build} disabled={busy}>
              {busy ? "Building…" : "Build the PDF"}
            </button>
            {built && (
              <button type="button" className="px-btn" onClick={() => saveBlob(built.blob, "workbench.pdf")}>
                Download · {humanBytes(built.bytes)}
              </button>
            )}
          </div>

          {built && (
            <dl className="wb-kv">
              <div><dt>Pages</dt><dd>{built.count}</dd></div>
              <div><dt>First page</dt><dd>{built.first.width} × {built.first.height}</dd></div>
              <div><dt>File</dt><dd>{humanBytes(built.bytes)}</dd></div>
            </dl>
          )}

          <p className="wb-note">
            Each picture is re-encoded once at up to 2000 pixels, then embedded as the JPEG it
            became. A4 and Letter fit the picture inside the margin; the last option makes the
            page the picture's own size.
          </p>
        </>
      )}

      {tab === "Inspect" && (
        <>
          <FileDrop
            title="PDF input"
            description="PDF · up to 100 MiB"
            buttonLabel="Choose a PDF"
            inputLabel="Choose a local PDF"
            accept={["application/pdf", ".pdf"]}
            onFiles={(files) => inspect(files[0])}
          />
          {info ? (
            <dl className="wb-kv">
              <div><dt>File</dt><dd>{info.name}</dd></div>
              <div><dt>Version</dt><dd>{info.version}</dd></div>
              <div><dt>Pages</dt><dd>{info.pages}</dd></div>
              <div><dt>Declared count</dt><dd>{info.count}</dd></div>
              {info.parsed !== null && (
                <div>
                  <dt>Parsed</dt>
                  <dd>{info.parsed || "unreadable"} · {info.engine === "wasm" ? "engine" : "engine, JS"}</dd>
                </div>
              )}
              <div><dt>Encrypted</dt><dd>{info.encrypted ? "yes" : "no"}</dd></div>
              <div><dt>Size</dt><dd>{humanBytes(info.size)}</dd></div>
            </dl>
          ) : (
            <p className="wb-note">A page count is read from the file's own page objects. Nothing is rendered and nothing is uploaded.</p>
          )}
          <p className="wb-note">
            A count is a header's claim until the pages are rendered, so an encrypted or repaired
            file can disagree with itself. Both numbers are shown when they do.
          </p>
        </>
      )}

      {note && <p className="wb-note" role="status">{note}</p>}
    </div>
  );
}
