/* ---------------------------------------------------------------------------
   Avante Open World — the glTF loader for the verified manifest.

   `public/assets/open-world/manifest.json` lists every model binary the build
   gate (`scripts/verify-3d-assets.mjs`) refuses to ship without. This module is
   the runtime half of that contract: it fetches the manifest, loads each row
   with three's GLTFLoader, and resolves with what actually arrived.

   The rule for every caller: a model that does not arrive is not a blank
   screen and not a primitive stand-in — the caller keeps drawing exactly what
   it drew before. A load failure is a quality downgrade, the same decision the
   renderer makes when WebGL is missing.
   --------------------------------------------------------------------------- */

export const MANIFEST_URL = "/assets/open-world/manifest.json"

/** How long one model may take before it is skipped for this visit. Long enough
 *  for a 5 MB car on a slow phone, short enough that a stuck request cannot
 *  keep the whole scene on its fallbacks. */
export const LOAD_DEADLINE_MS = 60000
/** Lazy rows are allowed a much longer deadline on purpose: the deadline exists
 *  to stop a hung *fetch* holding the lane, but `loadAsync` also covers the parse,
 *  and a parse cancelled mid-flight throws away bytes that already arrived. The
 *  row table showed twenty-three rows timing out with every byte downloaded. */
export const LAZY_DEADLINE_MS = 180000

/** Resolve to the value, or to null if the promise takes longer than `ms`. */
function withDeadline(promise, ms) {
  // A rejected load is NOT a timeout. This used to `resolve(null)` on rejection,
  // so every parse failure was reported as "timeout" with the budget as the
  // elapsed time — a 180 s timer appearing to fire after 5 s, and three passes
  // spent tuning a deadline that was never the thing failing.
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const error = new Error(`timed out after ${ms} ms`)
      error.name = "TimeoutError"
      error.elapsed = ms
      reject(error)
    }, ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

/**
 * Load every model the manifest lists. Resolves to an array of
 * `{ row, gltf }` in manifest order, dropping any row that failed — the caller
 * matches on `row.id`, so a partial result is a partial upgrade, never an
 * error. An empty array means "nothing arrived; keep what you had".
 */
export async function loadManifestModels(THREE, { manifestUrl = MANIFEST_URL, onModel = null, onRow = null } = {}) {
  let manifest
  try {
    const response = await fetch(manifestUrl)
    if (!response.ok) return []
    manifest = await response.json()
  } catch {
    return []
  }
  const rows = Array.isArray(manifest?.assets) ? manifest.assets : []
  if (!rows.length) return []

  let GLTFLoader
  try {
    ({ GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js"))
  } catch {
    return []
  }
  const loader = new GLTFLoader()

  // A row that never settles must not hold every other row hostage. This was a
  // real outage of the quality upgrade: one slow 5 MB model kept `Promise.all`
  // pending forever, so the avatar, the coupe and the rigged crowd all silently
  // stayed at their fallbacks while the network tab showed every file loading.
  // Each row now has its own deadline, and what arrived is applied.
  // `onRow(row, phase, detail)` is the phase table: fetch start, fetch end,
  // parse end, mount, and the reason a row was dropped. A silent catch is how a
  // whole row disappears while `stats()` keeps saying the scene is fine.
  const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now())
  const report = (row, phase, detail) => {
    if (typeof onRow !== "function") return
    try {
      onRow(row, phase, detail)
    } catch {
      // A listener that throws must not cost the row.
    }
  }
  // Bounded concurrency. Firing 38 `loadAsync` calls at once queued 38 parses on
  // one main thread: each row waited behind the others and blew its own deadline,
  // so 23 rows timed out with every byte already downloaded. Four at a time keeps
  // the queue moving without thrashing the parser.
  const LANE_CONCURRENCY = 4
  const limited = async (list) => {
    const queue = list.slice()
    const entries = []
    const worker = async () => {
      while (queue.length) {
        const row = queue.shift()
        try {
          const entry = await loadRow(row)
          if (entry) entries.push(entry)
        } catch {
          // Already reported through `onRow`; one bad row must not stop the lane.
        }
      }
    }
    await Promise.all(Array.from({ length: Math.max(1, Math.min(LANE_CONCURRENCY, queue.length)) }, worker))
    return entries
  }

  const loadRow = async (row) => {
    if (!row?.path) return null
    const startedAt = clock()
    report(row, "start")
    const elapsed = () => Math.round(clock() - startedAt)
    let gltf = null
    try {
      // Fetch and parse as separate phases on purpose. `loadAsync` hides the HTTP
      // status and reports a network error and a parse error through the same
      // channel, which is how a five-second parse rejection wore a timeout label
      // for three passes.
      const budget = row.priority === "eager" ? LOAD_DEADLINE_MS : LAZY_DEADLINE_MS
      const response = await withDeadline(fetch(row.path), budget)
      report(row, "fetched", { status: response.status, ms: elapsed() })
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} for ${row.path}`)
        error.name = "HttpError"
        error.status = response.status
        throw error
      }
      const buffer = await response.arrayBuffer()
      report(row, "downloaded", { bytes: buffer.byteLength, ms: elapsed() })
      const base = row.path.slice(0, row.path.lastIndexOf("/") + 1)
      gltf = await withDeadline(loader.parseAsync(buffer, base), budget)
    } catch (error) {
      // The truth, in one record: what elapsed, what kind of error, what it said.
      report(row, "failed", {
        elapsed: elapsed(),
        name: error?.name || "Error",
        message: error?.message ? String(error.message) : String(error),
        status: error?.status ?? null,
      })
      throw error
    }
    report(row, "parsed", { ms: elapsed() })
    const entry = { row, gltf }
    // Hand the row over the moment it parses. Waiting for the whole manifest
    // is what made the first person take half a minute to appear.
    if (typeof onModel === "function") {
      try {
        onModel(entry)
      } catch (error) {
        // One row that the scene cannot use must not stop the others — but it
        // must never be silent either.
        report(row, "mount-error", {
          elapsed: elapsed(),
          name: error?.name || "Error",
          message: error?.message ? String(error.message) : String(error),
        })
      }
    }
    report(row, "mounted", { ms: elapsed() })
    return entry
  }

  // Two lanes. `eager` is the critical path — one small body plus whatever the
  // avatar needs — and everything else waits for idle time, so a 5 MB car can no
  // longer compete with the first person for the pipe.
  const eager = rows.filter((row) => row?.priority === "eager")
  const lazy = rows.filter((row) => row?.priority !== "eager")

  // Both lanes start together. Waiting for the eager lane to *settle* before
  // requesting idle time meant one slow row — a 30 s deadline, not an error —
  // held every other model, so `stats()` showed `models: 1` a minute after load
  // while every file had long since downloaded. Idle time is still used, but only
  // to yield the frame the eager row is landing on.
  if (lazy.length) {
    const start = () => {
      // Fire and forget: these rows call `onModel` themselves as they land.
      void limited(lazy)
    }
    if (typeof requestIdleCallback === "function") requestIdleCallback(start, { timeout: 2000 })
    else setTimeout(start, 50)
  }
  const entries = await limited(eager.length ? eager : rows.slice(0, 1))

  return entries
}

/** Material names that are body paint on a kit vehicle. */
const PAINT_NAME = /(white|blue|body|paint|cabin|livery|panel)/i;
/** Material names that are never paint, even when they also match the above. */
const NOT_PAINT_NAME = /(glass|tyre|tire|wheel|hub|metal|dark|black|red|lamp|light|chrome|bumper|grill)/i;
/** Node names that are a wheel, a tyre or a hub. */
const WHEEL_NAME = /(tyre|tire|wheel|hub)/i;

/**
 * Fit a loaded vehicle into the coupe's slot.
 *
 * The district's heading runs along +X (the coupe's body is long on X and the
 * sim drives `rotation.y` from `car.dir`), so a car authored nose-along-Z is
 * turned first. Then the longest horizontal run is scaled to `length`, the
 * tyres are put on y = 0 and the body is centred on its own axis, which is what
 * makes the contact solver's `wheelRadius` and the camera's shoulder offset
 * land where they already expect a car to be.
 *
 * Returns null for a model with no extent rather than dividing by zero.
 */
export function fitVehicle(THREE, scene, length = 1.9) {
  if (!scene || !(length > 0)) return null;
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  box.getSize(size);
  if (!(size.x > 0) || !(size.y > 0) || !(size.z > 0)) return null;

  // A nose-along-Z car would drive sideways: turn it once, before measuring.
  if (size.z > size.x) {
    scene.rotation.y = Math.PI / 2;
    scene.updateMatrixWorld(true);
  }

  const turned = new THREE.Box3().setFromObject(scene);
  const span = new THREE.Vector3();
  turned.getSize(span);
  const run = Math.max(span.x, span.z) || length;
  scene.scale.multiplyScalar(length / run);
  scene.updateMatrixWorld(true);

  const fitted = new THREE.Box3().setFromObject(scene);
  const centre = new THREE.Vector3();
  fitted.getCenter(centre);
  scene.position.x -= centre.x;
  scene.position.z -= centre.z;
  scene.position.y -= fitted.min.y;
  return scene;
}

/**
 * Tag the vehicle's paint materials the way the respray reads them.
 *
 * `setVehicle` looks for `material.userData.body`; a kit car ships named
 * materials (`Kit white`, `Kit blue`, `Kit glass`, `Kit dark`), so the tag is
 * derived from the name rather than from a per-file table that would rot the
 * first time a model is re-cut. Returns the material names it tagged, which is
 * what a test and the pause menu's status can count.
 */
export function tagVehiclePaint(scene) {
  const tagged = [];
  scene.traverse((object) => {
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material || material.userData?.body) continue;
      const name = String(material.name || "");
      if (!PAINT_NAME.test(name) || NOT_PAINT_NAME.test(name)) continue;
      material.userData = { ...(material.userData || {}), body: true };
      tagged.push(name);
    }
  });
  return tagged;
}

/**
 * The wheels a car can actually roll on.
 *
 * A wheel node spins about its own origin, so a node whose geometry is centred
 * on that origin turns in place and one whose geometry sits off-centre would
 * orbit a point beside the car — a worse artefact than a static wheel. So the
 * geometry's centre is checked against its own size (within a tenth of its
 * largest extent) and an off-centre wheel is left out rather than animated.
 * Returns the nodes to rotate, in the order they were found.
 */
export function wheelSpinNodes(THREE, scene) {
  // The kit names its wheels (`wheel-front-left`, …) on meshes whose geometry is
  // authored away from the origin, so the old rule — "only an origin-centred mesh
  // can spin" — found zero wheels on every kit car. The rule's *intent* is that a
  // spun wheel must turn about its own hub, not orbit the car, so the hub is moved
  // onto the pivot instead of the wheel being skipped: the geometry is re-centred
  // on its own bounding-box centre and the mesh's position is compensated by the
  // same offset. The wheel does not move; its pivot becomes its hub.
  const NAMED_WHEEL = /wheel[-_ ]?(front|back|rear)[-_ ]?(left|right)|wheel[-_ ]?[lr][fb]|wheel[-_ ]?[fb][lr]/i;

  /** Move a mesh's hub onto its own origin. Returns true when it is now centred. */
  const recentre = (mesh) => {
    const geometry = mesh?.geometry;
    if (!geometry) return false;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (!box) return false;
    const hub = new THREE.Vector3();
    box.getCenter(hub);
    if (hub.lengthSq() < 1e-12) return true;
    // `BufferGeometry.translate` already shifts the stored bounding box, so the
    // geometry's recorded hub is at the origin once this returns.
    geometry.translate(-hub.x, -hub.y, -hub.z);
    // Compensate in the mesh's own parent space; kit wheels carry no rotation or
    // scale of their own, which is what makes the offset a plain translation.
    mesh.position.add(hub);
    return true;
  };

  /** The object that owns this wheel, with its hub on its pivot, or null. */
  const spinTarget = (object) => {
    const name = String(object.name || "");
    if (!WHEEL_NAME.test(name) && !NAMED_WHEEL.test(name)) return null;
    if (object.isMesh) return recentre(object) ? object : null;
    const meshes = [];
    object.traverse((child) => {
      if (child !== object && child.isMesh) meshes.push(child);
    });
    // One tyre per named node: a node holding several meshes has no single hub.
    return meshes.length === 1 && recentre(meshes[0]) ? object : null;
  };

  const wheels = [];
  scene.traverse((object) => {
    const target = spinTarget(object);
    if (!target) return;
    // A node and its child can both match a wheel name; the outer one owns the hub.
    if (wheels.some((wheel) => target.getObjectById(wheel.id))) return;
    target.userData.spinBase = target.rotation.z;
    wheels.push(target);
  });
  return wheels;
}

/**
 * Fit a loaded scene into an avatar slot: scaled to a human height, feet on
 * the floor, centred on its own axis. Returns the prepared scene so the caller
 * can add it to its own wrapper, and the wrapper keeps owning the rotation.
 */
export function fitAvatar(THREE, scene, height = 1.7) {
  const box = new THREE.Box3().setFromObject(scene)
  const size = new THREE.Vector3()
  box.getSize(size)
  if (!(size.y > 0) || !(size.x > 0) || !(size.z > 0)) return null
  const scale = height / size.y
  scene.scale.setScalar(scale)
  const fitted = new THREE.Box3().setFromObject(scene)
  const centre = new THREE.Vector3()
  fitted.getCenter(centre)
  scene.position.x -= centre.x
  scene.position.z -= centre.z
  scene.position.y -= fitted.min.y
  return scene
}
