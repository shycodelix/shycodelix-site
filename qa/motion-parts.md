# The five motion parts, and where they live

| part | file | what it does |
| --- | --- | --- |
| 1. reading type | `components/HomeMotion.js` (`splitWords`, `linesOf`, `reveal`) | splits the hero lines and every `h2` into words, groups them into lines by offset, and rises each line with `duration = 320 ms + 14 ms × characters`. Text stays one string for search and screen readers. |
| 2. scroll type | `components/HomeMotion.js` (scroll fill) + `components/home-motion.css` (`--hm-progress`) | each tracked heading sets `--hm-progress` from its position; each word's opacity is `0.2 + 0.8 × clamp(progress × words − wordIndex)`, so the read part is solid and the rest is 20%. |
| 3. the field | `components/HomeMotion.js` (`makeField`) | one WebGL fullscreen triangle (one draw call) with grain, a warm glow that follows the pointer, and a chromatic edge. Starts after `requestIdleCallback`, DPR capped at 2, loop stops on `visibilitychange` and when the hero leaves the viewport. |
| 4. micro | `components/HomeMotion.js` (pill, plates, labels) + `home-motion.css` | magnetic pill (up to 7 px), plates tilt 2.4° with 9 px inner-image parallax, links draw an underline from the left, mono labels track the pointer. |
| 5. routes | `app/template.js` | every route mounts with a 380 ms fade and a 10 px rise; links prefetch on hover and focus. Anchors stay real links, so Back restores the browser's own scroll. |

No code path reads `prefers-reduced-motion` or the desk's motion scale.
`npm run check:motion` stays clean.
