import assert from "node:assert/strict";
import { test } from "node:test";
import { kitchenAudio, roomAudio } from "../lib/penthouse/audio.js";

const state = (x, z, { brew=0, timer=0, coffee=false, fridge=false }={}) => (
  {room:{player:{x,z},steps:0},flags:{coffee,fridge},brew,timer}
);

test("kitchen motor sound comes from the fixture that is on", () => {
  const nearCoffee = kitchenAudio(state(-5.18,1.83,{brew:90}));
  const nearOven = kitchenAudio(state(-8.1,2.66,{brew:90}));
  assert.ok(nearCoffee.pump > nearOven.pump);
  assert.equal(nearCoffee.hum,0);
  assert.equal(kitchenAudio(state(-5.18,1.83)).pump,0);
  assert.equal(kitchenAudio(state(-8.1,2.66,{timer:30})).pump,0);
  assert.ok(kitchenAudio(state(-8.1,2.66,{timer:30})).hum > kitchenAudio(state(-5.18,1.83,{timer:30})).hum);
  assert.ok(kitchenAudio(state(-8.1,2.66,{timer:5,brew:5})).pump > 0);
});

test("completed brews chime once and cancelled brews stay quiet", t => {
  const tones = [];
  const param = ()=>({value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}});
  const node = ()=>({gain:param(),frequency:param(),connect(other){return other;},start(){},stop(){}});
  class AudioContext {
    state="running";
    currentTime=0;
    sampleRate=1;
    destination=node();
    createBuffer(){return {getChannelData:()=>new Float32Array(2)};}
    createBufferSource(){return node();}
    createBiquadFilter(){return node();}
    createGain(){return node();}
    createOscillator(){
      const o=node();
      o.start=()=>tones.push(o.frequency.value);
      return o;
    }
    close(){return Promise.resolve();}
  }
  const before=Object.getOwnPropertyDescriptor(globalThis,"window");
  Object.defineProperty(globalThis,"window",{configurable:true,value:{AudioContext}});
  t.after(()=>{if(before)Object.defineProperty(globalThis,"window",before);else delete globalThis.window;});
  const audio=roomAudio();
  const kitchen={x:-5.18,z:1.83};
  const update=flags=>audio.update(state(kitchen.x,kitchen.z,flags));
  const setup=tones.length;
  update({brew:10,coffee:true});
  update({brew:0,coffee:false});
  assert.equal(tones.length,setup);
  update({brew:10,coffee:true});
  update({brew:0,coffee:true});
  const after=tones.length;
  assert.equal(after,setup+1);
  update({coffee:true});
  assert.equal(tones.length,after);
  audio.dispose();
});
