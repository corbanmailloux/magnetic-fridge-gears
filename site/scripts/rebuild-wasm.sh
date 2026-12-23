#!/usr/bin/env bash
# Rebuild the vendored OpenSCAD WASM binary.
#
# Pins:
#   openscad-wasm  dc2ff913b4193b1ebfef863da3f7e84f8fbc1e11
#   OpenSCAD       b9b9870dbc0f8b7c4fe71e8ed2c4a4a763802c62 (2026.12.02, git b9b9870d)
#
# The openscad-wasm Makefile pins every other dependency (lib3mf, Manifold's
# parent OpenSCAD submodule, CGAL, etc.). OpenSCAD's CMake defaults its version
# to the build date, so this script writes VERSION.txt into the pinned source to
# stamp the exact release version.
#
# Requirements: Docker (running), Git, GNU make 4+ (gmake on macOS), Node.js.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
SITE_DIR="$(cd "$HERE/.." && pwd)"
OUT_DIR="$SITE_DIR/public/wasm"
BUILD_ROOT="${WASM_BUILD_ROOT:-$SITE_DIR/.wasm-build}"
SRC_DIR="$BUILD_ROOT/openscad-wasm"

OPENSCAD_WASM_COMMIT="dc2ff913b4193b1ebfef863da3f7e84f8fbc1e11"
OPENSCAD_COMMIT="b9b9870dbc0f8b7c4fe71e8ed2c4a4a763802c62"
OPENSCAD_VERSION="2026.12.02"
OPENSCAD_WASM_REPO="https://github.com/openscad/openscad-wasm.git"

if command -v gmake >/dev/null 2>&1; then
  MAKE="gmake"
elif make --version 2>/dev/null | grep -qE 'GNU Make [4-9]\.'; then
  MAKE="make"
else
  echo "error: GNU make 4+ is required (on macOS: brew install make, then use gmake)" >&2
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "error: docker is required" >&2
  exit 1
fi
if ! docker info >/dev/null 2>&1; then
  echo "error: Docker daemon is not running" >&2
  exit 1
fi

mkdir -p "$BUILD_ROOT"

# Dependencies are cloned once per pin set; a pin change clears the stale tree.
PINS_FILE="$BUILD_ROOT/pins"
PINS="$OPENSCAD_WASM_COMMIT $OPENSCAD_COMMIT $OPENSCAD_VERSION"
if [ -f "$PINS_FILE" ] && [ "$(cat "$PINS_FILE")" != "$PINS" ]; then
  rm -rf "$SRC_DIR/libs"
fi
printf '%s\n' "$PINS" > "$PINS_FILE"

if [ ! -d "$SRC_DIR/.git" ]; then
  git clone "$OPENSCAD_WASM_REPO" "$SRC_DIR"
fi
git -C "$SRC_DIR" fetch --depth 1 origin "$OPENSCAD_WASM_COMMIT"
git -C "$SRC_DIR" checkout --detach "$OPENSCAD_WASM_COMMIT"
# The upstream Dockerfile compiles with -O3 and four parallel jobs; CGAL
# translation units then exceed an 8 GB Docker VM. Use -O2 and one job instead.
git -C "$SRC_DIR" checkout -- Dockerfile
git -C "$SRC_DIR" apply "$HERE/patches/openscad-wasm-low-memory.patch"

echo "==> Fetching pinned dependencies"
"$MAKE" -C "$SRC_DIR" libs OPENSCAD_REF="$OPENSCAD_COMMIT"

# Record the exact version in the pinned OpenSCAD source before Docker copies it.
printf '%s\n' "$OPENSCAD_VERSION" > "$SRC_DIR/libs/openscad/VERSION.txt"

echo "==> Building OpenSCAD $OPENSCAD_VERSION WASM (OpenSCAD commit ${OPENSCAD_COMMIT:0:8})"
rm -f "$SRC_DIR/build/openscad.wasm.js" "$SRC_DIR/build/openscad.wasm"
"$MAKE" -C "$SRC_DIR" build/openscad.wasm.js ENV=release OPENSCAD_REF="$OPENSCAD_COMMIT"

if [ ! -s "$SRC_DIR/build/openscad.wasm.js" ] || [ ! -s "$SRC_DIR/build/openscad.wasm" ]; then
  echo "error: build finished without openscad.wasm.js / openscad.wasm" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
cp "$SRC_DIR/build/openscad.wasm.js" "$OUT_DIR/openscad.wasm.js"
cp "$SRC_DIR/build/openscad.wasm" "$OUT_DIR/openscad.wasm"
chmod 644 "$OUT_DIR/openscad.wasm.js" "$OUT_DIR/openscad.wasm"

OPENSCAD_VERSION="$OPENSCAD_VERSION" \
OPENSCAD_COMMIT="$OPENSCAD_COMMIT" \
OPENSCAD_WASM_COMMIT="$OPENSCAD_WASM_COMMIT" \
OUT_DIR="$OUT_DIR" \
node --input-type=module <<'NODE'
import { createHash } from 'node:crypto';
import { readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';

const outDir = process.env.OUT_DIR;
const files = {};
for (const name of ['openscad.wasm.js', 'openscad.wasm']) {
  const data = await readFile(path.join(outDir, name));
  const info = await stat(path.join(outDir, name));
  files[name] = {
    bytes: info.size,
    sha256: createHash('sha256').update(data).digest('hex'),
  };
}
const manifest = {
  openscadVersion: process.env.OPENSCAD_VERSION,
  openscadCommit: process.env.OPENSCAD_COMMIT,
  openscadWasmCommit: process.env.OPENSCAD_WASM_COMMIT,
  builtAt: new Date().toISOString(),
  files,
};
await writeFile(
  path.join(outDir, 'manifest.json'),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(JSON.stringify(manifest, null, 2));
NODE

echo "==> Vendored WASM files updated in $OUT_DIR"
