#!/usr/bin/env bash
# Pre-render one gallery thumbnail per preset in site/presets.json using the
# local OpenSCAD CLI, and write them under site/public/presets/.
#
# Usage:
#   ./scripts/render-preset-thumbnails.sh
#   OPENSCAD=/path/to/OpenSCAD ./scripts/render-preset-thumbnails.sh
#   PRESET_FILE=/path/to/presets.json PRESET_PUBLIC_DIR=/path/to/public \
#     ./scripts/render-preset-thumbnails.sh
#
# Each preset is rendered with `-p <preset file> -P <preset name>` against the
# repository generator, so adding a parameter set to presets.json and rerunning
# this script adds its thumbnail (named by the shared presetSlug naming rule).
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
site_dir="$(cd "$script_dir/.." && pwd)"
repo_dir="$(cd "$site_dir/.." && pwd)"
preset_file="${PRESET_FILE:-$site_dir/presets.json}"
public_dir="${PRESET_PUBLIC_DIR:-$site_dir/public}"
generator="$repo_dir/magnet_gear_generator.scad"
image_size="${PRESET_THUMBNAIL_SIZE:-480,360}"

if [[ ! -f "$preset_file" ]]; then
  echo "Preset file not found: $preset_file" >&2
  exit 1
fi
if [[ ! -f "$generator" ]]; then
  echo "Generator not found: $generator" >&2
  exit 1
fi

if [[ -z "${OPENSCAD:-}" ]]; then
  if command -v openscad >/dev/null 2>&1; then
    OPENSCAD="$(command -v openscad)"
  elif [[ -x "/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD" ]]; then
    OPENSCAD="/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD"
  else
    echo "OpenSCAD CLI not found; set OPENSCAD=/path/to/OpenSCAD" >&2
    exit 1
  fi
fi

# Ask Node for each preset name and its public-relative PNG path, using the
# same naming module as the site so future presets get matching filenames.
preset_list="$(
  cd "$site_dir"
  node --input-type=module -e '
    import fs from "node:fs";
    import { presetThumbnailPath } from "./src/lib/presets/naming.mjs";
    const file = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    for (const name of Object.keys(file.parameterSets)) {
      process.stdout.write(`${name}\t${presetThumbnailPath(name)}\n`);
    }
  ' "$preset_file"
)"

while IFS=$'\t' read -r name relative_path; do
  if [[ -z "$name" ]]; then
    continue
  fi
  output="$public_dir/$relative_path"
  mkdir -p "$(dirname "$output")"
  echo "Rendering $name -> $relative_path"
  "$OPENSCAD" \
    -q \
    -p "$preset_file" \
    -P "$name" \
    --render \
    --imgsize="$image_size" \
    --camera=0,0,0,58,0,25,0 \
    --projection=o \
    --autocenter \
    --viewall \
    --colorscheme=Tomorrow \
    -o "$output" \
    "$generator" >/dev/null
done <<< "$preset_list"

echo "Preset thumbnails written under $public_dir/presets/"
