//! The operations, tested where Rust can run them.
//!
//! The wasm build proves the crate compiles; these prove the numbers. Both are
//! in `.github/workflows/wasm.yml`, because this repository is written on a
//! machine with no Rust on it, and a test that only exists on a laptop is not a
//! test. The JS fallback is held to the same results by `scripts/test-wasm.mjs`.

use shy_wasm_tools as engine;

#[test]
fn with_every_stage_off_the_pipeline_is_the_picture() {
    let source = vec![10, 20, 30, 255, 40, 50, 60, 255];
    let out = engine::pipeline(source.clone(), 2, 1, 1, 0, 0);
    assert_eq!(out, source);
}

#[test]
fn a_block_takes_the_average_of_its_pixels() {
    // A 2×2 of two black and two 200s: pixelation is an average, not a corner.
    let source = vec![
        0, 0, 0, 255, 0, 0, 0, 255,
        200, 200, 200, 255, 200, 200, 200, 255,
    ];
    let out = engine::pipeline(source, 2, 2, 2, 0, 0);
    assert_eq!(out[0], 100, "the block average should be 100");
    assert_eq!(out[4], 100, "every pixel in the block takes the average");
    assert_eq!(out[15], 255, "alpha is left alone");
}

#[test]
fn ordered_dithering_leaves_only_black_and_white() {
    let mut source = Vec::new();
    for y in 0..4u8 {
        for x in 0..4u8 {
            source.extend_from_slice(&[x * 40, y * 40, 128, 255]);
        }
    }
    let out = engine::pipeline(source, 4, 4, 1, 0, 1);
    for pixel in out.chunks(4) {
        for channel in &pixel[..3] {
            assert!(*channel == 0 || *channel == 255, "channel {channel} survived the dither");
        }
    }
}

#[test]
fn a_shifted_picture_keeps_its_brightness() {
    // Floyd–Steinberg is an error diffusion: the total should survive it.
    let mut source = Vec::new();
    for x in 0..8u8 {
        source.extend_from_slice(&[x * 32, x * 32, x * 32, 255]);
    }
    let before: u32 = source.chunks(4).map(|p| p[0] as u32).sum();
    let out = engine::pipeline(source, 8, 1, 1, 0, 2);
    let after: u32 = out.chunks(4).map(|p| p[0] as u32).sum();
    let delta = before.abs_diff(after);
    assert!(delta * 4 < before, "the dither moved the average too far ({before} → {after})");
}

#[test]
fn the_trim_box_is_the_picture_not_the_canvas() {
    let mut rgba = vec![0u8; 4 * 4 * 4];
    // One opaque pixel at (2, 1).
    let at = (1 * 4 + 2) * 4;
    rgba[at + 3] = 255;
    assert_eq!(engine::trim_box(&rgba, 4, 4), vec![2, 1, 1, 1]);
    assert!(engine::trim_box(&vec![0u8; 4 * 4 * 4], 4, 4).is_empty());
}

#[test]
fn peaks_end_with_the_loudest_sample() {
    let samples = [0.25f32, -1.0, 0.5, 0.0];
    let out = engine::peaks(&samples, 2);
    assert_eq!(out.len(), 3);
    assert_eq!(out[0], 1.0);
    assert_eq!(out[1], 0.5);
    assert_eq!(out[2], 1.0);
}

#[test]
fn a_trimmed_wav_is_a_wav() {
    let samples = vec![0.5f32; 100];
    let wav = engine::trim_wav(&samples, 10, 1.0, 2.0, 0.1, 0.1);
    assert_eq!(wav.len(), 44 + 20, "ten frames at one channel, sixteen bits");
    assert_eq!(&wav[0..4], b"RIFF".as_slice());
    assert_eq!(&wav[8..12], b"WAVE".as_slice());
    assert_eq!(&wav[36..40], b"data".as_slice());
}

#[test]
fn a_start_past_the_end_is_a_header_and_no_samples() {
    let wav = engine::trim_wav(&vec![0f32; 10], 10, 5.0, 0.0, 0.0, 0.0);
    assert_eq!(wav.len(), 44);
}

#[test]
fn srt_becomes_webvtt() {
    let vtt = engine::srt_to_vtt("1\n00:00:01,000 --> 00:00:02,500\nHello\n");
    assert!(vtt.starts_with("WEBVTT"));
    assert!(vtt.contains("00:00:01.000 --> 00:00:02.500"));
    assert!(vtt.contains("Hello"));
}

#[test]
fn the_pdf_check_reads_the_header_and_nothing_else() {
    assert!(engine::pdf_looks_valid(b"%PDF-1.7\n"));
    assert!(!engine::pdf_looks_valid(b"<html>"));
    assert_eq!(engine::pdf_pages(b"not a pdf"), 0);
}

#[test]
fn a_diff_reports_the_changed_line_once_each_way() {
    let text = engine::diff_lines("one\ntwo", "one\nTWO");
    let rows: Vec<&str> = text.lines().collect();
    assert_eq!(rows[0], " one");
    assert!(rows.iter().any(|row| *row == "-two"));
    assert!(rows.iter().any(|row| *row == "+TWO"));
}#[test]
fn images_to_pdf_round_trips_through_lopdf_with_jpeg_passthrough() {
    let jpeg = [0xff, 0xd8, 0x11, 0x22, 0xff, 0xd9];
    let mut data = jpeg.to_vec();
    let second_offset = data.len() as u32;
    data.extend_from_slice(&jpeg);
    let pdf = engine::images_to_pdf(
        &data,
        vec![0, second_offset],
        vec![jpeg.len() as u32; 2],
        vec![640, 800],
        vec![480, 600],
        0,
        24.0,
    );

    let document = lopdf::Document::load_mem(&pdf).expect("the generated xref must parse");
    assert_eq!(document.get_pages().len(), 2);
    let text = String::from_utf8_lossy(&pdf);
    assert_eq!(text.matches("/Filter /DCTDecode").count(), 2);
    assert!(pdf.windows(jpeg.len()).filter(|window| *window == &jpeg[..]).count() >= 2);
}
