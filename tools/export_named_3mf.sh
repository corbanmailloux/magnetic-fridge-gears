#!/usr/bin/env bash
# Export one part as a multi-object 3MF with descriptive component names.
#
# Usage:
#   tools/export_named_3mf.sh <part> <out.3mf> [extra openscad -D args...]
#
# Examples:
#   tools/export_named_3mf.sh print_plate plate.3mf -D 'gear_pattern="rosette"' -D 'crank_enabled=true'
#   tools/export_named_3mf.sh gear gear.3mf -D 'gear_pattern="spiral"'
#   tools/export_named_3mf.sh assembly assembly.3mf
#
# OpenSCAD's own 3MF writer always names objects "OpenSCAD Model N". This helper
# runs OpenSCAD with --enable lazy-union and then rewrites the object names using
# the preview colors: mount, cap, gear - N teeth, pattern 1, pattern 2,
# crank handle, crank insert, bearing (preview), bearing seals (preview),
# magnets (preview), screw (preview).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
SCAD="$ROOT/magnet_gear_generator.scad"

if [ $# -lt 2 ]; then
  echo "usage: $0 <part> <out.3mf> [extra openscad -D args...]" >&2
  exit 2
fi
PART="$1"
OUT="$2"
shift 2
EXTRA=("$@")

OPENSCAD="${OPENSCAD:-/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD}"
if [ ! -x "$OPENSCAD" ]; then OPENSCAD="$(command -v openscad || true)"; fi
if [ -z "$OPENSCAD" ]; then echo "OpenSCAD not found: set OPENSCAD=/path/to/openscad" >&2; exit 1; fi
PYTHON="${PYTHON:-python3}"

unquote() {
  local v="$1"
  v="${v#\"}"; v="${v%\"}"
  v="${v#\'}"; v="${v%\'}"
  printf '%s' "$v"
}

GEAR_TEETH="$(sed -n 's/^gear_teeth = \([0-9][0-9]*\);.*/\1/p' "$SCAD" | head -n 1)"
[ -n "$GEAR_TEETH" ] || GEAR_TEETH=15
MAPS=()
i=0
while [ $i -lt ${#EXTRA[@]} ]; do
  a="${EXTRA[$i]}"
  if [ "$a" = "-D" ]; then
    i=$((i + 1))
    if [ $i -ge ${#EXTRA[@]} ]; then break; fi
    expr="${EXTRA[$i]}"
  elif [[ "$a" == -D* ]]; then
    expr="${a#-D}"
  else
    i=$((i + 1))
    continue
  fi
  case "$expr" in
    gear_teeth=*)
      v="$(unquote "${expr#gear_teeth=}")"
      if [[ "$v" =~ ^[0-9]+$ ]]; then GEAR_TEETH="$v"; fi ;;
    pattern_body_preview_color=*)
      v="$(unquote "${expr#pattern_body_preview_color=}")"
      MAPS+=(--map "${v}=gear") ;;
    pattern_color_1_preview_color=*)
      v="$(unquote "${expr#pattern_color_1_preview_color=}")"
      MAPS+=(--map "${v}=pattern 1") ;;
    pattern_color_2_preview_color=*)
      v="$(unquote "${expr#pattern_color_2_preview_color=}")"
      MAPS+=(--map "${v}=pattern 2") ;;
    mount_preview_color=*)
      v="$(unquote "${expr#mount_preview_color=}")"
      MAPS+=(--map "${v}=mount") ;;
    cap_preview_color=*)
      v="$(unquote "${expr#cap_preview_color=}")"
      MAPS+=(--map "${v}=cap") ;;
    crank_handle_preview_color=*)
      v="$(unquote "${expr#crank_handle_preview_color=}")"
      MAPS+=(--map "${v}=crank handle") ;;
    crank_insert_preview_color=*)
      v="$(unquote "${expr#crank_insert_preview_color=}")"
      MAPS+=(--map "${v}=crank insert") ;;
  esac
  i=$((i + 1))
done

DEFAULT_LABEL=""
case "$PART" in
  mount) DEFAULT_LABEL="mount" ;;
  cap) DEFAULT_LABEL="cap" ;;
  gear) DEFAULT_LABEL="gear" ;;
  gear_body) DEFAULT_LABEL="gear body" ;;
  gear_pattern_1|print_plate_pattern_1) DEFAULT_LABEL="pattern 1" ;;
  gear_pattern_2|print_plate_pattern_2) DEFAULT_LABEL="pattern 2" ;;
  crank_handle) DEFAULT_LABEL="crank handle" ;;
  crank_insert) DEFAULT_LABEL="crank insert" ;;
  print_plate_body) DEFAULT_LABEL="print plate body" ;;
esac

tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/named_3mf.XXXXXX")"
trap 'rm -rf "$tmpdir"' EXIT
raw="$tmpdir/raw.3mf"
if [ ${#EXTRA[@]} -gt 0 ]; then
  if ! "$OPENSCAD" --enable lazy-union -D "part=\"$PART\"" -o "$raw" "${EXTRA[@]}" "$SCAD" >"$tmpdir/log" 2>&1 || [ ! -f "$raw" ]; then
    cat "$tmpdir/log" >&2
    exit 1
  fi
else
  if ! "$OPENSCAD" --enable lazy-union -D "part=\"$PART\"" -o "$raw" "$SCAD" >"$tmpdir/log" 2>&1 || [ ! -f "$raw" ]; then
    cat "$tmpdir/log" >&2
    exit 1
  fi
fi

ARGS=("$raw" "$OUT" --gear-teeth "$GEAR_TEETH")
if [ -n "$DEFAULT_LABEL" ]; then ARGS+=(--default-label "$DEFAULT_LABEL"); fi
if [ ${#MAPS[@]} -gt 0 ]; then ARGS+=("${MAPS[@]}"); fi
"$PYTHON" "$HERE/name_3mf_parts.py" "${ARGS[@]}"
