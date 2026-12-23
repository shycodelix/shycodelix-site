import assert from "node:assert/strict";
import test from "node:test";
import {createPracticeAudio} from "../lib/penthouse/practice-audio.js";
function fixture({block=false,failResume=false}={}){
  const history=[];
  const param=name=>({value:0,setTargetAtTime(value){history.push([name,"target",value]);},cancelScheduledValues(){history.push([name,"clear"]);},setValueAtTime(value){history.push([name,"set",value]);}});
  class Audio{
    state="suspended";currentTime=1;destination={};
    createOscillator(){return {frequency:param("rpm"),connect(){},disconnect(){},start(){},stop(){history.push(["stop"]);}};}
    createGain(){return {gain:param("gain"),connect(){},disconnect(){}};}
    createBiquadFilter(){return {frequency:param("filter"),connect(){},disconnect(){}};}
    async resume(){if(failResume)throw new Error("blocked");if(block)await new Promise(resolve=>{this.finish=resolve;});if(this.state!=="closed")this.state="running";}
    async close(){this.state="closed";history.push(["close"]);this.finish?.();}
  }
  return {history,Audio};
}
test("original engine voice stays silent until enabled and mutes immediately",async()=>{
  const {history,Audio}=fixture(),sound=createPracticeAudio(Audio);
  sound.update(900,false);assert.deepEqual(history,[]);
  assert.equal(await sound.enable(),true);
  sound.update(900,false);sound.update(6000,true);
  assert.deepEqual(history.filter(([name])=>name==="rpm").map(([, ,value])=>value),[30,200]);
  assert(history.find(entry=>entry[0]==="gain"&&entry[2]>.05));
  sound.quiet();assert.deepEqual(history.slice(-2),[["gain","clear"],["gain","set",0]]);
  sound.dispose();sound.dispose();sound.update(6000,true);
  assert.deepEqual(history.slice(-2),[["stop"],["close"]]);
});
test("missing, denied or disposed sound never enables playback",async()=>{
  assert.equal(createPracticeAudio(undefined),null);
  const denied=createPracticeAudio(fixture({failResume:true}).Audio);assert.equal(await denied.enable(),false);denied.dispose();
  const sound=createPracticeAudio(fixture({block:true}).Audio),enabled=sound.enable();sound.dispose();assert.equal(await enabled,false);
});
