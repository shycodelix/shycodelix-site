// A small modelling kit for baked rooms. Every shape becomes quads or triangles
// in world metres with a normal, an atlas cell and a tint. Nothing here is random.
import { Matrix3, Matrix4, Vector3 } from "three";
import { CELLS, ROWS, SIZE } from "./atlas.mjs";

const hex = (h) => [16, 8, 0].map((s) => ((h >> s) & 255) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
export const linear = hex;

/** `cells` names the swatches; `sheet(part)` says where a part's own atlas puts them. */
export function mesher({ cells = CELLS, sheet: page = () => ({ at: (cell) => cells[cell].at, size: SIZE, rows: ROWS }) } = {}) {
  const tris = [], stack = [new Matrix4()], tags = { part: "set", shade: true };
  const top = () => stack[stack.length - 1];
  const v = new Vector3(), n = new Vector3(), m3 = new Matrix3();
  const place = (p) => v.set(...p).applyMatrix4(top()).toArray();
  const turn = (d) => n.set(...d).applyMatrix3(m3.getNormalMatrix(top())).normalize().toArray();

  const inCell = (cell, s, t) => {
    const { at: spot, size, rows } = page(tags.part), [x, y, w, h] = spot(cell), pad = cells[cell].metres ? 1.5 : 0.5;
    return [(x + pad + s * (w - 2 * pad)) / size, (y + pad + t * (h - 2 * pad)) / rows];
  };
  function tri(p, nrm, uv, mat) {
    tris.push({ p: p.map(place), n: nrm.map(turn), uv, mat, part: tags.part, shade: tags.shade && !mat.ghost });
  }
  /** Corners run a→b (u) →c, d; `uv` is [s0,t0,s1,t1] for art, metres otherwise. */
  function quad(corners, mat, { normals, uv, step = mat.step ?? 9 } = {}) {
    const [a, b, c, d] = corners.map((p) => new Vector3(...p));
    const face = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(d, a)).normalize().toArray();
    const ns = normals || [face, face, face, face];
    const lu = (a.distanceTo(b) + d.distanceTo(c)) / 2, lv = (a.distanceTo(d) + b.distanceTo(c)) / 2;
    const metres = cells[mat.cell].metres, cuts = (length, tile) => {
      const out = [0], tiles = tile ? Math.max(1, Math.ceil(length / tile - 1e-6)) : 1;
      for (let i = 0; i < tiles; i++) {
        const from = tile ? i * tile : 0, to = tile ? Math.min(length, from + tile) : length, k = Math.max(1, Math.ceil((to - from) / step - 1e-6));
        for (let j = 1; j <= k; j++) out.push(from + ((to - from) * j) / k);
      }
      return out;
    };
    const swap = mat.across, [mu, mv] = metres ? (swap ? [metres[1], metres[0]] : metres) : [];
    const us = cuts(lu, mu), vs = cuts(lv, mv);
    const mix = (list, s, t) => [0, 1, 2].map((i) => (list[0][i] * (1 - s) + list[1][i] * s) * (1 - t) + (list[3][i] * (1 - s) + list[2][i] * s) * t);
    const pts = [a, b, c, d].map((p) => p.toArray());
    // Alternate tiles are mirrored, so a swatch never needs to wrap.
    const fold = (x, tile, lo) => { const i = Math.floor(lo / tile + 1e-6), f = Math.min(1, x / tile - i); return i % 2 ? 1 - f : f; };
    for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) {
      const at = [[us[i - 1], vs[j - 1]], [us[i], vs[j - 1]], [us[i], vs[j]], [us[i - 1], vs[j]]];
      const P = at.map(([x, y]) => mix(pts, x / lu, y / lv)), N = at.map(([x, y]) => mix(ns, x / lu, y / lv));
      const T = at.map(([x, y]) => {
        if (!metres) { const [s0, t0, s1, t1] = uv || [0, 0, 1, 1]; return inCell(mat.cell, s0 + ((s1 - s0) * x) / lu, t0 + ((t1 - t0) * y) / lv); }
        const s = fold(x, mu, us[i - 1]), t = fold(y, mv, vs[j - 1]);
        return swap ? inCell(mat.cell, t, s) : inCell(mat.cell, s, t);
      });
      const [A, B, C, D] = [0, 1, 2, 3], flip = (i + j) % 2 && us.length + vs.length > 4;
      for (const [x, y, z] of flip ? [[A, B, D], [B, C, D]] : [[A, B, C], [A, C, D]]) tri([P[x], P[y], P[z]], [N[x], N[y], N[z]], [T[x], T[y], T[z]], mat);
    }
  }
  const at = (matrix, build) => { stack.push(top().clone().multiply(matrix)); try { return build(); } finally { stack.pop(); } };
  const pose = ({ x = 0, y = 0, z = 0, yaw = 0, tilt = 0, roll = 0 }, build) =>
    at(new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(yaw)).multiply(new Matrix4().makeRotationX(tilt)).multiply(new Matrix4().makeRotationZ(roll)), build);

  /** A box with optional bevel. The bevel takes `edge`, so worn corners read as wear.
      `skip` drops faces nobody can see, named xXyYzZ (lower case is the minus side).
      `open` drops a face but keeps its bevel, for a part that closes it another way.
      `art` paints one face: { on: "z", mat, uv }. Winding is settled by the baker. */
  function box(mat, x, y, z, w, h, d, { bevel = 0, edge, skip = "", open = "", art, yaw = 0, tilt = 0, roll = 0 } = {}) {
    pose({ x, y, z, yaw, tilt, roll }, () => {
      const r = [w / 2, h / 2, d / 2], b = Math.min(bevel, ...r.map((k) => k * 0.98));
      const unit = (axis, sign) => [0, 1, 2].map((i) => (i === axis ? sign : 0)), name = (axis, sign) => (sign > 0 ? "XYZ" : "xyz")[axis];
      for (const axis of [0, 1, 2]) for (const sign of [-1, 1]) {
        if ((skip + open).includes(name(axis, sign))) continue;
        // Upright faces read left to right and top down from outside the box.
        const [ua, va] = axis === 0 ? [2, 1] : axis === 1 ? [0, 2] : [0, 1], hand = axis === 0 ? -sign : axis === 1 ? 1 : sign;
        const pt = (s, t) => { const p = [0, 0, 0]; p[axis] = sign * r[axis]; p[ua] = s * hand * (r[ua] - b); p[va] = -t * (r[va] - b); return p; };
        const face = [pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1)], normals = Array(4).fill(unit(axis, sign));
        if (art?.on === name(axis, sign)) quad(face, art.mat, { uv: art.uv, normals });
        // Grain runs along the longer side.
        else quad(r[va] > r[ua] ? [face[1], face[2], face[3], face[0]] : face, mat, { normals });
      }
      if (!b) return;
      const wear = { ...mat, tint: edge ?? mat.tint };
      for (const [p, q, along] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) for (const sp of [-1, 1]) for (const sq of [-1, 1]) {
        if (skip.includes(name(p, sp)) || skip.includes(name(q, sq))) continue;
        const pt = (onP, end) => { const c = [0, 0, 0]; c[p] = sp * (onP ? r[p] : r[p] - b); c[q] = sq * (onP ? r[q] - b : r[q]); c[along] = end * (r[along] - b); return c; };
        quad([pt(true, -1), pt(true, 1), pt(false, 1), pt(false, -1)], wear, { normals: [unit(p, sp), unit(p, sp), unit(q, sq), unit(q, sq)] });
      }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        if ([sx, sy, sz].some((k, i) => skip.includes(name(i, k)))) continue;
        const o = inCell(mat.cell, 0.5, 0.5);
        tri([[sx * r[0], sy * (r[1] - b), sz * (r[2] - b)], [sx * (r[0] - b), sy * r[1], sz * (r[2] - b)], [sx * (r[0] - b), sy * (r[1] - b), sz * r[2]]], [unit(0, sx), unit(1, sy), unit(2, sz)], [o, o, o], wear);
      }
    });
  }
  /** A round section swept from a to b; r0 and r1 taper it. */
  function rod(mat, a, b, r0, r1 = r0, { sides = 8, caps = "", capMat = mat } = {}) {
    const A = new Vector3(...a), B = new Vector3(...b), axis = B.clone().sub(A).normalize();
    const side = Math.abs(axis.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), U = side.cross(axis).normalize(), W = axis.clone().cross(U);
    const ring = (c, r, i) => { const t = (i / sides) * Math.PI * 2; return c.clone().addScaledVector(U, Math.cos(t) * r).addScaledVector(W, Math.sin(t) * r).toArray(); };
    const dir = (i) => { const t = (i / sides) * Math.PI * 2; return U.clone().multiplyScalar(Math.cos(t)).addScaledVector(W, Math.sin(t)).addScaledVector(axis, (r0 - r1) / Math.max(1e-6, A.distanceTo(B))).normalize().toArray(); };
    for (let i = 0; i < sides; i++) {
      quad([ring(A, r0, i), ring(A, r0, i + 1), ring(B, r1, i + 1), ring(B, r1, i)], mat, { normals: [dir(i), dir(i + 1), dir(i + 1), dir(i)] });
      const o = (t, c) => (cells[capMat.cell].metres ? inCell(capMat.cell, 0.5, 0.5) : inCell(capMat.cell, 0.5 + (c ? 0 : Math.cos((t / sides) * Math.PI * 2) / 2), 0.5 + (c ? 0 : Math.sin((t / sides) * Math.PI * 2) / 2)));
      if (caps.includes("b")) tri([B.toArray(), ring(B, r1, i), ring(B, r1, i + 1)], Array(3).fill(axis.toArray()), [o(0, 1), o(i), o(i + 1)], capMat);
      if (caps.includes("a")) tri([A.toArray(), ring(A, r0, i + 1), ring(A, r0, i)], Array(3).fill(axis.clone().negate().toArray()), [o(0, 1), o(i + 1), o(i)], capMat);
    }
  }
  const tube = (mat, points, r, sides = 5) => { for (let i = 1; i < points.length; i++) { const a = new Vector3(...points[i - 1]), b = new Vector3(...points[i]), lap = b.clone().sub(a).normalize().multiplyScalar(r * 0.45); rod(mat, a.sub(lap).toArray(), b.add(lap).toArray(), r, r, { sides }); } };
  /** A lathe about Y. `profile` is [radius, height] pairs from the bottom up. */
  function lathe(mat, x, y, z, profile, sides = 12, squash = 1) {
    const nrm = profile.map((_, i) => { const a = profile[Math.max(0, i - 1)], b = profile[Math.min(profile.length - 1, i + 1)]; const l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const pt = (i, j) => { const t = (i / sides) * Math.PI * 2; return [x + Math.sin(t) * profile[j][0], y + profile[j][1], z + Math.cos(t) * profile[j][0] * squash]; };
    const dn = (i, j) => { const t = (i / sides) * Math.PI * 2; return [Math.sin(t) * nrm[j][0], nrm[j][1], Math.cos(t) * nrm[j][0]]; };
    for (let j = 1; j < profile.length; j++) for (let i = 0; i < sides; i++)
      quad([pt(i, j - 1), pt(i + 1, j - 1), pt(i + 1, j), pt(i, j)], mat, { normals: [dn(i, j - 1), dn(i + 1, j - 1), dn(i + 1, j), dn(i, j)] });
  }
  /** A smooth grid from fn(s,t) → point. */
  function sheet(mat, cols, rows, fn, { uv } = {}) {
    const pts = Array.from({ length: rows + 1 }, (_row, j) => Array.from({ length: cols + 1 }, (_col, i) => new Vector3(...fn(i / cols, j / rows))));
    const get = (i, j) => pts[Math.max(0, Math.min(rows, j))][Math.max(0, Math.min(cols, i))];
    const nr = (i, j) => get(i + 1, j).clone().sub(get(i - 1, j)).cross(get(i, j + 1).clone().sub(get(i, j - 1))).normalize().toArray();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      const [s0, t0, s1, t1] = uv || [0, 0, 1, 1], box4 = [s0 + ((s1 - s0) * i) / cols, t0 + ((t1 - t0) * j) / rows, s0 + ((s1 - s0) * (i + 1)) / cols, t0 + ((t1 - t0) * (j + 1)) / rows];
      quad(c.map(([a, b]) => get(a, b).toArray()), mat, { normals: c.map(([a, b]) => nr(a, b)), uv: box4 });
    }
  }
  /** A flat picture: centre, width, height, facing yaw (0 faces +Z). */
  function picture(mat, x, y, z, w, h, yaw = 0, { uv, tilt = 0, step } = {}) {
    pose({ x, y, z, yaw, tilt }, () => quad([[-w / 2, h / 2, 0], [w / 2, h / 2, 0], [w / 2, -h / 2, 0], [-w / 2, -h / 2, 0]], mat, { uv, step, normals: Array(4).fill([0, 0, 1]) }));
  }
  return { tris, box, rod, tube, lathe, sheet, quad, picture, pose, tags };
}
