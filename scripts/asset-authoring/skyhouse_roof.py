#!/usr/bin/env python3
"""Bake original Skyhouse roof geometry. Tooling is offline, not served."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path

from manifold3d import Manifold
import trimesh

OUTPUT = Path(__file__).resolve().parents[2] / "lib/penthouse/skyline-roof.json"


def block(x, y, z, w, h, d):
    return Manifold.cube((w, h, d)).translate((x, y, z))


def bake():
    # Walled curb, hollow opening, recessed mechanical housing and upper cap.
    plinth = block(-.5, 0, -.5, 1, .12, 1)
    curb = block(-.45, .08, -.44, .9, .23, .88)
    opening = block(-.375, .105, -.365, .75, .25, .73)
    housing = block(-.28, .095, -.245, .45, .42, .39)
    cap = block(-.307, .485, -.267, .505, .065, .435)
    vents = block(.20, .102, -.23, .15, .225, .32)
    model = plinth + (curb - opening) + housing + cap + vents
    return encode(model, 128, (-.501, -.001, -.501), (.501, 1, .501))


def encode(model, limit, floor, ceiling):
    data = model.to_mesh()
    positions = data.vert_properties[:, :3].round(6).tolist()
    faces = data.tri_verts.tolist()
    mesh = trimesh.Trimesh(vertices=positions, faces=faces, process=False)
    assert mesh.is_watertight and mesh.is_winding_consistent and mesh.volume > 0
    assert len(mesh.split(only_watertight=True)) == 1, "loose geometry"
    assert len(faces) <= limit, "mobile per-instance geometry budget"
    assert all(a >= b for a, b in zip(mesh.bounds[0], floor))
    assert all(a <= b for a, b in zip(mesh.bounds[1], ceiling))
    out = dict(schema=1, positions=[round(v, 6) or 0 for vertex in positions for v in vertex],
               indices=[i for face in faces for i in face])
    return json.dumps(out, separators=(",", ":")) + "\n"


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify the exact deterministic baked asset")
    args = parser.parse_args()
    result = bake()
    if args.check:
        if not OUTPUT.is_file() or OUTPUT.read_text() != result:
            raise SystemExit("Roof asset is stale. Run the bake without --check.")
    else:
        OUTPUT.write_text(result)
    print("Skyhouse roof: closed solid; sha256", sha256(result.encode()).hexdigest())


if __name__ == "__main__":
    main()
