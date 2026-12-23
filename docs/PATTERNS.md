# Face Patterns — Multi-Color Inlaid Gear Face

The Pattern feature adds an optional thin pattern inlaid into the gear front face for
multi-color FDM printing. It is included in the active generator
[`../magnet_gear_generator.scad`](../magnet_gear_generator.scad) alongside the base assembly,
crank and finger hole features. Patterns are opt-in: `gear_pattern` defaults to `"none"`,
and `crank_enabled` and `finger_hole_enabled` also default to `false`.

The gear body, teeth, back cutaways, crank hole, finger hole, crank handle styles and
insert are unchanged, so patterned gears are mechanically interchangeable with the
existing gears.
The pattern is cut out of the gear front face and exported as separate color layers in
the same coordinate frame as the gear body.

![Gear pattern options](images/magnet_gear_patterns.png)

---

## What was added

### Customizer

A new group **`Features - Pattern`** (8 parameters: 5 pattern settings + 3 preview/export colors) and new `part` outputs:

| `part` | Output |
| --- | --- |
| `"gear"` | **With a pattern active:** gear body + all pattern color layers, aligned in the gear coordinate frame. STL = the union (complete single-color gear). OpenSCAD 3MF = one merged mesh with per-triangle colors (see [Exporting for a multi-color printer](#exporting-for-a-multi-color-printer) — most slicers import that as one body). **Without a pattern:** exactly the base gear, byte-identical to the crank-only snapshot in `Previous Versions/magnet_gear_features.scad`. |
| `"gear_body"` | Gear body with the pattern recess carved out of the front face (body color only, no inlays). Same coordinate frame as the pattern layers. |
| `"gear_pattern_1"` | Pattern color layer 1 only (all patterns). Same coordinate frame. |
| `"gear_pattern_2"` | Pattern color layer 2 only (two-color patterns only: `spiral`, `pinwheel`, `sunburst`, `rosette`). Same coordinate frame. |
| `"print_plate"` | The gear is always placed **front face down** on z = 0 (back cutaways open upward). With a pattern active the pattern sits at the bed (z = 0 … `gear_pattern_depth`); without a pattern there are no pattern layers. All other parts keep their existing print-ready layout. |
| `"print_plate_body"` | Print-plate layout without the pattern inlays (the face-down gear body has its recess open at z = 0 when a pattern is active; other parts as on `print_plate`). Without a pattern, byte-identical to `print_plate`. |
| `"print_plate_pattern_1"` | Pattern color layer 1 at the print-plate gear position, face down (z = 0 … `gear_pattern_depth`). |
| `"print_plate_pattern_2"` | Pattern color layer 2 at the print-plate gear position (two-color patterns only). |
| `"assembly_section"` | Preview-only vertical mid-plane cross-section of the assembly (cut at x = 0, keeping x ≤ 0) showing the gear body, pattern layers, mount, cap, crank parts and dummy hardware as separate colored objects with solid capped cut faces. |
| `"assembly_exploded"` | Preview-only exploded assembly stack (screw, magnets, mount, bearing, crank insert, gear body + pattern layers, cap, crank handle) separated vertically along the assembly axis with visible gaps; pattern layers stay with the gear. |

`gear_pattern = "none"` or `gear_pattern_depth = 0` disables the pattern feature
completely: no pattern layers are emitted. `gear`, `mount`, `cap`, `crank_handle`,
`crank_insert` and `assembly` are byte-identical to the crank-only snapshot in
`Previous Versions/magnet_gear_features.scad` (at matching tessellation); `print_plate`
intentionally differs because its gear is always flipped front-face down for printing.

### Pattern options

| `gear_pattern` | Display name | Color layers | Design |
| --- | --- | --- | --- |
| `"none"` | No Pattern | 0 | Current behavior; no pattern objects. |
| `"spiral"` | Spiral | 2 | Two interleaved Archimedean spiral arms, one per color layer; pitch adapts to the stroke width so the arms never touch. |
| `"radioactive"` | Radioactive Symbol | 1 | Classic three-blade trefoil (60° blades, 60° gaps) around a hub ring clearing the center hole. |
| `"eccentric"` | Eccentric Circles | 1 | Three equal bold rings whose centers orbit the gear axis at 120° spacing, overlapping like a spinning triquetra. |
| `"pinwheel"` | Pinwheel | 2 | Six curved, swept vanes alternating between the two color layers — reads as a vortex while rotating. |
| `"sunburst"` | Sunburst | 2 | Inner hub ring plus 16 tapered radial rays, alternating colors. |
| `"rosette"` | Rosette | 2 | Six tapered teardrop petals alternating colors — a flower/mandala for the face. |
| `"cog"` | Cog | 1 | A 12-tooth cog ring echoing the outer gear teeth. |

The four added patterns (`pinwheel`, `sunburst`, `rosette`, `cog`) are chosen for
rotational appeal: repeated symmetric elements make motion obvious when the gear spins.
Two-color patterns use two separate pattern objects; both can be mapped to the same
filament in the slicer if you only want body + one accent color.

### Print model

The pattern is an **inlay**, not a raised/engraved decoration:

* In gear coordinates (back face z = 0, front face z = `gear_thickness` = 10), the
  pattern occupies `z ∈ [gear_thickness − gear_pattern_depth, gear_thickness]`.
* `gear_body` is `gear_core − pattern prisms`; each pattern layer is the exact matching
  prism of thickness `gear_pattern_depth`; body + pattern layers union back to the exact
  original gear (volume conserved to the mesh precision).
* Printed **face down** (front face on the bed, as in `part="print_plate"`), the pattern
  color layers are the first `gear_pattern_depth` mm. Above that height the entire gear
  body is one color, so a multi-color printer only switches/purges during the first
  `gear_pattern_depth` mm, and the rest of the gear prints in the body color.
* The pattern is clipped to a safe full-thickness face annulus, so it never cuts into the
  back pockets, bearing pocket, upper relief recess, tooth roots or the thin front wall:
  * outer radius = `gear_rf − gear_pattern_margin` (= 30.45 mm at defaults; inside the tooth roots),
  * inner radius = `max(gear_center_hole_r, gear_upper_recess_r, gear_bearing_pocket_r) + gear_pattern_margin` (= 11.83 mm at defaults),
  * subtracts a clearance circle around the crank hole when `crank_enabled`: radius
    `crank_hole_r + gear_pattern_margin` (= 4.45 mm), widened to
    `crank_counterbore_r + gear_pattern_margin` (= 6.45 mm) if `crank_counterbore_depth`
    reaches into the pattern slab.
  * subtracts a clearance circle around every finger hole when `finger_hole_enabled`:
    radius `finger_hole_r + finger_hole_chamfer + gear_pattern_margin` (= 9.8 mm at
    defaults), covering the full face opening of each chamfered hole (all
    `finger_hole_centers`, evenly spaced when `finger_hole_count > 1`).
* Because the pattern lies on an annulus outside the bearing pocket, its default depth
  (0.8 mm) and maximum depth (2 mm) are always within a solid front wall (minimum wall
  above the back pocket is 8.3 mm at defaults). Pattern depth is asserted to stay above
  the back-pocket ceiling.

### Parameters (`Features - Pattern`)

| Parameter | Default | Meaning |
| --- | --- | --- |
| `gear_pattern` | `"none"` | Pattern to inlay: `none`, `spiral`, `radioactive`, `eccentric`, `pinwheel`, `sunburst`, `rosette` or `cog`. |
| `gear_pattern_depth` | `0.8` | Inlay thickness from the gear front face in mm (0 – 2 mm). `0` disables the pattern. Typical multi-color range 0.6 – 1.0 mm. |
| `gear_pattern_line_width` | `1.8` | Nominal stroke width of the pattern lines (0.4 – 3.0 mm). |
| `gear_pattern_rotation` | `0` | Rotation of the pattern about the gear axis (deg). |
| `gear_pattern_margin` | `0.8` | Clearance from the pattern to the tooth roots, center/bearing cutaways and the crank/finger holes (mm). |
| `pattern_body_preview_color` | `"#3d7fb8"` | Preview/export color of the gear body (hex string). |
| `pattern_color_1_preview_color` | `"#f2a65a"` | Preview/export color of pattern color layer 1 (hex string). |
| `pattern_color_2_preview_color` | `"#f4f1de"` | Preview/export color of pattern color layer 2 (hex string). |

### Derived values

```
pattern_active            = gear_pattern != "none" && gear_pattern_depth > eps
pattern_outer_r           = gear_rf - gear_pattern_margin
pattern_inner_r           = max(gear_center_hole_r, gear_upper_recess_r, gear_bearing_pocket_r) + gear_pattern_margin
pattern_crank_keepout_r   = crank_enabled
                            ? (crank_counterbore_depth > gear_thickness - gear_pattern_depth + 0.05
                               ? crank_counterbore_r : crank_hole_r) + gear_pattern_margin
                            : 0
pattern_finger_keepout_r  = finger_hole_enabled
                            ? finger_hole_r + finger_hole_chamfer + gear_pattern_margin
                            : 0                 (subtracted around each finger-hole center)
_pattern_slot_count()     = 2 for spiral/pinwheel/sunburst/rosette, 1 for radioactive/eccentric/cog, 0 for none
```

### Design-rule checks

* `gear_pattern` must be one of the eight documented values.
* `0 ≤ gear_pattern_depth ≤ 2` mm and `gear_pattern_depth < gear_thickness − 0.5`.
* `0.4 ≤ gear_pattern_line_width ≤ 3.0` mm.
* `gear_pattern_margin` must leave a usable face annulus: `pattern_outer_r > pattern_inner_r + 4 × gear_pattern_line_width` when a pattern is active.
* A pattern-inlay depth must stay above the back-pocket ceiling (`gear_pattern_depth < gear_thickness − gear_back_pocket_depth − 0.2`).
* `part="gear_pattern_1"` requires an active pattern; `part="gear_pattern_2"` requires an active two-color pattern.

---

## Exporting for a multi-color printer

Commands in this section are run from the repository root. `gear_pattern`, `crank_enabled`
and any other parameters can be passed to all commands as extra `-D` flags. The generator
defaults to the simple base model (`crank_enabled = false`, `gear_pattern = "none"`), so
these examples pass `gear_pattern` explicitly; add `-D 'crank_enabled=true'` when you want
the crank hole and crank parts.

### Why OpenSCAD's 3MF looks like one body in the slicer

OpenSCAD 2026's built-in 3MF exporter writes **one** `<object>` containing the whole
union with per-triangle `<basematerials>` colors (single-color STL export behaves the
same way: it unions everything). Many slicers ignore per-triangle base materials on
import and therefore show one body with one filament — that is what happens with
`part="gear"`, `part="print_plate"` and `part="assembly"` exported directly as 3MF.
The geometry is still correct; it is just not a multi-part 3MF.

`part="assembly"` is preview-only anyway (parts interpenetrate and are not a single
watertight print body). Use the multi-part workflows below for multi-color printing.

### GUI route: experimental `lazy-union` + File → Export as 3MF

OpenSCAD 2026.12.02 ships the experimental `lazy-union` feature. In the **GUI**:

1. Open **Preferences → Features** and tick **`lazy-union`** (this is a GUI-only setting;
   the `--enable lazy-union` command-line flag is for CLI runs and is ignored by GUI
   mode). Re-render with F6 after changing it.
2. Choose a `part` in the Customizer (`print_plate`, `assembly`, `gear`, …) and render
   (F6).
3. **File → Export → Export as 3MF**.

With lazy-union enabled, every component emitted as a top-level statement becomes its own
3MF `<object>` (and `Part N` build item), all in the same coordinate frame:

| `part` / setting | Objects in the 3MF |
| --- | --- |
| `print_plate`, pattern off | mount, flipped cap, gear |
| `print_plate`, crank off | mount, flipped cap, gear (pattern layers split) |
| `print_plate`, crank on | gear (body + pattern layers), mount, flipped cap, crank handle, crank insert — 7 objects for a two-color pattern (5 with crank off), 6 for a one-color pattern |
| `assembly` | gear (body + pattern layers), mount, cap, crank handle, crank insert, and when `show_hardware` is on: bearing, magnets, screw (dummy hardware) |
| `assembly_section` | the same objects as `assembly`, each cut at the vertical mid-plane x = 0 as its own colored object |
| `assembly_exploded` | the same objects as `assembly`, stacked bottom-to-top along the vertical assembly axis with visible gaps (screw, magnets, mount, bearing, crank insert, gear body + pattern layers, cap, crank handle) |
| `gear` with a pattern | `gear_body`, `gear_pattern_1` (+ `gear_pattern_2`) as separate objects |
| single-part outputs (`mount`, `cap`, `crank_handle`, …) | one object |

In the slicer, import the 3MF and choose **"load as a single object with multiple
parts"** / keep the parts as an assembly. OpenSCAD always writes object names as
`OpenSCAD Model 1..N` / `Part 1..N` (there is no SCAD directive for 3MF object names), so
use the preview colors to identify them: gear body blue, mount orange, cap red, crank
handle green, crank insert purple, pattern layers orange/off-white. Then assign any
filament to any part — for example give the cap its own color — and keep the parts in
one object so their positions stay aligned. For a single patterned gear
(`part="gear"`), rotate the whole multi-part object 180° about X to print face-down;
`part="print_plate"` is already face-down with the pattern at z = 0 …
`gear_pattern_depth`.

To get real component names in the slicer:

```bash
# one-step: runs OpenSCAD with lazy-union, then names the objects
tools/export_named_3mf.sh print_plate plate.3mf -D 'gear_pattern="rosette"' -D 'crank_enabled=true'
tools/export_named_3mf.sh gear gear.3mf -D 'gear_pattern="spiral"'
tools/export_named_3mf.sh assembly assembly.3mf

# or rename a 3MF you already exported through the GUI (File -> Export as 3MF)
tools/name_3mf_parts.py raw.3mf named.3mf --gear-teeth 15
```

`name_3mf_parts.py` rewrites the 3MF `<object name="...">` attributes using the preview
colors: `mount`, `cap`, `gear - 15 teeth`, `pattern 1`, `pattern 2`, `crank handle`,
`crank insert`, and in the assembly `bearing (preview)` / `magnets (preview)` /
`screw (preview)`. If you
changed `pattern_body_preview_color` / `pattern_color_*_preview_color`, pass the new
colors with `--map '#rrggbb=Name'` (the wrapper picks up those `-D` overrides
automatically), or pass `--default-label` for an uncolored single-part export.

**Caveats of the GUI route:** `lazy-union` is experimental (it changes implicit union
semantics; OpenSCAD's docs/OEP9 note it may change or be replaced by a `part()` feature
in future releases). It only separates *top-level* statements — a module call that
contains several colored shapes still collapses to one object. The top-level output
sections of the base snapshot, crank-only snapshot and active model are therefore
structured as one top-level statement per part/color layer; the module definitions are
unchanged. The per-part preview colors
may be imported by some slicers as surface painting rather than part material; if yours
does that, clear the paint and assign the filament per part. `assembly` remains a
preview (parts interpenetrate); use `print_plate` for printing.

The non-experimental alternative below produces a multi-object 3MF with **named**
objects using a small helper instead of relying on `lazy-union`.

### Stable route: multi-part 3MF (one named body per color layer)

```bash
tools/export_pattern.sh spiral ./export_spiral -D 'gear_pattern_depth=1'
```

writes into `./export_spiral`:

| File | Contents |
| --- | --- |
| `gear_parts.3mf` | True multi-object 3MF: `gear_body`, `gear_pattern_1` (and `gear_pattern_2` for two-color patterns), all at the same gear coordinates (standard gear frame, back face z = 0). |
| `gear_body.stl`, `gear_pattern_1.stl`, `gear_pattern_2.stl` | The same layers as individual aligned STLs. |
| `gear_single.stl` | Single-color union (complete gear) for fit checks. |
| `gear.3mf` | OpenSCAD's own colored single-object 3MF (preview / slicers that do understand per-face materials). |

Import `gear_parts.3mf` into the slicer. It should list separate parts named
`gear_body`, `gear_pattern_1` and optionally `gear_pattern_2`; assign the body filament
to `gear_body` and accent filament(s) to the pattern parts (two pattern parts can share
one accent filament). Keep them as one object/assembly so their coordinates stay
aligned, then rotate the whole object 180° about X so the front face (pattern) is on the
bed. In the first `gear_pattern_depth` mm the slicer prints the pattern layers; above
that only `gear_body` remains, so the rest of the gear is the body color.

If your slicer does not group multi-part 3MFs automatically, choose
"load as a single object with multiple parts"/"assembly" rather than auto-arranging
the objects independently. Alternatively load `gear_body.stl` + `gear_pattern_1.stl`
(+ `gear_pattern_2.stl`) as one multi-part object — they share the same origin.

### Full print plate with multi-color gear

```bash
tools/export_print_plate.sh spiral ./plate_spiral -D 'gear_pattern_depth=1'
```

writes:

| File | Contents |
| --- | --- |
| `print_plate_parts.3mf` | Multi-object 3MF: `print_plate_body` (mount, flipped cap, face-down gear body with recess, crank handle, crank insert) + `print_plate_pattern_1` (+ `print_plate_pattern_2` for two-color patterns), all in the print-plate layout. |
| `print_plate_body.stl`, `print_plate_pattern_1.stl`, `print_plate_pattern_2.stl` | The same aligned parts as STLs. |
| `print_plate_single.stl` | Single-color whole print plate union. |

The gear is already front-face down: the pattern layers occupy z = 0 … `gear_pattern_depth`
at the bed, and the rest of the plate is above them. Import `print_plate_parts.3mf`,
assign a body filament to `print_plate_body` and accent filament(s) to the pattern
layer(s), and keep the parts aligned. The body + pattern layer volumes sum exactly to
the single-color plate volume.

### Manual export (equivalent commands)

Gear layers (same coordinate frame):

```bash
openscad -D 'part="gear_body"'      -D 'gear_pattern="spiral"' -o gear_body.stl magnet_gear_generator.scad
openscad -D 'part="gear_pattern_1"' -D 'gear_pattern="spiral"' -o gear_pattern_1.stl magnet_gear_generator.scad
openscad -D 'part="gear_pattern_2"' -D 'gear_pattern="spiral"' -o gear_pattern_2.stl magnet_gear_generator.scad
```

Print-plate layers (already face down, same plate coordinate frame):

```bash
openscad -D 'part="print_plate_body"'       -D 'gear_pattern="spiral"' -o plate_body.stl magnet_gear_generator.scad
openscad -D 'part="print_plate_pattern_1"'  -D 'gear_pattern="spiral"' -o plate_pattern_1.stl magnet_gear_generator.scad
openscad -D 'part="print_plate_pattern_2"'  -D 'gear_pattern="spiral"' -o plate_pattern_2.stl magnet_gear_generator.scad
```

`part="gear"` exported as STL is the full single-color union; `part="print_plate"`
exported as STL is the full single-color plate union. `tools/stl_parts_to_3mf.py` is the
small standard-library helper used by the export scripts to turn aligned STL layers into
a multi-object 3MF.

### Is the pattern actually cut into the gear?

Yes. In the model:

* `gear_body` is the original gear solid minus the pattern prisms (a recess
  `gear_pattern_depth` deep from the front face, only inside the safe face annulus).
* `gear_pattern_1` / `gear_pattern_2` are exact prisms filling that recess; their volumes
  plus `gear_body` equal the original gear volume exactly (37 209.878 mm³ at defaults)
  and each STL is watertight/manifold.
* `part="gear"` (STL or colored 3MF) is the union of body + pattern layers, so it looks
  like the complete gear again; the split only exists in the separate part outputs.
* In the print plate, the same body + pattern layers are face-down with the pattern
  slabs at z = 0 … `gear_pattern_depth`.
* Inspect in the slicer by toggling the `gear_pattern_1`/`gear_pattern_2` parts: the
  recess-shaped colored inlay appears in the face of `gear_body`; slice a few layers to
  see the pattern only in the first `gear_pattern_depth` mm.

---

## Validation

`tools/sweep_patterns.py` (also called from `tools/run_checks.sh`) verifies:

* **Equivalence:** with `crank_enabled = true`, `gear_pattern = "none"` and matching
  tessellation (96 segments), `gear`, `mount`, `cap`, `crank_handle`, `crank_insert` and
  `assembly` STLs are **byte-identical** to the crank-only snapshot in
  `Previous Versions/magnet_gear_features.scad`. With the generator defaults
  (`crank_enabled = false`, `gear_pattern = "none"`), `gear`, `mount`, `cap` and
  `assembly` are **byte-identical** to the base snapshot in
  `Previous Versions/magnet_gear.scad` (`print_plate` intentionally places the gear
  face down). `print_plate_body` (no pattern) equals `print_plate`; `gear_pattern_depth =
  0` also reproduces the active generator's no-pattern outputs byte-for-byte.
* **GUI lazy-union 3MF:** 11 exports with `--enable lazy-union` across the base snapshot,
  crank-only snapshot and active model produce the expected separate object counts
  (3 for base print plate/assembly, 5 for crank print plate, 7 for patterned two-color
  print plate, 2/3 for single/two-color gear, etc.), every object is edge-manifold and
  single-material, color hints match (blue gear body, orange mount, red cap, green
  handle, purple insert, pattern accents) and the object volumes sum to the single-body
  volume.
* **Defaults for all 7 patterns:** `gear`, `gear_body`, `gear_pattern_1`,
  `gear_pattern_2`, `print_plate`, `print_plate_body`, `print_plate_pattern_1`,
  `print_plate_pattern_2` are watertight, manifold and free of degenerate triangles;
  `body + inlay(s)` volumes equal the gear / print-plate volume exactly (mesh tolerance
  0.03–0.05 mm³); gear bounds and print-plate footprint/height are unchanged; pattern
  layers sit exactly at z = 0 … `gear_pattern_depth` on the print plate; OpenSCAD 3MF
  exports are edge-manifold with the expected materials.
* **Face-down check:** in the `print_plate` 3MF, pattern-colored faces lie only on
  z = 0 (the bed).
* **Print-ready orientations:** `tools/check_orientation.py` verifies the gear is face
  down in every `print_plate` configuration, the mount's three magnet pockets stay
  subtracted with the same volume as the standalone mount, the cap is flipped, and the
  crank parts lie flat/stand on the bed.
* **Sweeps:** depths 0.6 / 1.0 / 2.0 mm for every pattern; rotations; line widths
  1.0 / 2.4 / 3.0 mm; margins 0.4 / 1.2 mm; crank enabled and disabled; deep crank
  counterbore reaching the pattern slab; 20-tooth gear (crank on), 12-tooth gear (crank
  off), module 4, 12 mm thick gear; `curve_segments` 48 and 128; 10 randomized valid
  parameter combinations; 18 deliberately invalid cases that stop with assertions.

Latest run:

```
sweep_patterns done: total 434 bad 0 expected_assert_fails 18
```

The export helper scripts were also checked: `gear_parts.3mf` and
`print_plate_parts.3mf` contain one closed manifold `<object>` per color layer
(every edge shared by exactly two faces) and their bodies + layers sum to the single
color gear/plate volume with and without crank and for one- and two-color patterns.

The existing feature sweeps also run clean with the default `gear_pattern = "none"`:
`sweep_base_features` 217/0/5, `sweep_crank` 250/0/5, `sweep_styles` 96/0/15,
`sweep_finger_hole` 135/0/15. The finger-hole sweep additionally exercises all 7 patterns
with `finger_hole_enabled = true` (and 2–3 evenly spaced finger holes with spiral, rosette
and cog): body + inlay volumes are conserved (for example, the spiral body 35 176.134 mm³
plus layers 475.664 + 473.838 mm³ = 36 125.636 mm³) and every pattern layer vertex stays
outside every 9.8 mm finger clearance ring.

Default pattern volumes at `gear_pattern_depth = 0.8` with `crank_enabled = false` (the
generator defaults; base gear without crank hole 37 920.077 mm³). With `crank_enabled =
true` the crank-hole clearance removes some pattern area, so the layer volumes differ
slightly (for example, spiral layers become 532.502 + 533.396 mm³).

| Pattern | Gear body (mm³) | Pattern layer 1 (mm³) | Pattern layer 2 (mm³) | Sum (mm³) |
| --- | ---: | ---: | ---: | ---: |
| `spiral` | 36 820.139 | 549.969 | 549.969 | 37 920.077 |
| `radioactive` | 36 942.052 | 978.026 | – | 37 920.077 |
| `eccentric` | 37 628.599 | 291.478 | – | 37 920.077 |
| `pinwheel` | 37 482.987 | 218.545 | 218.545 | 37 920.077 |
| `sunburst` | 37 318.326 | 358.424 | 243.328 | 37 920.077 |
| `rosette` | 37 171.498 | 374.290 | 374.290 | 37 920.077 |
| `cog` | 36 927.835 | 992.243 | – | 37 920.077 |

---

## Adding a new pattern

1. Add the name to the `gear_pattern` dropdown comment and the pattern assert in the
   design-rule section.
2. Add its color-layer count to `_pattern_slot_count()`.
3. Write a `_pat_<name>(slot)` module in the pattern code using the shared clip:
   * draw geometry in the gear XY plane (origin = gear axis), in millimeters;
   * let shapes extend past `pattern_outer_r` / `pattern_inner_r` if convenient — they
     are clipped to the safe annulus automatically;
   * put disjoint color elements in `slot == 1` / `slot == 2` for a two-color pattern,
     or everything in `slot == 1` for a single-color pattern;
   * use `gear_pattern_line_width` as the nominal stroke width and derive sizes from
     `pattern_inner_r` / `pattern_outer_r` so the pattern scales with other gears.
4. Call it from `_pat_slot_2d(slot)`.
5. Add the pattern to `PATTERNS`/`TWO_COLOR` in `tools/sweep_patterns.py` and extend this
   document's pattern table.

The existing helpers `_pat_arc`, `_pat_arc_steps`, `_pat_stroke_pts` cover arcs and
offset polylines; `circle`/`difference`/`polygon` work well because all pattern geometry
is flat 2D and clipped before extrusion.

---

## Project status and development notes

| Item | State |
| --- | --- |
| [`../magnet_gear_generator.scad`](../magnet_gear_generator.scad) | Active generator. 115 parameters = 54 base + 8 pattern (5 settings + 3 preview/export colors) + 39 crank + 6 finger hole + 7 screw dummy-hardware + 1 exploded-view gap parameters (50 exposed in the Customizer, 65 in `/* [Hidden] */`). Base and crank code are inherited from the earlier snapshots; pattern code is its own section in `FEATURES`, after the crank code. |
| Pattern feature | 7 patterns + `none`; 1 or 2 color layers; depth 0–2 mm; verified compatible with crank and finger hole on/off and other gear sizes. |
| Pattern preview | [`images/magnet_gear_patterns.png`](images/magnet_gear_patterns.png) (top views of all options at defaults). |
| Documentation | This file, [BASE_MODEL.md](BASE_MODEL.md) (base model), [FEATURES.md](FEATURES.md) (crank), [FINGER_HOLE.md](FINGER_HOLE.md) (finger hole), [`../tools/README.md`](../tools/README.md) (validation kit). |

### Repository layout and development files

* [`../magnet_gear_generator.scad`](../magnet_gear_generator.scad) — active model (this
  document's subject).
* `Previous Versions/magnet_gear.scad` — archived base model, unchanged.
* `Previous Versions/magnet_gear_features.scad` — archived crank-only snapshot, unchanged.
* [BASE_MODEL.md](BASE_MODEL.md), [FEATURES.md](FEATURES.md), [FINGER_HOLE.md](FINGER_HOLE.md),
  [`../README.md`](../README.md), [`../tools/`](../tools/README.md), and
  [`../reference/`](../reference).
* `reference/` — archived read-only inputs (unchanged).

Export helpers in [`../tools/`](../tools/README.md): `export_pattern.sh` (single gear
multi-part 3MF + STLs), `export_print_plate.sh` (print plate multi-part 3MF + STLs),
`stl_parts_to_3mf.py` (standard-library multi-object 3MF writer), `sweep_patterns.py` and
`sweep_finger_hole.py` (validation).

### Construction details for patterns that keep booleans clean

* The pattern is clipped in 2D to a full-thickness annulus (inside the tooth roots,
  outside the bearing pocket + margin, clear of the crank hole and every finger hole)
  before extrusion. No 3D intersection with the gear's internal cavities is needed, so
  pattern prisms have simple planar bottoms and never touch the thin front skin over the
  upper recess or the back pocket.
* Body recess cutters extend 1 mm above the front face; the inlay prism itself is exactly
  `gear_pattern_depth` tall with its top at `gear_thickness`. Body + inlays reconstruct
  the original gear without coincident internal cavity surfaces (verified watertight for
  all patterns/depths 0.4–2.0 mm).
* `part="gear"` relies on OpenSCAD 2026's colored top-level union for its 3MF: the gear
  body is colored blue, layer 1 orange, layer 2 off-white; OpenSCAD writes one merged
  object with per-face materials, so slicers may import it as a single body. STL export
  merges the same objects into a single watertight solid. For real multi-part slicing use
  `gear_body` / `gear_pattern_1` / `gear_pattern_2` (or `tools/export_pattern.sh`,
  which also builds a multi-object 3MF via `tools/stl_parts_to_3mf.py`).
* `print_plate_body` always places the gear body face-down with
  `translate([0,0,gear_thickness]) rotate([180,0,0]) gear_body()` (via
  `_print_plate_gear_body()`); the companion `print_plate_pattern_1/2` layers use the same
  transform at the gear's row position (origin with crank parts, shifted row position when
  `crank_enabled = false`) so the pattern sits at z = 0 … `gear_pattern_depth`.
  `part="print_plate"` is the colored union of those; the mount, cap and gear placements
  come from the shared `_print_plate_*()` helpers so print_plate_body and print_plate stay
  identical in orientation and geometry.
* Pattern parameters follow the project convention: literal top-level assignments in a
  `/* [Features - Pattern] */` group with the description on the comment line directly
  above each assignment (dropdown options stay in a trailing `// [...]` comment);
  everything derived uses expressions/functions below the derived-values banner and stays
  hidden from the Customizer.
