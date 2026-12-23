import {
  BoxGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Fog,
  Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, Scene, Shape, WebGLRenderer,
} from "three";
import {PRACTICE_TRACK} from "../../packages/avante-embedded/src/kanda-practice-drive.js";

// An original harbor yard and fictional Kestrel R1, built without asset loads.
export function mountPracticeScene(canvas){
  const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  const scene=new Scene(),camera=new PerspectiveCamera(58,1,.1,155);
  const materials=[],geometries=[];
  const mat=(color,flat=false)=>{
    const m=flat?new MeshBasicMaterial({color}):new MeshStandardMaterial({color,roughness:.74});
    materials.push(m);return m;
  };
  const geo=(g)=>(geometries.push(g),g);
  const box=geo(new BoxGeometry(1,1,1));
  function block(parent,m,x,y,z,w,h,d){
    const mesh=new Mesh(box,m);
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  scene.background=new Color(0x191e32);scene.fog=new Fog(0x191e32,57,151);
  scene.add(new HemisphereLight(0xb8d6ff,0x6e453a,2.05));
  const sodium=new DirectionalLight(0xffc291,2.1);
  sodium.position.set(-14,13,11);scene.add(sodium);
  const asphalt=mat(0x242936),concrete=mat(0x59596a),warehouse=mat(0x2d354f);
  const steel=mat(0x283041),rubber=mat(0x171922),glass=mat(0x384c67);
  const warm=mat(0xf1bc71,true),paint=mat(0x257b70),yell=mat(0x8c765c);
  const red=mat(0xc23546,true),white=mat(0xc4deff,true),shade=mat(0x151823,true);
  const {minX,maxX,minZ,maxZ}=PRACTICE_TRACK.bounds;
  const length=maxZ-minZ,width=maxX-minX,cx=(maxX+minX)/2,cz=(maxZ+minZ)/2;
  block(scene,asphalt,cx,-.22,cz,width+10,.4,length+10);
  for(const {min,max} of PRACTICE_TRACK.walls){
    const w=max.x-min.x,h=max.y-min.y,d=max.z-min.z,x=(min.x+max.x)/2,z=(min.z+max.z)/2;
    block(scene,concrete,x,(min.y+max.y)/2,z,w,h,d);
    block(scene,yell,x,max.y+.018,z,w*.98,.036,d*.98);
  }
  for(let i=0;i<7;i++)block(scene,warm,0,.006,5-i*12,.13,.025,2.8);
  for(let i=0;i<6;i++){
    const z=-19-i*8.2;
    block(scene,steel,12,3,z,.13,6,.13);
    block(scene,steel,12.8,5.9,z,1.8,.12,.12);
    block(scene,warm,13.6,5.81,z,.5,.12,.27);
    const x=i%2?36:25;
    block(scene,warehouse,x,3.15,z,7.4,6.3,9.4);
    block(scene,steel,x,5.2,z+4.73,6.6,1.2,.11);
    block(scene,warm,x,4.68,z+4.8,4.2,.12,.05);
  }

  const coupe=new Group();scene.add(coupe);
  function body(points,height,depth,material){
    const shape=new Shape();
    points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
    shape.closePath();
    const g=geo(new ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.07,bevelThickness:.055,bevelSegments:1,steps:1}));
    g.rotateX(-Math.PI/2);
    const mesh=new Mesh(g,material);mesh.position.y=height;coupe.add(mesh);
  }
  block(coupe,shade,0,.021,.08,2.08,.02,4.2);
  body([[-.91,-1.9],[-.76,-2.16],[.76,-2.16],[.91,-1.9],[.92,1.7],[.72,2],[-.72,2],[-.92,1.7]],.38,.48,paint);
  body([[-.68,-.95],[.68,-.95],[.72,.83],[.54,1.33],[-.54,1.33],[-.72,.83]],.85,.28,glass);
  block(coupe,paint,0,1.15,.20,1.22,.095,1.15);
  block(coupe,steel,0,.64,2.01,1.64,.17,.19);
  for(const x of [-.61,.61]){
    block(coupe,white,x,.73,-2.125,.42,.105,.16);
    block(coupe,red,x,.8,2,.47,.13,.12);
  }
  const wheel=geo(new CylinderGeometry(.33,.33,.24,10));
  for(const x of [-.91,.91])for(const z of [-1.32,1.31]){
    const mesh=new Mesh(wheel,rubber);mesh.rotation.z=Math.PI/2;mesh.position.set(x,.33,z);coupe.add(mesh);
  }

  let ww=0,hh=0;
  function draw(p){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    if(ww!==w||hh!==h){
      ww=w;hh=h;camera.aspect=w/h;camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,w<600?1.15:1.5));
      renderer.setSize(w,h,false);
    }
    coupe.position.set(p.x,0,p.z);coupe.rotation.y=-p.heading;
    const dx=Math.sin(p.heading),dz=-Math.cos(p.heading);
    camera.position.set(p.x-dx*6.8,3.2,p.z-dz*6.8);
    camera.lookAt(p.x+dx*5,1.1,p.z+dz*5);
    renderer.render(scene,camera);
  }
  return {draw,dispose(){
    for(const g of geometries)g.dispose();
    for(const m of materials)m.dispose();
    renderer.dispose();
    if(!canvas.isConnected)renderer.forceContextLoss();
  }};
}
