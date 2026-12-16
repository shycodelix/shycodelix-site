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
  folder: (
    <>
      <path d="M3.5 7.5a2 2 0 0 1 2-2h4l1.8 2.2h7.2a2 2 0 0 1 2 2v8.3a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2z" />
      <path d="M3.5 10.4h17" />
    </>
  ),
  note: (
    <>
      <path d="M6 3.5h8.5L19 8v12.5H6z" />
      <path d="M14 3.5V8h4.5" />
      <path d="M9 12h7" /><path d="M9 15.5h5" />
    </>
  ),
  wrench: (
    <>
      <path d="M14.5 4.6a4.6 4.6 0 0 0 5.4 6.2L10.4 20.3a2.6 2.6 0 0 1-3.7-3.7z" />
      <path d="M5.6 5.1 9 8.5" />
    </>
  ),
  activity: <path d="M3 12.5h3.4l2.3-6 3.2 11.5 2.6-7.4 1.6 1.9H21" />,
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4.5 17.5 4.6-4.3 3.5 3 2.7-2.4 4.2 3.7" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M12 3.2v2.4M12 18.4v2.4M4.8 7.6l2 1.2M17.2 15.2l2 1.2M4.8 16.4l2-1.2M17.2 8.8l2-1.2" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V4.8h5V7" />
      <path d="M6.6 7l.8 12.2h9.2L17.4 7" />
      <path d="M10.4 10.6v5.8M13.6 10.6v5.8" />
    </>
  ),
  wifi: (
    <>
      <path d="M4 9.5a12 12 0 0 1 16 0" />
      <path d="M7 13a8 8 0 0 1 10 0" />
      <path d="M10 16.3a3.4 3.4 0 0 1 4 0" />
      <circle cx="12" cy="19" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  battery: (
    <>
      <rect x="3" y="8" width="15.5" height="8" rx="2.2" />
      <path d="M21 11v2" />
      <path d="M5.4 10.3h7.4v3.4H5.4z" fill="currentColor" stroke="none" />
    </>
  ),
  volume: (
    <>
      <path d="M4 10v4h3l4.4 3.6V6.4L7 10z" />
      <path d="M15 9.2a4 4 0 0 1 0 5.6" />
      <path d="M17.6 6.8a7.5 7.5 0 0 1 0 10.4" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.8v2.2M12 19v2.2M3.6 12h2.2M18.2 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" />
    </>
  ),
  moon: <path d="M20 14.6A8.5 8.5 0 0 1 9.4 4a8.5 8.5 0 1 0 10.6 10.6Z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  code: (
    <>
      <path d="m8.5 8-4.5 4 4.5 4" />
      <path d="m15.5 8 4.5 4-4.5 4" />
      <path d="m13.2 5.5-2.4 13" />
    </>
  ),
  calc: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
      <path d="M8.5 7.5h7" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3.4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4.5h8v4a4 4 0 0 1-8 0z" />
      <path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.2" />
      <path d="M16 6h2.5a2.5 2.5 0 0 1-2.6 3.2" />
      <path d="M12 12.5V16" />
      <path d="M8.5 19.5h7" />
      <path d="M10 16h4l.8 3.5H9.2z" />
    </>
  ),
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
