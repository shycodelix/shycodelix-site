"""Original Skyhouse contact bake for Kanda Afterlight (MIT).

Use Blender 4.3.2 headless, no add-ons. Export pristine public/assets/skyhouse
from Shy 5c050aacc8897c018062fe6e4667e4a8c5a35983 into /tmp/base, then run
blender -b -t 2 --factory-startup --python-exit-code 1 -P scripts/asset-authoring/skyhouse_shade.py -- /tmp/base public/assets/skyhouse

Coordinates and glow atlas follow Avante scripts/skyhouse/author.py and its
original room recipes. Edits linear RGB and the fitted duvet hem only, never UVs or alpha.
"""
import hashlib
import json
import math
import struct
import sys
from pathlib import Path

from mathutils import Vector
from mathutils.bvhtree import BVHTree

SOURCE = {
    "bath": "bf6d04b85200168608189a1f47b7a6519b55a7cdb0b56c5dd8edb4e189291e2a",
    "bedroom": "3c7c22c5580c5990317f6e5a81fb74d3dfc70bc930be5295cde3d85f9b1210cc",
    "entry": "1a7da553fa34cfff299ff0d112ab1fc2110569a43a97f7dd84b4419234471896",
    "kitchen": "a3c341b51864fbc1ea0a4d53767e0f925743a77de2af6444bd062162e886a2d7",
    "lounge": "0840514cbe1034e999788cf8ea8a470237f77f33ec4127a095e872af8cfbbdb7",
}

# Practical lights in metres. Bedroom switches belong to the live lamp driver.
PRACTICALS = {
    "entry": [(-8.416, 1.23, 4.979)],
    "kitchen": [(x, 2.145, 2.08) for x in (-5.56, -3.55)],
    "lounge": [(-7.237, 2.06, -5.96)],
}
SAMPLES = 24
REACH = .38


def hemisphere(i):
    # Deterministic cosine-weighted disk, lifted into the normal hemisphere.
    angle = i * math.pi * (3 - math.sqrt(5))
    r2 = (i + .5) / SAMPLES
    return Vector((math.cos(angle)*math.sqrt(r2), math.sin(angle)*math.sqrt(r2),
                   math.sqrt(1-r2)))


RAYS = [hemisphere(i) for i in range(SAMPLES)]


def shade(room, data):
    size = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20+size])

    def start(index):
        accessor = doc["accessors"][index]
        view = doc["bufferViews"][accessor["bufferView"]]
        return 28 + size + view.get("byteOffset", 0) + accessor.get("byteOffset", 0)

    count = doc["accessors"][0]["count"]
    points = [Vector(struct.unpack_from("<3f", data, start(0)+12*i)) for i in range(count)]
    if room == "bedroom":
        # The pinned export stores the eight bed linen grids consecutively.
        # Turn the hem just outside the walnut frame but inside the existing
        # 2.26 x 2.55 m bed footprint. Keep the top and live quilt unchanged.
        for i in range(2616, 4362):
            p = points[i]
            dx = p.x - 6.30
            if abs(dx) > 1.01:
                p.x = 6.30 + math.copysign(1.114 + .18*(abs(dx)-1.05), dx)
            if p.z > -5.16:
                p.z = -5.052 + .23*(p.z+5.06)
            struct.pack_into("<3f", data, start(0)+12*i, *p)

    faces = [struct.unpack_from("<3H", data, start(3)+6*i)
             for i in range(doc["accessors"][3]["count"]//3)]
    tree = BVHTree.FromPolygons(points, faces, all_triangles=True)
    normals = [Vector((0, 0, 0)) for _ in points]
    for a, b, c in faces:
        cross = (points[b]-points[a]).cross(points[c]-points[a])
        for vertex in (a, b, c):
            normals[vertex] += cross

    for i, (point, normal) in enumerate(zip(points, normals)):
        u, v = struct.unpack_from("<2f", data, start(1)+8*i)
        if (.5 <= u < .75 and v < .5) or not normal.length_squared:
            continue  # Self-lit tile or degenerate seam.
        normal.normalize()
        origin = point + normal*.002
        rotation = normal.to_track_quat("Z", "Y")
        shadow = 0
        for ray in RAYS:
            distance = tree.ray_cast(origin, rotation @ ray, REACH)[3]
            if distance is not None:
                shadow += (1-distance/REACH) / SAMPLES

        # Cool ambient fill, with short amber falloff around the paper lamp,
        # pendants and the bath's two vertical strips. No baked bedside light.
        sources = PRACTICALS.get(room, ())
        if room == "bath":
            sources = [(8.914, point.y, z) for z in (-.68, .44)]
        warm = max((1/(1+2*(point-Vector(p)).length_squared) for p in sources), default=0)
        fill = (.75+.48*warm, .79+.22*warm, .88-.16*warm)
        offset = start(2)+8*i
        rgb = struct.unpack_from("<3H", data, offset)
        result = [min(65535, round(c*f*(1-.68*shadow))) for c, f in zip(rgb, fill)]
        struct.pack_into("<3H", data, offset, *result)


source, target = map(Path, sys.argv[sys.argv.index("--")+1:])
for name, digest in SOURCE.items():
    filename = name + ".glb"
    raw = bytearray((source / filename).read_bytes())
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f"Expected pristine {filename} from 5c050aac")
    shade(name, raw)
    (target / filename).write_bytes(raw)
    print(filename, hashlib.sha256(raw).hexdigest())
