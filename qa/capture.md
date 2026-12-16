# Live home capture

- URL: `https://shy-jble.freemilk.app/`
- Captured: 2026-12-13 (curl, ~01:35 UTC)
- HTML: `refs/live-home/index.html`, 152,125 bytes
- CSS: 7 files under `refs/live-home/_next/static/css/`
- Fonts and images: downloaded beside the CSS, 35 media files
- Motion: the live page has not been edited. The capture is the target.

## CSS hashes (sha256)

```
5250ddbc779920049a458d2c64154a9bd280bca5e51c36e51a247eef091eb2dd  _next/static/css/017aa6419d5423de.css
8a48a921b7418cb61b8eeef699c1b2fd6e1cc916c51c8c24a19fcb441c0a61d5  _next/static/css/25f317b258edb41c.css
15bc70b8d5a1030b70ce6319f642de6c6cc13737f490d013a6b9da985f69cc62  _next/static/css/608b991e65c7a252.css
354e5da4e82a01cf20d8abe577fdd93f02349c9a4959db82c6764b2f4b04bda7  _next/static/css/778c307e94bba722.css
3d7870352c7a9c96b4f5987850b6976b706e584bd952555321bfbc7b112d6827  _next/static/css/838a66c8fa28bc1c.css
0415478b6e05134235441788226bdaeec6eead292f22529e38333739217eb392  _next/static/css/8602b1f56ff6c767.css
e91f849c56106a28cea0929860a446cbbb3ab6d9a8d20310ea132f61c700ce36  _next/static/css/f2f0e5d924982a4b.css
```

## Offline render check

```
cd refs/live-home && python3 -m http.server 3010        # cap=200
node /tmp/cap.js                                        # folds + data at 1440x900
```

The capture renders the reader home with the four corner plates, the orange
arcs, the three-line headline, `Email me`, `Résumé (PDF)`, `Creator room`,
`CEBU, PH` and `OPEN TO WORK`. Only the JS chunks 404 offline, so nothing is
hydrated; the CSS alone lays out the fold. That is why the plates show at load.

Measured in the offline capture at 1440x900:

| field | value |
| --- | --- |
| `.rh-lines` | 112px / 94.08px / -4.48px / 800 |
| `.rh-sub` | 18.4px / 28.52px |
| plates (5) | 208x151, 224x162, 208x151, 208x151, 160x178 |
| page height | 22237px |

## Fonts and images

The 5 fonts map by sha256 to files already in `app/fonts`, all OFL:

| capture file | repo file |
| --- | --- |
| `57442dcd0682b729-s.p.ttf` | `app/fonts/archivo-variable.ttf` |
| `65458149c0216615-s.p.ttf` | `app/fonts/dm-sans-variable.ttf` |
| `6e2c0b91fa085f0d-s.p.ttf` | `app/fonts/press-start-2p.ttf` |
| `961d42bcc96a3f71-s.p.ttf` | `app/fonts/silkscreen.ttf` |
| `e96e15292515bfc8-s.p.woff2` | `app/fonts/outfit-latin.woff2` |

The images the home uses already exist in `public/` (`photos/`, `kit/`,
`brands/`, `work/`, `avante/`, `icon.png`), so the import copies none of them.
No new licence entry is needed.
