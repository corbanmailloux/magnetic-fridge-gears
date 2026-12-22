#!/usr/bin/env bash
# Export one patterned print plate as a multi-object 3MF plus aligned STLs.
#
# Usage:
#   tools/export_print_plate.sh <pattern> <out_dir> [extra openscad -D args...]
#
# Example:
#   tools/export_print_plate.sh spiral ./plate_spiral -D 'gear_pattern_depth=1'
#
# Outputs (all in the print-plate coordinate frame, already face-down for the gear):
#   <out_dir>/print_plate_parts.3mf       multi-object 3MF: print_plate_body +
#                                         print_plate_pattern_1 [ + _2 ]
#   <out_dir>/print_plate_single.stl      whole plate union (single colour)
#   <out_dir>/print_plate_body.stl        plate without pattern inlays
#   <out_dir>/print_plate_pattern_1.stl   pattern colour layer 1 at the bed (z = 0)
#   <out_dir>/print_plate_pattern_2.stl   pattern colour layer 2 (two-colour only)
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

render_extra print_plate "$OUTDIR/print_plate_single.stl"
render_extra print_plate_body "$OUTDIR/print_plate_body.stl"
PARTS=("print_plate_body=$OUTDIR/print_plate_body.stl")
if [ "$PATTERN" != "none" ]; then
  render_extra print_plate_pattern_1 "$OUTDIR/print_plate_pattern_1.stl"
  PARTS+=("print_plate_pattern_1=$OUTDIR/print_plate_pattern_1.stl")
  if [ "$TWO_COLOUR" = "1" ]; then
    render_extra print_plate_pattern_2 "$OUTDIR/print_plate_pattern_2.stl"
    PARTS+=("print_plate_pattern_2=$OUTDIR/print_plate_pattern_2.stl")
  fi
fi

PYTHON="${PYTHON:-python3}"
if command -v "$PYTHON" >/dev/null 2>&1; then
  rm -f "$OUTDIR/print_plate_parts.3mf"
  "$PYTHON" "$HERE/stl_parts_to_3mf.py" "$OUTDIR/print_plate_parts.3mf" "${PARTS[@]}" >/dev/null
else
  echo "warning: python3 not found; skipped print_plate_parts.3mf (separate STLs are still aligned)" >&2
fi

echo "Exported print plate with pattern '$PATTERN' to $OUTDIR:"
ls -1 "$OUTDIR"
