/* ---------------------------------------------------------------------------
   The desktop's wallpaper.

   Three pixel scenes, each drawn as one SVG at 160x100 and scaled up with crisp
   edges: the 2001 hills, a midnight cyber room, and a vaporwave grid. The
   palette comes from the variant, so a scene is a data change rather than a
   second component.
   --------------------------------------------------------------------------- */

const COLUMNS = 40;
const STEP = 160 / COLUMNS;

function ridge(heights) {
  let d = `M0,100 L0,${heights[0]}`;
  for (let i = 0; i < COLUMNS; i++) {
    const y = heights[i];
    d += ` L${(i * STEP).toFixed(2)},${y} L${((i + 1) * STEP).toFixed(2)},${y}`;
  }
  return `${d} L160,100 Z`;
}

// Deterministic ridges keep the server and client render identical.
const far = Array.from({ length: COLUMNS }, (_, i) =>
  Math.round(58 - 4 * Math.sin(i / 5.2) - 2 * Math.sin(i / 2.3))
);
const near = Array.from({ length: COLUMNS }, (_, i) =>
  Math.round(76 - 4 * Math.sin(i / 3.1 + 1.5) - 2 * Math.cos(i / 1.7))
);

const FAR_PATH = ridge(far);
const NEAR_PATH = ridge(near);

const TREE_COLUMNS = [3, 9, 14, 21, 27, 33, 37];
const STARS = [
  [8, 7], [19, 13], [31, 6], [44, 17], [57, 9], [66, 19], [79, 7],
  [92, 15], [104, 5], [117, 12], [129, 18], [143, 8], [152, 20], [24, 22],
  [37, 26], [61, 24], [86, 27], [112, 22], [134, 26], [148, 28],
];

const DAY = {
  skyTop: "#5F9CDC",
  skyLow: "#A8CFEF",
  sun: "#FFF0B8",
  hillFar: "#4E8C54",
  hillNear: "#356E3D",
  ground: "#5E9E52",
  tree: "#2A5C33",
};
const NIGHT = {
  skyTop: "#0E1130",
  skyLow: "#232650",
  sun: "#E8ECFF",
  hillFar: "#193024",
  hillNear: "#0E2118",
  ground: "#14291D",
  tree: "#0A1A12",
};
const MIDNIGHT = {
  skyTop: "#05060f",
  skyLow: "#101a3c",
  sun: "#BFE9FF",
  hillFar: "#0d1530",
  hillNear: "#080d1f",
  ground: "#070a18",
  tree: "#8ef0ff",
};
const GRID = {
  skyTop: "#20063a",
  skyLow: "#7b2d8e",
  sun: "#FFD2A6",
  hillFar: "#3a1a6b",
  hillNear: "#2a1150",
  ground: "#160628",
  tree: "#ff7ad9",
};

function Sun({ x, y, fill, cut, stripes }) {
  return (
    <g>
      <rect x={x + 2} y={y} width="5" height="1" fill={fill} />
      <rect x={x + 1} y={y + 1} width="7" height="1" fill={fill} />
      <rect x={x} y={y + 2} width="9" height="5" fill={fill} />
      <rect x={x + 1} y={y + 7} width="7" height="1" fill={fill} />
      <rect x={x + 2} y={y + 8} width="5" height="1" fill={fill} />
      {cut && (
        <>
          <rect x={x + 1} y={y + 1} width="3" height="3" fill={cut} />
          <rect x={x} y={y + 3} width="1" height="1" fill={fill} />
        </>
      )}
      {stripes &&
        [3, 5, 7].map((row) => (
          <rect key={row} x={x} y={y + row} width="9" height="1" fill={stripes} />
        ))}
    </g>
  );
}

export default function Wallpaper({ night = false, variant = "bliss", innerRef }) {
  // Aurora and mesh are the glass shell's wallpapers and they are not scenes:
  // no SVG, no upscaled pixels, just the gradients in `app/pixel-os.css`. They
  // still render a `.wall` element so the pointer-sway and the
  // double-click-to-show-desktop handlers keep working, which is why this is an
  // early return and not a special case inside the SVG below.
  if (variant === "aurora" || variant === "mesh") {
    return <div className={`wall night ${variant}`} ref={innerRef} aria-hidden="true" />;
  }

  const c = variant === "midnight" ? MIDNIGHT : variant === "grid" ? GRID : night ? NIGHT : DAY;
  const dark = variant !== "bliss" || night;

  return (
    <div className={`wall ${dark ? "night" : "day"} ${variant}`} ref={innerRef} aria-hidden="true">
      <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <defs>
          <linearGradient id="pxSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.skyTop} />
            <stop offset="1" stopColor={c.skyLow} />
          </linearGradient>
        </defs>
        <rect width="160" height="100" fill="url(#pxSky)" />
        <rect y="40" width="160" height="2" fill={c.skyLow} opacity=".5" />
        <rect y="43" width="160" height="1" fill={c.skyLow} opacity=".5" />

        {dark &&
          STARS.map(([x, y]) => (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="1"
              height="1"
              fill="#FFFFFF"
              opacity={variant === "bliss" ? ".85" : ".7"}
            />
          ))}

        {variant === "grid" ? (
          <>
            <Sun x={56} y={22} fill={c.sun} cut={c.skyLow} stripes={c.skyLow} />
            <rect y="62" width="160" height="38" fill={c.ground} />
            <rect y="61" width="160" height="1" fill={c.tree} opacity=".9" />
            <rect y="63" width="160" height="1" fill={c.tree} opacity=".4" />
            {Array.from({ length: 13 }, (_, i) => {
              const x = 80 + (i - 6) * 26;
              return (
                <path
                  key={`v-${i}`}
                  d={`M80,62 L${x},100`}
                  stroke={c.tree}
                  strokeWidth="1"
                  opacity={i === 6 ? ".6" : ".3"}
                />
              );
            })}
            {[2, 3, 4, 6, 8, 11, 15, 20, 26, 33].map((offset, i) => (
              <path
                key={`h-${offset}`}
                d={`M0,${62 + offset} L160,${62 + offset}`}
                stroke={c.tree}
                strokeWidth="1"
                opacity={0.5 - i * 0.03}
              />
            ))}
          </>
        ) : (
          <>
            <Sun
              x={variant === "midnight" ? 126 : night ? 118 : 110}
              y={variant === "midnight" ? 8 : night ? 9 : 11}
              fill={c.sun}
              cut={variant === "midnight" ? c.skyTop : night ? c.skyTop : null}
            />
            <path d={FAR_PATH} fill={c.hillFar} />
            {TREE_COLUMNS.map((col) => {
              const x = Math.round(col * STEP) - 1;
              const base = far[col];
              return (
                <g key={col} fill={c.tree} opacity={variant === "midnight" ? ".85" : "1"}>
                  <rect x={x + 1} y={base - 4} width="2" height="5" />
                  <rect x={x} y={base - 7} width="4" height="4" />
                  <rect x={x + 1} y={base - 8} width="2" height="1" />
                </g>
              );
            })}
            <path d={NEAR_PATH} fill={c.hillNear} />
            <rect y="86" width="160" height="14" fill={c.ground} />
            <rect y="84" width="160" height="2" fill={c.hillNear} />
            {[6, 23, 41, 58, 74, 97, 116, 138, 152].map((x) => (
              <rect key={x} x={x} y="93" width="3" height="1" fill={c.hillNear} opacity=".7" />
            ))}
            {variant === "midnight" &&
              [11, 26, 47, 68, 88, 109, 131, 149].map((x, i) => (
                <rect key={x} x={x} y={82 - (i % 3)} width="1" height="2" fill="#8ef0ff" opacity=".55" />
              ))}
          </>
        )}

        {variant === "midnight" && <rect y="0" width="160" height="100" fill="#05060f" opacity=".18" />}
      </svg>
    </div>
  );
}
