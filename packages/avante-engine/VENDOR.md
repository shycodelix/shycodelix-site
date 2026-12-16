# Vendored media compute

`src/media-compute.js` and `src/media-compute.d.ts` in this folder are a copy of
the Avante SDK's media half, so a surface can score, caption and frame a clip
without a second implementation drifting away from the canonical one.

| | |
| --- | --- |
| Source | `github.com/shycodelix/avante` — `packages/avante-engine-sdk/src/media-compute.js` |
| Commit | `973ce69e87ef` (`test(media): one fixture both ports answer`) |
| JS digest | `sha256:b9361039020d72b8c30388da9c6c5b8d9ac25c1f3d4709168e67377eaf75d548` |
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

# Vendored agent layer

`src/agent.js` in this folder is a copy of the agent half of the Avante SDK's
`src/ai-cli.js` — the model router, the permission modes, the trace, Buffy's
consolidator, the sponsored slot, the session, the lanes and their disclosures,
the daily allowance, the jobs, the rail (now five groups, the bot's chats
included), the prompt profiles and the ensemble judge, the `@avanteenginebot`
bridge and the absorption gate. The other half of `ai-cli.js` (the `engine.*`
command registry the Rust CLI owns: `COMMANDS`, `cliName`, `commandById`,
`validateArgs`, `renderHelp`) is not vendored and has no surface here.

| | |
| --- | --- |
| Source | `github.com/shycodelix/avante` — `packages/avante-engine-sdk/src/ai-cli.js` |
| Copied by hand | so the terminal, the ask route and Buffy read one table |
| Parity gate | `scripts/test-agent.mjs`: the copy's export set is fixed, and every
table it carries is pinned by value — a re-vendor that drops or renames an export,
or drifts a table the site asserts, fails there |
| Upstream gate | `avante/scripts/test-ai-cli.mjs` asserts the same values, so a change
landing on one side and not the other fails one of the two suites |

## Updating it

Copy the agent half of `ai-cli.js` into `src/agent.js` (upstream wins on
disagreement), then run `node scripts/test-agent.mjs` in this repository: the
parity test names the first thing that is missing or changed.