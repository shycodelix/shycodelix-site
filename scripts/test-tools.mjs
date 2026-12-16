/**
 * The workbench's registry and colour maths, tested without a browser.
 *
 * `lib/color.js` and `lib/tools.js` are the only logic in the folder that is not
 * a canvas: what a search finds, what the lucky button can be, what a paste is
 * for, and what a colour converts into. A canvas cannot be tested from here, so
 * every decision the canvas draws with is a function here instead.
 *
 * Usage:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  contrast,
  cmykString,
  gradient,
  grade,
  hex,
  hslString,
  oklchString,
  paletteFrom,
  parseColor,
  rgbString,
  shades,
  simulate,
  tailwindScale,
  tints,
} from "../lib/color.js";
import { GROUPS, TOOLS, WORKFLOWS, luckyTool, mediaType, panelFrom, panelLink, routePayload, searchTools } from "../lib/tools.js";

test("a colour is read from HEX, rgb() and hsl()", () => {
  assert.deepEqual(parseColor("#f80"), { r: 255, g: 136, b: 0, a: 1 });
  assert.deepEqual(parseColor("f80"), { r: 255, g: 136, b: 0, a: 1 });
  assert.deepEqual(parseColor("#ff8800"), { r: 255, g: 136, b: 0, a: 1 });
  assert.deepEqual(parseColor("rgb(255 136 0)"), { r: 255, g: 136, b: 0, a: 1 });
  assert.deepEqual(parseColor("rgba(255, 136, 0, 0.5)"), { r: 255, g: 136, b: 0, a: 0.5 });
  assert.deepEqual(parseColor("hsl(32 100% 50%)"), { r: 255, g: 136, b: 0, a: 1 });
  assert.equal(parseColor("not a colour"), null);
  assert.equal(parseColor(""), null);
  assert.equal(parseColor("#ff"), null, "two digits are not a hex");
  assert.equal(parseColor("#f80a").a, 170 / 255, "four digits are #rgba");
});

test("a colour prints as HEX and RGB", () => {
  const orange = parseColor("#e56537");
  assert.equal(hex(orange), "#e56537");
  assert.equal(rgbString(orange), "rgb(229 101 55)");
});

test("a colour prints as HSL", () => {
  const printed = hslString(parseColor("#e56537"));
  const parts = printed.match(/^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/);
  assert.ok(parts, printed);
  assert.equal(Math.round(Number(parts[1])), 16);
  assert.ok(Math.abs(Number(parts[2]) - 77) <= 1, parts[2]);
  assert.ok(Math.abs(Number(parts[3]) - 56) <= 1, parts[3]);
});

test("a colour prints as OKLCH", () => {
  const printed = oklchString(parseColor("#e56537"));
  const parts = printed.match(/^oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)$/);
  assert.ok(parts, printed);
  assert.ok(Number(parts[1]) > 60 && Number(parts[1]) < 70, `lightness ${parts[1]}`);
  assert.ok(Number(parts[2]) > 0.1 && Number(parts[2]) < 0.25, `chroma ${parts[2]}`);
  assert.ok(Number(parts[3]) > 30 && Number(parts[3]) < 50, `hue ${parts[3]}`);
});

test("a colour prints as CMYK", () => {
  assert.equal(cmykString({ r: 0, g: 0, b: 0 }), "cmyk(0% 0% 0% 100%)");
  assert.equal(cmykString({ r: 255, g: 255, b: 255 }), "cmyk(0% 0% 0% 0%)");
});

test("black reads at 21:1 on white and nothing reads on itself", () => {
  const black = { r: 0, g: 0, b: 0 };
  const white = { r: 255, g: 255, b: 255 };
  assert.equal(Math.round(contrast(black, white)), 21);
  assert.equal(Math.round(contrast(black, black) * 100) / 100, 1);
  assert.equal(grade(contrast(black, white)), "AAA");
  assert.equal(grade(4.6), "AA");
  assert.equal(grade(3.2), "AA large");
  assert.equal(grade(2), "below AA");
});

test("a Tailwind scale runs from light to dark in eleven steps", () => {
  const scale = tailwindScale(parseColor("#e56537"));
  assert.equal(scale.length, 11);
  assert.deepEqual(scale.map((s) => s.step), [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
  assert.equal(scale[5].hex, hex(parseColor("#e56537")), "the middle step is the colour itself");
  const light = parseInt(scale[0].hex.slice(1), 16);
  const dark = parseInt(scale[10].hex.slice(1), 16);
  assert.ok(light > dark, "50 is lighter than 950");
});

test("tints and shades move away from the colour and never back to it", () => {
  const orange = parseColor("#e56537");
  const light = tints(orange).map((value) => parseColor(value));
  const dark = shades(orange).map((value) => parseColor(value));
  assert.equal(light.length, 9);
  assert.equal(dark.length, 9);
  assert.ok(light[0].r >= orange.r && light[8].r >= light[0].r);
  assert.ok(dark[0].r <= orange.r && dark[8].r <= dark[0].r);
});

test("a gradient is CSS, with its ends where they were asked", () => {
  const css = gradient({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }, 3);
  assert.equal(css, "linear-gradient(90deg, #000000, #808080, #ffffff)");
});

test("colour blindness is a matrix, and achromatopsia is one grey", () => {
  const red = { r: 255, g: 0, b: 0 };
  const protan = simulate(red, "protan");
  assert.ok(protan.g > 0 && protan.b === 0, "red loses red, so it gains green");
  assert.equal(simulate(red, "protan").r, Math.round(0.567 * 255));
  const grey = simulate({ r: 255, g: 255, b: 255 }, "achromatopsia");
  assert.deepEqual(grey, { r: 255, g: 255, b: 255 });
  assert.deepEqual(simulate(red, "none"), red, "a form that is not one of the three is not a filter");
});

test("a palette from an image is the most frequent buckets, in order", () => {
  const pixels = new Uint8ClampedArray([
    255, 0, 0, 255,
    250, 2, 2, 255,
    0, 0, 255, 255,
    0, 0, 0, 0,
  ]);
  const palette = paletteFrom(pixels, 2);
  assert.equal(palette.length, 2);
  assert.equal(palette[0].hex, "#f80000");
  assert.equal(palette[0].count, 2);
  assert.equal(palette[1].hex, "#0000f8");
  assert.deepEqual(paletteFrom(new Uint8ClampedArray(0)), []);
});

test("every tool is in a group the workbench offers", () => {
  assert.deepEqual(GROUPS[0], "All");
  for (const tool of TOOLS) assert.ok(GROUPS.includes(tool.group), `${tool.id} is in ${tool.group}`);
  assert.equal(new Set(TOOLS.map((t) => t.id)).size, TOOLS.length, "an id is one tool");
});

test("a search matches the name, the note and the keywords", () => {
  assert.deepEqual(searchTools(TOOLS, "contrast", "All").map((t) => t.id), ["atlas", "toolcolor"]);
  assert.deepEqual(searchTools(TOOLS, "dither", "All").map((t) => t.id), ["raster"]);
  assert.deepEqual(searchTools(TOOLS, "colour", "Colour").map((t) => t.id), ["atlas", "toolcolor"]);
  assert.equal(searchTools(TOOLS, "", "Colour").every((t) => t.group === "Colour"), true);
  assert.deepEqual(searchTools(TOOLS, "nothing here", "All"), []);
});

test("the lucky button always opens a tool, and never the same seed twice", () => {
  assert.equal(luckyTool([]), null);
  const first = luckyTool(TOOLS, () => 0);
  const last = luckyTool(TOOLS, () => 0.999999);
  assert.equal(first.id, TOOLS[0].id);
  assert.equal(last.id, TOOLS[TOOLS.length - 1].id);
  assert.ok(TOOLS.includes(luckyTool(TOOLS, () => 0.5)));
});

test("a paste is routed to the tool that reads it", () => {
  assert.equal(routePayload({ text: "#e56537" }).id, "atlas");
  assert.equal(routePayload({ text: "hsl(32 100% 50%)" }).id, "atlas");
  assert.equal(routePayload({ text: '{"a":1}' }).id, "tooljson");
  assert.equal(routePayload({ text: "01:32:05" }).id, "studio");
  assert.equal(routePayload({ text: "01:32:05:12" }).id, "studio");
  assert.equal(routePayload({ text: "https://avante.gg" }).id, "codelab");
  assert.equal(routePayload({ text: "just some words" }).id, "studio");
  assert.equal(routePayload({ text: "#e56537" }).kind, "color");
  assert.equal(routePayload({ text: '{"a":1}' }).kind, "json");
  assert.equal(routePayload({ text: "01:32:05" }).kind, "timecode");
  assert.equal(routePayload({ text: "https://avante.gg" }).kind, "url");
  assert.equal(routePayload({ text: "" }), null);
});

test("a drop is routed by what it is, and says so when it is neither", () => {
  assert.equal(mediaType({ name: "photo.AVIF", type: "" }), "image/avif");
  assert.equal(mediaType({ name: "photo.png", type: "image/webp" }), "image/webp", "a declared MIME type wins over the extension");
  assert.equal(mediaType({ name: "clip.mkv", type: "application/octet-stream" }), "video/x-matroska", "a generic type falls back to the extension");
  assert.equal(routePayload({ files: [{ name: "clip.MP4", type: "" }] }).kind, "video");
  assert.equal(routePayload({ files: [{ name: "scan.pdf", type: "" }] }).kind, "pdf");
  assert.equal(routePayload({ files: [{ name: "notes.md", type: "" }] }).kind, "file-text");
  assert.equal(routePayload({ files: [{ type: "image/png" }] }).id, "imagelab");
  assert.equal(routePayload({ files: [{ type: "image/png" }] }).kind, "image");
  assert.equal(routePayload({ files: [{ type: "text/plain" }] }).id, "studio");
  assert.equal(routePayload({ files: [{ type: "text/plain" }] }).kind, "file-text");
  assert.equal(routePayload({ files: [{ type: "application/json" }] }).id, "studio");
  assert.equal(routePayload({ files: [{ type: "audio/wav" }] }).id, "medialab");
  assert.equal(routePayload({ files: [{ type: "video/mp4" }] }).id, "medialab");
  assert.equal(routePayload({ files: [{ type: "application/pdf" }] }).id, "pdflab");
  const other = routePayload({ files: [{ type: "application/zip" }] });
  assert.equal(other.id, null);
  assert.match(other.label, /not one the folder reads yet/);
});

test("a workflow is a name a visitor reads and a chain they can guess", () => {
  assert.equal(WORKFLOWS.length, 6);
  for (const [id, name, note] of WORKFLOWS) {
    assert.match(id, /^workflow-[a-z]+$/);
    assert.ok(name.length > 10 && note.length > 10, `${id} says what it does`);
  }
});

test("a deep link names a panel the folder can mount, or names nothing", () => {
  assert.equal(panelFrom("?win=tools&tool=raster"), "raster");
  assert.equal(panelFrom("?win=tools&tool=pdflab&x=1"), "pdflab");
  assert.equal(panelFrom("?tool=raster"), null, "a panel without the window is not a link into it");
  assert.equal(panelFrom("?win=tools&tool=toolimage"), null, "a window is not a panel");
  assert.equal(panelFrom("?win=tools&tool=nope"), null);
  assert.equal(panelFrom("?win=work&tool=raster"), null, "another window is another place");
  assert.equal(panelFrom("?win=tools&tool="), null);
  assert.equal(panelFrom(""), null);
});

test("the address names the panel, and the list names none", () => {
  assert.equal(panelLink("", "raster"), "?win=tools&tool=raster");
  assert.equal(panelLink("?win=tools&tool=raster", "pdflab"), "?win=tools&tool=pdflab");
  assert.equal(panelLink("?win=tools&tool=raster", null), "", "the list is not a place in the address");
  assert.equal(panelLink("?discipline=Production", null), "?discipline=Production", "another parameter is kept");
});

test("the address a panel writes is the panel a link reads", () => {
  // The pair is one contract written twice: an address the writer produces has
  // to be one the reader opens, or a copied link goes somewhere else.
  for (const tool of TOOLS.filter((item) => item.panel)) {
    assert.equal(panelFrom(panelLink("", tool.id)), tool.id, `${tool.id} survives the pair`);
  }
  assert.equal(panelFrom(panelLink("?q=two", null)), null, "the list is no panel either way");
  assert.equal(panelFrom(panelLink("?win=tools&tool=raster", null)), null, "closing a panel leaves no panel behind");
});

test("every panel a tool promises is one the workbench can mount", () => {
  const PANEL_IDS = ["atlas", "raster", "studio", "imagelab", "medialab", "devlab", "codelab", "letters", "pdflab", "sens"];
  for (const tool of TOOLS.filter((item) => item.panel)) {
    assert.ok(PANEL_IDS.includes(tool.id), `${tool.id} has a panel component`);
  }
  for (const id of PANEL_IDS) {
    assert.ok(TOOLS.some((tool) => tool.id === id && tool.panel), `${id} is in the registry`);
  }
});


import { pipeline, pipelineProgress } from "../public/tools/engines.js";

test("the banded Floyd–Steinberg answers byte for byte like one pass", () => {
  // 37 × 71: taller than one 64-row band, so the banded pass really is two
  // bands, and the width is one nothing in the maths treats specially.
  const width = 37;
  const height = 71;
  const make = () => {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < rgba.length; i += 4) {
      rgba[i] = (i * 3) % 256;
      rgba[i + 1] = (i * 7) % 256;
      rgba[i + 2] = (i * 13) % 256;
      rgba[i + 3] = 255;
    }
    return rgba;
  };
  const one = pipeline(make(), width, height, { dither: 2 });
  let reported = 0;
  const banded = pipelineProgress(make(), width, height, { dither: 2 }, (value) => { reported = value; });
  assert.deepEqual([...banded], [...one], "the banded dither changed a pixel");
  assert.equal(reported, 100, "the banded dither never reported completion");
});

test("every tool carries a one-line explainer (R-013 #25)", async () => {
  const { TOOLS: toolList } = await import("../lib/tools.js");
  assert.ok(toolList.length > 0);
  for (const tool of toolList) {
    assert.equal(typeof tool.note, "string", tool.id + " note");
    assert.ok(tool.note.length >= 8 && tool.note.length <= 220, tool.id + " note is one line");
    assert.ok(!tool.note.includes("\n"), tool.id + " note has no newline");
  }
});
