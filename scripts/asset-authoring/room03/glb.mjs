// Write a compact GLB: 16-bit positions and colours, one shared atlas, one material.
import { RANGE } from "./bake.mjs";

export function glb(parts, image, extras) {
  const chunks = [], views = [], accessors = [], meshes = [], nodes = [];
  let offset = 0;
  const push = (array, target) => { const b = Buffer.from(array.buffer, array.byteOffset, array.byteLength); views.push({ buffer: 0, byteOffset: offset, byteLength: b.length, ...(target && { target }) }); const pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); offset += b.length + pad; return views.length - 1; };
  const stats = {};
  for (const { name, tris, origin = [0, 0, 0] } of parts) {
    const all = tris.flatMap((t) => t.p.map((p) => p.map((x, k) => x - origin[k]))), lo = [0, 1, 2].map((k) => Math.min(...all.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...all.map((p) => p[k])));
    const mid = lo.map((x, k) => (x + hi[k]) / 2), half = Math.max(...hi.map((x, k) => (x - lo[k]) / 2)), q = (x, k) => Math.round(((x - mid[k]) / half) * 32767);
    const index = [], seen = new Map(), P = [], T = [], C = [];
    for (const t of tris) for (let i = 0; i < 3; i++) {
      const p = t.p[i].map((x, k) => q(x - origin[k], k)), uv = t.uv[i].map((x) => Math.round(Math.max(0, Math.min(1, x)) * 65535)), c = t.rgb[i].map((x) => Math.round(Math.max(0, Math.min(1, x / RANGE)) * 65535));
      const key = [...p, ...uv, ...c.map((x) => x >> 4)].join();
      if (!seen.has(key)) { seen.set(key, P.length / 4); P.push(...p, 0); T.push(...uv); C.push(...c, 65535); }
      index.push(seen.get(key));
    }
    const count = P.length / 4, Index = count > 65535 ? Uint32Array : Uint16Array, col = (k) => { let a = 32767, b = -32767; for (let i = k; i < P.length; i += 4) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); } return [a, b]; };
    const span = [0, 1, 2].map(col), at = accessors.length;
    const pv = push(new Int16Array(P), 34962); views[pv].byteStride = 8;
    accessors.push({ bufferView: pv, componentType: 5122, normalized: true, count, type: "VEC3", min: span.map((s) => s[0]), max: span.map((s) => s[1]) });
    accessors.push({ bufferView: push(new Uint16Array(T), 34962), componentType: 5123, normalized: true, count, type: "VEC2" });
    accessors.push({ bufferView: push(new Uint16Array(C), 34962), componentType: 5123, normalized: true, count, type: "VEC4" });
    accessors.push({ bufferView: push(new Index(index), 34963), componentType: Index === Uint16Array ? 5123 : 5125, count: index.length, type: "SCALAR" });
    meshes.push({ name, primitives: [{ attributes: { POSITION: at, TEXCOORD_0: at + 1, COLOR_0: at + 2 }, indices: at + 3, material: 0 }] });
    // Quantised positions are unpacked by the mesh node; its parent carries the pivot.
    nodes.push({ name, translation: origin, children: [nodes.length + 1] }, { mesh: meshes.length - 1, translation: mid, scale: [half, half, half] });
    stats[name] = { triangles: index.length / 3, vertices: count };
  }
  const picture = push(new Uint8Array(image));
  const json = {
    asset: { version: "2.0", generator: "scripts/asset-authoring/room03.mjs", copyright: "2026 Shycodelix and Avante contributors (MIT)", extras },
    extensionsUsed: ["KHR_materials_unlit", "KHR_mesh_quantization", "EXT_texture_webp"], extensionsRequired: ["KHR_mesh_quantization", "EXT_texture_webp"],
    scene: 0, scenes: [{ nodes: parts.map((_, i) => i * 2) }], nodes, meshes, accessors, bufferViews: views,
    materials: [{ name: "Afterlight | studio", doubleSided: true, extensions: { KHR_materials_unlit: {} }, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.9 } }],
    textures: [{ sampler: 0, extensions: { EXT_texture_webp: { source: 0 } } }], images: [{ mimeType: "image/webp", bufferView: picture }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], buffers: [{ byteLength: offset }],
  };
  let head = Buffer.from(JSON.stringify(json)); head = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, 32)]);
  const body = Buffer.concat(chunks), out = Buffer.alloc(28 + head.length + body.length);
  out.writeUInt32LE(0x46546c67, 0); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(head.length, 12); out.writeUInt32LE(0x4e4f534a, 16); head.copy(out, 20);
  out.writeUInt32LE(body.length, 20 + head.length); out.writeUInt32LE(0x004e4942, 24 + head.length); body.copy(out, 28 + head.length);
  return { bytes: out, stats };
}
