# Roadmap

The next pass, in the order it should be taken. Every item names the file it
touches and the check that proves it, so "done" is a command's output rather
than an opinion. Nothing here adds a runtime npm dependency.

## Performance & WASM

1. **Finish the wiring the crate already paid for.** `components/ToolImageLab.js`
   gets auto-trim from `image.trim` and a palette chip row from `image.palette`;
   `components/ToolMediaLab.js` gets its waveform from `audio.peaks` and its trim
   export from `audio.wav`; `components/ToolPdfLab.js` gets its page count from
   `pdf.pages`. All four ops exist in the crate, the worker and the fallback
   today, so this is a call site each, not new compute.
2. **A PDF writer in Rust.** `crates/shy-wasm-tools/src/pdf_ops.rs` gains
   `images_to_pdf(blob, lengths)`: JPEG passthrough as `DCTDecode`, anything else
   decoded and re-encoded, one page an image, a hand-built xref. `lib/pdf.js`
   stays as the fallback. Proof: a `cargo test` that re-reads the output with
   `lopdf` and finds the right page count.
3. **A wasm size budget.** `scripts/check-export.mjs` fails when
   `public/wasm/shy_wasm_tools_bg.wasm` exceeds 900 kB, and `wasm.yml` prints
   the size in its job summary so a growth is visible where it happened.
4. **Stream the module.** `Content-Type: application/wasm` for the wasm path in
   `public/_headers` and `vercel.json` (the worker already sets it), then drop
   the non-streaming fallback once the mirror is proven.
5. **Staleness instead of surprise.** `wasm.yml` builds and then
   `git diff --exit-code public/wasm` — failing when the committed artifact does
   not match the crate — rather than committing a new binary nobody reviewed.
   The share-card workflow already works this way with `og-sync --write`.
6. **A bounded pool.** Two workers, not one: a photograph and a diff at the same
   time should not queue behind each other. `lib/wasm/client.js` picks the idle
   one; the abort path still terminates only the thread it owns.

## UX & Motion

7. **The badge becomes an explanation.** Clicking `components/EngineBadge.js`
   opens a small panel: which engine, the last run's milliseconds and megapixels,
   and one sentence about what stays local. `aria-expanded`, focus return, and
   the shared `pushEscape` stack — no new listener.
8. **A progress line, not a spinner.** The worker posts `{ type: "progress" }`
   every 16 rows; `RASTER.TXT` draws a 1px bar under `.wb-stage`. A 12 MP image
   should look like work in progress, not like a frozen window.
9. **Say when the engine is the slow one.** `RASTER.TXT` shows a distinct line
   when `out.engine === "main"` ("this browser has no workers; the picture was
   processed on this thread") with a Retry that resets the client. A degraded
   engine is information, not an error.
10. **Diff that reads like an editor.** `STUDIO.TXT` gains a side-by-side toggle
    over the same rows, and a copy button for the unified text, reusing the
    clipboard-feedback pattern already in `components/ReaderPalette.js`.
11. **The desktop reacts once.** `client.js` publishes `busy` with the engine
    events; `components/ShyBot.js` says one line while a run is in flight. One
    state, one sentence, no polling and no second animation loop.

## Desktop OS / tools

12. **Deep links into the folder.** `?win=tools&tool=raster` on `/os/desktop`
    opens TOOLS/ on that panel; `lib/tools.js` gains `panelFrom(search)` with a
    unit test, and an unknown panel opens the folder rather than nothing.
13. **A cancelled job goes in the bin.** The recycle bin already holds closed
    windows; a run stopped by the 25 s ceiling drops `engine stopped` there, so
    the one place that records what happened keeps recording it.
14. **The machine window tells the truth.** `PC_SPECS.SYS` gains an `Engine` row
    reading the badge state and the last run's time — the same discipline as the
    RAM count being the number of open windows.

## SEO & Accessibility

15. **A busy surface is announced.** `.wb-stage` gets `aria-busy` while a run is
    in flight, and the timing line stays `role="status"`. Proof: `a11y-audit`
    opens RASTER.TXT with a run in progress at 320px.
16. **One keyboard rule per tool.** `R` re-runs the current raster, `S` toggles
    side-by-side in the diff; both are listed in the folder's shortcut row and
    the README, and neither fires while a field has focus.
17. **The folder is in the audit.** `scripts/a11y-audit.mjs` opens the desktop,
    opens TOOLS/, opens RASTER.TXT and STUDIO.TXT, and checks names, labels and
    the live regions — the surfaces axe has never seen.
18. **Contrast for the new chrome.** Add `.tools-engine`, the progress bar and
    the engine notice to `scripts/contrast-audit.mjs` on the pixel surface, in
    all three CRT modes and under `--contrast-more`.

## Developer Experience

19. **`npm run check:wasm`.** `scripts/check-wasm.mjs` validates the committed
    artifact without a build (magic bytes, that the glue exports `pipeline`,
    `diff_lines`, `trim_wav`, and the size), callable by hand and from
    `check-export` so CI needs no Rust.
20. **Rust tests that run where Rust runs.** `crates/shy-wasm-tools/tests/` for
    the block average, the dither bounds, the trim box, the WAV header and the
    diff row format; `wasm.yml` runs `cargo test` before `wasm-pack build`.
21. **A protocol version check that fails loudly.** The page compares
    `abi_version()` with `protocol.js` and, on a mismatch, logs one line and
    falls back rather than calling into a moved signature; `test-wasm` asserts
    the constant is still 1 in both places.

## Done in the two passes this file was rewritten for

- The palette searches the seven stories through the generated index, with a
  timeout, a shape guard, a failure line and a freshness label
  (`lib/feed.js`, `components/ReaderPalette.js`, `scripts/test-feed.mjs`).
- `public/feed.xml` and `public/feed.json` are generated from the same record,
  served with their own content types, declared for autodiscovery on `/` and
  `/work`, and validated by `check-export`.
- `/work` shows when the record changed and links the feed; the 404 offers three
  stories and the two other surfaces and is `noindex`.
- The duplicate export of the worker's answer-cache helpers, which stopped CI at
  lint on `21a8a30`, is fixed.
- `crates/shy-wasm-tools` implements the pixel pipeline, trim box, palette, line
  diff, waveform peaks, WAV trim, `SRT`→`VTT` and PDF inspection; the module
  worker, the shared protocol, the JS fallback and `lib/wasm/client.js` ship
  with it, `RASTER.TXT` and `STUDIO.TXT` use it, and `wasm.yml` builds it.
