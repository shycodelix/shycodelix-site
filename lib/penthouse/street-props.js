// Whole CC0 street props reused from the absorbed Open World ledger, placed on
// Lantern Lane. Digests and bytes match scripts/fixtures/kanda-provenance.json
// and the engine absorb ledger at the pinned revision; no file is copied.
export const STREET_PROPS = Object.freeze([
  Object.freeze({
    id: "prop-hydrant", kind: "model", url: "/assets/open-world/props/hydrant.glb",
    bytes: 1634340, digest: "f7dd7e1b477d690f0c9fb49c4286d1fdec3218c2c8c144d4d684912dbf66fa49",
    license: "CC0-1.0", height: 0.82, at: Object.freeze({ x: -3.18, y: 0, z: -3.4, rot: 0.22 }),
  }),
  Object.freeze({
    id: "prop-mailbox", kind: "model", url: "/assets/open-world/props/mailbox.glb",
    bytes: 801484, digest: "4b8312a36704e85819a530b55e0fc1c1df6a555d29ac8e95ce2889e8e729f17d",
    license: "CC0-1.0", height: 1.08, at: Object.freeze({ x: 3.16, y: 0, z: 2.55, rot: 0.12 }),
  }),
]);
