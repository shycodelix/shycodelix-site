# Handover

Written at the point work stopped. `README.md` is the site's own documentation — routes, editing, the "deliberately not used" verdicts, the static mirrors, the CI. This file is only what a person picking the work up needs and the README does not say.

Live: [shy-jble.freemilk.app](https://shy-jble.freemilk.app) (canonical) and the static export mirror [shycodelix.vercel.app](https://shycodelix.vercel.app). Preview: `shy-jble--preview.freemilk.app`.

## Where it stopped

- Branch `main`, remote `origin` = `https://github.com/shycodelix/shycodelix-site`, working tree in step with `origin/main` as of the last fetch.
- Last pushed commit at the time of writing: **`7e011af`** "Link the handover notes from the README and the site's own study" — the commit that added this file. Everything the README describes is in it; the site builds and exports from it.
- Nothing is open on GitHub: no branch, no pull request.

**Uncommitted, on purpose, in the working tree:**

| File | What it is |
| --- | --- |
| `sites-static/serve.js` | one appended line, `export { offlineAnswer, limit };` |
| `scripts/test-worker.mjs` | new: seven `node:test` tests for the worker (`/profile` 308, `POST`-only `/api/shell`, an asset served, a 404, two facts answers, the throttle) |
| `.github/workflows/ci.yml` | one step in the `build` job: `node --test scripts/test-worker.mjs` |

They are left uncommitted because **the test would fail on the first run**, for three separate reasons. None of the three is hard; all three were found after the code was written and none has been fixed.

## Why that test cannot go in yet

1. **`scripts/test-worker.mjs` is ignored by git.** `.gitignore` line 92 is `test-*`, a bare pattern, so it matches at any depth and swallows `scripts/test-worker.mjs`. The file is on disk and would never be in the repository, so on a fresh checkout CI's new step fails with `Cannot find module`. Fix in `.gitignore`: scope that debris line to the root (`/*test-*`) or add `!scripts/test-worker.mjs` after it. Nothing else at the root matches `test-*`, so scoping it costs nothing.

2. **`sites-static/serve.js` calls `assetPathFor(pathname)` and nothing defines it.** Line 260, in the default `fetch`, for every asset request — which is every page and every chunk on the mirror. This is not new work: the function was never there, so as written the worker throws `ReferenceError: assetPathFor is not defined` for anything that is not `/api/shell` or `/profile`. Either the deployed worker is not this file (the deployment pieces are gitignored, see the `serve.js` note below) or the mirror is being served from a stale build. Whichever it is, `git grep assetPathFor` finds exactly one line: this call. Fix: define the mapping the export needs — `/` → `/index.html`, a path ending in `/` → `path + "index.html"`, a path with no extension → `path + ".html"`, anything else unchanged (`trailingSlash: true` in `next.config.mjs`, so directories are already `/dir/`).

3. **One assertion in the test contradicts `offlineAnswer`.** The test "the facts answer never leaves a question unanswered" asks `how fast is the fastest car in Cebu` and expects `/offline/i`. `offlineAnswer` matches `cebu` to the location branch first and returns `FACTS[0]`, so that test fails. Fix: ask something with no keyword at all (`how fast is the fastest car in the world`), which is the case the test is actually for.

The other four assertions were checked against the source and do hold: the 308 to `/`, the 405 with `allow: POST`, `/` served from `ASSETS` (`<h1>home</h1>`), `/nothing-here/` → 404, the three facts answers, and the throttle (eight asks pass for one address, the ninth does not, a second address is unaffected).

To land it: fix those three, then `node --test scripts/test-worker.mjs` (not possible on the phone this was written on — it only runs in CI, or on a computer), then `publish_preview`, commit, push, and read the run (`action: status`, then `action: logs` with the job id if `Build the export` fails; the contrast and motion jobs are skipped whenever the build fails).

## How anything gets verified from here

There is no shell on this device, so nothing below was ever run locally:

- `publish_preview` — the build check. It does not look at the page. A build that publishes can still be a blank page.
- `Run` — the user's preview. Visual QA has been the user's throughout; do not loop on inspecting pages.
- `github_checks` (`action: status`, `ref: main`) — the only place tests actually run: `ci.yml`'s `Build the export`, `Contrast sweeps` and `Motion contract`, and `trends.yml` on the 1st at 06:00 UTC.
- `npm run build`, `npm run serve:out`, `npm run check:export`, `npm run check:contrast` are the same four steps on a computer (the sweeps use a local Chrome where there is one).

**Unconfirmed:** the results of the last several CI runs were never read. On `b932965` only the Vercel deploy appeared, still running, with no CI job listed. The two assertions in `scripts/motion-contract.mjs` that came with the robots/sitemap work — `robots.txt` as `text/plain`, `sitemap.xml` as XML naming `/work/shycodelix-site` — have therefore never been seen green, and `scripts/check-export.mjs`'s sitemap-resolution pass has not either. Read `action: status` on `main` before assuming any of it.

## Where things are

- `app/data.js` — every record the three surfaces read. `app/videos.js` — the clips archive. `app/work/case-studies.js` — the studies and their order.
- Reader: `app/reader.js` (body, all sections) and `app/v2-reader.css` plus its later passes. `components/readerTabs.js` is the numbering map — `READER_SECTIONS` is the single place a section number is decided, so adding or moving one is one entry there.
- Desktop: `components/Desktop.js` is the shell (windows `DEFS`, Start, tray, wallpaper, snap zones); every other `components/*.js` under it is one window or one prop; `app/pixel-os.css` is all of their styling.
- Creator room: `components/CreatorRoom.js`, `app/creator-room.css`. The reader's `03 lab` shows its live monitor through `components/LabMonitor.js`, never the room itself.
- The three folders: `components/Tools.js` (eight workbench utilities), `components/Games.js`, `components/Memes.js`.
- The worker: `sites-static/serve.js` — the `ASSETS` routing, the `/profile` 308, the `POST`-only `/api/shell`, the two lanes (keyed OpenAI, keyless Pollinations), `offlineAnswer`, `limit`. `app/api/shell/route.js` cannot exist in a static export; this file is that handler. `sites-worker.js`, `simple-worker.js` and the `wrangler*.jsonc` names are gitignored deploy debris — the entry point that is actually deployed is worth confirming before editing the worker, because `wrangler.jsonc` here is a committed file and the debris names are not.
- Scripts: `check-export.mjs` (chunks resolve, one `<h1>` per page, sitemap entries resolve, `Article` on every study), `motion-contract.mjs` (the reduced-motion decisions, focus, accessible names), the three contrast sweeps, `serve-static.mjs` (the mirror's MIME map, `.txt` and `.xml` included), and `test-worker.mjs` (uncommitted).

## Rules that hold, and why

- **Commit and push every change automatically.** The user asked for this and the history is one commit per decision, in sentence-case imperative ("Serve robots and the sitemap as the files they are").
- **Never mention Tailwind, Framer Motion, shadcn, Radix, lucide, anime.js or TanStack again.** The user asked for this twice. The README's verdicts stand as written; do not re-open the subject.
- **Do not re-add `NIGHT_RUN.EXE`.** The racer was removed on purpose, everywhere — route, component, CSS, icon, achievement, palette entry, lab link, README. `/racer` 404s by design.
- **Reader motion is never reduced.** `components/ReaderMotionConfig.js` stamps `data-rd-motion="full"`, and CI asserts it under `reducedMotion: "reduce"`. The desktop is the opposite: under reduced motion it skips its boot and parks its ambience (clouds, pixel cursor, confetti) while keeping its stepped chrome.
- **Three folders, one rule.** `TOOLS` never opens a fake dialog, meme or screamer; the jokes live in `GAMES` and `MEMES`. A tool window has no fake error state.
- **Shortcuts are chosen for a browser.** `Ctrl+F4` closes a window because browsers keep `Ctrl+W`; `Alt+1–9` jumps rather than `Ctrl+1–9`.
- **Windows grow, never shrink.** A window body is designed at its width, so widening is `+`/`−` or the right-edge grip, and the width floor is `DEFS[id].w`.
- **One `<h1>` per page, one canonical per route.** Both are enforced by CI and both have failed before.
- **An effect's dependency array is read before anything declared below it exists.** Depending on a `const` from further down is a `ReferenceError` that takes the whole route down on the static build. This has bitten twice.

## Open ideas, in the order they were proposed

None of these were started: `Article` `dateModified` from the last content change (needs a build stamp, not `node:fs` in a worker bundle); resizing window height; quarter-snap previews; a `Programs` submenu and a Start-menu search; an achievements filter; per-game score clearing; pausing a game whose window is not on top; Tetris hold and ghost; a Snake wrap mode; a keyboard paddle for brick breaker; a calendar that marks days with clips; a real "Empty" for the bin; remembering "skip boot" per session; a CPU meter in the tray; live JSON validation; an image aspect lock and presets; a multi-line invoice; file→Base64; a password-strength joke in the generator; an `opengraph-image` PNG assertion; a `<img src>` resolution check in `check-export`; a bin test in the motion contract; contrast sweeps for `prefers-contrast: more` and for the desktop menu; a First Load JS budget; `axe-core`; Dependabot; `BreadcrumbList`; a share card for `/work`.

## Where this file is surfaced

`README.md` links it in its opening lines, and the site's own case study (`/work/shycodelix-site`) carries it in its "Source material" list at the foot of the page, under section `05 Notes for whoever picks it up` (`app/work/case-studies.js`). That is the only surface that mentions it: the reader is the CV and the desktop's windows are the joke, so neither links engineering notes. If this file moves, both of those links change with it — and the case-study link is a GitHub URL, so it only resolves once this file is on `main`.
