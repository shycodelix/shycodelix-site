# Design system

## Direction

An XP-era workstation frames a candid, editorial portfolio: one surface reads like a well-kept CV, the other behaves like a small 8-bit machine. Keep the work legible, the play functional, and the system visibly handmade; avoid generic dashboard patterns, low-contrast text, and decoration that competes with an action.

## Typography

Self-hosted variable fonts are registered in `app/layout.js` and exposed as CSS variables:

- `--font-display`: Archivo, display headings and large editorial labels.
- `--font-body`: DM Sans, body copy and interface text.
- `--font-grotesk`: Outfit, the reader and case-study editorial display role.
- `--font-pixel`: Press Start 2P, short pixel-display labels only.
- `--font-micro`: Silkscreen, compact decorative metadata only; never use it for long instructions.

The five-family system is an existing brand exception; do not add another family or promote pixel faces into reading copy. All fonts are local and use `font-display: swap`.

## Color roles and surface maps

Global roles in `app/globals.css`: paper `--paper` (#F6F3EA), raised paper `--paper-2` (#FBFAF5), ink `--ink` (#1E1633), muted ink `--dusk` (#4A4366), rule `--line` (rgba(30, 22, 51, .22)), action `--tang` (#FF7A1A), and supporting `--lav` (#D9CFF7) / `--blue` (#CFE0F7).

Each surface owns its own semantic layer and keeps these role names:

- Reader: `app/ReaderTheme.js`, `app/v2-reader.css`, and the `app/Reader*.css` passes; use `--rd-*` roles. Dark is the default surface and light is the alternate; the retired sepia surface is gone, and accent roles stay distinct from decorative accents.
- Case studies: `.cs` tokens in `app/work/case-study.css` (`--cs-bg`, `--cs-paper`, `--cs-ink`, `--cs-soft`, `--cs-muted`, `--cs-accent`, `--cs-line`).
- Creator room: `.room` tokens in `app/creator-room.css` (`--room-bg`, `--room-wall*`, `--room-desk*`, `--room-line`, `--room-bone`, `--room-dim`).
- Pixel desktop: `.desk[data-pixel="8bit"]` tokens in `app/pixel-os.css` (`--px-ink`, `--px-face*`, `--px-line`, and status colors).

Use the local surface's token family rather than mixing palette values across surfaces. Text and state must remain distinguishable without color alone. Existing contrast sweeps are `npm run check:contrast` and CI's `contrast` job.

## Layout, spacing, and controls

- Responsive measures use CSS `clamp()` and the existing route breakpoints (notably 22rem, 48rem, and 700px); preserve the layout behavior of each surface rather than shrinking desktop chrome indiscriminately.
- Reader navigation targets and case-study trail links are at least 44px tall. Keep interactive targets comfortably touchable and inside safe areas.
- Pixel windows use square corners and stepped borders; the creator room uses small squared geometry; case studies use editorial rules and imagery. These are intentional surface-specific shapes, not interchangeable card variants.
- Preserve the code's existing responsive spacing expressions. There is not yet one normalized spacing scale across all four surfaces; do not invent a fifth spacing system in a focused change.
- The reader's current command surface uses the global paper/ink roles so it remains legible and consistent on every route.

## Motion and interaction

- Reader movement is editorial and smooth: use the reader's `--rd-motion-fast` (180ms), `--rd-motion-settle` (420ms), and `--rd-motion-ease` (`cubic-bezier(0.16, 1, 0.3, 1)`) where those tokens are in scope. GSAP, Lenis, and `components/gsapTick.js` share the reader's existing clock.
- Pixel desktop movement is deliberate and stepped (`steps()`); do not smooth its window/boot language.
- Respect `prefers-reduced-motion`, preserve immediate action feedback, and avoid introducing `transition: all` or idle animation.
- Global focus treatment is in `app/globals.css`; surface-specific focus rules may refine it but must remain visible.

## Assets and semantics

- Use the custom pixel sprite vocabulary from `app/sprites.js` for the desktop; do not add an unrelated icon set.
- Give meaningful images alt text, decorative images empty alt text, and preserve declared width/height/aspect ratio. Work-index lead images use responsive `srcSet`/`sizes` where the records provide variants.
- Use links for navigation and buttons for actions. Keep status available to assistive technology and provide an explicit recovery path when an external operation fails.

## Known discrepancies

- Font count and responsive spacing are intentionally broader than a new greenfield design system: this file documents the shipped site rather than normalizing its established identity.
- Reader, creator room, pixel desktop, and case studies have distinct color and motion vocabularies. Cross-surface consistency is semantic (legibility, focus, spacing discipline), not identical styling.
- `/api/revalidate` is not meaningful for the static-export asset pipeline: content changes enter through a build/deploy, and no CMS or ISR tag cache exists to invalidate. Do not expose a no-op revalidation endpoint. The Cloudflare Worker provides `/api/health` and the existing dynamic `/api/shell` only.

## Motion and the token layer

Motion on the site is one vocabulary, adapted from [`anomalyco/rune`](https://github.com/anomalyco/rune) (MIT): a spring is `(response, bounce)` for a unit mass with ζ = 1 − bounce, and the tokens are Rune's — `instant`, `snap`, `settle`, `glide`, `reflow`, `morph`, `pop`, `drift`, `camera`, `lead`.

- `lib/motion.js` solves the spring in closed form and samples it into a CSS `linear()` easing (`linearEasing`), a duration measured to a thousandth (`springDuration`), a GSAP tween (`gsapSpring`) and Rune's faster-exit pairings (`SPRING_PAIRS`).
- `lib/runeTokens.js` turns Rune's theme (OKLCH `bg`/`text`/`control_off`/`knob`, six accent slots), their spacing and type scale, the surfaces mixed from `bg` and `text`, the compact density and the forced-colours fallback into custom properties.
- `app/rune-tokens.css` is **generated**: edit the source, run `node scripts/gen-rune-css.mjs`, commit both. `--check` fails CI when they differ, and `scripts/test-motion.mjs` asserts the spring shapes, the accent contrast and that no stylesheet names a `--rune-*` token the sheet does not define.

A surface arrives on `settle`, its slab on `pop`, controls inside answer on `snap`, a map lands on `glide`, and a press is `instant`. Reduced motion collapses every duration to a millisecond rather than removing the layout.
