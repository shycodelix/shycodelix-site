# Roadmap

The next pass, in the order it should be taken. Every item names the file it
touches and the check that proves it, so "done" is a command's output rather
than an opinion. Nothing here adds a runtime dependency.

## Performance

1. **A quiet field for a metered connection.** `components/ReaderField.js` and
   `components/ReaderAmbient.js` read `navigator.connection.saveData` and
   `prefers-reduced-data: reduce` and draw the still poster instead of the
   streaks, exactly as they already do for `prefers-reduced-motion`. Proof: the
   canvas is absent from the DOM under an emulated save-data profile in
   `scripts/motion-contract.mjs`.
2. **The lead picture is the LCP; say so.** `app/work/CaseStudy.js` sets
   `fetchPriority="high"` on the study's lead `<img>` (and keeps `decoding`
   async on the gallery); `app/work/CaseStudyList.js` leaves its rows lazy.
   Proof: the export check asserts one `fetchpriority="high"` per study page.
3. **No layout shift when a font swaps.** `app/layout.js` gives `localFont` the
   `adjustFontFallback` metrics its faces need, so the fallback occupies the
   same line box. Proof: a Playwright CLS measurement under 0.02 on `/` and
   `/work` in `scripts/a11y-audit.mjs` (or a dedicated `scripts/perf.mjs`).
4. **Budgets that notice growth, not only ceilings.** Add `404.html` and
   `links/index.html` to `BUDGETS`, write the current per-route KiB into
   `scripts/budget-baseline.json`, and fail `check-export` when a route grows
   more than 5% over its baseline instead of only over its ceiling.
5. **Keep the arcade out of the desktop's first load.** Confirm the four games
   and the chiptune engine sit behind `next/dynamic` in `components/Desktop.js`,
   and add a static-import assertion to `motion-contract.mjs` so a later edit
   cannot pull them into the initial chunk.
6. **One pointer listener.** `components/pointerDrift.js` and
   `components/PixelCursor.js` each add their own `pointermove`;
   `scrollTick.js` is the shared clock, so the pointer rides it too. Proof: a
   test that counts `pointermove` listeners after mount.

## UX & Motion

7. **The palette moves like the rest of the site.** `components/ReaderPalette.js`
   uses the reader's `--rd-motion-fast` / `--rd-motion-settle` tokens for the
   panel and scrim, and honours `prefers-reduced-motion`. Proof: no literal
   `transition` duration in `app/ReaderPalette.css` (export check reads the
   built sheet).
8. **A story you were reading is a place to come back to.** The work index
   remembers the last opened study in `sessionStorage` and offers it above the
   list; the palette's resting list gains the same row, labelled with the story
   title rather than a slug.
9. **The filter says what it did.** `app/work/CaseStudyList.js` announces the
   result count in a polite live region when a discipline or a query changes
   ("4 stories in Production"), so a screen reader hears the list change.
10. **`Esc` has one meaning per layer, everywhere.** Audit every overlay for the
    shared `pushEscape` (`components/escStack.js`): Start menu, right-click
    menu, tray panel, calendar, GOD_MODE, boss key, screensaver, Work.exe. A
    layer that still binds its own `keydown` is the bug.
11. **A motion switch the visitor owns.** The reader's display record gains
    `motion: "system" | "reduce"`, exposed in the HUD and the palette; the OS
    preference still wins when it asks for less. `CONTENT_STAMP` aside, nothing
    else changes; proof: `motion-contract.mjs` boots the reader with the record
    set to `reduce` and asserts no GSAP timeline is created.
12. **Case studies print.** `app/work/case-study.css` gains a print block: no
    trail chips, no sticky chrome, `break-inside: avoid` on figures, the lead at
    half scale, and the page's own URL in the footer. Proof: a Playwright
    `emulateMedia({ media: "print" })` screenshot comparison in CI.
13. **The desktop can be linked to.** `?win=notepad` opens that window on load
    (unknown values fall back to the desk with a ShyBot line), written with
    `replaceState` as windows open and close. Proof: a `test-worker`-style pure
    function plus a desktop smoke flow in `scripts/workbench-browser.mjs`.
14. **A 404 that remembers.** `app/not-found.js` puts the last opened study
    above the static three, read from the same `sessionStorage` key as item 8,
    and keeps working with no storage at all.

## Data & Automation

15. **Health covers the feeds.** `sites-static/serve.js` reports
    `feed: "present" | "missing"` and the snapshot's `contentStamp` beside the
    home and sitemap checks; `scripts/test-worker.mjs` asserts both a healthy
    and a degraded response.
16. **The feeds are checked against the record, not each other.**
    `scripts/check-export.mjs` imports `caseStudyOrder` (through
    `scripts/import-shim.mjs`) and fails when either feed's item count differs
    from it, so two generators drifting together is still caught.
17. **A date per story.** `app/work/case-studies.js` records gain an optional
    `updated` date; `scripts/content-feed.mjs`, `app/sitemap.js` and the
    `Article` JSON-LD use it, falling back to `CONTENT_STAMP`. A feed reader can
    then tell which story changed.
18. **The trend brief has to parse.** `.github/workflows/trends.yml` commits
    `trends/<date>.md` only when it has a title, a date and at least 400 words;
    otherwise the run keeps the file as an artifact and fails loudly.
19. **A weekly live check.** A workflow runs
    `npm run check:seo:live -- https://shy-jble.freemilk.app` on Mondays and
    opens one issue on failure (closing it when the next run passes). It stays
    out of `ci.yml`, because a deploy that is down is not a commit that is bad.
20. **`check:seo:live` reads the feeds too.** Assert both feed content types,
    the story count, and that each item's URL returns 200 — the one check that
    sees the deployed host rather than the export.
21. **Dependabot, quieter.** Group minor and patch updates per ecosystem into
    one pull request a week, keep the Next/React majors held back, and pin the
    Actions to SHAs.

## SEO & Accessibility

22. **Feed autodiscovery on every route.** Next merges page metadata shallowly,
    so each page that declares a canonical also names `FEED_TYPES`: `/os`,
    `/os/desktop`, `/links` and all seven studies. A shared `lib/feed.js` import
    keeps it one line per page.
23. **`robots.txt` names the canonical host and the sitemap** (it does) and a
    `Host:` line is intentionally absent — document why in `app/robots.js` so it
    is not "fixed" later.
24. **The palette is a real combobox.** `aria-haspopup="listbox"`,
    `aria-describedby` for the key legend, and `aria-labelledby` on the listbox.
    Proof: `scripts/a11y-audit.mjs --strict` with the palette open.
25. **Audit the overlays, not only the pages.** `a11y-audit.mjs` opens the
    palette, the desktop Start menu, the tray panel and the boss key before
    running axe, and covers `/404` and the 320px reflow there too.
26. **Contrast for the new copy.** Add `.cs-fresh`, the palette's failure line
    and the 404 list to `scripts/contrast-audit.mjs` in both themes and under
    `--contrast-more`.
27. **The skip link lands on focus, not on scroll.** Confirm every route's
    `#content` target takes focus (it does on the reader); add the same
    `tabIndex={-1}` to `/links` and `/os` if missing, and assert it in
    `check-export`.
28. **One canonical per story in the feed.** `<guid isPermaLink="true">` already
    matches the page URL; assert it equals the `<link>` in `check-export` so a
    copied item never points somewhere else.

## Developer Experience

29. **A `verify` that says what passed.** `npm run verify` prints one line per
    step with its duration, and a final PASS/FAIL line — the CI log is read from
    its tail.
30. **`check-export --json`.** Machine-readable output plus `--only=<check>` so
    one failure can be reproduced without the whole sweep.
31. **`scripts/check-links.mjs`.** Serve the export with
    `scripts/serve-static.mjs`, crawl every internal link two levels deep, and
    report dead ends — including the case-study `next` chain wrapping correctly.
32. **ESLint earns its keep.** Add `react-hooks/exhaustive-deps` (warn) and
    `no-unused-vars` (error) to `eslint.config.js`, then fix what it finds.
    Currently only parse errors are caught, which is how a duplicate export got
    through the editor to CI.
33. **Pin the linter.** Move `eslint@9.39.2` into `devDependencies` so `npm run
    lint` needs no network and CI and the phone run the same binary.
34. **A pre-commit script, documented not installed.** `scripts/precommit.mjs`
    runs lint, the eight suites and `check:content`; `README` says how to wire
    it into `core.hooksPath` for anyone with a shell.
35. **README as a map.** Move the workbench, share-card and feed sections into
    `docs/workbench.md`, `docs/cards.md` and `docs/feeds.md`, and leave the
    README as routes, dev commands and the decisions that outrank taste.

## Done in the pass this file was written for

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
