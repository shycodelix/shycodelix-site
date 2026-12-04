//! Pixel work, on raw RGBA.
//!
//! The operations are the ones the workbench already did in JavaScript, in the
//! same order and with the same numbers, so switching engines changes the
//! timing and not the picture: pixelate by block average, simulate a form of
//! colour blindness with the matrices `lib/color.js` uses, then dither.

use std::collections::HashMap;
use wasm_bindgen::prelude::*;

const BAYER: [[f32; 4]; 4] = [
    [0.0, 8.0, 2.0, 10.0],
    [12.0, 4.0, 14.0, 6.0],
    [3.0, 11.0, 1.0, 9.0],
    [15.0, 7.0, 13.0, 5.0],
];

// The same three matrices as `BLIND` in lib/color.js, so a simulation looks the
// same whichever engine ran it.
const PROTAN: [[f32; 3]; 3] = [[0.567, 0.433, 0.0], [0.558, 0.442, 0.0], [0.0, 0.242, 0.758]];
const DEUTAN: [[f32; 3]; 3] = [[0.625, 0.375, 0.0], [0.7, 0.3, 0.0], [0.0, 0.3, 0.7]];
const TRITAN: [[f32; 3]; 3] = [[0.95, 0.05, 0.0], [0.0, 0.433, 0.567], [0.0, 0.475, 0.525]];

fn pixelate(data: &mut [u8], width: usize, height: usize, block: usize) {
    if block <= 1 {
        return;
    }
    let mut y = 0;
    while y < height {
        let mut x = 0;
        while x < width {
            let mut sum = [0u32; 3];
            let mut count = 0u32;
            let mut dy = 0;
            while dy < block && y + dy < height {
                let mut dx = 0;
                while dx < block && x + dx < width {
                    let at = ((y + dy) * width + x + dx) * 4;
                    sum[0] += data[at] as u32;
                    sum[1] += data[at + 1] as u32;
                    sum[2] += data[at + 2] as u32;
                    count += 1;
                    dx += 1;
                }
                dy += 1;
            }
            if count > 0 {
                let average = [
                    (sum[0] as f32 / count as f32).round() as u8,
                    (sum[1] as f32 / count as f32).round() as u8,
                    (sum[2] as f32 / count as f32).round() as u8,
                ];
                let mut dy = 0;
                while dy < block && y + dy < height {
                    let mut dx = 0;
                    while dx < block && x + dx < width {
                        let at = ((y + dy) * width + x + dx) * 4;
                        data[at] = average[0];
                        data[at + 1] = average[1];
                        data[at + 2] = average[2];
                        dx += 1;
                    }
                    dy += 1;
                }
            }
            x += block;
        }
        y += block;
    }
}

fn blind(data: &mut [u8], kind: u32) {
    if kind == 0 {
        return;
    }
    let matrix: Option<&[[f32; 3]; 3]> = match kind {
        1 => Some(&PROTAN),
        2 => Some(&DEUTAN),
        3 => Some(&TRITAN),
        _ => None,
    };
    let mut at = 0;
    while at + 3 < data.len() {
        let r = data[at] as f32;
        let g = data[at + 1] as f32;
        let b = data[at + 2] as f32;
        if let Some(rows) = matrix {
            for row in 0..3 {
                let value = rows[row][0] * r + rows[row][1] * g + rows[row][2] * b;
                data[at + row] = value.round().clamp(0.0, 255.0) as u8;
            }
        } else {
            // Achromatopsia: one luminance, in all three channels.
            let value = (0.2126 * r + 0.7152 * g + 0.0722 * b).round().clamp(0.0, 255.0) as u8;
            data[at] = value;
            data[at + 1] = value;
            data[at + 2] = value;
        }
        at += 4;
    }
}

fn dither(data: &mut [u8], width: usize, height: usize, mode: u32) {
    match mode {
        1 => {
            for y in 0..height {
                for x in 0..width {
                    let at = (y * width + x) * 4;
                    let threshold = BAYER[y & 3][x & 3] / 16.0 * 255.0;
                    for channel in 0..3 {
                        data[at + channel] = if data[at + channel] as f32 > threshold { 255 } else { 0 };
                    }
                }
            }
        }
        2 => {
            let mut grey = vec![0f32; width * height];
            for pixel in 0..width * height {
                grey[pixel] = 0.2126 * data[pixel * 4] as f32
                    + 0.7152 * data[pixel * 4 + 1] as f32
                    + 0.0722 * data[pixel * 4 + 2] as f32;
            }
            for y in 0..height {
                for x in 0..width {
                    let at = y * width + x;
                    let old = grey[at];
                    let next = if old < 128.0 { 0.0 } else { 255.0 };
                    let error = old - next;
                    if x + 1 < width {
                        grey[at + 1] += error * 7.0 / 16.0;
                    }
                    if y + 1 < height {
                        if x > 0 {
                            grey[at + width - 1] += error * 3.0 / 16.0;
                        }
                        grey[at + width] += error * 5.0 / 16.0;
                        if x + 1 < width {
                            grey[at + width + 1] += error / 16.0;
                        }
                    }
                    data[at * 4] = next as u8;
                    data[at * 4 + 1] = next as u8;
                    data[at * 4 + 2] = next as u8;
                }
            }
        }
        _ => {}
    }
}

/// Pixelate, simulate, dither — one call, one transfer, in the order the tool
/// applies them. `blind`: 0 none, 1 protan, 2 deutan, 3 tritan, 4 achromatopsia.
/// `dither`: 0 none, 1 ordered, 2 Floyd–Steinberg.
#[wasm_bindgen]
pub fn pipeline(mut rgba: Vec<u8>, width: u32, height: u32, block: u32, blind_kind: u32, dither_mode: u32) -> Vec<u8> {
    let w = width as usize;
    let h = height as usize;
    if w == 0 || h == 0 || rgba.len() < w * h * 4 {
        return Vec::new();
    }
    pixelate(&mut rgba, w, h, block as usize);
    blind(&mut rgba, blind_kind);
    dither(&mut rgba, w, h, dither_mode);
    rgba
}

/// The tightest box that still has a pixel above the alpha threshold, as
/// `[x, y, w, h]`; empty when the picture is entirely transparent.
#[wasm_bindgen]
pub fn trim_box(rgba: &[u8], width: u32, height: u32) -> Vec<u32> {
    let w = width as usize;
    let h = height as usize;
    if w == 0 || h == 0 || rgba.len() < w * h * 4 {
        return Vec::new();
    }
    let mut x0 = w;
    let mut y0 = h;
    let mut x1 = 0usize;
    let mut y1 = 0usize;
    let mut found = false;
    for y in 0..h {
        for x in 0..w {
            if rgba[(y * w + x) * 4 + 3] > 8 {
                found = true;
                if x < x0 { x0 = x; }
                if y < y0 { y0 = y; }
                if x > x1 { x1 = x; }
                if y > y1 { y1 = y; }
            }
        }
    }
    if !found {
        return Vec::new();
    }
    vec![x0 as u32, y0 as u32, (x1 - x0 + 1) as u32, (y1 - y0 + 1) as u32]
}

/// The most common colours, coarsened to 32 levels a channel, as flat
/// `[r, g, b, count, …]` quads, worst last.
#[wasm_bindgen]
pub fn palette(rgba: &[u8], max_colors: u32) -> Vec<u32> {
    let mut buckets: HashMap<u32, u32> = HashMap::new();
    let mut at = 0;
    while at + 3 < rgba.len() {
        if rgba[at + 3] > 16 {
            let r = rgba[at] & 0b1110_0000;
            let g = rgba[at + 1] & 0b1110_0000;
            let b = rgba[at + 2] & 0b1110_0000;
            let key = ((r as u32) << 16) | ((g as u32) << 8) | b as u32;
            *buckets.entry(key).or_insert(0) += 1;
        }
        at += 4;
    }
    let mut list: Vec<(u32, u32)> = buckets.into_iter().collect();
    list.sort_by(|a, b| b.1.cmp(&a.1));
    let take = max_colors.max(1) as usize;
    let mut out = Vec::with_capacity(take * 4);
    for (key, count) in list.into_iter().take(take) {
        out.push((key >> 16) & 0xff);
        out.push((key >> 8) & 0xff);
        out.push(key & 0xff);
        out.push(count);
    }
    out
}
