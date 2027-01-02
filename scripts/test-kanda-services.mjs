import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as physics from "../packages/avante-engine/src/room.js";
import { createNeighborhood, serviceRoute } from "../packages/avante-engine/src/seoul-services.js";
import { serviceNote, serviceLabels } from "../lib/penthouse/service-guide.js";

test("R466 consumer runs the reviewed Engine module byte for byte",()=>{
  const src=readFileSync(new URL("../packages/avante-engine/src/seoul-services.js",import.meta.url),"utf8");
  assert.equal(createHash("sha256").update(src.replaceAll("\r\n","\n")).digest("hex"),"baf9d4470b9de62486ce48eaf50c78de5bc5b30ab80e7e230281cf0d23363ebe");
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

test("kiosk panel follows Engine directions without per-frame redraw or a new texture", async t => {
  const { Scene } = await import("three");
  const { mountServices } = await import("../lib/penthouse/service-scene.js");
  const paths = [], labels = [], stops = [];
  const pen = {
    save() {}, scale() {}, restore() {}, fillRect() {}, fillText(text, x, y) {
      labels.push(text);
      if (this.font.startsWith("700 14px")) stops.push([text, x, y % 128]);
    },
    beginPath() { this.path = []; }, moveTo(x,y) { this.path.push([x,y]); },
    lineTo(x,y) { this.path.push([x,y]); }, stroke() { paths.push(this.path); },
  };
  globalThis.document = {createElement: () => ({ getContext: () => pen })};
  t.after(() => { delete globalThis.document; });
  const block = createNeighborhood(physics, {seed: 38});
  const scene = new Scene();
  const update = mountServices(scene, block.venues, block.service, null, block.layout);
  t.after(() => { for (const mesh of scene.children) { mesh.geometry.dispose(); mesh.material.dispose(); } });
  assert.equal(scene.children.length, 2);
  const panel = scene.children.find(m => m.material.map);
  const shell = scene.children.find(m => m.material.vertexColors);
  for (const {material} of [panel, shell]) {
    assert.ok(material.depthWrite && material.depthTest && !material.transparent);
  }
  assert.ok(panel.renderOrder < shell.renderOrder && shell.renderOrder < 0,
    "opaque service panels and their backing must precede the street");
  const atlas = panel.material.map;
  assert.deepEqual([atlas.image.width, atlas.image.height], [768, 768]);
  for (const [id, name] of [["store","편의점"],["cafe","카페"],["tower","타워"],["loop","순환"],["plaza"],["store","편의점"]]) {
    if (id === "plaza") {
      labels.length = 0;
      block.service.destination = "plaza";
      update();
      assert.ok(labels.includes("TOWER PLAZA"), "the kiosk panel names the tower plaza loop");
      const kiosk = block.venues.find(v => v.id === "kiosk");
      assert.ok(serviceNote({ ...block, service: { ...block.service, inside: null }, room: { player: { x: kiosk.x, z: kiosk.z + 1.8 } } }).includes("광장 산책 · Plaza · Follow the map"));
      continue;
    }
    paths.length = labels.length = stops.length = 0;
    block.service.destination = id;
    update();
    const route = paths.at(-1);
    assert.ok(route, "selected route missing on the physical kiosk");
    assert.ok(labels.includes(name));
    const cornerX = (route[0][0] + paths[0].at(-1)[0]) / 2;
    if (id === "loop") {
      assert.equal(route.length, block.layout.loop.length + 5);
      assert.deepEqual(route[0], route.at(-1));
    } else {
      const [start, turn, corner, end] = route;
      assert.equal(start[0], turn[0]);
      assert.ok(start[1] > turn[1] && turn[0] > corner[0]);
      assert.equal(turn[1], corner[1]);
      assert.equal(end[0], corner[0]);
      assert.equal(Math.sign(end[1] - corner[1]), id === "tower" ? -1 : 1);
      assert.equal(Math.sign(end[0] - cornerX), id === "store" ? -1 : 0);
    }
    // At the two off-centre 390px approaches only the middle 140 atlas
    // pixels stay clear. Include half a 14px em per Hangul glyph on each side.
    assert.equal(stops.length, 4);
    for (const [text, x, y] of stops.splice(0)) {
      assert.ok(y >= 17 && y <= 99, text + " outside the HUD-safe band");
      assert.ok(Math.abs(x - cornerX) + 7 * text.length <= 70, text + " clipped on phone");
    }
    const version = atlas.version;
    update();
    assert.equal(atlas.version, version);
  }
  block.service.destination = "plaza";
  const plaza = serviceRoute(block, "plaza");
  assert.equal(plaza.length, 10);
  assert.deepEqual(plaza[0], plaza.at(-1));
  assert.equal(block.layout.destinations.length, 8, "the guide destinations stay the eight inner sidewalk nodes");
});
