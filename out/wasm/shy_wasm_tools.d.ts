/* tslint:disable */
/* eslint-disable */

/**
 * The ABI this module was built against. The page compares it with the one in
 * `public/tools/protocol.js` and falls back rather than calling into a module
 * whose argument list moved under it.
 */
export function abi_version(): number;

export function diff_lines(before: string, after: string): string;

/**
 * Assemble JPEG images into a PDF. `size` is 0 for A4, 1 for Letter, or 2 for
 * each image's own pixel dimensions at 72 dpi. Invalid parallel arrays return
 * an empty buffer; the caller treats that as an engine error and uses its JS
 * writer instead.
 */
export function images_to_pdf(data: Uint8Array | number[], offsets: Uint32Array | number[], lengths: Uint32Array | number[], widths: Uint32Array | number[], heights: Uint32Array | number[], size: number, margin: number): Uint8Array;

/**
 * The most common colours, coarsened to 32 levels a channel, as flat
 * `[r, g, b, count, …]` quads, worst last.
 */
export function palette(rgba: Uint8Array | number[], max_colors: number): Uint32Array;

/**
 * Whether the bytes start with a PDF header, which is cheaper than parsing and
 * is what a file input already promised.
 */
export function pdf_looks_valid(bytes: Uint8Array | number[]): boolean;

/**
 * The page count, or 0 when the file is not a readable PDF.
 */
export function pdf_pages(bytes: Uint8Array | number[]): number;

/**
 * One peak a bucket, and the overall peak as the last value: `buckets + 1`
 * floats. The last one is what a caller normalises against.
 */
export function peaks(samples: Float32Array | number[], buckets: number): Float32Array;

/**
 * Pixelate, simulate, dither — one call, one transfer, in the order the tool
 * applies them. `blind`: 0 none, 1 protan, 2 deutan, 3 tritan, 4 achromatopsia.
 * `dither`: 0 none, 1 ordered, 2 Floyd–Steinberg.
 */
export function pipeline(rgba: Uint8Array | number[], width: number, height: number, block: number, blind_kind: number, dither_mode: number): Uint8Array;

/**
 * `SRT` to `VTT`, in Rust, because a caption track is a text transform and a
 * subtitle file is often longer than the screen.
 */
export function srt_to_vtt(input: string): string;

/**
 * The tightest box that still has a pixel above the alpha threshold, as
 * `[x, y, w, h]`; empty when the picture is entirely transparent.
 */
export function trim_box(rgba: Uint8Array | number[], width: number, height: number): Uint32Array;

/**
 * The window between `start` and `end` seconds, faded at either end, as a
 * mono 16-bit WAV. `end` of 0 means the end of the file; a start past the end
 * is a moment of silence, because a slider dragged too far is a person.
 */
export function trim_wav(samples: Float32Array | number[], sample_rate: number, start: number, end: number, fade_in: number, fade_out: number): Uint8Array;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly abi_version: () => number;
    readonly diff_lines: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly images_to_pdf: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => void;
    readonly palette: (a: number, b: number, c: number, d: number) => void;
    readonly pdf_looks_valid: (a: number, b: number) => number;
    readonly pdf_pages: (a: number, b: number) => number;
    readonly peaks: (a: number, b: number, c: number, d: number) => void;
    readonly pipeline: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => void;
    readonly srt_to_vtt: (a: number, b: number, c: number) => void;
    readonly trim_box: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly trim_wav: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => void;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
    readonly __wbindgen_export: (a: number, b: number) => number;
    readonly __wbindgen_export2: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_export3: (a: number, b: number, c: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
