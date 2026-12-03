/* ---------------------------------------------------------------------------
 * A WAV file, and the trim that goes in front of it.
 *
 * 16-bit PCM is the one audio format a browser can write without an encoder and
 * every editor can open, so a trim here is: take the samples between two times,
 * fade the ends if asked, and write a 44-byte header in front of them.
 * --------------------------------------------------------------------------- */

/** Interleaved 16-bit PCM. `channels` are Float32Arrays of the same length. */
export function encodeWav(channels, sampleRate = 44100) {
  const list = (channels || []).filter((channel) => channel && channel.length);
  if (!list.length) throw new Error("There is no audio to write.");
  const length = Math.min(...list.map((channel) => channel.length));
  const count = list.length;
  const rate = Math.max(1, Math.round(Number(sampleRate) || 44100));
  const bytes = new Uint8Array(44 + length * count * 2);
  const view = new DataView(bytes.buffer);

  const text = (at, value) => {
    for (let i = 0; i < value.length; i += 1) bytes[at + i] = value.charCodeAt(i);
  };

  text(0, "RIFF");
  view.setUint32(4, 36 + length * count * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true); // the fmt chunk is 16 bytes
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, count, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * count * 2, true); // bytes a second
  view.setUint16(32, count * 2, true); // bytes a frame
  view.setUint16(34, 16, true); // bits a sample
  text(36, "data");
  view.setUint32(40, length * count * 2, true);

  let at = 44;
  for (let i = 0; i < length; i += 1) {
    for (let channel = 0; channel < count; channel += 1) {
      const value = Math.max(-1, Math.min(1, list[channel][i] || 0));
      view.setInt16(at, value < 0 ? value * 0x8000 : value * 0x7fff, true);
      at += 2;
    }
  }
  return bytes;
}

/**
 * The samples between `start` and `end` seconds, with a linear fade at either
 * end. `end` of 0 (or anything past the file) means "to the end"; a start past
 * the end is a second of silence rather than an error, because a slider that is
 * dragged too far is a person, not a bug.
 */
export function trimSamples(data, sampleRate = 44100, { start = 0, end = 0, fadeIn = 0, fadeOut = 0 } = {}) {
  const rate = Math.max(1, Number(sampleRate) || 44100);
  const total = data?.length || 0;
  const from = Math.min(total, Math.max(0, Math.round((Number(start) || 0) * rate)));
  const to = end > 0 ? Math.min(total, Math.max(from, Math.round(end * rate))) : total;
  const out = Float32Array.from(data.subarray(from, to));
  const length = out.length;

  const fade = (seconds, atStart) => {
    const frames = Math.min(length, Math.max(0, Math.round((Number(seconds) || 0) * rate)));
    for (let i = 0; i < frames; i += 1) {
      const gain = frames === 1 ? 0 : i / (frames - 1);
      const index = atStart ? i : length - 1 - i;
      out[index] *= gain;
    }
  };
  fade(fadeIn, true);
  fade(fadeOut, false);
  return out;
}

/** The peak of a channel, so a caller can normalise without clipping. */
export function peakOf(data) {
  let peak = 0;
  for (const value of data || []) {
    const size = Math.abs(value);
    if (size > peak) peak = size;
  }
  return peak;
}

/** Scaled so the loudest sample sits at `target` (0.98 by default). */
export function normalise(data, target = 0.98) {
  const peak = peakOf(data);
  if (!peak) return Float32Array.from(data || []);
  const gain = Math.min(8, target / peak);
  return Float32Array.from(data, (value) => Math.max(-1, Math.min(1, value * gain)));
}
