# Handover

## Current state

This note replaces the old handover status, which described CI failures and roadmap items that have since changed. The workbench roadmap is implemented in the working tree but is not yet verified in GitHub Actions.

- Repository: `shycodelix-site`; branch `main`; remote `origin` is `https://github.com/shycodelix/shycodelix-site`.
- Base commit: `6b9a47b` (`fix: align CI with the current tool set`). Current changes are uncommitted and have not been pushed.
- The base commit's latest CI failed the JSON-position test (85 passed, 1 failed); current edits add a fallback scanner and exact line/column coverage, still awaiting CI.
- `publish_preview` succeeded for the current site changes at `https://shy-jble--preview.freemilk.app`. It is a build result, not visual or functional QA.
- Leave visual and manual functional QA to the user; do not repeatedly inspect the preview.

## Implemented in this working tree

- Shared `components/FileDrop.js` for local picker/drop handling, supported-type checks, size/count limits, rejection feedback, and touch-appropriate copy.
- Smart paste/file handoff in `components/Tools.js`, `components/Desktop.js`, `components/ToolJson.js`, `components/ToolCodeLab.js`, `components/ToolStudio.js`, `components/ToolImageLab.js`, `components/ToolMediaLab.js`, and `components/ToolPdfLab.js`.
- MIME and extension fallback routing in `lib/tools.js`; paste routes cover colour, JSON, URL, timecode and plain text. File routes cover images, audio, video, PDF and text, including common formats with empty or generic MIME types.
- Image workflow updates in `components/ToolImageLab.js`: AVIF encoder verification, ASCII-art output, image handoff and shared file picker. Shared pickers and MIME fallback also reach `components/ToolImage.js`, `components/ToolPalette.js`, `components/ToolRaster.js` and `components/ToolPdfLab.js`.
- Video trim/mute export in `components/ToolMediaLab.js` using browser `captureStream` and `MediaRecorder` where supported; includes bounds checks, progress/stop, preview/download and failure feedback.
- `lib/nerd.js` adds `asciiArt` and a JSON error-position fallback; `scripts/test-nerd.mjs` and `scripts/test-tools.mjs` cover these utilities and routing.
- `scripts/workbench-browser.mjs` exercises pasted JSON/colour/URL/timecode/text, text/PDF/image/audio/video file handoff, ASCII output, audio trim and muted video export with generated fixtures. `.github/workflows/ci.yml` now runs it as the fifth CI job.
- `scripts/check-export.mjs` checks page title/description, canonical host, Open Graph and Twitter metadata in the export.
- `README.md` describes the current workbench and CI. This file is an updated checkpoint; replace its pending verification with the final CI result and commit once checks pass.

## Verification and next actions

1. Commit and push the current implementation so GitHub Actions can run it. This is necessary because the repository has no local test/build runner in this environment.
2. Check the pushed commit with `github_checks`. The workflow runs six Node test suites, the static export build and metadata checks, contrast sweeps, motion contract, accessibility audit and the new workbench browser flows.
3. If any check fails, read its log, fix the cause, commit and push the fix, then check that run. Do not claim tests passed until all required jobs pass.
4. After checks pass, replace this pending status with the tested commit and run URL, then make and push a docs-only handover update. CI ignores markdown-only pushes.
5. Do not publish or inspect the preview again unless a code fix requires a new build; visual/functional QA remains with the user.

## Constraints

- Keep the existing Next.js static-export stack. No runtime dependency or API key was added; `axe-core@4.14.1` remains installed only in CI using `npm install --no-save`.
- Browser video encoding varies by browser. The source is never changed, and unsupported capture/encoding reports a user-facing error.
- There is no `DESIGN.md`, lint script or typecheck script. TypeScript migration, linting and typechecking were not part of this work.
- Commit and push were requested if checks pass; never commit secrets. The work should remain uncommitted until the verification/push sequence is completed.
