/* Readable 3D books, after build-readable-3d-books.
   A spine, two boards, a page block and one flexible leaf per book. The leaf's
   inner edge sits on the gutter; its free edge curls forward. Print is a canvas
   texture per spread, so type is never mirrored. */
import { leafPoints, leafUvs, easeInOut, roomFont } from "./geometry.js";

const SPREADS = [
  ["NIGHT SHIFT", "The desk by the window. A receiver tuned to the 23:40."],
  ["KANDA, 02:14", "The last train leaves. The sign above the bed keeps time."],
  ["ROOM 07", "Five objects, one lamp, and the platform light on the sill."],
];

const TITLES = ["NIGHT SHIFT", "KANDA, 02:14", "ROOM 07"];

function spineTexture(THREE, title, tint) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = tint;
  g.fillRect(0, 0, 128, 512);
  g.save();
  g.translate(64, 256);
  g.rotate(-Math.PI / 2);
  g.fillStyle = "#f2ead6";
  g.font = `700 40px ${roomFont()}`;
  g.textAlign = "center";
  g.fillText(title, 0, 14);
  g.restore();
  g.fillStyle = "#FE3C01";
  g.fillRect(24, 24, 10, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function pageTexture(THREE, left, right) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#f2ead6";
  g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#efe5cd";
  g.fillRect(500, 0, 24, 512);
  g.fillStyle = "#191713";
  g.font = `600 44px ${roomFont()}`;
  g.fillText(left, 64, 96);
  g.font = `400 28px ${roomFont()}`;
  const words = right.split(" ");
  let line = "";
  let y = 176;
  for (const w of words) {
    if ((line + w).length > 24) {
      g.fillText(line, 64, y);
      line = w + " ";
      y += 40;
    } else line += w + " ";
  }
  g.fillText(line, 64, y);
  g.fillStyle = "#c25a24";
  g.fillRect(0, 496, 1024, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBooks(THREE) {
  const group = new THREE.Group();
  group.name = "shelf";

  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2b20, roughness: 0.72 });
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.032, 0.26), wood);
  shelf.position.set(-0.28, 1.28, -1.72);
  shelf.castShadow = true;
  shelf.receiveShadow = true;
  group.add(shelf);

  const books = [];
  const leafSegments = 40;
  for (let i = 0; i < 3; i += 1) {
    const book = new THREE.Group();
    book.name = `book-${i}`;
    const cover = new THREE.MeshStandardMaterial({ color: [0x7a2b1c, 0x233c4a, 0x4a3d20][i], roughness: 0.62 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.026, 0.15), cover);
    board.position.y = 0.104;
    const back = board.clone();
    back.position.y = 0.012;
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.198, 0.074, 0.138),
      new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 }),
    );
    block.position.y = 0.058;
    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.104, 0.15),
      new THREE.MeshStandardMaterial({ map: spineTexture(THREE, TITLES[i], ["#7a2b1c", "#233c4a", "#4a3d20"][i]), roughness: 0.62 }),
    );
    spine.position.set(-0.1, 0.058, 0);
    book.add(board, back, block, spine);

    // The turning leaf: a subdivided strip pinned at the gutter.
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array((leafSegments + 1) * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((leafSegments + 1) * 2), 2));
    const index = [];
    const height = 0.138;
    for (let s = 0; s < leafSegments; s += 1) {
      const a = s * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    // Two rows per strip (front and back print share the strip's length).
    const verts = new Float32Array((leafSegments + 1) * 2 * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    geo.setIndex(index);
    const uv = new Float32Array((leafSegments + 1) * 2 * 2);
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    const leafMat = new THREE.MeshStandardMaterial({
      map: pageTexture(THREE, SPREADS[i][0], SPREADS[i][1]),
      side: THREE.DoubleSide,
      roughness: 0.86,
    });
    const leaf = new THREE.Mesh(geo, leafMat);
    leaf.name = `leaf-${i}`;
    leaf.position.set(-0.099, 0.06, 0.001);
    book.add(leaf);

    const root = new THREE.Group();
    root.add(book);
    root.position.set(-0.62 + i * 0.24, 1.296, -1.7);
    root.rotation.x = -Math.PI / 2; // stood on its tail, spine to the room
    root.rotation.y = 0.08;
    group.add(root);

    books.push({
      id: `book-${i}`,
      root,
      book,
      leaf,
      geo,
      height,
      segments: leafSegments,
      open: 0,
      turn: 0,
      direction: 1,
      spread: i,
      pick: block,
    });
  }

  function writeLeaf(b, turn) {
    const pts = leafPoints(turn, 0.208, b.segments);
    const uvs = leafUvs(b.segments);
    const pos = b.geo.attributes.position;
    const uv = b.geo.attributes.uv;
    for (let s = 0; s <= b.segments; s += 1) {
      const [x, y] = pts[s];
      const front = s * 2;
      const back = front + 1;
      pos.setXYZ(front, x, y, 0.0006);
      pos.setXYZ(back, x, y, -0.0006);
      uv.setXY(front, uvs[s], 1);
      uv.setXY(back, 1 - uvs[s], 0);
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    b.geo.computeVertexNormals();
    b.geo.computeBoundingSphere();
  }
  books.forEach((b) => writeLeaf(b, 0));

  return {
    group,
    books,
    picks: books.map((b) => b.pick),
    open(id) {
      const b = books.find((x) => x.id === id);
      if (!b) return null;
      b.opening = true;
      return b;
    },
    turn(id) {
      const b = books.find((x) => x.id === id);
      if (!b) return null;
      if (b.turn >= 1) {
        b.direction = -1;
      } else if (b.turn <= 0) {
        b.direction = 1;
        b.spread = (b.spread + 1) % SPREADS.length;
        b.leaf.material.map = pageTexture(THREE, SPREADS[b.spread][0], SPREADS[b.spread][1]);
        b.leaf.material.map.needsUpdate = true;
      }
      return b;
    },
    close(id) {
      const b = books.find((x) => x.id === id);
      if (b) b.opening = false;
      return b;
    },
    update(dt, held) {
      for (const b of books) {
        const targetOpen = held === b.id ? 1 : 0;
        b.open += Math.sign(targetOpen - b.open) * Math.min(Math.abs(targetOpen - b.open), dt * 2.2);
        const lift = easeInOut(b.open);
        b.root.position.z = -1.7 + lift * 0.55;
        b.root.position.y = 1.296 + lift * 0.42;
        b.root.rotation.y = 0.08 + lift * 0.42;
        b.book.rotation.y = lift * 0.5;
        if (held === b.id) {
          b.turn = Math.min(1, Math.max(0, b.turn + b.direction * dt * 1.55));
          writeLeaf(b, b.turn);
        }
      }
    },
  };
}
