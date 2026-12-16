//! Line diffs for large pasted text.
//!
//! `similar` is Myers with a size cap, which is the difference between a
//! 20,000-line config finishing and the tab locking up. The result is one row a
//! line — a kind character, then the text — because that crosses the worker
//! boundary as one string instead of an object per row.

use wasm_bindgen::prelude::*;
use similar::{ChangeTag, TextDiff};

#[wasm_bindgen]
pub fn diff_lines(before: &str, after: &str) -> String {
    let diff = TextDiff::from_lines(before, after);
    let mut out = String::with_capacity(before.len() + after.len());
    for change in diff.iter_all_changes() {
        out.push(match change.tag() {
            ChangeTag::Delete => '-',
            ChangeTag::Insert => '+',
            ChangeTag::Equal => ' ',
        });
        out.push_str(change.value().trim_end_matches('\n'));
        out.push('\n');
    }
    out
}
