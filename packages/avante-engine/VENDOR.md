# Vendored media compute

`src/media-compute.js` and `src/media-compute.d.ts` in this folder are a copy of
the Avante SDK's media half, so a surface can score, caption and frame a clip
without a second implementation drifting away from the canonical one.

| | |
| --- | --- |
| Source | `github.com/shycodelix/avante` — `packages/avante-engine-sdk/src/media-compute.js` |
| Commit | `197cc333cffa` (`feat(media): score a clip against its feed's cut cadence`) |
| JS digest | `sha256:cf4dfedcf3bb9bf6f599a5f1e4d6faf210ce7000a305c0e37b159f053495f9ea` |
| Types digest | `sha256:b6b17b9407d82d52dff5882379a75dc98822f61b91457da28c5db5ea8d77a1bb` |

## Copying a new revision

The canonical file is copied byte for byte and a four-line header is prepended;
the digests above are of the *canonical* file, so they are the thing to compare.

```sh
node packages/avante-engine/scripts/vendor-media.mjs <commit>
```

It fetches the canonical file, refuses it unless its digest is the one recorded
here, prepends the header and writes it into `src/`.

`scripts/test-avante-vendor.mjs` checks the digests recorded here, the module's
exports and its golden scoring vector, so an edited copy fails CI instead of a
player's timeline.

## Why a copy and not a dependency

The site builds on Workers and the desktop app builds native; both consume the
same table (`avante/docs/MEDIA.md`). A copy with a pinned digest is the same
guarantee a lockfile gives, without pretending this repository owns the source.
