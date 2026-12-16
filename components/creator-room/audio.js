/* ---------------------------------------------------------------------------
   The room's sound, made with the browser's own oscillator.

   Two things: a room tone (a low, brown-noise hum, the flat of the studio at
   night) and a footstep that changes with the surface under the foot — wood,
   carpet, tile. Both start muted, because a room that makes noise before you ask
   is a room that is not yours.

   Nothing is downloaded and nothing is licensed: this is generated noise, so the
   credits panel has nothing to name.
   --------------------------------------------------------------------------- */

const SURFACES = {
  oak: { freq: 180, decay: 0.07, gain: 0.16, tone: 900 },
  fabric: { freq: 90, decay: 0.12, gain: 0.08, tone: 380 },
  plaster: { freq: 240, decay: 0.05, gain: 0.12, tone: 1400 },
  tile: { freq: 320, decay: 0.04, gain: 0.18, tone: 2600 },
};

export function createRoomAudio() {
  let context = null;
  let master = null;
  let tone = null;
  let enabled = false;

  function ensure() {
    if (context) return context;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    // Room tone: a slow, filtered noise bed under everything.
    const length = context.sampleRate * 4;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    tone = context.createBufferSource();
    tone.buffer = buffer;
    tone.loop = true;
    const lowpass = context.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 220;
    const toneGain = context.createGain();
    toneGain.gain.value = 0.16;
    tone.connect(lowpass).connect(toneGain).connect(master);
    tone.start();
    return context;
  }

  return {
    /** True when the room is making sound. */
    get on() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      const ctx = ensure();
      if (!ctx) return false;
      if (ctx.state === "suspended") ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(enabled ? 0.5 : 0, ctx.currentTime + 0.35);
      return enabled;
    },
    /** One footstep. `surface` is a name from the layout. */
    step(surface = "oak") {
      if (!enabled) return;
      const ctx = ensure();
      if (!ctx) return;
      const spec = SURFACES[surface] || SURFACES.oak;
      const now = ctx.currentTime;
      const source = ctx.createBufferSource();
      const length = Math.floor(ctx.sampleRate * spec.decay);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 9);
      }
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = spec.tone;
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.value = spec.gain;
      source.connect(filter).connect(gain).connect(master);
      source.start(now);
    },
    dispose() {
      try {
        tone?.stop();
        context?.close();
      } catch {}
      context = null;
      enabled = false;
    },
  };
}
