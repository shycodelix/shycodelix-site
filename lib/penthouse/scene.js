import * as THREE from "three";
import { AVATAR, PENTHOUSE, PROPS, ROOMS } from "./layout.js";
import { buildFurnishing } from "./furnishings.js";
import { mountAvatar } from "./avatar.js";

const { halfWidth: W, halfDepth: D, height: H } = PENTHOUSE;
const palette = {
  stone:0x746d65, plaster:0xaaa19b, ceiling:0x5e5852, warm:0x704b31, metal:0x876645,
  pane:0x8bb2b9, black:0x211c1d, brass:0x99663e, rail:0x243039,
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

export function mountPenthouseScene(canvas, state, {onAvatar=()=>{},onContextLost=()=>{}} = {}) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:"high-performance"});
  renderer.setClearColor(0x171621);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.17;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x351f3f);
  scene.fog=new THREE.FogExp2(0x3a274a,0.022);
  const camera=new THREE.PerspectiveCamera(64,1,0.07,100);
  const mat = (color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:0.82,...extra});
  const mats=Object.fromEntries(Object.entries(palette).map(([name,color])=>[name,mat(color)]));
  const cube=new THREE.BoxGeometry(1,1,1);
  const add=(parent,geometry,material,x,y,z)=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  };
  function block(parent,x,y,z,w,h,d,material) {
    const mesh=add(parent,cube,material,x,y,z);mesh.scale.set(w,h,d);return mesh;
  }
  const lit = new THREE.MeshBasicMaterial({color:0xf9c988});
  const dim = mat(0x201d25,{emissive:0x402634,emissiveIntensity:0.22});
  const glass = mat(0x91a8b7,{transparent:true,opacity:0.16,depthWrite:false,roughness:0.2,metalness:0.1});
  const activeMedia = new THREE.MeshBasicMaterial({color:0xcc7a58});
  const panelGold = mat(0xb68854,{metalness:0.46,roughness:0.58});
  for(const {bounds:[x0,x1,z0,z1],floor} of ROOMS){
    const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2;
    block(scene,x,-0.10,z,w,0.17,d,mat(floor));
    const gr=mat(0x553e30,{roughness:1});
    for(let i=0;i<w;i+=0.86) block(scene,x0+i,-0.014,z,0.008,0.007,d,gr);
  }
  block(scene,0,H+0.07,0,W*2,0.14,D*2,mats.ceiling);
  for(const b of state.walls) {
    if(b.name==="wall-north"||b.name==="wall-west")continue;
    const [x,y,z]=b.min.map((n,i)=>(n+b.max[i])/2);
    const [w,h,d]=b.max.map((n,i)=>n-b.min[i]);
    block(scene,x,y,z,w,h,d,mats.plaster);
    block(scene,x,0.12,z,w+0.025,0.22,d+0.025,mats.warm);
    block(scene,x,H-0.13,z,w+0.026,0.12,d+0.026,mats.black);
  }
  function facade(x,z,width,yaw) {
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=yaw;scene.add(group);
    block(group,0,0.17,0,width,0.34,0.20,mats.black);
    block(group,0,H-0.18,0,width,0.36,0.22,mats.black);
    block(group,0,1.37,0,width,0.055,0.15,panelGold);
    block(group,0,H/2,0,width,H-0.62,0.024,glass);
    for(let i=0;i<=Math.ceil(width/1.8);i++){
      const px=width*(-0.5+i/Math.ceil(width/1.8));
      block(group,px,H/2,0,0.09,H,0.16,mats.rail);
    }
  }
  facade(0,-D-0.035,W*2,0);
  facade(-W-0.035,0,D*2,Math.PI/2);
  const sea = mat(0x263557,{metalness:0.5,roughness:0.42});
  block(scene,0,-4.9,-24,100,0.18,85,sea);
  const skylineMat=mat(0x32344b,{roughness:0.98});
  const towers=new THREE.InstancedMesh(cube,skylineMat,43);
  const windows=new THREE.InstancedMesh(cube,new THREE.MeshBasicMaterial({color:0xffffff}),465);
  const ghost=new THREE.Object3D();
  const tint=[new THREE.Color(0xfbd29b),new THREE.Color(0xee7f86),new THREE.Color(0xa3bfd7)];
  let wi=0;
  const rand=(i)=>{const a=Math.sin(i*412.52+7.137)*19263.85;return a-Math.floor(a);};
  for(let i=0;i<43;i++){
    const left=i>=28;
    const x=left?-13-rand(i+53)*25:(i%14)*4.6-36+rand(i+14)*2;
    const z=left?8-(i-28)*2.7-rand(i+1)*4:-15-rand(i+22)*25-(i>=14?10:0);
    const w=0.78+rand(i+44)*2.5,h=1.7+rand(i+38)*8.5,d=1.0+rand(i+13)*1.85;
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
  }
  windows.count=wi;
  scene.add(towers,windows);
  const moon=add(scene,new THREE.SphereGeometry(0.94,22,12),new THREE.MeshBasicMaterial({color:0xfcb896}),-12,8.45,-46);
  for(const d of state.doors){
    const pivot=new THREE.Group();pivot.position.set(d.x,0,d.z-d.width/2);scene.add(pivot);d.visual=pivot;
    block(pivot,0,1.13,d.width/2,0.09,2.23,d.width-0.04,mats.warm);
    block(pivot,-0.065,1.02,d.width-0.18,0.09,0.045,0.19,panelGold);
    block(scene,d.x,2.31,d.z,0.29,0.13,d.width+0.15,panelGold);
  }
  const furniture=new Map();
  for(const p of PROPS){
    const [w,d,h]=p.size;
    const mesh=buildFurnishing(THREE,p.kind,[w,d],h);
    mesh.position.set(p.at[0],0,p.at[1]);mesh.rotation.y=p.turn;scene.add(mesh);furniture.set(p.id,mesh);
  }
  const rug=mat(0x315451,{roughness:1});
  block(scene,-4.6,-0.011,-3.65,5.42,0.03,4.18,rug);
  block(scene,6.08,-0.014,5.1,4.64,0.025,4.4,mat(0x512c29));
  // Sealed elevator and a real moving surface to show the room is interior-only.
  block(scene,-6.63,1.18,7.83,2.42,2.36,0.14,mats.rail);
  block(scene,-6.63,1.18,7.75,0.026,2.35,0.025,panelGold);
  block(scene,-5.21,1.32,7.72,0.14,0.36,0.045,mats.black);
  block(scene,-5.21,1.37,7.695,0.044,0.04,0.011,lit);
  for(const [x,z] of [[-3.5,-4.1],[-4.8,2.1],[6.2,-5.0],[6.3,0.0],[6.3,5.1],[-3.85,6.4]]){
    block(scene,x,H-0.08,z,2.1,0.052,0.10,lit);block(scene,x,H-0.038,z,2.3,0.06,0.20,mats.black);
  }
  const sky = new THREE.HemisphereLight(0xe3c3fa,0x7b6d5b,1.62);
  const key = new THREE.DirectionalLight(0xffdab8,2.35);key.position.set(-5,8,-9);
  const loungeLight=new THREE.PointLight(0xffaf67,39,12,1.78);loungeLight.position.set(-4.3,2.7,-3.1);
  const studioLight=new THREE.PointLight(0x86c5ff,26,8,1.75);studioLight.position.set(6.1,2.2,4.5);
  const bedside=new THREE.PointLight(0xffa456,15,6,1.9);bedside.position.set(4.08,1.52,-7.3);bedside.visible=false;
  scene.add(sky,key,loungeLight,studioLight,bedside);
  const tv = block(scene,-4.15,1.41,-6.907,1.91,0.82,0.024,dim);
  const tvLight = new THREE.PointLight(0xf27161,8,4,1.7);tvLight.position.set(-4.15,1.45,-6.70);tvLight.visible=false;scene.add(tvLight);
  const onAir = block(scene,6.18,1.79,5.872,0.49,0.15,0.025,dim);
  const studioScreen=block(scene,6.78,1.29,5.873,0.55,0.35,0.02,dim);
  const radioLed = block(scene,-7.74,1.035,-1.41,0.035,0.035,0.035,dim);
  const mug = add(scene,new THREE.CylinderGeometry(0.07,0.062,0.12,14),mat(0xf3d8a4),-4.57,1.11,2.02); mug.visible=false;
  const steam=new THREE.Group();steam.position.set(-4.57,1.25,2.02); scene.add(steam);
  const steamMat=new THREE.MeshBasicMaterial({color:0xf7e8e5,transparent:true,opacity:0.34,depthWrite:false});
  for(let i=0;i<4;i++) add(steam,new THREE.SphereGeometry(0.036+i*0.009,6,5),steamMat,(i-1.5)*0.03,i*0.096,0);
  const sprayGeo=new THREE.BufferGeometry();
  const vec=[];for(let i=0;i<85;i++)vec.push((rand(i+22)-0.5)*0.52,-rand(i)*1.75,(rand(i+64)-0.5)*0.47);
  sprayGeo.setAttribute("position",new THREE.Float32BufferAttribute(vec,3));
  const spray=new THREE.Points(sprayGeo,new THREE.PointsMaterial({color:0xacd9e8,size:0.032,transparent:true,opacity:0.82}));
  spray.position.set(8.15,2.25,-1.42);scene.add(spray);
  const wardrobe=new THREE.Group();wardrobe.position.set(8.02,0,-5.03);scene.add(wardrobe);
  block(wardrobe,-0.036,1.17,0.44,0.07,2.12,0.84,mats.warm);
  block(wardrobe,-0.082,1.18,0.75,0.035,0.19,0.035,panelGold);
  const ball=add(scene,new THREE.SphereGeometry(0.15,22,16),mat(0xac6041),-3.25,0.15,-2.35);
  const marker=new THREE.Group();const ring=add(marker,new THREE.RingGeometry(0.20,0.225,32),new THREE.MeshBasicMaterial({color:0xffcf9d,side:THREE.DoubleSide}),0,0.024,0);ring.rotation.x=-Math.PI/2;
  scene.add(marker);
  let avatar=null,disposed=false;
  mountAvatar(THREE,AVATAR.url,AVATAR.height).then((asset)=>{
    if(disposed){asset.dispose();return;}
    avatar=asset;scene.add(avatar.root);onAvatar("ready");
  }).catch(()=>{if(!disposed)onAvatar("unavailable");});
  const target = new THREE.Vector3(),desired=new THREE.Vector3(),ray=new THREE.Ray(),hit=new THREE.Vector3();
  const cameraBoxes=state.room.boxes.map((b)=>[b,new THREE.Box3(new THREE.Vector3(...b.min),new THREE.Vector3(...b.max))]);
  const ratio=Math.min(1.45,typeof window==="undefined"?1:window.devicePixelRatio||1);
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  const onLost=(event)=>{event.preventDefault();onContextLost();};
  canvas.addEventListener("webglcontextlost",onLost);
  let daylight=0,wardrobePose=0;
  const sunset=new THREE.Color(0x351f3f),sunrise=new THREE.Color(0xbc796f);
  const mist=new THREE.Color(0x3a274a),morning=new THREE.Color(0xce8d75);
  function draw(dt, mode, interactable) {
    const {flags,room}=state, p=room.player,t=room.elapsed;
    daylight+=((flags.lights?1:0)-daylight)*Math.min(1,dt*3);
    scene.background.copy(sunset).lerp(sunrise,daylight);scene.fog.color.copy(mist).lerp(morning,daylight);
    key.intensity=2.05+daylight*1.75; moon.visible=daylight<0.5;
    loungeLight.intensity=40-daylight*21;bedside.visible=flags.bedLamp;
    tv.material=flags.tv?activeMedia:dim;tvLight.visible=flags.tv;
    if(flags.tv){activeMedia.color.setHSL(0.56+Math.sin(t*0.7)*0.05,0.57,0.58);}
    const studioMat=flags.onAir?lit:dim;onAir.material=studioMat;studioScreen.material=studioMat;
    radioLed.material=flags.radio?lit:dim;mug.visible=flags.coffee;steam.visible=flags.coffee;
    if(flags.coffee){steam.position.y=1.24+(t%0.9)*0.17;steamMat.opacity=0.31*(1-(t%0.9)/1.05);}
    spray.visible=flags.shower;if(flags.shower)spray.position.y=2.18-(t%0.16)*1.9;
    wardrobePose+=((flags.wardrobe?-1.12:0)-wardrobePose)*Math.min(1,dt*8);wardrobe.rotation.y=wardrobePose;
    for(const d of state.doors)d.visual.rotation.y=d.angle;
    const b=room.bodies[0];
    ball.position.set(...b.position);ball.rotation.x+=b.velocity[2]*dt*5;ball.rotation.z-=b.velocity[0]*dt*5;
    marker.visible=!!interactable;
    if(interactable)marker.position.set(interactable.at[0],0,interactable.at[1]);
    const fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw);
    avatar?.update({x:p.x,y:p.y,z:p.z,yaw:p.yaw,moving:state.moving,running:state.running,visible:mode!=="first"},dt);
    if(mode==="first"){
      camera.position.set(p.x,p.y+p.eye+(p.bob||0),p.z);camera.rotation.order="YXZ";
      camera.rotation.set(clamp(p.pitch,-0.94,0.92),-p.yaw,0);
    }else{
      const portrait=mode==="portrait";
      target.set(p.x+(portrait?0:fx*0.35),p.y+(portrait?1.34:1.26),p.z+(portrait?0:fz*0.35));
      desired.set(p.x+fx*(portrait?2.30:-3.65),p.y+(portrait?1.63:2.62+p.pitch*0.9),p.z+fz*(portrait?2.30:-3.65));
      ray.origin.copy(target);ray.direction.subVectors(desired,target).normalize();
      let length=desired.distanceTo(target);
      for(const [blocker,bounds] of cameraBoxes){
        if(!blocker.solid || bounds.containsPoint(target))continue;
        if(ray.intersectBox(bounds,hit))length=Math.min(length,hit.distanceTo(target)-0.13);
      }
      camera.position.copy(ray.at(Math.max(0.5,length),desired));camera.lookAt(target);
      if(length<1.04&&avatar)avatar.root.visible=false;
    }
    renderer.render(scene,camera);
  }
  return {draw,dispose(){
    disposed=true;observer.disconnect();canvas.removeEventListener("webglcontextlost",onLost);
    if(avatar){scene.remove(avatar.root);avatar.dispose();}
    const geometries=new Set(),materials=new Set([activeMedia,dim,lit,...Object.values(mats)]);
    scene.traverse((obj)=>{if(obj.geometry)geometries.add(obj.geometry);if(obj.material)for(const m of [].concat(obj.material))materials.add(m);derefInstances(obj);});
    for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
    renderer.dispose(); renderer.forceContextLoss();
  }};
}
function derefInstances(obj){if(obj.isInstancedMesh)obj.dispose();}
