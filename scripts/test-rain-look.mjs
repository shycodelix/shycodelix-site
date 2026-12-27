import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {puddleEdgeMask, shopSpill} from "../lib/penthouse/rain-look.js";

const square=[[-.75,-.75],[.75,-.75],[.75,.75],[-.75,.75]];
const at=({data,size},x,y)=>data[
  ((Math.floor((y+1)*size/2))*size+Math.floor((x+1)*size/2))*2+1
];
const scene=readFileSync(new URL("../lib/penthouse/rain-scene.js",import.meta.url),"utf8");

test("puddle edges fade inside the original contour without making a halo outside",()=>{
  const mask=puddleEdgeMask(square);
  assert.equal(mask.size,64);
  assert.equal(mask.data.byteLength,8192);
  const sample=[0,.64,.70,.73,.77].map(x=>at(mask,x,0));
  assert.equal(sample[0],255);
  assert.equal(sample.at(-1),0);
  assert.ok(sample.every((v,i)=>!i||v<sample[i-1]),String(sample));
  assert.ok(mask.data.every((b,i)=>i%2||b===0),"alpha data lives in the green channel");
});

test("a concave contour and its winding give the same deterministic inside mask",()=>{
  const notch=[[-.75,-.7],[.75,-.7],[.75,.7],[.13,.7],[.13,.2],[-.75,.2]];
  const actual=puddleEdgeMask(notch);
  assert.deepEqual(actual,puddleEdgeMask(notch.slice().reverse()));
  assert.deepEqual(actual,puddleEdgeMask(notch));
  assert.equal(at(actual,-.3,.45),0,"notch stays transparent");
  assert.equal(at(actual,.5,.5),255,"side interior stays solid");
});

test("the same mask feathers both puddle tiers; the existing vending light stays cyan",()=>{
  assert.match(scene,/alphaMap:\s*edgeMask/);
  assert.match(scene,/transparent:\s*true,\s*depthWrite:\s*false/);
  assert.match(scene,/compact\?19:34/);
  assert.match(scene,/roughnessMap:wet,roughness:\.65,metalness:\.24/);
  assert.match(scene,/light\(0x48ceff,17,0,1\.67,-3\.48,5\.5\)/);
  assert.match(scene,/light\(\.\.\.shopSpill\)/);
  const [color,intensity,x,y,z,range]=shopSpill;
  const red=color>>16,green=(color>>8)&255,blue=color&255;
  assert.ok(red>green&&green>blue,"warm practical light");
  assert.ok(intensity<=24&&x<-2.2&&y<2.1&&z>1.8&&z<2.6&&range<5,
    "near the left storefront, not a new high-output global light");
});
