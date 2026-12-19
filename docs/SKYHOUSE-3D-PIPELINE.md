# Skyhouse 3D pipeline

## What is in the game

The browser still uses Three.js, with Avante's fixed-step room simulation for
gameplay. No CAD package, model weights, new loader or splat render pass runs
in the browser.

The skyline now has 22 original rooftop profiles. **Manifold** builds a
watertight solid with a hollow curb, equipment and cap. **Trimesh** checks
winding, volume, bounds and connectivity before exporting the indexed geometry.
Three.js draws the 22 copies with one instanced draw. All variants use the same
1.6 KB mesh and independent scale, tint and orientation; the city stays scenery,
not a walkable outdoor map. The new asset is original game source, not an
upstream model or a generated image trained on third-party assets.

## Review a visual change on the hosted build

Use the [Avante Engine visual review loop](https://github.com/shycodelix/avante/blob/master/docs/KANDA-VISUAL-REVIEW.md) for the shared brief and reviewer handoff. Keep the game in its existing Three.js and Avante fixed-step stack unless a measured problem warrants a change.

Run the same browser harness against a baseline and the preview under review. Pass deployment origins with no trailing slash and save the captures in separate, fresh folders outside the checkout:

```sh
node scripts/penthouse-browser.mjs "$BASELINE" /tmp/kanda-baseline
node scripts/penthouse-browser.mjs "$CANDIDATE" /tmp/kanda-candidate
BASE="$CANDIDATE" node scripts/workbench-browser.mjs
node --test scripts/test-penthouse.mjs scripts/test-room07*.mjs scripts/test-sandbox.mjs
```

Compare matching `entry`, `eye` and `portrait` images at 1440 px and 390 px. For a specific motion or physics issue, record the starting room, camera and lighting, exact input and simulation step so the reviewer can repeat it. Keep the browser and rendering backend the same. Animated pixels can differ even when the interaction is correct; inspect the frames and the test results rather than treating a byte match as the goal.

Check the player path from [Shy Play](https://shycodelix.vercel.app/play/): Kanda is visible on a phone-sized viewport, opens borderless, and Back to Play returns to the launcher. Keep the legacy studio links, Room 07 and the in-world PC working. The existing penthouse browser check plays one PC game as a smoke test, not the whole catalogue. For a release, verify the actual deployed commit and run the route checks against production. Phone-size Chromium results do not establish iPhone GPU performance.

If a second reviewer is available, hand them the two build revisions, matching screenshots and observed test result. Their job is to point out regressions, not edit the change. [Ava’s playbook](ava-coding-playbook.md) uses that same workflow without changing provider or tool access.

## Rebuild and audit

Use Python 3.12 in a separate authoring environment. Only the resulting JSON is
included in the game.

```sh
python -m venv /tmp/skyhouse-asset-env
/tmp/skyhouse-asset-env/bin/pip install numpy==2.5.0 manifold3d==4.0.0 trimesh==5.2.5
/tmp/skyhouse-asset-env/bin/python scripts/asset-authoring/skyhouse_roof.py
/tmp/skyhouse-asset-env/bin/python scripts/asset-authoring/skyhouse_roof.py --check
node --test scripts/test-penthouse.mjs
```

`--check` verifies the exact baked bytes and reconstructs the solid to rerun
the authoring checks. The normal game tests validate the committed asset
without Python. The source and binaries of the authoring libraries are not
vendored. [Manifold licence](https://github.com/elalish/manifold/blob/master/LICENSE);
[Trimesh licence](https://github.com/mikedh/trimesh/blob/main/LICENSE.md).

## Disposition of the 20 proposed tools

“Candidate” means reviewed for a specific lane, not installed, integrated or
approved for redistribution. Verify the exact revision and any weights/assets
separately before enabling a new lane.

| Tool | Lane and disposition |
| --- | --- |
| [Blender MCP](https://github.com/ahujasid/mcp-for-blender) | External Blender authoring candidate. The current add-on is GPL, not a dependency to bundle in this game. Do not start its listener or enable optional third-party services automatically. |
| [FreeCAD](https://github.com/FreeCAD/FreeCAD) | External parametric modelling for mechanical fixtures; export only original assets. Leave the application outside the game. |
| [OpenSCAD](https://github.com/openscad/openscad) | External code-first CAD fallback. Not needed for this bake. |
| [CadQuery](https://github.com/CadQuery/cadquery) | Offline fixture precision candidate when STEP exchange is required; not needed for this mesh. Verify dependencies too. |
| [Manifold](https://github.com/elalish/manifold) | **Used offline on the rooftop solid.** No runtime package. |
| [3D Gaussian Splatting](https://github.com/graphdeco-inria/gaussian-splatting) | Reference only. The upstream implementation's [terms](https://github.com/graphdeco-inria/gaussian-splatting/blob/main/LICENSE.md) are non-commercial; do not ship it. |
| [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) | Hold. Its [community licence](https://github.com/Tencent-Hunyuan/Hunyuan3D-2/blob/main/LICENSE) is territory-limited. No code or weights imported. |
| [TRELLIS](https://github.com/microsoft/TRELLIS) | Offline asset prototype candidate. Review exact checkpoints, dependencies and input rights; not a browser feature. |
| [Nerfstudio](https://github.com/nerfstudio-project/nerfstudio) | Offline capture-training candidate; use consented original scans, with a separate mobile budget and mesh colliders. |
| [TripoSR](https://github.com/VAST-AI-Research/TripoSR) | Offline single-image prototype candidate. Inspect silhouette and topology; never assume a generated mesh is collision-ready. |
| [Three.js](https://github.com/mrdoob/three.js) | **Existing renderer, reused**, including instancing for this asset. No engine swap or new Three.js copy. |
| [SuperSplat](https://github.com/playcanvas/supersplat) | External splat cleanup candidate for distant scenery, not traversable collision surfaces. Do not add a second render path to this build. |
| [model-viewer](https://github.com/google/model-viewer) | Asset-review page candidate only. The game already has a renderer. |
| [gsplat](https://github.com/nerfstudio-project/gsplat) | Offline GPU-backed capture reconstruction candidate; not a browser dependency. |
| [LYGIA](https://github.com/patriciogonzalezvivo/lygia) | Reference only pending licence review. The upstream [terms](https://github.com/patriciogonzalezvivo/lygia/blob/main/LICENSE.md) are not an ordinary permissive runtime dependency. |
| [LivePortrait](https://github.com/KlingAIResearch/LivePortrait) | Hold. Its [licence notices](https://github.com/KlingAIResearch/LivePortrait/blob/main/LICENSE) flag non-commercial InsightFace models; likeness work calls for consent and separately cleared inputs and weights. |
| [Open3D](https://github.com/isl-org/Open3D) | Offline point-cloud cleanup candidate when the project has its own scan. No scan was required here. |
| [MeshLab](https://github.com/cnr-isti-vclab/meshlab) | External mesh inspection and decimation candidate. No code bundled. |
| [InstantMesh](https://github.com/TencentARC/InstantMesh) | Offline alternative for consented single-image prototypes, subject to separate weights and dependency review. |
| [Trimesh](https://github.com/mikedh/trimesh) | **Used offline on geometry QA.** No runtime package. |

Use splats for backgrounds only if a measured device budget justifies their
added renderer cost. Give each close-up appliance or furniture asset the same
offline geometry checks and verify its interaction and collider in the game.

## Espresso fixture

The same authoring flow now bakes an original recessed espresso machine shell.
It has a metre-space support box on the island, a cup that fills in real time,
and a camera close-up. Brew completes after 180 fixed simulation ticks (three
seconds of simulation), with explicit cancel and reset actions. The browser
uses the baked shell and small procedural hardware; neither Python library is
loaded at runtime.

```sh
/tmp/skyhouse-asset-env/bin/python scripts/asset-authoring/skyhouse_espresso.py
/tmp/skyhouse-asset-env/bin/python scripts/asset-authoring/skyhouse_espresso.py --check
CHROME_PATH=/path/to/chromium node scripts/skyhouse-espresso-browser.mjs http://127.0.0.1:3416
```

### Panorama lounge finishes

The original slab coffee table and walnut receiver cabinet keep the layout's
existing collision footprints and support heights. The working radio now has a
receiver face on the credenza. Satin stone and oiled walnut
each use a deterministic 128² colour, tangent-space normal and roughness map baked
at scene mount. These are original procedural finishes, not external assets.
They use the existing room lights and instancing: no HDR download, extra lights,
or per-frame reflection pass. Other room furniture and mobile floor shading are
unchanged.

### Afterlight lighting and terrace (R-148)

- One PMREM `RoomEnvironment` map lights the hero surfaces; no HDR download and
  no runtime reflection pass. Plaster and ceiling remain Lambert, keeping the
  standard-material cost to wood, stone, metal, glass and brass.
- One sky-dome shader replaces the flat background gradient on the exterior
  view, with deterministic stars and a moon glow. Fog colour still follows the
  room's dusk/sunrise control.
- The rooftop terrace, palms, planters, neon blades, low-poly lamps/barriers
  and quay are original geometry in `world-dressing.js`. Absorbed PolyHaven
  CC0 bundles stay whole under `public/assets/kanda/polyhaven/`; only the
  228-triangle wet floor sign is drawn. `ToyCar.glb` is reused from the
  existing Open World manifest and ledger.
- Benchmark: `node scripts/kanda-bench.mjs <origin> <label> <shot-dir>` prints
  frames, seconds, fps, p95 frame time, draw calls, triangles, shading mode and
  dpr at 390 and 1440. It is a headless software-WebGL reading, not a phone GPU
  target.
