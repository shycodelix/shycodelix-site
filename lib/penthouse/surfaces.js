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
        const grout=col%32===0||row%32===0;
        sample = 223 + 18 * vein + noise * 6 - (grout?57:0);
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
    }else if(kind==="marble"){
      const fault=Math.sin(10*u+5*v+.36*Math.cos(14*v+8*u)+.13*Math.sin(37*u+44*v));
      const streak=64*Math.exp(-110*fault*fault)+20*Math.exp(-7*fault*fault);
      r=238-streak+thread*.37;g=r-4;b=r-8;
    }else if(kind==="dawn"||kind==="dusk"){
      // Companion ink landscapes, sandstone and jade on warm paper.
      const dawn=kind==="dawn", x=dawn?u:1-u;
      const sun=Math.hypot(.55*(x-.68),v-.72);
      const ridge=.49+.12*Math.sin(5*x)+.033*Math.cos(19*x)+.01*Math.sin(55*x);
      const grain=thread*.45;
      const dye=v<.16+.1*Math.cos(4*x) ? [6,18,20]
        : v<.34-.1*Math.sin(6*x) ? [16,48,47]
        : v<ridge ? [54,81,77]
        : sun<.086 ? [239,77,32]
        : dawn ? [226,184,135] : [86,120,139];
      r=dye[0]+grain;g=dye[1]+grain;b=dye[2]+grain;
    }else if(kind==="plaster"){
      // Recessed warm cove and pools of light on limewash.
      const wash=Math.exp(-13*(1-v))+.55*Math.exp(-9*((u-.5)**2+(v-.69)**2));
      const base=117+3*Math.cos(37*u+31*v)+thread*.22-65*Math.exp(-9*v);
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

// Original tileable microdetail for the two lounge hero props. Colour,
// roughness and tangent-space relief are baked separately, once at mount.
export function loungeSurface(kind) {
  const resolution = 128, count = resolution ** 2;
  const albedo = new Uint8ClampedArray(count * 4);
  const normal = new Uint8ClampedArray(count * 4);
  const roughness = new Uint8ClampedArray(count * 4);
  const relief = new Float32Array(count);
  const stone = kind === "satin-stone";
  for (let y = 0; y < resolution; y++) for (let x = 0; x < resolution; x++) {
    const u = (x + .5) / resolution, v = (y + .5) / resolution;
    const fleck = Math.sin(TURN * (37*u + 19*v)) * Math.cos(TURN * (31*u - 23*v));
    let tone, sheen, height;
    if (stone) {
      const strata = TURN * (4*v + u + .17*Math.sin(TURN*(u-v)) + .035*Math.cos(TURN*(3*u+3*v)));
      const layers = Math.sin(strata);
      const pores = Math.pow(Math.max(0, fleck), 4);
      tone = 217 + 13*layers + 6*Math.sin(strata*3) + 5*fleck - 24*pores;
      sheen = 143 + 11*layers + 20*pores;
      height = .42*layers - .55*pores;
    } else {
      const grain = TURN * (19*u + v + .25*Math.sin(TURN*v) + .08*Math.cos(TURN*(4*u-2*v)));
      const bands = Math.sin(grain);
      const open = Math.pow(Math.max(0, Math.sin(grain*2.0)), 6);
      tone = 211 + 19*bands + 16*Math.cos(TURN*4*u) - 12*open + 4*fleck;
      sheen = 139 + 10*bands + 18*open;
      height = .36*bands - .30*open;
    }
    const i = y*resolution+x;
    relief[i] = height;
    albedo.set(stone ? [tone+4,tone,tone-8,255] : [tone+10,tone,tone-15,255],4*i);
    roughness.set([sheen,sheen,sheen,255],4*i);
  }
  const heightAt = (x,y) => relief[((y+resolution)%resolution)*resolution+(x+resolution)%resolution];
  for (let y = 0; y < resolution; y++) for (let x = 0; x < resolution; x++) {
    const dx = .17*(heightAt(x-1,y)-heightAt(x+1,y));
    const dy = .17*(heightAt(x,y-1)-heightAt(x,y+1));
    const length = Math.hypot(dx,dy,1);
    normal.set([127.5*(1+dx/length),127.5*(1+dy/length),127.5*(1+1/length),255],4*(y*resolution+x));
  }
  return { resolution, albedo, normal, roughness };
}

// World-space indirect light for the floor. Only permanent walls cast
// edge shade, so a doorway stays lit as the hinged panel opens.
export function floorLight(x,z,walls){
  let distance=Infinity;
  for(const {min,max} of walls){
    const dx=Math.max(min[0]-x,0,x-max[0]);
    const dz=Math.max(min[2]-z,0,z-max[2]);
    distance=Math.min(distance,Math.hypot(dx,dz));
  }
  const ambient=1-.52*Math.exp(-distance*3);
  const cove=Math.exp(-1.15*(x-1.16)**2)*(.55+.45*Math.cos(1.46*(z-5.5)));
  const window=Math.exp(-.55*(z+8))+Math.exp(-.55*(x+9));
  return [ambient*(1+.42*cove),ambient*(1+.19*cove+.08*window),ambient*(1+.28*window)];
}
