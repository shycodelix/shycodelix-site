//! The compute half of the Shycodelix workbench.
//!
//! Every function here works on buffers the page already has: an `ImageData`
//! the canvas decoded, the samples an `<audio>` element gave up, the text in a
//! textarea, the bytes of a PDF the visitor chose. Nothing opens a file, nothing
//! writes one, and nothing leaves the tab — the module is compiled to
//! WebAssembly and instantiated inside the workbench's own worker, which has no
//! fetch of its own beyond the `.wasm` beside it.
//!
//! The JS fallback in `public/tools/engines.js` mirrors each of these closely
//! enough that a build without the wasm artifact still works; the contract is
//! the shape of the result, not an identical byte for byte. Where rounding
//! differs (a `Uint8ClampedArray` rounds half to even, Rust rounds half away
//! from zero) the difference is one level on one channel of one pixel.

use wasm_bindgen::prelude::*;

mod audio_ops;
mod diff_ops;
mod image_ops;
mod pdf_ops;

pub use audio_ops::*;
pub use diff_ops::*;
pub use image_ops::*;
pub use pdf_ops::*;

/// The ABI this module was built against. The page compares it with the one in
/// `public/tools/protocol.js` and falls back rather than calling into a module
/// whose argument list moved under it.
#[wasm_bindgen]
pub fn abi_version() -> u32 {
    1
}
