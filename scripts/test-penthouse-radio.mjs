import test from "node:test";
import assert from "node:assert/strict";
import { roomAudio } from "../lib/penthouse/audio.js";

test("the radio shares the room's clock and stops when toggled off", t => {
  const oscillatorStarts = [], oscillatorStops = [], contexts = [];
  class AudioContext {
    constructor() { contexts.push(this); this.state = "suspended"; this.currentTime = 0; }
    createBuffer() { return { getChannelData: () => [] }; }
    createBufferSource() { return this.audioNode(); }
    createBiquadFilter() { return this.audioNode(); }
    createGain() { return this.audioNode(); }
    createOscillator() {
      const node = this.audioNode();
      node.start = () => oscillatorStarts.push(node.frequency.value);
      node.stop = at => oscillatorStops.push([node.frequency.value, at]);
      return node;
    }
    audioNode() {
      const parameter = { setTargetAtTime() {}, setValueAtTime() {}, exponentialRampToValueAtTime() {} };
      return { gain: { ...parameter }, frequency: { ...parameter }, connect(next) { return next; }, start() {} };
    }
    async resume() { this.state = "running"; }
    async suspend() { this.state = "suspended"; }
    async close() { this.state = "closed"; }
    destination = {};
  }
  t.mock.method(globalThis, "setInterval", () => { throw new Error("radio must not start a separate wall-clock timer"); });
  const previousWindow = globalThis.window;
  globalThis.window = { AudioContext };
  t.after(() => { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; });
  const sound = roomAudio();
  const [clock] = contexts;
  const room = { flags: { radio: true }, room: { player: {x:0,z:0}, steps: 0 } };
  sound.update(room);
  assert.deepEqual(oscillatorStarts, [75,92], "no notes before audio unlock");
  sound.resume();
  sound.update(room);
  assert.deepEqual(oscillatorStarts, [75,92,146.83]);
  clock.currentTime = .10;
  sound.suspend();
  sound.update(room);
  assert.equal(oscillatorStarts.length, 3);
  sound.resume();
  sound.update(room);
  assert.equal(oscillatorStarts.length, 3, "resume does not skip the remaining part of the beat");
  clock.currentTime = .45;
  sound.update(room);
  assert.equal(oscillatorStarts.at(-1), 174.61);
  room.flags.radio = false;
  clock.currentTime = .5;
  sound.update(room);
  assert.deepEqual(oscillatorStops.at(-1), [174.61,.5], "switching off stops the current note");
  clock.currentTime = 3;
  sound.update(room);
  assert.deepEqual(oscillatorStarts, [75,92,146.83,174.61]);
  assert.equal(contexts.length, 1);
  room.flags.radio = true;
  sound.update(room);
  assert.equal(oscillatorStarts.at(-1), 146.83, "turning on starts a new programme");
  sound.dispose();
  assert.equal(clock.state, "closed");
});
