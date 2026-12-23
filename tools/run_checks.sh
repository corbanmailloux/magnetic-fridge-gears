#!/usr/bin/env bash
# Full validation suite for the SCAD models.
#
# Renders the parts with OpenSCAD (Manifold backend) and checks them against
# the reference STEP exports and over a matrix of parameter variations.
#
# Usage:
#   ./run_checks.sh                                   # uses ./.venv/bin/python or $PYTHON
#   PYTHON=/path/to/venv/bin/python ./run_checks.sh
#   OPENSCAD=/path/to/openscad PYTHON=... ./run_checks.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"

OPENSCAD="${OPENSCAD:-/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD}"
if [ ! -x "$OPENSCAD" ]; then OPENSCAD="$(command -v openscad || true)"; fi
if [ -z "$OPENSCAD" ]; then echo "OpenSCAD not found: set OPENSCAD=/path/to/openscad"; exit 1; fi
export OPENSCAD

PY="${PYTHON:-$HERE/.venv/bin/python}"
if [ ! -x "$PY" ]; then PY="$(command -v python3)"; fi

W="$HERE/_work"; mkdir -p "$W/base" "$W/feat"

render() { # render <scad> <part> <out.stl>
  "$OPENSCAD" -D "part=\"$2\"" -o "$3" "$1" 2>&1 | grep -E "ERROR|WARNING" || true
}

echo "== Rendering base model (Previous Versions/magnet_gear.scad)"
for p in gear mount cap; do render "$ROOT/Previous Versions/magnet_gear.scad" "$p" "$W/base/$p.stl"; done
echo "== Rendering feature model (Previous Versions/magnet_gear_features.scad, original style)"
for p in crank_handle crank_insert gear; do render "$ROOT/Previous Versions/magnet_gear_features.scad" "$p" "$W/feat/$p.stl"; done

echo "== validate.py: base model vs STEP exports"
"$PY" "$HERE/validate.py"
echo "== validate_crank.py: crank parts vs STEP exports"
"$PY" "$HERE/validate_crank.py"
echo "== sweep_base_features.py: base parameters on the feature copy (crank off)"
"$PY" "$HERE/sweep_base_features.py"
echo "== sweep_crank.py: crank feature parameters (original style)"
"$PY" "$HERE/sweep_crank.py"
echo "== sweep_styles.py: handle styles (original / stubby / hex)"
"$PY" "$HERE/sweep_styles.py"
echo "== sweep_patterns.py: inlaid face patterns (magnet_gear_generator.scad)"
"$PY" "$HERE/sweep_patterns.py"
echo "== sweep_finger_hole.py: chamfered finger hole (magnet_gear_generator.scad)"
"$PY" "$HERE/sweep_finger_hole.py"
echo "== check_orientation.py: print-plate export orientations and magnet cavities"
"$PY" "$HERE/check_orientation.py"
echo "== All checks finished."
