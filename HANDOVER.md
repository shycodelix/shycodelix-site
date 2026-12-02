# Handover — the achievement log and the PC tower

Written when this pass was stopped mid-way. `main` is unchanged and still
deploys; everything described below is **uncommitted** in the working tree.

Last pushed site commit: `7d4d4e7` "Gate the deploy on a coherent export and the
contrast sweeps". These notes are their own commit on top of it, so the site
itself is still exactly `7d4d4e7`.

## Where this stands

The record of secrets and the window that lists them are written and wired. Two of
the five remaining steps are visible to a visitor as-is:

- `ACHIEVEMENTS.EXE` opens from the Start menu (`DEFS.achievements`, `trophy`
  icon, 520 wide, body `components/Achievements.js`). It works, but the rows have
  no styles yet: `.achievements-list`, `.achievements-num` and
  `.achievements-when` are not in `app/pixel-os.css`, so it reads as a plain
  numbered list under a proper `specs-head` header. `.px-game` and `.px-help`,
  which frame it, already exist.
- `My PC` sits on the desktop (`ICON_IDS`, `DEFS.pc`, `tower` icon, `560`
  wide, body `PcSpecs`) — the same rig `PC_SPECS.SYS` already shows in the
  Start menu. Decide whether that duplication is wanted before shipping it: either
  drop `pc` from `ICON_IDS`, or give `My PC` a body of its own.
- Nothing tells the visitor a secret was found yet: `components/AchievementToast.js`
  exists but is mounted nowhere, and `px-achievement*` has no styles.

## Files in the working tree

New:

- `components/achievements.js` — the store. `KEY = "shycodelix.achievements.v1"`,
  13 `DEFS` (`god`, `readme`, `rig`, `racer`, `snake`, `bricks`, `tetris`,
  `mines`, `winamp`, `virus`, `palette`, `quiet`, `sound`), `WINDOW_FOR` mapping
  a window id to its secret, and `all()`, `foundCount()`, `subscribe(fn)`,
  `unlock(id)`, `unlockWindow(id)`. A plain module on purpose: the desktop and
  the reader both import it, and it is read lazily so a secret found in one
  surface shows in the other.
- `components/AchievementToast.js` — the one toast for the whole site,
  `role="status" aria-live="polite"`, 3.6s.
- `components/Achievements.js` — the `ACHIEVEMENTS.EXE` body: every secret in
  order, `???` and "Hidden until found." for the ones not found, the date for the
  ones that are, and a count in the header.

Modified:

- `components/Desktop.js` — imports both, `open()` calls `unlockWindow(id)`,
  `party()` calls `unlock("god")`, `DEFS` gained `achievements` and `pc`,
  `ICON_IDS` gained `pc`, `START_ONLY` gained `achievements`.
- `app/sprites.js` — the `tower` pixel face (10×10, case bays, vent grille, green
  power LED). `DEFS.pc` points at it, and `Sprite` would throw on a missing face,
  so this one was not optional: without it `/os/desktop` would not render.

## What is left

1. **Mount the toast.** `app/layout.js`: `import AchievementToast from
   "../components/AchievementToast";`, then render `<AchievementToast />` inside
   `<body>`, after `<Curtain />` (line 85).
2. **The reader's two secrets.** `components/ReaderPalette.js`: `import { unlock }
   from "./achievements";` and `unlock("palette")` where the palette opens from
   ⌘K / Ctrl+K — not on mount. `components/ReaderTheme.js`: `unlock("sound")` at
   the click that turns interface sound on, `unlock("quiet")` where the field is set
   to quiet. Neither on the restore path, or a returning reader would be handed
   secrets they never found.
3. **Style it.** `app/pixel-os.css`: `.px-achievement` (fixed, above the taskbar,
   `data-on` for shown/hidden, the `px-*` type scale, reduced-motion guard),
   `.px-achievement-kicker`, and `.achievements-list`,
   `.achievements-num`, `.achievements-when`, `li[data-found="true"]`,
   `.achievements .px-help`. Check `.specs-led` exists before relying on the
   header's LED dot (it is used by `PcSpecs`).
4. **Record it.** `README.md`: an `ACHIEVEMENTS.EXE` bullet beside
   `HIGH_SCORES.EXE` (line 35), the desktop's `My PC` in the on-desktop list
   (line 23) and `ACHIEVEMENTS.EXE` in the Start-menu list on the same line.
5. **Verify.** `npm run build && npm run check:export` (the export gate in
   `.github/workflows/ci.yml`), then `npm run check:contrast` for the three
   sweeps, then `publish_preview`, then commit and push.

## Things to keep

- No Tailwind, no Framer Motion. The reasons and the thresholds that would change
  the answer are measured in `README.md`, "Deliberately not used".
- An effect's dependency array is read during render: never depend on a `const`
  declared below the effect (the `w` crash on `/` was exactly that). The reader's
  palette already depends on `[active, open, query, display]`.
- Secrets live in this browser only, under one key, and nothing is added for
  something that was only opened once.
