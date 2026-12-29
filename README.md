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
- **Magnet size presets** — `10x2`, `10x3`, `8x2`, `8x3` or custom magnet dimensions, plus
  a `magnet_hole_diameter_offset` clearance for dialing in the printed pocket fit.
- **Mount and center-post variants** — combine an enclosed-magnet base with a
  press-in magnet-hole base with outer-edge vents and a retention roof (`magnet_mount_style`), and choose a back-screwed post, a
  snap-in clip post with no cap or screw, or a solid post for a glue-on cap
  (`center_post_style`). See [`docs/MOUNT_VARIANTS.md`](docs/MOUNT_VARIANTS.md).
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
| [`magnet_gear_generator.scad`](magnet_gear_generator.scad) | **Active generator** (73 exposed Customizer parameters plus hidden parameters): base assembly with enclosed/press-in magnet mounts and screwed/clip/solid center posts + optional crank + optional face patterns + optional finger holes. Defaults to the simple back-screwed base model (`magnet_mount_style = "enclosed"`, `center_post_style = "screwed"`, `crank_enabled = false`, `gear_pattern = "none"`, `finger_hole_enabled = false`). |
| [`site/`](site/README.md) | Static browser configurator: Svelte + Vite + TypeScript + three.js workbench running the generator with vendored OpenSCAD WASM, with assembly/cross-section/print plate previews, parameter controls, presets and full-detail print plate 3MF download. |
| [`docs/BASE_MODEL.md`](docs/BASE_MODEL.md) | Base geometry, assembly, mating surfaces, full parameter reference, print notes and STEP validation. |
| [`docs/FEATURES.md`](docs/FEATURES.md) | Crank feature: hole, insert, handle styles, mechanics, parameters and validation. |
| [`docs/PATTERNS.md`](docs/PATTERNS.md) | Face patterns: designs, print model, multi-color export workflows and validation. |
| [`docs/FINGER_HOLE.md`](docs/FINGER_HOLE.md) | Finger hole feature: chamfered through-hole geometry, placements, pattern clearance, parameters and validation. |
| [`docs/MOUNT_VARIANTS.md`](docs/MOUNT_VARIANTS.md) | Mount base and center post variants: enclosed vs press-in magnet holes and screwed, clip or solid posts, parameters, combinations and print-plate omissions. |
| [`docs/WASM_SPIKE.md`](docs/WASM_SPIKE.md) | OpenSCAD WASM build and render spike: pinned build, checksums, binary size, load and render timings. |
| [`GLOSSARY.md`](GLOSSARY.md) | Domain vocabulary used across the docs, site and validation tools. |
| [`docs/images/`](docs/images) | Rendered documentation images used by the Markdown files. |
| [`tools/`](tools/README.md) | Validation suite (`run_checks.sh`) and multi-part export helpers. |
| [`reference/`](reference) | Archived original Fusion 360 inputs (STEP/F3Z, parameter CSV) kept for provenance and validation. |
| [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) | Third-party license notices for the vendored OpenSCAD WASM and bundled JavaScript libraries, also linked from the site footer. |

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
`finger_hole_enabled = true`. Choose `magnet_mount_style = "press_in"` for open-top
magnets pressed in after printing, and `center_post_style = "clip"` (snap-in post,
no cap or screw) or `"solid"` (glue-on cap, no screw) as alternatives to the default
back-screwed post. All dimensions are in millimeters and degrees.

| `part` | Output |
| --- | --- |
| `"assembly"` (default) | Preview assembly: gear, mount, cap, optional crank and dummy hardware (bearing, magnets, screw). Not a single printable body. |
| `"assembly_section"` | Preview-only vertical mid-plane cross-section of the assembly: cuts at x = 0 through the assembly axis, keeps the x ≤ 0 half with solid capped cut faces, and exposes the embedded magnets, bearing, screw, center post, gear cutaways, cap interface, and optional crank/pattern/finger-hole features as separate colored objects. |
| `"assembly_exploded"` | Preview-only exploded assembly view stacked along the vertical axis in assembly order: screw below the mount, separated magnets, mount, bearing, crank insert, gear (with pattern layers), cap, and crank handle, all with visible vertical gaps; separate colored objects (honors `show_hardware` and enabled features). |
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
openscad -D 'part="assembly_section"' -o assembly_section.stl magnet_gear_generator.scad
openscad -D 'part="assembly_exploded"' -o assembly_exploded.stl magnet_gear_generator.scad
openscad -D 'part="print_plate"' -D 'gear_pattern="spiral"' -o print_plate_spiral.stl magnet_gear_generator.scad
openscad -D 'part="gear"' -D 'finger_hole_enabled=true' -o gear_finger.stl magnet_gear_generator.scad
```

The defaults reproduce the original three-part model without crank hole, patterns or
finger hole. Magnet size defaults to the `10x2` preset; select another preset with
`magnet_size` (for example `-D 'magnet_size="10x3"'`) or choose `magnet_size="custom"`
to use `magnet_diameter` and `magnet_thickness`, and tune the printed pocket diameter with
`magnet_hole_diameter_offset` (default 0.1 mm gives the 10.1 mm pocket for a 10 mm
magnet).

## Browser configurator site

A static browser workbench in [`site/`](site/README.md) runs `magnet_gear_generator.scad`
locally in the browser using a vendored OpenSCAD 2026.12.02 WebAssembly build (Manifold,
lib3mf, `lazy-union`). It previews the assembly, a vertical cross-section of the
assembly, an exploded assembly stack and the print plate, exposes the main and
advanced generator parameters with shareable URL state, a collapsible gallery of eight
curated presets with thumbnails, inline design-rule errors, an automatic dark theme with a
manual light/dark toggle and a responsive phone layout, and downloads a full-detail print
plate 3MF. No backend or local OpenSCAD installation is required to use or build the site.

```bash
make -C site help        # list targets with descriptions (default target)
make -C site install     # install dependencies (npm ci)
make -C site dev         # local dev server (default http://127.0.0.1:5173/)
make -C site test        # unit tests
make -C site check       # Svelte + TypeScript checks
make -C site build       # static production build in dist/
make -C site preview     # build, then serve dist/ locally
make -C site verify      # test + check + build
make -C site update      # clean install + thumbnails + verify
```

Or use the npm scripts directly:

```bash
cd site
npm install
npm run dev       # local dev server (default http://127.0.0.1:5173/)
npm test          # unit tests
npm run check     # Svelte + TypeScript checks
npm run build     # static production build in dist/
npm run preview   # serve the built dist/ locally
```

Node.js 20.19+ or 22.12+ with npm is required to develop or build the site (tested with
Node 25). The static output in `site/dist/` can be served from any static host. All
`site/Makefile` targets are phony; see [`site/README.md`](site/README.md) for overrides
(`NPM`, `OPENSCAD`, `WASM_BUILD_ROOT`) and the full target list.

- **WASM:** the pinned binary lives in `site/public/wasm/`, with versions, commits, sizes
  and SHA-256 checksums in
  [`manifest.json`](site/public/wasm/manifest.json). Current checksums: `openscad.wasm` is
  10,860,630 B with SHA-256
  `46f0f3f52019bcc3c3950c9d2d570dd33f4f24d4f12bb290e853402f0a73435d`; `openscad.wasm.js`
  is 102,907 B with SHA-256
  `16c2e0cc4e1e1a23820e3488514f7c6bc2e0d33f2b23858b013fbad4d77c50b9`. Rebuild and
  re-checksum with `make -C site wasm` (or `cd site && npm run rebuild:wasm`; requires
  running Docker, Git, GNU make 4+ and Node.js; applies the low-memory patch in
  `site/scripts/patches/`). See [`docs/WASM_SPIKE.md`](docs/WASM_SPIKE.md) for build and
  render measurements.
- **Presets and thumbnails:** the eight curated presets are stored in
  [`site/presets.json`](site/presets.json) in OpenSCAD `parameterSets` format (also usable
  directly with `openscad -p site/presets.json -P "Pattern spiral"
  magnet_gear_generator.scad`). Regenerate gallery thumbnails with
  `make -C site thumbnails` (or `cd site && npm run thumbnails`; uses the local OpenSCAD
  CLI, override with `OPENSCAD=/path/to/OpenSCAD`). To add a preset, add a complete
  parameter set to `presets.json`, optionally assign its gallery group in
  `site/src/lib/presets/presets.ts`, run `make -C site thumbnails`, and run
  `make -C site test`; see [`site/README.md`](site/README.md#presets).
- **Download 3MF:** **Download 3MF** always exports the full-detail print plate with named
  objects in print plate order (`mount`, `cap`, `gear - N teeth`, optional `pattern 1` /
  `pattern 2`, optional `crank handle` / `crank insert`), each carrying its own standard
  3MF base material in the active preview color, as
  `magnetic_gear_print_plate_<teeth>t[_<pattern>][_crank][_finger_<count>].3mf`. Invalid
  parameter combinations show an inline design-rule error and block the download.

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
magnets and an M3 pan-head screw with a plain cross-slot drive head (reference
M3 × 16 mm). The mount is printed with a
pause to insert the magnets; the cap presses over the post drive teeth and is retained
by the screw from the back. In the assembly preview (`part="assembly"`, `show_hardware =
true`) the bearing, magnets and screw are modeled as separate colored dummy objects
(`bearing (preview)`, `bearing seals (preview)`, `magnets (preview)`, `screw (preview)`),
and `part="assembly_section"`
cuts the preview through the assembly axis (x = 0, keeping the x ≤ 0 half) so those
internals and the post/cap/gear interfaces are visible with solid capped cut faces.
`part="assembly_exploded"` separates the parts vertically along the assembly axis in
assembly order (screw, magnets, mount, bearing, crank insert, gear, cap, crank handle)
with visible gaps, and is also shown in the site's Exploded tab. The dummy hardware is
hidden when `show_hardware = false` and never appears in printable outputs. See
[`docs/BASE_MODEL.md`](docs/BASE_MODEL.md) for the full assembly diagram, dummy hardware
details and hidden screw dimensions, mating clearances and printing notes.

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
in [`reference/`](reference) for provenance and to drive the validation comparisons.
