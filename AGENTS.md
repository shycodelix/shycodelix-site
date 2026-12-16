<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Agent skills (mirrored from `shycodelix/avante`)

These live in `.claude/skills/` and `.codex/skills/`, copied from
`avante/.agents/skills` by `node scripts/sync-skills.mjs` in the avante repo.
`SKILLS.json` in each folder is the pin: if it is behind, the mirror is stale.
Do not edit a mirrored skill here; change it in avante and sync again.

- **make-interfaces-feel-better** (MIT) — micro-interactions, spacing, type, hierarchy. Use when a screen works but feels flat. Rule: every interactive element has a hover, a focus ring and a press state, or it is not finished.
- **better-design** (MIT) — art direction and frontend design. Use when starting a page or window, or when a screen reads as a template. Rule: pick a direction from the product before you pick a colour.
- **spotkit** (MIT) — minimal abstract SVG icons. Use for any new icon. Rule: Spotkit for icons; no generic icon font, no emoji as an icon.
- **awesome-motion-design** (CC0) — GSAP, Motion, Remotion, Lottie, Rive guidance. Use when writing a duration, easing or stagger. Rule: motion comes from a token, never a number typed into a component.
- **extract-design-system** (MIT) — pulls colour, type, spacing, radius and shadow tokens out of a page. Use to prove the tokens match what ships. Rule: run it on our own site to check; on references to learn, never to copy.
- **logo-design** (MIT) — logo and wordmark principles. Use when a mark is drawn or revised. Rule: a mark must read at 16 px in one colour before it gets a gradient.
- **cc-skills** (MIT) — `frontend-design-deslop` and `skill-progressive-disclosure-design`. Use when a UI reads as AI-generated. Rule: design and frontend skills only.
- **remocn** (MIT) — Remotion scenes and transitions. Use for the showreel and clips, last. Rule: do not animate a look that is about to change.
