"use client";

/* ---------------------------------------------------------------------------
   The machine's voice.

   Every sound the desktop and its arcade play is synthesised here: one square
   lead, one triangle bass and a noise channel, which is all a NES had. Nothing
   is fetched, so the OS stays a static page, and a browser that refuses an
   AudioContext leaves it silent rather than broken.
   --------------------------------------------------------------------------- */

const PRESETS = {
  click: { freq: 720, dur: 0.05, type: "square", gain: 0.045 },
  open: { freq: 440, to: 880, dur: 0.12, type: "square", gain: 0.05 },
  close: { freq: 560, to: 220, dur: 0.1, type: "square", gain: 0.045 },
  error: { freq: 190, to: 92, dur: 0.3, type: "sawtooth", gain: 0.07 },
  coin: { freq: 988, to: 1319, dur: 0.09, type: "square", gain: 0.05 },
  level: { freq: 523, to: 1047, dur: 0.22, type: "square", gain: 0.055 },
  hit: { freq: 300, to: 140, dur: 0.1, type: "square", gain: 0.055 },
  over: { freq: 392, to: 98, dur: 0.5, type: "sawtooth", gain: 0.075 },
  bounce: { freq: 660, to: 990, dur: 0.06, type: "square", gain: 0.04 },
};

export function createEngine(volume = 0.45) {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;

  let ac;
  try {
    ac = new Ctx();
  } catch {
    return null;
  }

  const master = ac.createGain();
  master.gain.value = Math.max(0, Math.min(1, volume));
  master.connect(ac.destination);

  let noiseBuffer = null;

  const resume = () => {
    if (ac.state === "suspended") ac.resume().catch(() => {});
  };

  const tone = ({ freq = 440, to, type = "square", dur = 0.08, gain = 0.05, at = 0 }) => {
    try {
      resume();
      const start = ac.currentTime + Math.max(0, at);
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), start);
      if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + dur);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + Math.min(0.02, dur / 3));
      amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(amp);
      amp.connect(master);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    } catch {}
  };

  const noise = ({ dur = 0.12, gain = 0.05, at = 0, cutoff = 1400 }) => {
    try {
      resume();
      if (!noiseBuffer) {
        const length = Math.floor(ac.sampleRate * 0.5);
        noiseBuffer = ac.createBuffer(1, length, ac.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      }
      const start = ac.currentTime + Math.max(0, at);
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ac.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = cutoff;
      filter.Q.value = 0.9;
      const amp = ac.createGain();
      amp.gain.setValueAtTime(Math.max(0.0002, gain), start);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      src.connect(filter);
      filter.connect(amp);
      amp.connect(master);
      src.start(start);
      src.stop(start + dur + 0.02);
    } catch {}
  };

  const sfx = (name = "click", options = {}) => {
    const preset = PRESETS[name];
    if (preset) tone({ ...preset, ...options });
    if (name === "brick") noise({ dur: 0.08, gain: 0.045, cutoff: 2200, ...options });
    if (name === "crash") noise({ dur: 0.32, gain: 0.07, cutoff: 700, ...options });
  };

  const setVolume = (next) => {
    try {
      master.gain.setTargetAtTime(Math.max(0, Math.min(1, next)), ac.currentTime, 0.04);
    } catch {}
  };

  const close = () => {
    try {
      ac.close();
    } catch {}
  };

  return { ac, master, tone, noise, sfx, resume, setVolume, close };
}

/* The note a step is played at, from a MIDI number. */
export const midi = (note) => 440 * Math.pow(2, (note - 69) / 12);
