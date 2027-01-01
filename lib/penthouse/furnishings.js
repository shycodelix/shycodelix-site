import { PLATE, TRAY_TOP } from "./shower.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { broadleaf } from "./foliage.js";

// Normalized local coordinates shared by the ceramic, brass and running water.
export const BASIN = Object.freeze({ x: .20, z: .08, drain: .655, outlet: .933 });

// Shared ceramic profile and waterline in the fixture's unit box.
export const WC = Object.freeze({ z: .128, rx: .265, rz: .294, low: .20, high: .32, throat: .25, lip: .65 });

// Original low-poly props for the Avante penthouse. All prototypes are
// authored in a unit box, with +Z facing out and the origin on the floor.
export function buildFurnishing(THREE, kind, [w, d], h, finishes={}) {
  const out = new THREE.Group();
  out.name = kind;
  out.scale.set(w, h, d);
  const colors = {
    oak: [0x825233, .64], dark: [0x252626, .55], brass: [0xb89659, .27, .68],
    linen: [0xede4d3, .85], green: [0x285c50, .56], stone: [0xebe3ce, .42],
    screen: [0x1b3345, .22], leaf: [0x547944, .72], glass: [0x99bcc9, .23, .12],
    white: [0xfff7e4, .34], fabric: [0xb39a75, .87],
    satinStone: [0xe9d8bc, .84], walnutVeneer: [0x98613a, .87], bronze: [0x735644, .43, .53],
  };
  const materials = new Map();
  const shapes = new Map();
  function material(name) {
    if (!materials.has(name)) {
      const [color, roughness, metalness = 0] = colors[name];
      const finish = finishes[name];
      const maps = finish?.isTexture ? { map:finish } : finish;
      materials.set(name, new THREE.MeshStandardMaterial({
        color, roughness, metalness, ...maps,
        ...(name === "glass" ? { transparent: true, opacity: .36, depthWrite: false } : {}),
      }));
    }
    return materials.get(name);
  }
  function shape(key, make) {
    if (!shapes.has(key)) shapes.set(key, make());
    return shapes.get(key);
  }
  function mesh(geometry, key, x, y, z, sx, sy, sz) {
    const item = new THREE.Mesh(geometry, material(key));
    item.position.set(x, y, z);
    item.scale.set(sx, sy, sz);
    item.castShadow = key !== "glass";
    item.receiveShadow = true;
    out.add(item);
    return item;
  }
  function box(key, x, y, z, sx, sy, sz) {
    const geometry=["green","linen","fabric"].includes(key)&&Math.min(sx,sy,sz)>.035
      ? shape("upholstery",()=>new RoundedBoxGeometry(1,1,1,1,.135))
      : shape("box",()=>new THREE.BoxGeometry(1,1,1));
    return mesh(geometry, key, x, y, z, sx, sy, sz);
  }
  function softened(key, x, y, z, sx, sy, sz) {
    return mesh(shape("softened edge", () => new RoundedBoxGeometry(1,1,1,1,.10)), key, x,y,z,sx,sy,sz);
  }
  function round(key, x, y, z, sx, sy, sz) {
    return mesh(shape("sphere", () => new THREE.SphereGeometry(.5, 10, 6)), key, x, y, z, sx, sy, sz);
  }
  function tube(key, x, y, z, sx, sy, sz, taper = 1) {
    return mesh(shape(`tube:${taper}`, () => new THREE.CylinderGeometry(.5 * taper, .5, 1, 8)), key, x, y, z, sx, sy, sz);
  }
  function fourLegs(top, insetX = .36, insetZ = .34, key = "oak") {
    for (const x of [-insetX, insetX]) for (const z of [-insetZ, insetZ]) {
      box(key, x, top / 2, z, .065, top, .065);
      box("brass", x, .037, z, .071, .074, .071);
    }
  }
  function drawers(count, top = .86) {
    box("oak", 0, top / 2 + .04, 0, .96, top, .86);
    box("dark", 0, .046, 0, .91, .092, .78);
    for (let i = 0; i < count; i++) {
      const height = top / count;
      box(i % 2 ? "oak" : "fabric", 0, .04 + height * (i + .5), .44, .93, height - .025, .045);
      box("brass", 0, .04 + height * (i + .58), .478, .22, .025, .038);
    }
  }
  switch (kind) {
    case "couch":
    case "sofa": {
      fourLegs(.16);
      box("green", 0, .27, 0, .98, .23, .88);
      box("green", 0, .65, -.36, .98, .57, .19);
      box("oak", 0, .18, -.445, .91, .075, .05);
      for(let i=-5;i<=5;i++)box("green", i*.082, .659, -.44, .078, .535, .053);
      for (const x of [-.32, 0, .32]) {
        box("linen", x, .46, .09, .30, .18, .67);
        const cushion = box("linen", x, .7, -.24, .30, .4, .13);
        cushion.rotation.x = -.12;
      }
      for (const x of [-.46, .46]) box("green", x, .52, .01, .085, .35, .9);
      for (const x of [-.36, .36]) {
        const pillow = box(x<0?"fabric":"green", x, .68, -.1, .15, .33, .16);
        pillow.rotation.x = -.28;
        pillow.rotation.z = Math.sign(x) * .27;
      }
      break;
    }
    case "coffee-table":
      // Travertine slab over two broad, inset timber pedestals. The shadow
      // line reads at eye height without changing the support/collision box.
      for (const x of [-.295,.295]) {
        softened("walnutVeneer", x,.407,0,.207,.814,.72);
        box("bronze",x,.026,0,.221,.052,.74);
      }
      box("dark",0,.836,0,.927,.050,.866);
      softened("satinStone",0,.930,0,1,.140,.982);
      break;
    case "table":
      fourLegs(.82);
      box("dark", 0, .82, 0, .88, .07, .8);
      box("brass", 0, .88, 0, .97, .06, .91);
      box("stone", 0, .944, 0, 1, .08, .96);
      break;
    case "media":
    case "tv":
      drawers(2, .32);
      box("dark", 0, .455, -.09, .96, .075, .10);
      box("dark", 0, .728, -.17, .94, .51, .078);
      box("screen", 0, .728, -.125, .898, .467, .018);
      box("brass", 0, .48, -.124, .95, .014, .018);
      break;
    case "desk":
      fourLegs(.72);
      box("oak", 0, .77, 0, .99, .105, .94);
      box("dark", .12, .89, -.30, .56, .196, .075);
      box("screen", .12, .896, -.253, .52, .163, .015);
      box("dark", -.04, .83, .14, .42, .021, .22);
      box("brass", .38, .84, .13, .06, .035, .10);
      break;
    case "chair":
      fourLegs(.48);
      box("green", 0, .51, .03, .92, .15, .85);
      box("oak", 0, .77, -.38, .94, .46, .10);
      for (const x of [-.3, -.15, 0, .15, .3]) box("brass", x, .77, -.315, .022, .32, .025);
      break;
    case "bed":
      box("oak", 0, .13, 0, 1, .24, .98);
      box("green", 0, .54, -.46, 1, .89, .08);
      for(let i=-4;i<=4;i++)box("green",i*.106,.66,-.408,.1,.6,.064);
      box("brass",0,.979,-.453,.98,.015,.092);
      box("linen", 0, .29, 0, .95, .17, .91);
      box("fabric", 0, .38, .12, .96, .065, .65);
      box("green", 0, .424, .33, .96, .04, .21);
      box("linen", 0, .414, -.18, .95, .048, .085);
      for(const z of [.254,.272,.389,.407])box("fabric",0,.445,z,.91,.005,.007);
      for (const x of [-.23,.23]){
        box("linen",x,.433,-.285,.407,.14,.191).rotation.y=x*.31;
        box("fabric",x,.505,-.326,.36,.21,.087).rotation.x=-.34;
      }
      break;
    case "wardrobe":
      box("dark", 0, .49, 0, 1, .98, .91);
      for (const x of [-.235, .235]) {
        box("oak", x, .505, .459, .45, .91, .055);
        for (let j = -2; j <= 2; j++) box("fabric", x + j * .065, .505, .492, .017, .86, .025);
        box("brass", x * .23, .52, .52, .035, .26, .033);
      }
      break;
    case "island":
    case "kitchen":
      box("oak", 0, .45, 0, .89, .86, .84);
      box("dark", 0, .053, 0, .81, .105, .76);
      for (let i = -5; i <= 5; i++) box("fabric", i * .069, .46, .431, .026, .73, .035);
      box("stone", 0, .91, 0, 1, .14, .98);
      box("dark", .21, .987, -.13, .33, .023, .34);
      for (const [x, z] of [[-.02, -.1], [.15, -.1], [-.02, .1], [.15, .1]]) tube("brass", .14 + x, .995, -.13 + z, .054, .01, .096);
      break;
    case "cabinet":
      drawers(3);
      box("stone", 0, .932, 0, 1, .092, .95);
      break;
    case "vanity": {
      const { x, z, drain, outlet } = BASIN;
      drawers(2, .47);
      box("stone", 0, .56, 0, .99, .104, .96);
      // Revolve a shallow ceramic vessel with a rolled lip and a sloping well.
      const profile = [[.32,.612],[.44,.69],[.50,.788],[.49,.797],
        [.46,.797],[.43,.783],[.36,.70],[.25,.666],[.036,.65]];
      const bowl = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), 16);
      mesh(bowl, "white", x, 0, z, .293, 1, .55);
      tube("bronze", x, drain - .007, z, .027, .012, .052);
      tube("dark", x, drain - .001, z, .018, .002, .035);
      // Leave the Blender mirror and toiletry tray clear of the mixer.
      box("stone", 0, .694, -.422, .96, .164, .072);
      tube("bronze", x, .623, -.29, .037, .022, .115);
      tube("brass", x, .808, -.29, .022, .36, .069);
      box("brass", x, .975, -.12, .021, .031, .47);
      tube("bronze", x, outlet + .015, z, .016, .03, .05);
      box("brass", x - .033, .89, -.29, .059, .012, .032);
      break;
    }
    case "shower":
      box("stone", 0, TRAY_TOP / 2, 0, 1, TRAY_TOP, .99);
      box("glass", -.45, .51, -.03, .035, .86, .86);
      box("glass", 0, .51, -.455, .86, .86, .03);
      for (const x of [-.46, .46]) box("brass", x, .51, -.46, .029, .87, .032);
      // A continuous riser, elbow and downpipe support the rain head.
      tube("brass", PLATE[0], .605, -.39, .024, .64, .028);
      for (const y of [.31, .8]) box("bronze", PLATE[0], y, -.42, .048, .024, .076);
      box("brass", PLATE[0], .918, -.215, .024, .014, .378);
      tube("brass", PLATE[0], .905, PLATE[2], .024, .027, .028);
      tube("brass", PLATE[0], .888, PLATE[2], .226, .012, .256);
      tube("dark", ...PLATE);
      box("bronze", -.45, .936, -.03, .038, .009, .872);
      box("bronze", -.45, .516, .394, .038, .84, .013);
      break;
    case "toilet": {
      const { z, rx, rz, low, high, throat, lip } = WC;
      // A floor-standing pedestal curves back into an open well. Keep
      // the seat at 43 cm and leave the water clear of the rolled edge.
      const profile = [[.57,0],[.54,.15],[.94,.32],[1,.38],[.98,.419],
        [.75,.419],[.70,.397],[lip,high],[throat,low],[.19,.185]];
      const shell = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), 16);
      mesh(shell, "white", 0, 0, z, rx, 1, rz);
      tube("dark", 0, .181, z, .12, .01, .14);
      box("white", 0, .20, -.27, .39, .40, .34);
      box("white", 0, .59, -.315, .57, .38, .29);
      box("stone", 0, .794, -.315, .58, .028, .30);
      tube("brass", 0, .813, -.315, .112, .01, .092);
      break;
    }
    case "plant":
      tube("dark", 0, .18, 0, .70, .36, .74, 1.28);
      // The tall floor planter gets a mature, shaped canopy. Compact
      // planters retain the smaller silhouette used in the foyer and studio.
      if (h >= 1.7) {
        tube("bronze", 0, .365, 0, .90, .027, .94);
        tube("dark", 0, .379, 0, .79, .012, .82);
        out.add(broadleaf(THREE));
        break;
      }
      tube("oak", 0, .365, 0, .90, .02, .94);
      tube("oak", 0, .58, 0, .055, .5, .055);
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        const leaf = round(i % 2 ? "leaf" : "green", Math.sin(angle) * .19, .66 + (i % 3) * .10, Math.cos(angle) * .19, .28, .17, .57);
        leaf.rotation.set(.38, angle, 0);
      }
      break;
    case "speaker":
      box("dark", 0, .49, 0, .96, .98, .92);
      for (const y of [.32, .71]) {
        tube("brass", 0, y, .473, .56, .026, .29).rotation.x = Math.PI / 2;
        tube("screen", 0, y, .496, .43, .033, .23).rotation.x = Math.PI / 2;
      }
      break;
    case "lamp":
      tube("brass", 0, .045, 0, .73, .09, .73);
      tube("dark", 0, .445, 0, .09, .8, .09);
      tube("linen", 0, .87, 0, .93, .25, .93, .67);
      break;
    case "receiver-cabinet":
      // A compact walnut credenza, with a real undercut, recessed door
      // seams and small asymmetric dimples in the metal pull rails.
      for (const x of [-.378,.378]) box("bronze",x,.072,0,.071,.144,.78);
      softened("walnutVeneer",0,.534,-.032,.99,.813,.90);
      box("dark",0,.529,.421,.937,.720,.078);
      for (const x of [-.311,0,.311]) {
        softened("walnutVeneer",x,.526,.463,.301,.707,.055);
        box("bronze",x,.760,.491,.104,.019,.016);
      }
      softened("walnutVeneer",0,.969,0,1,.062,.98);
      break;
    case "shelf":
      for (const x of [-.45, .45]) box("oak", x, .50, 0, .075, 1, .93);
      for (const y of [.055, .36, .65, .96]) box("oak", 0, y, 0, 1, .06, .97);
      for (let i = 0; i < 6; i++) box(i % 2 ? "green" : "linen", -.32 + i * .105, .48, .11, .073, .18, .45);
      tube("brass", .30, .752, .07, .19, .135, .37, .57);
      break;
    default:
      drawers(2, .8);
      box("oak", 0, .88, 0, 1, .09, 1);
  }
  return out;
}
