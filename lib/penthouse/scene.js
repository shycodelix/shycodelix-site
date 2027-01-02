import { buildLiftFront } from "./lift-front.js";
import { rainShower } from "./shower.js";
import { mountInteriors } from "./prep.js";
import { currentRoom } from "./runtime.js";
import { DESK, deskSeat } from "./desk-seat.js";
import { mountStudioLife } from "./studio-life.js";
import { airLight, oakLight } from "./home-light.js";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PLAYER, groundAt } from "../../packages/avante-engine/src/room.js";
import { AVATAR, ESPRESSO_MACHINE, PENTHOUSE, PROPS, ROOMS } from "./layout.js";
import { buildFurnishing } from "./furnishings.js";
import { furnishHome } from "./home.js";
import { avatarStyle, mountAvatar } from "./avatar.js";
import { floorLight, finishSurface, floorSurface, loungeSurface, surfaceRepeat } from "./surfaces.js";
import { LOUNGE_FLOOR, loungeFloorRepeat } from "./lounge-floor.js";
import { windowLightMap } from "./window-light.js";
import { dressKandaWorld, dressSkyline } from "./world-dressing.js";
import { mergeStaticScene, mergeGroupByMaterial, collapseStaticInstances } from "./static-batch.js";
import { bakeStaticLight } from "./static-bake.js";
import { createMaterialDeduper } from "./material-cache.js";
import roofData from "./skyline-roof.json";

const { halfWidth: W, halfDepth: D, height: H } = PENTHOUSE;
const palette = {
  stone:0x746d65, plaster:0x82756e, ceiling:0x494547, warm:0x704b31, metal:0x876645,
  pane:0x8bb2b9, black:0x211c1d, brass:0x99663e, rail:0x243039,
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

export function mountPenthouseScene(canvas, state, {onAvatar=()=>{},onContextLost=()=>{},onContextRestored=()=>{}} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:"high-performance"});
  renderer.setClearColor(0x171621);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  const scene=new THREE.Scene();
  const dynamic=new Set();
  scene.background=new THREE.Color(0x171621);
  scene.fog=new THREE.FogExp2(0x3d2848,0.0145);
  // One offline-sized environment light: a small studio cubemap gives brass,
  // glass and floors real reflections without a second render pass per frame.
  const pmrem=new THREE.PMREMGenerator(renderer);
  const envTexture=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
  scene.environment=envTexture;
  scene.environmentIntensity=0.42;
  pmrem.dispose();
  const skyDome=new THREE.Mesh(
    new THREE.SphereGeometry(64,32,16),
    new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,fog:false,
      uniforms:{zenith:{value:new THREE.Color(0x060a1c)},mid:{value:new THREE.Color(0x0f1a38)},horizon:{value:new THREE.Color(0x162546)},glow:{value:new THREE.Color(0x425d9e)},city:{value:new THREE.Color(0x706695)},cloud:{value:new THREE.Color(0x253054)},moonDir:{value:new THREE.Vector3(-12,8.45,-46).normalize()}},
      vertexShader:`varying vec3 worldPos; void main(){ vec4 p=modelMatrix*vec4(position,1.0); worldPos=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader:`varying vec3 worldPos; uniform vec3 zenith,mid,horizon,glow,city,cloud,moonDir;
        void main(){
          vec3 dir=normalize(worldPos-cameraPosition);
          float h=clamp(dir.y*.5+.5,0.,1.);
          vec3 col=mix(horizon,mid,smoothstep(.47,.56,h));
          col=mix(col,zenith,smoothstep(.56,.84,h));
          float field=sin(dir.x*17.+dir.z*9.+sin(dir.z*5.)*2.1)*sin(dir.z*13.-dir.x*4.+1.7);
          float clouds=smoothstep(.12,.55,field)*smoothstep(.56,.42,h)*smoothstep(.06,.22,dir.y);
          col=mix(col,cloud,clouds*.34);
          col+=city*pow(1.-clamp(abs(dir.y)*1.7,0.,1.),5.)*.16;
          col+=glow*pow(max(dot(dir,moonDir),0.),16.)*.42;
          col+=vec3(.31,.44,.80)*pow(max(dot(dir,moonDir),0.),2.)*.08;
          col=mix(col,horizon,pow(1.-clamp(abs(dir.y),0.,1.),5.)*.22);
          // One chance per cell of sky, so a star keeps its place when the camera turns.
          // The scale belongs inside fract: outside it, every pixel counted as a star.
          vec3 cell=floor(dir*170.);
          float stars=step(.9965,fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453))*smoothstep(.5,.1,length(fract(dir*170.)-.5));
          col+=vec3(.72,.78,1.)*stars*smoothstep(.12,.5,dir.y);
          gl_FragColor=vec4(col,1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  skyDome.renderOrder=-1;
  dynamic.add(skyDome);
  scene.add(skyDome);
  const camera=new THREE.PerspectiveCamera(64,1,0.07,100);
  // Real material response near the camera: rough plaster, waxed oak, metals
  // and glass all respond to the environment instead of flat Lambert light.
  const mat = (color,extra={})=>Object.keys(extra).length
    ?(extra.clearcoat!==undefined
      ?new THREE.MeshPhysicalMaterial({color,roughness:.8,...extra})
      :new THREE.MeshStandardMaterial({color,roughness:.8,...extra}))
    :new THREE.MeshLambertMaterial({color});
  const paletteSurface={
    stone:{roughness:.64,envMapIntensity:.78},warm:{roughness:.5,envMapIntensity:.9},
    metal:{roughness:.24,metalness:.82,envMapIntensity:1.25},pane:{roughness:.05,metalness:.38,envMapIntensity:1.15,transparent:true,opacity:.18,depthWrite:false},
    black:{roughness:.36,envMapIntensity:.95},brass:{roughness:.2,metalness:.88,envMapIntensity:1.35},rail:{roughness:.32,metalness:.5,envMapIntensity:1.05},
  };
  const mats=Object.fromEntries(Object.entries(palette).map(([name,color])=>[name,mat(color,paletteSurface[name]||{})]));
  const cube=new THREE.BoxGeometry(1,1,1);
  const structure=new THREE.Group();structure.name="structure";scene.add(structure);
  const add=(parent,geometry,material,x,y,z)=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  };
  function block(parent,x,y,z,w,h,d,material) {
    const mesh=add(parent,cube,material,x,y,z);mesh.scale.set(w,h,d);return mesh;
  }
  const lit = new THREE.MeshBasicMaterial({color:0xf9c988});
  const dim = mat(0x201d25,{emissive:0x402634,emissiveIntensity:0.22});
  const glass = mat(0x91a8b7,{transparent:true,opacity:0.16,depthWrite:false,roughness:0.06,metalness:0.32});
  const activeMedia = new THREE.MeshBasicMaterial({color:0xcc7a58});
  const panelGold = mat(0xb68854,{metalness:0.8,roughness:0.34});
  const floors = new THREE.Group();floors.name="floors";
  // Plain pieces that show only until a room's baked set is ready.
  const stands=Object.fromEntries(ROOMS.map(({id})=>[id,[]]));
  const standIn=(id)=>{const g=new THREE.Group();g.name=`${id} stand-in`;scene.add(g);dynamic.add(g);stands[id].push(g);return g;};
  dynamic.add(floors);
  const textures = [], floorFinishes = [];
  let disposed=false;
  const floorLoader = new THREE.TextureLoader();
  let loungeFinish = null;
  function tintMap(surface, repeat=[1,1]){
    const texture=new THREE.DataTexture(surface.pixels,surface.resolution,surface.resolution);
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
    texture.magFilter=THREE.LinearFilter;
    texture.minFilter=THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate=true;
    textures.push(texture);
    return texture;
  }
  const cloth=tintMap(finishSurface("cloth"),[3,3]);
  mats.warm.map=tintMap(finishSurface("oak"));
  mats.plaster.map=tintMap(finishSurface("plaster"));
  mats.plaster.map.wrapT=THREE.ClampToEdgeWrapping;
  const finishes={oak:mats.warm.map,linen:cloth,fabric:cloth,green:cloth,
    stone:tintMap(finishSurface("marble"))};
  for(const [key,kind] of [["satinStone","satin-stone"],["walnutVeneer","oiled-walnut"]]){
    const {resolution,albedo,normal,roughness}=loungeSurface(kind);
    // One fixed set of small textures: no asset fetch or reflection render.
    finishes[key]={
      map:tintMap({pixels:new Uint8Array(albedo.buffer),resolution}),
      normalMap:tintMap({pixels:new Uint8Array(normal.buffer),resolution}),
      roughnessMap:tintMap({pixels:new Uint8Array(roughness.buffer),resolution}),
    };
  }
  scene.add(floors);
  for(const {id,bounds:[x0,x1,z0,z1],floor} of ROOMS){
    const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;
    const surface=floorSurface(id);
    const texture=tintMap(surface,surfaceRepeat(surface,w,d));
    const oakFloor=id===LOUNGE_FLOOR.room;
    const detailed = new THREE.MeshStandardMaterial({
      color:floor, map:texture, roughness:oakFloor?LOUNGE_FLOOR.roughness:surface.roughness,
      ...(oakFloor?{normalScale:new THREE.Vector2(LOUNGE_FLOOR.normalScale,LOUNGE_FLOOR.normalScale)}:{bumpMap:texture,bumpScale:surface.relief}),
    });
    if(oakFloor)detailed.envMapIntensity=.45;
    const textured = new THREE.MeshLambertMaterial({color:floor, map:texture});
    // Bake the static falloff once in world coordinates. Both floor modes
    // use the same vertex colours without another light or render pass.
    const plane=new THREE.PlaneGeometry(w,d,Math.ceil(w*(oakFloor?4:2)),Math.ceil(d*(oakFloor?4:2))).rotateX(-Math.PI/2);
    const points=plane.attributes.position, tint=[];
    for(let i=0;i<points.count;i++){
      const px=x+points.getX(i),pz=z+points.getZ(i);
      tint.push(...(oakFloor?oakLight(px,pz):floorLight(px,pz,state.walls)));
    }
    plane.setAttribute("color",new THREE.Float32BufferAttribute(tint,3));
    detailed.vertexColors=textured.vertexColors=true;
    const mesh=add(floors,plane,detailed,x,-.013,z);
    // Every other set brings its own floor.
    if(!oakFloor&&id!=="studio")stands[id].push(mesh);
    floorFinishes.push({mesh,detailed,textured});
    if(oakFloor)loungeFinish={detailed,textured,width:w,depth:d};
  }
  if(loungeFinish){
    // Lounge satin-oak floor (R-165): independent albedo, normal and roughness
    // maps load once. The mobile Lambert branch gets the same albedo map.
    const {detailed,textured,width,depth}=loungeFinish;
    const repeat=loungeFloorRepeat(width,depth),floorMaps={};
    canvas.dataset.loungeFloor="loading";
    // A relief map cannot invalidate an already decoded colour map. Keep
    // the tinted procedural wood until albedo arrives, including on failure.
    for(const [role,url] of Object.entries(LOUNGE_FLOOR.maps)){
      const map=floorLoader.load(url,loaded=>{
        if(disposed)return;
        floorMaps[role]=loaded;
        if(!floorMaps.albedo)return;
        if(role==="albedo"){
          detailed.map=floorMaps.albedo;
          textured.map=floorMaps.albedo;
          detailed.color.set(0xffffff);textured.color.set(0xffffff);
          canvas.dataset.loungeFloor="ready";
        }
        if(floorMaps.normal)detailed.normalMap=floorMaps.normal;
        if(floorMaps.roughness)detailed.roughnessMap=floorMaps.roughness;
        detailed.needsUpdate=true;
      },undefined,()=>{
        if(!disposed&&role==="albedo")canvas.dataset.loungeFloor="fallback";
      });
      map.colorSpace=role==="albedo"?THREE.SRGBColorSpace:THREE.NoColorSpace;
      map.wrapS=map.wrapT=THREE.RepeatWrapping;
      map.repeat.set(repeat[0],repeat[1]);
      map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      textures.push(map);
    }
  }
  block(structure,0,H+0.07,0,W*2,0.14,D*2,mats.ceiling);
  for(const b of state.walls) {
    if(b.name==="wall-north"||b.name==="wall-west")continue;
    const [x,y,z]=b.min.map((n,i)=>(n+b.max[i])/2);
    const [w,h,d]=b.max.map((n,i)=>n-b.min[i]);
    // Room 03 looks out through the east wall. Only the drawing has the opening;
    // the wall that stops the player and the camera stays whole.
    if(b.name==="wall-east"){
      const [z0,z1]=[4.72,7.48],[y0,y1]=[.92,2.62],near=b.min[2],far=b.max[2];
      block(structure,x,y,(near+z0)/2,w,h,z0-near,mats.plaster);
      block(structure,x,y,(z1+far)/2,w,h,far-z1,mats.plaster);
      block(structure,x,y0/2,(z0+z1)/2,w,y0,z1-z0,mats.plaster);
      block(structure,x,(y1+h)/2,(z0+z1)/2,w,h-y1,z1-z0,mats.plaster);
    }else block(structure,x,y,z,w,h,d,mats.plaster);
    block(structure,x,0.12,z,w+0.025,0.22,d+0.025,mats.warm);
    block(structure,x,H-0.13,z,w+0.026,0.12,d+0.026,mats.black);
    block(structure,x,H-.192,z,w+.031,.019,d+.031,lit);
  }
  function facade(x,z,width,yaw) {
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=yaw;structure.add(group);
    block(group,0,0.17,0,width,0.34,0.20,mats.black);
    block(group,0,H-0.18,0,width,0.36,0.22,mats.black);
    block(group,0,1.37,0,width,0.045,0.12,mats.rail);
    block(group,0,H/2,0,width,H-0.62,0.024,glass);
    for(let i=0;i<=Math.ceil(width/1.8);i++){
      const px=width*(-0.5+i/Math.ceil(width/1.8));
      block(group,px,H/2,0,0.09,H,0.16,mats.rail);
    }
  }
  facade(0,-D-0.035,W*2,0);
  facade(-W-0.035,0,D*2,Math.PI/2);
  // Original world-space ripples and a broad sky reflection. One flat plane
  // and one draw call, with no reflection render or texture downloads.
  const harbour=new THREE.ShaderMaterial({
    uniforms:{
      elapsed:{value:0}, day:{value:0},
      deep:{value:new THREE.Color(0x142033)}, dusk:{value:new THREE.Color(0x7d4966)}, dawn:{value:new THREE.Color(0xf3b992)},
    },
    vertexShader:`
      varying vec3 surface;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.0);
        surface=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 surface;
      uniform float elapsed;
      uniform float day;
      uniform vec3 deep,dusk,dawn;
      void main(){
        vec2 p=surface.xz;
        float a=sin(p.y*3.8+p.x*.34+elapsed*.8);
        float b=sin(p.y*8.1-p.x*.8-elapsed*.63);
        float c=sin(p.y*1.1+p.x*.12+elapsed*.3);
        float ripples=pow(max(.0,a*.36+b*.24+c*.4),3.0);
        vec3 eye=normalize(cameraPosition-surface);
        float grazing=pow(1.0-clamp(eye.y,.0,1.0),2.6);
        float glow=exp(-abs(p.x+12.0)*.088);
        vec3 skyTint=mix(dusk,dawn,day);
        vec3 water=mix(deep,skyTint,grazing*(.24+.29*glow));
        water+=skyTint*ripples*(.13+.31*glow);
        gl_FragColor=vec4(water,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const harbourMesh=add(scene,new THREE.PlaneGeometry(112,104).rotateX(-Math.PI/2),harbour,-14,-4.82,-25);
  dynamic.add(harbourMesh);
  const skylineMat=mat(0x32344b,{roughness:0.88,metalness:0.04});
  const towers=new THREE.InstancedMesh(cube,skylineMat,43);
  // Original CAD roof, baked offline. All caps use one draw call.
  const roofGeometry=new THREE.BufferGeometry();
  roofGeometry.setAttribute("position",new THREE.Float32BufferAttribute(roofData.positions,3));
  roofGeometry.setIndex(roofData.indices);
  roofGeometry.computeVertexNormals();
  const roofs=new THREE.InstancedMesh(roofGeometry,new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),22);
  const roofTone=new THREE.Color();
  const windows=new THREE.InstancedMesh(cube,new THREE.MeshBasicMaterial({color:0xffffff}),465);
  const ghost=new THREE.Object3D();
  const tint=[new THREE.Color(0xfbd29b),new THREE.Color(0xee7f86),new THREE.Color(0xa3bfd7)];
  let wi=0,ri=0;
  const skylineTowers=[];
  const rand=(i)=>{const a=Math.sin(i*412.52+7.137)*19263.85;return a-Math.floor(a);};
  for(let i=0;i<43;i++){
    const left=i>=28;
    const x=left?-13-rand(i+53)*25:(i%14)*4.6-36+rand(i+14)*2;
    const z=left?8-(i-28)*2.7-rand(i+1)*4:-15-rand(i+22)*25-(i>=14?10:0);
    const w=0.78+rand(i+44)*2.5,h=1.7+rand(i+38)*8.5,d=1.0+rand(i+13)*1.85;
    skylineTowers.push({x,z,w,h,d});
    ghost.position.set(x,h/2-4.65,z);ghost.scale.set(w,h,d);ghost.updateMatrix();towers.setMatrixAt(i,ghost.matrix);
    towers.setColorAt(i,new THREE.Color().setHSL(0.61+rand(i)*0.12,0.35,0.24+rand(i+4)*0.23));
    for(let k=0;k<Math.floor(h/0.67)&&wi<465;k++){
      for(let col=0;col<2&&wi<465;col++){
        if(rand(i*144+k*7+col)<0.46) continue;
        if(left){ghost.position.set(x+w/2+0.018,k*0.67-4.3,z+(col-0.5)*d*0.43);ghost.scale.set(0.022,0.11,0.26);}
        else {ghost.position.set(x+(col-0.5)*w*0.42,k*0.67-4.3,z+d/2+0.018);ghost.scale.set(0.28,0.11,0.022);}
        ghost.updateMatrix();windows.setMatrixAt(wi,ghost.matrix);windows.setColorAt(wi,tint[(i+k)%tint.length]);wi++;
      }
    }
    if(i%2===0){
      ghost.position.set(x,h-4.65,z);
      ghost.scale.set(w*.97,.9+rand(i+39)*.72,d*.97);
      ghost.rotation.y=i%4===0?0:Math.PI;
      ghost.updateMatrix();roofs.setMatrixAt(ri,ghost.matrix);
      roofs.setColorAt(ri,roofTone.setHSL(.62+rand(i+9)*.08,.24,.26+rand(i+2)*.12));
      ri++;
      ghost.rotation.y=0;
    }
  }
  windows.count=wi;roofs.count=ri;
  scene.add(towers,windows,roofs);
  dressSkyline(scene,skylineTowers);
  const moon=add(scene,new THREE.SphereGeometry(0.94,22,12),new THREE.MeshBasicMaterial({color:0xfcb896}),-12,8.45,-46);
  dynamic.add(moon);
  const leaf=mat(0x4b3122,{roughness:.58,envMapIntensity:.7});leaf.map=mats.warm.map;
  const casing=mat(0x3b271b);
  for(const d of state.doors){
    const pivot=new THREE.Group();pivot.position.set(d.x,0,d.z-d.width/2);scene.add(pivot);d.visual=pivot;dynamic.add(pivot);
    block(pivot,0,1.13,d.width/2,0.09,2.23,d.width-0.04,leaf);
    block(pivot,-0.065,1.02,d.width-0.18,0.09,0.045,0.19,panelGold);
    block(structure,d.x,2.31,d.z,0.27,0.13,d.width+0.15,casing);
    block(structure,d.x,2.86,d.z,.18,1.0,d.width,mats.plaster);
    for(const edge of [-1,1])block(structure,d.x,1.14,d.z+edge*d.width/2,.255,2.29,.084,casing);
    for(const y of [.21,.26,1.95])block(pivot,-.047,y,d.width/2,.012,.014,d.width-.08,panelGold);
    block(structure,1.889,1.46,d.z+1.03,.05,.26,.29,mats.black);
    for(let j=0;j<=state.doors.indexOf(d);j++)block(structure,1.86,1.46,d.z+.96+j*.062,.02,.118,.021,lit);
    batchFurniture(pivot);
  }
  // The studio and kitchen have their own moving parts. Static furniture
  // with shared materials is batched by shape to keep calls bounded.
  const kits=Object.fromEntries(ROOMS.filter(({id})=>id!=="studio").map(({id})=>[id,standIn(id)]));
  // Plain studio furniture shows only until the baked Room 03 is ready.
  const studioFallback=new THREE.Group(),studioKit=new THREE.Group();
  studioFallback.name="studio stand-in";studioFallback.add(studioKit);
  scene.add(studioFallback);dynamic.add(studioFallback);
  let fallbackBed;
  for(const p of PROPS){
    if(["counter","fridge","wardrobe"].includes(p.kind))continue;
    const [w,d,h]=p.size;
    const kind=p.id==="coffee-table"||p.id==="receiver-cabinet"?p.id:p.kind;
    const mesh=buildFurnishing(THREE,kind,[w,d],h,finishes);
    mesh.position.set(p.at[0],0,p.at[1]);mesh.rotation.y=p.id==="foyer-seat"||p.id==="studio-chair"?p.turn+Math.PI:p.turn;
    if(p.id==="bed"){
      fallbackBed=mesh;
      batchFurniture(mesh);
      dynamic.add(mesh);
      scene.add(mesh);
    }else (p.room==="studio"?studioKit:kits[p.room]).add(mesh);
  }
  batchFurniture(studioKit);
  const rug=mat(0x436a62);rug.map=cloth;
  block(kits.lounge,-4.6,-0.011,-3.65,5.42,0.03,4.18,rug);
  // The baked foyer brings its own lift front, around the same button.
  buildLiftFront(kits.entry,block,mats,panelGold,lit);
  for(const [x,z] of [[-3.5,-4.1],[-4.8,2.1],[6.2,-5.0],[6.3,0.0],[6.3,5.1],[-3.85,6.4]]){
    block(structure,x,H-0.08,z,2.1,0.052,0.10,lit);block(structure,x,H-0.038,z,2.3,0.06,0.20,mats.black);
  }
  // Foyer switch: the baked foyer brings its own, with the prints, mail and runner.
  block(kits.entry,-2,1.28,7.88,.21,.3,.08,mats.black);
  block(kits.entry,-2,1.28,7.82,.116,.18,.05,lit);
  for(const kit of Object.values(kits))batchFurniture(kit);
  // The existing radio interaction now has a receiver face, not a floating LED.
  block(structure,-7.86,.988,-1.43,.218,.156,.50,mats.black);
  block(structure,-7.746,.998,-1.43,.012,.121,.483,panelGold);
  block(structure,-7.737,1.019,-1.48,.010,.045,.33,dim);
  block(structure,-7.725,.974,-1.245,.031,.041,.041,mats.rail);
  batchFurniture(structure);
  const sky = new THREE.HemisphereLight(0xc5ccff,0x957366,1.12);
  const key = new THREE.DirectionalLight(0xffd4a6,2.08);key.position.set(-5,8,-9);
  // The lounge, studio and rim point lights are baked into fixed geometry;
  // these three lights stay for moving pieces (doors, ball, avatar).
  scene.add(sky,key);
  const home=furnishHome(scene,state,{block,add,mat,lit,dim,glass,panelGold,mats,cloth,batchFurniture,dynamic,studio:studioFallback});
  const shadow=contactShadows(scene,state.room.bodies.length);
  const life=mountStudioLife(scene,dynamic,shadow.actor);
  const interiors=mountInteriors(scene,dynamic,state.doors,fallbackBed,undefined,{fallback:studioFallback,attached:life.attached},stands);
  dynamic.add(shadow.actor);
  const blinds=state.room.slides.find(s=>s.id==="blinds");
  // A single two-triangle projection follows the actual window frames.
  const windowSpill = windowLightMap();
  const windowMask = tintMap(windowSpill);
  windowMask.wrapS = windowMask.wrapT = THREE.ClampToEdgeWrapping;
  const spill = add(scene,new THREE.PlaneGeometry(windowSpill.width,windowSpill.depth).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0xffcc92,map:windowMask,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}),
    windowSpill.x,.006,windowSpill.z);
  dynamic.add(spill);
  const fill=new THREE.DirectionalLight(0xffead9,.58);
  scene.add(fill,fill.target);
  const dark=mat(0x0b0d11,{roughness:.18,envMapIntensity:.8});
  const tv = block(scene,-4.15,1.31,-7.206,2.59,0.83,0.024,dark);
  dynamic.add(tv);
  const tvLight = new THREE.PointLight(0xf27161,8,4,1.7);tvLight.position.set(-4.15,1.45,-6.70);tvLight.visible=false;scene.add(tvLight);
  const horizon=block(scene,-4.15,1.29,-7.186,2.58,.055,.016,lit);
  dynamic.add(horizon);
  const sun=roundSun();
  dynamic.add(sun);
  function roundSun(){
    const sphere=add(scene,new THREE.SphereGeometry(.18,24,12),lit,-4.51,1.42,-7.167);
    sphere.scale.z=.08;return sphere;
  }
  const radioLed = block(scene,-7.724,1.024,-1.41,.011,.018,.034,dim);
  dynamic.add(radioLed);
  const steam=new THREE.Group();steam.position.set(-5.18,1.25,1.79); scene.add(steam);
  dynamic.add(steam);
  const steamMat=new THREE.MeshBasicMaterial({color:0xf7e8e5,transparent:true,opacity:0.34,depthWrite:false});
  for(let i=0;i<4;i++) add(steam,new THREE.SphereGeometry(0.036+i*0.009,6,5),steamMat,(i-1.5)*0.03,i*0.096,0);
  const shower = rainShower(THREE, PROPS.find(p => p.kind === "shower"));
  scene.add(shower.spray);
  dynamic.add(shower.spray);
  const ball=add(scene,new THREE.SphereGeometry(0.15,22,16),mat(0xac6041),-3.25,0.15,-2.35);
  dynamic.add(ball);
  add(ball,new THREE.TorusGeometry(.149,.003,5,28),panelGold,0,0,0).rotation.x=Math.PI/4;
  const rollAxis=new THREE.Vector3(), rollStep=new THREE.Quaternion();
  const marker=new THREE.Group();const ring=add(marker,new THREE.RingGeometry(0.20,0.225,32),new THREE.MeshBasicMaterial({color:0xffcf9d,side:THREE.DoubleSide}),0,0.024,0);ring.rotation.x=-Math.PI/2;
  scene.add(marker);dynamic.add(marker);
  let avatar=null;
  const dedupe=createMaterialDeduper();
  const materialStats=dedupe.dedupe(scene);
  const bakedCache=new Map();
  dressKandaWorld(scene,{disposed:()=>disposed,dedupe:dedupe.dedupe,dynamic,bakedCache});
  // Share one material per surface type and one texture per image first, then
  // merge fixed meshes; moving roots stay live and are never batched.
  const batchStats=mergeStaticScene(scene,{dynamic});
  const bakeStats=bakeStaticLight(scene,{dynamic,bakedCache});
  // Baked materials are shared by surface type, so merge again to fold every
  // plain baked batch and every repeated-map batch into one buffer.
  collapseStaticInstances(scene,{dynamic,bakedCache});
  const postBake=mergeStaticScene(scene,{dynamic});
  canvas.dataset.staticBefore=String(batchStats.before);
  canvas.dataset.staticAfter=String(postBake.merged);
  canvas.dataset.staticMerged=String(postBake.merged);
  canvas.dataset.staticBaked=String(bakeStats.baked);
  canvas.dataset.materialsBefore=String(materialStats.materialsSeen);
  canvas.dataset.materialsAfter=String(dedupe.stats.materialsKept);
  canvas.dataset.texturesBefore=String(materialStats.texturesSeen);
  canvas.dataset.texturesAfter=String(dedupe.stats.texturesKept);
  let lightCount=0;scene.traverse(o=>{if(o.isLight)lightCount++;});
  canvas.dataset.lights=String(lightCount);
  const style=canvas.dataset.avatarStyle=avatarStyle(window.location.search);
  mountAvatar(THREE,AVATAR.url,AVATAR.height,{retro:style==="retro"}).then((asset)=>{
    if(disposed){asset.dispose();return;}
    avatar=asset;scene.add(avatar.root);dynamic.add(avatar.root);onAvatar("ready");
  }).catch(()=>{if(!disposed)onAvatar("unavailable");});
  const target = new THREE.Vector3(),desired=new THREE.Vector3(),ray=new THREE.Ray(),hit=new THREE.Vector3();
  const cameraBoxes=state.room.boxes.map((b)=>[b,new THREE.Box3(new THREE.Vector3(...b.min),new THREE.Vector3(...b.max))]);
  // Overhead joinery the player walks under but the chase camera must not enter.
  for(const [min,max] of [[[-9,.94,.3],[-7.74,2.22,3.3]],[[-9,0,3.26],[-7.72,2.3,4.38]]])
    cameraBoxes.push([{solid:true,name:"joinery",min,max},new THREE.Box3()]);
  // Native render size: DPR up to 2, no adaptive downscale and no resolution
  // backoff. Narrow viewports only skip the floor's per-pixel relief pass.
  const ratio=Math.min(2,typeof window==="undefined"?1:window.devicePixelRatio||1);
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    // Keep identical geometry, texture resolution and camera pixels. At
    // narrow sizes skip only per-pixel relief, not the patterned floor.
    const shading=w<640?"textured":"detailed";
    for(const finish of floorFinishes)finish.mesh.material=finish[shading];
    canvas.dataset.floorShading=shading;
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  // In Room 03 the lamp and the window light the player. No light is added: the
  // same three move, cross-fade and return with the player.
  const lampSide=new THREE.Vector3(6.62,1.62,6.25),glassSide=new THREE.Vector3(9,2.3,2.2),openSide=new THREE.Vector3(-5,8,-9);
  const airTone=new THREE.Color(),lampTone=new THREE.Color(0xffa25c),fillTone=new THREE.Color(0xffead9),glassTone=new THREE.Color(0x7fa4ff),keyTone=new THREE.Color(0xffd4a6);
  const seated=new THREE.Vector3(),seatedAim=new THREE.Vector3();
  let studioLight=null,gaze=0;
  let daylight=0,orbit=0,frames=0,renderSerial=0,start=performance.now();
  const onLost=(event)=>{event.preventDefault();onContextLost();};
  // Three.js registers its restoration listener at renderer construction.
  // By this point it has rebuilt its GPU resources; the JS room is unchanged.
  const onRestored=()=>{
    if(renderer.getContext().isContextLost())return;
    frames=0;start=performance.now();
    resize();onContextRestored();
  };
  canvas.addEventListener("webglcontextlost",onLost);
  canvas.addEventListener("webglcontextrestored",onRestored);
  const detailEye=new THREE.Vector3(),detailAim=new THREE.Vector3();
  let clearDistance=0;
  const sunset=new THREE.Color(0x12101d),sunrise=new THREE.Color(0x5d3a52);
  const mist=new THREE.Color(0x3d2848),morning=new THREE.Color(0xbe8974);
  function draw(dt, mode, interactable, spin=0) {
    const {flags,room}=state, p=room.player,t=room.elapsed;
    daylight+=((flags.lights?1:0)-daylight)*Math.min(1,dt*3);
    scene.background.copy(sunset).lerp(sunrise,daylight);scene.fog.color.copy(mist).lerp(morning,daylight);
    harbour.uniforms.elapsed.value=t;harbour.uniforms.day.value=daylight;
    spill.material.opacity=(.055+.34*daylight)*(1-blinds.offset/blinds.travel);
    spill.visible=spill.material.opacity>.001;
    key.intensity=2.05+daylight*1.75; moon.visible=daylight<0.5;
    home.update(t);
    tv.material=flags.tv?activeMedia:dark;tvLight.visible=flags.tv;
    if(flags.tv){activeMedia.color.setHSL(0.56+Math.sin(t*0.7)*0.05,0.57,0.58);}
    sun.visible=horizon.visible=flags.tv;sun.position.x=-4.16+.87*Math.sin(t*.45);sun.position.y=1.41+.071*Math.cos(t);
    horizon.position.y=1.23+.051*Math.sin(t*.85);
    radioLed.material=flags.radio?lit:dim;steam.visible=flags.coffee&&!state.brew;
    if(flags.coffee){steam.position.y=1.24+(t%0.9)*0.17;steamMat.opacity=0.31*(1-(t%0.9)/1.05);}
    shower.update(t, flags.shower);
    for(const d of state.doors)d.visual.rotation.y=d.angle;
    const b=room.bodies[0];
    const orbDx=b.position[0]-ball.position.x,orbDz=b.position[2]-ball.position.z;
    const roll=Math.hypot(orbDx,orbDz);
    if(roll>0 && roll<.8){
      rollAxis.set(orbDz/roll,0,-orbDx/roll);
      ball.quaternion.premultiply(rollStep.setFromAxisAngle(rollAxis,roll/b.radius)).normalize();
    }
    ball.position.set(...b.position);
    marker.visible=!!interactable&&!state.rest;
    if(interactable)marker.position.set(interactable.at[0],0,interactable.at[1]);
    const fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw);
    const u=state.pose*state.pose*(3-2*state.pose);
    const bed=state.rest==="bed",desk=state.rest===DESK?deskSeat(state):null;
    const x=desk?desk.x:THREE.MathUtils.lerp(p.x,bed?5.79:-3.35,u),z=desk?desk.z:THREE.MathUtils.lerp(p.z,bed?-5.31:-3.24,u);
    const headZ=z-(bed?1.62*u:0),headY=1.63-(desk?-desk.y:(bed?.85:.31)*u);
    const portrait=mode==="portrait"&&!state.rest;
    orbit=portrait?orbit+spin:0;
    // Seated, a look drag leans the shot a little and never leaves the desk.
    gaze=desk?clamp(gaze+spin,-.34,.3)*Math.min(1,state.pose*4):0;
    if(desk)avatar?.update({x,y:p.y+desk.y,z,yaw:desk.yaw,portraitView:false,velocity:[desk.heading[0]*desk.speed,desk.heading[1]*desk.speed],
      pace:clamp(desk.speed/p.walk,0,1),lie:0,sit:desk.sit,typing:desk.type,carrying:false,moving:desk.speed>.12,running:false,visible:true},dt);
    else avatar?.update({x,y:p.y+(bed?.724:-.26)*u,z,yaw:p.yaw+Math.atan2(Math.sin((bed?Math.PI:0)-p.yaw),Math.cos((bed?Math.PI:0)-p.yaw))*u,
      portraitView:portrait,velocity:state.carryVelocity,
      pace:clamp(Math.hypot(...state.carryVelocity)/(state.running?PLAYER.run:p.walk),0,1),
      lie:bed?u:0,sit:bed?0:u,lounging:state.rest==="sofa",carrying:!!state.held,moving:state.moving,running:state.running,visible:mode!=="first"||!!state.rest},dt);
    shadow.update(room);
    shadow.actor.position.set(desk?x:p.x,.014,desk?z:p.z);shadow.actor.visible=!state.rest||Boolean(desk);
    if(state.inspect && !portrait){
      // A detail shot from inside the aisle. Preserve the player's heading
      // so stepping away always follows the same movement axes.
      if(state.inspect==="espresso"){
        const reach=clamp(.82/camera.aspect,.72,1.32);
        detailEye.set(ESPRESSO_MACHINE.x+.14,1.43,ESPRESSO_MACHINE.z-reach);
        detailAim.set(ESPRESSO_MACHINE.x,1.286,ESPRESSO_MACHINE.z-.13);
      }else{
        const fridge=state.inspect==="fridge";
        const depth=fridge?3.82:2.66;
        const reach=clamp((fridge?1.13:.84)/camera.aspect,.82,1.56);
        detailEye.set(-7.8+reach,fridge?1.46:1.31,depth);
        detailAim.set(-8.08,fridge?1.2:1.255,depth);
      }
      camera.position.copy(detailEye);camera.lookAt(detailAim);
      if(avatar)avatar.root.visible=false;
      marker.visible=false;shadow.actor.visible=false;
    }else if(mode==="first"&&!state.rest){
      camera.position.set(p.x,p.y+p.eye+(p.bob||0),p.z);camera.rotation.order="YXZ";
      camera.rotation.set(clamp(p.pitch,-0.94,0.92),-p.yaw,0);
    }else{
      const compact=camera.aspect<.85;
      const distance=compact?2.88:3.12;
      target.set(p.x+fx*.29,0.935+p.pitch*.55,p.z+fz*.29);
      desired.set(p.x-fx*distance,2.19-p.pitch*.78,p.z-fz*distance);
      if(portrait){
        target.set(x,1.608,z);
        const reach=compact?.61:.46;
        desired.set(x+Math.sin(p.yaw+orbit)*reach,1.635,z-Math.cos(p.yaw+orbit)*reach);
      }
      if(desk){
        // Over the shoulder, from the open side: his face in the lamp light, the
        // screen beyond him, the window at the edge of the frame.
        seatedAim.set(...(compact?[6.86,1.1,5.8]:[6.98,1.1,5.95]));
        seated.set(...(compact?[5.72,1.72,3.72]:[5.86,1.6,4.24])).sub(seatedAim).applyAxisAngle(camera.up,-gaze).add(seatedAim);
        target.lerp(seatedAim,desk.view);desired.lerp(seated,desk.view);
      }else if(state.rest){
        target.lerp(new THREE.Vector3(bed?(compact?5.47:5.87):-3.72,bed?.79:1.22,bed?-6.21:-4.09),u);
        desired.lerp(new THREE.Vector3(bed?4.38:-3.38,bed?(compact?2.96:2.57):1.78,bed?(compact?-3.92:-4.51):-2.27),u);
      }
      ray.origin.copy(target);ray.direction.subVectors(desired,target).normalize();
      let length=desired.distanceTo(target);
      for(const [blocker,bounds] of cameraBoxes){
        if(!blocker.solid||blocker.name===state.rest||(desk&&(blocker.name==="studio-chair"||blocker.name==="studio-desk")))continue;
        bounds.min.fromArray(blocker.min);bounds.max.fromArray(blocker.max);
        if(bounds.containsPoint(target))continue;
        if(ray.intersectBox(bounds,hit))length=Math.min(length,hit.distanceTo(target)-0.13);
      }
      // Pull in immediately at a wall, then ease out through a doorway.
      if(!portrait && !state.rest && clearDistance>0 && length>clearDistance){
        length=THREE.MathUtils.damp(clearDistance,length,9,dt);
      }
      clearDistance=portrait || state.rest?0:length;
      camera.position.copy(ray.at(Math.max(.115,length),desired));camera.lookAt(target);
      if(length<1.04&&avatar&&!portrait&&!state.rest)avatar.root.visible=false;
    }
    fill.target.position.set(x,headY,headZ);
    fill.position.copy(camera.position);fill.position.y+=.68;fill.position.x-=1.25;
    const inStudio=currentRoom(state)==="studio"?1:0;
    studioLight=studioLight===null?inStudio:THREE.MathUtils.damp(studioLight,inStudio,5,dt);
    if(studioLight>.002){
      const s=studioLight,night=1-daylight;
      fill.position.lerp(lampSide,s);fill.color.copy(fillTone).lerp(lampTone,s);
      const near=clamp(2.2/Math.max(.8,Math.hypot(x-lampSide.x,z-lampSide.z)),.35,1.25);
      fill.intensity=THREE.MathUtils.lerp(.58,2.3*near,s);
      key.position.copy(openSide).lerp(glassSide,s);key.color.copy(keyTone).lerp(glassTone,s*night);key.intensity*=1-.42*s*night;
      sky.intensity=THREE.MathUtils.lerp(1.12,.62+.6*daylight,s);
    }else{key.position.copy(openSide);key.color.copy(keyTone);}
    if(studioLight<1){
      // Elsewhere he takes the light baked into the air around him: brighter and
      // warmer beside a lamp, dim and blue beside the glass.
      const air=airLight(x,z),level=(air[0]+air[1]+air[2])/3,open=1-studioLight,night=1-daylight;
      airTone.fromArray(air).multiplyScalar(1/Math.max(.001,...air)).lerp(fillTone,.35);
      fill.color.lerp(airTone,open);fill.intensity=THREE.MathUtils.lerp(fill.intensity,.34+1.5*level,open);
      sky.intensity=THREE.MathUtils.lerp(sky.intensity,.42+1.25*level+.5*daylight,open);key.intensity*=1-.62*night*open;
    }
    skyDome.visible=harbourMesh.visible=interiors.update(camera.position,currentRoom(state));
    life.update(state,interiors.shows("studio"),camera,daylight,t);
    renderer.render(scene,camera);
    frames++;renderSerial++;
    const now=performance.now();
    // An opt-in benchmark listens to completed render submissions, not to
    // an independent RAF loop or React's periodically refreshed HUD counters.
    if(canvas.dataset.measureFrames==="true"){
      canvas.dispatchEvent(new CustomEvent("kanda-rendered-frame",{detail:{
        serial:renderSerial,at:now,mode,pose:[p.x,p.y,p.z,p.yaw,p.pitch,orbit],
        source:{avatarVisible:avatar?.root.visible===true && avatar.root.parent===scene && dynamic.has(avatar.root),
          dressingReady:Boolean(scene.userData.dressingReady),contextLost:renderer.getContext().isContextLost(),
          moving:state.moving,running:state.running,rest:state.rest},
        calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
        geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures
      }}));
    }
    if(now-start>=1500){
      // Keep the perf dataset hidden until async dressing props finish so the
      // benchmark never samples a half-loaded lounge.
      if(scene.userData.dressingReady){
        canvas.dataset.fps=(1000*frames/(now-start)).toFixed(1);
        canvas.dataset.calls=String(renderer.info.render.calls);
        canvas.dataset.triangles=String(renderer.info.render.triangles);
        canvas.dataset.geometries=String(renderer.info.memory.geometries);
        canvas.dataset.textures=String(renderer.info.memory.textures);
      }
      start=now;frames=0;
    }
  }
  function capturePhoto() {
    if(disposed||renderer.getContext().isContextLost())return Promise.resolve(null);
    const visible=marker.visible;
    marker.visible=false;
    try{
      // WebGL clears the drawing buffer. Repaint and snapshot in the same turn.
      renderer.render(scene,camera);
      return new Promise((resolve)=>canvas.toBlob(resolve,"image/png"));
    }finally{marker.visible=visible;}
  }
  return {draw,capturePhoto,dispose(){
    disposed=true;interiors.dispose();life.dispose();home.dispose();shadow.texture.dispose();envTexture.dispose();for(const texture of textures)texture.dispose();observer.disconnect();canvas.removeEventListener("webglcontextlost",onLost);
    canvas.removeEventListener("webglcontextrestored",onRestored);
    if(avatar){scene.remove(avatar.root);avatar.dispose();}
    const geometries=new Set(),materials=new Set([activeMedia,dim,dark,lit,...Object.values(mats)]);
    for(const {detailed,textured} of floorFinishes){materials.add(detailed);materials.add(textured);}
    scene.traverse((obj)=>{if(obj.geometry)geometries.add(obj.geometry);if(obj.material)for(const m of [].concat(obj.material))materials.add(m);derefInstances(obj);});
    for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
    renderer.dispose(); renderer.forceContextLoss();
  }};
}
function derefInstances(obj){if(obj.isInstancedMesh)obj.dispose();}

function batchFurniture(group){ mergeGroupByMaterial(group); }

// Soft contact shadows stay inexpensive on the phone, including the moving feet.
function contactShadows(scene,count){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=96;
  const c=canvas.getContext("2d"),g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,"#110910c4");g.addColorStop(.62,"#140b1660");g.addColorStop(1,"#170e1300");
  c.fillStyle=g;c.fillRect(0,0,96,96);
  // Read as sRGB. As linear data this near-black turned into a purple glow.
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  // Room 03 bakes its own contact light.
  const grounded=PROPS.filter(p=>p.room!=="studio");
  const batch=new THREE.InstancedMesh(plane,material,grounded.length);
  const obj=new THREE.Object3D();
  grounded.forEach(({at,size,turn},i)=>{
    obj.position.set(at[0],.0125,at[1]);obj.rotation.y=turn;
    obj.scale.set(size[0]*1.41+.33,1,size[1]*1.45+.39);obj.updateMatrix();batch.setMatrixAt(i,obj.matrix);
  });
  const actor=new THREE.Mesh(plane,material);
  actor.scale.set(.88,1,.61);scene.add(actor,batch);
  const props=new THREE.InstancedMesh(plane,material,count);
  props.frustumCulled=false;
  scene.add(props);
  function update(room){
    props.count=0;
    for(const {position:[x,y,z],size:[w,h,d]} of room.bodies){
      const surface=groundAt(room.boxes,x,z);
      const gap=y-h/2-surface;
      if(gap<-.02||gap>.55)continue;
      const scale=1.6*Math.max(0,1-gap/.55);
      obj.position.set(x,surface+.011,z);
      obj.rotation.y=0;
      obj.scale.set(w*scale,1,d*scale);
      obj.updateMatrix();
      props.setMatrixAt(props.count++,obj.matrix);
    }
    props.instanceMatrix.needsUpdate=true;
  }
  return {actor,texture,update};
}
