import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {optionalModelLane, slotValue} from "../../packages/avante-engine/src/room-session.js";
import {asphaltMask} from "../../packages/avante-engine/src/wet-asphalt.js";
import {puddleEdgeMask, shopSpill} from "./rain-look.js";
import {machine, bench, drinks} from "../../packages/avante-engine/src/rain-block.js";
import {roadCatEyes, afterlightGlints, afterlightAwningBeads, afterlightAwningClips, afterlightCurbDrains, afterlightCurbBoxes, afterlightCurbReflectors, afterlightCurbBolts, afterlightCurbPavers, afterlightCurbSeams, afterlightCurbEdgeCaps, afterlightCurbUtilityLids, afterlightCurbGaugePlates, afterlightCurbDrainClips, afterlightCurbValveCaps, afterlightCurbLockLugs, afterlightCurbCollarCaps, afterlightCurbTiePlates, afterlightCurbAnchorShims, streetBollards, streetDressing, streetMenuBoards, streetPlanters} from "../../packages/avante-engine/src/street-dressing.js";
import {DINERS} from "./storefront-diners.js";
import {mergeStreetScene, appendPropToMergedMesh} from "./street-merge.js";
import {nightStreetSignage, nightStreetHaze, nightStreetWet} from "../../packages/avante-engine/src/night-street.js";
import {KANDA_KIT_PROPS,KANDA_STREET_LIFE_PROPS} from "./kanda-kit-props.js";

const loadBench=optionalModelLane();
const entry={id:"bench",kind:"model",url:"/assets/open-world/props/bench-plaza.glb",
  bytes:964980,digest:"7941bb503e14ef26196720e6fbb9b33aa1327e971486ded13d864b3893394493",license:"CC0-1.0"};
const value=(slot,field)=>slotValue("lantern-lane",slot,field);
const rgb=(color)=>new T.Color(color);
function disposeTree(root){
  root.removeFromParent();
  const resources=new Set(),images=new Set();
  root.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o);
    if(o.geometry)resources.add(o.geometry);
    for(const m of [].concat(o.material||[])){
      resources.add(m);
      for(const tex of Object.values(m))if(tex?.isTexture){
        resources.add(tex);
        if(tex.image?.close)images.add(tex.image);
      }
    }
  });
  for(const resource of resources)resource.dispose();
  for(const image of images)image.close();
}
function texture(w,h,draw){
  const c=document.createElement("canvas");
  c.width=w;c.height=h;
  draw(c.getContext("2d"),w,h);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
function lettering(text,bg,fg){
  const map=texture(768,160,(c,w,h)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(10,10,w-20,h-20);
    c.fillStyle=fg;c.textAlign="center";c.font="900 86px sans-serif";c.fillText(text,w/2,110,w-70);
  });
  return new T.MeshBasicMaterial({map,toneMapped:false});
}
function road(){
  const grain=texture(512,512,(c,w,h)=>{
    const pixels=c.createImageData(w,h);
    for(let i=0;i<w*h;i++){
      const n=90+value("asphalt",i)*100;
      pixels.data.set([n,n,n,255],i*4);
    }
    c.putImageData(pixels,0,0);
    c.fillStyle="#393a42";c.fillRect(0,0,w,3);
    for(let i=0;i<28;i++)c.fillRect(i*19,10,10,4);
  });
  grain.colorSpace=T.NoColorSpace;
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(2,5);
  const {data,size}=asphaltMask("lantern-lane");
  const wet=new T.DataTexture(data,size,size,T.RGFormat);
  wet.wrapS=wet.wrapT=T.RepeatWrapping;wet.repeat.set(6,12);
  wet.magFilter=T.LinearFilter;wet.minFilter=T.LinearMipmapLinearFilter;
  wet.generateMipmaps=true;wet.needsUpdate=true;
  const material=new T.MeshStandardMaterial({color:0x38374a,map:grain,bumpMap:grain,bumpScale:.012,
    roughnessMap:wet,roughness:.65,metalness:.24});
  const wetLook=nightStreetWet();
  material.color.setHex(wetLook.color);material.roughness=wetLook.roughness;
  return material;
}

export function rainScene(canvas,{room,state}){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio));
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.035,68);
  scene.background=rgb(0x1c2644);scene.fog=new T.FogExp2(0x27334b,.061);
  scene.fog.color.setHex(nightStreetHaze().color);
  scene.add(camera,new T.HemisphereLight(0xc4deff,0x83777e,1.15));
  const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry();
  const matte=color=>new T.MeshStandardMaterial({color,roughness:.73});
  const glow=color=>new T.MeshBasicMaterial({color});
  function add(parent,geometry,material,x,y,z,w=1,h=1,d=1){
    const o=new T.Mesh(geometry,material);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o;
  }
  const batches=new Map();
  function block(material,x,y,z,w,h,d){
    if(!batches.has(material))batches.set(material,[]);
    batches.get(material).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  }
  function light(color,intensity,x,y,z,range){
    const l=new T.PointLight(color,intensity,range,2);
    l.position.set(x,y,z);scene.add(l);return l;
  }
  const rail=matte(0x16202c),walnut=matte(0x713e32),stone=matte(0x57556b),
    brick=matte(0x362f3c),warm=glow(0xffb66c),paper=glow(0xffe0a1),cool=glow(0x8bf4ff);
  add(scene,plane,road(),0,0,0,7.2,16.2).rotation.x=-Math.PI/2;
  // An uneven shoreline and independent instance transforms keep the wet
  // patches stable when a narrower device draws fewer of them.
  const shape=new T.Shape();
  const outline=[];
  for(let i=0;i<30;i++){
    const angle=i*Math.PI/15, r=.68+value("pond.edge",i)*.32;
    const point=[Math.cos(angle)*r,Math.sin(angle)*r];
    outline.push(point);
    if(!i)shape.moveTo(...point);else shape.lineTo(...point);
  }
  shape.closePath();
  const compact=canvas.clientWidth<640;
  const {data:puddleAlpha,size:maskSize}=puddleEdgeMask(outline);
  const edgeMask=new T.DataTexture(puddleAlpha,maskSize,maskSize,T.RGFormat);
  // ShapeGeometry's UVs are the original shape coordinates, not 0..1.
  edgeMask.repeat.set(.5,.5);edgeMask.offset.set(.5,.5);
  edgeMask.magFilter=T.LinearFilter;edgeMask.minFilter=T.LinearMipmapLinearFilter;
  edgeMask.generateMipmaps=true;edgeMask.needsUpdate=true;
  const puddles=new T.InstancedMesh(new T.ShapeGeometry(shape),
    new T.MeshStandardMaterial({color:0x263550,roughness:.115,metalness:.42,
      alphaMap:edgeMask,transparent:true,depthWrite:false}),compact?19:34);
  // Blend over opaque asphalt, before the existing transparent shadow and rain layers.
  puddles.renderOrder=-1;
  const temp=new T.Object3D();
  for(let i=0;i<puddles.count;i++){
    const rand=field=>value("puddle."+i,field);
    temp.position.set(rand("x")*5.5-2.75,.003+i*.0001,rand("z")*14-7);
    temp.scale.set(.28+rand("width")*.85,.11+rand("length")*.42,1);
    temp.rotation.set(-Math.PI/2,0,rand("turn")*Math.PI);
    temp.updateMatrix();puddles.setMatrixAt(i,temp.matrix);
  }
  scene.add(puddles);
  const lamp=new T.SphereGeometry(1,24,16);
  const lantern=new T.MeshBasicMaterial({map:texture(128,256,(c,w,h)=>{
    const tint=c.createLinearGradient(0,0,0,h);
    for(const [at,color] of [[0,"#a33113"],[.28,"#ff8f40"],[.53,"#ffe1a0"],[.8,"#ff873c"],[1,"#a63114"]])
      tint.addColorStop(at,color);
    c.fillStyle=tint;c.fillRect(0,0,w,h);
    c.fillStyle="#60221385";
    for(let y=0;y<h;y+=12)c.fillRect(0,y,w,2);
  })});
  const haze=texture(128,128,c=>{
    const gradient=c.createRadialGradient(64,64,1,64,64,64);
    gradient.addColorStop(0,"#ffffffff");gradient.addColorStop(.3,"#ffffff65");gradient.addColorStop(1,"#ffffff00");
    c.fillStyle=gradient;c.fillRect(0,0,128,128);
  });
  const halo=new T.SpriteMaterial({map:haze,color:0xff8124,transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending});
  const bulb=new T.MeshBasicMaterial({color:0xffe2ac,toneMapped:false}),wires=[];
  const awning=matte(0x953330),tiles=matte(0x373748),shutter=matte(0x456075);
  // One sheet, a different shop on every front, Korean first.
  const SHOPS=[["밤부엉이","NIGHT OWL BAR","#42162a","#ffb676"],["열쇠 · 도장","KEYS & SEALS","#142b46","#8de8ff"],["국수집","NOODLE HOUSE","#5a2018","#ffdc90"],["세탁소","LAUNDRY","#17392f","#a8f0cf"],
    ["레코드 비","SIDE B RECORDS","#142b46","#8de8ff"],["골목 포차","ALLEY POCHA","#5a2532","#ffc48a"],["철물점","HARDWARE","#2b2b3c","#e9dcc0"],["전집","PAJEON & RICE WINE","#42162a","#ffdc90"]];
  const shopSheet=new T.MeshBasicMaterial({toneMapped:false,map:texture(768,160*8,(c,w)=>SHOPS.forEach(([ko,en,bg,fg],i)=>{
    c.save();c.translate(0,160*i);c.fillStyle=bg;c.fillRect(0,0,w,160);c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(10,10,w-20,140);
    c.fillStyle=fg;c.textAlign="center";c.font='900 76px "Noto Sans KR","Malgun Gothic",sans-serif';c.fillText(ko,w/2,92,w-70);c.font="700 27px system-ui,sans-serif";c.fillText(en,w/2,133,w-70);c.restore();
  }))});
  const fronts=SHOPS.map((_,i)=>{const g=new T.PlaneGeometry(1,1),uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setY(k,1-(i+1-uv.getY(k))/8);return g;});
  for(const side of [-1,1]){
    block(stone,3.17*side,.055,0,.65,.11,16);
    for(let i=0;i<4;i++){
      const z=-6+i*4;
      const bar=(i+(side===1?1:0))%2===0;
      block(i%2?brick:tiles,4.2*side,4.1,z,1.36,8.2,3.98);
      block(bar?warm:shutter,3.49*side,1.35,z,.07,2.36,3.46);
      block(rail,3.25*side,2.91,z,.94,.15,3.97);
      block(bar?awning:rail,2.88*side,2.75,z,.14,.36,3.92);
      for(let k=-5;k<=5;k++){
        if(bar)block(walnut,3.40*side,1.27,z+k*.33,.09,2.5,.055);
        else block(rail,3.44*side,1.4+.2*k,z,.05,.017,3.44);
      }
      block(rail,3.38*side,1.25,z,.12,.09,3.55);
      block(walnut,3.34*side,.53,z,.22,.88,3.78);
      block(rail,3.45*side,3.4,z-1.89,.16,6.8,.16);
      for(let floor=0;floor<2;floor++){
        const y=4.25+floor*2.22;
        block(rail,3.44*side,y,z,.12,1.4,2.76);
        for(let pane=0;pane<4;pane++){
          const lit=value("window."+side+"."+i+"."+floor,pane)>.55;
          block(lit?paper:shutter,3.36*side,y,z-.99+pane*.66,.04,1.1,.57);
        }
        block(rail,3.2*side,y-.65,z,.71,.09,2.9);
        for(let k=0;k<3;k++)block(rail,2.87*side,y-.53+k*.22,z,.035,.03,2.8);
      }
      add(scene,fronts[(side===1?4:0)+i],shopSheet,3.04*side,3.32,z,3.35,.64).rotation.y=-side*Math.PI/2;
      if(bar){
        {
          const lz=z-1.3;
          add(scene,lamp,lantern,2.79*side,2.23,lz,.22,.35,.22);
          for(const y of [1.91,2.55])block(rail,2.79*side,y,lz,.22,.095,.22);

        }
      }
    }
    if(side===1)for(let k=0;k<3;k++){
      const z=-5.5+4*k;
      const curve=new T.QuadraticBezierCurve3(new T.Vector3(-3.5,5.2,z),new T.Vector3(.4,3.1,z+.7),new T.Vector3(3.5,5.6,z+1.25));
      wires.push(new T.TubeGeometry(curve,18,.019,5));
    }
    for(let k=0;k<7;k++)block(stone,side*2.37,.009,-6.2+k*2.12,.065,.01,1.25);
  }
  for(const g of wires)add(scene,g,rail,0,0,0);
  // Small bare bulbs follow a sagging cable, clear of the walking line.
  const line=new T.QuadraticBezierCurve3(new T.Vector3(-3.4,3.8,-3.3),
    new T.Vector3(.35,2.9,-2.7),new T.Vector3(3.4,4,-2));
  add(scene,new T.TubeGeometry(line,24,.013,5),rail,0,0,0);
  for(let i=0;i<11;i++){
    const {x,y,z}=line.getPoint((i+.5)/11);
    const n=value("festoon."+i,"length")*.08;
    block(rail,x,y-.06,z,.03,.11,.03);
    const paperLight=add(scene,lamp,bulb,x,y-.15-n*.3,z,.05,.065,.05);
    const sprite=new T.Sprite(halo);sprite.position.copy(paperLight.position);
    sprite.position.z+=.08;sprite.scale.setScalar(.62);scene.add(sprite);
  }
  for(const z of [-8,8]){
    block(brick,0,3.15,z,7,6.3,.15);
    for(let k=-3;k<=3;k++){
      block(rail,k,1.6,z*.98,.081,3.2,.14);
      block(k%3?shutter:paper,k,4.1,z*.98,.61,1.2,.12);
    }
    block(rail,0,3.2,z*.95,7,.19,.85);
  }
  // Utility pipes, a shutter, and a hand-lettered shop fascia at the end of the lane.
  for(const x of [-2.37,1.53,1.72]) {
    block(shutter,x,3.22,-7.69,.073,6.44,.09);
    for(let y=1;y<6;y+=1.6)block(rail,x,y,-7.64,.13,.058,.15);
  }
  block(shutter,-1.26,1.42,-7.76,1.82,2.84,.11);
  for(let i=0;i<25;i++)block(rail,-1.26,.08+i*.109,-7.69,1.79,.022,.038);
  add(scene,plane,lettering("영업 중  OPEN", "#5a2532","#ffdc90"),-1.26,3.47,-7.14,2.27,.41);
  add(scene,plane,lettering("07", "#123447","#83edff"),2.12,2.2,-7.42,.52,.61);
  // R-194: two original diners inside the Night Owl counter footprint. Every
  // part reuses a material that is already batched here, so the vignette adds
  // no draw calls, no asset requests and no lights; the counter box and the
  // player path stay exactly as they were.
  const dinerMaterials={walnut,rail,stone,shutter,paper};
  for(const diner of DINERS)for(const part of diner.parts)
    block(dinerMaterials[part.material],part.x,part.y,part.z,part.w,part.h,part.d);
  // Seeded curb dressing: same seed, byte-identical street; different seed, different props.
  for(const prop of streetDressing(0x4b414e44).props)
    block({walnut,shutter,stone}[prop.material],prop.x,prop.height/2,prop.z,prop.width,prop.height,prop.depth);
  // R-198: seeded planters, batched into the existing stone/shutter materials.
  for(const planter of streetPlanters(0x4b414e44).planters){
    block(stone,planter.x,planter.height/2,planter.z,planter.width,planter.height,planter.depth);
    for(const leaf of planter.leaves)
      block(shutter,leaf.x,leaf.y,leaf.z,leaf.w,leaf.h,leaf.d);
  }
  // R-200: seeded curb bollards, original procedural blocks (CC0), batched
  // into the existing stone/rail materials; no new asset, material, light or draw.
  for(const bollard of streetBollards(0x4b414e44).bollards){
    block(stone,bollard.x,bollard.baseHeight/2,bollard.z,bollard.baseWidth,bollard.baseHeight,bollard.baseWidth);
    block(rail,bollard.x,bollard.baseHeight+bollard.postHeight/2,bollard.z,bollard.postWidth,bollard.postHeight,bollard.postWidth);
  }
  // R-204: seeded curb menu boards, original procedural blocks (CC0), batched
  // into the existing walnut/rail materials; no new asset, material, light or draw.
  for(const board of streetMenuBoards(0x4b414e44).boards){
    block(rail,board.x,board.baseHeight/2,board.z,board.baseWidth,board.baseHeight,board.baseDepth);
    block(walnut,board.x,board.baseHeight+board.boardHeight/2,board.z,board.boardWidth,board.boardHeight,board.boardDepth);
  }
  // R-238: road dressing cat's-eye studs, original procedural blocks (CC0),
  // batched into the existing warm glow material; no new asset, material, light or draw.
  for(const stud of roadCatEyes(0x4b414e44).studs)
    block(warm,stud.x,stud.y,stud.z,stud.width,stud.height,stud.depth);
  // R-244 / Afterlight: seeded curb glints, original procedural blocks (CC0),
  // batched into the existing paper glow material; no new asset, material, light or draw.
  for(const glint of afterlightGlints(0x4b414e44).glints)
    block(paper,glint.x,glint.y,glint.z,glint.width,glint.height,glint.depth);
  // R-248 / Afterlight: seeded awning beads, original procedural blocks (CC0),
  // batched into the existing paper glow material; no new asset, material, light or draw.
  for(const bead of afterlightAwningBeads(0x4b414e44).beads)
    block(paper,bead.x,bead.y,bead.z,bead.width,bead.height,bead.depth);
  // R-253 / Afterlight: seeded awning clips, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const clip of afterlightAwningClips(0x4b414e44).clips)
    block(rail,clip.x,clip.y,clip.z,clip.width,clip.height,clip.depth);
  // R-259 / Afterlight: seeded curb drain grates, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const drain of afterlightCurbDrains(0x4b414e44).drains)
    block(rail,drain.x,drain.y,drain.z,drain.width,drain.height,drain.depth);
  // R-265 / Afterlight: seeded curb utility boxes, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const box of afterlightCurbBoxes(0x4b414e44).boxes)
    block(rail,box.x,box.y,box.z,box.width,box.height,box.depth);
  // R-274 / Afterlight: seeded curb reflectors, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const reflector of afterlightCurbReflectors(0x4b414e44).reflectors)
    block(rail,reflector.x,reflector.y,reflector.z,reflector.width,reflector.height,reflector.depth);
  // R-282 / Afterlight: seeded curb tie bolts, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const bolt of afterlightCurbBolts(0x4b414e44).bolts)
    block(rail,bolt.x,bolt.y,bolt.z,bolt.width,bolt.height,bolt.depth);
  // R-290 / Afterlight: seeded curb edge pavers, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const paver of afterlightCurbPavers(0x4b414e44).pavers)
    block(rail,paver.x,paver.y,paver.z,paver.width,paver.height,paver.depth);
  // R-300 / Afterlight: seeded curb seam caps, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const seam of afterlightCurbSeams(0x4b414e44).seams)
    block(rail,seam.x,seam.y,seam.z,seam.width,seam.height,seam.depth);
  // R-309 / Afterlight: seeded curb edge caps, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const cap of afterlightCurbEdgeCaps(0x4b414e44).caps)
    block(rail,cap.x,cap.y,cap.z,cap.width,cap.height,cap.depth);
  // R-317 / Afterlight: seeded curb utility lids, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const lid of afterlightCurbUtilityLids(0x4b414e45).lids)
    block(rail,lid.x,lid.y,lid.z,lid.width,lid.height,lid.depth);
  // R-325 / Afterlight: seeded curb gauge plates, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const plate of afterlightCurbGaugePlates(0x4b414e46).plates)
    block(rail,plate.x,plate.y,plate.z,plate.width,plate.height,plate.depth);
  // R-334 / Afterlight: seeded curb drain clips, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const clip of afterlightCurbDrainClips(0x4b414e47).clips)
    block(rail,clip.x,clip.y,clip.z,clip.width,clip.height,clip.depth);
  // R-343 / Afterlight: seeded curb valve caps, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const cap of afterlightCurbValveCaps(0x4b414e48).caps)
    block(rail,cap.x,cap.y,cap.z,cap.width,cap.height,cap.depth);
  // R-352 / Afterlight: seeded curb lock lugs, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const lug of afterlightCurbLockLugs(0x4b414e49).lugs)
    block(rail,lug.x,lug.y,lug.z,lug.width,lug.height,lug.depth);
  // R-360 / Afterlight: seeded curb collar caps, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const cap of afterlightCurbCollarCaps(0x4b414e4a).caps)
    block(rail,cap.x,cap.y,cap.z,cap.width,cap.height,cap.depth);
  // R-368 / Afterlight: seeded curb tie plates, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const plate of afterlightCurbTiePlates(0x4b414e4b).plates)
    block(rail,plate.x,plate.y,plate.z,plate.width,plate.height,plate.depth);
  // R-376 / Afterlight: seeded curb anchor shims, original procedural blocks (CC0),
  // batched into the existing rail material; no new asset, material, light or draw.
  for(const shim of afterlightCurbAnchorShims(0x4b414e4c).shims)
    block(rail,shim.x,shim.y,shim.z,shim.width,shim.height,shim.depth);
  block(walnut,2.94,.51,-.8,1.12,1.02,3.4);
  block(rail,2.94,1.05,-.8,1.17,.1,3.48);
  for(let i=0;i<12;i++){
    const x=2.69+value("bottle."+i,"x")*.42,z=-2.24+i*.25;
    block(i%3?shutter:walnut,x,1.23,z,.095,.26,.095);
    block(rail,x,1.39,z,.046,.095,.046);
    block(paper,x,1.23,z,.1,.09,.1);
  }
  light(0xff742f,24,2.02,2.34,-1.23,6.5);
  light(0xff5733,23,-2.1,2.11,-5.4,6);
  light(...shopSpill);
  light(0x48ceff,17,0,1.67,-3.48,5.5);
  light(0x6e91ff,18,0,3,5.45,7);
  const z=machine.z,front=z+machine.depth/2;
  const shade=new T.MeshBasicMaterial({map:haze,color:0x050710,transparent:true,opacity:.95,depthWrite:false});
  for(const [x,pz,w,d] of [[0,z,3.4,2.4],[bench.x,bench.z,1.8,4],[2.94,-.8,3,5]]){
    add(scene,plane,shade,x,.013,pz,w,d).rotation.x=-Math.PI/2;
  }
  const casing=matte(0x0f6378),silver=matte(0xc7d6ee);
  const round=new RoundedBoxGeometry(machine.width,machine.height,machine.depth,3,.054);
  add(scene,round,casing,0,1.09,z);
  block(rail,0,.17,front,.98,.28,.06);
  block(rail,0,1.46,front,1.43,1,.05);
  block(cool,0,1.46,front+.028,1.36,.93,.02);
  add(scene,plane,lettering("나미   NAMI","#073450","#b7fcff"),0,2.046,front+.016,1.21,.167);
  const flavors=[["유자차","#ffbc38","#762b1e"],["보리차","#8ac8a1","#193535"]];
  const wraps=flavors.map(([name,bg,fg])=>{
    const map=texture(512,352,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h);
      for(let i=0;i<16;i++){
        c.fillStyle=i%2?"#ffffff20":"#ffffff40";c.fillRect(i*32,0,10,h);
      }
      c.fillStyle=fg;c.fillRect(0,19,w,6);c.fillRect(0,328,w,6);
      for(const x of [128,384]){
        c.fillStyle=fg;c.beginPath();c.arc(x,122,65,0,Math.PI*2);c.fill();
        c.fillStyle=bg;c.beginPath();c.arc(x-10,112,42,0,Math.PI*2);c.fill();
        c.textAlign="center";c.fillStyle=fg;c.font="bold 62px sans-serif";
        c.fillText(name,x,254,205);c.font="bold 18px sans-serif";c.fillText("N A M I   3 3 0",x,292);
      }
    });
    // Cylinder UVs put the front at u = 0.5.
    map.offset.x=.25;map.wrapS=T.RepeatWrapping;
    return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x656565,roughness:.32,metalness:.18});
  });
  const cylinder=new T.CylinderGeometry(.047,.047,.173,48);
  const badge=lettering("COLD", "#103654","#c0ffff");
  add(scene,plane,badge,.575,.545,front+.051,.198,.071);
  block(rail,.581,.426,front+.036,.164,.07,.035);
  block(cool,.581,.426,front+.06,.111,.011,.03);
  block(silver,-.565,.46,front+.025,.124,.142,.023);
  block(rail,-.565,.46,front+.04,.092,.025,.02);
  for(let i=0;i<4;i++)block(rail,.52+i*.044,.2,front+.015,.021,.19,.014);
  for(let row=0;row<2;row++){
    const y=1.72-row*.43;
    block(rail,0,y-.165,front+.065,1.37,.084,.1);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.164;
      add(scene,cylinder,wraps[Number(i>3)],x,y,front+.08,1.25,1.34,1.25);
      block(paper,x,y-.165,front+.121,.087,.032,.02);
    }
  }
  for(let i=0;i<2;i++)add(scene,plane,lettering(i?"2  보리차":"1  유자차",flavors[i][1],flavors[i][2]),
    i?.326:-.326,.836,front+.024,.596,.166);
  block(rail,0,.48,front+.01,.93,.36,.035);
  block(cool,0,.618,front+.039,.88,.014,.035);
  block(rail,0,.331,front+.1,.94,.073,.21);
  for(let i=0;i<9;i++)block(rail,-.32+i*.08,.194,front+.037,.037,.114,.021);

  const can=new T.Group();
  scene.add(can);
  const label=add(can,cylinder,wraps[0],0,0,0);
  for(const y of [-.088,.088]){
    add(can,new T.CylinderGeometry(.046,.046,.006,32),silver,0,y,0);
    add(can,new T.TorusGeometry(.044,.0022,6,36),silver,0,y,0).rotation.x=Math.PI/2;
  }
  const tab=add(can,new T.TorusGeometry(.009,.003,8,20),rail,0,.094,-.004,.8,1.38,1);
  const hole=add(can,lamp,rail,0,.091,.021,.014,.002,.009);
  const fizz=Array.from({length:12},()=>add(can,lamp,paper,0,0,0,.0016,.0016,.0016));
  const fill=new T.PointLight(0xe1efff,.38,.9);
  camera.add(fill);fill.position.set(-.12,.1,-.14);
  let openTime=null;
  function beverage(){
    can.visible=state.phase!=="idle";
    if(!can.visible)return;
    label.material=wraps[Number(state.drink===drinks[1])];
    const inspected=state.phase==="inspect"||state.phase==="opened";
    if(state.can){
      if(can.parent!==camera)camera.add(can);
      can.position.set(inspected?0:.115,inspected?-.032:-.126,inspected?-.343:-.49);
      can.rotation.set(inspected?.49:.2,Math.sin(room.elapsed*1.45)*.47,-.06);
    }else{
      can.position.set(0,.458+.126*(state.wait/42),front+.094);
      can.rotation.y=0;
    }
    const opened=!!state.can?.open;
    if(opened)openTime??=room.elapsed;
    hole.visible=opened;tab.rotation.x=opened?-.32:-Math.PI/2;tab.position.y=opened?.104:.094;
    fizz.forEach((b,i)=>{
      const t=(room.elapsed-openTime)*1.75-i*.028;
      b.visible=opened&&t>=0&&t<1;
      if(b.visible)b.position.set(Math.cos(i*3)*.026*t,.098+.19*t*(1-t),.019+Math.sin(i*3)*.025*t);
    });
  }
  // R-218: night-street projecting blades and plates join the existing flat
  // matte/glow materials before the merge, so draw calls stay unchanged.
  for(const sign of nightStreetSignage()){
    block(sign.glow?glow(sign.color):matte(sign.color),sign.x,sign.y,sign.z,sign.width,sign.height,sign.depth);
    if(sign.bracket)block(rail,sign.x,sign.y+sign.height/2-.045,sign.z,sign.width+.12,.032,.032);
  }
  for(const [material,transforms] of batches){
    const batch=new T.InstancedMesh(cube,material,transforms.length);
    transforms.forEach((m,i)=>batch.setMatrixAt(i,m));
    scene.add(batch);
  }
  const rain=new Float32Array((compact?430:1150)*6);
  for(let i=0;i<rain.length;i+=6){
    const key="rain."+i/6;
    rain[i]=value(key,"x")*7-3.5;
    rain[i+2]=rain[i+5]=value(key,"z")*16-8;
    rain[i+3]=rain[i]+.018;rain[i+1]=value(key,"y")*6;
    rain[i+4]=rain[i+1]-.141;
  }
  const drops=new T.BufferAttribute(rain,3);
  const streaks=new T.LineSegments(new T.BufferGeometry().setAttribute("position",drops),
    new T.LineBasicMaterial({color:0xbadeff,transparent:true,opacity:.28,depthWrite:false}));
  streaks.frustumCulled=false;
  scene.add(streaks);
  // The bench has authored collision, even on a failed or cancelled request.
  const fallback=add(scene,cube,walnut,bench.x,.34,bench.z,.72,.54,2.32);
  // R-213: merge static street meshes by material, then R-212/R-217 props join
  // the merged matte draw call after their verified GLB loads (no extra call).
  const mergedStreet=mergeStreetScene(scene,{skip:[fallback]});
  const kitAbort=new AbortController();
  let kitLoaded=0;
  const streetProps=[...KANDA_KIT_PROPS,...KANDA_STREET_LIFE_PROPS];
  for(const spec of streetProps){
    (async()=>{
      try{
        const response=await fetch(spec.url,{signal:kitAbort.signal});
        if(!response.ok)throw Error("kit prop unavailable");
        const bytes=await response.arrayBuffer();
        if(bytes.byteLength!==spec.bytes)throw Error("truncated kit prop");
        const hash=await crypto.subtle.digest("SHA-256",bytes);
        if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("")!==spec.digest)
          throw Error("unverified kit prop");
        if(kitAbort.signal.aborted)return;
        const model=await new GLTFLoader().parseAsync(bytes,"");
        if(kitAbort.signal.aborted)return;
        appendPropToMergedMesh(mergedStreet.matteMesh,model.scene,spec);
        kitLoaded+=1;
        canvas.dataset.kitProps=String(kitLoaded);
      }catch{
        if(!kitAbort.signal.aborted)canvas.dataset.kitProps=String(kitLoaded);
      }
    })();
  }
  let submitted=false;
  const ticket=loadBench(entry,{
    async load(asset,signal){
      const response=await fetch(asset.url,{signal});
      if(!response.ok)throw Error("bench unavailable");
      const bytes=await response.arrayBuffer();
      if(bytes.byteLength!==asset.bytes)throw Error("truncated bench");
      const hash=await crypto.subtle.digest("SHA-256",bytes);
      if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("")!==asset.digest)
        throw Error("unverified bench");
      signal.throwIfAborted();
      const start=performance.now();
      const model=await new GLTFLoader().parseAsync(bytes,"");
      if(!signal.aborted)canvas.dataset.decodeMs=String(performance.now()-start);
      return model.scene;
    },
    attach(model){
      const bounds=new T.Box3().setFromObject(model);
      const size=bounds.getSize(new T.Vector3());
      if(size.x>size.z)model.rotation.y=Math.PI/2;
      model.scale.setScalar(2.32/Math.max(size.x,size.z));
      bounds.setFromObject(model);
      const center=bounds.getCenter(new T.Vector3());
      model.position.set(bench.x-center.x,-bounds.min.y,bench.z-center.z);
      model.traverse(item=>{
        if(item.isMesh)item.onAfterRender=()=>{submitted=true;};
      });
      scene.add(model);fallback.visible=false;
      canvas.dataset.bench="attached";
    },
    release:disposeTree,
    failed(){canvas.dataset.bench="fallback";},
  });
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);resize();
  let last=0;
  return {
    draw(now){
      ticket.pump(now);
      const p=room.player;
      const approach=T.MathUtils.smoothstep(-p.z,1.7,3.82)*Math.max(0,1-Math.abs(p.x)*.65);
      const retreat=approach*(camera.aspect<.8?2.68:1.94);
      camera.position.set(p.x,p.eye+(p.bob||0)-.18*approach,p.z+retreat);
      camera.rotation.set(p.pitch-.13*approach,-p.yaw,0,"YXZ");
      const delta=room.elapsed-last;last=room.elapsed;
      for(let i=1;i<rain.length;i+=6){
        rain[i]=(rain[i]+6-delta*5.4)%6;
        rain[i+3]=rain[i]-.141;
      }
      drops.needsUpdate=true;
      beverage();
      renderer.render(scene,camera);
      canvas.dataset.calls=String(renderer.info.render.calls);
      canvas.dataset.triangles=String(renderer.info.render.triangles);
      if(submitted&&canvas.dataset.bench!=="rendered")canvas.dataset.bench="rendered";
    },
    dispose(){
      observer.disconnect();kitAbort.abort();ticket.dispose();
      disposeTree(scene);renderer.dispose();renderer.forceContextLoss();
    },
  };
}
