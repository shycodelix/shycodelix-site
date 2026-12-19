import { PENTHOUSE, ROOMS } from "./layout.js";

const [left, right, north, south] = ROOMS.find(({id}) => id === "lounge").bounds;
const { halfWidth, height } = PENTHOUSE;
const panePitch = 2 * halfWidth / Math.ceil(2 * halfWidth / 1.8);
const reach = 6.5;

function soften(min, max, value) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

// Project the north facade's mullions, mid-rail and glazing bounds onto a
// patch of the lounge. A widening penumbra keeps the distant edges soft.
export function windowLight(x, z) {
  const depth = z - north;
  if (x <= left || x >= right || z >= south || depth <= 0 || depth >= reach) return 0;
  const glassX = x - depth * .47;
  const glassY = depth * .47;
  const pane = (glassX + halfWidth) / panePitch;
  const mullion = Math.abs(pane - Math.round(pane)) * panePitch;
  const blur = .026 + depth * .021;
  const vertical = soften(.036, .045 + blur, mullion);
  const crossbar = soften(.017, .027 + blur, Math.abs(glassY - 1.37));
  const sill = soften(.30, .44, glassY);
  const header = 1 - soften(height - .64, height - .34, glassY);
  const edge = soften(left, left + .14, glassX) * (1 - soften(right - .24, right, x));
  return vertical * crossbar * sill * header * edge * (1 - .042 * depth);
}

export function windowLightMap() {
  const width = right - left;
  const resolution = 256;
  const pixels = new Uint8Array(resolution ** 2 * 4);
  for (let row = 0; row < resolution; row++) for (let col = 0; col < resolution; col++) {
    const x = left + width * (col + .5) / resolution;
    const z = north + reach * (1 - (row + .5) / resolution);
    const alpha = Math.round(255 * windowLight(x, z));
    pixels.set([255, 255, 255, alpha], 4 * (row * resolution + col));
  }
  return { pixels, resolution, width, depth: reach, x: left + width / 2, z: north + reach / 2 };
}
