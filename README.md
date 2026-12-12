# shycodelix

The reader is the front door: `/` is the editorial, hiring-first version of the same person. `/os` is the retro desktop and the creator side of the site — the streaming rig, the overlay pack, the clips. `/links` is the link-in-bio page.

Production: the Freebuff Sites project `shycodelix-site` — [production](https://shycodelix-site-reader-motion-review-4e4c6q.freebuff.site) and [preview](https://shycodelix-site-reader-motion-review-4e4c6q-preview.freebuff.site) — published from `deploy.json`.
[`shy-jble.freemilk.app`](https://shy-jble.freemilk.app) is retired: it still answers, with a build from November, and nothing in this repository deploys it any more.

`HANDOVER.md` sits beside this README: where the work stopped, what is uncommitted and why, and what has not been verified. It is linked from the foot of the site's own case study (`/work/shycodelix-site`, in "Source material"). This README explains how the site works; that file explains what it does not know yet.

## Routes

| Route | What it is |
| --- | --- |
| `/` | **Reader mode.** The serious CV: summary card, verified profiles, selected work, experience, capabilities, Avante, career strip, setup, contact. Two reading surfaces (dark by default, light on request; a stored sepia preference migrates to dark), A-/A/A+ text size with a reset — set on the document root, so it moves the whole page and carries into print — a quiet-field switch for the animated ground, a ⌘K command palette over everything, an interface sound that is off until asked, a section rail that keeps its chapter hint on a second row on a phone, interludes, print-friendly. |
| `/work` | **Work index.** Six case studies in reading order, linking through to each, with a reading estimate and the year counted from the copy each one carries. |
| `/work/red-bull-wings-cup`, `/work/pubg-mobile`, `/work/lilith`, `/work/ti11`, `/work/vcl-ph`, `/work/avante` | **Case studies.** Event operations, campaign editing and creator reels, alongside the existing team and production work. Includes local WebP media, source folders and embedded clip previews where available. |
| `/os` | **The lab.** The creator room: desk props, a live monitor running the Pixels-3 scenes with the PNGTuber rig, a canned chat rail, and a playable aim trainer. The monitor boots the desktop. |
| `/os/desktop` | **The OS.** An 8-bit pixel desktop: square window chrome, stepped animations, three CRT settings, three wallpapers, a chiptune soundboard with a taskbar mute, a pixel cursor, Snake, brick breaker, Tetris, a pixel Winamp of synthesised loops, a hardware-monitor window, a local high-score wall, a log of the secrets, four savers, a boss key that covers the desk, the ShyBot desktop buddy and a joke virus window. Shows the POST boot sequence on launch unless reduced motion is enabled, and has a share card of its own. |
| `/links` | **Links page.** Streams (Twitch / TikTok / Kick / YouTube), socials, Avante, tips, verified profiles. Built to be pasted in a bio. |
| `/profile` | 308 redirect to `/`, so older résumé links keep working: from `next.config.mjs` on the host that runs the app, and from `sites-static/serve.js` on the static mirror, which carries no redirects of its own. |
| `/not-found` | The 404, as an XP error dialog, with one heading so a screen reader has the page it landed on. |

## The API the export cannot carry

The export is static, so the four routes that need a server live in `sites-static/serve.js` and ship with the Worker that serves them. The table below is generated from `scripts/api-docs.mjs` and held to the README on every push (`npm run check:api`), which is also what proves each documented path is one the worker actually answers — a contract for a route nobody serves is a table about nothing.

<!-- api:start -->

| Method | Route | Body | Answers with |
| --- | --- | --- | --- |
| `POST` | `/api/shell` | `{"question": "are you available?"}` | `{"reply": "…", "source": "model", "cachedAt": 1767225600000}` |
| `POST` | `/api/chat` | `{"bot": "freemilk", "prompt": "who are you?", "rtk": true, "pinned": "auto"}` | `{"reply": "…", "route": {"id": "groq:…", "tier": 1}, "mode": "auto-rotate", "hops": 1, "tokensSaved": 38, "sponsor": {"label": "…"}}` |
| `GET` | `/api/llm/health` | `—` | `{"mode": "auto-rotate", "providers": [{"id": "…", "state": "ready", "ok": 12, "fail": 0}], "cooling": [], "recent": []}` |
| `GET` | `/api/health` | `—` | `{"status": "ok", "checks": {"home": 200, "sitemap": 200}, "snapshot": "present", "llm": {"lanes": 1, "ready": 1}}` |

- **`/api/shell`** — cmd.exe's brain. Cached per isolate for fifteen minutes; a provider that is down falls back to the facts, and `source` says which answered.
- **`/api/chat`** — FREEMILK_AI.EXE. `pinned` names one lane (the visitor's choice); `auto` rotates the pool. `hops` is how many lanes were actually asked.
- **`/api/llm/health`** — Which lanes exist, which are cooling and for how long, what each has done, and the last twenty hops.
- **`/api/health`** — Can this deployment serve the site, and can it answer a question. 503 when the export cannot serve itself.

<!-- api:end -->

Every one of them answers `no-store`: a badge or a monitor must never read a cached verdict.

## Windows on the desktop (`/os`)

`about_me.txt` · `stream_kit.exe` (OBS scenes, chat box, PNGTuber model) · `it_was_lag.mp4` · `Media Player` · `Stream.cal` · `definitely_not_homework` (photos, split into **Me** and **Team**) · `Avante.exe` · `Links.exe` · `TOOLS` · `GAMES` · `MEMES` · `My PC` on the desktop. The rest — `Work.exe`, `GG.exe`, `Setup.ini`, `PC_SPECS.SYS`, `README.TXT`, `cmd.exe`, Notepad, Task Manager, `(C:)`, `Do not open.exe`, Recycle Bin, and the `.EXE` toys — live in the Start menu, or inside one of the three folders.

- **Three folders, one rule** — `TOOLS`, `GAMES` and `MEMES` are on the desktop so the practical, the arcade and the parody are separated by folder rather than by promise: `TOOLS` holds the four utilities, `GAMES` holds Snake, brick breaker, Tetris, Minesweeper and `TOUCH_GRASS.EXE`, and `MEMES` holds `SKULLMUG_TV.EXE` (seven deadpan lines from a low-poly skull with a mug for a head, kept in its own window), `NOT_A_VIRUS.EXE`, `LOOK_BUSY.XLS`, `SCREEN_SAVER.SYS`, `ACHIEVEMENTS.EXE`, `HIGH_SCORES.EXE` and `WINAMP_8BIT.EXE`. A game and a tool never share a menu, and the tools windows never carry a fake dialog, a prank or a screamer.

- **Pixels and sound** — the desktop is an 8-bit shell: square window chrome, `steps()` animations, three CRT settings (soft, hard, off), three pixel wallpapers (hills, vaporwave grid, midnight), a pixel cursor of its own, and a procedural chiptune soundboard (clicks, window blips, error buzzes, game SFX) with one mute in the tray. Nothing is loaded from a file and nothing is downloaded; a browser that refuses an `AudioContext` leaves the OS silent rather than broken. The pixel faces are kept for decoration only — window titles, labels, arcade numerals — while everything that carries a sentence is set in DM Sans, and the scanline layer is light enough to read through: a joke about a 2001 machine, not a test of eyesight. The tray's `Text M / L / S` button moves every reading size at once, through one `--px-type` multiplier in `app/pixel-os.css`, and the choice is remembered.
- **SNAKE_032.EXE** — 20×20 pixel snake, three speeds, three snacks (can +1, burger +2, star +3), arrow keys/WASD, swipe on a phone, and a per-speed `localStorage` best.
- **BRICK_BREAKER.EXE** — canvas brick breaker with a paddle, three lives, levels that rebuild and speed up, and a saved best score.
- **WINAMP_8BIT.EXE** — a pixel player whose four tracks are 16-step chiptune patterns synthesised in the browser, with an equaliser drawn from the same clock and one nod to a classic internet anthem.
- **Minesweeper** — easy/medium/hard, a first dig that is always safe, a timer, a smiley reset, and a flag mode so a tap can flag on a phone.
- **PC_SPECS.SYS** — the stream rig from `app/data.js`, in a hardware-monitor window.
- **ShyBot.exe** — the pixel desktop buddy: one-liners, a reaction to the window that just opened or to an error, pokes and a session dismiss.
- **NOT_A_VIRUS.EXE** — harmless fake popups inside its own window, with a close-everything button.
- **TETRIS_8BIT.EXE** — ten by twenty, seven blocks, wall kicks on rotation, a level every ten lines, and a saved best score.
- **HIGH_SCORES.EXE** — one wall for all four games, read from the keys each game writes: snake per speed, brick breaker, minesweeper per size, Tetris. It can clear them, and nothing leaves the browser.
- **ACHIEVEMENTS.EXE** — one record of every secret in the shell, kept in this browser only: the windows that are themselves a joke, the Konami code, the boss key, the savers, the games, and the reader's command palette, quiet field and interface sound. A secret not found is listed as `???`, so the count stays a number to chase rather than a wall of blanks, and one toast in the root layout (`components/AchievementToast.js`) announces it wherever it was found, with which one it was; the reader's palette says the same count on the page.
- **TOUCH_GRASS.EXE** — one prompt at a time: touch grass or one more queue. `G` and `Q` (or the arrows) answer, the window to answer narrows as the streak grows, the ping on the readout gets worse the longer you play, and the best streak stays in this browser.
- **SCREEN_SAVER.SYS** — four savers on one full-viewport canvas: flying toasters, a starfield, the logo bouncing off the edges, and rain of characters. Any key or a click wakes it, and nothing is downloaded.
- **LOOK_BUSY.XLS** — F9 covers the desk with a quarterly forecast nobody asked for. F9 again, Esc or Tab returns; every other key is swallowed while it is up, so a stray press never fires a shortcut behind it.
- **The lab is a doorway** — `03 lab` stays inside the reader and links to Avante Open World and the desktop rather than inlining them: the room is a full-viewport surface with its own scroll model and keyboard contract, so it keeps its own route (`app/reader.js`, `components/CreatorRoom.js`).
- **The district is Avante Open World** — `/os/?mode=room` walks it; `?mode=world` and `?mode=open-world` are aliases that keep old links alive. Controls, the pause-menu settings window, the two protagonists and the engine packaging are documented in [docs/AVANTE-OPEN-WORLD.md](docs/AVANTE-OPEN-WORLD.md).
- **TOOLS** — the local workbench, with eight categories, six workflows, nine in-folder panels and the eight original windowed tools. It routes pasted text and local image, audio, video, PDF and text files to the tool that reads them; nothing is uploaded, and `Work.exe` has a shortcut to the folder. The tools are documented below.
- **Tools stay tools** — the practical folder is kept apart from the parody: `TOOLS/` never opens a fake dialog, a meme popup or a screensaver over another window, while `NOT_A_VIRUS.EXE`, `LOOK_BUSY.XLS`, `SCREEN_SAVER.SYS` and the games keep their own windows and their own folders. A tool window has no shake, no scanline gag and no fake error state; the joke lives elsewhere.
- **LEVEL CLEARED** — a cleared level or a beaten record raises one pixel banner and confetti. The Konami code is the separate, louder one: it turns the whole shell rainbow.
- **One keyboard, one game** — three arcade windows all listen for arrows, so each game answers only while its window is the one on top (`components/desktopFocus.js`) — and each one pauses its pieces, ball or snake while another window covers it, re-reading the stack at most every 400 ms.
- **The tray on a phone** — Sound, Text, CRT and Wall fold behind one `Display` button below 700px and open in a panel above the clock; the clock never folds. Esc or a click outside closes it. The clock reads the time until it is pressed, then the date, the way XP put a calendar in the same corner. The mute, the wallpaper, the scanlines and the text size all survive a reload; only god mode does not, because a cheat that persists stops being a joke.
- **Where a dragged window will land** — dragging to an edge or the top shows a dashed zone where the window will snap, rather than snapping blind on release.
- **GOD_MODE.SYS** — the Konami code turns the shell rainbow *and* opens the one window that lists the other cheats: F9, F1, Ctrl+Shift+Esc, Ctrl+Alt+Del, the clock and the snap zones. A code found by accident can be learned; a cheat that only changes a colour is a cheat used once.
- **Ctrl+F4 closes the focused window**, the way it closed an MDI child; Ctrl+W is left alone because every browser keeps it for its own tab. Double-clicking the wallpaper minimises everything, the gesture XP had before "Show desktop" was a corner — nothing is closed, so the taskbar brings it back.
- **The overlays take the keyboard with them** — the boss key, the screensaver and `GOD_MODE.SYS` move focus into themselves and hand it back to whatever was focused before, so a full-screen overlay is not a hole in the tab order. The boss key also fills its forecast in cell by cell, because a finished spreadsheet looks like a file and a typing one looks like work. There are five savers: flying toasters, the starfield, the bounding logo, matrix rain and Mystify's mirrored polylines.
- **More contrast on request** — `prefers-contrast: more` brightens the OS face, darkens its rules and thickens its chrome, and in the reader it turns the hairlines and the soft copy into the ink, on whichever surface is chosen. It is adopted rather than stored.
- **The clock is a calendar** — pressing the tray time gives the date, and pressing the date opens `CALENDAR.EXE`: the month reads the clips archive (`app/videos.js`), so a month you streamed has the clips you uploaded, and a clip is one Drive link.
- **The bin holds closed windows** — closing one drops its title into `Recycle Bin`, where `Restore` opens it again, and `Empty Recycle Bin` now really empties it (restore first; emptied is emptied). `Minesweeper` has its chord back (Shift and click a satisfied number), the taskbar closes a tab on a middle click, the Start menu takes a letter to jump, and the reader's HUD closes on Esc. The creator room's monitor reads the real Cebu hour and copies the rig as text, and `1`–`6` open its first six props.
- **Every story has a next one** — the foot of each case study is a card for the next in reading order, and the printed sheet carries the date it was printed. Seven case studies, one of which is this site itself (`/work/shycodelix-site`): the reader, the desktop, the motion contract and the CI, in the same repository.
- **The right mouse button** — right-clicking the wallpaper opens the desktop menu (`Display`, change the wallpaper, show desktop, calendar), which closes on Esc or a click. A window keeps its own controls; the menu only ever opens on the wallpaper.
- **Small machine truths** — the tray's RAM is the number of windows that are open, not an invented one, and the CPU reading adds the one real input beside it: whether something busy is on top. A window can be grown by dragging its right edge (right for width, down for height), with `+` and `−` to widen and `Shift` with them to heighten, and never narrowed below the width its body was designed at; a window with a set height scrolls inside its frame. Dragging a window to a corner snaps it to a quarter of the desk, previewed while it drags. The calendar turns with the left and right arrows as well as its two buttons. The palette matches characters in order (`contast` finds `Contrast`), offers a link to the section the reader is in, and the reader says what was last uploaded to the archive.
- **The Start menu is searched** — the menu opens with a field: typing narrows the thirty entries, Enter opens the first match, `Esc` empties the field and closes. The letter-typeahead keeps working around it.
- **The boot is skipped once per session** — pressing `Skip boot` (or Esc) stamps the session, so a `Ctrl+Alt+Del` restart does not make the same visitor watch the POST again.
- **Tetris grew its two modern halves** — a ghost outline where the piece will rest, and a hold (`C`, the ⇄ button, one swap per piece). Snake has a `Wrap walls` chip that takes the walls off, and the score wall clears one game's record without touching the other three.
- **Nothing counts time you were not there** — the Minesweeper clock and the focus timer stop while the tab is hidden, and the touch-grass deadline moves by however long the tab was gone. The creator room's monitor opens on the scene its hour belongs to, and under reduced motion the desktop parks its clouds, cursor and confetti while keeping the steps it is a joke about.
- **A crawler gets the truth** — `app/robots.js` names the one canonical host, and `app/sitemap.js` lists the four surfaces and every case study from `caseStudyOrder`, so a new study is one line there. Every `<loc>` in the sitemap is resolved to a file in the export, every case study page still carries its `Article`, and every route declares its own canonical URL against the mirror. Each `Article` carries the record the page already shows — headline, year, tags, image, author, publisher, the repository and when it changed. `check-export` fails when `robots.txt` or `sitemap.xml` is missing, when a sitemap entry has no page, or when a case study has no `Article`; the motion contract fetches both files, asserts they are served as `text/plain` and XML, and that the sitemap names the studies. `scripts/serve-static.mjs` serves them with those same types, so the CI mirror answers a crawler the way the host it mirrors does. The work index keeps its discipline filter in the address (`/work?discipline=Production`), so a filtered index can be shared and survives a reload. `ask` in the terminal times out after fifteen seconds and names what went wrong (404, 429, nothing returned), because a shell that hangs without saying so is the one thing a terminal never does.
- **Arcade accessibility** — a canvas is invisible to a screen reader, so each game also says what happened in a polite live region (score milestones, a life lost, a level cleared, a solved minefield, the final score) and has its own `Pause` / `Resume` button.
- **Mobile budget** — the reader mounts roughly a dozen ScrollTriggers and a full-viewport grain pass. On a phone the field draws 26 streaks and 12 constellation nodes instead of 54 and 18, `ScrollTrigger` ignores the address-bar resize (`ignoreMobileResize`), and the canvas stops while the tab is hidden. The motion is unchanged; only the work behind it is.

- **The monitor in the lab** — the reader's `03 lab` shows the creator room's monitor live: three scenes cutting on their own clock, the model talking with the chat rail, and the scene's own caption. The room stays one click away, because inlining the room itself would put a full-viewport surface with its own scroll model and keyboard contract inside the reader (`components/LabMonitor.js`, `app/LabMonitor.css`).
- **A title bar maximises on a double-click**, like every desktop since 1995; the Start menu ends with the shell's keyboard shortcuts instead of leaving them in `aria-label`s.
- **Avante.exe** — the organisation, what it does, how it works, and where it's going. The rig panel reads the hour: the GPU is warmer and the fan louder the later it gets, because the render is due at 3am. It can also copy the rig as text, since the monitor is where a client asks for it, and `1`–`6` open the first six props from the keyboard.
- **Media Player** — 63 clips from the edits archive, grouped by month, played through Drive's preview embed. Nothing is bundled into the repo.
- **cmd.exe** — a working terminal: `help`, `open avante`, `neofetch`, `sudo hire-me`, history, `Esc` to empty the line and Ctrl+L to clear the screen. `ask` goes through `lib/ask.js`, which owns the fifteen-second clock, a per-visit cache (↑ then Enter answers at once) and one sentence for each way the model can fail: not wired into the build, rate-limited, a server error, no network, too slow, or nothing returned. One question is in flight at a time, and the window's output is a live region, so a screen reader hears the answer it would have read.
- **F1** — opens the hidden Clippy.exe helper. ShyBot.exe sits in the corner until dismissed. The desktop also has the Konami-code god mode, a recurring Windows Update alert, a quick POST boot screen with an optional chiptune chime, and Ctrl+Alt+Del, which still stops the machine.
- **Task Manager** — open windows can be ended from the Start menu, or with Ctrl+Shift+Esc; Windows Update cannot.

## FREEMILK_AI.EXE, and the free lanes

`FREEMILK_AI.EXE` sits on the desktop between `My PC` and `TOOLS`. It is a chat window whose first job is to keep working: the reply is tried against a pool of free endpoints, a lane that refuses or goes quiet is put on cooldown, and with no key at all the built-in responder answers from the same facts a model would have been given.

The rotation lives in `lib/llm/router.js` (pool, cooldown, RTK compression, one short clock per hop) and the personas in `lib/llm/bots.js` (their prompts and their offline answers). The browser imports the personas and the worker imports both, so a static deployment and a deployed worker say the same thing when nothing answers.

| Route | What it is |
| --- | --- |
| `POST /api/chat` | `{ bot, prompt \| messages, rtk, pinned }` → `{ reply, route, mode, hops, ms, tokensSaved, attempts, sponsor }`. Twenty messages per address per ten minutes. |
| `GET /api/llm/health` | The pool answering about itself: every lane that exists, which are cooling, how long they have left, and which one answered last. |
| `POST /api/shell` | `cmd.exe`'s `ask`, on the same rotation and the same facts, one bare question in and one line out. |

| Variable | Lane it turns on |
| --- | --- |
| `NINEROUTER_BASE_URL`, `NINEROUTER_MODEL`, `NINEROUTER_API_KEY` | A local [`9router`](https://github.com/decolua/9router) daemon, asked first (tier 0). Opt-in, because there is no localhost in a worker: unset means the lane does not exist rather than a six-second timeout on every reply. `NINEROUTER_AUTO=1` is the local dev shorthand for the default `http://localhost:20128/v1`. |
| `OPENAI_API_KEY`, `SHELL_MODEL` | The keyed lane the terminal already used, kept as tier 1. |
| `OPENROUTER_API_KEY` | Four `:free` models, rotated. |
| `GROQ_API_KEY` | `llama-3.3-70b-versatile` and `qwen-qwq-32b`. |
| `GEMINI_API_KEY` | `gemini-2.5-flash` through Google's OpenAI-compatible endpoint. |
| `CEREBRAS_API_KEY` | `llama3.3-70b`. |
| `HF_TOKEN` | `meta-llama/Llama-3.1-8B-Instruct` through the Hugging Face router. |
| *(none)* | The keyless Pollinations lane, and behind it the built-in responder. This is what a keyless deployment runs on. |

A lane that answers 429, a 5xx or nothing at all within six seconds is dropped for ninety seconds, doubling per repeat up to fifteen minutes, and the next healthy lane is asked in the same request — a throttled provider costs a hop, never a dead window. `RTK Token Saver` trims filler phrases, repeated lines, blank-line runs and turns older than eight exchanges before the request is sent, and the window shows what that saved.

### Running the tier-0 lane locally

The local daemon is the quickest way to watch the rotation work, because it answers in milliseconds and can be stopped on purpose. It needs no Worker, no key and no deploy:

1. Run [`decolua/9router`](https://github.com/decolua/9router) so it listens on `http://localhost:20128/v1`.
2. Ask the router directly:

```bash
NINEROUTER_AUTO=1 node --input-type=module -e '
  const { runChat } = await import("./lib/llm/router.js");
  const out = await runChat({
    env: process.env,
    messages: [{ role: "user", content: "say hi" }],
    fallback: () => "the built-in responder",
  });
  console.log(out.route, out.hops, out.mode);
  console.log(out.reply);
'
```

`route` should name `9Router local` at tier 0 with `hops: 1`. Stop the daemon and run it again: the hop is abandoned at its six-second clock, the lane goes on cooldown, and the reply comes back with `mode: "local"`, `route.tier: 2`. That second run is the behaviour every keyless deployment gets for free.

`npm run check:llm` runs the rotation's own suite (rotation, cooldown, compression, personas, both routes) without a network, and it is part of `npm run verify` and of CI's build job.

Keys are read from the deployment's environment and never from the repository. On the Sites deployment they belong in **Sites → Secrets**; on a local worker, `NINEROUTER_BASE_URL` is the only one needed to talk to a daemon on the same machine.

The four personas are selectable with `@handle`: `@freemilk` (the facts), `@shybot` (the desk), `@xx_skull_mug_xx` (locked to `MEMES/` and `SKULLMUG_TV.EXE`, and it refuses tool questions outright), `@avanteops` (checklists) and `@clipfarm` (FFmpeg, one command per line). The `SPONSORED DEV TOOL` chip under a reply is matched to the topic of the question and is never a paywall: every answer here is free whatever the chip says.

## Editing content

Everything hangs off `app/data.js`:

- `profile` — name, status, email, and `links`. Groups are `stream`, `social`, `support`, `other`, `verified` (VLR.gg, Liquipedia, Konect). The desktop, links page and reader all read the same arrays, so `profile.status` is the single source for "Open to work".
- `lookingFor` — the four fields in the reader summary card.
- `achievements` / `experience` / `capabilities` — the record.
- `photos` — the reader career strip. `archive` — the photo folder, in two tabs: `me` and `team`. Add a file to `public/photos/archive/` and an entry here.
- Printing: the rail is hidden on paper and a contents line takes its place, so a printed CV keeps the index. Records and headings are kept off page breaks with `break-inside: avoid`, and the sheet uses a 14mm margin (all in `app/ReaderTokens.css`).
- `avante` — the org page: intro, `what`, `how`, `roadmap`, `facts`, socials.
- `gear` / `sensitivity` / `valorant` — setup windows.
- **Section numbers** — every numbered heading, its eyebrow and the rail's three destinations come from `READER_SECTIONS` in `components/readerTabs.js`. The destination that opens a group carries its own number (`01`, `02`, `03`) and the rest carry it as a sub-number (`01.1`, `01.2`, …), so the page cannot jump from `02` back to `01`, skip a number, or stamp the wrong one by hand. Adding or moving a section is one entry in that map, not ten edits in `app/reader.js`.

The edits archive lives in `app/videos.js` (`{ month, title, id }`). Case-study-specific clips and local posters live with their records in `app/work/case-studies.js`.

Reader-only structure lives in `app/reader.js` (the page body), `components/ReaderHero.js`, `ReaderTheme.js` (floating HUD), `ReaderTicker.js`, `ReaderInterlude.js` and `ReaderFooterMark.js`. All reader styling is `app/v2-reader.css`, imported only by the reader, followed by the reader's later passes: `ReaderMotion.css`, `ReaderReference.css`, `ReaderTokens.css`, `ReaderPolish.css` and `ReaderKinetic.css` (the last load wins). The kinetic pass owns the tab-change masks (`components/ReaderKinetic.js`) — every section plate wipes in from its top edge while its heading runs a faster mask inside it — the magnetic controls (`components/ReaderMagnetic.js`), the brand card that follows the hand over the credits list (`ReaderTicker.js`), and the magnetic pull on the navigation tabs (`Nav.js`) and on every work row (`app/work/CaseStudyList.js`). The three display choices — reading surface, text size and background field — are kept as one record (`rd-display-v1`) with the interface sound, migrated once from the three keys that preceded it, so a returning reader is never restored by halves. A visitor whose OS prefers a dark surface gets the dark reading surface on the first visit only; after that the record is theirs. The palette's first item is the way back to the section they were last on (`rd-here`, per visit), and it can copy a link to the page. `[` and `]` step one destination at a time from anywhere outside a field, the way the rail's arrow keys do inside it, and `prefers-contrast: more` thickens the rules and the soft copy. A reading ruler — a hairline under the pointer, for following one long line — is the reader's other display choice, toggled from the HUD or the palette and kept in the same record (`app/ReaderRuler.css`). The `<h1>` of every page is one heading, and each route declares its canonical URL, so the two hosts cannot index themselves as two sites. The command palette (`ReaderPalette.js`) holds no state of its own: it asks for a display change with a `rd:display` event and jumps with the rail's Lenis handle, published as `window.__rdScrollTo` by `Nav.js`.

## Dev

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # nine Node test suites
npm run lint
npm run typecheck
npm run build   # prebuild writes public/content.json (generated, not committed)
npm run verify  # lint, types, content, tests, build and the export check in one go
```

Next.js 15 (App Router). Fonts: Press Start 2P, Silkscreen, Archivo, DM Sans, Outfit. No UI dependencies, no CSS framework — one global stylesheet plus the route-scoped reader one. Lenis is mounted only on the reader.

The repository is `"type": "module"`, which every file in it already was: it is what lets Node import `lib/ask.js` and `sites-static/serve.js` in a test without a build step, and it is why `next.config.mjs` carries the extension. `lib/` holds the one module that is not a component and not a page — `lib/ask.js`, the terminal's model as a service.



## Deliberately not used

Two libraries appear in briefs for this site and are **not** in it. The reasons are measured, not taste, and the thresholds for changing the answer are written down with them.

| Library | Verdict | Why |
| --- | --- | --- |
| **Tailwind CSS** | **No** | ~9,600 lines of hand-written CSS across 13 sheets, all built on one token layer of CSS custom properties (`--rd-*`, `--cs-*`, `--px-*`, `--room-*`). The reader, the creator room, the pixel OS and the case studies each own a sheet because each is a different surface with its own rhythm: pixel borders, `steps()` timing, `color-mix()` surfaces, `clip-path` masks, `scroll-snap`, print rules. Utilities express none of that without long arbitrary values, so adoption is either a parallel second system (the one thing an interface guide warns against) or a rewrite of all 13 sheets for zero runtime gain — the generated sheet would purge to roughly the size of the hand-written one. The site's classes are semantic (`rd-hero-plate`, `cs-index-item`, `px-cleared`), which is what makes the shared sheets legible. |
| **Framer Motion** | **No** | 41 GSAP calls across 10 client components already run on **one** clock: `gsap.ticker` steps `lenis.raf()`, forwards Lenis's scroll into `ScrollTrigger.update`, and from that same ticker run the canvas field, the hero scrub, the section scrubs, the parallax and the pointer drift. Framer Motion would add a second requestAnimationFrame loop beside Lenis's inertia, which is the exact desync the Lenis integration exists to prevent. `MotionConfig reducedMotion="never"` would also be a no-op here: it only governs Motion's own `animate` props, and this project has none — the reader's reduced-motion contract is already `data-rd-motion="full"` plus the CSS that re-asserts under it. |

### What would change the verdict

- **Tailwind** earns its place if a genuinely new surface is built with no tokens of its own (a dashboard, an admin, twenty-plus new screens), or if several people unfamiliar with the existing layers start writing UI here. Then Tailwind would run *alongside* the existing sheets for that one surface, never replacing them.
- **Framer Motion** earns its place if a feature needs enter **and** exit of list items — a filtered work index whose rows animate out, a lightbox with an exit, a route transition with `AnimatePresence`. Then add `motion` (the smaller package, not `framer-motion`) for that component alone, and keep every scroll-linked layer on the one GSAP clock.



## The static mirrors

The Vercel mirror (`shycodelix.vercel.app`) is a **static export** (`output: "export"`, `trailingSlash: true`), so its HTML and chunks are built from `main` and served as files — unlike the Cloudflare host, which runs the app.

Three consequences worth knowing:

- **A URL has to become the file that is on disk.** `sites-static/serve.js` maps it before it asks the `ASSETS` binding: a route is a folder (`/os` and `/os/` both mean `/os/index.html`) and anything with an extension in its last segment is a file, served as it is. The binding answers the path it is given, so skipping that step makes every page but `/` a 404 — which is what the worker's test now covers.
- **A stale mirror shows Next's "Application error" screen** instead of the site. That screen means the HTML and the chunks being served disagree — normally a build from before the fix on `main`. Redeploy the Vercel project from `main`; a push to `main` is the usual trigger.
- **A crash while hydrating now lands on the site's own dialog**, not a blank cream page: `app/global-error.js` (client, brings its own stylesheet since it replaces the root layout) and `app/error.js` (any other route) both render the XP file-window and offer a reload.

Hooks rule that this bit me once and is worth keeping: an effect's **dependency array is read during render, before anything declared below it exists**. Putting a `const` from further down the component in that array is a `ReferenceError: Cannot access 'x' before initialization` at module evaluation, which takes the whole route down on the static build. Depend only on state and props declared above the effect; read derived values inside the effect body instead.



## Trends brief

`.github/workflows/trends.yml` writes a **30-day brief** for the site's direction: what people are saying about retro pixel desktops, editorial type and motion design, pulled from Reddit, X, YouTube, Hacker News, Polymarket and the open web. It runs the `last30days` skill's engine on a runner, because that engine needs Python 3.12 and a network walk rather than a phone.

- It runs on the **first of the month at 06:00 UTC**, or on demand with a topic and an optional `deep`. It never runs on a push: a brief that fails is not a site that is broken, which is why it is not part of the CI below.
- The brief lands at `trends/<date>.md`, is committed on the runner, and is also uploaded as the `trends-brief` artifact. The engine's raw saves stay on the runner, because a saved JSON dump is not something to read in the repository.
- Keys are optional repository secrets: `SCRAPECREATORS_API_KEY` (TikTok, Instagram), `X_BEARER_TOKEN` (X), and `LAST30DAYS_API_KEY` + `LAST30DAYS_API_BASE` (the hosted engine). Without any of them the engine uses its keyless floor (Hacker News, Polymarket, Reddit's public JSON, the keyless web). Browser cookies are never read: the workflow answers the skill's first-run gate with `FROM_BROWSER=off`.
- A manual run is `Actions → Trends brief → Run workflow`. Locally, clone the skill on a computer and `python3 scripts/last30days.py "<topic>" --emit=compact`; the phone this repository is written on has no shell.

## Which check owns which failure

Six jobs run on every push, and a red run is only useful if it says what broke. This is the map from the job to the thing it is responsible for; every one of them is also runnable by hand with `npm run <script>`.

| Check | Fails when | Owner of the code |
| --- | --- | --- |
| `npm run lint` | a file no longer parses the way the repo is written | any `.js` / `.jsx` |
| `npm run typecheck` | a prop, a return shape or an import does not line up | `components/`, `lib/`, `app/` |
| `npm run check:content` | a photo, share card, section id, case-study order or persona drifts from the record | `app/data.js`, `app/work/*`, `lib/llm/bots.js` |
| `npm run check:api` | the README's four route contracts, the fields they promise, or the routes the worker answers disagree | `scripts/api-docs.mjs`, `sites-static/serve.js` |
| `npm run check:wasm` | the committed engine artifact no longer matches its crate, its exports or its budget | `public/wasm/`, `crates/shy-wasm-tools` |
| `npm run check:llm` | a hop stalls, a cooldown leaks, the trimmer drops the question, or a lane's record is lost | `lib/llm/router.js` |
| `npm test` | the worker's routes, the storage schemas or the workbench utilities change behaviour | `sites-static/serve.js`, `lib/*` |
| `npm run check:export` | the mirror asks for a file it has not got, a page is carried by one chunk, or a route's gzip budget is exceeded | the build output |
| `node scripts/contrast-audit.mjs` | any text in the reader, the desk or the chat window is below AA, including at 320px, under `prefers-contrast: more` and with the sponsor note open | `app/*.css`, `components/**` |
| `node scripts/a11y-audit.mjs --strict` | a landmark, name, role, form label, live region or 200%-text/reflow rule is broken | `components/**` |
| `node scripts/motion-contract.mjs` | the reader reduces its motion, or the desktop boots under reduced motion | `components/readerMotion.js`, `Desktop.js` |
| `node scripts/workbench-browser.mjs` | the workbench's divider, deep links, two-page PDF round trip or folder at 320px breaks | `components/Tool*`, `lib/tools.js` |

## Publishing the canonical host

The retired Worker on `shy-jble.freemilk.app` is not deployed by anything here. Its configuration was the OpenNext one, and the OpenNext build cannot package this app (it is a static export), so the host has been serving a November build with no `/api/*` routes since — retiring it is the honest state rather than a workflow that pretends to maintain it. The Worker that *is* maintained is `sites-static/serve.js`, deployed to Freebuff Sites through `deploy.json`. If the owned domain is ever pointed at that deployment, the canonical URL in `app/layout.js` and `scripts/check-export.mjs` moves with it in the same commit.

`.github/workflows/deploy.yml` closes that gap. It runs on every push to `main` and does nothing until the repository has two secrets:

| Secret | What it is for |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | a token with **Edit Cloudflare Workers** on the account that owns `shycodelix-site` |
| `CLOUDFLARE_ACCOUNT_ID` | the account id, so the deploy cannot land in a different one |

With both set, a push builds the export, deploys the Worker and then fetches the host back and looks for the desk in the response — a deploy that reports success but leaves the host answering the old build fails the job. Without them the job skips and says so in one line, so a fork or a fresh clone is not a red build.

One thing to know: this repo's commits carry `[skip ci]`, which tells GitHub to start no workflow at all — including this one. So the host updates when the workflow is dispatched by hand (**Actions → Deploy (Cloudflare) → Run workflow**) or when a commit is pushed without `[skip ci]`. That is the trade: silence on every push, and a deploy you ask for.

## CI

`.github/workflows/ci.yml` runs for code pushes, pull requests and manual dispatch, in five jobs (docs-only and `trends/` pushes do not cancel a code run):

- **Build the export** — `npm ci`, lint, incremental strict typecheck for validated storage and workbench-routing contracts, the content boundary, `npm run check:wasm` (the committed engine's pair, exports, size and source hash), nine Node test suites, then `npm run build` and `scripts/check-export.mjs`. The worker suite covers health and shell validation, provider-response bounds, timestamps and cache expiry/limits; `test-wasm` holds the workbench's JS fallback to the results the Rust module is written against and keeps the two ABI numbers together. The export check validates linked assets and routes, route-specific JSON-LD, share-card dimensions, metadata, contrast support, both generated feeds, the workbench's worker and committed wasm artifact, and per-route asset counts with gzip JavaScript budgets. The export is uploaded as an artifact (3 days).
- **Contrast sweeps** — downloads that export, serves it on `127.0.0.1:3001` with `scripts/serve-static.mjs`, installs Playwright's Chromium, and runs the contrast audits for the default and higher-contrast surfaces, zone text and captions.
- **Motion contract** — with `reducedMotion: "reduce"`, checks the reader's motion contract and the desktop's reduced-motion behavior, overlays and focus return, the recycle-bin flow, and accessible names.
- **Accessibility** — installs axe-core in CI only, serves the same export, and checks landmarks, names, roles and labels on the reader, Links, creator room, desktop, work index, and all seven case studies at 320, 375, 768, 1024 and 1440px. At 320px it also checks doubled root text sizing and reflow; serious and critical violations fail.
- **Workbench browser flows** — Chromium exercises paste/file routing, error recovery, oversized-text rejection, MIME extension fallback, image-to-ASCII generation, audio handoff, and trimmed/muted video export. A non-media smoke flow repeats unsupported-file, oversized-file and recovery handoffs in Chromium, Firefox and WebKit.

The browser jobs use the same static export artifact as the build; no external service or uploaded test media is involved.

Locally, the same steps:

```bash
npm test
npm run build
npm run serve:out      # http://127.0.0.1:3001/
npm run check:export
npm run check:contrast
```

`npm run lint` uses the pinned ESLint CLI with the repository's core-rule config; `npm run typecheck` checks the JSDoc-typed storage and workbench-routing boundaries in strict mode. The sweeps use a local Chrome if this machine has one (`CHROME_PATH` overrides the path), else the Chromium `npx playwright install chromium` puts in place. The workbench browser suite also needs Chromium and the export served at `127.0.0.1:3001`; run `node scripts/workbench-browser.mjs` against that server.



## The work index, and the trail back

The index (`/work`) and the reader's own work section share one list (`app/work/CaseStudyList.js`), so a change to the filter is a change to both.

- **One module decides, the component chooses.** `lib/work.js` holds the four decisions: which disciplines exist (read from the studies, never typed twice), which studies a discipline shows, whether an address's `?discipline=` names a filter that exists, and the two numbers a row offers — reading time from the copy at 240 words a minute, never below a minute, and the year the record already carries. All of it is pure, `scripts/test-work.mjs` covers it, and the component holds one state of its own: the chosen filter.
- **A filter is a place, and the address has to agree with the screen.** A known discipline survives a reload and a copied link (`?discipline=Production`). An unknown one shows everything *and* is dropped from the address with `replaceState`, because a link that says `?discipline=Nope` and shows seven stories says two different things.
- **A filter that shows nothing is a state, not a blank page.** `No studies in <discipline> yet.` with a `Show all work` button — it cannot happen while the disciplines are read from the studies, which is the point of reading them that way, but a data change that empties one should not look like a broken page.
- **A story's top is a trail.** The case study header carries `← Reader mode` and `Work`, because a study opened from a shared link had no way back to the other six; the same trail is a `BreadcrumbList` in its structured data, beside the `Article`.
- **The badge is ink on the accent.** White at 0.72rem on `--cs-accent` is roughly 3:1, so the label that has to be read is set in the ink instead, and `prefers-contrast: more` on this surface turns the hairlines into rules and the soft copy into the ink.
- **A search is a filter, and a place.** `?q=` is normalised once (case and runs of space are not what a visitor meant), every word has to appear somewhere in the record — title, kicker, standfirst, disciplines, tags and the meta — and it narrows the discipline rather than replacing it. `/` reaches the field, `Esc` clears it, and an empty result says so with a reset instead of an empty page. Like the discipline, it is read from and written to the address with `replaceState`, so a search can be shared and survives a reload.
- **A note is not the site.** `ci.yml` ignores pushes that touch only markdown or `trends/`: a docs commit used to cancel the run that was still testing the last code change, which is how the browser jobs went unread twice.




## Colour that carries text

Two oranges, and they are not interchangeable.

- `--rd-reference-orange` (#ff4a00) is a **background**: it is 3.37:1 on white, so a label on it is set in `--rd-on-accent` (the ink, 5.6:1), never in white.
- `--rd-accent-ink` is the same idea as **text**, per reading surface (`#c83b00` light, `#ff9974` dark). Orange text is that token; an orange fill is the bright one.

`scripts/contrast-audit.mjs` is what enforces it, and it prints its failures worst last, one line per element, because a CI log is read from its tail: the failures worth seeing are the ones at the bottom.


Two measurement rules the audit needs, and both are about not believing a number that is not about contrast:

- **Measure in place.** A scroll-linked reveal leaves most of a page at 0.12 opacity, so the audit walks the page a screen at a time and judges each element from the step where it is on screen. Measuring the whole document at one scroll position reported every reveal as 1.0–1.4:1.
- **A gradient is not a colour.** A scrim (`linear-gradient(rgba(0,0,0,0.6), transparent)`) is invisible to a background walk, so copy over one is measured against the page and looks like fiction. Any band that paints text over a gradient keeps a solid `background-color` behind it — `.rd-inter` and the lab's `.rd-kit` do — and masked text (`background-clip: text`) is skipped rather than measured as transparent.
- **A transition is not resting text.** Anything below 0.9 effective opacity is mid-animation — the hero's 0.6 intro fade, a statement running its line in — so it is counted and skipped rather than failed. What is left is text a visitor reads at rest.
- **A bar that carries links is solid.** The rail's 76% wash of the paper over a photograph is a mid-grey bar, and dark ink on it measured 1.75:1; it is a solid `var(--rd-paper)` with a hairline now, so its links read at every scroll position rather than only over white.



## Share cards, and the jobs around the CI

- **One card per surface, eight of them.** `app/work/<slug>/opengraph-image.js` draws each card from `app/work/og-card.js`, and every page points its `openGraph.images` and `twitter.images` at `/og/<slug>.png` — the card the pages actually point at, because Next's own route is extensionless and a share network wants a known extension. The index has its own card (`/og/work.png`) and overrides the card's eyebrow and foot rather than growing a second drawing. `public/_headers` and `vercel.json` give `/og/*.png` a day's cache, and `sites-static/serve.js` serves it with an explicit `image/png`.
- **The cards are generated, not drawn by hand.** `node scripts/og-sync.mjs` is the guard: every committed card must match a fresh build byte for byte, so a card whose copy changed and was not regenerated fails before a deploy. `node scripts/og-sync.mjs --write` is the generator. `.github/workflows/cards.yml` runs the generator on a push that touches any card source — it builds, redraws, and commits `public/og/*.png` itself, so the phone never has to produce a PNG. A push made with the workflow token does not start a workflow, so the cards commit does not loop.
- **`ci.yml` is not for a note.** Its push is ignored when the commit touches only markdown or `trends/`: a docs push used to cancel the run that was still testing the last code change, which is how both browser jobs went unread.
- **A dependency bump is a review, not a surprise.** `.github/dependabot.yml` asks weekly for npm (three pull requests at a time, a Next or React major held back, because a major is a migration) and monthly for the actions.
- **The trail is structured data too.** `/os` and `/links` carry a `BreadcrumbList` like every study, and `/work` carries an `ItemList` rather than an `Article` — the index is a collection of seven stories, not one of them.

## The index, the palette and the feeds

- **One generated record, three files.** `scripts/content-feed.mjs` runs in `prebuild` and writes `public/content.json`, `public/feed.xml` (RSS 2.0) and `public/feed.json` (JSON Feed 1.1) from the same case-study records: a new story is one line in `caseStudyOrder` and appears in all three. All three are gitignored — the repository carries the records, not the copies. `check-export` fails when either feed is missing, is not valid RSS 2.0 / JSON Feed, lists a story the export has not got, or disagrees with the other format about how many stories there are.
- **⌘K finds a story, not only a page.** The palette reads `public/content.json` when it is opened — once per tab, with a five-second deadline and an `AbortController` — and `lib/feed.js` guards the shape, so a truncated or reshaped file becomes an empty index and one line in the foot ("Story index unavailable — the work page still lists every study"), never a render that throws on every route. Stories appear once something is typed, so the resting list stays a command list, and the group says how old the index is (`Stories · updated 3d ago`). `scripts/test-feed.mjs` covers the payloads a bad deploy could actually produce.
- **The index says when it changed.** `/work` carries the same `CONTENT_STAMP` marker the reader prints, and links the RSS feed in its footer. `/` and `/work` declare both feeds in `alternates.types`, because Next merges page metadata shallowly and each page declares its own canonical.
- **A 404 is a detour.** The dialog offers the reader, the work index, three stories and the two other surfaces rather than one button, and is `noindex` with `follow` left on.




## The workbench, in one window

`TOOLS/` is a folder of tools rather than a list to scroll. Nine panels open inside it; the eight original tools keep their own windows:

- **One registry.** `lib/tools.js` holds an id, a group, the words a visitor would look for it by, and whether it opens a panel or its own window — so a new tool is one entry there, and the search, the lucky button and the smart surface all read the same list. `scripts/test-tools.mjs` covers it.
- **A search, a lucky button, eight categories and six workflows.** `/` reaches the search, `Esc` clears it or closes a panel; the lucky button always opens a tool from the whole folder, never from what is filtered; a workflow is a named chain (`Paste image → dither → download`) that opens the tool it names.
- **A smart surface.** Drop or choose a file, or paste a colour, JSON, timecode, URL or plain text; the workbench routes it to the tool that reads it. Images, audio, video, PDFs and text use MIME types with extension fallback. Unsupported files get a clear message, and text files over 10 MiB are refused before reading.
- **`COLOUR.TXT`** — one colour in `HEX`, `RGB`, `HSL`, `OKLCH` and `CMYK`, its tints and shades, a generated scale, contrast against a second colour, four colour-blindness simulations, and a palette read from a local image. `lib/color.js` holds every conversion, so the canvas only draws.
- **`PIXELS.EXE`** — resize and convert, trim transparent edges, add a watermark, make a favicon set or data URI, and turn an image into downloadable ASCII art. The browser decodes and encodes the local file.
- **`RASTER.TXT`** — ordered (4×4 Bayer) or Floyd–Steinberg dithering, pixelation by averaging blocks, the same four simulations per pixel, a crop to `16:9` / `4:5` / `1:1` / `9:16`, a source-over-result divider, and a PNG download. The image never leaves the tab.
- **`MEDIA.EXE`** — draw audio as a waveform, grab a video still, trim audio to WAV, record the microphone or screen, convert subtitles, and trim or mute a video through local `captureStream` / `MediaRecorder` when supported. The original file is untouched; support depends on the browser.
- **`PAGES.PDF`** — make a PDF from up to 20 local images, written by the engine first and by `lib/pdf.js` when the crate declines, or inspect a PDF's version and page count; files stay in the tab.
- **`STUDIO.TXT`** — a line diff from a longest common subsequence, a markdown scratchpad with a live page beside it, a type scale in `px` and `rem` with two leadings, paper sizes in millimetres and at 96dpi, and a timecode across `24/25/30/60fps`. Pasted text, timecodes and text files arrive in the matching view.
- **Still clean by folder.** Nothing in `TOOLS/` is a fake dialog, a prank or a screamer, and the eight tools that had a window of their own keep it, so a tool window is still a tool window.

## The workbench engine

- **One worker, two slots, two implementations.** `TOOLS/` sends pixel work to `public/tools/tools.worker.js` as a transferred `ImageData` buffer and gets it back the same way, so `RASTER.TXT` no longer runs a per-pixel loop on the thread that is also drawing the pixel desktop. Two lazy slots mean a photograph and a diff do not queue behind each other; a run that is stopped ends only the thread doing it. The worker answers from the Rust module when `public/wasm/` has one and from `public/tools/engines.js` when it does not; a browser with no workers runs the same file on the main thread. The badge in the TOOLS header says which one is live, and each tool prints `Processed in Xms · …` after a run.
- **The crate is an accelerator, not a dependency.** `crates/shy-wasm-tools` holds the pixel pipeline (pixelation, the colour-blindness matrices `lib/color.js` uses, ordered and Floyd–Steinberg dithering), the trim box, the palette read, a line diff (`similar`), waveform peaks, WAV trimming and `SRT`→`VTT`, plus PDF page counting through `lopdf`. Every function works on buffers the page already has: nothing opens a file, nothing uploads, and nothing reaches a server.
- **The build runs where the toolchain is.** `.github/workflows/wasm.yml` runs `wasm-pack` on a runner — this repository is written on a phone with no Rust on it — and commits the glue and the `.wasm`, the way the share cards are generated. `check-export` fails when the glue and the module disagree or the committed `.wasm` is not a WebAssembly binary, and `scripts/test-wasm.mjs` holds the JS fallback to the same results.
- **The folder says which engine answered.** The badge in the TOOLS header is a button that opens a block under it: which engine is live, whether a task is in flight, and what the last one cost. The TOOLS tab in the taskbar appends the same fact (`· Rust`, `· JS` or `· JS fallback`), because the tab that names a window should say when its contents are not running here. `PC_SPECS.SYS` carries it as an `Engine` row — the Rust module, the JS path in the worker, or this thread — because a hardware monitor that invents its numbers should not be believed about anything else either.
- **A run in flight is visible.** `RASTER.TXT` shows the divider between source and result, a bar that is only ever the number the engine sent (a call inside WebAssembly cannot report, so it slides instead of inventing 60%), the seconds a run has taken, `aria-busy` on the stage, Stop beside `R`, and `Try the worker again` when the browser fell back to this thread. While a task is in flight, ShyBot says so once. `STUDIO.TXT`'s side-by-side diff pairs the before and after lines and, below 34rem, stacks them into one column with the added and removed edges kept — two columns of one word each on a thumb is not a comparison. The TOOLS tab in the taskbar carries the engine beside the window's name, and it is given room for both halves rather than ellipsising the one thing it was added to say.
- **A link into the folder, and the address following it.** `?win=tools&tool=raster` on `/os/desktop` opens `TOOLS/` on that panel: `panelFrom(search)` decides it in `lib/tools.js`, the desktop applies it once on mount, and an id that is not a panel opens nothing so the desk stays where it was. `panelLink(search, id)` writes it back with `replaceState` as a panel opens or closes, so a copied address names what is on screen without a history entry to press Back through. `scripts/test-tools.mjs` covers both.
- **Two more panels ask it for numbers.** `MEDIA.EXE` draws its waveform from `audio.peaks` (on a copy, because the original array is what the trim exports) and `PAGES.PDF` prints the parsed page count beside the declared one — two numbers that should agree, from `lopdf` and from `lib/pdf.js`.
- **`npm run check:wasm` is the artifact's own check.** It proves the glue and the module ship as a pair, that all eleven exports are there, that the module is a WebAssembly binary inside the 342 kB budget the stamp sets from the 311 kB it measured, plus 10%, and that the hash of the crate's sources still matches the one stamped beside the artifact when it was built. `.github/workflows/wasm.yml` runs `cargo test` before `wasm-pack`, then the pinned Binaryen (`version_123`, `-O3` and the module's four features) and stamps what it optimised. `npm run bench:wasm` prints the JavaScript path and the committed module as a median and a ratio in Node, so "accelerated" is a number rather than a claim.



## The cards, checked, and the failures said twice

- **One list for the cards.** `lib/cards.js` holds the slug each page points at and the route that draws it; `scripts/og-sync.mjs` generates from it. `scripts/test-cards.mjs` checks the three places a card lives — the source in `app/work`, the page's `/og/<slug>.png`, and the committed PNG's first eight bytes — so a card cannot be drawn and never served, or served and never drawn.
- **A failure is named at the end.** `npm test` runs `scripts/test.mjs`, which runs the seven suites and repeats every failing test's name after the summary. `node --test` prints a failure where it happens, which in a CI log is above the tail — the only part read from here. The contrast audit prints its failures the same way, worst last.
- **The export checks its pages and pictures.** `scripts/check-export.mjs` resolves every `<img src>` and `srcset` candidate, validates titles, descriptions, canonicals, Open Graph and Twitter metadata, fails a case study that lost its `BreadcrumbList` beside its `Article`, and reads the built stylesheets for `prefers-contrast: more` — a promise a rebuild can drop without any page changing.
- **A date is when the copy changed.** `next.config.mjs` reads the newest mtime of `app/data.js`, `app/videos.js`, `app/reader.js` and `app/work/case-studies.js` at build time and inlines it as `CONTENT_STAMP`, which every study's `dateModified` uses.
- **The colour forms are tested one at a time.** `HEX`/`RGB`, `HSL`, `OKLCH` and `CMYK` are four tests rather than one, so a rounding difference names the form it is in instead of the whole family.

## Optional live SEO check

After deployment, check the published FreeMilk site with:

```bash
npm run check:seo:live -- https://shy-jble.freemilk.app
```

It fetches every public route, verifies canonical and social metadata, JSON-LD, 1200×630 share cards, `robots.txt` and `sitemap.xml`, and times out individual requests after 12 seconds. It is opt-in and is not part of CI; it needs network access to the deployed site.

## Motion ownership, and how a change is checked

- **One owner per property.** GSAP's scrubbed timelines own `transform` on the section headings and the oversized marquee titles. Anything else that wants to move something animates a property GSAP is not writing — the destination beat is a `clip-path` mask, the hero entrance reveals the photograph inside each frame, and the brand strip transitions nothing it retargets every frame. A CSS animation outranks an inline style for as long as its fill mode holds, so a keyframe that writes `transform` pins the scrub at its start; that was the reader's worst glitch, and it is invisible in a diff. `scripts/check-export.mjs` reads the built sheets and fails when `rdKinetic`, `rdSectionWipe` or `rdBrandIn` names a transform.
- **One number, one place.** Every duration, stagger and easing the reader uses is a token in `components/readerMotion.js`. `ReaderKinetic` publishes the beat's timing onto the page root as custom properties so the CSS and the JS throttle cannot drift apart; `ReaderHero`'s type shuffle and `LabMonitor`'s three clocks read their own blocks from the same file.
- **Late and lazy by default.** The lab's canvas is a split chunk, fetched when the lab is within a screen and a half; the lab monitor's clocks only run while the card is on screen; the desktop's screen saver parks on a hidden tab and draws one frame under reduced motion; the headline shuffle paints at 30fps rather than at the display's rate.
- **`npm run verify`** is the whole gate in one command: lint, typecheck, `check:content`, the suites, the build (which writes `public/content.json`) and `check:export`. The export check holds each route to its own compressed JavaScript budget (`280 kB` for the reader, `360 kB` default, `460 kB` for the desktop), requires a skip target and breadcrumb trail, and validates route metadata and share cards.

## The engine's sandbox runtime

`packages/avante-engine/src/datamodel.js` is the district's sandbox: the same shape as Roblox's `game`, with a Unity-style loop under it. It is renderer-agnostic on purpose — the Three.js view reads `workspace.children()` and draws it, and a test with no GPU can stream the same world and assert on it.

- **Services.** `Workspace` (entities, sector streaming, `spawn`/`despawn`/`moveTo`/`raycast`), `ReplicatedStorage` (the validated prefab registry), `Lighting` (four presets), `Players`, `StarterCharacterScripts` and `StarterPlayerScripts`.
- **Events.** `Spawned`, `Despawned`, `Touched`, `SectorLoaded`, `SectorUnloaded`, `StateChanged`, `PlayerAdded`, `LightingChanged`. A listener that throws cannot stop the others; `signal.js` reports it out of band instead.
- **Loop.** `step(dtMs)` runs `FixedUpdate` at 120 Hz in whole substeps (capped at eight, so a backgrounded tab does not simulate a minute in a frame), then `Update` once with the real dt. `render()` is separate, because a HUD is not a physics tick.
- **Memory.** Transforms live in packed `Float32Array`s indexed by slot. Handles carry a generation, so a despawned entity's stale handle cannot free a reused slot.
- **Who lives here.** `population.js` turns `(worldSeed, sectorX, sectorZ, lod)` into people, traffic and street furniture — deterministically, clear of building footprints, the penthouse and each other, with cars on `city.js`'s `streetPath` lane. Prefabs and the modular wardrobe (`appearanceFromSeed`) are in `prefabs.js`; nothing needs a downloaded `.glb` to look like a person.

`npm run check:craft` fails if the living district ever falls back from instanced meshes to one mesh per entity.
# trigger
