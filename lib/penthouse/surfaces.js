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

// Linear tint maps shared across the apartment. Wood follows the long
// vertical grain of the doors. The runner repeats one woven medal per tile.
export function finishSurface(kind) {
  const resolution=128;
  const pixels=new Uint8ClampedArray(resolution**2*4);
  for(let row=0;row<resolution;row++)for(let col=0;col<resolution;col++){
    const u=(col+.5)/resolution, v=(row+.5)/resolution;
    const thread=10*Math.cos(Math.PI*col)+8*Math.sin(TURN*(row+u)/3);
    let r,g,b;
    if(kind==="oak"){
      const grain=TURN*(13*u+.16*Math.sin(TURN*(v+2*u))+.09*Math.cos(TURN*(v-5*u)));
      r=g=b=198+22*Math.sin(grain)+12*Math.cos(grain*3)+15*Math.sin(TURN*3*u);
    }else if(kind==="plaster"){
      // Recessed warm cove and pools of light on limewash.
      const wash=Math.exp(-13*(1-v))+.55*Math.exp(-9*((u-.5)**2+(v-.69)**2));
      const base=117+8*Math.cos(37*u+31*v)+thread*.3-65*Math.exp(-9*v);
      r=base+147*wash;g=base+102*wash;b=base+53*wash;
    }else if(kind==="rug"){
      const diamond=Math.abs(u-.5)+Math.abs(v-.5);
      const border=Math.abs(v-.5);
      const line=Math.min(Math.abs(diamond-.31),Math.abs(diamond-.39),Math.abs(border-.395));
      const dye=line<.014 || diamond<.068 ? 244 : diamond<.27 ? 142 : 89;
      r=dye+thread;g=dye*.9+thread;b=dye*.81+thread;
    }else{
      r=g=b=210+thread+13*Math.sin(TURN*(u*13+v*8));
    }
    pixels.set([r,g,b,255],4*(row*resolution+col));
  }
  return {pixels:new Uint8Array(pixels.buffer),resolution};
}
