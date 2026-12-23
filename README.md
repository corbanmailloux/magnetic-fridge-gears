# Magnetic Fridge Gears — Parametric OpenSCAD Generator

A parametric OpenSCAD model of a 3D-printed magnetic gear assembly: a magnet-holding
mount base, a screw-on cap and a spur gear. The model is a conversion of the Fusion 360
design *Magnet Gear - Back Screwed*, validated against the original STEP exports, and
extended with an optional snap-in crank, optional multi-color inlaid face patterns and
an optional chamfered finger hole.

![Gear face pattern options](docs/images/magnet_gear_patterns.png)

## Features

- **Fully parametric base assembly** — involute spur gear, mount with embedded magnet
  pockets, center post with drive teeth and matching cap, all with configurable clearances.
- **Snap-in crank** — optional stepped hole in the gear, a snap-in insert and three
  interchangeable handle styles (`original`, `stubby`, `hex`).
- **Multi-color face patterns** — optional thin inlaid patterns on the gear front face
  (`spiral`, `radioactive`, `eccentric`, `pinwheel`, `sunburst`, `rosette`, `cog`),
  designed for face-down printing with only the first 0–2 mm in pattern colors.
- **Finger hole** — optional chamfered fingertip through-hole(s) in the gear face
  (`finger_hole_enabled`, count, diameter, edge distance, angle and chamfer), evenly
  spaced when count > 1, with automatic pattern clearance and crank-overlap checks.
- **Multi-part export** — separate parts for slicers via experimental OpenSCAD
  `lazy-union` or via the included multi-object 3MF export scripts.
- **Design-rule assertions** — invalid parameter combinations stop with an explanatory
  message instead of producing bad geometry.
- **Validation kit** — STEP comparison, mesh checks and parameter sweeps in [`tools/`](tools/README.md).

![Assembly cross-sections](docs/images/magnet_gear_section.png)

## Repository layout

| Path | Description |
| --- | --- |
| [`magnet_gear_generator.scad`](magnet_gear_generator.scad) | **Active generator** (107 parameters: 50 exposed in the Customizer, 57 in a hidden section): base assembly + optional crank + optional face patterns + optional finger holes. Defaults to the simple base model (`crank_enabled = false`, `gear_pattern = "none"`, `finger_hole_enabled = false`). |
| [`docs/BASE_MODEL.md`](docs/BASE_MODEL.md) | Base geometry, assembly, mating surfaces, full parameter reference, print notes and STEP validation. |
| [`docs/FEATURES.md`](docs/FEATURES.md) | Crank feature: hole, insert, handle styles, mechanics, parameters and validation. |
| [`docs/PATTERNS.md`](docs/PATTERNS.md) | Face patterns: designs, print model, multi-color export workflows and validation. |
| [`docs/FINGER_HOLE.md`](docs/FINGER_HOLE.md) | Finger hole feature: chamfered through-hole geometry, placements, pattern clearance, parameters and validation. |
| [`docs/images/`](docs/images) | Rendered documentation images used by the Markdown files. |
| [`tools/`](tools/README.md) | Validation suite (`run_checks.sh`) and multi-part export helpers. |
| [`Previous Versions/`](Previous%20Versions/README.md) | Archived earlier snapshots: original base model and crank-only version, plus their Customizer preset files. |
| [`reference/`](reference) | Archived original Fusion 360 inputs (STEP/F3Z, parameter CSV) kept for provenance and validation. |

## Requirements

- **OpenSCAD** — tested with **2026.12.02** using the Manifold backend. Older releases can
  render the STL parts, but colored 3MF export and the experimental `lazy-union` feature
  require a recent build.
- **Python 3** (optional) — only needed for the validation scripts and multi-object 3MF
  export helpers. See [`tools/README.md`](tools/README.md) for packages.

## Quick start

Open `magnet_gear_generator.scad` in OpenSCAD and choose `part` in the **Customizer**
(or pass `-D 'part="..."'` on the command line). The generator defaults to the simple
base model (`crank_enabled = false`, `gear_pattern = "none"`, `finger_hole_enabled =
false`); enable the crank with `crank_enabled = true`, choose a face pattern with
`gear_pattern = "..."`, and enable the fingertip spin hole with
`finger_hole_enabled = true`. All dimensions are in millimeters and degrees.

| `part` | Output |
| --- | --- |
| `"assembly"` (default) | Preview assembly: gear, mount, cap, optional crank and dummy hardware. Not a single printable body. |
| `"mount"` | Mount base, bottom on z = 0, post up (print orientation). |
| `"cap"` | Cap in its natural model orientation (bore side on z = 0); `print_plate` flips it top-down for printing. |
| `"gear"` | Spur gear, back face on z = 0 (gear coordinate frame). With patterns, body + pattern layers aligned. |
| `"crank_handle"`, `"crank_insert"` | Crank handle (selected style) and snap-in insert in print orientation. |
| `"gear_body"`, `"gear_pattern_1"`, `"gear_pattern_2"` | Separate gear body / pattern color layers (see [`docs/PATTERNS.md`](docs/PATTERNS.md)). |
| `"print_plate"` | Print-ready layout of all parts: mount upright, cap flipped top-down, gear **front face down** (all cutaways open upward); with a pattern the pattern sits at z = 0. |
| `"print_plate_body"`, `"print_plate_pattern_1"`, `"print_plate_pattern_2"` | Print plate split into body and pattern layers for multi-part export. |

Command line examples:

```bash
openscad -D 'part="gear"'        -o gear.stl        magnet_gear_generator.scad
openscad -D 'part="mount"'       -o mount.stl       magnet_gear_generator.scad
openscad -D 'part="cap"'         -o cap.stl         magnet_gear_generator.scad
openscad -D 'part="print_plate"' -o print_plate.stl magnet_gear_generator.scad
openscad -D 'part="gear"' -D 'gear_teeth=20' -o gear_20t.stl magnet_gear_generator.scad
# optional features:
openscad -D 'part="gear"' -D 'crank_enabled=true' -o gear_crank.stl magnet_gear_generator.scad
openscad -D 'part="print_plate"' -D 'gear_pattern="spiral"' -o print_plate_spiral.stl magnet_gear_generator.scad
openscad -D 'part="gear"' -D 'finger_hole_enabled=true' -o gear_finger.stl magnet_gear_generator.scad
```

The defaults reproduce the original three-part model without crank hole, patterns or
finger hole. Archived simpler versions are available in
[`Previous Versions/`](Previous%20Versions/README.md).

## Printing and multi-color workflows

- **Single color:** `part="print_plate"` lays out the mount upright, the cap flipped
  top-down and the gear front face down, ready to slice. None of the parts needs
  supports. `crank_enabled = true` adds the crank handle and insert on a second row.
  `finger_hole_enabled = true` adds only the chamfered hole to the gear (the layout is
  unchanged; both 45° chamfers print without supports).
- **Face-down patterns:** `print_plate` always prints the gear front face down; with a
  pattern active, pattern colors occupy only `gear_pattern_depth` (default 0.8 mm, range
  0–2 mm), and the rest of the gear body is one color.
- **Separate parts in the slicer** (for pattern colors, a differently colored cap, etc.):
  - **GUI route:** enable **Preferences → Features → `lazy-union`**, render with F6 and
    export **File → Export → 3MF**. Each top-level component becomes a separate object
    in the 3MF; import as one multi-part object and assign a filament per part.
  - **Stable script route:** `tools/export_pattern.sh` or `tools/export_print_plate.sh`
    writes a multi-object 3MF with named parts plus aligned STLs.
  - **Descriptive object names:** OpenSCAD's GUI export always names objects
    `OpenSCAD Model 1..N`. Use `tools/export_named_3mf.sh <part> <out.3mf> [extra -D args...]`
    (e.g. `mount`, `cap`, `gear - 15 teeth`, `pattern 1`, `crank handle`), or rename a
    GUI-exported file with `tools/name_3mf_parts.py raw.3mf named.3mf --gear-teeth 15`.
  - See [`docs/PATTERNS.md`](docs/PATTERNS.md#exporting-for-a-multi-color-printer) for
    detailed steps and slicer caveats.

## Hardware and assembly

The reference assembly uses a 608-size bearing (21.9 × 7.95 × 7.0 mm), three 10 × 2 mm
magnets and an M3 pan-head screw (reference M3 × 16 mm). The mount is printed with a
pause to insert the magnets; the cap presses over the post drive teeth and is retained
by the screw from the back. See [`docs/BASE_MODEL.md`](docs/BASE_MODEL.md) for the full
assembly diagram, mating clearances and printing notes.

## Validation

The model was checked against the original STEP exports (volume differences ≤ 0.08% at
the default 96 segments; ≤ 0.02% at 360 segments) and slice-by-slice geometry comparisons.
The validation suite also runs watertight/manifold checks and parameter sweeps across the
base, crank, pattern and finger hole features:

```bash
cd tools
./run_checks.sh
```

See [`tools/README.md`](tools/README.md) for setup and the full list of checks.

## Provenance

The original Fusion 360 exports (`*.step`, `*.f3z` and parameter CSV) are kept unchanged
in [`reference/`](reference) for provenance and to drive the validation comparisons; the
archived Customizer presets are in [`Previous Versions/`](Previous%20Versions/README.md).
