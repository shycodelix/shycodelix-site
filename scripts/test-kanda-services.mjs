import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as physics from "../packages/avante-engine/src/room.js";
import { createNeighborhood } from "../packages/avante-engine/src/seoul-services.js";
import { serviceNote, serviceLabels } from "../lib/penthouse/service-guide.js";

test("R466 consumer runs the reviewed Engine module byte for byte",()=>{
  const src=readFileSync(new URL("../packages/avante-engine/src/seoul-services.js",import.meta.url),"utf8");
  assert.equal(createHash("sha256").update(src.replaceAll("\r\n","\n")).digest("hex"),"e30327e9310fb570d7ec24c2da30845343671bc6c7865af427657029a8eb6d4f");
});

test("services stay reachable and bounded across district seeds and repeated visits",()=>{
  for(const seed of [0,7,11,38]){
    const b=createNeighborhood(physics,{seed});
    const anchor={x:-6.29,z:5.42,yaw:.2,pitch:-.08};
    const count=b.room.boxes.length;
    for(let visit=0;visit<3;visit++){
      assert.ok(b.depart(anchor));
      function until(input,done){
        for(let i=0;i<1600;i++)if(done(b.step(input)))return;
        assert.fail(JSON.stringify(b.snapshot()));
      }
      until({forward:1},()=>b.available().includes("toast"));
      assert.ok(b.available().every(k=>serviceLabels[k]));
      assert.match(serviceNote(b),/Welcome/);
      b.step({action:"toast"});b.step({action:"cancel"});
      assert.equal(b.service.balance,12000);
      until({forward:-1},()=>b.available().includes("ride-home"));
      b.step({action:"ride-home"});
      until({},out=>{if(out.arrived)assert.deepEqual(out.arrived,anchor);return out.arrived;});
      assert.equal(b.room.boxes.length,count);
    }
  }
});
