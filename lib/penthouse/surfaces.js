// Original periodic textures. The sample is a neutral multiplier for the
// room's tint, and is also used as a subtle height signal. No external assets.
const RESOLUTION = 64;
const TURN = 2 * Math.PI;
const STYLE = {
  travertine: { metres: [2, 2], roughness: .52, relief: .010 },
  tile: { metres: [1.2, 1.2], roughness: .38, relief: .014 },
  walnut: { metres: [2, 2], roughness: .67, relief: .006 },
  concrete: { metres: [2.4, 2.4], roughness: .88, relief: .012 },
};
const ROOM_FINISH = {
  entry: "travertine", kitchen: "travertine", lounge: "walnut",
  bedroom: "walnut", bath: "tile", studio: "concrete",
};

export function floorSurface(room) {
  const kind = ROOM_FINISH[room] ?? "concrete";
  const pixels = new Uint8Array(RESOLUTION ** 2 * 4);
  for (let row = 0; row < RESOLUTION; row++) {
    for (let col = 0; col < RESOLUTION; col++) {
      const u = (col + .5) / RESOLUTION, v = (row + .5) / RESOLUTION;
      const noise = Math.sin(TURN * (11 * u + 17 * v)) * Math.cos(TURN * (7 * u - 13 * v));
      let sample;
      if (kind === "walnut") {
        const plank = Math.floor(u * 8);
        const grain = Math.sin(TURN * (26 * u + .22 * Math.sin(TURN * v) + .18 * Math.cos(TURN * (2 * v + u))));
        sample = 218 + 13 * grain + 8 * Math.sin(plank * 3) + noise * 4;
        if ((col % (RESOLUTION / 8)) === 0 || (row + plank * 11) % RESOLUTION === 0) sample -= 31;
      } else if (kind === "tile") {
        const grout = col % (RESOLUTION / 2) === 0 || row % (RESOLUTION / 2) === 0;
        sample = grout ? 171 : 230 + 6 * Math.sin(TURN * (u - 2 * v)) + 4 * noise;
      } else if (kind === "travertine") {
        const vein = Math.sin(TURN * (3 * u + 2 * v) + .75 * Math.cos(TURN * (v - u)));
        sample = 229 + 13 * vein + noise * 5;
      } else {
        sample = 221 + 11 * noise + 8 * Math.sin(TURN * (3 * u + v)) * Math.cos(TURN * (u - 2 * v));
      }
      const p = 4 * (row * RESOLUTION + col);
      pixels[p] = pixels[p + 1] = pixels[p + 2] = Math.round(sample);
      pixels[p + 3] = 255;
    }
  }
  return { kind, ...STYLE[kind], resolution: RESOLUTION, pixels };
}

export function surfaceRepeat({ metres }, width, depth) {
  return [width / metres[0], depth / metres[1]];
}
