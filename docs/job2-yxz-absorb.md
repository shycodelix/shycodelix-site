# Job 2: absorbing yanxinzhang.com, what changed and what is open

Status: partial. Corner labels changed in code. Nothing here was run: this session
had no shell, no npm and no browser capture of the changed routes.

## Measured on the reference (1280 x 800, desktop)

Read with the browser on `https://yanxinzhang.com/`, the fixed elements only:

| element | box | text | colour | z |
| --- | --- | --- | --- | --- |
| top bar | 1280 x 64 at (0, 0) | `yx`, `work` | transparent | 3 |
| bottom bar | 1280 x 64 at (0, 736) | `about`, `lab` | transparent | 3 |

Both bars have no background. The four labels are the reference's own set:
top-left `yx` (ours `shy*`), top right `work`, bottom-left `about`, bottom-right
`lab`. `refs/yxz-measured-1440.json` already holds the type values (Outfit
166/166, letter-spacing -6.64, weight 600; statement 36/54; accent #FE3C01).

## Changed

- `lib/corners.js` (new): the four labels as data, `shy*` `/`, `work` `/work`,
  `about` `/about`, `lab` `/os`, and `isCurrent()` for the route.
- `components/CornerBars.js`: renders the four from that list on every route.
  The early returns for `/os` and for the reader are gone. Before, the desk
  and the reader had no corner labels, and the brief asks for them on every
  route. The bottom-right `mail` label is replaced by `about` to match the
  reference.
- `app/editorial.css`: `.cb` z-index 3 to 9700, so the labels sit above the desk
  layers (`desktop.css` tops out at 9600). The 44 px minimum tap target is kept.
- `app/shy.css`: the fixed `body::after` band and the `.cb-bl, .cb-br` override
  are removed. Both gave the bottom pair a bar background.
- `app/reader-mode/reader.css`: the reader's own `body:has(.rv)::after` band is
  removed for the same reason. The bottom padding that keeps text clear of the
  labels stays.
- `scripts/test-reader.mjs`: the old assertion (a fixed band and the
  `.cb-bl, .cb-br` rule) is replaced by the new invariant: no band behind the
  labels, and the reader keeps bottom clearance.
- `lib/desktop/display.js` (new): the desk's three display modes as data —
  `normalizeDisplay`, `chromeFor`, `nextDisplay`, `frameFor` and
  `displayFromFullscreen`. Pure, so the gate drives every mode in Node.
- `lib/desktop/windows.js`: `SHORTCUTS.display` (⌘⇧F / Ctrl+Shift+F). Plain ⌘F
  stays the browser's find, which is why the chord needs the shift.
- `components/desktop/DesktopShell.js`: `data-display={settings.worldMode}` on
  the desk, a Control centre "Windows" group with one button per mode, and an
  effect that asks the browser for real fullscreen and follows its Esc back to
  windowed. The mode is `settings.worldMode`, which `packages/desktop` already
  stores in the desk's single localStorage entry — one setting, no reload.
- `app/desktop.css`: borderless drops the bar and the resizers, fullscreen lets
  the focused window fill the work area, both keep the window's own rect stored.
- `scripts/test-desktop-display.mjs` (new), added to `scripts/test.mjs`: the
  three modes, junk normalising to windowed, only windowed keeping the chrome,
  the cycle reaching all three and returning, fullscreen taking the work area,
  Esc falling back to windowed, and the chord not stealing ⌘F.

  - the four labels, their order and hrefs;
  - no early return in the component, so every route draws four;
  - a fast-check property that `isCurrent` never matches `/workshop` for `/work`,
    and that at most one label is current per route;
  - `.cb` keeps 44 px and sits above every `z-index` in `desktop.css`;
  - no `body::after` band in any of the three sheets.

## Not verified

- No test run. `npm test`, typecheck, eslint and `build:export` were not run.
- No capture at 390 or 1440 of `/`, `/work`, `/work/acadarena`, `/os` or the
  room. The labels on the desk and reader now overlap their chrome, and that has
  not been looked at.
- `app/tokens.css` still defines `--cb-band` and `--cb-ground`. Nothing reads
  them now, so they are left in place as dead tokens. Remove them after the
  capture pass.

## Open (not started)

- Remaining section rhythm, spacing and type scale on every route.
- The statement block, inline media inside the type, the display headings.
- The lab grid, and every hover and route transition.
- Desktop OS:
  - Spotlight: Cmd+Shift+K already fires (`lib/desktop/windows.js`, the
    handler takes K with or without Shift), so that item is covered by the
    existing key map. It is not covered by a test.
  - The display modes are built: windowed, borderless and true fullscreen, one
    setting in the store. Not verified on a screen: the fullscreen request and
    the `data-display` rules have not been looked at in a browser.
  - Window state in one localStorage entry across reloads: the desk writes
    `{ ...settings, session }` to `DESK_STORE_KEY` on every change and reads it
    back on mount. That is in the code; no reload test was run.
  - Tile file browser, drag, resize, z-order and close: present in
    `lib/desktop/windows.js` and `DesktopShell.js`, not checked this pass.
- Motion on every section, window and route: not audited.

## Four rules, for this pass

1. Speed: not measured. No before and after numbers were taken.
2. Deletion: removed the `/os` and reader early returns, the fixed bottom band
   in two sheets, and the `mail` label. About 22 lines out, about 60 in
   (the new module and test).
3. Property tests: `test-corners.mjs` holds the route property and the
   z-index and band checks. The display modes are covered by
   `test-desktop-display.mjs`: three modes, the cycle, the fullscreen frame and
   the Esc fallback. Each fix above has a line in one of the two.
4. Invariants: the labels are assumed to sit clear of the OS menu bar and dock
   by z-index alone. That is written here as a limit, not proven: a window
   dragged under a label is not checked.

## Follow-up: visible motion and Lab navigation

The reference for the Lab interaction is [Yanxin Zhang's Lab](https://yanxinzhang.com/lab).
The implementation uses Shy artwork and original CSS: translucent colour washes,
orbit linework, and direct file previews. It does not bundle the source site's
art, media or implementation.

## R-156 pass (2026-12-20): case collage, type rhythm, reveal and active chapter rail

Continuing the same pattern-only absorption on Andy's own content:

- **Spacing, type and editorial rhythm:** case-study chapter sections now use a
  wider column gap and vertical rhythm (`clamp(28px, 4.2vw, 56px)`), display
  headings at `clamp(1.55rem, 3vw, 2.65rem)` capped at 20ch, a larger ink-coloured
  opening paragraph per chapter, and a 62ch measure for body copy. The
  standfirst, chapter rail and stamp remain on their existing measured scales.
- **Collage:** archive frames in `st-gallery-collage` now sit on a staggered
  12-column field (`st-collage`): alternating 7/5 and 5/7 spans with offset
  second columns on wide screens, collapsing to one column at 56rem. Each frame
  keeps its own number chip `(01)…` and full caption.
- **Hover and reveal:** every chapter and every collage figure uses the existing
  `Reveal` primitive so content enters as it is reached, and collage images lift
  to 1.025 scale with their captions nudging 6px on hover/focus using the shared
  tokens; no new easing or duration was introduced.
- **Chapter rail state:** `ChapterRailSync` mirrors scroll position into the
  existing static rail with one `data-active="true"` / `aria-current="true"`
  link at a time, with a matching inset accent rule. Links remain plain local
  anchors and the rail works without JavaScript.
- **Route transitions:** the existing `RouteEnter` / `Template` enter animation,
  `/work` settle animation and `view-transition-name` on the case title stay in
  place; no transition was removed or reduced.
- **Contact and content:** all copy and artwork are Andy's existing archive and
  wording; the contact line stays `adam@glitch.inc`. No code, copy, logo,
  photography, media or implementation from yanxinzhang.com was copied, and the
  export check still fails on any reference URL.
- **Captures (1440×900 and 390×844, headless Chromium static export):**
  `qa/kanda-lounge-planter-{1440,390}.png` confirms the lounge planter, and
  `qa/case-chapter-rail-{1440,390}.png` plus `qa/case-collage-{1440,390}.png`
  record the chapter rail and collage at both widths. This is a visual/rhythm
  pass with **no speed claim**; speed is not the target here.

The editorial field is behind content on Home (intro, services and clients),
Work, every case-study header, About, Links and the Changelog. Existing Reader
canvas and room/game motion keep their own treatment. Decorative layers are
non-interactive, pause offscreen, and have a persistent background-motion
toggle. Scroll-linked accents no longer request frames while the page is idle.

To verify actual animation, narrow layouts and the pause control on a deployed
preview, run `node scripts/yx-motion-browser.mjs https://<preview>`. Local tests
and a preview are separate from confirmation that production has shipped.

## Follow-up: case-study chapter rail (R-151, 2026-12-19)

- `app/work/CaseStudy.js`: a `st-chapters` navigation sits before the body. It lists
  each section's number and heading as a local anchor (`#st-sec-<n>`) and each
  body section now carries the matching `id`. This adds the reference's
  editorial rhythm and long-page scanning without copying its text or layout.
- `app/editorial.css`: the rail is a responsive grid of 44 px targets. Hover and
  keyboard focus move the label 4 px and tint the row using `--dur-fast` and
  `--ed-ease`; no motion is removed. Sections keep `scroll-margin-top: 96px` so the
  anchor target clears the fixed corner bars.
- `scripts/test-case-chapters.mjs` (new, in `scripts/test.mjs`): checks the rail
  before the body, one link per section and matching anchor id for every case
  study, unique generated anchors with a fast-check property, local-only hrefs,
  token-based hover/focus styles and no `prefers-reduced-motion`. Passes 3/3;
  `npm test` 832 tests (831 pass, 1 skipped) and `check:motion` clean.
- Invariants: anchors are unique and local; the rail never links to or copies
  yanxinzhang.com; motion uses the shared tokens and the preference stays on.
- Speed: no speed target and no speed claim. Deletion: no existing code was
  removed; the rail and its test cannot be halved without dropping the markup,
  tokens or property test (+115/−0 across 4 files, approximate).
- Visual check: production export `/work/avante/` captured at 1440×1000 and 390×900
  with headless Chromium; the rail renders one `st-chapters` nav with 4 links
  (`#st-sec-01` first) and 4 matching section ids at both widths. The screenshots
  were saved outside the repo for review; spacing on the live host still needs a
  final human look.

## R-266 pass (2026-12-23 01:31 Manila): fixed editorial section folio

The editorial home now carries one quiet fixed section folio (`components/HomeSectionFolio.js`) built from the same local `editorialSections()` data as the hero index. It uses numbered markers and original section labels only, shows the active section as you scroll, and uses existing motion tokens. At 1440 it sits on the right rail; at 390 it becomes a compact 44 px marker strip above the corner labels with a bounded width so it does not cause horizontal overflow. No yanxinzhang.com text, code, media or outbound link was copied; motion stays on and no new easing/duration values were added. `scripts/test-home-folio.mjs` is part of `scripts/test.mjs`.

## R-275 pass (2026-12-23 04:20 Manila): second editorial pattern (chapter ledger)

Added `components/HomeChapterLedger.js` just after the hero. It turns the same local `editorialSections()` data into a two-column chapter ledger at 1440 and one column at 390, with original labels/markers, explicit `aria-label` names on every local link, 44 px targets, and shared motion tokens with motion on. No reference text, code, media or link is copied. `scripts/test-home-ledger.mjs` is in `scripts/test.mjs`.
