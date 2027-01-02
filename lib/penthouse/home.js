// Original models, built in metres. Moving pieces read Avante hinge,
// slider and rigid body positions. Nothing here advances the simulation.
import * as T from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { ROOM_STEP } from "../../packages/avante-engine/src/room.js";
import { BASIN, WC } from "./furnishings.js";
import { ESPRESSO_MACHINE, PROPS } from "./layout.js";
import { espressoState } from "./runtime.js";
import { buildDetailProp } from "./detail-props.js";
import { mountPrep } from "./prep.js";
import { BEDSIDE_LAMPS, LAMP_COLOR, LAMP_Y, LAMP_Z, createBedsideLight } from "./bedside-light.js";
import espressoShell from "./espresso-shell.json" with { type: "json" };

// Original folded outerwear, in metres from the hanger. The two shallow
// channels at each side separate the hanging sleeves from the torso.
function hangingCoat(){
  const outline=[
    [1,0],[.86,.9],[.63,.55],[0,1],[-.63,.55],[-.86,.9],
    [-1,0],[-.86,-.9],[-.63,-.55],[0,-1],[.63,-.55],[.86,-.9],
  ];
  const positions=[],uv=[],indices=[],n=outline.length;
  // Collar, shoulder seam, chest, cuffs and the narrower skirt below.
  const rings=[[0,.075,.047],[-.056,.092,.054],
    [-.15,.247,.084],[-.69,.23,.071],[-.708,.184,.066],[-.86,.19,.078]];
  rings.forEach(([y,w,d],i)=>{
    outline.forEach(([x,z],j)=>{
      positions.push(x*w,y,z*d);
      uv.push(j/n,-y);
      if(i){
        const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;
        indices.push(a,b,a+n,b,b+n,a+n);
      }
    });
  });
  const bottom=(rings.length-1)*n,cap=positions.length/3;
  for(let j=0;j<n;j++){
    const next=(j+1)%n;
    indices.push(cap,next,j,cap+1,bottom+j,bottom+next);
  }
  positions.push(0,0,0,0,rings.at(-1)[0],0);
  uv.push(.5,0,.5,1);
  const shape=new T.BufferGeometry();
  shape.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  shape.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  return shape;
}

export function furnishHome(scene, state, {block,add,mat,lit,dim,glass,panelGold,mats,cloth=null,batchFurniture,dynamic,studio=scene}) {
  const {black,rail,warm}=mats, brass=panelGold;
  const porcelain=mat(0xc4b9a4,{roughness:.33}),sage=mat(0x465046),cedar=mat(0x7d5338);
  const linen=mat(0xb8a689),plum=mat(0x6d3a2f),steel=mat(0x8e969e,{metalness:.35,roughness:.28});
  const frost=mat(0xbbdbdb,{emissive:0xa6f6ff,emissiveIntensity:0});
  const orange=new T.MeshBasicMaterial({color:0xff8845});
  const water=new T.MeshBasicMaterial({color:0x96deed,transparent:true,opacity:.66});
  const cyl=new T.CylinderGeometry(1,1,1,16), sphere=new T.SphereGeometry(1,12,8);
  function round(parent,x,y,z,r,h,m,kind=cyl){
    const o=add(parent,kind,m,x,y,z);o.scale.set(r,h,r);return o;
  }
  function group(x,y,z){
    const g=new T.Group();g.position.set(x,y,z);scene.add(g);return g;
  }
  function light(x,y,z,color,range){
    const l=new T.PointLight(color,0,range);l.position.set(x,y,z);scene.add(l);return l;
  }
  // West kitchen. The door bins, seal and handles share each hinge.
  const removePrep = typeof window !== "undefined" && dynamic ? mountPrep(scene, dynamic) : null;
  const fridgeLight=light(-7.71,1.61,3.82,0xbce9ff,2.4);fridgeLight.visible=false;
  block(scene,-8.72,1.12,3.82,.1,2.22,1.08,frost);
  const leaves=[];
  for(const sign of [-1,1]){
    block(scene,-8.29,1.12,3.82+sign*.51,.95,2.22,.06,warm);
    const door=group(-7.8,0,3.82+sign*.54);
    block(door,0,1.16,-sign*.27,.074,2.09,.53,rail);
    block(door,-.045,1.16,-sign*.27,.03,2,.46,frost);
    block(door,.064,1.16,-sign*.47,.052,.68,.025,brass);
    for(const y of [.35,.87,1.46]) block(door,-.095,y,-sign*.27,.15,.085,.405,porcelain);
    leaves.push([door,sign]);
    dynamic?.add(door);
  }
  const shelves=group(0,0,0);
  dynamic?.add(shelves);
  for(const y of [.09,.56,1.16,1.62,2.19]){
    const parent=y===.09||y===2.19?scene:shelves;
    block(parent,-8.27,y,3.82,.85,.04,1,frost);
    block(parent,-7.855,y,3.82,.025,.045,1,steel);
  }
  for(let i=0;i<5;i++){
    const z=3.49+i*.16;
    round(shelves,-8.18,1.79,z,.062,.29,[sage,porcelain,plum,cedar,porcelain][i]);
    round(shelves,-8.18,1.95,z,.037,.058,brass);
    round(shelves,-8.18,1.8,z,.064,.09,linen);
    round(shelves,-8.13,.66,z,.073,.072,i%2?sage:cedar,sphere);
    round(shelves,-8.13,.735,z,.008,.029,warm);
    round(shelves,-8.13,.744,z+.018,.025,.006,sage,sphere).rotation.x=.45;
    block(shelves,-8.112,1.8,z,.006,.04,.037,i%2?plum:sage);
  }
  block(scene,-8.3,.47,1.80,.87,.90,2.9,warm);
  block(scene,-8.29,.93,1.8,.96,.06,2.9,porcelain);
  block(scene,-8.46,1.91,1.8,.55,.51,2.9,warm);
  for(let i=0;i<4;i++){
    block(scene,-8.18,1.91,.72+i*.72,.045,.49,.70,cedar);
    block(scene,-8.15,1.72,.72+i*.72,.026,.018,.22,brass);
  }
  block(scene,-8.21,1.642,1.8,.045,.023,2.87,lit);
  const drawers=group(-7.86,0,1.68);
  dynamic?.add(drawers);
  for(let i=0;i<3;i++){
    const y=.21+.27*i;
    block(drawers,0,y,0,.066,.26,.87,sage);
    block(drawers,.05,y,0,.045,.025,.28,brass);
    block(drawers,-.21,y-.09,0,.39,.04,.82,cedar);
    for(const z of [-.4,.4])block(drawers,-.21,y,z,.39,.18,.035,warm);
    // Spare prep boards below the cutlery tray.
    if(i<2)block(drawers,-.21,y-.058,i?.06:-.04,.29,.024,i?.41:.48,warm);
  }
  const tray=.21+.27*2-.07;
  // Original oval spoon profile. The stem slopes down from the rim
  // until its far end touches the tray.
  // Two fans meet at a common rim. Split the rim normals so the
  // underside does not cancel the highlight on the inside.
  const inside=new T.CircleGeometry(1,12).rotateX(-Math.PI/2).translate(0,.012,0);
  inside.attributes.position.setY(0,.002);
  const underside=inside.clone();
  underside.attributes.position.setY(0,0);
  underside.index.array.reverse();
  const bowl=mergeGeometries([inside,underside]);
  bowl.computeVertexNormals();
  const tilt=.055, rise=(.18*Math.sin(tilt)+.004*Math.cos(tilt))/2;
  for(const z of [-.18,0,.18])block(drawers,-.21,tray+.018,z,.32,.036,.012,cedar);
  for(let i=0;i<4;i++){
    const z=-.315+i*.09;
    const x=i%2?-.292:-.306;
    add(drawers,bowl,steel,x,tray,z).scale.set(.033,1,.023);
    block(drawers,x+.119,tray+rise,z,.18,.004,.013,steel).rotation.z=-tilt;
    for(const offset of [-.007,.007]){
      block(drawers,x+.09,tray+.003,z+.36+offset,.235,.006,.006,steel);
    }
  }
  const oven=group(-7.8,1.465,2.66);
  dynamic?.add(oven);
  block(scene,-8.44,1.223,2.66,.06,.51,.82,black);
  for(const z of [2.27,3.05])block(scene,-8.11,1.223,z,.61,.5,.048,rail);
  for(const y of [.99,1.46])block(scene,-8.11,y,2.66,.62,.055,.82,rail);
  block(oven,0,-.23,0,.035,.44,.78,glass);
  for(const y of [-.03,-.435])block(oven,0,y,0,.047,.065,.79,black);
  for(const z of [-.36,.36])block(oven,0,-.23,z,.047,.41,.061,black);
  block(oven,.04,-.403,0,.055,.032,.55,brass);
  const plate=round(scene,-8.10,1.024,2.66,.205,.014,porcelain);
  dynamic?.add(plate);
  const ember=light(-8.12,1.33,2.66,0xff8036,1.4);ember.visible=false;
  // A dark inset keeps the countdown readable under the counter light.
  block(scene,-7.814,1.513,2.66,.035,.126,.39,black);
  const dial=document.createElement("canvas");dial.width=128;dial.height=42;
  const ctx=dial.getContext("2d"),digits=new T.CanvasTexture(dial);
  digits.colorSpace=T.SRGBColorSpace;
  const face=block(scene,-7.794,1.504,2.66,.018,.081,.26,new T.MeshBasicMaterial({map:digits}));
  dynamic?.add(face);
  face.rotation.y=Math.PI/2;face.scale.set(.26,.081,.018);
  let last;
  const items={meal:group(0,0,0),book:group(0,0,0),cup:group(0,0,0)};
  for(const id of ["camera","key-fob"]){
    const item=buildDetailProp(id);items[id]=item;scene.add(item);
  }
  for(const item of Object.values(items)) dynamic?.add(item);
  block(items.meal,0,-.028,0,.31,.076,.24,sage);
  block(items.meal,0,.009,0,.318,.012,.246,brass);
  block(items.meal,0,.016,0,.295,.008,.22,black);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    round(items.meal,i*.094,.032,j*.069,.041,.035,[sage,cedar,linen][j+1],sphere);
    round(items.meal,i*.094+.01,.065,j*.069,.015,.005,i===j?plum:sage,sphere);
  }
  const mist=new T.MeshBasicMaterial({color:0xfff4da,transparent:true,opacity:.37,depthWrite:false});
  const steam=Array.from({length:7},(_,i)=>{const puff=round(items.meal,(i%3-1)*.069,.11,(i%2-.5)*.08,.018,.03,mist,sphere);puff.userData.dynamic=true;return puff;});
  // The quilt folds out from the existing runner as the occupant reclines.
  const blanket=new T.PlaneGeometry(1.08,1.02,48,40).rotateX(-Math.PI/2).translate(0,0,-.51);
  const points=blanket.getAttribute("position");
  // Stitch the existing grid and share the apartment weave. UVs stay on
  // the cloth so the pattern unfolds with it, even when the bed GLB is late.
  const embroidery=[],cotton=new T.Color(0xb8a689),rust=new T.Color(0x6e4030);
  const stitch=new T.Color(0xb8893f);
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),z=-points.getZ(i);
    const side=T.MathUtils.smoothstep(Math.abs(x),.23,.54);
    const end=T.MathUtils.smoothstep(z,0,.105);
    const height=.301+.121*Math.exp(-(((z-.25)/.185)**2));
    const fold=.015*Math.cos(42*x+Math.sin(z*6))+.01*Math.sin(x*18-z*9);
    points.setY(i,(height+fold)*(1-side)*end);
    const column=i%(blanket.parameters.widthSegments+1);
    const hem=z>.91;
    const thread=Math.abs(z-.867)<.01 && column%3!==0;
    const shade=Math.abs(x)>.51 ? .68 : !hem && column%6===0 ? .79 : 1;
    const dye=thread ? stitch : hem ? cotton : rust;
    embroidery.push(dye.r*shade,dye.g*shade,dye.b*shade);
  }
  blanket.setAttribute("color",new T.Float32BufferAttribute(embroidery,3));
  blanket.computeVertexNormals();
  const fabric=new T.MeshLambertMaterial({map:cloth,vertexColors:true,side:T.DoubleSide});
  const quilt=add(scene,blanket,fabric,5.81,.568,-5.075);
  dynamic?.add(quilt);
  block(items.book,0,0,0,.22,.043,.28,linen);
  for(const y of [-.023,.023])block(items.book,0,y,0,.23,.009,.29,plum);
  block(items.book,0,.029,-.045,.14,.003,.008,brass);
  round(items.cup,0,0,0,.076,.15,sage);
  round(items.cup,0,.076,0,.067,.002,black);
  add(items.cup,new T.TorusGeometry(.046,.012,6,12),sage,.078,0,0);
  // Reading lights and a wardrobe with sliding oak panels on separate tracks.
  const lamps=[],bedside=createBedsideLight();
  for(const {x} of BEDSIDE_LAMPS){
    round(scene,x,.59,-6.92,.145,.055,brass);
    round(scene,x,.815,-6.92,.024,.42,black);
    const shade=add(scene,new T.CylinderGeometry(.134,.21,.273,32),linen,x,1.1,-6.92);
    const bulb=light(x,LAMP_Y,LAMP_Z,LAMP_COLOR,3.9);bulb.visible=false;
    lamps.push([shade,bulb]);
    dynamic?.add(shade);
    block(scene,x+.04,.60,-6.65,.2,.06,.13,plum);
  }
  const wardrobe=group(8.05,0,-4.33);
  dynamic?.add(wardrobe);
  block(scene,8.8,1.23,-4.33,.08,2.46,2.12,rail);
  for(const y of [.08,2.38])block(scene,8.46,y,-4.33,.79,.15,2.12,warm);
  for(const z of [-5.35,-3.31])block(scene,8.46,1.23,z,.78,2.46,.08,warm);
  const clothes=group(0,0,0);
  dynamic?.add(clothes);
  block(clothes,8.46,2.05,-4.33,.035,.035,2,brass);
  const coat=hangingCoat(), fabrics=[sage,plum,linen,mat(rail.color)];
  const lengths=[1.08,.82,.93,1.18,.87,1.04,.91,1.12];
  lengths.forEach((length,i)=>{
    const z=-5.17+i*.225;
    block(clothes,8.46,1.98,z,.016,.15,.018,brass);
    const garment=add(clothes,coat,fabrics[i%4],8.46,1.94,z);
    garment.scale.y=length;
    garment.rotation.y=[.06,-.03,.02,-.08][i%4];
  });
  for(const [parent,x,z] of [[wardrobe,0,-.5],[scene,8.145,-3.83]]){
    block(parent,x,1.22,z,.08,2.24,.99,warm);
    for(let j=-4;j<=4;j++)block(parent,x-.045,1.22,z+j*.109,.026,2.18,.032,cedar);
    block(parent,x-.085,1.17,z+.33,.045,.51,.046,brass);
  }
  const cabinet=group(-3.53,0,2.83);
  dynamic?.add(cabinet);
  block(scene,-3.53,.455,2.6265,1.08,.77,.015,black);
  // Tea cupboard. Only 163.5 mm between the backing and the slider.
  const teaZ=2.71;
  for(const x of [-4.055,-3.005])block(scene,x,.455,teaZ,.03,.77,.152,warm);
  for(const y of [.16,.48,.84])block(scene,-3.53,y-.016,teaZ,1.02,.032,.152,warm);
  // A broad foot bears on the rim below. Reuse the profile for all four.
  const pottery=profile=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),12);
  const saucer=pottery([[0,0],[.06,0],[.069,.022],[.069,.029],[.056,.029],[.048,.012],[0,.012]]);
  for(let i=0;i<4;i++)add(scene,saucer,porcelain,-3.72,.16+i*.029,teaZ);
  const teacup=pottery([[0,0],[.038,0],[.055,.09],[.05,.09],[.034,.012],[0,.012]]);
  for(const x of [-3.45,-3.27])add(scene,teacup,sage,x,.16,teaZ);
  // A pair of lidded tins and a smaller caddy, with paper labels.
  const label=new T.CylinderGeometry(.0615,.0615,.072,4,1,true,-.35,.7);
  for(const [x,h,finish] of [[-3.88,.21,plum],[-3.73,.21,sage],[-3.26,.14,cedar]]){
    round(scene,x,.48+h/2,teaZ,.061,h,finish);
    round(scene,x,.49+h,teaZ,.064,.02,brass);
    add(scene,label,linen,x,.48+h*.52,teaZ);
  }
  block(cabinet,0,.48,0,1.09,.82,.065,sage);
  block(cabinet,0,.74,.05,.39,.026,.035,brass);
  const blinds=group(-3.5,3,-7.81);
  dynamic?.add(blinds);
  for(let i=0;i<23;i++)block(blinds,0,-.11*i,0,10.8,.092,.04,linen).rotation.x=-.23;
  block(blinds,0,-2.52,0,10.83,.07,.07,brass);
  // Kitchen and bathroom plumbing.
  // A shallow raised sink clears both the baked slab (.964 m) and fallback (.960 m).
  const sx=-8.20, sz=.76, drain=.978, outlet=1.268;
  function rect(path,x,z,r){
    return path.moveTo(-x+r,-z).lineTo(x-r,-z).quadraticCurveTo(x,-z,x,-z+r)
      .lineTo(x,z-r).quadraticCurveTo(x,z,x-r,z)
      .lineTo(-x+r,z).quadraticCurveTo(-x,z,-x,z-r)
      .lineTo(-x,-z+r).quadraticCurveTo(-x,-z,-x+r,-z);
  }
  const rim=rect(new T.Shape(),.27,.305,.054);
  const well=rect(new T.Path(),.246,.281,.038);
  rim.holes.push(well);
  const sinkShell=new T.ExtrudeGeometry(rim,{
    depth:.105,curveSegments:2,bevelThickness:.005,bevelSize:.005,bevelSegments:1,
  });
  // Index the extrusion so the existing static batch can include it.
  add(scene,mergeVertices(sinkShell),steel,sx,.964,sz).rotation.x=-Math.PI/2;
  sinkShell.dispose();
  const base=new T.ShapeGeometry(rect(new T.Shape(),.255,.29,.047),2);
  add(scene,base,mat(0x63737b,{metalness:.32,roughness:.46}),sx,drain-.007,sz).rotation.x=-Math.PI/2;
  round(scene,sx,drain-.004,sz,.047,.006,steel);
  round(scene,sx,drain-.002,sz,.032,.004,black);
  for(const dz of [-.016,0,.016])block(scene,sx,drain-.001,sz+dz,.063,.002,.004,steel);
  // The mixer arches below the cabinet strip and ends directly above the strainer.
  const stem=sx-.34;
  round(scene,stem,.978,sz,.044,.036,steel);
  round(scene,stem,1.066,sz,.029,.15,steel);
  block(scene,stem,1.085,sz+.067,.017,.018,.104,brass);
  const bend=new T.CubicBezierCurve3(
    new T.Vector3(stem,1.14,sz),new T.Vector3(stem,1.575,sz),
    new T.Vector3(sx,1.575,sz),new T.Vector3(sx,outlet+.05,sz));
  add(scene,new T.TubeGeometry(bend,10,.018,8),steel,0,0,0);
  round(scene,sx,outlet+.03,sz,.024,.052,steel);
  round(scene,sx,outlet+.003,sz,.018,.006,black);
  const tap=round(scene,sx,(drain+outlet)/2,sz,.011,outlet-drain,water);
  const vanity=PROPS.find(p=>p.kind==="vanity");
  const [width,depth,height]=vanity.size;
  const jet=new T.Vector3(BASIN.x*width,0,BASIN.z*depth).applyAxisAngle(new T.Vector3(0,1,0),vanity.turn);
  const basin=round(scene,vanity.at[0]+jet.x,height*(BASIN.outlet+BASIN.drain)/2,
    vanity.at[1]+jet.z,.01,height*(BASIN.outlet-BASIN.drain),water);
  const wc=PROPS.find(p=>p.kind==="toilet");
  const center=new T.Vector3(0,0,WC.z*wc.size[1]).applyAxisAngle(new T.Vector3(0,1,0),wc.turn);
  const flush=round(scene,wc.at[0]+center.x,0,wc.at[1]+center.z,1,.004,water);
  flush.rotation.y=wc.turn;
  dynamic?.add(tap);dynamic?.add(basin);dynamic?.add(flush);
  // Offline CAD shell with a hollow cup bay, plus the live hardware.
  const machine=ESPRESSO_MACHINE;
  const shell=new T.BufferGeometry();
  shell.setAttribute("position",new T.Float32BufferAttribute(espressoShell.positions,3));
  shell.setIndex(espressoShell.indices);
  shell.computeVertexNormals();
  add(scene,shell,mat(0x59605d,{roughness:.36,metalness:.35}),machine.x,machine.y,machine.z);
  block(scene,machine.x,1.474,1.778,.5,.11,.033,steel);
  round(scene,machine.x,1.365,1.829,.087,.055,brass);
  block(scene,machine.x+.103,1.352,1.829,.175,.025,.035,rail);
  // The guest side: a steel service panel, louvres, a badge and a cup rail on the warmer.
  const back=machine.z+.19,top=machine.y+machine.height;
  block(scene,machine.x,1.28,back+.004,.46,.4,.008,steel);
  for(let i=0;i<5;i++)block(scene,machine.x,1.15+i*.024,back+.01,.3,.009,.005,black);
  block(scene,machine.x,1.41,back+.011,.13,.026,.007,brass);
  for(const s of [-1,1]){
    block(scene,machine.x+s*.235,top+.045,machine.z-.035,.012,.012,.40,brass);
    for(const z of [-.225,.155])block(scene,machine.x+s*.235,top+.02,machine.z+z,.012,.05,.012,brass);
  }
  block(scene,machine.x,top+.045,back-.035,.47,.012,.012,brass);
  for(const [dx,dz,finish] of [[-.14,.06,porcelain],[-.03,.07,sage],[.09,.05,porcelain],[.15,-.06,cedar]])
    add(scene,teacup,finish,machine.x+dx,top,machine.z+dz);
  const indicator=round(scene,machine.x+.17,1.476,1.755,.014,.011,dim);
  dynamic?.add(indicator);
  indicator.rotation.x=Math.PI/2;
  const pour=round(scene,machine.x,1.252,1.829,.009,.197,warm);
  dynamic?.add(pour);
  const mug=group(machine.x,1.065,1.829);
  dynamic?.add(mug);
  const ceramic = new T.LatheGeometry([
    [0,0],[.05,0],[.066,.086],[.066,.115],[.059,.115],[.058,.084],[.045,.012],[0,.012],
  ].map(([r,y])=>new T.Vector2(r,y)),20);
  add(mug,ceramic,porcelain,0,0,0);
  add(mug,new T.TorusGeometry(.033,.007,6,14),porcelain,.07,.063,0);
  const coffee=round(mug,0,.014,0,.044,.006,warm);
  const streamBars=[];
  for(let i=0;i<13;i++){
    streamBars.push(block(studio,5.8+i*.096,1.21,6.635,.071,.07,.028,i%4?lit:orange));
    dynamic?.add(streamBars[streamBars.length-1]);
  }
  // This plain desk set stands in until the baked Room 03 arrives.
  const rig=studio===scene?scene:new T.Group();
  if(rig!==scene)studio.add(rig);
  for(const x of [5.6,7.89]){
    block(rig,x,1.36,6.57,.31,.52,.27,black);
    for(const y of [1.28,1.51]) round(rig,x,y,6.425,.091,.035,brass).rotation.x=Math.PI/2;
  }
  block(rig,6.41,1.38,6.675,1.7,.58,.062,black);
  block(rig,6.41,1.38,6.632,1.6,.49,.016,rail);
  // Original compact workstation: rearward keys leave room for the camera and mic.
  block(rig,7.87,1.245,6.18,.53,.116,.22,black);
  block(rig,7.87,1.309,6.18,.49,.012,.195,steel);
  const keyGeo=new T.BoxGeometry(.026,.013,.027),keycaps=new T.InstancedMesh(keyGeo,black,44);
  const keyMatrix=new T.Matrix4();
  for(let row=0;row<4;row++)for(let col=0;col<11;col++){
    keyMatrix.makeTranslation(7.683+col*.037,1.321,6.12+row*.039);
    keycaps.setMatrixAt(row*11+col,keyMatrix);
  }
  studio.add(keycaps);
  round(rig,8.25,1.24,6.09,.058,.09,rail,sphere).scale.z=.092;
  block(rig,8.38,1.41,6.69,.385,.45,.32,black);
  block(rig,8.38,1.41,6.523,.34,.38,.02,rail);
  for(let i=0;i<5;i++)block(rig,8.375,1.29+i*.05,6.51,.235,.008,.012,steel);
  block(rig,8.47,1.564,6.51,.064,.019,.013,lit);
  const mic=group(7.42,1.14,6.19);
  studio.add(mic);
  round(mic,0,.19,0,.012,.41,steel);round(mic,0,.43,0,.059,.159,black);
  const led=round(mic,0,.46,0,.061,.021,dim);
  dynamic?.add(led);
  if(rig!==scene)batchFurniture(rig);
  // Each assembly has one moving parent. Batch only parts fixed relative
  // to it, leaving the live appliance readouts and lights alone.
  for(const part of [blinds,drawers,wardrobe,clothes,shelves,oven,...leaves.map(([door])=>door),...Object.values(items)]){
    batchFurniture(part);
  }
  return {
    update(t){
      const {flags,panels,timer}=state;
      const cover=state.rest==="bed"?Math.max(0,(state.pose-.72)/.28):0;
      quilt.visible=cover>0;
      quilt.scale.set(1,cover,cover);
      for(let i=0;i<steam.length;i++){
        const puff=steam[i],phase=(t*1.28+i/steam.length)%1;
        puff.visible=state.hot && (!state.chill || state.chill>240);
        puff.position.y=.074+.182*phase;
        puff.position.x=(i%3-1)*.069+.022*Math.sin(phase*5+i);
        puff.scale.setScalar(.028*Math.sin(phase*Math.PI));
      }
      for(const [leaf,sign] of leaves)leaf.rotation.y=-sign*panels.fridge.angle;
      shelves.visible=panels.fridge.angle>0;
      const glow=panels.fridge.angle/1.55;
      fridgeLight.intensity=glow*1.1;fridgeLight.visible=glow>0;frost.emissiveIntensity=glow*.44;
      oven.rotation.z=panels.microwave.angle;
      const cooking=timer>0&&!panels.microwave.angle;
      ember.intensity=cooking?1.25:0;ember.visible=cooking;plate.material=cooking?orange:porcelain;
      const seconds=state.hot && state.meal==="oven"?"done":Math.ceil(timer*ROOM_STEP);
      if(last!==seconds){
        ctx.fillStyle="#102022";ctx.fillRect(0,0,128,42);
        ctx.fillStyle=seconds==="done"?"#ffd193":"#9bffce";ctx.font="bold 38px monospace";ctx.fillText(seconds==="done"?"READY":"00:0"+seconds,6,35);
        digits.needsUpdate=true;last=seconds;
      }
      for(const body of state.room.bodies){
        const item=items[body.id];if(!item)continue;
        item.position.set(...body.position);
        item.rotation.y=state.held===body.id?-state.room.player.yaw:body.id==="meal"&&cooking?t*2:0;
      }
      for(const slide of state.room.slides){
        const u=slide.offset;
        if(slide.id==="drawer")drawers.position.x=-7.86+.38*u;
        if(slide.id==="cabinet")cabinet.position.x=-3.53-1.12*u;
        if(slide.id==="wardrobe")wardrobe.position.z=-4.33+.97*u;
        if(slide.id==="blinds")blinds.scale.y=.04+.96*u;
      }
      lamps.forEach(([shade,bulb],i)=>{
        const on=i?flags.rightLamp:flags.bedLamp;
        shade.material=on?lit:linen;bulb.visible=!!on;bulb.intensity+=(Number(on)*6-bulb.intensity)*.18;
      });
      bedside.update(scene.userData.suite,flags);
      tap.visible=flags.sink;basin.visible=flags.basin;
      water.opacity=.57+.15*Math.sin(t*27);
      // Follow the sloping inner wall as the existing flush drains and refills.
      const level=.84-.58*Math.sin(Math.PI*state.flush/120);
      const radius=T.MathUtils.lerp(WC.throat,WC.lip,level);
      flush.position.y=wc.size[2]*T.MathUtils.lerp(WC.low,WC.high,level);
      flush.scale.x=wc.size[0]*WC.rx*radius;
      flush.scale.z=wc.size[1]*WC.rz*radius;
      const {phase,fill}=espressoState(state);
      mug.visible=phase!=="idle";
      pour.visible=phase==="brewing";
      indicator.material=phase==="ready"?lit:phase==="brewing"?orange:dim;
      coffee.visible=fill>0;
      coffee.position.y=.014+.085*fill;
      coffee.scale.x=coffee.scale.z=.044+.014*fill;
      pour.position.y=(1.338+mug.position.y+coffee.position.y)*.5;
      pour.scale.y=Math.max(.02,1.338-mug.position.y-coffee.position.y);
      led.material=flags.onAir?orange:dim;
      streamBars.forEach((bar,i)=>{
        bar.visible=flags.onAir;bar.scale.y=.05+.28*Math.abs(Math.sin(t*4+i*9.7));
        bar.position.y=1.18+bar.scale.y/2;
      });
    },
    dispose(){removePrep?.();digits.dispose();orange.dispose();}
  };
}
