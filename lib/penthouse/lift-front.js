import { Float32BufferAttribute, Mesh, MeshLambertMaterial, PlaneGeometry } from "three";

// Brushed bronze in reflected foyer light. Author broad highlights at the
// vertices and let the existing static bake fold them into the wall batch.
function bronzeLeaf(side) {
  const face = new PlaneGeometry(.566, 2.08, 10, 5);
  const colors = [];
  const { uv } = face.attributes;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const x = u - .5 - side*.5;
    const edge = u === 0 || u === 1 ? .48 : 1;
    const sheen = Math.exp(-(((x + .46 - .16*v)/.18) ** 2));
    const glow = .27 + .45*v + .24*v**6 + .65*sheen;
    const cool = .09*Math.exp(-(((x - .36 + .12*v)/.26) ** 2));
    colors.push(edge*(.33*glow+cool*.5), edge*(.19*glow+cool), edge*(.105*glow+cool*1.4));
  }
  face.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return face;
}

// Original Level 07 entrance. Keep the frame inside the authored entry.glb
// jambs. The landing is viewed facing +Z, so screen right is negative X.
export function buildLiftFront(structure, block, mats, gold, lit) {
  const center = -6.63;
  const slab = (x, y, z, w, h, d, finish) => block(structure, center+x, y, z, w, h, d, finish);
  slab(0, 1.18, 7.87, 2.42, 2.36, .22, mats.black);

  // Paired bronze leaves, recessed seam, tracks and timber side panels.
  const bronze = new MeshLambertMaterial({vertexColors:true});
  for (const side of [-1, 1]) {
    const leaf = new Mesh(bronzeLeaf(side), bronze);
    leaf.rotation.y = Math.PI;
    leaf.position.set(center+side*.29, 1.06, 7.733);
    structure.add(leaf);
    slab(side*.54, 1.06, 7.73, .012, 2.08, .008, gold);
    slab(side*.895, 1.05, 7.737, .59, 2.1, .064, mats.warm);
    slab(side*.601, 1.055, 7.711, .045, 2.11, .09, gold);
    for (const offset of [.97, 1.03, 1.09, 1.15]) {
      slab(side*offset, 1.05, 7.7, .016, 2.1, .014, mats.rail);
    }
    slab(side*.89, .07, 7.7, .55, .14, .016, mats.black);
  }
  slab(0, .01, 7.74, 1.18, .02, .15, gold);
  slab(0, 2.11, 7.71, 1.24, .025, .09, gold);
  slab(0, 2.102, 7.705, 1.12, .012, .04, lit);

  // Fixed landing number, not a simulated cab position.
  slab(0, 2.235, 7.74, .39, .17, .045, mats.rail);
  for (const y of [2.18, 2.29]) slab(.055, y, 7.714, .069, .012, .012, lit);
  for (const x of [.02, .09, -.09]) slab(x, 2.235, 7.714, .012, .11, .012, lit);
  slab(-.055, 2.29, 7.714, .069, .012, .012, lit);

  // The existing use station stays put. Approach the button within its reach.
  const x = .72;
  slab(x, 1.3, 7.694, .168, .388, .028, gold);
  slab(x, 1.3, 7.677, .146, .366, .012, mats.black);
  slab(x, 1.26, 7.666, .089, .089, .018, gold);
  for (const side of [-1, 1]) {
    slab(x+side*.016, 1.4, 7.668, .044, .009, .01, lit).rotation.z = side*Math.PI/4;
  }
  return slab(x, 1.26, 7.654, .062, .062, .012, lit);
}
