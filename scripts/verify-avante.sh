#!/usr/bin/env bash
# Verify Avante Engine end to end: the engine's own tests at the pin, the
# committed artifacts against their stamp, and the generated glue actually
# running.
#
# This is deliberately a shell script rather than an `npm test` one-liner: a
# fresh checkout or an extracted engine tree may not have `cargo` on the PATH
# that npm hands a script, and rustup installs it in `$HOME/.cargo/bin`. Setting
# the PATH here is the difference between "the package is broken" and "this
# shell was not a login shell".
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.cargo/bin:$PATH"

command -v cargo >/dev/null 2>&1 || {
  echo "verify-avante: cargo not found. Install rustup and add wasm32-unknown-unknown." >&2
  exit 1
}

ENGINE=$(bash scripts/fetch-engine.sh)
cargo test --manifest-path "$ENGINE/crates/avante-engine/Cargo.toml"
node scripts/check-avante.mjs
node scripts/smoke-avante.mjs
