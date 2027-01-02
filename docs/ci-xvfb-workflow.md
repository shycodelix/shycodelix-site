# CI workflow edit still needed: Xvfb step

`.github/workflows/ci.yml` was left untouched while fixing the vendor lint and
provenance checks because changing a workflow file needs a token with
`workflow` scope.

The Kanda native background browser step still needs that workflow-scope edit.
It checks `command -v xvfb-run` and runs
`xvfb-run ... node scripts/kanda-background-browser.mjs`. Pass 44 reported this
Xvfb step at line 479; the current file has the same step near line 512.

No workflow file was changed here. Someone with a workflow-scope token must
update and verify that step in `.github/workflows/ci.yml`.
