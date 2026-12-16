/* ---------------------------------------------------------------------------
   Sound mixer (Phase 3, feature 6 — the model half).

   The mixer state only: a master, four channels (room tone, footsteps, engine,
   one radio) and a mute. It starts MUTED — the brief wants Web Audio silent by
   default, behind one pause-menu toggle — so no sound plays until the player
   turns it on. The actual Web Audio graph (buffers, gain nodes) is the CI/render
   pass and reads `effectiveGain` from here.

   Invariants proved in scripts/test-world-audio.mjs:
     1. the mixer starts muted; while muted every effective gain is 0, whatever
        the channel gains say;
     2. one toggle unmutes; unmuted, effective gain is master × channel;
     3. channel gains clamp to [0,1]; an unknown channel is ignored;
     4. the four named channels always exist;
     5. the reducer is deterministic and never mutates its input.
   --------------------------------------------------------------------------- */

export const CHANNELS = ["tone", "footsteps", "engine", "radio"];
const DEFAULT_GAINS = { tone: 0.4, footsteps: 0.6, engine: 0.7, radio: 0.5 };

const clamp01 = (v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));

/** A fresh mixer — muted, master up, channels at their defaults. */
export function createMixer() {
  return { muted: true, master: 1, channels: { ...DEFAULT_GAINS } };
}

/** Flip mute (the one pause-menu toggle). */
export function toggleMute(mixer) {
  return { ...mixer, muted: !mixer.muted };
}

/** Set the master level, clamped. */
export function setMaster(mixer, gain) {
  return { ...mixer, master: clamp01(gain) };
}

/** Set a channel gain, clamped. An unknown channel is ignored. */
export function setChannel(mixer, name, gain) {
  if (!CHANNELS.includes(name)) return mixer;
  return { ...mixer, channels: { ...mixer.channels, [name]: clamp01(gain) } };
}

/** The gain the audio graph should apply to a channel right now. */
export function effectiveGain(mixer, name) {
  if (mixer.muted) return 0;
  if (!CHANNELS.includes(name)) return 0;
  return clamp01(mixer.master) * clamp01(mixer.channels[name]);
}

/** Every channel's effective gain, for the render graph. */
export function mixSnapshot(mixer) {
  const out = {};
  for (const name of CHANNELS) out[name] = effectiveGain(mixer, name);
  return out;
}
