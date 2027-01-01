#!/usr/bin/env bash
# Keep the distributable engine snapshot (assets/engine, copied into new projects
# by scripts/install.sh) identical to the live engine (src/engine).
#
#   bash scripts/sync-engine.sh           # mirror src/engine -> assets/engine
#   bash scripts/sync-engine.sh --check   # exit 1 if the two have drifted (for CI)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/src/engine"
DST="$ROOT/assets/engine"

if [ ! -d "$SRC" ]; then
  echo "ERROR: source engine not found: $SRC" >&2
  exit 1
fi

if [ "${1:-}" = "--check" ]; then
  if diff -rq "$SRC" "$DST" >/dev/null 2>&1; then
    echo "engine snapshot is in sync (src/engine == assets/engine)"
    exit 0
  fi
  echo "ERROR: assets/engine has drifted from src/engine:" >&2
  diff -rq "$SRC" "$DST" >&2 || true
  echo "Fix with: npm run engine:sync" >&2
  exit 1
fi

rm -rf "$DST"
mkdir -p "$DST"
cp -R "$SRC/." "$DST/"
echo "Synced src/engine -> assets/engine ($(find "$DST" -type f | wc -l | tr -d ' ') files)"
