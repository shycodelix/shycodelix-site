//! What a PDF says about itself, without a pure-JS parser.
//!
//! The workbench only inspects here: how many pages, and whether the object
//! streams parse at all. Both answers come from `lopdf`, which understands
//! compressed cross-reference streams that a regex would get wrong. A file that
//! fails to parse answers 0 rather than raising: a damaged PDF is one of the
//! things a visitor can bring, and the tool says so in a sentence.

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
