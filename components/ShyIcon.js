/* ---------------------------------------------------------------------------
   ShyIcon — the site's own icon set.

   Twelve on a 24 px grid, drawn as inline SVG with one stroke weight (1.75) and
   round caps, so they stay crisp at DPR 1, 2 and 3 and inherit `currentColor`.
   Sized in `em`, never in a bitmap: an icon here can go from 14 px in a caption
   to 48 px in a hero without a second asset.

   No emoji, no glyph substitution, no PNG.
   --------------------------------------------------------------------------- */

const PATHS = {
  "arrow-ne": <><path d="M7 17 17 7" /><path d="M8 7h9v9" /></>,
  "arrow-down": <><path d="M12 4v16" /><path d="m6 14 6 6 6-6" /></>,
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.4 2.6 3.6 5.4 3.6 8.5s-1.2 5.9-3.6 8.5c-2.4-2.6-3.6-5.4-3.6-8.5s1.2-5.9 3.6-8.5Z" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="m3.8 7.2 8.2 6 8.2-6" />
    </>
  ),
  file: (
    <>
      <path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z" />
      <path d="M13.5 3.5V9H19" />
    </>
  ),
  play: <path d="M8 5.2v13.6L19 12 8 5.2Z" />,
  pause: <><path d="M9 5v14" /><path d="M15 5v14" /></>,
  terminal: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="m7.5 10 2.4 2.4-2.4 2.4" />
      <path d="M12.8 15h3.7" />
    </>
  ),
  cube: (
    <>
      <path d="M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6z" />
      <path d="M4 7.6 12 12l8-4.4" />
      <path d="M12 12v8.8" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="10" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 18v3" />
    </>
  ),
  spark: <path d="M12 3.2l1.9 5.4 5.4 1.9-5.4 1.9L12 17.8l-1.9-5.4L4.7 10.5l5.4-1.9z" />,
  pin: (
    <>
      <path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0C5.5 15 12 21 12 21Z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  caret: <path d="m9 5 7 7-7 7" />,
};

export default function ShyIcon({ name, size = "1.1em", stroke = 1.75, className, title }) {
  const art = PATHS[name];
  if (!art) return null;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : "true"}
      role={title ? "img" : undefined}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {art}
    </svg>
  );
}
