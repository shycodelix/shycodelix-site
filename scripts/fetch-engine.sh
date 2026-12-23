#!/usr/bin/env bash
# Print the path of a checkout of shycodelix/avante at the revision the lock pins.
#
# 1. Clone once into `.cache/avante-engine/<sha>` and check out the exact commit.
# 2. If git clone/fetch fails, fall back to the public commit tarball and write a
#    revision marker. If both fail, print a clear reason and exit non-zero so
#    callers can skip with that reason.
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
URL="${AVANTE_ENGINE_TARBALL_URL:-https://codeload.github.com/shycodelix/avante/tar.gz/$REV}"

if [ ! -f "$DIR/crates/avante-engine/Cargo.toml" ]; then
  mkdir -p "$CACHE"
  CLONE_OK=1
  if [ ! -d "$DIR/.git" ]; then
    if ! git clone --quiet --filter=blob:none --no-checkout https://github.com/shycodelix/avante.git "$DIR"; then
      CLONE_OK=0
    fi
  fi
  if [ "$CLONE_OK" = 1 ]; then
    if ! git -C "$DIR" fetch --quiet --depth 1 origin "$REV" || ! git -C "$DIR" checkout --quiet "$REV"; then
      CLONE_OK=0
    fi
  fi
  if [ "$CLONE_OK" != 1 ] || [ ! -f "$DIR/crates/avante-engine/Cargo.toml" ]; then
    rm -rf "$DIR"
    mkdir -p "$DIR"
    if command -v curl >/dev/null 2>&1 && curl -fsSL "$URL" | tar -xz --strip-components=1 -C "$DIR" && [ -f "$DIR/crates/avante-engine/Cargo.toml" ]; then
      printf '%s\n' "$REV" > "$DIR/.avante-engine-revision"
      echo "fetch-engine: git checkout failed; read public tarball $URL" >&2
    else
      rm -rf "$DIR"
      echo "fetch-engine: cannot read pinned engine $REV from git or public tarball $URL" >&2
      exit 2
    fi
  fi
fi

if [ -d "$DIR/.git" ]; then
  GOT=$(git -C "$DIR" rev-parse HEAD)
elif [ -f "$DIR/.avante-engine-revision" ]; then
  GOT=$(cat "$DIR/.avante-engine-revision")
else
  GOT=""
fi
if [ "$GOT" != "$REV" ]; then
  echo "fetch-engine: $DIR is at $GOT, not the pinned $REV — remove it and run again" >&2
  exit 1
fi

printf '%s\n' "$DIR"
