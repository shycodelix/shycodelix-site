import{$ as e,In as t,Jn as n,Nt as r,Ot as i,S as a,Tt as o,Vn as s,Y as c,Yn as l,a as u,b as d,f,ht as p,k as m,kn as h,lt as g,o as _,p as v,s as y,u as ee,ut as te,xn as ne,y as b}from"./three.core-BQbykuMo.js";import{a as x,r as re}from"./index-2Ndkexn_.js";var S=new g,C=new g,w=new l,T=new l,E=new l,D=new l,O=new n,k=new n,A=new n;function j(e,t,n){if(!e?.face)return;let{geometry:r,matrixWorld:i}=e.object,{position:a,uv:o}=r.attributes,s=e.face;S.multiplyMatrices(t.matrixWorldInverse,i),e.instanceId!==void 0&&(e.object.getMatrixAt(e.instanceId,C),S.multiply(C)),w.copy(e.point).applyMatrix4(t.matrixWorldInverse);let c=-w.z;if(c<=0)return;let l=n*t.projectionMatrix.elements[5]/(2*c),u={u:0,v:0,area:0,pixelsPerMetre:l};if(!o)return u;T.fromBufferAttribute(a,s.a).applyMatrix4(S),E.fromBufferAttribute(a,s.b).applyMatrix4(S).sub(T),D.fromBufferAttribute(a,s.c).applyMatrix4(S).sub(T),O.fromBufferAttribute(o,s.a),k.fromBufferAttribute(o,s.b).sub(O),A.fromBufferAttribute(o,s.c).sub(O);let d=k.cross(A);if(Math.abs(d)<1e-12)return u;let f=E.x+w.x*E.z/c,p=E.y+w.y*E.z/c,m=D.x+w.x*D.z/c,h=D.y+w.y*D.z/c,g=l/Math.abs(d);return{u:g*Math.hypot(f*A.y-m*k.y,p*A.y-h*k.y),v:g*Math.hypot(m*k.x-f*A.x,h*k.x-p*A.x),area:l*l*Math.abs((f*h-p*m)/d),pixelsPerMetre:l}}var M=new WeakMap;function N(e,t,n){t&&(M.has(e)||M.set(e,[]),M.get(e).push({texture:t,...n}))}function ie(e){return[...[...new Set(Object.values(e).filter(e=>e?.isTexture))].map(e=>({texture:e})),...M.get(e)??[]]}function ae(e,{texture:t,metres:n,repeat:r},i){let{width:a,height:o}=t.image,s=Math.max(a,o),c=Math.abs(r?.[0]??t.repeat.x),l=Math.abs(r?.[1]??t.repeat.y),u=n?e.pixelsPerMetre*n:e.u/c,d=n?e.pixelsPerMetre*n:e.v/l,f=Math.max(u*s/a,d*s/o);if(!f)return 0;let p=(n?u*d:e.area/(c*l))*s*s/(a*o*f),m=Math.min(f,p*Math.max(1,t.anisotropy));if(i===`book-spines`)return m;let h=i===`quilt-needlework`?.52:.32;return Math.min(m,e.pixelsPerMetre*h)}function P(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new y,l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let e in d.morphAttributes){if(!i.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;o[e]===void 0&&(o[e]=[]),o[e].push(d.morphAttributes[e])}if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=F(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t===0)break;c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=F(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}return c}function F(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new _(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}var I=new l;function L(e,t,n,r,i,a){let o=2*Math.PI*i/4,s=Math.max(a-2*i,0),c=Math.PI/4;I.copy(t),I[r]=0,I.normalize();let l=.5*o/(o+s),u=1-I.angleTo(e)/c;return Math.sign(I[n])===1?u*l:s/(o+s)+l+l*(1-u)}var R=class extends u{constructor(e=1,t=1,n=1,r=2,i=.1){if(r=r*2+1,i=Math.min(e/2,t/2,n/2,i),super(1,1,1,r,r,r),r===1)return;let a=this.toNonIndexed();this.index=null,this.attributes.position=a.attributes.position,this.attributes.normal=a.attributes.normal,this.attributes.uv=a.attributes.uv;let o=new l,s=new l,c=new l(e,t,n).divideScalar(2).subScalar(i),u=this.attributes.position.array,d=this.attributes.normal.array,f=this.attributes.uv.array,p=u.length/6,m=new l,h=.5/r;for(let r=0,a=0;r<u.length;r+=3,a+=2)switch(o.fromArray(u,r),s.copy(o),s.x-=Math.sign(s.x)*h,s.y-=Math.sign(s.y)*h,s.z-=Math.sign(s.z)*h,s.normalize(),u[r+0]=c.x*Math.sign(o.x)+s.x*i,u[r+1]=c.y*Math.sign(o.y)+s.y*i,u[r+2]=c.z*Math.sign(o.z)+s.z*i,d[r+0]=s.x,d[r+1]=s.y,d[r+2]=s.z,Math.floor(r/p)){case 0:m.set(1,0,0),f[a+0]=L(m,s,`z`,`y`,i,n),f[a+1]=1-L(m,s,`y`,`z`,i,t);break;case 1:m.set(-1,0,0),f[a+0]=1-L(m,s,`z`,`y`,i,n),f[a+1]=1-L(m,s,`y`,`z`,i,t);break;case 2:m.set(0,1,0),f[a+0]=1-L(m,s,`x`,`z`,i,e),f[a+1]=L(m,s,`z`,`x`,i,n);break;case 3:m.set(0,-1,0),f[a+0]=1-L(m,s,`x`,`z`,i,e),f[a+1]=1-L(m,s,`z`,`x`,i,n);break;case 4:m.set(0,0,1),f[a+0]=1-L(m,s,`x`,`y`,i,e),f[a+1]=1-L(m,s,`y`,`x`,i,t);break;case 5:m.set(0,0,-1),f[a+0]=L(m,s,`x`,`y`,i,e),f[a+1]=1-L(m,s,`y`,`x`,i,t)}}};function z(e,t,n,r,i=!1){let a=t*n*r,o=e.length/a;if(!Number.isInteger(o))throw Error(`Incomplete light field slice`);let s=new Uint8Array(e.length),c=i?e:s,l=i?s:e,u=t*r,d=0;for(let e=0;e<r;e++)for(let s=0;s<o;s++)for(let o=0;o<t;o++){let t=0,f=0,p=s*a+o*r+e;for(let e=0;e<n;e++,p+=u,d++){let e=s?c[p-a]:0,n=t+e-f;i?l[d]=c[p]-n:c[p]=l[d]+n,t=c[p],f=e}}return s}var B=`
uniform highp sampler3D visibilityField;
vec4 roomVisibility(vec3 p){
  vec3 uv=(p-vec3(-1.52,-.08,-2.20))/vec3(3.17,3.11,4.);
  if(any(lessThan(uv,vec3(0.)))||any(greaterThan(uv,vec3(1.))))return vec4(1.);
  return texture(visibilityField,uv);
}`;function V(e,t,n){e.itemStart(t),x(e.resolveURL(t)).then(n).catch(()=>e.itemError(t)).finally(()=>e.itemEnd(t))}function H(e,t,n,r){V(e,`./objects/`+n,e=>{let n=0;for(let i of t.children){let a=i.geometry.getAttribute(r),o=n+a.array.length;if(o>e.length)throw Error(`Incomplete vertex visibility for `+t.name);a.array.set(e.subarray(n,o)),a.needsUpdate=!0,n=o}if(n!==e.length)throw Error(`Unexpected vertex visibility size for `+t.name)})}function U(t,n){let i=re.visibility,a=new d(new Uint8Array([255,255,255,255]),1,1,1);return a.format=r,a.type=s,a.minFilter=a.magFilter=e,a.unpackAlignment=1,a.needsUpdate=!0,V(t,i,e=>{if(e.length!==1748736)throw Error(`Incomplete room light field`);return a.image={data:z(e,72,66,4),width:72,height:66,depth:92},a.needsUpdate=!0,n?.(a.image.data)}),a}var W=[{x:[.823,1.599],z:[-1.602,1.602],y:.8801},{x:[-1.46,1.59],z:[-2.1,1.54],y:.03}],G=2.4,K=`
  vec2 benchUV(vec2 p){return vec2((p.x-.84)/.742,1.-(p.y+1.592)/3.18);}
`,q=`
#if LOCAL_SURFACE_LIGHT == 1
uniform vec3 chairBase;
#endif
vec4 surfaceLight(vec3 world,int region) {
  vec4 bounds=region==0?vec4(${W[0].x},${W[0].z}):vec4(${W[1].x},${W[1].z});
  vec2 p=(world.xz-bounds.xz)/(bounds.yw-bounds.xz);
  if(any(lessThan(p,vec2(0.)))||any(greaterThan(p,vec2(1.))))return vec4(1.);
  vec2 texel=p*vec2(255.,767.)+vec2(.5,float(region)*768.+.5);
  vec2 size=vec2(256.,1536.);
  vec4 light=texture2D(contactAtlas,texel/size);
  #if LOCAL_SURFACE_LIGHT == 1
    vec2 local=(world.xz-chairBase.xz)/${G}+.5;
    if(all(greaterThan(local,vec2(0.))) && all(lessThan(local,vec2(1.)))){
      vec2 contact=local*vec2(255.,767.)+vec2(.5,768.+.5);
      light.r*=texture2D(contactAtlas,contact/size).a;
    }
  #endif
  return light;
}`;function oe(t,n,r,i){let o=new a(new Uint8Array([255,255,255,255]),1,1);o.minFilter=o.magFilter=e,o.needsUpdate=!0,V(t,`./objects/surface-light.columns.gz`,e=>{if(e.length!==1572864)throw Error(`Incomplete surface visibility atlas`);o.image={data:z(e,256,1536,4),width:256,height:1536},o.needsUpdate=!0});let s=new Map([[n.worktop,0],[n.tatami,1],[n.tatamiHeri,1],[n.floor,1]]);r.traverse(e=>{e.material?.userData.benchContact&&s.set(e.material,0)});for(let[e,t]of s)e.defines={...e.defines,LOCAL_SURFACE_LIGHT:t},e.userData.contactAtlas=o,t===1&&(e.userData.chairBase=i.position);return o}function se(e){e.computeBoundingBox();let t=e.boundingBox.getCenter(new l),n=e.boundingBox.getSize(new l).multiplyScalar(.5),r=e.attributes.position,i=new Float32Array(r.count*3),a=new Float32Array(r.count*3);for(let e=0;e<r.count;e++)i[e*3]=r.getX(e)-t.x,i[e*3+1]=r.getY(e)-t.y,i[e*3+2]=r.getZ(e)-t.z,n.toArray(a,e*3);e.setAttribute(`castPoint`,new _(i,3)),e.setAttribute(`castSize`,new _(a,3))}function ce(e,t,n,r=.019,i=!1){return N(e,t,{metres:1/1.27}),e.userData.painted=!0,e.customProgramCacheKey=()=>(i?`projected-`:`printed-`)+(n?`scarred-worktop`:t?`scanned-enamel`:`instrument-enamel`),e.onBeforeCompile=a=>{a.uniforms.paintEdgeWidth={value:r},n&&(a.uniforms.worktopMarks={value:n}),t&&(a.uniforms.enamelWear={value:t}),a.vertexShader=`attribute vec3 castPoint,castSize; varying vec3 enamelPoint,enamelSize,roomPoint;
`+a.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
 enamelPoint=castPoint;enamelSize=castSize;roomPoint=position;`),a.fragmentShader=`
      ${t?`uniform sampler2D enamelWear;`:``}
      ${n?`uniform sampler2D worktopMarks;`+K:``}
      uniform float paintEdgeWidth;
      varying vec3 enamelPoint,enamelSize,roomPoint;
      float grit(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float field(vec3 p){vec3 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(grit(q),grit(q+vec3(1,0,0)),f.x),mix(grit(q+vec3(0,1,0)),grit(q+vec3(1,1,0)),f.x),f.y),mix(mix(grit(q+vec3(0,0,1)),grit(q+vec3(1,0,1)),f.x),mix(grit(q+vec3(0,1,1)),grit(q+1.),f.x),f.y),f.z);}
    `+a.fragmentShader.replace(`#include <map_fragment>`,`
          vec3 dir=abs(cross(dFdx(roomPoint),dFdy(roomPoint)));
          vec2 surfaceUV=dir.y>max(dir.x,dir.z)?roomPoint.xz:(dir.x>dir.z?roomPoint.zy:roomPoint.xy);
          ${i?`#ifdef USE_MAP
            diffuseColor*=texture2D(map,surfaceUV*1.27);
          #endif`:`#include <map_fragment>`}`).replace(`#include <color_fragment>`,`#include <color_fragment>
      vec3 q=max(enamelSize-abs(enamelPoint),0.);
      float edge=max(min(q.x,q.y),min(max(q.x,q.y),q.z));
      vec4 finish=${t?`texture2D(enamelWear,surfaceUV*1.27)`:`vec4(.5,.5,.60,.53)`};
      ${t?`
      // Two decorrelated reads of the same scan replace forty 3D corner
      // hashes. Keep millimetre pits and gravity streaks in physical units.
      vec4 pits=texture2D(enamelWear,surfaceUV*3.13+vec2(.37,.79));
      vec4 wash=texture2D(enamelWear,surfaceUV*vec2(1.81,.32)+vec2(.73,.17));
      float flakes=clamp(.51+1.24*(pits.a-.44)+.75*(finish.b-.29),0.,1.);
      float oxidized=smoothstep(.30,.71,finish.a+.41*(pits.b-.5));
      float oil=clamp(.48+1.45*(wash.a-.5)+.38*(finish.a-.5),0.,1.);
      `:`
      float flakes=field(roomPoint*130.)*.66+field(roomPoint*370.)*.34;
      float oxidized=smoothstep(.37,.71,field(roomPoint*32.));
      float oil=field(roomPoint*vec3(53.,2.6,43.))*.55+field(roomPoint*9.)*.45;
      `}
      float wear=(1.-smoothstep(.0009,paintEdgeWidth,edge))*smoothstep(.38,.71,flakes+.25*(finish.a-.5));
      float rubbed=smoothstep(.50,.89,finish.a)*smoothstep(.24,.70,flakes);
      float scuff=smoothstep(.055,.23,length(finish.rg-.5))*smoothstep(.5,.73,flakes);
      wear=max(wear,scuff*.45);
      vec3 repair=${n?`texture2D(worktopMarks,benchUV(roomPoint.xz)).rgb`:`vec3(0.)`};
      wear=max(wear,repair.r*.91);
      vec3 primer=mix(vec3(.075,.068,.054),vec3(.18,.077,.035),oxidized);
      diffuseColor.rgb=mix(diffuseColor.rgb,primer,wear*.90);
      diffuseColor.rgb*=mix(.78,1.10,oil)*(.82+.35*finish.a);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.078,.036,.013),repair.g*.87);
      ${n?`
      // The operator slides a forearm along the rolled lip when reaching
      // past the saucer. Only the narrow arc of intact lacquer is burnished.
      float reach=clamp((roomPoint.z-.55)/.85,0.,1.);
      float lipCentre=.855+.041*(1.-reach)*(1.-reach);
      vec2 sleeve=(roomPoint.xz-vec2(lipCentre,.81))/vec2(.071,.71);
      // The operator slides the probe between the jack and the near edge.
      // The brushed strip retains its gloss past the resting lead.
      float along=clamp((roomPoint.z-.94)/.44,0.,1.);
      vec2 service=(roomPoint.xz-vec2(1.082-.042*along,1.14))/vec2(.092,.27);
      float handled=(1.-smoothstep(.22,1.,min(dot(sleeve,sleeve),dot(service,service))))
          *smoothstep(.15,.57,oil+.13*(finish.a-.5));
      // Repeated contact at the front lip thins the grey topcoat down to
      // the red-oxide primer. The remaining varnish still reflects the CRT.
      float wornLip = (1.-smoothstep(.008,.076,abs(roomPoint.x-lipCentre)))
                    *(1.-smoothstep(.12,.76,abs(roomPoint.z-.91)));
      float exposedPrimer = smoothstep(.23,.72,handled*wornLip+.14*finish.a);
      vec3 undercoat = mix(vec3(.24,.061,.023),vec3(.32,.126,.053),flakes);
      diffuseColor.rgb=mix(diffuseColor.rgb,undercoat,.64*exposedPrimer);

      `:``}

    `).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor=clamp(mix(roughnessFactor,.39+oxidized*.31,wear)+.20*(finish.b-.5)-.19*rubbed+.26*repair.g+.22*repair.b,.15,.94);`),n&&(a.fragmentShader=a.fragmentShader.replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
         vec3 dxBench=-dFdx(vViewPosition),dyBench=-dFdy(vViewPosition);
         vec3 tx=cross(dyBench,normal),ty=cross(normal,dxBench);
         float detBench=dot(dxBench,tx);
         float recess=.00018*repair.r+.000055*wear;
         vec3 scarSlope=sign(detBench)*(dFdx(recess)*tx+dFdy(recess)*ty)/max(abs(detBench),1.e-12);
         normal=normalize(normal+scarSlope);`).replace(`#include <clearcoat_normal_fragment_maps>`,`#include <clearcoat_normal_fragment_maps>
         #ifdef USE_CLEARCOAT
           clearcoatNormal=normalize(clearcoatNormal+scarSlope);
         #endif`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
         roughnessFactor=max(roughnessFactor,mix(.44+.09*finish.b,.24,handled));`)),e.isMeshPhysicalMaterial&&(a.fragmentShader=a.fragmentShader.replace(`#include <lights_physical_fragment>`,`#include <lights_physical_fragment>
         #ifdef USE_CLEARCOAT
         // Chips expose primer. Intact enamel next to a rag mark catches a
         // narrower reflection; the resin haze on the mark spreads the light.
         material.clearcoat*=clamp(1.-.94*wear-.82*repair.g-.54*repair.b,0.,1.);
         material.clearcoatRoughness=clamp(material.clearcoatRoughness+.14*(finish.b-.5)-.075*rubbed+.29*repair.b,.065,.8);
         ${n?`
         // Along the open aisle the varnish takes a polish from sleeves and
         // cleaning. The finish under the instruments retains its factory haze.
         float aisle=(1.-smoothstep(.10,.33,roomPoint.x-.829))
                  *smoothstep(.10,.44,oil+.23*finish.a);
         float polish=max(handled,aisle);
         material.clearcoat*=mix(.71,1.,polish);
         material.clearcoatRoughness=max(material.clearcoatRoughness,mix(.22+.085*finish.b,.09,polish));
         `:``}
         #endif`))},e}var J=(e,t,n)=>new l(e,t,n),le=Math.PI,Y=new u(1,1,1,3,3,3),X=Y.index,Z=new Uint16Array(Y.attributes.position.count);for(let e=0;e<X.count;e++)Z[X.getX(e)]=e;Y.dispose();var Q=new Map;function ue(e,t,n,r){let i=[e,t,n,r].join(`/`),a=Q.get(i);if(a)return a.clone();let o=new R(e,t,n,1,r);for(let[e,t]of Object.entries(o.attributes)){let n=t.itemSize,r=new Float32Array(Z.length*n);for(let e=0;e<Z.length;e++){let i=Z[e]*n;for(let a=0;a<n;a++)r[e*n+a]=t.array[i+a]}o.setAttribute(e,new _(r,n))}return o.setIndex(X),Q.size>=256&&Q.delete(Q.keys().next().value),Q.set(i,new y().copy(o)),o}function de(e,t,r,i,a,o,s=54){e.put(new c(t.map(([e,t])=>new n(e,t)),s),o,r,i,a)}function fe(e=73){return()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296}var pe=class{constructor(e,t){this.parent=e,this.occluders=t,this.bins=new Map}put(e,t,n=0,r=0,a=0,o=[0,0,0]){let s=new g().compose(J(n,r,a),new i().setFromEuler(new m(...o)),J(1,1,1));t.userData.painted&&se(e),e.applyMatrix4(s);for(let n of Object.keys(e.attributes))!(n===`color`&&t.vertexColors)&&![`position`,`normal`,`uv`,`castPoint`,`castSize`].includes(n)&&e.deleteAttribute(n);this.pickLabel&&(e.userData.pickLabel=this.pickLabel),this.bins.has(t)||this.bins.set(t,[]),this.bins.get(t).push(e)}box(e,t,n,r,i,a,o,s=0,c=[0,0,0]){if(this.occluders&&!o.transparent&&!o.alphaTest&&o.depthWrite&&o.colorWrite&&Math.max(r*i,i*a,r*a)>.07){let l=2*s+.002,d=Math.min(r,i,a);if(d>.001&&[r,i,a].filter(e=>e>l).length>=2&&!o.displacementMap&&!o.alphaMap){let o=[r,i,a],s=o.indexOf(d),f=new u(...o.map((e,t)=>e-(t===s?8e-4:l)));f.applyMatrix4(new g().makeRotationFromEuler(new m(...c))),f.translate(e,t,n),this.occluders.push(f)}}let l=s?ue(r,i,a,Math.min(s,r*.45,i*.45,a*.45)):new u(r,i,a);this.put(l,o,e,t,n,c)}rod(e,t,n,r,a=12,o=n){let s=t.clone().sub(e),c=new b(o,n,s.length(),a);c.applyQuaternion(new i().setFromUnitVectors(J(0,1,0),s.normalize()));let l=e.clone().lerp(t,.5);this.put(c,r,l.x,l.y,l.z)}wire(e,n,r,i=7,a=5){let o=new f(e.map(e=>J(...e))),s=Math.max(8,e.length*a),c=new t(o,s,n,i,!1),l=c.getAttribute(`position`);for(let t of[0,1]){let a=o.getTangentAt(t).multiplyScalar(t?1:-1),c=new v(n,i),u=c.getAttribute(`position`);u.setXYZ(0,...e[t?e.length-1:0]);for(let e=0;e<=i;e++){let n=t*s*(i+1)+(t?i-e:e);u.setXYZ(e+1,l.getX(n),l.getY(n),l.getZ(n))}let d=c.getAttribute(`normal`);for(let e=0;e<d.count;e++)d.setXYZ(e,a.x,a.y,a.z);this.put(c,r)}this.put(c,r)}oval(e,t,n,r,i,a,o,s=[0,0,0]){let c=new h(1,24,14);c.scale(r,i,a),this.put(c,o,e,t,n,s)}face(e,t,n,r,i,a,s=[0,0,0]){this.put(new o(r,i),a,e,t,n,s)}finish({indexed:e=!0}={}){for(let[t,n]of this.bins){let r=e&&n.some(e=>e.index!==null),i=0,a=[];for(let[e,t]of n.entries()){let o=i+(t.index?.count??t.attributes.position.count)/3,s=t.userData.pickLabel;if(s){let e=a.at(-1);e?.label===s&&e.end===i?e.end=o:a.push({start:i,end:o,label:s})}if(i=o,r&&!t.index){let e=t.getAttribute(`position`).count,n=new(e>65535?Uint32Array:Uint16Array)(e);for(let t=0;t<e;t++)n[t]=t;t.setIndex(new _(n,1))}else!r&&t.index&&(n[e]=t.toNonIndexed(),t.dispose())}let o=P(n,!1),s=new te(o,t);a.length&&(s.userData.pickLabels=a),s.castShadow=!t.transparent&&!t.userData.noShadow,s.receiveShadow=!t.userData.noShadow,this.parent.add(s);for(let e of n)e.dispose()}this.bins.clear()}};function $(e,t,n){let r=document.createElement(`canvas`);r.width=e,r.height=t,n(r.getContext(`2d`),e,t);let i=new ee(r);return i.colorSpace=ne,i.anisotropy=4,i}function me(e,{color:t=`#262922`,paper:n=`#b5ae96`,size:r=512,bold:i=!0}={}){let a=$(r,128,(r,a,o)=>{r.fillStyle=n,r.fillRect(0,0,a,o),r.fillStyle=t,r.textAlign=`center`,r.textBaseline=`middle`,r.font=(i?`600 `:``)+Math.round(Math.min(92,a/(e.length*.92)))+`px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif`,r.fillText(e,a/2,o*.52,a*.94)});return new p({map:a,roughness:.69,metalness:.1})}export{P as _,me as a,j as b,ce as c,B as d,V as f,R as g,z as h,$ as i,q as l,U as m,J as n,fe as o,H as p,pe as r,de as s,le as t,oe as u,N as v,ae as x,ie as y};