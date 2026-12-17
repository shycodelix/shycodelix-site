// Original models, built in metres. Moving pieces read Avante hinge,
// slider and rigid body positions. Nothing here advances the simulation.
import * as T from "three";
import { ROOM_STEP } from "../../packages/avante-engine/src/room.js";

export function furnishHome(scene, state, {block,add,mat,lit,dim,glass,panelGold,mats}) {
  const {black,rail,warm}=mats, brass=panelGold;
  const porcelain=mat(0xe7e2ce,{roughness:.33}),sage=mat(0x356158),cedar=mat(0xab6b46);
  const linen=mat(0xc9b394),plum=mat(0x772f40),steel=mat(0x8e969e,{metalness:.35,roughness:.28});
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
  const fridgeLight=light(-7.71,1.61,3.82,0xbce9ff,2.4);
  block(scene,-8.72,1.12,3.82,.1,2.22,1.08,frost);
  const leaves=[];
  for(const sign of [-1,1]){
    block(scene,-8.29,1.12,3.82+sign*.51,.95,2.22,.06,steel);
    const door=group(-7.8,0,3.82+sign*.54);
    block(door,0,1.16,-sign*.27,.074,2.09,.53,rail);
    block(door,-.045,1.16,-sign*.27,.03,2,.46,frost);
    block(door,.064,1.16,-sign*.47,.052,.68,.025,brass);
    for(const y of [.35,.87,1.46]) block(door,-.095,y,-sign*.27,.15,.085,.405,porcelain);
    leaves.push([door,sign]);
  }
  for(const y of [.09,.56,1.16,1.62,2.19]){
    block(scene,-8.27,y,3.82,.85,.04,1,frost);
    block(scene,-7.855,y,3.82,.025,.045,1,steel);
  }
  for(let i=0;i<5;i++){
    const z=3.49+i*.16;
    round(scene,-8.18,1.79,z,.062,.29,[sage,porcelain,plum,cedar,porcelain][i]);
    round(scene,-8.18,1.95,z,.037,.058,brass);
    round(scene,-8.18,1.8,z,.064,.09,linen);
    round(scene,-8.13,.66,z,.073,.072,i%2?sage:cedar,sphere);
  }
  block(scene,-8.3,.47,1.80,.87,.90,2.9,warm);
  block(scene,-8.29,.93,1.8,.96,.06,2.9,porcelain);
  block(scene,-8.46,1.91,1.8,.55,.51,2.9,sage);
  for(let i=0;i<4;i++){
    block(scene,-8.18,1.91,.72+i*.72,.045,.49,.70,cedar);
    block(scene,-8.15,1.72,.72+i*.72,.026,.018,.22,brass);
  }
  block(scene,-8.21,1.642,1.8,.045,.023,2.87,lit);
  const drawers=group(-7.86,0,1.68);
  for(let i=0;i<3;i++){
    const y=.21+.27*i;
    block(drawers,0,y,0,.066,.26,.87,sage);
    block(drawers,.05,y,0,.045,.025,.28,brass);
    block(drawers,-.21,y-.09,0,.39,.04,.82,cedar);
    for(const z of [-.4,.4])block(drawers,-.21,y,z,.39,.18,.035,warm);
    for(let j=-2;j<=2;j++)block(drawers,-.22,y-.053,j*.11,.24,.019,.035,steel);
  }
  const oven=group(-7.8,1.465,2.66);
  block(scene,-8.44,1.223,2.66,.06,.51,.82,black);
  for(const z of [2.27,3.05])block(scene,-8.11,1.223,z,.61,.5,.048,rail);
  for(const y of [.99,1.46])block(scene,-8.11,y,2.66,.62,.055,.82,rail);
  block(oven,0,-.23,0,.035,.44,.78,glass);
  for(const y of [-.03,-.435])block(oven,0,y,0,.047,.065,.79,black);
  for(const z of [-.36,.36])block(oven,0,-.23,z,.047,.41,.061,black);
  block(oven,.04,-.403,0,.055,.032,.55,brass);
  const plate=round(scene,-8.10,1.024,2.66,.205,.014,porcelain);
  const ember=light(-8.12,1.33,2.66,0xff8036,1.4);
  const dial=document.createElement("canvas");dial.width=128;dial.height=42;
  const ctx=dial.getContext("2d"),digits=new T.CanvasTexture(dial);
  digits.colorSpace=T.SRGBColorSpace;
  const face=block(scene,-7.794,1.504,2.66,.018,.081,.26,new T.MeshBasicMaterial({map:digits}));
  face.rotation.y=Math.PI/2;face.scale.set(.26,.081,.018);
  let last;
  const items={meal:group(0,0,0),book:group(0,0,0),cup:group(0,0,0)};
  block(items.meal,0,-.02,0,.31,.085,.24,porcelain);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    round(items.meal,i*.094,.025,j*.069,.043,.038,[sage,orange,linen][i+1],sphere);
  }
  block(items.book,0,0,0,.22,.043,.28,linen);
  for(const y of [-.023,.023])block(items.book,0,y,0,.23,.009,.29,plum);
  block(items.book,0,.029,-.045,.14,.003,.008,brass);
  round(items.cup,0,0,0,.076,.15,sage);
  round(items.cup,0,.076,0,.067,.002,black);
  add(items.cup,new T.TorusGeometry(.046,.012,6,12),sage,.078,0,0);
  // Reading lights and a wardrobe with sliding oak panels on separate tracks.
  const lamps=[];
  for(const x of [4.58,8.05]){
    round(scene,x,.59,-6.92,.145,.055,brass);
    round(scene,x,.815,-6.92,.024,.42,black);
    const shade=add(scene,new T.CylinderGeometry(.134,.21,.273,32),linen,x,1.1,-6.92);
    lamps.push([shade,light(x,1.14,-6.83,0xffb362,3.9)]);
    block(scene,x+.04,.60,-6.65,.2,.06,.13,plum);
  }
  const wardrobe=group(8.05,0,-4.33);
  block(scene,8.8,1.23,-4.33,.08,2.46,2.12,rail);
  for(const y of [.08,2.38])block(scene,8.46,y,-4.33,.79,.15,2.12,warm);
  for(const z of [-5.35,-3.31])block(scene,8.46,1.23,z,.78,2.46,.08,warm);
  block(scene,8.46,2.05,-4.33,.035,.035,2,brass);
  for(let i=0;i<8;i++){
    const z=-5.17+i*.225;
    block(scene,8.46,1.95,z,.04,.21,.028,brass);
    block(scene,8.46,1.41,z,.43,.97,.145,[sage,plum,linen,rail][i%4]);
    block(scene,8.43,1.79,z,.56,.24,.155,[sage,plum,linen,rail][i%4]);
  }
  for(const [parent,x,z] of [[wardrobe,0,-.5],[scene,8.145,-3.83]]){
    block(parent,x,1.22,z,.08,2.24,.99,warm);
    for(let j=-4;j<=4;j++)block(parent,x-.045,1.22,z+j*.109,.026,2.18,.032,cedar);
    block(parent,x-.085,1.17,z+.33,.045,.51,.046,brass);
  }
  const cabinet=group(-3.53,0,2.83);
  block(scene,-3.53,.48,2.613,1.1,.82,.042,black);
  for(let i=0;i<4;i++)round(scene,-3.72,.19+i*.065,2.646,.135,.041,porcelain);
  block(cabinet,0,.48,0,1.09,.82,.065,sage);
  block(cabinet,0,.74,.05,.39,.026,.035,brass);
  const blinds=group(-3.5,3,-7.81);
  for(let i=0;i<23;i++)block(blinds,0,-.11*i,0,10.8,.092,.04,linen).rotation.x=-.23;
  block(blinds,0,-2.52,0,10.83,.07,.07,brass);
  // Kitchen and bathroom plumbing.
  block(scene,-8.20,.977,.76,.54,.04,.61,steel);
  block(scene,-8.20,.999,.76,.45,.008,.51,rail);
  round(scene,-8.54,1.16,.76,.029,.43,steel);
  block(scene,-8.38,1.366,.76,.37,.043,.052,steel);
  const tap=round(scene,-8.215,1.17,.76,.018,.35,water);
  const basin=round(scene,5.734,.755,.821,.017,.092,water);
  const flush=round(scene,7.98,.662,.485,.181,.012,water);
  // Espresso machine, portafilter and drip tray.
  block(scene,-5.18,1.28,2.02,.47,.55,.29,sage);
  block(scene,-5.18,1.47,1.84,.5,.18,.23,steel);
  block(scene,-5.18,1.025,1.81,.44,.05,.33,black);
  round(scene,-5.18,1.355,1.79,.087,.072,brass);
  round(scene,-5.33,1.64,2,.081,.17,rail);
  const pour=round(scene,-5.18,1.227,1.79,.012,.18,warm);
  const mug=round(scene,-5.18,1.12,1.79,.082,.15,porcelain);
  const coffee=round(scene,-5.18,1.193,1.79,.07,.008,warm);
  const streamBars=[];
  for(let i=0;i<13;i++){
    streamBars.push(block(scene,5.8+i*.096,1.21,6.635,.071,.07,.028,i%4?lit:orange));
  }
  for(const x of [5.6,7.89]){
    block(scene,x,1.36,6.57,.31,.52,.27,black);
    for(const y of [1.28,1.51]) round(scene,x,y,6.425,.091,.035,brass).rotation.x=Math.PI/2;
  }
  block(scene,6.41,1.38,6.675,1.7,.58,.062,black);
  block(scene,6.41,1.38,6.632,1.6,.49,.016,rail);
  const mic=group(7.42,1.14,6.19);
  round(mic,0,.19,0,.012,.41,steel);round(mic,0,.43,0,.059,.159,black);
  const led=round(mic,0,.46,0,.061,.021,dim);
  return {
    update(t){
      const {flags,panels,timer}=state;
      for(const [leaf,sign] of leaves)leaf.rotation.y=-sign*panels.fridge.angle;
      const glow=panels.fridge.angle/1.55;
      fridgeLight.intensity=glow*2.4;frost.emissiveIntensity=glow*.86;
      oven.rotation.z=panels.microwave.angle;
      const cooking=timer>0&&!panels.microwave.angle;
      ember.intensity=cooking?1.25:0;plate.material=cooking?orange:porcelain;
      const seconds=Math.ceil(timer*ROOM_STEP);
      if(last!==seconds){
        ctx.fillStyle="#102022";ctx.fillRect(0,0,128,42);
        ctx.fillStyle="#9bffce";ctx.font="bold 38px monospace";ctx.fillText("00:0"+seconds,6,35);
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
        shade.material=on?lit:linen;bulb.intensity+=(Number(on)*6-bulb.intensity)*.18;
      });
      tap.visible=flags.sink;basin.visible=flags.basin;
      water.opacity=.57+.15*Math.sin(t*27);
      flush.scale.x=flush.scale.z=.18-.13*Math.sin(Math.PI*state.flush/120);
      mug.visible=flags.coffee;pour.visible=state.brew>0;coffee.visible=flags.coffee&&!state.brew;
      led.material=flags.onAir?orange:dim;
      streamBars.forEach((bar,i)=>{
        bar.visible=flags.onAir;bar.scale.y=.05+.28*Math.abs(Math.sin(t*4+i*9.7));
        bar.position.y=1.18+bar.scale.y/2;
      });
    },
    dispose(){digits.dispose();orange.dispose();}
  };
}
