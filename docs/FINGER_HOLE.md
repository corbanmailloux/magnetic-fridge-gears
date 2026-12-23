# Finger Hole Feature

The **Finger Hole** is an optional simple through-hole (or ring of evenly spaced holes) in
the gear face with a 45° chamfer on both edges, sized so a fingertip can spin the gear
directly. It is modeled like the crank hole (placed by a distance inward from the tooth
roots and an angle around the gear axis) but is just a smooth hole — there are no extra
printed parts. It is included in the active generator
[`../magnet_gear_generator.scad`](../magnet_gear_generator.scad).

The feature is opt-in: `finger_hole_enabled` defaults to `false`, so the base model,
crank feature and face patterns are unchanged unless it is enabled. When enabled it is
part of the gear itself (`gear`, `gear_body`, `print_plate`, `print_plate_body` and
`assembly` all include it), and face patterns are automatically clipped around it.

![Finger hole with rosette pattern](images/magnet_gear_finger_hole.png)

*Gear with `finger_hole_enabled = true` (Ø15 hole, 1.5 mm chamfers, at 90°) and
`gear_pattern = "rosette"`; the pattern is clipped around the hole's clearance ring.*

---

## What was added

### Customizer

A new group **`Features - Finger Hole`** (6 parameters) with no new `part` values:

| `part` | Effect with `finger_hole_enabled = true` |
| --- | --- |
| `"gear"` / `"gear_body"` | The gear includes the chamfered through-hole(s); each pattern color layer is clipped clear of a clearance ring around every hole. |
| `"print_plate"` / `"print_plate_body"` | Same gear (and pattern layers) in the existing print-plate layout and footprint; the gear is face down for printing (cutaways open upward). |
| `"assembly"` | The gear has the finger hole; mount, cap, crank and hardware are unchanged. |
| `"assembly_section"` | The gear cross-section shows the chamfered finger hole(s); other parts as in `assembly_section`. |
| `"assembly_exploded"` | The gear in the exploded stack shows the chamfered finger hole(s) and any pattern clearance; other parts unchanged. |
| `"mount"`, `"cap"`, `"crank_handle"`, `"crank_insert"` | Not affected. |

### Parameters (`Features - Finger Hole`)

| Parameter | Default | Meaning |
| --- | --- | --- |
| `finger_hole_enabled` | `false` | Add the chamfered fingertip through-hole(s) to the gear (set `true` to enable the feature). |
| `finger_hole_diameter` | `15` | Diameter of each straight through-hole (mm). |
| `finger_hole_count` | `1` | Number of finger holes, evenly spaced around the gear (whole number ≥ 1). Hole `k` is at angle `finger_hole_angle + k × 360 / finger_hole_count`. |
| `finger_hole_edge_distance` | `10.25` | Edge distance: distance from the tooth roots (base of the teeth) inward to each finger-hole axis (mm). The placement radius is derived as `gear_rf − finger_hole_edge_distance`, so changing gear size keeps the holes near the edge. |
| `finger_hole_angle` | `90` | Angle of the first finger-hole axis from +X in the gear frame (deg), same convention as `crank_hole_angle`. |
| `finger_hole_chamfer` | `1.5` | 45° chamfer size on both the front and back edges of each hole (mm; `0` = sharp edges). |

### Derived values

```
finger_hole_n                = max(1, floor(finger_hole_count))  (safe loop count; invalid counts stopped by assertions)
finger_hole_r                = finger_hole_diameter / 2
finger_hole_placement_radius = gear_rf - finger_hole_edge_distance  (distance from gear axis to each hole axis; 21 at defaults)
finger_hole_cx, _cy          = finger_hole_placement_radius * (cos, sin)(finger_hole_angle)
finger_hole_centers          = [ _polar(finger_hole_placement_radius, finger_hole_angle + i * 360 / finger_hole_n)
                                 for i = 0 .. finger_hole_n - 1 ]
finger_hole_spacing          = finger_hole_n > 1
                               ? 2 * finger_hole_placement_radius * sin(180 / finger_hole_n)
                               : 0                                (axis spacing between adjacent holes)
finger_hole_outer_r          = finger_hole_r + finger_hole_chamfer     (opening radius at each face)
pattern_finger_keepout_r     = finger_hole_enabled
                               ? finger_hole_outer_r + gear_pattern_margin
                               : 0
```

---

## Geometry

Gear-local coordinates match the rest of the generator: back face on z = 0, front face on
z = `gear_thickness` (10 mm at defaults).

* A straight cylindrical bore of radius `finger_hole_r` runs through the gear.
* Each face edge has a 45° chamfer of size `finger_hole_chamfer`: the radius expands
  linearly from `finger_hole_r` at `z = chamfer` to `finger_hole_r + chamfer` at the face.
* The bore and both chamfers are subtracted from `gear_core()` per hole in
  `finger_hole_centers`, so each is a true through-hole chamfered on both the front
  (fingertip) side and the back side.
* With `finger_hole_count > 1`, identical holes are placed at evenly spaced angles around
  the gear axis (`finger_hole_angle + k × 360 / count`), all at the same derived placement
  radius. The array starts at `finger_hole_angle`, so rotating that angle rotates the whole
  pattern of holes.
* The placement radius is measured inward from the tooth root circle:
  `finger_hole_placement_radius = gear_rf − finger_hole_edge_distance`. Changing the gear
  size (`gear_teeth` / `gear_module`) moves the holes with the root edge without retuning
  `finger_hole_edge_distance` (unless the gear shrinks enough that the holes reach the
  bearing pocket, which the assertions catch).

```
   gear front face (z = 10)       Ø18.0 opening at 45 deg chamfer
       \             /
        \___     ___/             throat Ø15.0 from z = 8.5 to z = 1.5
        |           |
        |   Ø15.0   |             straight bore, 7.0 mm tall at defaults
        |           |
        /---       ---\           back face (z = 0): Ø18.0 opening at 45 deg chamfer
```

Defaults (`finger_hole_count = 1`): gear root radius `gear_rf = 31.25` mm, edge distance
10.25 mm → placement radius 21 mm, angle 90° → `(0, 21)`; bore Ø15 × 10 mm; 1.5 mm 45°
chamfers at both ends (7.0 mm straight section). One hole removes 1 794.44 mm³ at 96
segments (gear volume 37 920.077 → 36 125.636 mm³); multiple disjoint holes are additive
(at 128 segments, three default holes remove 5 384.78 mm³). With the default geometry, the
non-overlap spacing allows counts 1–7 (count 7 has 18.22 mm between adjacent axes versus
the 18.1 mm minimum); count 8 fails.

### Clearances at defaults

The outer envelope of the chamfered hole is a cylinder of radius
`finger_hole_outer_r = 9.0` around the finger-hole axis, spanning radius 12.0 … 30.0 mm
from the gear axis:

* clears the bearing pocket (`gear_bearing_pocket_r = 11.03`) by 0.97 mm;
* stays inside the tooth roots (`gear_rf = 31.25`) by 1.25 mm
  (`finger_hole_edge_distance − finger_hole_outer_r`);
* the inner part of the hole overlaps the gear back-pocket annulus (radius < 18 mm,
  depth 1.7 mm from the back face). The through wall there is still
  `gear_thickness − gear_back_pocket_depth` = 8.3 mm, and the outer part of the hole
  (radius > 18 mm) opens straight through.
* with the crank enabled at its defaults (axis radius 24.625 mm, angle 132°), for a single
  default hole the two axes are 16.70 mm apart, while the finger envelope + crank
  counterbore radii sum to 9.0 + 5.65 = 14.65 mm — about 2.0 mm of clearance. With
  `finger_hole_count > 1`, every hole is checked and the nearest hole governs (for
  example 2 holes at 90°/270° clear the crank; 6 holes at 60° spacing do not).

### Interaction with face patterns

When both `finger_hole_enabled` and a pattern are active, `_pattern_clip_2d()` subtracts
a clearance circle of radius `finger_hole_outer_r + gear_pattern_margin` around every
center in `finger_hole_centers` (9.8 mm at defaults). This is in addition to the pattern's
normal inner and outer annulus and the crank-hole keepout (if the crank is enabled).
Because each keepout covers the chamfer's full face radius, no pattern inlay enters a hole
or overlaps its chamfer; `gear_body` + all pattern layers still sum exactly to the gear
volume with the finger holes.

At defaults the clearance circle spans radius ≈ 11.2 … 30.8 mm from the gear axis, so it
cuts a visible circular gap in the pattern around each hole; with several holes, each gets
the same gap. Use `finger_hole_angle` (or `gear_pattern_rotation`) to align the gaps with
a pattern feature where applicable: the angle is measured from +X in the gear frame,
independent of `gear_pattern_rotation`.

### Printing

* Both 45° chamfers print without supports in the gear coordinate orientation (back face
  on the bed) and in the face-down print-plate orientation (front face on the bed);
  `print_plate` always places the gear front face down.
* The print-plate layout and footprints are unchanged; no extra parts are printed.
* The chamfer at the front face is the one a fingertip touches; the back chamfer clears
  the back edge as well and keeps the part symmetric.

---

## Design-rule checks

Only checked when `finger_hole_enabled` is `true`:

* `finger_hole_count` is a whole number ≥ 1, `finger_hole_diameter > 2` mm,
  `finger_hole_chamfer ≥ 0`.
* The chamfers leave a straight through section:
  `2 × finger_hole_chamfer < gear_thickness − 0.5`.
* The envelope stays inside the tooth roots:
  `finger_hole_edge_distance > finger_hole_outer_r + 0.1`.
* The full hole envelope (bore + chamfer) stays clear of the bearing pocket:
  `finger_hole_placement_radius − finger_hole_outer_r > gear_bearing_pocket_r + 0.1`
  where `finger_hole_placement_radius = gear_rf − finger_hole_edge_distance`.
* With `finger_hole_count > 1`, adjacent holes do not overlap:
  `2 × finger_hole_placement_radius × sin(180 / finger_hole_count) > 2 × finger_hole_outer_r + 0.1`.
* When the crank is also enabled, no finger hole may overlap the crank counterbore:
  the distance from every hole axis to the crank axis must exceed
  `finger_hole_outer_r + crank_counterbore_r + 0.1`. The assertion message reports both
  angles and suggests increasing their separation or reducing the diameters/count.

Example invalid combinations and messages:

* `finger_hole_diameter = 1` → `finger_hole_diameter must be > 2 mm (got 1)`
* `finger_hole_count = 0` → `finger_hole_count must be a whole number >= 1 (got 0)`
* `finger_hole_count = 8` → `finger holes would overlap: count 8 gives adjacent axis spacing 16.0727 mm, which must exceed ... 18.1`
* `finger_hole_chamfer = 5` → `finger_hole_chamfer (5) too large: need 2 * chamfer < gear_thickness - 0.5 (9.5)`
* `finger_hole_edge_distance = 8.25` → `finger hole would cut into the tooth roots: finger_hole_edge_distance (8.25) must exceed hole + chamfer radius (9) + 0.1 (9.1)`
* `finger_hole_edge_distance = 11.25` → `finger hole would cut into the bearing pocket: gear_rf (31.25) - edge distance (11.25) leaves placement radius 20, which must exceed ... (20.13)`
* `finger_hole_angle = 132` with `crank_enabled = true` → `finger hole overlaps the crank counterbore: increase the angular separation (...)`
* `finger_hole_count = 6` with `crank_enabled = true` → `finger hole overlaps the crank counterbore: ... or reduce the hole diameters/count`

Example commands (from the repository root):

```bash
openscad -D 'part="gear"' -D 'finger_hole_enabled=true' -o gear_finger.stl magnet_gear_generator.scad
openscad -D 'part="print_plate"' -D 'finger_hole_enabled=true' -D 'gear_pattern="rosette"' -o plate.stl magnet_gear_generator.scad
openscad -D 'part="gear"' -D 'finger_hole_enabled=true' -D 'finger_hole_count=3' -o gear_3fingers.stl magnet_gear_generator.scad
openscad -D 'part="gear"' -D 'finger_hole_enabled=true' -D 'crank_enabled=true' -D 'finger_hole_diameter=14' -o gear_both.stl magnet_gear_generator.scad
```

---

## Validation

`tools/sweep_finger_hole.py` (also called from `tools/run_checks.sh`) checks:

* **Equivalence:** with `finger_hole_enabled = false` (default) and tessellation matched
  to the archived files' 96 segments, `gear`, `mount` and `cap` are byte-identical to
  `Previous Versions/magnet_gear.scad`; with `crank_enabled = true` and no pattern, `gear`
  is byte-identical to `Previous Versions/magnet_gear_features.scad` (`print_plate`
  intentionally differs because its gear is always face down for printing).
* **Geometry/volume:** the default hole renders watertight and manifold, gear bounds are
  unchanged, and the removed volume matches the integrated chamfered-hole volume with the
  back-pocket overlap subtracted (1 794.93 mm³ measured vs 1 795.55 mm³ integrated at 128
  segments; −0.04% from chord error). The same volume check passes for Ø12/Ø16 holes,
  0 and 2.4 mm chamfers, 12 mm thick gears, 12- and 20-tooth gears, and multiple holes
  (count 2 measured 3 589.85 vs 3 591.10 mm³; count 3 measured 5 384.78 vs 5 386.64 mm³;
  three Ø16 holes in a 20-tooth gear measured 6 682.63 vs 6 685.31 mm³). Keeping the
  default 10.25 mm edge distance on a 20-tooth gear (root radius 43.75) moves the hole to
  placement radius 33.5 and still matches the integrated volume (1 879.49 vs 1 880.24 mm³).
* **Sweeps:** edge-distance/angle variations, finger hole counts 2, 3, 4, 6 and 7 (plus
  count 2 with crank enabled), crank + finger-hole combinations (including a 20-tooth
  gear with the crank hole following the edge, crank styles and patterns together, print
  plate and assembly), curve_segments 48/64/128, and 10 randomized valid combinations.
* **Patterns:** all 7 patterns with one finger hole at defaults (and spiral/rosette/cog
  with 2–3 holes) — `gear_body` plus inlay layers conserve the gear volume (e.g. spiral
  35 176.134 + 475.664 + 473.838 = 36 125.636 mm³) and every pattern layer stays outside
  every keepout ring; print-plate body/pattern parts render watertight.
* **Invalid cases:** 15 combinations that stop with assertions (diameter too small,
  zero/negative/fractional count, too many holes to fit, edge distance too small for the
  roots or too large for the bearing pocket, negative/too-large chamfer, crank overlap
  including count 6 with crank).

Latest run:

```
sweep_finger_hole done: total 135 bad 0 expected_assert_fails 15
```

The other validation scripts are unaffected when the feature is off (the default); see
[`../tools/README.md`](../tools/README.md) for the full suite.

---

## Project status and development notes

| Item | State |
| --- | --- |
| [`../magnet_gear_generator.scad`](../magnet_gear_generator.scad) | Active generator. 115 parameters = 54 base + 8 pattern + 39 crank + 6 finger hole + 7 screw dummy-hardware + 1 exploded-view gap parameters (50 exposed in the Customizer, 65 in `/* [Hidden] */`). |
| Finger hole feature | 6 parameters (`Features - Finger Hole`); one or more evenly spaced chamfered through-holes with pattern keepout, hole-spacing and crank-overlap checks plus full design-rule assertions. |
| Finger hole preview | [`images/magnet_gear_finger_hole.png`](images/magnet_gear_finger_hole.png) (rosette pattern with the finger hole and keepout, defaults). |
| Documentation | This file, [BASE_MODEL.md](BASE_MODEL.md), [FEATURES.md](FEATURES.md) (crank), [PATTERNS.md](PATTERNS.md), [`../tools/README.md`](../tools/README.md). |

### Construction details

* `gear_finger_hole_cut()` is subtracted in `gear_core()` when `finger_hole_enabled`.
  It loops over `finger_hole_centers` (evenly spaced by `360 / finger_hole_n` around the
  derived placement radius `gear_rf − finger_hole_edge_distance`). The bore
  cylinder extends `eps` past both faces; each chamfer cone starts `eps` outside its face
  and has unit slope, so at z = 0 / z = `gear_thickness` the opening radius is exactly
  `finger_hole_r + finger_hole_chamfer` and the cutters overlap the bore cleanly.
* The holes are not a separate `part`; the existing pattern-layering code automatically
  carries them into `gear_body`, the print plate and the assembly.
* `_pattern_clip_2d()` subtracts `pattern_finger_keepout_r` around every center in
  `finger_hole_centers` when enabled, exactly like the crank keepout.
