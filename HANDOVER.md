# Handover

Written at the point work stopped. `README.md` is the site's own documentation — routes, editing, the "deliberately not used" verdicts, the static mirrors, the CI. This file is only what a person picking the work up needs and the README does not say.

Live: [shy-jble.freemilk.app](https://shy-jble.freemilk.app) (canonical) and the static export mirror [shycodelix.vercel.app](https://shycodelix.vercel.app). Preview: `shy-jble--preview.freemilk.app`.

## CI is red, and on what

`33589c6` passed `Build the export` (49s, tests included) and failed both browser jobs:

1. **Motion contract crashed before its first check.** `scripts/motion-contract.mjs` read `browser.request.get(...)`, and `Browser` has no `request` — the API client is a request context of its own. It is `request.newContext({ baseURL })` now, disposed in `finally`. It then ran 16 checks: 15 pass and one failed, "closing the boss key gives focus back", because the check clicked the Start button — which opens its menu — instead of focusing it. It focuses it now.
2. **Contrast sweeps fail on the reader's orange**, for a reason with one shape: `--rd-reference-orange` (#ff4a00) is 3.37:1 on white, and it was used as a *text* colour and as a *background under a white label*. In `app/ReaderReference.css` the badge and the arrow label are `--rd-on-accent` (ink, 5.6:1), and every orange text — pressed filter, `view all work` hover, the mail link, the asterisk, the old signature, a study's links — is `--rd-accent-ink`. The tab colours (`--rd-tab-ink`: #ff4a00 / #145cff / #12a37f) are the indicator and the underline, and where they were small text — the rail's mark, a statement's index — the text-safe accent is used instead.
3. **The sweep was measuring transitions.** A scroll-linked reveal leaves most of a page at 0.12 opacity, so the audit now walks the page a screen at a time and judges each element from the step where it is on screen; it also skips masked text (`background-clip: text`) and lets a band over a photo keep a solid base colour, because a gradient is invisible to a background walk. The rest of that list is what the next run says.

**The rest of the failure list is unknown.** The log was read from its tail, and the audit printed its failures ascending, so only the *least* bad were visible (3.37–3.96:1); everything worse was above the cut. The audit now prints one line per element, worst last, so the next run's tail is the list to fix. `app/ReaderReference.css` also keeps the reader's dock labels white with `mix-blend-mode: difference` over the hero photographs, which is the first thing to suspect on that next list.

## Where it stopped

- Branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`, nothing uncommitted, nothing open on GitHub: no branch, no pull request.
- The last work on `main`: "Link the handover notes from the README and the site's own study" (this file and its two links), then the pass that made the worker's test land — the URL-to-file mapping, `npm test`, `lib/ask.js` and the terminal that uses it — then the work index (`lib/work.js`, its test, the trail back, the `BreadcrumbList`), the two browser-job fixes, the search and its filter counts, and the last pass: the share cards for the four studies without one and for `/work`, `og-sync --write`, the `cards.yml` workflow, the `BreadcrumbList` on `/os` and `/links`, the `ItemList` on `/work`, and Dependabot.

## Two things that are generated, and what is still red

- **The share cards.** `public/og/*.png` is build output committed, and `scripts/og-sync.mjs` verifies (default) or generates (`--write`); the set lives in `lib/cards.js`, and `.github/workflows/cards.yml` redraws and commits it on a push that touches a card source. `scripts/test-cards.mjs` holds the three places a card lives together.
- **The export.** `out/` and `.next/` are never committed; `check-export.mjs` reads `out/` and checks chunks, dead links, one `<h1>` per page, a `BreadcrumbList` beside every study's `Article`, and now every `<img src>` and `srcset` candidate.

**Still red as of `240ed5c`:** one test, `a colour prints as every form it is asked for` — named by `scripts/test.mjs`, which repeats failures after the summary. It is now four tests (`HEX`/`RGB`, `HSL`, `OKLCH`, `CMYK`), so the next run names the form rather than the family. Fix that one assertion before anything else; the contrast and motion jobs are skipped while the build is red.

## What the first run of the worker's test found

The test was written and then read against the source, and it would have died before its first assertion. Four reasons, all fixed:

1. **`scripts/test-worker.mjs` was ignored by git.** `.gitignore` carried a bare `test-*`, which matches at any depth, so the file on disk would never reach the repository and CI would stop on `Cannot find module`. It is `/*test-*` now — the debris that line was for lives at the root.
2. **`sites-static/serve.js` called `assetPathFor(pathname)` and nothing defined it** — in the default `fetch`, for every page and every chunk on the static mirror. As written, that worker throws for anything that is not `/api/shell` or `/profile`. The mapping is defined and exported now, and a test pins it: `/` → `/index.html`, a route with or without its slash → `<path>/index.html`, and anything with an extension in its last segment served as it is.
3. **One assertion contradicted `offlineAnswer`.** It asked `how fast is the fastest car in Cebu` and expected the last-resort answer, but `cebu` takes the location branch first. The question has no keyword now, which is the case the test is actually for.
4. **Node could not import either `.js` file.** `package.json` had no `"type"`, so a `.js` file with `export` in it is CommonJS to Node and the runner dies on `Unexpected token 'export'`. The repository is `"type": "module"` now, which every file in it already was. That is the only change in the pass whose risk reached beyond the tests, and the export build is what checked it.

`npm test` has run in CI: `Build the export` passed on `d239a2e` and again on `33589c6` (49s), and it runs the tests before the build, so all three suites — worker, ask, work — are green there.


## How anything gets verified from here

There is no shell on this device, so nothing below was ever run locally:

- `publish_preview` — the build check. It does not look at the page. A build that publishes can still be a blank page.
- `Run` — the user's preview. Visual QA has been the user's throughout; do not loop on inspecting pages.
- `github_checks` (`action: status`, `ref: main`) — the only place tests actually run: `ci.yml`'s `Build the export`, `Contrast sweeps` and `Motion contract`, and `trends.yml` on the 1st at 06:00 UTC.
- `npm test`, `npm run build`, `npm run serve:out`, `npm run check:export`, `npm run check:contrast` are the same steps on a computer (the sweeps use a local Chrome where there is one). `npm test` is the only one of them that never needs a browser, so it is the one to run first on a computer.

**Verified in CI:** `Build the export` passed on `d239a2e` (55s) and on `33589c6` (49s) — that is `npm test` (three suites), `next build`, `scripts/check-export.mjs` (chunks, dead links, sitemap entries, one `<h1>` per page, `Article` on every study) and the artifact upload.

**Not verified:** every assertion in `scripts/motion-contract.mjs` after the line that crashed — `robots.txt` as `text/plain`, `sitemap.xml` as XML naming `/work/shycodelix-site`, the focus checks and the accessible-name checks — and every contrast sweep. Both jobs are red; the run on the fixes above is unread.

## Where things are

- `app/data.js` — every record the three surfaces read. `app/videos.js` — the clips archive. `app/work/case-studies.js` — the studies and their order.
- Reader: `app/reader.js` (body, all sections) and `app/v2-reader.css` plus its later passes. `components/readerTabs.js` is the numbering map — `READER_SECTIONS` is the single place a section number is decided, so adding or moving one is one entry there.
- Desktop: `components/Desktop.js` is the shell (windows `DEFS`, Start, tray, wallpaper, snap zones); every other `components/*.js` under it is one window or one prop; `app/pixel-os.css` is all of their styling.
- Creator room: `components/CreatorRoom.js`, `app/creator-room.css`. The reader's `03 lab` shows its live monitor through `components/LabMonitor.js`, never the room itself.
- The three folders: `components/Tools.js` (the workbench: one registry, a search, a lucky button, a smart drop/paste surface and three panels — `ToolPalette`, `ToolRaster`, `ToolStudio`), `components/Games.js`, `components/Memes.js`.
- The worker: `sites-static/serve.js` — the URL-to-file mapping (`assetPathFor`), the `ASSETS` routing, the `/profile` 308, the `POST`-only `/api/shell`, the two lanes (keyed OpenAI, keyless Pollinations), `offlineAnswer`, `limit`. `app/api/shell/route.js` cannot exist in a static export; this file is that handler. `sites-worker.js`, `simple-worker.js` and the `wrangler*.jsonc` names are gitignored deploy debris — check which entry point is actually deployed before editing the worker, because `sites-static/wrangler.jsonc` names `serve.js` and the root `wrangler.jsonc` names `.open-next/worker.js`.
- `lib/ask.js` — the terminal's model as a service: one POST to `/api/shell`, the fifteen-second clock, a caller's cancel folded into the same clock, a per-visit cache of twelve answers, and a status for every way it can fail (`ok`, `cached`, `blank`, `empty`, `timeout`, `offline`, `notWired`, `limited`, `server`, `malformed`). It never throws; `components/Terminal.js` prints `reply` or `message`, whichever came back.
- `lib/work.js` — the work index's four decisions, all pure: the disciplines (read from the studies), which studies one shows, whether an address's `?discipline=` names a filter that exists, and the reading time and year a row offers. `app/work/CaseStudyList.js` holds only the chosen filter; the reader's work section uses the same component and the same module. An empty list is a state with a reset, and an unknown filter is dropped from the address.
- Scripts: `check-export.mjs` (chunks resolve, one `<h1>` per page, sitemap entries resolve, `Article` on every study), `motion-contract.mjs` (the reduced-motion decisions, focus, accessible names), the three contrast sweeps, `serve-static.mjs` (the mirror's MIME map, `.txt` and `.xml` included), `test-worker.mjs` (the worker's routes, the mapping, the facts answer, the throttle), `test-ask.mjs` (every status `lib/ask.js` can return, against a fake network) and `test-work.mjs` (the index's four decisions).

## Rules that hold, and why

- **Commit and push every change automatically.** The user asked for this and the history is one commit per decision, in sentence-case imperative ("Serve robots and the sitemap as the files they are").
- **Never mention Tailwind, Framer Motion, shadcn, Radix, lucide, anime.js or TanStack again.** The user asked for this twice. The README's verdicts stand as written; do not re-open the subject.
- **Do not re-add `NIGHT_RUN.EXE`.** The racer was removed on purpose, everywhere — route, component, CSS, icon, achievement, palette entry, lab link, README. `/racer` 404s by design.
- **Reader motion is never reduced.** `components/ReaderMotionConfig.js` stamps `data-rd-motion="full"`, and CI asserts it under `reducedMotion: "reduce"`. The desktop is the opposite: under reduced motion it skips its boot and parks its ambience (clouds, pixel cursor, confetti) while keeping its stepped chrome.
- **Three folders, one rule.** `TOOLS` never opens a fake dialog, meme or screamer; the jokes live in `GAMES` and `MEMES`. A tool window has no fake error state.
- **Shortcuts are chosen for a browser.** `Ctrl+F4` closes a window because browsers keep `Ctrl+W`; `Alt+1–9` jumps rather than `Ctrl+1–9`.
- **Windows grow, never shrink.** A window body is designed at its width, so widening is `+`/`−` or the right-edge grip (which also grows height when pulled down), the width floor is `DEFS[id].w`, and a window with a set height scrolls inside its frame. Corners snap a window to a quarter of the desk; the top edge still maximises.
- **One `<h1>` per page, one canonical per route.** Both are enforced by CI and both have failed before.
- **An effect's dependency array is read before anything declared below it exists.** Depending on a `const` from further down is a `ReferenceError` that takes the whole route down on the static build. This has bitten twice.

## Open ideas, in the order they were proposed

Still open: `Article` `dateModified` is done (the `CONTENT_STAMP` in `next.config.mjs`), as are window-height resize, quarter-snap previews, the Start-menu search, the achievements filter, per-game score clearing, pausing games whose window is not on top, Tetris hold and ghost, the Snake wrap mode, a real "Empty" for the bin, remembering "skip boot" per session, the CPU meter, the `<img src>` resolution check, the bin test in the motion contract, the `prefers-contrast: more` sweep, the share card for `/work`, the cards set and its test, and Dependabot. A calendar that marks *days* with clips is still open for a data reason, not a code one: `app/videos.js` carries `{ month, title, id }` with no day, so the calendar's caption was corrected rather than marked. Also still open: a `Programs` submenu (the Start search narrowed the menu instead); live JSON validation; an image aspect lock and presets; a multi-line invoice; file→Base64; a password-strength joke in the generator; a First Load JS budget; `axe-core` (needs a real dependency, so it is a computer or a workflow step, not this phone).

Done since the list was written: the worker's test and `assetPathFor`, the terminal's service and its test, the work index's module and its test, the trail back from a story, the `BreadcrumbList`, `prefers-contrast: more` on the case-study sheet, and the desktop pass above (ghost, hold, wrap, filters, quarter snaps, height, CPU, search, skip-boot, the bin's real Empty and its test).

## Where this file is surfaced

`README.md` links it in its opening lines, and the site's own case study (`/work/shycodelix-site`) carries it in its "Source material" list at the foot of the page, under section `05 Notes for whoever picks it up` (`app/work/case-studies.js`). That is the only surface that mentions it: the reader is the CV and the desktop's windows are the joke, so neither links engineering notes. If this file moves, both of those links change with it — and the case-study link is a GitHub URL, so it only resolves once this file is on `main`.
