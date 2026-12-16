# Home restore, and the four rules — plan and scope

Written before any of it is built, so the work can be done in sittings without
guessing, and so what is *not* going to happen is on the record first.

Everything below marked **(measured)** was read off the live site, the repo, or
a CI run today. Everything marked **(estimate)** is a judgement, and says what it
rests on.

---

## 0. Where things stand

| fact | value | how |
| :--- | :--- | :--- |
| The live home is the reader mounted at `/` | `rd-*` markup, canvas field, four plates | **(measured)** live DOM at shy-jble: `.rd-rail-mark`, `.rd-cta`, `.rd-link`, `h1` "operations, production, content" |
| The commit that took the reader off `/` | `46807702` — *feat(creator): the archer-style creator home leads the site* | **(measured)** `git show 4680770` patches `app/page.js` from `SmoothScroll + Reader` to `<Creator />` |
| So the live build is at or before | `40afcc2` (its parent) | **(measured)** `git log 4680770` |
| The reader's own route still exists and still renders that home | `/reader-mode/` → `app/reader.js` | **(measured)** `app/reader-mode/page.js` line 40 |
| The yxz-measured home (branch `home/weight`) | every gated delta 0 at 1440×900 | **(measured)** Home parity job 150869641069 |
| The home's own CI gate | `scripts/measure-home.mjs`, new `home` job | **(measured)** passes, commits `refs/shy-measured.json` + both shots back |
| Workbench browser flows | red on `main` too, at `15b0239` | **(measured)** same job both branches; the room's travel button times out on click |
| Lines in the repo, excluding `out/`, lockfiles, assets | ~46k JS/CSS + ~9k scripts | **(estimate)** from the file tree's line counts |

Two branches exist now: `main` (the live build's ancestor, plus everything since)
and `home/weight` (the measured creator home, green, unmerged).

---

## 1. What "the build that looked good" actually is

It is **not a page to be rebuilt**. It is `app/reader.js` and its twelve sheets,
and it is still in the tree, still gated, still deployed at `/reader-mode/`.
The live `/` and the current `/reader-mode/` should render the same thing; that
is the first thing to prove, not assume.

**Step 1.1 — confirm the twin.** Render `/reader-mode/` from a clean export at
1440×900 and diff it against a capture of `https://shy-jble.freemilk.app/` at the
same size: full-page pixel diff, plus the six measurements that matter (h1 line
count and box, plate boxes, nav label boxes, CTA pill box, page height, accent
colour). If they match, the build is confirmed and the source commit is
`40afcc2`. If they do not, the live build is older than the reader route's
current state, and the diff says how much older — then bisect the reader's own
commits, not the site's.

**Acceptance:** a committed `qa/reader-vs-live-1440.png` diff sheet and a one-line
verdict naming the commit.

**Step 1.2 — put it back on `/`.** `app/page.js` renders `SmoothScroll + Reader`
again, with the reader's own metadata (title "operations, production and
content"). `/reader-mode/` keeps working: it renders the same component, so
nothing forks. Canonical: `/` for the home, `/reader-mode/` stays as the
reader's own address and both point at `/`… or the reader route is retired and
its URL redirects. **Decision needed** — see §6, D1.

**Acceptance:** `/`, `/work/*`, `/about/`, `/links/`, `/os/`, `/os/desktop/`,
`/room/`, `/reader-mode/` all render; `check-components` (which asserts which
file each route reaches) and `check-content` pass unchanged.

---

## 2. Then the yanxinzhang numbers, on that page

The numbers are already captured — `refs/yxz-measured-1440.json`, every value
read off the reference. The job is to apply them to the *reader's* hero without
touching the reader's other surfaces, because `app/reader.js` is also
`/reader-mode/`, the contrast sweeps' subject, and the motion contract's.

**The override layer.** One new sheet, `app/home.css`, imported only by the new
home route, scoped to `.page.rd.home`, carrying nothing but these:

| property | target | currently (measured on live) |
| :--- | :--- | :--- |
| `--font-body` | Outfit | Outfit **(measured)** |
| hero h1 | 166 / 166, −6.64px, weight 600, 3 hand-broken lines | `grotesk` 800, its own clamp **(measured: h1 is sr-only; the visible lines are `.rd-hero-*`)** |
| statement | 36 / 54 | the reader's own statement scale |
| accent | `#FE3C01` and nothing else coloured | `#FE3C01` in `ReaderTokens` **(measured)** |
| nav | 64px tall, 15px / 50px, four corner labels, no bar | rail labels, its own measure |
| intro block | 105px 40px 180px | — |
| featured block | 130px 0 80px | — |
| hero media bleed | 37.6px each side | the field is full-bleed |
| cards | 327.7×306.6, 199.5×275.4, 213.7×209 | four plates at 205×148 **(measured)** |
| pill | 260.4×54, r26 | the `rd-cta` pill |

The four plates stay — they are the thing you liked — but they are re-sized and
re-positioned to the measured three-card language rather than the reader's
thumbnail strip. That is the one place where "keep what looked good" and "match
the reference" genuinely pull apart; §6 D2 states the choice I would make.

**Measurement.** `scripts/measure-home.mjs` grows a second profile
(`--home=reader`) whose selector map points at the reader's hero, so one script
measures whichever home is mounted and prints the same reference/ours/delta
table. Every delta inside 1px, or the job is red.

**Acceptance:** `refs/shy-measured.json` at 1440×900 and 390×844, every delta
inside 1px; two full-page shots in `qa/`, unscaled, beside a `qa/live-1440.png`
of the shy-jble build for the head-to-head; Home parity green.

---

## 3. Rule 1 — speed, proven

**What is measurable here, and how.** Nothing in this environment runs node, so
every number comes from a CI job. That is fine: CI is where the build happens
anyway.

| number | how | where it lands |
| :--- | :--- | :--- |
| build wall time | `date +%s` around `npm run build:export` in the build job | step log + `qa/perf.json` |
| export bytes: JS, CSS, fonts, images | `du`/`find` over `out/`, split by extension | same |
| route JS shipped | the chunk list each `out/**/index.html` references, summed | same |
| TTFB, DOMContentLoaded, load, LCP | `PerformanceObserver` + `navigation` timing in the measure script, served export, 3 runs, median | same |
| Lighthouse: perf, a11y, best-practices, SEO | `treosh/lighthouse-ci-action` on `/` at 1440, mobile preset off, 1 run | `qa/lighthouse.json` + the job summary |

**What is not possible:** a "100x faster" claim. The home is one static export;
there is no slow path to make a hundred times faster. What there *is*: the home
currently ships the whole reader bundle (twelve sheets, the field canvas, the
kinematic title), and if the restored home keeps the field it will keep the
canvas. The honest target is: **same design, fewer bytes than the live build**,
measured against `qa/live-1440.png`'s build — and the table says so, with the
delta, or says it got worse.

**Acceptance:** `qa/perf.json` with before (live build at `/reader-mode/` before
the change) and after, the exact commands in a header comment, and a table in
`docs/perf.md`. No adjective without a number.

---

## 4. Rule 2 — "delete half the codebase"

This is the rule that cannot be taken literally, and it is worth being precise
about why rather than quietly missing it.

The repo's lines are its features. A rough inventory **(estimate, from the file
tree)**:

| where | lines | what it is |
| :--- | ---: | :--- |
| `app/pixel-os.css` | 4,411 | the desktop shell's sheet |
| `components/openworld/*` | ~7,900 | the 3D district: renderer, crowd, phone HUD, menus |
| `components/RoomWalk.js` + `components/creator-room/*` | ~4,200 | the walked room |
| `app/v2-reader.css` + 11 reader sheets | ~7,600 | the reader — i.e. the home being restored |
| `app/desktop.css`, `app/shy.css`, `app/creator-room.css` | ~4,700 | the other surfaces |
| `components/Tool*.js`, games | ~6,000 | the desk's apps and games |
| `scripts/*` | ~9,000 | the gates themselves |
| everything else | ~12,000 | pages, data, lib |

Deleting half means deleting the desk, the room, or the reader. Each has a gate
in CI that drives it (`check-desktop`, the room's contrast sweep and the
workbench's canvas probe, the reader's motion contract). "Every gate green"
therefore forbids it. So a literal 50% deletion and rule 2's own acceptance
criterion cannot both be true, and I will not fake it by deleting `out/`
(40 MB of committed build output — it would reach "half" by bytes and break the
Cloudflare deploy, which reads `out/`).

**What is deliverable, and how it gets measured.** A dead-code pass with three
waves, each its own commit, each gated:

1. **Files nothing reaches.** `scripts/dead-code.mjs`: walk `app/`,
   `components/`, `lib/`, `packages/`; parse imports and dynamic imports; report
   files with no inbound edge from a route. Delete them, then run every gate.
2. **Symbols nothing uses.** ESLint `no-unused-vars` is already on; add an export
   pass (an export named by no importer and no string reference). Expect the
   larger yield to be in `lib/avante/*` (24 one-line re-export stubs) and the
   reader's optional panels.
3. **CSS nothing names.** Every selector in the 13 sheets matched against the
   class names in source; unreferenced rules deleted, per sheet, with a
   before/after selector count. This is where dead weight actually lives in this
   repo, and it is the safest to cut because the classes are unambiguous.

**Estimate: 10–20% of lines, not 50%** **(estimate)**, from how much of the tree
is generated, stubbed or optional in the `lib/` and reader-sheet layout. That is
the truthful ceiling for "nothing may break".

**If 50% is the actual requirement,** the remaining 30–40 points come from
dropping features, and that is a decision list, not a cleanup: the desk, the
room, the games, the tools. Each is one line in §6 D3 with what it costs.

**Acceptance (either way):** one commit per wave, `git diff --stat` quoted in
the report, before/after line counts, and every gate green after each. No wave
lands on top of a red.

---

## 5. Rules 3 and 4 — bugs become properties, invariants get proved

Both rules need the same first artefact, so it is built once.

**`scripts/properties.mjs`** — the runner. Node's own `node --test` (already the
house runner: `npm test` is `node scripts/test.mjs`), with **fast-check**
(MIT, `fast-check` on npm, added to `devDependencies`, one line in
`licenses.txt`). Each property is a `test()` whose name carries the commit it
came from:

```
test("HOME-4680770: every case study row resolves to a page", async () => { … })
```

**Step 5.1 — mine the reds.** Two lists, both mechanical:

- `git log --grep='^fix' --oneline` — every fix commit, its message, the files it
  touched.
- The CI history: every run that failed, its job, and the step that failed. This
  is readable run by run; the Workbench saga alone is ~30 commits of one bug.

**Step 5.2 — collapse to properties.** The saga is one property, not thirty:
*"for every district in the room's travel list, clicking its button lands the
player and reports a position"*. A property per commit would be a pile of
duplicates; the report says which commits each property covers.

**Step 5.3 — prove the property would have caught it.** A property that has
never been seen to fail is a comment. Each one gets a fixture of the pre-fix
input: for a data bug, the malformed record in the commit's own test; for a DOM
bug, the markup the pre-fix code produced. The test asserts the property on the
fixture and fails. That failure is captured once in the report, then the fixture
is marked `xfail` with the commit named.

**Rule 4 — the invariants.** What the code assumes and never states, each of
which becomes a property. First pass, all from code already read for the home:

| invariant | why it is assumed | property |
| :--- | :--- | :--- |
| every route reaches the shared furniture exactly once | `check-components` asserts the route→module map | for every route in the manifest, exactly one module declares the button/card language |
| a colour literal lives only in the token layer | `check-design` reads a fixed file list, not the tree | no `.css` outside `tokens.css` + the three editorial sheets carries `#hex`/`rgb()` |
| a section head is one line | the home's h1 relies on `nowrap` + a clamp | for any viewport 320–2560, the head's text width ≤ its row's width |
| the reveal never decides whether content exists | the slop checklist's "content visible at rest" | with `IntersectionObserver` absent, every `.reveal` is at opacity 1 (today: **false** — the full-page capture proved it) |
| one accent per page | the brief, and today's code | for every page, the set of non-monochrome colours resolves to one hue |
| the export's asset closure | `check-export` | every `src`/`href` a page asks for exists in `out/` |

The fourth row is already a **broken invariant with a counterexample**: a
full-page screenshot of a settled page shows four sections at `opacity: 0`,
because `Reveal` removes `.in` when an element leaves the viewport. The fix is
either `@media (scripting: none)`-style insurance for the *capture* case, or
settling reveals once seen and never un-marking. §6 D4.

---

## 6. Decisions that are yours, not mine

| id | decision | what I would do |
| :--- | :--- | :--- |
| **D1** | does `/reader-mode/` survive the restore? | keep it as a second address for the same page, canonical to `/`; deleting a URL that is in the sitemap and the reader's own links is a loss |
| **D2** | the four plates: keep them as a composition, or fold them into the three-card row? | keep four plates *around* the hero as they are now, and let the three-card row be the featured section's own language. The reference's three sizes describe a work row, not a hero |
| **D3** | if 50% deletion is required: which features go? | none without your word. The desk and the room are the reason the site is not a template |
| **D4** | reveal behaviour: settle once, or replay on re-entry? | settle once and stay. Re-entry replay is what makes the printed page lie |

---

## 7. Order of work

Each sitting ends green, or does not land.

1. **S1 — twin and restore.** Prove `/reader-mode/` == live; mount it at `/`;
   gates green; push. *This is the only step that changes what a visitor sees.*
2. **S2 — numbers.** `app/home.css` override layer; the measure script's reader
   profile; deltas to 1px; shots beside the live capture; push.
3. **S3 — speed.** The perf job, `qa/perf.json`, `docs/perf.md` with the table
   and the commands. Lighthouse via the action.
4. **S4 — properties.** `scripts/properties.mjs`, fast-check, the mined reds,
   one property per root cause, each proven to fail on its own fixture.
5. **S5 — invariants.** The six above, plus whatever S4 uncovers; the ones that
   break get fixed or reported with the counterexample.
6. **S6 — dead code.** Three waves, three commits, the line count reported.

**Why this order:** S1–S2 are the thing you asked for and the only steps whose
output you can see. S3 is cheap once the page is settled, because the numbers
you want are the numbers of the build you just made. S4–S6 are the rules, and
they need a green tree to land on — which S1–S3 provide.

---

## 8. Risks

| risk | what it would cost | how it is contained |
| :--- | :--- | :--- |
| The live build is older than `40afcc2`, so "restore" is a bisect, not a route change | a sitting, not an hour | S1's pixel diff names the gap before any code moves |
| The reader is shared with `/reader-mode/`, so a home override leaks into the sweeps | a red contrast or motion job | every rule in `app/home.css` is scoped to `.page.rd.home`; the sweeps are re-run with the home mounted |
| Workbench is red on `main` already | "CI green" is never literally reachable | not touched by this work; reported as pre-existing, with `main`'s run id |
| Vercel rate-limits the deploy for 24h | no preview to look at | push and say so; the export and its shots are in `qa/` either way |
| Deleting CSS by class-name matching breaks a surface that builds its classes at runtime | a blank window in the desk or the room | the desk and the room keep their own sheets out of the deletion's reach; wave 3 covers `app/shy.css`, `editorial.css` and the reader sheets only, where every class is written literally |

---

## 9. What "done" will look like, in this repo

- `refs/shy-measured.json` — every delta inside 1px, both viewports.
- `qa/home-1440.png`, `qa/home-390.png`, and `qa/live-1440.png` beside them.
- `qa/perf.json` + `docs/perf.md` — before/after with commands.
- `scripts/properties.mjs` + `scripts/properties/` — one test per root cause,
  each naming its commit, each proven to fail on its fixture.
- `docs/invariants.md` — proved, or broken with the counterexample.
- The dead-code commits, with `git diff --stat` and the line count.
- CI: run id and SHA, and Workbench reported as red-on-main.
