#!/usr/bin/env bash
# Print the path of a checkout of shycodelix/avante at the revision the lock pins.
#
# The site does not keep a copy of the engine's Rust. It keeps a pin, and this
# turns the pin into sources: clone once into `.cache/avante-engine/<sha>`, then
# check out that exact commit. A pin bump therefore changes the tree the module
# is built from, which is the whole point — a vendored copy made a pin bump a
# comment that changed nothing a browser runs.
#
# The checkout is verified against the pin before its path is printed: a cache
# that answers with another commit is the failure this exists to prevent.
#
#   ENGINE=$(bash scripts/fetch-engine.sh)
#   cargo test --manifest-path "$ENGINE/crates/avante-engine/Cargo.toml"
set -euo pipefail
cd "$(dirname "$0")/.."

REV=$(node -e '
  const lock = JSON.parse(require("fs").readFileSync("engine.lock.json", "utf8"));
  const rev = lock.revision || "";
  if (!/^[0-9a-f]{40}$/.test(rev)) {
    console.error("fetch-engine: engine.lock.json pins no full 40-character sha");
    process.exit(1);
  }
  process.stdout.write(rev);
')

CACHE="${AVANTE_ENGINE_CACHE:-.cache/avante-engine}"
DIR="$CACHE/$REV"

if [ ! -f "$DIR/crates/avante-engine/Cargo.toml" ]; then
  mkdir -p "$CACHE"
  if [ ! -d "$DIR/.git" ]; then
    git clone --quiet --filter=blob:none --no-checkout https://github.com/shycodelix/avante.git "$DIR"
  fi
  git -C "$DIR" fetch --quiet --depth 1 origin "$REV"
  git -C "$DIR" checkout --quiet "$REV"
fi

GOT=$(git -C "$DIR" rev-parse HEAD)
if [ "$GOT" != "$REV" ]; then
  echo "fetch-engine: $DIR is at $GOT, not the pinned $REV — remove it and run again" >&2
  exit 1
fi

printf '%s\n' "$DIR"
