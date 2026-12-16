//! Audio the browser already decoded.
//!
//! A waveform is a reduction, not a picture: the peak of every bucket is what a
//! timeline draws. The trim mirrors `lib/wav.js` exactly — the same window, the
//! same linear fades, the same 44-byte header — so a file exported here opens
//! where the JS path left off.

use wasm_bindgen::prelude::*;

/// One peak a bucket, and the overall peak as the last value: `buckets + 1`
/// floats. The last one is what a caller normalises against.
#[wasm_bindgen]
pub fn peaks(samples: &[f32], buckets: u32) -> Vec<f32> {
    let count = buckets.max(1) as usize;
    let mut out = vec![0f32; count + 1];
    if samples.is_empty() {
        return out;
    }
    let per = ((samples.len() as f32 / count as f32).ceil() as usize).max(1);
    let mut overall = 0f32;
    for (index, value) in samples.iter().enumerate() {
        let size = value.abs();
        if size > overall {
            overall = size;
        }
        let bucket = (index / per).min(count - 1);
        if size > out[bucket] {
            out[bucket] = size;
        }
    }
    out[count] = overall;
    out
}

fn wav_bytes(samples: &[f32], sample_rate: u32) -> Vec<u8> {
    let rate = sample_rate.max(1);
    let frames = samples.len();
    let data_len = (frames * 2) as u32;
    let mut out = Vec::with_capacity(44 + data_len as usize);
    out.extend_from_slice(b"RIFF");
    out.extend_from_slice(&(36 + data_len).to_le_bytes());
    out.extend_from_slice(b"WAVE");
    out.extend_from_slice(b"fmt ");
    out.extend_from_slice(&16u32.to_le_bytes());
    out.extend_from_slice(&1u16.to_le_bytes()); // PCM
    out.extend_from_slice(&1u16.to_le_bytes()); // mono
    out.extend_from_slice(&rate.to_le_bytes());
    out.extend_from_slice(&(rate * 2).to_le_bytes()); // bytes a second
    out.extend_from_slice(&2u16.to_le_bytes()); // bytes a frame
    out.extend_from_slice(&16u16.to_le_bytes()); // bits a sample
    out.extend_from_slice(b"data");
    out.extend_from_slice(&data_len.to_le_bytes());
    for value in samples {
        let clamped = value.clamp(-1.0, 1.0);
        let scaled = if clamped < 0.0 { clamped * 32768.0 } else { clamped * 32767.0 };
        out.extend_from_slice(&(scaled as i16).to_le_bytes());
    }
    out
}

/// The window between `start` and `end` seconds, faded at either end, as a
/// mono 16-bit WAV. `end` of 0 means the end of the file; a start past the end
/// is a moment of silence, because a slider dragged too far is a person.
#[wasm_bindgen]
pub fn trim_wav(samples: &[f32], sample_rate: u32, start: f32, end: f32, fade_in: f32, fade_out: f32) -> Vec<u8> {
    let rate = sample_rate.max(1);
    let total = samples.len();
    let from = (((start.max(0.0) * rate as f32).round() as usize)).min(total);
    let to = if end > 0.0 {
        (((end * rate as f32).round() as usize).max(from)).min(total)
    } else {
        total
    };
    let mut window = samples[from..to].to_vec();
    let length = window.len();

    let frames = |seconds: f32| -> usize {
        if seconds <= 0.0 {
            0
        } else {
            ((seconds * rate as f32).round() as usize).min(length)
        }
    };

    let head = frames(fade_in);
    for index in 0..head {
        let gain = if head == 1 { 0.0 } else { index as f32 / (head - 1) as f32 };
        window[index] *= gain;
    }
    let tail = frames(fade_out);
    for index in 0..tail {
        let gain = if tail == 1 { 0.0 } else { index as f32 / (tail - 1) as f32 };
        window[length - 1 - index] *= gain;
    }

    wav_bytes(&window, rate)
}

/// `SRT` to `VTT`, in Rust, because a caption track is a text transform and a
/// subtitle file is often longer than the screen.
#[wasm_bindgen]
pub fn srt_to_vtt(input: &str) -> String {
    let mut out = String::from("WEBVTT\n\n");
    for line in input.replace("\r\n", "\n").lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.chars().all(|c| c.is_ascii_digit()) {
            continue;
        }
        if let Some(rest) = trimmed.strip_prefix("-->") {
            out.push_str("-->");
            out.push_str(rest);
            out.push('\n');
            continue;
        }
        if let Some((from, to)) = trimmed.split_once("-->") {
            out.push_str(&from.trim().replace(',', "."));
            out.push_str(" --> ");
            out.push_str(&to.trim().replace(',', "."));
            out.push('\n');
            continue;
        }
        out.push_str(line);
        out.push('\n');
    }
    out
}
