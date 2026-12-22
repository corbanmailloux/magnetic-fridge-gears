# Finger Hole Feature

The **Finger Hole** is an optional simple through-hole in the gear face with a 45° chamfer
on both edges, sized so a fingertip can spin the gear directly. It is modelled like the
crank hole (placed by a radius and angle from the gear axis) but is just a smooth hole —
there are no extra printed parts. It is included in the active generator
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

A new group **`Features - Finger Hole`** (5 parameters) with no new `part` values:

| `part` | Effect with `finger_hole_enabled = true` |
| --- | --- |
| `"gear"` / `"gear_body"` | The gear includes the chamfered through-hole; each pattern colour layer is clipped clear of a clearance ring around the hole. |
| `"print_plate"` / `"print_plate_body"` | Same gear (and pattern layers) in the existing print-plate layout; the layout itself is unchanged. |
| `"assembly"` | The gear has the finger hole; mount, cap, crank and hardware are unchanged. |
| `"mount"`, `"cap"`, `"crank_handle"`, `"crank_insert"` | Not affected. |

### Parameters (`Features - Finger Hole`)

| Parameter | Default | Meaning |
| --- | --- | --- |
| `finger_hole_enabled` | `false` | Add the chamfered fingertip through-hole to the gear (set `true` to enable the feature). |
| `finger_hole_diameter` | `15` | Diameter of the straight through-hole (mm). |
| `finger_hole_placement_radius` | `21` | Placement radius: distance from the gear axis to the finger-hole axis (mm). |
| `finger_hole_angle` | `90` | Angle of the finger-hole axis from +X in the gear frame (deg), same convention as `crank_hole_angle`. |
| `finger_hole_chamfer` | `1.5` | 45° chamfer size on both the front and back edges of the hole (mm; `0` = sharp edges). |

### Derived values

```
finger_hole_r          = finger_hole_diameter / 2
finger_hole_cx, _cy    = finger_hole_placement_radius * (cos, sin)(finger_hole_angle)
finger_hole_outer_r    = finger_hole_r + finger_hole_chamfer     (opening radius at each face)
pattern_finger_keepout_r = finger_hole_enabled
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
* The bore and both chamfers are a single subtraction from `gear_core()`, so the hole is a
  true through-hole and its edges are chamfered on both the front (fingertip) side and the
  back side.

```
   gear front face (z = 10)       Ø18.0 opening at 45 deg chamfer
       \             /
        \___     ___/             throat Ø15.0 from z = 8.5 to z = 1.5
        |           |
        |   Ø15.0   |             straight bore, 7.0 mm tall at defaults
        |           |
        /---       ---\           back face (z = 0): Ø18.0 opening at 45 deg chamfer
```

Defaults: hole axis at radius 21 mm, angle 90° → `(0, 21)`; bore Ø15 × 10 mm; 1.5 mm 45°
chamfers at both ends (7.0 mm straight section). The hole removes 1 794.44 mm³ at the
default 96 segments (gear volume 37 920.077 → 36 125.636 mm³).

### Clearances at defaults

The outer envelope of the chamfered hole is a cylinder of radius
`finger_hole_outer_r = 9.0` around the finger-hole axis, spanning radius 12.0 … 30.0 mm
from the gear axis:

* clears the bearing pocket (`gear_bearing_pocket_r = 11.03`) by 0.97 mm;
* stays inside the tooth roots (`gear_rf = 31.25`) by 1.25 mm;
* the inner part of the hole overlaps the gear back-pocket annulus (radius < 18 mm,
  depth 1.7 mm from the back face). The through wall there is still
  `gear_thickness − gear_back_pocket_depth` = 8.3 mm, and the outer part of the hole
  (radius > 18 mm) opens straight through.
* with the crank enabled at its defaults (axis radius 24.625 mm, angle 132°), the two
  axes are 16.70 mm apart, while the finger envelope + crank counterbore radii sum to
  9.0 + 5.65 = 14.65 mm — about 2.0 mm of clearance.

### Interaction with face patterns

When both `finger_hole_enabled` and a pattern are active, `_pattern_clip_2d()` subtracts
a clearance circle of radius `finger_hole_outer_r + gear_pattern_margin` around the
finger-hole axis (9.8 mm at defaults). This is in addition to the pattern's normal inner
and outer annulus and the crank-hole keepout (if the crank is enabled). Because the
keepout covers the chamfer's full face radius, no pattern inlay enters the hole or
overlaps the chamfer; `gear_body` + all pattern layers still sum exactly to the gear
volume with the finger hole.

At defaults the clearance circle spans radius ≈ 11.2 … 30.8 mm from the gear axis, so it
cuts a visible circular gap in the pattern around the finger hole. Use `finger_hole_angle`
(or `gear_pattern_rotation`) to align the gap with a pattern feature where applicable:
the angle is measured from +X in the gear frame, independent of `gear_pattern_rotation`.

### Printing

* Both 45° chamfers print without supports in the normal gear orientation (back face on
  the bed) and in the face-down pattern orientation (front face on the bed).
* The print-plate layout and footprints are unchanged; no extra parts are printed.
* The chamfer at the front face is the one a fingertip touches; the back chamfer clears
  the back edge as well and keeps the part symmetric.

---

## Design-rule checks

Only checked when `finger_hole_enabled` is `true`:

* `finger_hole_diameter > 2` mm, `finger_hole_placement_radius > 0`, `finger_hole_chamfer ≥ 0`.
* The chamfers leave a straight through section:
  `2 × finger_hole_chamfer < gear_thickness − 0.5`.
* The full hole envelope (bore + chamfer) stays clear of the bearing pocket:
  `finger_hole_placement_radius − finger_hole_outer_r > gear_bearing_pocket_r + 0.1`.
* The envelope stays inside the tooth roots:
  `finger_hole_placement_radius + finger_hole_outer_r < gear_rf − 0.1`.
* When the crank is also enabled, the hole and crank counterbore cannot overlap:
  the axis distance must exceed `finger_hole_outer_r + crank_counterbore_r + 0.1`.
  The assertion message reports both angles and suggests increasing their separation or
  reducing the diameters.

Example invalid combinations and messages:

* `finger_hole_diameter = 1` → `finger_hole_diameter must be > 2 mm (got 1)`
* `finger_hole_chamfer = 5` → `finger_hole_chamfer (5) too large: need 2 * chamfer < gear_thickness - 0.5 (9.5)`
* `finger_hole_placement_radius = 23` → `finger hole would cut into the tooth roots: ... must stay below gear_rf - 0.1 (31.15)`
* `finger_hole_angle = 132` with `crank_enabled = true` → `finger hole overlaps the crank counterbore: increase the angular separation (...)`

Example commands (from the repository root):

```bash
openscad -D 'part="gear"' -D 'finger_hole_enabled=true' -o gear_finger.stl magnet_gear_generator.scad
openscad -D 'part="print_plate"' -D 'finger_hole_enabled=true' -D 'gear_pattern="rosette"' -o plate.stl magnet_gear_generator.scad
openscad -D 'part="gear"' -D 'finger_hole_enabled=true' -D 'crank_enabled=true' -D 'finger_hole_diameter=14' -o gear_both.stl magnet_gear_generator.scad
```

---

## Validation

`tools/sweep_finger_hole.py` (also called from `tools/run_checks.sh`) checks:

* **Equivalence:** with `finger_hole_enabled = false` (default), `gear`, `mount`, `cap`
  and `print_plate` are byte-identical to `Previous Versions/magnet_gear.scad`; with
  `crank_enabled = true` and no pattern, `gear` and `print_plate` are byte-identical to
  `Previous Versions/magnet_gear_features.scad`.
* **Geometry/volume:** the default hole renders watertight and manifold, gear bounds are
  unchanged, and the removed volume matches the integrated chamfered-hole volume with the
  back-pocket overlap subtracted (1 794.44 mm³ measured vs 1 795.55 mm³ integrated;
  −0.06% from 96-gon chord error). The same volume check passes for Ø12/Ø16 holes,
  0 and 2.4 mm chamfers, 12 mm thick gears, and 12- and 20-tooth gears.
* **Sweeps:** radius/angle variations, crank + finger-hole combinations (including crank
  styles and patterns together, print plate and assembly), curve_segments 48/64/128,
  and 10 randomized valid combinations.
* **Patterns:** all 7 patterns with the finger hole enabled at defaults — `gear_body` plus
  inlay layers conserve the gear volume (e.g. spiral 35 176.134 + 475.664 + 473.838 =
  36 125.636 mm³), every pattern layer stays outside the keepout ring (minimum vertex
  radius ≈ 9.795 mm = 9.8 × cos(π/96)), and print-plate body/pattern parts render
  watertight.
* **Invalid cases:** 10 combinations that stop with assertions (diameter too small, zero
  radius, negative/too-large chamfer, bearing-pocket/root interference, crank overlap).

Latest run:

```
sweep_finger_hole done: total 98 bad 0 expected_assert_fails 10
```

The other validation scripts are unaffected when the feature is off (the default); see
[`../tools/README.md`](../tools/README.md) for the full suite.

---

## Project status and development notes

| Item | State |
| --- | --- |
| [`../magnet_gear_generator.scad`](../magnet_gear_generator.scad) | Active generator. 106 parameters = 54 base + 8 pattern + 39 crank + 5 finger hole (49 exposed in the Customizer, 57 in `/* [Hidden] */`). |
| Finger hole feature | 5 parameters (`Features - Finger Hole`); chamfered through-hole with pattern keepout, crank-overlap check and full design-rule assertions. |
| Finger hole preview | [`images/magnet_gear_finger_hole.png`](images/magnet_gear_finger_hole.png) (rosette pattern with the finger hole and keepout, defaults). |
| Documentation | This file, [BASE_MODEL.md](BASE_MODEL.md), [FEATURES.md](FEATURES.md) (crank), [PATTERNS.md](PATTERNS.md), [`../tools/README.md`](../tools/README.md). |

### Construction details

* `gear_finger_hole_cut()` is subtracted in `gear_core()` when `finger_hole_enabled`.
  The bore cylinder extends `eps` past both faces; each chamfer cone starts `eps` outside
  its face and has unit slope, so at z = 0 / z = `gear_thickness` the opening radius is
  exactly `finger_hole_r + finger_hole_chamfer` and the cutters overlap the bore cleanly.
* The hole is not a separate `part`; the existing pattern-layering code automatically
  carries it into `gear_body`, the print plate and the assembly.
* `_pattern_clip_2d()` subtracts `pattern_finger_keepout_r` around `(finger_hole_cx,
  finger_hole_cy)` when enabled, exactly like the crank keepout.
