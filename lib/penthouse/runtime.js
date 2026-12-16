import { box, createRoom, ROOM_STEP, stepRoom } from "../../packages/avante-engine/src/room.js";
import { DOORS, PENTHOUSE, PROPS, ROOMS, SPAWNS, TARGETS, dimensionsFor } from "./layout.js";

const { halfWidth: W, halfDepth: D, height: H, partition: X } = PENTHOUSE;
export function rectangle(x, z, w, d, h, id, { solid = true, base = 0 } = {}) {
  return box([x - w / 2, base, z - d / 2], [x + w / 2, base + h, z + d / 2], id, { solid });
}
function partitionBoxes() {
  const walls = [];
  let start = -D;
  for (const door of DOORS) {
    const end = door.z - door.width / 2;
    walls.push(rectangle(X, (start+end)/2, 0.18, end-start, H, `partition-${door.id}`));
    start = door.z + door.width / 2;
  }
  walls.push(rectangle(X, (start+D)/2, 0.18, D-start, H, "partition-end"));
  for (const z of [-2.2, 1.3]) walls.push(rectangle((X+W)/2,z,W-X,0.16,H,`inner-${z}`));
  return walls;
}
export function createPenthouse(start = "entry") {
  const walls = [
    box([-W-0.2,0,-D],[-W,H,D],"wall-west"),
    box([W,0,-D],[W+0.2,H,D],"wall-east"),
    box([-W,0,-D-0.2],[W,H,-D],"wall-north"),
    box([-W,0,D],[W,H,D+0.2],"wall-south"),
    ...partitionBoxes(),
  ];
  const doors = DOORS.map((d) => ({
    ...d, angle: 0, velocity: 0, push: 0, open: 1.46, opened: false,
    blocker: rectangle(d.x,d.z,0.16,d.width,2.3,d.id),
  }));
  const room = createRoom({
    boxes: [...walls, ...doors.map((d) => d.blocker),
      ...PROPS.filter((p) => p.solid).map((p) => {
        const [width,height,depth] = dimensionsFor(p);
        return rectangle(p.at[0],p.at[1],width,depth,height,p.id);
      })],
    bodies: [{ id:"orb",shape:"sphere",size:[0.3,0.3,0.3],radius:0.15,position:[-3.25,0.15,-2.35],restitution:0.44 }],
  });
  room.doors = doors;
  Object.assign(room.player, SPAWNS[start] || SPAWNS.entry);
  return { room, walls, doors, flags: { lights:false,coffee:false,tv:false,radio:false,wardrobe:false,bedLamp:false,shower:false,onAir:false }, moving:false, running:false };
}
export function currentRoom(state) {
  const { x,z } = state.room.player;
  return ROOMS.find(({ bounds:[x0,x1,z0,z1] }) => x>=x0 && x<=x1 && z>=z0 && z<=z1)?.id || "entry";
}
function targetInReach(state, t) {
  if (!t) return false;
  const p = state.room.player;
  if (!t.action.startsWith("door:") && currentRoom(state) !== t.room) return false;
  return Math.hypot(t.at[0]-p.x,t.at[1]-p.z) < 1.52;
}
export function nearestTarget(state) {
  const p = state.room.player;
  let chosen=null,best=Infinity;
  for (const t of TARGETS) {
    if (!targetInReach(state,t)) continue;
    const score = Math.hypot(t.at[0]-p.x,t.at[1]-p.z) + (t.action.startsWith("door:") ? 0.05 : 0);
    if (score < best) { chosen=t; best=score; }
  }
  return chosen;
}
export function movePenthouse(state,{forward=0,right=0,turn=0,look=0,run=false}={}) {
  const len=Math.hypot(forward,right);
  state.moving=len>0;
  state.running=state.moving && !!run;
  const p=state.room.player;
  for (const d of state.doors) {
    // An Avante hinge keeps a stable open/closed position until used again.
    d.push=d.opened ? 1 : -1;
    const inDoor=Math.abs(p.x-d.x)<0.46 && Math.abs(p.z-d.z)<d.width/2+0.15;
    d.blocker.solid=d.angle<0.97 && !(!d.opened && inDoor && d.angle>0.18);
    if (!d.opened && inDoor && !d.blocker.solid && d.angle<0.7) d.push=1;
  }
  return stepRoom(state.room,{move:{x:right/Math.max(len,1),z:forward/Math.max(len,1)},turn,look,run},ROOM_STEP);
}
const STATUS = {
  lights:["House lighting · dusk","House lighting · sunrise"],
  coffee:["Machine reset","Espresso poured"],
  tv:["TV off","TV on"],
  radio:["Receiver off","Receiver tuned to 07 FM"],
  wardrobe:["Wardrobe closed","Wardrobe opened"],
  bedLamp:["Bedside lamp off","Bedside lamp on"],
  shower:["Rain shower off","Rain shower running"],
  onAir:["Studio off air","Room 07 · on air"],
};
export function interact(state,id) {
  const target=id ? TARGETS.find((t)=>t.id===id) : nearestTarget(state);
  if (!targetInReach(state,target)) return {ok:false,message:"Move closer to an object."};
  if (target.action.startsWith("door:")) {
    const door=state.doors.find((d)=>d.id===target.id);
    door.opened=!door.opened;
    return {ok:true,message:door.opened?"Door opening":"Door closing"};
  }
  if (target.action.startsWith("toggle:")) {
    const key=target.action.slice(7);
    state.flags[key]=!state.flags[key];
    return {ok:true,effect:key,on:state.flags[key],message:STATUS[key][Number(state.flags[key])]};
  }
  if (target.action==="elevator") return {ok:true,message:"Elevator sealed. This build is penthouse only."};
  if (target.action==="window") return {ok:true,message:"Skyline overlook · exterior access locked"};
  if (target.action==="room07") return {ok:true,handoff:"room07",message:"Studio archive · Room 07"};
  const orb=state.room.bodies[0],p=state.room.player;
  if (Math.hypot(orb.position[0]-p.x,orb.position[2]-p.z)>1.6) {
    orb.position=[-3.25,0.15,-2.35];
    orb.velocity=[0,0,0];
    orb.sleeping=false;
    return {ok:true,message:"Ball returned to the lounge rug"};
  }
  orb.sleeping=false;
  orb.velocity=[Math.sin(p.yaw)*2.0,0.48,-Math.cos(p.yaw)*2.0];
  return {ok:true,message:"Ball rolled"};
}
