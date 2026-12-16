//! PDF inspection and assembly, without a parser on the browser's main thread.
//!
//! Page counting uses `lopdf`, which understands compressed cross-reference
//! streams. The image writer keeps the JPEG bytes the browser already made and
//! writes a small object tree and xref table around them.

use wasm_bindgen::prelude::*;

/// The page count, or 0 when the file is not a readable PDF.
#[wasm_bindgen]
pub fn pdf_pages(bytes: &[u8]) -> u32 {
    match lopdf::Document::load_mem(bytes) {
        Ok(document) => document.get_pages().len() as u32,
        Err(_) => 0,
    }
}

/// Whether the bytes start with a PDF header, which is cheaper than parsing and
/// is what a file input already promised.
#[wasm_bindgen]
pub fn pdf_looks_valid(bytes: &[u8]) -> bool {
    bytes.starts_with(b"%PDF-")
}

fn push_object(output: &mut Vec<u8>, offsets: &mut Vec<usize>, number: usize, body: &[u8]) {
    offsets[number] = output.len();
    output.extend_from_slice(format!("{number} 0 obj\n").as_bytes());
    output.extend_from_slice(body);
    output.extend_from_slice(b"\nendobj\n");
}

/// Assemble JPEG images into a PDF. `size` is 0 for A4, 1 for Letter, or 2 for
/// each image's own pixel dimensions at 72 dpi. Invalid parallel arrays return
/// an empty buffer; the caller treats that as an engine error and uses its JS
/// writer instead.
#[wasm_bindgen]
pub fn images_to_pdf(
    data: &[u8],
    offsets: Vec<u32>,
    lengths: Vec<u32>,
    widths: Vec<u32>,
    heights: Vec<u32>,
    size: u32,
    margin: f64,
) -> Vec<u8> {
    let count = offsets.len();
    if count == 0 || lengths.len() != count || widths.len() != count || heights.len() != count {
        return Vec::new();
    }

    let mut images = Vec::with_capacity(count);
    for index in 0..count {
        let start = offsets[index] as usize;
        let Some(end) = start.checked_add(lengths[index] as usize) else {
            return Vec::new();
        };
        if end > data.len() {
            return Vec::new();
        }
        images.push((
            &data[start..end],
            widths[index].max(1),
            heights[index].max(1),
        ));
    }

    let object_count = 2 + count * 3;
    let mut output = b"%PDF-1.4\n%\xE2\xE3\xCF\xD3\n".to_vec();
    let mut offsets = vec![0; object_count + 1];
    push_object(&mut output, &mut offsets, 1, b"<< /Type /Catalog /Pages 2 0 R >>");

    let kids = (0..count)
        .map(|index| format!("{} 0 R", 3 + index * 3))
        .collect::<Vec<_>>()
        .join(" ");
    push_object(
        &mut output,
        &mut offsets,
        2,
        format!("<< /Type /Pages /Kids [{kids}] /Count {count} >>").as_bytes(),
    );

    for (index, (jpeg, width, height)) in images.iter().enumerate() {
        let page = 3 + index * 3;
        let content = page + 1;
        let image = page + 2;
        // The pixel size, as the page fits it; the object header below keeps
        // the integers it was given, because /Width is a count, not a measure.
        let width_px = *width as f64;
        let height_px = *height as f64;
        let (page_width, page_height) = match size {
            0 => (595.28, 841.89),
            1 => (612.0, 792.0),
            _ => (width_px, height_px),
        };

        let mut draw_width = width_px;
        let mut draw_height = height_px;
        let mut left = 0.0;
        let mut bottom = 0.0;
        if size <= 1 {
            let usable_width = (page_width - margin * 2.0).max(1.0);
            let usable_height = (page_height - margin * 2.0).max(1.0);
            let scale = (usable_width / width_px).min(usable_height / height_px);
            draw_width = width_px * scale;
            draw_height = height_px * scale;
            left = (page_width - draw_width) / 2.0;
            bottom = (page_height - draw_height) / 2.0;
        }

        let page_body = format!(
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {page_width:.2} {page_height:.2}] \
             /Resources << /XObject << /Im0 {image} 0 R >> >> /Contents {content} 0 R >>"
        );
        push_object(&mut output, &mut offsets, page, page_body.as_bytes());

        let stream = format!(
            "q\n{draw_width:.2} 0 0 {draw_height:.2} {left:.2} {bottom:.2} cm\n/Im0 Do\nQ\n"
        );
        let content_body = format!("<< /Length {} >>\nstream\n{}endstream", stream.len(), stream);
        push_object(&mut output, &mut offsets, content, content_body.as_bytes());

        let image_header = format!(
            "<< /Type /XObject /Subtype /Image /Width {} /Height {} \
             /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length {} >>\nstream\n",
            *width as u32,
            *height as u32,
            jpeg.len()
        );
        offsets[image] = output.len();
        output.extend_from_slice(format!("{image} 0 obj\n").as_bytes());
        output.extend_from_slice(image_header.as_bytes());
        output.extend_from_slice(jpeg);
        output.extend_from_slice(b"\nendstream\nendobj\n");
    }

    let xref_at = output.len();
    output.extend_from_slice(format!("xref\n0 {}\n0000000000 65535 f \n", object_count + 1).as_bytes());
    for offset in offsets.iter().skip(1) {
        output.extend_from_slice(format!("{offset:010} 00000 n \n").as_bytes());
    }
    output.extend_from_slice(
        format!(
            "trailer\n<< /Size {} /Root 1 0 R >>\nstartxref\n{xref_at}\n%%EOF\n",
            object_count + 1
        )
        .as_bytes(),
    );
    output
}
