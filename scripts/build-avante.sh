#!/usr/bin/env bash
# Build the Avante Engine module, put it where the site serves it, stamp it, and
# prove the stamp matches. One command, because the previous three-step ritual
# lived in a chat message and could be half-remembered.
set -euo pipefail
cd "$(dirname "$0")/.."

# rustup installs here; a login shell would have it, a build agent might not.
export PATH="$HOME/.cargo/bin:$PATH"

command -v cargo >/dev/null 2>&1 || {
  echo "build-avante: cargo not found. Install rustup and add wasm32-unknown-unknown." >&2
  exit 1
}

cargo build --release \
  --manifest-path crates/avante-engine/Cargo.toml \
  --target wasm32-unknown-unknown

cp crates/avante-engine/target/wasm32-unknown-unknown/release/avante_engine.wasm \
  public/avante/avante_engine.wasm

node scripts/stamp-avante.mjs
node scripts/check-avante.mjs
