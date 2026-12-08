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

/**
 * Load every model the manifest lists. Resolves to an array of
 * `{ row, gltf }` in manifest order, dropping any row that failed — the caller
 * matches on `row.id`, so a partial result is a partial upgrade, never an
 * error. An empty array means "nothing arrived; keep what you had".
 */
export async function loadManifestModels(THREE, { manifestUrl = MANIFEST_URL } = {}) {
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

  const loaded = await Promise.all(
    rows.map(async (row) => {
      if (!row?.path) return null
      try {
        const gltf = await loader.loadAsync(row.path)
        return { row, gltf }
      } catch {
        return null
      }
    }),
  )
  return loaded.filter(Boolean)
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
