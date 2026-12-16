#!/usr/bin/env bash
# Build Avante Engine: the raw ABI module only, run Binaryen 134's wasm-opt
# over it, then stamp it and prove the stamp matches. The typed wasm-bindgen
# pair is no longer deployed: no browser flow requested /avante/pkg/ (R-123),
# and the raw module is the fallback every surface already uses. The Rust
# `bindings` feature and SDK BindingsBackend stay available upstream for an
# explicit opt-in.
set -euo pipefail
cd "$(dirname "$0")/.."

# rustup installs here; a login shell would have it, a build agent might not.
export PATH="$HOME/.cargo/bin:$PATH"
# Binaryen 134 from its GitHub release tarball; CI puts its bin/ on PATH (or
# names the binary in WASM_OPT when another binaryen is already on PATH).
export WASM_OPT="${WASM_OPT:-wasm-opt}"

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
command -v "$WASM_OPT" >/dev/null 2>&1 || {
  echo "build-avante: wasm-opt (Binaryen 134) not found. Download binaryen-version_134.a-x86_64-linux.tar.gz from github.com/WebAssembly/binaryen/releases/tag/version_134.a and add its bin/ to PATH." >&2
  exit 1
}

cargo build --release --manifest-path "$CRATE/Cargo.toml" --target wasm32-unknown-unknown
cp "$WASM" public/avante/avante_engine.wasm
rm -rf public/avante/pkg

# One Binaryen pass over the committed module, with before/after bytes.
node scripts/optimize-wasm.mjs "raw module=public/avante/avante_engine.wasm"

# Stamp and check the raw artifact against its sources and the lock.
node scripts/stamp-avante.mjs
node scripts/check-avante.mjs
