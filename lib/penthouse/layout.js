// Original interior plan; x/z are metres, y is vertical. No outdoor cells.
export const PENTHOUSE = Object.freeze({ halfWidth: 9, halfDepth: 8, height: 3.35, partition: 2 });
export const SPAWNS = Object.freeze({ entry: { x: 0.7, z: 6.35, yaw: 0 }, studio: { x: 3.8, z: 4.1, yaw: 1.57 } });
export const ESPRESSO_MACHINE = Object.freeze({x:-5.18,y:1.01,z:2.02,width:.54,height:.54,depth:.44,centerZ:1.98});
export const AVATAR = Object.freeze({
  url: "/assets/open-world/characters/q-toonshooter-runner-casual-male.glb",
  source: "https://grab3d.com/models/characters/man-in-t-shirt/",
  license: "CC0-1.0",
  height: 1.79,
});
export const ROOMS = [
  { id: "entry", label: "Elevator foyer", bounds: [-9, 2, 4.6, 8], floor: 0x8b7770 },
  { id: "kitchen", label: "Kitchen & bar", bounds: [-9, 2, 0.2, 4.6], floor: 0x766b5a },
  { id: "lounge", label: "Panorama lounge", bounds: [-9, 2, -8, 0.2], floor: 0x866954 },
  { id: "bedroom", label: "Primary suite", bounds: [2, 9, -8, -2.2], floor: 0x846b58 },
  { id: "bath", label: "Spa bath", bounds: [2, 9, -2.2, 1.3], floor: 0x656764 },
  { id: "studio", label: "Room 03 studio", bounds: [2, 9, 1.3, 8], floor: 0x474039 },
];
export const DOORS = [
  { id: "bed-door", room: "bedroom", label: "Suite door", x: 2, z: -4.8, width: 1.65 },
  { id: "bath-door", room: "bath", label: "Bath door", x: 2, z: -0.45, width: 1.65 },
  { id: "studio-door", room: "studio", label: "Room 03 studio door", x: 2, z: 3.8, width: 1.65 },
];
const prop = (id, room, kind, x, z, w, d, h, turn = 0, solid = true) =>
  ({ id, room, kind, at: [x, z], size: [w, d, h], turn, solid });
export const PROPS = [
  prop("foyer-seat","entry","couch",-3.85,7.04,1.86,0.78,0.82),
  prop("threshold-table","entry","table",-8.37,5.32,1.1,0.68,0.86,Math.PI/2),
  prop("entry-plant","entry","plant",-8.0,7.15,0.7,0.7,1.5),
  prop("fridge","kitchen","fridge",-8.29,3.82,1.08,0.96,2.23,Math.PI/2),
  prop("counter","kitchen","counter",-8.29,1.80,2.91,0.96,0.96,Math.PI/2),
  prop("bar","kitchen","island",-4.55,2.08,3.50,1.2,1.01),
  prop("bar-stool-a","kitchen","chair",-5.85,3.35,0.62,0.62,0.93,Math.PI),
  prop("bar-stool-b","kitchen","chair",-4.84,3.35,0.62,0.62,0.93,Math.PI),
  prop("dining-table","kitchen","table",-3.55,0.88,1.62,0.78,0.77),
  prop("dining-chair","kitchen","chair",-2.36,0.94,0.62,0.65,0.92,-Math.PI/2),
  prop("sofa","lounge","couch",-4.25,-3.18,3.45,1.12,1.04,Math.PI),
  prop("coffee-table","lounge","table",-4.24,-4.71,1.82,0.92,0.47),
  prop("tv-console","lounge","media",-4.15,-7.18,2.9,0.51,1.8),
  prop("reading-chair","lounge","chair",-7.10,-5.72,1.05,1.05,1.15,Math.PI/3),
  prop("receiver-cabinet","lounge","shelf",-8.05,-1.43,1.35,0.58,0.91,Math.PI/2),
  prop("lounge-plant","lounge","plant",0.8,-6.96,0.78,0.78,1.78),
  prop("bed","bedroom","bed",6.3,-6.32,2.26,2.55,1.27),
  prop("bed-side","bedroom","table",4.58,-6.87,0.65,0.65,0.57),
  prop("right-side","bedroom","table",8.05,-6.87,0.65,0.65,0.57),
  prop("dressing","bedroom","wardrobe",8.46,-4.33,2.12,0.78,2.46,-Math.PI/2),
  prop("vanity","bath","vanity",6.15,0.76,2.08,0.66,1.03,Math.PI),
  prop("shower-box","bath","shower",8.05,-1.42,1.46,1.23,2.35,0,false),
  prop("wc","bath","toilet",7.98,0.6,0.75,0.91,1.03,Math.PI),
  prop("studio-desk","studio","desk",6.77,6.40,3.0,0.98,1.34,Math.PI),
  prop("studio-chair","studio","chair",6.7,5.17,0.81,0.81,1.12,Math.PI),
  prop("archive-shelf","studio","shelf",8.42,3.3,1.87,0.69,2.14,-Math.PI/2),
  prop("studio-seat","studio","couch",6.7,2.35,1.65,0.68,0.89),
  prop("studio-plant","studio","plant",4.1,7.1,0.48,0.58,1.48),
];

const station = (id, room, label, action, x, z, effect = null) =>
  ({ id, room, label, action, at: [x, z], effect });
export const TARGETS = [
  station("elevator","entry","Call elevator","elevator",-6.7,6.2),
  station("lights","entry","Change house lighting","toggle:lights",-2.0,6.2),
  station("fridge","kitchen","Open fridge","toggle:fridge",-7.22,3.77),
  station("microwave","kitchen","Open microwave","microwave",-7.22,2.66),
  station("drawer","kitchen","Open drawers","toggle:drawer",-7.22,1.68),
  station("sink","kitchen","Run kitchen tap","toggle:sink",-7.22,0.75),
  station("cabinet","kitchen","Open cabinets","toggle:cabinet",-3.53,3.23),
  station("espresso","kitchen","Brew an espresso","toggle:coffee",-5.18,1.04,[-5.18,1.16,1.87]),
  station("television","lounge","Power the TV","toggle:tv",-4.13,-6.06,[-4.15,1.42,-6.90]),
  station("receiver","lounge","Tune the radio","toggle:radio",-7.13,-1.14,[-7.78,1.04,-1.43]),
  station("window","lounge","Lower blinds","toggle:blinds",-0.30,-7.21),
  station("sofa","lounge","Sit on sofa","rest",-2.23,-3.93),
  station("orb","lounge","Roll the lounge ball","orb",-3.28,-2.06),
  station("wardrobe","bedroom","Open wardrobe","toggle:wardrobe",7.67,-4.42,[7.99,1.24,-4.3]),
  station("bed","bedroom","Lie down","rest",5.98,-4.57),
  station("lamp","bedroom","Left bedside lamp","toggle:bedLamp",4.54,-6.02),
  station("lamp-right","bedroom","Right bedside lamp","toggle:rightLamp",7.87,-6.02),
  station("basin","bath","Run basin tap","toggle:basin",5.74,-0.16),
  station("flush","bath","Flush toilet","flush",7.88,-0.29),
  station("shower","bath","Start the rain shower","toggle:shower",7.02,-1.36,[8.14,1.99,-1.45]),
  station("stream","studio","Switch the studio on air","toggle:onAir",5.58,5.33,[5.95,1.85,6.61]),
  station("studio-pc","studio","Use Studio PC","studio-pc",7.78,5.32),
  station("room07","studio","Enter Room 03","room07",7.67,3.41),
  ...DOORS.map((d) => ({ id: d.id, room: d.room, label: d.label, action: `door:${d.id}`, at: [d.x,d.z] })),
];

export function dimensionsFor(fixture) {
  const [w,d,h] = fixture.size;
  return Math.abs(Math.sin(fixture.turn)) > 0.95 ? [d, h, w] : [w, h, d];
}

// Drop points are on clear parts of real support surfaces. The engine
// computes their height from the same boxes that stop the player.
export const PLACES = [
  [-8.24,5.31,"entry table"], [-3.59,0.87,"dining table"],
  [-5.86,2.19,"island"], [-3.61,-4.71,"coffee table"], [5.57,6.27,"desk"],
];
export const PORTABLES = [
  {id:"meal",label:"meal",size:[.34,.13,.25],mass:.45,position:[-8.08,1.245,3.79]},
  {id:"book",label:"journal",size:[.23,.05,.29],mass:.38,position:[-4.73,.495,-4.71]},
  {id:"cup",label:"mug",size:[.16,.15,.16],mass:.31,position:[-3.16,.845,.85]},
  {id:"camera",label:"compact camera",size:[.22,.15,.224],mass:.73,position:[6.24,1.415,6.17]},
  {id:"key-fob",label:"valet key",size:[.17,.035,.085],mass:.08,position:[-8.28,.8775,5.74]},
];
