#!/usr/bin/env bash
# Build Avante Engine: the raw ABI module only, then stamp it and prove the
# stamp matches. The typed wasm-bindgen pair is no longer deployed: no browser
# flow requested /avante/pkg/ (R-123), and the raw module is the fallback every
# surface already uses. The Rust `bindings` feature and SDK BindingsBackend stay
# available upstream for an explicit opt-in.
set -euo pipefail
cd "$(dirname "$0")/.."

# rustup installs here; a login shell would have it, a build agent might not.
export PATH="$HOME/.cargo/bin:$PATH"

ENGINE=$(bash scripts/fetch-engine.sh)
CRATE="$ENGINE/crates/avante-engine"
# The release profile lives in the engine's workspace manifest, so the build runs
# from the checkout it came from. Building the crate alone lands on the default
# profile and produces a module that is not the one upstream publishes.
WASM="$ENGINE/target/wasm32-unknown-unknown/release/avante_engine.wasm"

command -v cargo >/dev/null 2>&1 || {
  echo "build-avante: cargo not found. Install rustup and add wasm32-unknown-unknown." >&2
  exit 1
}

cargo build --release --manifest-path "$CRATE/Cargo.toml" --target wasm32-unknown-unknown
cp "$WASM" public/avante/avante_engine.wasm
rm -rf public/avante/pkg

# Stamp and check the raw artifact against its sources and the lock.
node scripts/stamp-avante.mjs
node scripts/check-avante.mjs
