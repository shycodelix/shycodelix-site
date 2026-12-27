import { groundAt, box, createRoom, PLAYER, ROOM_STEP, stepRoom } from "../../packages/avante-engine/src/room.js";
import { DOORS, ESPRESSO_MACHINE, PENTHOUSE, PROPS, PLACES, PORTABLES, ROOMS, SPAWNS, TARGETS, dimensionsFor } from "./layout.js";
import { DESK, SEAT_STEPS } from "./desk-seat.js";

const { halfWidth: W, halfDepth: D, height: H, partition: X } = PENTHOUSE;
const DOOR_PASSABLE_ANGLE = 0.97;
const STRIDE_STEPS = 8;
const FOOT_NUDGE_LIMIT = 1.45;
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
    ...d, angle: 0, velocity: 0, push: 0, open: 1.46, opened: false, obstructed: false,
    blocker: rectangle(d.x,d.z,0.16,d.width,2.3,d.id),
  }));
  const room = createRoom({
    boxes: [...walls, ...doors.map((d) => d.blocker),
      ...PROPS.filter((p) => p.solid).map((p) => {
        const [width,height,depth] = dimensionsFor(p);
        return rectangle(p.at[0],p.at[1],width,depth,height,p.id);
      })],
    bodies: [{ id:"orb",shape:"sphere",size:[0.3,0.3,0.3],radius:0.15,position:[-3.25,0.15,-2.35],mass:0.20,restitution:0.44 }, ...PORTABLES],
  });
  room.boxes.push(
    rectangle(7.39,-1.46,.05,1.06,2.2,"shower-glass"),
    rectangle(8.05,-1.42,1.46,1.23,.23,"shower-pan",{solid:false}),
  );
  const panels = {};
  // French doors split the swing so the meal stays reachable in the aisle.
  const edges=[-1,1].map(sign=>rectangle(-7.8,3.82+sign*.54,.01,.07,2.16,"fridge-leaf"));
  room.boxes.push(...edges);
  for (const id of ["fridge","microwave"]) {
    panels[id]={id,angle:0,open:1.55,velocity:0,accel:24,push:0};
  }
  room.doors = [...doors,...Object.values(panels)];
  room.slides = ["drawer","wardrobe","cabinet","blinds"].map(id=>({id,offset:0,travel:1,push:0,velocity:0,accel:id==="blinds"?3:14}));
  const drawer=rectangle(-7.8,1.68,.02,.85,.7,"drawers",{base:.15});
  const {x,y,centerZ,width,depth,height}=ESPRESSO_MACHINE;
  room.boxes.push(drawer,rectangle(x,centerZ,width,depth,height,"espresso-machine",{base:y}));
  Object.assign(room.player, SPAWNS[start] || SPAWNS.entry);
  const flags=Object.fromEntries(TARGETS.filter(t=>t.action.startsWith("toggle:")).map(t=>[t.action.slice(7),false]));
  return { room,walls,doors,edges,panels,drawer,flags, moving:false,running:false,
    carryVelocity:[0,0],moveIntent:[0,0],pace:0,stride:0,inspect:null,chill:0,rest:null,rising:false,settled:false,pose:0,held:null,meal:"fridge",hot:false,timer:0,flush:0,brew:0 };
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
  if (state.rest) return { ...TARGETS.find(t=>t.id===state.rest), label:state.rest===DESK?"Stand up":"Get up" };
  let chosen=null,best=Infinity;
  for (const t of TARGETS) {
    if (!targetInReach(state,t)) continue;
    const score = Math.hypot(t.at[0]-p.x,t.at[1]-p.z) + (t.action.startsWith("door:") ? 0.05 : 0);
    if (score < best) { chosen=t; best=score; }
  }
  if(!chosen) return null;
  const key=chosen.action.slice(7);
  let label=chosen.label;
  if (chosen.id==="microwave") {
    const {angle,open}=state.panels.microwave;
    if (state.flags.microwave && angle<open) label="Opening…";
    else if (!state.flags.microwave && angle>0) label="Closing…";
    else if (state.timer) label="Heating · "+Math.ceil(state.timer*ROOM_STEP)+"s";
    else if(state.flags.microwave) label=state.meal==="oven" ? (state.hot ? "Take hot meal" : "Start · 8s") : state.held==="meal" && !state.hot ? "Put meal inside" : "Close microwave";
  } else if (chosen.action.startsWith("door:") && state.doors.some(d=>d.id===chosen.id && d.obstructed)) label="Door blocked";
  else if (key==="coffee" && state.brew) label="Cancel espresso";
  else if (state.flags[key] && reverse[key]) label=reverse[key];
  return {...chosen,label};
}
// The engine settles loose items vertically. Sweep their actual horizontal
// footprints before stepping, so a book cannot climb the side of a table.
function prepareSideContacts(body, boxes) {
  const [x, y, z] = body.position;
  const [rx,ry,rz] = body.size.map(n=>n/2);
  const bounced = [null, null];
  const clampTravel = (axis, across, crossLo, crossHi, from, next) => {
    if (next === from) return next;
    const forward = next > from;
    const edge = forward ? "min" : "max";
    let clipped = next;
    for (const obstacle of boxes) {
      if (!obstacle.solid || y - ry >= obstacle.max[1] - 1e-6 || y + ry <= obstacle.min[1]) continue;
      if (crossHi <= obstacle.min[across] || crossLo >= obstacle.max[across]) continue;
      const r = axis===0 ? rx : rz;
      const contact = obstacle[edge][axis] + (forward ? -r : r);
      if (forward ? from <= contact && clipped > contact : from >= contact && clipped < contact) {
        clipped = contact;
      }
    }
    return clipped;
  };
  const nextX = x + body.velocity[0] * ROOM_STEP;
  const nextZ = z + body.velocity[2] * ROOM_STEP;
  const clippedX = clampTravel(0, 2, z - rz, z + rz, x, nextX);
  const clippedZ = clampTravel(2, 0, clippedX - rx, clippedX + rx, z, nextZ);
  for (const [index, axis, from, next, clipped] of [
    [0, 0, x, nextX, clippedX], [1, 2, z, nextZ, clippedZ],
  ]) {
    if (clipped !== next) {
      bounced[index] = -body.velocity[axis] * body.restitution;
      body.velocity[axis] = (clipped - from) / ROOM_STEP;
    }
  }
  return bounced.some(n=>n!=null) ? {body,bounced} : null;
}

function overlapsDoorway(body, {min,max}) {
  return body.position.every((value, axis) => {
    const half = body.size[axis]/2;
    return value + half > min[axis] && value - half < max[axis];
  });
}

// A foot nudge uses achieved movement (after wall collision), so a blocked
// stride cannot kick through a wall. Loose props keep the existing solver's
// gravity, friction and side contacts; this adds no vertical impulse.
function nudgeFloorProps(state, vx, vz) {
  const p=state.room.player;
  for (const body of state.room.bodies) {
    if (body.id===state.held || (body.id==="meal" && state.meal!=="free")) continue;
    const [x,y,z]=body.position;
    if (Math.abs(y-body.size[1]/2-p.y)>.10) continue;
    const dx=x-p.x, dz=z-p.z;
    const centerDistance=Math.hypot(dx,dz);
    if (centerDistance<1e-6) continue;
    const clearance=body.shape==="sphere" ? centerDistance-body.radius : Math.hypot(
      Math.max(0,Math.abs(dx)-body.size[0]/2),
      Math.max(0,Math.abs(dz)-body.size[2]/2),
    );
    if (clearance>=PLAYER.radius || reachBlocked(state,p,x,z)) continue;
    const nx=dx/centerDistance, nz=dz/centerDistance;
    const approach=vx*nx+vz*nz;
    if (approach<=0) continue;
    const [bx,,bz]=body.velocity;
    const outward=bx*nx+bz*nz;
    // Do not pile on if the prop is already moving away faster than this
    // foot contact, and preserve a faster roll started by the use action.
    const target=Math.min(FOOT_NUDGE_LIMIT,approach*.48/(.75+body.mass*.5));
    if (outward>=target) continue;
    const nextX=bx+(target-outward)*nx, nextZ=bz+(target-outward)*nz;
    const cap=Math.max(FOOT_NUDGE_LIMIT,Math.hypot(bx,bz));
    const scale=Math.min(1,cap/Math.hypot(nextX,nextZ));
    body.velocity[0]=nextX*scale;
    body.velocity[2]=nextZ*scale;
    body.sleeping=false;
    body.sleepFor=0;
  }
}

export function movePenthouse(state,{forward=0,right=0,turn=0,look=0,run=false}={}) {
  if(forward || right || turn || look)state.inspect=null;
  if (state.rest) {
    // At the desk a fresh push to walk means stand up. A push still held from the
    // way in does not count. Beds and sofas keep "Get up".
    if(state.rest===DESK && state.pose===1){
      if(!forward && !right)state.settled=true;
      else if(state.settled)state.rising=true;
    }
    forward=right=turn=look=0;
    state.pose=Math.max(0,Math.min(1,state.pose+(state.rising?-1:1)/(state.rest===DESK?SEAT_STEPS:36)));
    if(state.pose>1-1e-9)state.pose=1;else if(state.pose<1e-9)state.pose=0;
    if (state.rising && !state.pose) {state.rest=null;state.rising=false;}
  }
  const len=Math.hypot(forward,right);

  const p=state.room.player;
  for (const d of state.doors) {
    // An Avante hinge keeps a stable open/closed position until used again.
    d.push=d.opened ? 1 : -1;
    const inDoor=Math.abs(p.x-d.x)<0.46 && Math.abs(p.z-d.z)<d.width/2+0.15;
    d.blocker.solid=d.angle<DOOR_PASSABLE_ANGLE && !(!d.opened && inDoor && d.angle>0.18);
    if (!d.opened && inDoor && !d.blocker.solid && d.angle<0.7) d.push=1;
  }
  for(const panel of Object.values(state.panels)) panel.push=state.flags[panel.id]?1:-1;
  for(const slide of state.room.slides) slide.push=state.flags[slide.id]?1:-1;
  // Step back with the opening leaves. Generic nearest-face separation
  // can otherwise push the player sideways to the oven or into the foyer.
  if(state.inspect==="fridge" && state.flags.fridge){
    p.x=Math.max(p.x,state.edges[0].max[0]+PLAYER.radius);
  }
  const inAisle=p.x < -6.36 && p.z>.2 && p.z<4.68;
  const x=p.x,z=p.z;
  const contacts=[];
  for(const body of state.room.bodies){
    if(body.sleeping || body.id===state.held || (!body.velocity[0] && !body.velocity[2]))continue;
    const hit=prepareSideContacts(body,state.room.boxes);
    if(hit)contacts.push(hit);
  }
  // Opposed input starts a new stride in the requested direction, without
  // carrying old momentum. Use local intent so camera turns never reset pace.
  const [lastForward,lastRight]=state.moveIntent;
  const opposed=forward*lastForward+right*lastRight<0;
  state.moveIntent[0]=forward;
  state.moveIntent[1]=right;
  state.pace=len ? Math.min(1,(opposed ? 0 : state.pace)+1/STRIDE_STEPS) : 0;
  const scale=(inAisle && !run ? .62 : 1)*(state.held ? .84 : 1)*state.pace;
  stepRoom(state.room,{move:{x:right/Math.max(len,1),z:forward/Math.max(len,1)},turn,look,run,scale},ROOM_STEP);
  for(const {body,bounced} of contacts){
    if(bounced[0]!=null)body.velocity[0]=bounced[0];
    if(bounced[1]!=null)body.velocity[2]=bounced[1];
  }
  const travel=Math.hypot(p.x-x,p.z-z);
  state.moving=travel>.001 && len>0;
  state.running=state.moving && !!run;
  if(state.moving)state.stride+=travel*(run?3.1:3.9);
  else state.pace=0;
  p.bob=state.moving ? Math.sin(state.stride*2)*.011*state.pace : 0;
  state.carryVelocity[0]=(p.x-x)/ROOM_STEP;
  state.carryVelocity[1]=(p.z-z)/ROOM_STEP;
  if (state.moving) nudgeFloorProps(state,state.carryVelocity[0],state.carryVelocity[1]);
  for(const panel of Object.values(state.panels)){
    const {angle}=panel;
    if(panel===state.panels.fridge){
      for(const edge of state.edges) edge.max[0]=-7.79+.54*Math.sin(angle);
    }
    if(angle===0||angle===panel.open)panel.velocity=0;
  }
  for(const slide of state.room.slides) {
    if(slide.id==="drawer") state.drawer.max[0]=-7.78+.38*slide.offset;
    if(slide.offset===0||slide.offset===1)slide.velocity=0;
  }
  if(state.timer && !state.panels.microwave.angle && --state.timer===0) state.hot=true;
  if(state.chill && --state.chill===0)state.hot=false;
  if(state.flush) state.flush--;
  if(state.brew) state.brew--;
  for(const b of state.room.bodies) {
    if(b.id===state.held){
      b.position=carryPosition(p,b,state.room.boxes,.44);
      b.position[1]+=p.bob*.7;
      b.sleeping=true;
    } else if (b.id==="meal" && state.meal!=="free") {
      b.position=state.meal==="oven"?[-8.06,1.096,2.66]:b.home;
      b.sleeping=true;
    }
  }
  // Stop the hinge before the still-passable doorway gains a solid blocker.
  // Check after stepping so a prop that enters this tick is included. Keep
  // the close request active: it finishes automatically once the gap is clear.
  for (const d of state.doors) {
    d.obstructed=!d.opened && !d.blocker.solid && d.angle<=DOOR_PASSABLE_ANGLE &&
      state.room.bodies.some(body=>overlapsDoorway(body,d.blocker));
    if (d.obstructed) {
      d.angle=DOOR_PASSABLE_ANGLE;
      d.velocity=0;
    }
  }
  return state.room;
}
export const ESPRESSO_BREW_STEPS = 3 / ROOM_STEP;
export function espressoState(state) {
  if (!state.flags.coffee) return {phase:"idle",fill:0};
  return state.brew
    ? {phase:"brewing",fill:1-state.brew/ESPRESSO_BREW_STEPS}
    : {phase:"ready",fill:1};
}
export const COOK_STEPS = 8 / ROOM_STEP;
const reverse={fridge:"Close fridge",drawer:"Close drawers",cabinet:"Close cabinets",wardrobe:"Close wardrobe",sink:"Stop kitchen tap",basin:"Stop basin tap",blinds:"Raise blinds",shower:"Stop shower",onAir:"End studio session",coffee:"Clear espresso"};
const STATUS = {
  fridge:["Fridge closed","Fridge open · take the meal"],
  drawer:["Drawers closed","Cutlery drawers open"],
  cabinet:["Cabinets closed","Cabinets open"],
  sink:["Tap off","Kitchen tap running"],
  basin:["Tap off","Basin filling"],
  blinds:["Blinds raised","Blinds lowering"],
  rightLamp:["Reading light off","Reading light on"],
  lights:["House lighting · dusk","House lighting · sunrise"],
  coffee:["Machine reset","Espresso brewing"],
  tv:["TV off","TV on"],
  radio:["Receiver off","Receiver tuned to 07 FM"],
  wardrobe:["Wardrobe closed","Wardrobe opened"],
  bedLamp:["Bedside lamp off","Bedside lamp on"],
  shower:["Rain shower off","Rain shower running"],
  onAir:["Studio off air","Room 03 · on air"],
};
export function interact(state,id) {
  const target=id ? TARGETS.find((t)=>t.id===id) : nearestTarget(state);
  if (state.rest) {
    if (id && id!==state.rest) return {ok:false};
    state.rising=true;
    return {ok:true,message:state.rest===DESK?"Standing up":"Getting up"};
  }
  if (!targetInReach(state,target)) return {ok:false,message:"Move closer to an object."};
  if (target.action==="rest") {
    if(state.held)return {ok:false,message:"Set down what you’re holding first."};
    state.rest=target.id;
    return {ok:true,message:state.rest==="bed"?"Resting · bedside light within reach":"Seated · TV remote in reach"};
  }
  if(["microwave","fridge","espresso"].includes(target.id))state.inspect=target.id;
  if(target.action==="microwave") return microwave(state);
  if(target.action==="flush"){
    state.flush=120;
    return {ok:true,message:"Flushing",effect:"water"};
  }
  if (target.action.startsWith("door:")) {
    const door=state.doors.find((d)=>d.id===target.id);
    door.opened=!door.opened;
    return {ok:true,message:door.opened?"Door opening":"Door closing"};
  }
  if (target.action.startsWith("toggle:")) {
    const key=target.action.slice(7);
    return toggle(state,key);
  }
  if (target.action==="elevator") {
    if(state.held)return {ok:false,message:"Set down what you’re holding first."};
    return {ok:true,handoff:"street",message:"Lift going down"};
  }
  if (target.action==="studio-pc") return {ok:true,handoff:"studio-pc",message:"Studio PC ready"};
  if (target.action==="room07") return {ok:true,handoff:"room07",message:"Room 03 studio"};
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

// The PC handoff stays immediate and never moves anyone. A room with a chair to
// show asks for the seat too; false means "open the PC where you stand".
export function takeSeat(state,{quick=false}={}) {
  if(state.rest || state.held || currentRoom(state)!=="studio")return false;
  state.rest=DESK;state.rising=false;state.settled=false;state.inspect=null;state.pose=quick?1:0;
  return true;
}

function toggle(state,key){
    state.flags[key]=!state.flags[key];
    if(key==="fridge" && state.flags.fridge && state.meal!=="fridge"){
      return {ok:true,effect:key,on:true,message:state.held==="meal"?"Return the tray to chill it":"Meal shelf empty"};
    }
    if(key==="coffee"){
      const canceled=!state.flags.coffee && state.brew>0;
      state.brew=state.flags.coffee?ESPRESSO_BREW_STEPS:0;
      if(canceled)return {ok:true,effect:key,on:false,message:"Espresso canceled"};
    }
    return {ok:true,effect:key,on:state.flags[key],message:STATUS[key][Number(state.flags[key])]};
  }

function microwave(s) {
  const {angle,open}=s.panels.microwave;
  if(s.timer || (s.flags.microwave?angle<open:angle>0))return {ok:false,message:"Wait for the microwave"};
  let message="Microwave open";
  if(!s.flags.microwave) s.flags.microwave=true;
  else if(s.held==="meal" && !s.hot){
    s.meal="oven";s.held=null;
    message="Meal on the turntable";
  }else if(s.meal==="oven" && s.hot){
    if(s.held)return {ok:false,message:"You need a free hand"};
    s.held="meal";s.meal="free";message="Careful · hot meal";
  }else{
    s.flags.microwave=false;
    message="Microwave closed";
    if(s.meal==="oven"){s.timer=COOK_STEPS;message="Heating for eight seconds";}
  }
  return {ok:true,message};
}

function distance(p,x,z){return Math.hypot(p.x-x,p.z-z);}
// Clip the hand's path to the same solid doorway and wall extents the
// room uses. A diagonal may clear the frame even when its bounds overlap.
function reachHits(p,x,z,obstacle){
  let first=0,last=1;
  for(const [axis,origin,target] of [[0,p.x,x],[2,p.z,z]]){
    const min=obstacle.min[axis],max=obstacle.max[axis],delta=target-origin;
    if(Math.abs(delta)<1e-9){
      if(origin<=min || origin>=max)return false;
      continue;
    }
    const a=(min-origin)/delta,b=(max-origin)/delta;
    first=Math.max(first,Math.min(a,b));
    last=Math.min(last,Math.max(a,b));
    if(first>=last)return false;
  }
  return true;
}
function reachBlocked(s,p,x,z){
  return s.walls.some(w=>reachHits(p,x,z,w))
    || s.doors.some(d=>d.blocker.solid && reachHits(p,x,z,d.blocker));
}

export function handAction(s) {
  if(s.rest===DESK)return s.pose===1&&!s.rising?{label:"Use Studio PC",handoff:DESK}:null;
  if(s.rest)return {label:s.rest==="bed"?"Bedside lamp":"TV remote",key:s.rest==="bed"?"bedLamp":"tv"};
  const {player:p,bodies}=s.room;
  const shelf=s.panels.fridge.angle>1.1 && s.flags.fridge && nearestTarget(s)?.id==="fridge";
  if(shelf && s.held==="meal")return {label:"Store meal",store:true};
  if(shelf && !s.held && s.meal==="fridge")return {label:"Grab meal",id:"meal"};
  const free=bodies.filter(b=>b.id!=="orb" && b.id!==s.held);
  if(s.held){
    const spot=PLACES.find(([x,z])=>distance(p,x,z)<1.36 && !reachBlocked(s,p,x,z) && !free.some(b=>Math.hypot(x-b.position[0],z-b.position[2])<.37));
    return spot?{label:"Place on "+spot[2],spot}:{label:"Drop "+PORTABLES.find(item=>item.id===s.held).label};
  }
  let best=1.35,action=null;
  for(const b of free){
    if(b.id==="meal" && s.meal!=="free")continue;
    const [x,,z]=b.position,d=distance(p,x,z);
    if(d>=best)continue;
    // Open-plan kitchen, lounge and foyer share a floor. A prop dropped
    // across a zone boundary stays reachable, but never through a wall.
    if(reachBlocked(s,p,x,z))continue;
    best=d;action={label:"Grab "+PORTABLES.find(item=>item.id===b.id).label,id:b.id};
  }
  return action;
}

// Sample the grip path using the object's own half extents. Height checks keep
// a hand above a low surface from snapping back as if it had hit a full wall.
function carryPosition(p, body, boxes, reach) {
  const y=1.12;
  const [halfW,halfH,halfD]=body.size.map(value=>value/2);
  const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw);
  let x=p.x,z=p.z;
  const steps=Math.ceil(reach/.05);
  for(let i=1;i<=steps;i++){
    const ahead=reach*i/steps,nx=p.x+ahead*dx,nz=p.z+ahead*dz;
    if(boxes.some(({solid,min,max})=>solid &&
      nx+halfW>min[0] && nx-halfW<max[0] &&
      y+halfH>min[1] && y-halfH<max[1] &&
      nz+halfD>min[2] && nz-halfD<max[2]))break;
    x=nx;z=nz;
  }
  return [x,y,z];
}

export function grab(s) {
  const a=handAction(s);
  if(!a)return {ok:false,message:"Move closer to a portable object."};
  if(a.key)return toggle(s,a.key);
  if(a.handoff)return {ok:true,handoff:a.handoff,message:"Studio PC ready"};
  const {player:p,bodies,boxes}=s.room;
  const b=bodies.find(item=>item.id===(s.held||a.id));
  if(a.store){
    s.held=null;
    s.meal="fridge";
    s.chill=s.hot?COOK_STEPS:0;
    return {ok:true,message:s.hot?"Tray chilling on the shelf":"Tray returned to the fridge"};
  }
  if(!s.held){
    s.held=b.id;
    if(b.id==="meal"){s.meal="free";s.chill=0;}
    b.sleeping=true;
    return {ok:true,message:"Carrying "+PORTABLES.find(item=>item.id===b.id).label};
  }
  if(a.spot){
    const [x,z]=a.spot;
    b.position=[x,groundAt(boxes,x,z)+b.size[1]/2+.035,z];
    b.velocity=[0,0,0];
  }else{
    b.position=carryPosition(p,b,boxes,.46);
    const [vx,vz]=s.carryVelocity;
    const scale=Math.min(.62, 1.25/Math.max(Math.hypot(vx,vz),.01));
    b.velocity=[vx*scale,0,vz*scale];
  }
  b.sleeping=false;b.sleepFor=0;
  s.held=null;
  return {ok:true,message:a.spot?"Placed on "+a.spot[2]:"Released "+PORTABLES.find(item=>item.id===b.id).label};
}
