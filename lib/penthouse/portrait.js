// Hand-built in millimetres. Chin at the origin, forward +Z. No portrait
// textures, external models, face services or network requests.
import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

const {sin,cos,abs,sqrt,exp,PI}=Math;
const bell=(x,w)=>exp(-(x*x)/(w*w));
const clamp=x=>Math.min(1,Math.max(0,x));
// Height, half-width at the temples/jaw, front and back silhouette.
const sections=[
  [0,6,72,64],[5,28,81,29],[14,45,84,4],[26,57,84,-19],
  [42,66,86,-43],[64,72,87,-73],[82,75,89,-92],[102,77,87,-101],
  [120,76,90,-104],[146,77,89,-100],[165,76,85,-93],
  [185,70,77,-83],[206,56,58,-66],[221,34,33,-47],[229,1,-4,-7],
];
function shape(y){
  const j=Math.max(1,sections.findIndex(a=>a[0]>=y));
  const a=sections[j-1],b=sections[j],k=(y-a[0])/(b[0]-a[0]);
  return [1,2,3].map(i=>{
    const prev=sections[Math.max(0,j-2)][i],next=sections[Math.min(sections.length-1,j+1)][i];
    return a[i]+.5*k*((b[i]-prev)+k*((2*prev-5*a[i]+4*b[i]-next)+k*(3*(a[i]-b[i])+next-prev)));
  });
}
const lipLine=x=>44.1-2.1*(x/26)**2+.42*bell(x,6)+.028*x;
const eyeLine=x=>104+(abs(x)-31)*.069;
function relief(x,y){
  const a=abs(x);
  const g=(u,v,w,h)=>bell(a-u,w)*bell(y-v,h);
  return 3.7*g(38,80,25,19)-3.7*g(31,105,18,10)+3.2*g(29,119,22,8)
    + 8.8*g(0,92,11,26)+13*g(0,73,14,13)+9*g(12.8,70,7.8,7.6)
    - 2.5*g(16,60,4,9)+3.2*g(0,59,12,10)-1.1*g(0,55,3.4,6)
    + 4*g(0,45,24,11)-2.1*g(24,41,4.5,4)-3*g(0,29,17,5)
    + 2.8*g(0,15,19,8);
}
function depth(x,y){
  const [w,f,b]=shape(y),u=clamp(abs(x)/w);
  return (f+b)*.5+(f-b)*.5*sqrt(1-u*u)+relief(x,y);
}

function grid(n,m,point){
  const xyz=[],colors=[],idx=[];
  for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
    const [x,y,z,color]=point(j/n,i/m);
    xyz.push(x,y,z);colors.push(color.r,color.g,color.b);
    if(i&&j){
      const k=i*(n+1)+j;
      idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geo.setIndex(idx);geo.computeVertexNormals();return geo;
}

// The neck is not part of the head. It bends from the shirt up to the head,
// so collar.js skins it. Millimetres from the chin, like the head itself.
export const SKIN=0xcb9272;
export function neckPoint(a,y){
  const v=clamp((y+72)/131);
  return [(54-5*v+4*bell(v-.22,.23))*sin(a),y,-42+v*24+cos(a)*(56-v*5),.62+.22*v-.18*bell(v-.59,.16)];
}

export function sculptPortrait(compact=false, retro=false){
  // Sample the same surfaces more sparsely outside the close-up camera.
  const density=compact?.28:retro?.52:1;
  const patch=density===1?grid:(n,m,point)=>grid(Math.max(4,Math.round(n*density)),Math.max(3,Math.round(m*density)),point);
  const head=new T.Group();head.name="Skyhouse portrait";head.userData.profile=retro?"retro":"original";head.scale.setScalar(.001);
  const skin=new T.Color(SKIN),rose=new T.Color(0xc66f58),shade=new T.Color(0x6c362a);
  const layers=new Map();
  function add(geometry,material){
    if(!layers.has(material))layers.set(material,[]);
    layers.get(material).push(geometry);
  }
  const surface=(roughness,metalness=0)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide});
  const face=surface(.7),eye=surface(retro?.42:.25),hair=surface(retro?.82:.68),metal=surface(.27,.45);
  function oval(x,y,z,w,h,d,tint,mat=face){
    const color=new T.Color(tint);
    add(patch(18,10,(u,v)=>{
      const q=(v-.5)*PI,a=u*PI*2;
      return [x+w*cos(q)*sin(a),y+h*sin(q),z+d*cos(q)*cos(a),color];
    }),mat);
  }
  function sweep(path,radius,tint,mat=hair,n=16,flat=1){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    const frames=curve.computeFrenetFrames(n,false);
    const color=new T.Color(tint);
    add(patch(6,n,(u,v)=>{
      const i=Math.round(v*n),a=u*2*PI,r=radius(v);
      const pos=curve.getPointAt(v);
      pos.addScaledVector(frames.normals[i],cos(a)*r);
      pos.addScaledVector(frames.binormals[i],sin(a)*r*flat);
      const strand=mat===hair && !compact && !retro ? color.clone().multiplyScalar(1+.22*sin(3*a+v*4)) : color;
      return [...pos.toArray(),strand];
    }),mat);
  }
  add(patch(136,124,(u,v)=>{
    const y=229*v,[w,f,b]=shape(y);
    const a=(u-.5)*2*PI,x=w*sin(a),z=(f+b)*.5+(f-b)*.5*cos(a);
    const color=skin.clone().multiplyScalar(1+(retro?.012:.032)*sin(91*x+161*y));
    if(cos(a)<0)return [x,y,z,color.multiplyScalar(.87)];
    const cheek=bell(abs(x)-40,19)*bell(y-82,16);
    const orbit=bell(abs(x)-31,21)*bell(y-108,12);
    const beard=bell(x,40)*bell(y-31,20);
    color.lerp(rose,.48*cheek+.23*bell(x,14)*bell(y-72,10));
    const underEye=bell(abs(x)-32,15)*bell(y-96,3.4);
    const fold=bell(abs(x)-(18+.34*(69-y)),3.6)*bell(y-55,11);
    color.lerp(shade,.37*orbit+.17*beard+.18*bell(x,17)*bell(y-62,4)+.11*underEye+.08*fold);
    color.lerp(rose,.22*bell(abs(x)-34,26)*bell(y-79,12));
    color.multiplyScalar(1-.13*clamp((y-130)/37));
    return [x,y,z+relief(x,y)*clamp(cos(a)*4),color];
  }),face);
  for(const sign of [-1,1]){
    oval(sign*76,89,-6,13,24,12,0xb97558);
    oval(sign*80,91,2,6,15,6,0x894333);
    // Inner cartilage splits into antihelix, tragus and the softer lobe.
    sweep([[80,80,7],[83,91,8],[82,100,8],[79,103,7]].map(([x,y,z])=>[x*sign,y,z]),
      (u)=>1.25+1.15*sin(PI*u),0xb7785b,face,12,.8);
    oval(sign*77.2,85.2,8.25,2.6,4.4,1.6,0xbe7d60);
    oval(sign*80,69.7,1.2,4.2,5.5,4,0xc08063);
    sweep([[74,104,6],[82,110,6],[88,101,6],[84,81,6],[78,72,5]].map(([x,y,z])=>[x*sign,y,z]),()=>2.4,0xc18263,face);
    oval(sign*11.6,66.1,depth(11.6,66.1)-.5,4,1.65,1.08,0x4d241e);
    // Curved palpebral opening. The iris is clipped by the eyelids.
    function eyePoint(u,v){
      const x=sign*(16.6+29*u),arc=sin(PI*u)**.84;
      const y=eyeLine(x)+arc*(v*9.8-4.4);
      const z=depth(x,y)+.65+3.6*arc*(1-.37*(2*v-1)**2);
      return [x,y,z];
    }
    add(patch(46,18,(u,v)=>{
      const [x,y,z]=eyePoint(u,v),ix=abs(x)-31,iy=y-104.8;
      const r=Math.hypot(ix,iy),theta=Math.atan2(iy,ix);
      const tint=new T.Color(0xddd4c8).lerp(rose,.14*(1-sin(PI*u)));
      const iris=new T.Color(0x251c18).lerp(new T.Color(0x74492d),
        bell(r-4.05,1.53)*(.55+.2*sin(theta*23)+.15*sin(theta*39+r*2.1)));
      iris.lerp(new T.Color(0x100e11),1-T.MathUtils.smoothstep(r,2.47,2.91));
      tint.lerp(iris,1-T.MathUtils.smoothstep(r,5.85,6.28));
      tint.multiplyScalar(.58+.39*sin(PI*v));
      return [x,y,z,tint];
    }),eye);
    const [ex,ey,ez]=eyePoint(sign===1?.43:.57,.67);
    oval(ex,ey,ez+.67,1.02,.93,.64,0xfff7dc,eye);
    for(const top of [false,true]){
      const line=Array.from({length:11},(_,i)=>eyePoint(i/10,Number(top)));
      sweep(line,u=>.13+sin(u*PI)*(top?.76:.43),top?0x54332d:0xb77962,face);
      if(top)sweep(line.map(([x,y])=>[x,y+3.6,depth(x,y+3.6)+.34]),u=>sin(PI*u)*.66,0x8a503c,face);
    }
    // A soft lower lid meets the cheek around the eye opening.
    add(patch(30,4,(u,v)=>{
      const [x,y,z]=eyePoint(u,0);
      const h=y-4.3*v*sin(PI*u);
      const rim=skin.clone().lerp(rose,.42*(1-v)).multiplyScalar(.82+.18*v);
      return [x,h,z+(depth(x,h)-z)*v+.32*sin(PI*v),rim];
    }),face);
    const brow=[[13,121],[23,124],[33,125],[43,124],[54,120]];
    for(let j=0;j<8;j++){
      sweep(brow.map(([x,y],i)=>{
        const h=y+(j-4)*.87*sin(.57*i+.48);
        return [sign*x,h,depth(x,h)+1.12];
      }),u=>.18+.73*(1-u**4),j%3?0x2b1d1a:0x492e24);
    }
  }
  for(const up of [true,false]){
    add(patch(54,10,(u,v)=>{
      const x=(u-.5)*51,a=sin(PI*u)**.94;
      const y=lipLine(x)+v*a*(up?5.4-1.1*bell(x,4.2):-7.1);
      const color=new T.Color(up?0x9e6055:0xc57b69).lerp(shade,.5*(1-v)**4);
      return [x,y,depth(x,y)+.4+a*(3.0*(1-v)+2.15*sin(v*PI)),color];
    }),face);
  }
  sweep(Array.from({length:15},(_,i)=>{const x=i*3.6-25.2,y=lipLine(x);return [x,y,depth(x,y)+.47+3.12*sin(i*PI/14)**.94];}),u=>.34*sin(PI*u),0x663831,face);
  for(const [x,y,r] of [[-46,83,.92],[-35,85,.78],[18,38,.73],[-5,20,.6]]){
    oval(x,y,depth(x,y)+.26,r,r,.51,0x69402b);
  }
  // A closed ellipse, with matching normals around the wire and the ring.
  // Keep the original tilt, centre and triangle counts at each distance.
  const radius=Math.hypot(4.2,2);
  const hoop=new T.TorusGeometry(radius,.93,compact||retro?4:6,compact?4:retro?8:16);
  hoop.scale(1,5.4/radius,1).rotateY(-Math.atan2(2,4.2)).translate(-13,68,depth(-13,68));
  hoop.deleteAttribute("uv");
  const silver=new T.Color(0xe4e5df);
  const colors=new Float32Array(hoop.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)silver.toArray(colors,i);
  hoop.setAttribute("color",new T.BufferAttribute(colors,3));
  add(hoop,metal);
  // Cropped temples and nape, with longer, uneven curls over the eyebrows.
  // The sparse chase head needs the closed backing as much as the retro one.
  const backed=retro||compact;
  add((backed?grid:patch)(backed?(compact?48:64):72,backed?(compact?18:24):22,(u,v)=>{
    const a=(u-.5)*PI*2;
    const bottom=115+48*cos(a)-21*sin(a)**2+4*sin(17*a);
    if(backed){
      // A continuous, low-density backing sits outside the scalp at its actual
      // height. The clumps supply shape, not coverage, including at the nape.
      const base=115+48*cos(a)-21*sin(a)**2+3*sin(17*a)*clamp(cos(a))-8*clamp(-cos(a));
      const y=base+(236-base)*v, [w,f,b]=shape(Math.min(y,229));
      const taper=1-T.MathUtils.smoothstep(y,229,236);
      // Grade the short cut from close stubble into the longer swept locks.
      // Keep a small shell even at the seam so the scalp never pokes through.
      const crop=retro ? 1-T.MathUtils.smoothstep(y,72,123) : 0;
      const lift=(retro?8.5+1.5*sin(PI*v)-6.2*crop:4.5+5*T.MathUtils.smoothstep(y,180,215))*taper;
      const tint=new T.Color(0x211c1c).multiplyScalar(1+.08*sin(19*a)*sin(13*v));
      if(crop)tint.lerp(skin,.17*crop*crop);
      return [((u===0||u===1)?0:(w+lift)*sin(a)*taper),y,(f+b)*.5+((f-b)*.5+lift)*cos(a)*taper,tint];
    }
    const y=bottom+(229-bottom)*v,[w,f,b]=shape(y);
    return [(w+3)*sin(a),y+6*v,(f+b)*.5+((f-b)*.5+3)*cos(a),new T.Color(0x211c1c).multiplyScalar(1+.2*sin(117*a)*sin(193*v))];
  }),hair);
  for(let i=0;i<52;i+=retro?2:1){
    const a=1.08+4.12*i/51;
    const path=[];
    for(let j=0;j<6;j++){
      const loose=retro?sin(i*2.3)*9+sin(i*5.1)*5:0, h=216-j*(87-22*cos(a)+5*sin(i)+loose)/5;
      const [w,f,b]=shape(h),angle=a+.025*sin(j+i)+.034*j+(retro?.085*sin(j*1.5+i*1.9)*Math.min(1,j/2):0);
      // Follow the closed scalp with a shallow ridge, tapering at the neck.
      const lift=retro ? (compact?11:9)+4.2*sin(i*1.7)+3.4*sin(PI*j/5)+2.2*sin(j*2.2+i) : 4;
      path.push([(w+lift)*sin(angle),h+3,(f+b)*.5+((f-b)*.5+lift)*cos(angle)]);
    }
    sweep(path,u=>1+(retro?8+3*sin(i*3.7):6)*sin(PI*u)**(retro?.8:1),retro && i%6===0?0x302622:i%3?0x181519:0x221e20,hair,10,.61);
  }
  for(let i=0;i<62;i++){
    if(retro&&i%21%2===1)continue;
    const k=(i%21)/20, x=(k-.5)*145,j=Math.floor(i/21);
    const d=abs(x)*.5+4*j+4*sin(i*29);
    const end=(retro?130:117)+23*abs(k-.42)+8*sin(14*k+j)+j*10+sin(3*i)*6;
    const shift=18*sin(9*k+j)+4*sin(i*17);
    // The outer locks curl into the temple instead of projecting past it.
    const temple=clamp((abs(x)-47)/24);
    const tip=(x-(retro?5:12)-shift*.57)*(1-temple)+x*.94*temple;
    const wave=retro?7*sin(11*k+j):0;
    const path=[[x*.64,223-abs(x)*.32,-43],[x*.9,231-abs(x)*.31+4*sin(9*i),25],
      [x,208-abs(x)*.25,81-d],[x+shift*.7+wave,165+6*cos(i),99-d],
      [x+shift*.21-wave,end+8,105-d-5*temple],[tip,end-5*temple,98-d-9*temple]];
    sweep(path,u=>(retro?(j===0?8:7)+1.8*sin(i*2.7):(j===0?8.4:7))*sin(PI*(.12+.88*u))**.73+.14,i%3?0x151417:0x211c1a,hair,20,.59);
    if(!compact&&!retro&&j===0)for(let m=0;m<3;m++){
      const fly=path.map(([a,b,c],q)=>[a+sin(q+i)*2+(m-1)*3,b+2+m,c+4+sin(q)*2]);
      sweep(fly,u=>.09+.49*sin(PI*u),m===0?0x302629:0x191516,hair,15);
    }
  }
  for(const [mat,parts] of layers){
    const mesh=new T.Mesh(mergeGeometries(parts),mat);
    mesh.name=mat===eye?"Eye and iris":mat===hair?"Hair":mat===metal?"Jewelry":"Skin and collar";
    head.add(mesh);
  }
  return head;
}
