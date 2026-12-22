#!/usr/bin/env bash
# Export one patterned gear as a colored 3MF plus aligned per-object STLs.
#
# Usage:
#   tools/export_pattern.sh <pattern> <out_dir> [extra openscad -D args...]
#
# Example:
#   tools/export_pattern.sh spiral ./export_spiral -D 'gear_pattern_depth=1' -D 'gear_teeth=20'
#
# Outputs (all in the same gear coordinate frame, so they line up automatically):
#   <out_dir>/gear_parts.3mf      multi-object 3MF: one named object per colour layer
#                                 (slicer-friendly; assign a filament per part)
#   <out_dir>/gear.3mf            OpenSCAD colored 3MF (single merged object)
#   <out_dir>/gear_single.stl     body + pattern union (single-colour gear)
#   <out_dir>/gear_body.stl       gear body with the pattern recess
#   <out_dir>/gear_pattern_1.stl  pattern colour layer 1
#   <out_dir>/gear_pattern_2.stl  pattern colour layer 2 (two-colour patterns only)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
SCAD="$ROOT/magnet_gear_generator.scad"

if [ $# -lt 2 ]; then
  echo "usage: $0 <pattern> <out_dir> [extra openscad -D args...]" >&2
  exit 2
fi

PATTERN="$1"
OUTDIR="$2"
shift 2
case "$PATTERN" in
  none|spiral|radioactive|eccentric|pinwheel|sunburst|rosette|cog) ;;
  *) echo "unknown pattern '$PATTERN' (use none, spiral, radioactive, eccentric, pinwheel, sunburst, rosette or cog)" >&2; exit 2 ;;
esac
case "$PATTERN" in
  spiral|pinwheel|sunburst|rosette) TWO_COLOUR=1 ;;
  *) TWO_COLOUR=0 ;;
esac

OPENSCAD="${OPENSCAD:-/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD}"
if [ ! -x "$OPENSCAD" ]; then OPENSCAD="$(command -v openscad || true)"; fi
if [ -z "$OPENSCAD" ]; then echo "OpenSCAD not found: set OPENSCAD=/path/to/openscad" >&2; exit 1; fi

mkdir -p "$OUTDIR"

EXTRA=("$@")
render_extra() {
  local part="$1" out="$2" log
  log="$(mktemp)"
  if [ "${#EXTRA[@]}" -gt 0 ]; then
    if ! "$OPENSCAD" -D "part=\"$part\"" -D "gear_pattern=\"$PATTERN\"" "${EXTRA[@]}" -o "$out" "$SCAD" >"$log" 2>&1; then
      cat "$log" >&2; rm -f "$log"; exit 1
    fi
  else
    if ! "$OPENSCAD" -D "part=\"$part\"" -D "gear_pattern=\"$PATTERN\"" -o "$out" "$SCAD" >"$log" 2>&1; then
      cat "$log" >&2; rm -f "$log"; exit 1
    fi
  fi
  rm -f "$log"
}

render_extra gear "$OUTDIR/gear.3mf"
render_extra gear "$OUTDIR/gear_single.stl"
render_extra gear_body "$OUTDIR/gear_body.stl"
if [ "$PATTERN" != "none" ]; then
  render_extra gear_pattern_1 "$OUTDIR/gear_pattern_1.stl"
  if [ "$TWO_COLOUR" = "1" ]; then
    render_extra gear_pattern_2 "$OUTDIR/gear_pattern_2.stl"
  fi
fi

# Build a true multi-object 3MF (one object per colour layer) from the aligned
# STL parts: OpenSCAD's own 3MF writer merges everything into a single object
# with per-triangle materials, which most slicers import as one body.
PYTHON="${PYTHON:-python3}"
if command -v "$PYTHON" >/dev/null 2>&1; then
  PARTS=("gear_body=$OUTDIR/gear_body.stl")
  if [ "$PATTERN" != "none" ]; then
    PARTS+=("gear_pattern_1=$OUTDIR/gear_pattern_1.stl")
    if [ "$TWO_COLOUR" = "1" ]; then
      PARTS+=("gear_pattern_2=$OUTDIR/gear_pattern_2.stl")
    fi
  fi
  rm -f "$OUTDIR/gear_parts.3mf"
  "$PYTHON" "$HERE/stl_parts_to_3mf.py" "$OUTDIR/gear_parts.3mf" "${PARTS[@]}" >/dev/null
else
  echo "warning: python3 not found; skipped gear_parts.3mf (separate STLs are still aligned)" >&2
fi

echo "Exported pattern '$PATTERN' to $OUTDIR:"
ls -1 "$OUTDIR"
