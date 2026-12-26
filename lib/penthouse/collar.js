import * as T from "three";
import {SKIN,neckPoint} from "./portrait.js";

// The neck, the crew neck band and the thin chain. Band and chain lie on the
// shirt of the licensed avatar mesh and borrow its bone weights. The neck starts
// with the shirt and ends with the head, so it never leaves the band. Millimetres, model at rest, +Z forward.
export const AXIS_Z=-38;
/** Where the chin of the sculpted head sits. */
export const CHIN=[0,1500,7];
/** Distances down the shirt from the neckline, for each pair in SHIRT. */
export const REACH=[0,6,12,18,30,45,62];
// Neckline height every 15 degrees from the front (0) to the back (180).
const NECKLINE=[1439,1438,1438,1446,1461,1470,1481,1494,1506,1504,1497,1494,1494];
// [radius, height] at each REACH, every 15 degrees from the front, turning
// towards +X. Measured by scripts/lib/neckline.mjs.
const SHIRT=[
  [79,1439,81,1434,84,1428,86,1423,91,1412,97,1398,105,1383],
  [80,1438,83,1433,85,1427,88,1422,93,1411,100,1398,108,1383],
  [84,1438,87,1433,89,1427,92,1422,98,1412,106,1399,115,1384],
  [86,1446,89,1441,92,1436,96,1431,104,1422,112,1410,122,1396],
  [84,1461,88,1457,93,1453,96,1448,105,1440,117,1430,131,1421],
  [90,1470,96,1467,101,1464,106,1461,116,1455,129,1448,144,1439],
  [96,1481,101,1478,107,1476,112,1474,123,1469,137,1464,153,1457],
  [92,1494,98,1491,103,1488,108,1485,119,1479,132,1473,147,1465],
  [75,1506,80,1503,87,1505,92,1501,100,1493,112,1483,125,1473],
  [86,1504,90,1499,93,1494,97,1489,104,1479,112,1467,123,1454],
  [83,1497,85,1492,88,1486,91,1481,97,1470,104,1457,112,1442],
  [78,1494,80,1488,82,1483,85,1478,90,1467,96,1453,102,1437],
  [75,1494,77,1488,80,1483,82,1478,88,1467,94,1453,99,1437],
  [77,1494,79,1488,82,1483,85,1478,90,1467,96,1453,102,1437],
  [82,1497,85,1492,87,1486,90,1481,96,1470,103,1457,111,1442],
  [86,1504,90,1499,93,1494,96,1489,104,1479,112,1467,122,1453],
  [74,1506,80,1504,86,1506,91,1502,100,1495,111,1484,124,1473],
  [91,1494,97,1492,102,1489,107,1486,118,1480,131,1473,146,1465],
  [94,1481,99,1478,105,1476,110,1473,122,1469,135,1463,151,1456],
  [88,1470,94,1467,99,1464,104,1460,115,1456,128,1449,143,1440],
  [83,1461,88,1457,92,1453,96,1449,105,1440,116,1431,129,1420],
  [85,1446,88,1441,91,1436,95,1431,103,1422,112,1410,122,1396],
  [83,1438,86,1433,88,1427,91,1422,98,1412,105,1399,114,1385],
  [79,1438,82,1433,85,1427,87,1422,93,1411,99,1398,107,1383],
];

const TURN=Math.PI*2;
const wrap=a=>((a%TURN)+TURN)%TURN;
export function necklineAt(a){
  const t=wrap(a),k=(t>Math.PI?TURN-t:t)/(Math.PI/12),i=Math.min(11,Math.floor(k)),f=k-i,s=f*f*(3-2*f);
  return NECKLINE[i]+(NECKLINE[i+1]-NECKLINE[i])*s;
}

/** A point on the shirt, `down` millimetres from the neckline and `lift` off the cloth. */
export function shirtPoint(a,down,lift=0){
  const k=wrap(a)/(TURN/24),i=Math.floor(k)%24,f=k-Math.floor(k);
  let j=1;while(j<REACH.length-1&&REACH[j]<down)j++;
  const g=(down-REACH[j-1])/(REACH[j]-REACH[j-1]);
  // A smooth curve through the measured angles, so the hem has no corners.
  const at=(n,axis)=>{
    const [p,q,u,v]=[-1,0,1,2].map(o=>SHIRT[(i+o+24)%24][n*2+axis]);
    return q+.5*f*(u-p+f*(2*p-5*q+4*u-v+f*(3*(q-u)+v-p)));
  };
  const r0=at(j-1,0),y0=at(j-1,1),dr=at(j,0)-r0,dy=at(j,1)-y0,len=Math.hypot(dr,dy);
  return [r0+dr*g-lift*dy/len,y0+dy*g+lift*dr/len];
}
/** The top edge of the band, clear of the neck on every side. */
export const rimAt=a=>[61+9*Math.cos(a),1487-28.5*Math.cos(a)-7.5*Math.cos(2*a)+5*crest(a)];
/** 1 on the crest of each shoulder, where the shirt rises towards the neck. */
const crest=a=>Math.exp(-(((Math.acos(Math.cos(a))-2.06)/.45)**2));
const place=(a,[r,y])=>[r*Math.sin(a)/1000,y/1000,(AXIS_Z+r*Math.cos(a))/1000];

/**
 * One geometry, metres at rest. `anchor` is the shirt point each vertex
 * follows, `lead` how much of it the head carries instead.
 */
export function collarGeometry(){
  const xyz=[],rgb=[],idx=[],anchor=[],lead=[];
  const cloth=new T.Color(0x2c3339),silver=new T.Color(0x9a9d9f),skin=new T.Color(SKIN);
  const push=(point,color,shade,hold,share=0)=>{xyz.push(...point);rgb.push(color.r*shade,color.g*shade,color.b*shade);anchor.push(...hold);lead.push(share);};
  const stitch=(from,columns,rows)=>{
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
      const a=from+i*(rows+1)+j,b=from+((i+1)%columns)*(rows+1)+j;
      idx.push(a,b,b+1,a,b+1,a+1);
    }
  };
  // Outer edge sunk into the cloth, a rounded rib, then a fold down inside the neck.
  const columns=96;
  for(let i=0;i<columns;i++){
    const a=i/columns*TURN,[r,y]=rimAt(a),hold=place(a,shirtPoint(a,6));
    const rib=i%2?.86:1;
    // The source texture has a sliver of skin on the shoulder crest. Cover it.
    const wide=9*crest(a),high=4*crest(a);
    for(const [point,shade] of [
      [shirtPoint(a,10+wide,-2),.6],[shirtPoint(a,8.5+wide,1.8),.9*rib],[shirtPoint(a,4+wide/2,3+high),rib],[shirtPoint(a,0,3.2+high),rib],
      [[r+1.8,y-1.4],rib],[[r,y],1.05],[[r-2.4,y-1.6],.75],[[r-7,y-9],.4],[[r-14,y-26],.2],
    ])push(place(a,point),cloth,shade,hold);
  }
  stitch(0,columns,8);
  // The neck runs from inside the shirt to inside the jaw.
  const neck=xyz.length/3,around=40,rise=14;
  for(let i=0;i<around;i++){
    const a=i/around*TURN,hold=place(a,shirtPoint(a,6));
    for(let j=0;j<=rise;j++){
      const [x,y,z,shade]=neckPoint(a,-106+165*j/rise);
      push([x/1000,(y+CHIN[1])/1000,(z+CHIN[2])/1000],skin,shade,hold,T.MathUtils.smoothstep(y,-20,55));
    }
  }
  stitch(neck,around,rise);
  // A thin chain. It rests on the chest and slips under the band at the shoulders.
  const start=xyz.length/3,links=180,sides=4;
  for(let i=0;i<links;i++){
    const a=i/links*TURN,down=3+53*((1+Math.cos(a))/2)**2,size=i%2?1.15:.75;
    const hold=place(a,shirtPoint(a,down));
    for(let j=0;j<=sides;j++){
      const turn=j/sides*TURN;
      push(place(a,shirtPoint(a,down+size*Math.cos(turn),1.1+size*Math.sin(turn))),silver,(i%2?1:.5)*(.8+.2*Math.sin(turn)),hold);
    }
  }
  stitch(start,links,sides);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
  geometry.setIndex(idx);geometry.computeVertexNormals();
  return {geometry,anchor,lead};
}

// Take a point at rest back through the bones, so the skeleton puts it there.
function unpose(body){
  body.skeleton.update();
  const {bones,boneInverses}=body.skeleton,pose=new T.Matrix4(),part=new T.Matrix4();
  const toBody=body.matrixWorld.clone().invert(),fromBones=body.bindMatrixInverse.clone().invert(),fromBind=body.bindMatrix.clone().invert();
  return (p,bound)=>{
    pose.elements.fill(0);
    for(const [bone,w] of bound){
      part.multiplyMatrices(bones[bone].matrixWorld,boneInverses[bone]);
      for(let e=0;e<16;e++)pose.elements[e]+=part.elements[e]*w;
    }
    return p.applyMatrix4(toBody).applyMatrix4(fromBones).applyMatrix4(pose.invert()).applyMatrix4(fromBind);
  };
}

/** Pull these vertices onto the neckline, just under the band. */
export function hemShirt(body,vertices){
  const rest=unpose(body),{position,skinIndex,skinWeight}=body.geometry.attributes,p=new T.Vector3();
  for(const i of vertices){
    body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld);
    const turn=Math.atan2(p.x,p.z-AXIS_Z/1000);
    p.set(...place(turn,shirtPoint(turn,1,-1)));
    rest(p,[0,1,2,3].map(k=>[skinIndex.getComponent(i,k),skinWeight.getComponent(i,k)]));
    position.setXYZ(i,p.x,p.y,p.z);
  }
}

/**
 * Bind the collar to the shirt. Each vertex takes the averaged bone weights of
 * the cloth around its anchor, and its rest position is taken back through
 * those bones so that the skeleton puts it exactly where it was drawn.
 */
export function mountCollar(body){
  const {geometry,anchor,lead}=collarGeometry();
  const head=body.skeleton.bones.findIndex(bone=>bone.name==="Head");
  const {skinIndex,skinWeight}=body.geometry.attributes,shirt=[],p=new T.Vector3();
  for(const i of new Set(body.geometry.index.array)){
    body.getVertexPosition(i,p).applyMatrix4(body.matrixWorld);
    if(p.y>1.36&&Math.hypot(p.x,p.z-AXIS_Z/1000)<.18)shirt.push([p.x,p.y,p.z,i]);
  }
  const rest=unpose(body),position=geometry.attributes.position;
  const joints=new Uint16Array(position.count*4),weights=new Float32Array(position.count*4),known=new Map();
  for(let v=0;v<position.count;v++){
    const [x,y,z]=anchor.slice(v*3,v*3+3),key=`${x},${y},${z}`;
    let bound=known.get(key);
    if(!bound){
      const sum=new Map();
      for(const [sx,sy,sz,i] of shirt){
        const near=Math.exp(-((sx-x)**2+(sy-y)**2+(sz-z)**2)/.012**2);
        if(near<1e-4)continue;
        for(let k=0;k<4;k++){const bone=skinIndex.getComponent(i,k);sum.set(bone,(sum.get(bone)??0)+near*skinWeight.getComponent(i,k));}
      }
      const top=[...sum].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,4),total=top.reduce((n,[,w])=>n+w,0);
      if(!total)throw new Error("Collar anchor is off the shirt");
      bound=top.map(([bone,w])=>[bone,w/total]);known.set(key,bound);
    }
    if(lead[v]){
      const mix=new Map(bound.map(([bone,w])=>[bone,w*(1-lead[v])]));
      mix.set(head,(mix.get(head)??0)+lead[v]);
      const top=[...mix].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,4),total=top.reduce((n,[,w])=>n+w,0);
      bound=top.map(([bone,w])=>[bone,w/total]);
    }
    bound.forEach(([bone,w],k)=>{joints[v*4+k]=bone;weights[v*4+k]=w;});
    rest(p.fromBufferAttribute(position,v),bound);
    position.setXYZ(v,p.x,p.y,p.z);
  }
  geometry.setAttribute("skinIndex",new T.BufferAttribute(joints,4));
  geometry.setAttribute("skinWeight",new T.BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide}));
  mesh.name="Neck, collar and chain";
  mesh.position.copy(body.position);mesh.quaternion.copy(body.quaternion);mesh.scale.copy(body.scale);
  body.parent.add(mesh);mesh.updateMatrixWorld(true);
  mesh.bind(body.skeleton,body.bindMatrix);
  mesh.frustumCulled=false;
  return mesh;
}
