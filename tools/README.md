# Tools — Validation and Export Helpers

Scripts for verifying the OpenSCAD model against the reference STEP exports, sweeping
parameters, and exporting multi-object 3MF files. Nothing here is needed to use the
`.scad` files; the validation kit is for checking the model after edits.
See [`../README.md`](../README.md) for the project overview and
[`../docs/PATTERNS.md`](../docs/PATTERNS.md) for the multi-color export workflows.

## Setup (once)

Requirements:

- **OpenSCAD** (the checks were run with OpenSCAD 2026.12.02, Manifold backend). On macOS
  `run_checks.sh` looks in `/Applications/OpenSCAD.app` first, then for `openscad` on
  `PATH`; set `OPENSCAD=/path/to/openscad` to override.
- **Python 3** with `numpy scipy trimesh shapely matplotlib pillow networkx rtree
  cadquery-ocp` (the last provides `OCP`, used to read the STEP files).
- The multi-object 3MF helper `stl_parts_to_3mf.py` and the export shell scripts only
  need Python 3's standard library.

```bash
cd tools
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python numpy scipy trimesh shapely matplotlib pillow networkx rtree cadquery-ocp
```

(`python3 -m venv .venv` + `pip install` works too if you do not use `uv`.)

## Running

From the repository root:

```bash
cd tools
./run_checks.sh
# or: PYTHON=/path/to/python OPENSCAD=/path/to/openscad ./run_checks.sh
```

Generated files go to `tools/_work/` (STL renders, per-test meshes) and `tools/cache/`
(tessellated STEP references); both are git-ignored and can be deleted at any time.
Expect the suite to take a few minutes, mostly the 100–450-run parameter sweeps. At
defaults every command renders in well under a second.

## What each check does and what "good" looks like

| Script | Checks | Expected result |
| --- | --- | --- |
| `validate.py` | Active generator base defaults (`magnet_gear_generator.scad` → `_work/base/*.stl`) vs the STEP exports: volumes, areas, watertightness, 2D slice symmetric differences (horizontal + vertical). Uses a fine tessellation of the STEP solids. | Volumes: gear 37 915.6 / mount 4 770.5 / cap 1 081.1 mm³ (STEP: 37 920.1 / 4 773.9 / 1 081.9, i.e. −0.01% / −0.07% / −0.07% from the 96-gon circles). All watertight; max slice mismatches ≈ 2.5 / 0.8 / 0.2 mm² (mesh chord error). |
| `validate_crank.py` | Crank parts vs `Crank Components.step` and `Old Gear Design with Crank Hole.step` (sliced and compared in the same coordinate frames as the exports): gear with crank hole, crank handle, crank insert. | Volumes (default 96 seg): crank handle 1 574.27 vs 1 575.55 mm³ (−0.08%), insert 388.61 vs 388.77 mm³ (−0.04%), gear 37 209.88 vs 37 209.39 mm³. All watertight; slice mismatches ≤ 0.5 mm². |
| `sweep_base_features.py` | 218 renders: base parameter variations (gear teeth 10–60, pressure angles, modules, drive-teeth counts/gaps/rotations/taper, cap clearance/chamfer, magnets 1–6, …) rendered on `magnet_gear_generator.scad` with `crank_enabled = false`, plus 6 invalid cases. | `sweep_base_features done: total 218 bad 0 expected_assert_fails 6` |
| `sweep_crank.py` | ~250 renders of the crank feature with the original handle style: crank/gear/insert/plate parameter variations, 30 randomized full-parameter combinations, invalid combos. | `sweep_crank2 done: total 250 bad 0 expected_assert_fails 5` (script keeps the historical label "sweep_crank2"). |
| `sweep_styles.py` | 96 renders: defaults of every `crank_style` for all parts, targeted + randomized stubby/hex parameter combos, 15 invalid combos. | `sweep_styles done: total 96 bad 0 expected_assert_fails 15` |
| `sweep_patterns.py` | 419 renders/checks: no-pattern/depth-0 equivalence, all 7 patterns at defaults (gear and print-plate body/pattern parts, volume conservation, 3MF colors, face-down print plate), lazy-union multi-object 3MF export across the active model, depth/rotation/width/margin/crank/gear-size/curve_segments sweeps, 10 randomized combos, 18 invalid cases. | `sweep_patterns done: total 419 bad 0 expected_assert_fails 18` |
| `sweep_finger_hole.py` | 131 renders/checks: default hole watertightness + removed-volume comparison against the integrated chamfered-hole volume (back-pocket overlap included), edge-distance/count/angle/chamfer/thickness/tooth-count/curve_segments sweeps (counts 2–7, additive volumes, edge distance tracking larger gears), crank + finger-hole combos, all 7 patterns with finger keepout volume/vertex checks (plus 2–3 holes for spiral/rosette/cog) and print-plate parts, 10 randomized combos, 15 invalid cases. | `sweep_finger_hole done: total 131 bad 0 expected_assert_fails 15` |
| `sweep_mount_variants.py` | 90 renders/checks covering the 2 × 3 combinations of `magnet_mount_style` (enclosed / press-in) and `center_post_style` (screwed / clip / solid), print-plate volume conservation, press-in outer-vent and dynamic retention-roof variants plus geometry point checks, clip parameter variants, feature combinations and 13 invalid cases. | `sweep_mount_variants done: total 90 bad 0 expected_assert_fails 13` |
| `check_orientation.py` | 25 checks: `print_plate` vs `print_plate_body` volume/bounds, standalone vs plate mount volume and three subtractive magnet cavities, gear face-down orientation in default/pattern/crank/finger-hole plates via ray tests, pattern layers on the bed, cap flipped top-down, crank handle standing and insert lying on its flat. | `check_orientation done: total 25 bad 0` |

Notes on the helpers:

* `export_pattern.sh <pattern> <out_dir> [extra -D args...]` — convenience exporter for
  a single patterned gear: writes the slicer-friendly multi-object `gear_parts.3mf`
  (named objects `gear_body`, `gear_pattern_1`, [ `gear_pattern_2` ]), the aligned STL
  layers, the single-color union `gear_single.stl`, and OpenSCAD's colored `gear.3mf`.
* `export_print_plate.sh <pattern> <out_dir> [extra -D args...]` — same for the full
  print plate: writes multi-object `print_plate_parts.3mf` (`print_plate_body`,
  `print_plate_pattern_1`, [ `print_plate_pattern_2` ]), aligned STLs and
  `print_plate_single.stl`. The gear is already face-down (pattern at z = 0).
* `stl_parts_to_3mf.py out.3mf name=part.stl ...` — standard-library helper that combines
  aligned STL parts into one multi-object 3MF (one named `<object>` per STL, identity
  transforms) so slicers import them as separate assignable parts instead of one merged
  OpenSCAD 3MF object.
* `export_named_3mf.sh <part> <out.3mf> [extra -D args...]` — one-step named export:
  runs OpenSCAD with `--enable lazy-union` and rewrites the object names using the
  preview colors (`mount`, `cap`, `gear - N teeth`, `pattern 1`, `pattern 2`,
  `crank handle`, `crank insert`, plus `bearing (preview)` / `bearing seals (preview)` /
  `magnets (preview)` / `screw (preview)` in the assembly). Picks up `gear_teeth` and overridden preview-color
  `-D` arguments.
* `name_3mf_parts.py in.3mf [out.3mf] [--gear-teeth N] [--default-label Name]
  [--map '#rrggbb=Name']` — standalone standard-library 3MF object renamer for files
  exported directly from OpenSCAD's GUI (which hardcodes `OpenSCAD Model 1..N`).
* `checkmesh.py` — render via OpenSCAD CLI and inspect an STL. Manifold occasionally emits
  harmless zero-area triangles on some parameter combinations; a mesh counts as good if it
  is watertight + manifold raw, or after dropping those zero-area faces. Boundary edges are
  never acceptable.
* `stepinfo.py` — tiny OCP helpers for reading STEP solids, bounding boxes, volumes.
* `sect.py`, `view.py`, `cmpsec.py` — tessellate STEP parts (with caching), section them with
  trimesh and compare 2D slice polygons with shapely (symmetric-difference area).
* The `.step`, `.f3z` and CSV files in [`../reference/`](../reference) are archived
  read-only reference inputs (the scripts read them from there; do not edit them).
  Curated Customizer presets live in [`../site/presets.json`](../site/presets.json) and
  [`../magnet_gear_generator.json`](../magnet_gear_generator.json).

## OpenSCAD CLI gotchas

* String parameters need the quotes inside the argument (the shell strips outer quotes):
  `openscad -D 'part="gear"' -D 'crank_style="hex"' -D 'crank_enabled=true' -o gear.stl magnet_gear_generator.scad`
* Booleans and numbers need no quotes: `-D crank_enabled=false -D gear_teeth=20`.
* Exporting `part="assembly"` to STL gives several interpenetrating/touching solids; it is
  for viewing only and is *not* a single watertight body (expected, not a bug). Use
  `print_plate` or the individual part names for printable STLs.
