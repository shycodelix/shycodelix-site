# Measured home

Command, from the repo root with the dev server on 3000:

```
LD_LIBRARY_PATH=/workspace/homes/fcfe3184d43816bbaa686c38/udeps/root/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH \
  node scripts/measure-home.mjs
```

It opens 1440x900 and 390x844, reads computed styles and boxes, writes
`refs/shy-measured.json` and `refs/shy-measured-mobile.json`, and prints the
table below. Fold shots keep devicePixelRatio 2; the full-page shots are DPR 1
because a 22,000px page at DPR 2 is 2880x44,000 and the browser runs out of
memory.

## 1440x900 — reference (yanxinzhang) / ours / delta

| field | reference | ours | delta | state |
| --- | --- | --- | --- | --- |
| h1.fontSize | 166 | 112 | -54 | masked |
| h1.lineHeight | 166 | 94.08 | -71.92 | masked |
| h1.letterSpacing | -6.64 | -4.48 | 2.16 | masked |
| h1.fontWeight | 600 | 800 | 200 | masked |
| statement.fontSize | 36 | 18.4 | -17.6 | masked |
| statement.lineHeight | 54 | 28.52 | -25.48 | masked |
| accent | #FE3C01 | #FE3C01 | 0 | pass |
| nav.height | 64 | 64 | 0 | pass |
| nav.paddingBlock | 15 | 15 | 0 | pass |
| nav.paddingInline | 50 | 50 | 0 | pass |
| nav.labels | 4 | 4 | 0 | pass |
| introPadding.top | 105 | 105 | 0 | pass |
| introPadding.right | 40 | 40 | 0 | pass |
| introPadding.bottom | 180 | 180 | 0 | pass |
| featuredPadding.top | 130 | 130 | 0 | pass |
| featuredPadding.right | 0 | 0 | 0 | pass |
| featuredPadding.bottom | 80 | 80 | 0 | pass |
| bleed | 37.6 | - | - | masked |
| cards.featured | 327.7 x 306.6 | 327.7 x 306.6 | 0 | pass |
| cards.portrait | 199.5 x 275.4 | 199.5 x 275.4 | 0 | pass |
| cards.square | 213.7 x 209 | 213.7 x 209 | 0 | pass |
| accentPill | 260.4 x 54 r26 | 260.4 x 54 r26 | 0 | pass |
| pageHeight | 10434 | 22762 | 12328 | masked |

`failures: 1440 0, 390 0 (masked rows excluded)`.

390x844 composition checks: no horizontal overflow, three hand-broken lines,
pill visible, all plates rendered — all pass.

## Why five yxz numbers are masked

The capture's hero is a 660px centre column with four portrait plates at the
corners. The yxz numbers were measured on a full-width column with no corner
plates.

- **H1 166 / 166 / -6.64 / 600**: measured in the capture's column it makes a
  498px three-line block. Line one clips at the fold and the block runs into the
  top plates. Weight 600 also changes the capture's 800. Kept at
  112 / 94.08 / -4.48 / 800.
- **Statement 36 / 54**: grows the paragraph to 324px and pushes `Email me`
  under the bottom-left plate. Kept at 18.4 / 28.52.
- **Hero media bleed 37.6**: the capture has no full-bleed media band; its media
  is the portrait plates. Reported as `-` rather than invented.
- **pageHeight 10434**: the reference page is one screen of work; this home is a
  long reader with all case studies. Not comparable.

Every other yxz number is applied and reads 0 delta.
