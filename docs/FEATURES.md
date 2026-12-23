# Crank Feature

The **Crank** is a removable rotating knob that snaps into a hole in the gear, so a gear
can be spun like a steering wheel (or used as the driver of a gear train). It is included
in the active generator [`../magnet_gear_generator.scad`](../magnet_gear_generator.scad);
the standalone crank-only snapshot is archived in
[`../Previous Versions/magnet_gear_features.scad`](../Previous%20Versions/magnet_gear_features.scad).
The feature is opt-in: `crank_enabled` defaults to `false` in the active generator, so
set `crank_enabled = true` to add the crank hole and parts. The base assembly geometry is
untouched.

The crank geometry was converted from the reference files in
[`../reference/`](../reference):

* `Old Gear Design with Crank Hole.step` / `Old Gear Design with Crank - Combined.step`
  (the crank hole in the gear and the assembled crank)
* `Crank Components.step` (crank handle and snap-in crank insert)

Only the crank hole and crank parts were taken from the old design — the gear cutaways and
mount dimensions stay those of the current model (the old gear's crank hole sits in exactly
the same 15-tooth gear profile).

The handle design is selectable with **`crank_style`**: `"original"` (the Fusion knob),
`"stubby"` (a thick-necked mushroom knob) and `"hex"` (a tapered hexagonal knob) — two new
designs aimed at being stronger than the original standing knob. All styles share the same
bore, snap pockets, insert and gear hole, so the crank insert is interchangeable between
them.

![Crank sections](images/magnet_gear_crank_section.png)

![Crank styles](images/magnet_gear_crank_styles.png)

---

## What was added

### Customizer

A new group **`Features - Crank`** (39 parameters: 28 crank + 11 handle-style parameters, see
the reference below) and two new choices for `part`:

| `part` | Output |
| --- | --- |
| `"gear"` | With `crank_enabled = true` the gear includes the stepped crank hole. |
| `"crank_handle"` | Handle of the selected `crank_style` with D-shaped blind bore and two undercut snap pockets; modeled standing on its bottom face (z = 0) = print orientation. |
| `"crank_insert"` | Snap-in rivet; exported **lying on its D-flat** (z = 0), footprint centerd on the origin, axis along Y = print orientation. |
| `"assembly"` | With `crank_enabled = true` the gear has the crank hole and the crank handle (selected style) + insert are shown snapped in place (handle in green, insert in purple), positioned like `Old Gear Design with Crank - Combined.step`. |
| `"assembly_section"` | Same assembly cut at the vertical mid-plane x = 0 (keeping x ≤ 0); with the crank enabled the cut shows the crank handle and insert cross-sections in place. |
| `"assembly_exploded"` | Exploded assembly stack along the vertical axis with visible gaps; with the crank enabled the crank insert sits below the gear and the crank handle above the cap, both on the crank axis. |
| `"print_plate"` | With the crank enabled: compact two-row layout (footprint 85 × 124 mm for the original handle, 89 × 124 for the stubby and 91 × 124 for the hex): row 1 = gear (front face down); row 2 = mount (upright), cap (flipped top-down), crank handle (standing, selected style), crank insert (lying on its flat). With `crank_enabled = false` the original one-row layout is kept, with the gear flipped front face down. |

`crank_enabled = false` (the default) turns the feature off completely: the gear,
assembly and print plate are then identical to the base model. `mount` and `cap` never
depend on the crank settings.
`crank_handle` and `crank_insert` can still be exported on their own when the crank is disabled.
`crank_style = "original"` matches the original Fusion-derived crank.

### Code structure

All crank feature code is in the **FEATURES** section of
[`../magnet_gear_generator.scad`](../magnet_gear_generator.scad) (the same code also exists
in the archived crank-only snapshot) and is clearly separated:

* derived values under `--- crank feature ---` and assertions prefixed `// --- crank feature ---`
* `gear_crank_hole_cut()` — subtracted from the gear blank in `gear_core()` when `crank_enabled`
* `crank_handle()` = `crank_handle_body()` (style dispatcher) − `_crank_handle_bore_cut()` −
  `_crank_handle_snap_pockets()`
* handle style bodies: `_crank_body_original()`, `_crank_body_stubby()`, `_crank_body_hex()`
  with their profile helpers `_crank_stubby_*`, `_crank_hex_*`
* `crank_insert()`, `crank_insert_print()`
* numeric helpers `_pwl`, `_hermite` and the original grip profile `crank_grip_table()`
* barb helpers `_crank_barb_*` and `_crank_barb()` (lofted polyhedron)

---

## How the crank works

```
   crank handle (outer shape depends on crank_style; bore + snap pockets shared)
     |  D-shaped blind bore + 2 undercut snap pockets
     |=========================  gear front face (z = 10)
     |  gear: back pocket / bearing pocket / upper recess
     |   crank hole: counterbore Ø11.3 x 5 from back, Ø7.3 through
     |=========================  gear back face (z = 0)
     |  insert head (Ø9.4 x 2) inside the counterbore, 0.3 mm axial play
     insert shaft (Ø6.8) through the gear, two flex legs with barbs snapped into the handle
```

Crank-local frames used in the code (axis on +Z, D-flat facing −Y):

* **handle**: z = 0 at the bottom face that sits on the gear front face (assembly z = 10)
* **insert**: z = 0 at the bottom of the head (assembly z = 2.7)

| Mating surface | Parameter(s) | Default |
| --- | --- | --- |
| Gear counterbore ↔ insert head | `crank_counterbore_diameter` / `crank_insert_head_diameter` (radial gap 0.95 each side) | 11.3 / 9.4 |
| Gear through hole ↔ insert shaft | `crank_hole_diameter` / `crank_insert_shaft_diameter` (radial gap 0.25) | 7.3 / 6.8 |
| Axial play of gear between handle bottom and insert head | `crank_axial_clearance` | 0.3 |
| Insert shaft ↔ handle bore | `crank_shaft_clearance` (radial) | 0.1 |
| D-key: insert flat / handle bore flat | `crank_flat_offset` = handle flat; insert flat = offset − clearance | 2.6926 / 2.5926 |
| Barbs ↔ snap pockets | same cone surfaces, barb narrower than pocket (`crank_snap_barb_angle` 31.86° in a `crank_snap_pocket_angle` 60° pocket) | – |

**Gear crank hole** (gear-local z): counterbore radius 5.65 from z = 0 to 5.0 (from the back
face, i.e. the magnet side), then through hole radius 3.65 to the front face (10.0). Crank axis
at radius 24.625 mm, angle 132° from +X (`(-16.4773, 18.2999)`), derived as gear root radius
31.25 mm minus `crank_hole_edge_distance` 6.625 mm so the crank stays near the gear edge when
the gear size changes.

**Crank handle** (handle-local z; `original` style): surface of revolution, 25 mm tall, radius profile sampled
from the Fusion part (base r 6.29, belly 6.32 at 2 mm, waist 3.00 at 13.5 mm, top bulge 5.27 at
22.3 mm, top face r 4.25). D-shaped blind bore (r 3.5, flat at y = −2.6926) from z = 0.6 to
6.1, with a 45° lead-in (0.6) at the opening. Two snap pockets at 30° and 150°: each a 60°
sector of a double-cone groove that peaks at radius 4.65 at z = 2.896:
catch cone (half-angle 76.33° from the axis) runs from z = 2.617 to the peak, release/slope
cone (half-angle 27.48°) from the peak to z = 5.108, both meeting the bore wall r 3.5.

**Crank insert** (insert-local z): overall 13.2 long. Head r 4.7 from z = 0 to 2.0 with a 0.6
45° lead-in chamfer at the bottom (r 4.1 at z = 0). Shaft r 3.4 from z = 2.0 to 12.6, then a
45° cone to r 2.8 at the flat top z = 13.2. D-flat at y = −2.5926 with 45° bevels at the bottom
(z 0 to 0.6) and top (z 12.6 to 13.2) so the part can be printed lying on that flat. A slot
`|x| ≤ 1.25` from z = 5.945 to the top splits the shaft into two flexible legs. Each leg
carries a barb centerd at 30° / 150°, spanning z = 9.892 to 12.600 (assembly z 12.592 to
15.300), peaking at r 4.65 at z = 10.196 (assembly 12.896). The barb's outer face is the same
double cone as the handle pocket; its angular half-width runs from the full pocket width (30°)
at the root to 15.93° at the peak, then narrows toward the tip; its side edges blend down to
the shaft (see "Barb geometry" below).

**Assembly sequence**: press the insert shaft from the back of the gear through the Ø7.3 hole
and push it into the handle's D-bore (handle resting on the gear front face). The D-flat keys
the orientation; the two flex legs squeeze together as the barbs pass the bore and snap out
into the pockets. The head stays behind the gear in the counterbore; the catch cones hold the
crank on and the 0.3 mm gap between head top and counterbore ceiling is the axial play.

---

## Crank handle styles (`crank_style`)

`crank_style` selects the handle body. Everything below z = 0.6–6.1 that mates with the gear
and insert — the 45° lead-in, the D-shaped bore (Ø7.0, flat at 2.6926, 6.1 deep) and the two
60° snap pockets — is identical in every style, so **any style uses the same insert and the
same gear hole**. Only the outer shape of the handle changes.

| `crank_style` | Shape | Size (defaults) | Volume | Print orientation / overhangs | Weakest horizontal section | Bending stress index\* |
| --- | --- | --- | --- | --- | --- | --- |
| `"original"` | Fusion hourglass knob | h 25, waist Ø6.0, cap Ø10.5 | 1.57 cm³ | standing (bore on bed); one smooth profile | waist Ø6.0 at 13.5 | 0.377 |
| `"stubby"` | mushroom knob, thick neck | h 16, neck Ø11.5, cap Ø16.8 | 2.06 cm³ | standing; max 37° overhang under the cap | neck Ø11.5 at 6.2 | 0.036 |
| `"hex"` | hexagonal knob, tapered, chamfered ends | 16.5 → 14 across flats, h 17 | 3.10 cm³ | standing; planar faces, 45° bottom chamfer | hex 15.6 across flats at z 6.1 | 0.014 |

\* Rough comparison of static bending load on the handle: horizontal force at the grip
height × lever arm divided by the section modulus of the weakest horizontal section
(normalized to the original = 0.377; smaller is stronger). Layer lines are horizontal in
every standing print, so the printed strength is dominated by the cross-section at the
height where the handle bends: the original's Ø6 waist gives ~21 mm³ of section modulus, the
stubby neck ~150 mm³, the hex knob ~393 mm³ across its 15.6 mm flats just above the pockets.
(The hexagon's section modulus is `(5√3/16)·R³` for circumradius `R = across-flats / √3`.)
The numbers ignore torsion, layer adhesion and ergonomics — they are a guide for choosing a
style, not a simulation.

All three styles print without supports in the orientations used by `part="print_plate"`
(handle bottom face on the bed): the stubby knob rises from neck to cap at ≤ 37° from
vertical, the hexagon's sides slope inward toward the top and its bottom chamfer is a short
45° flare.

### `"original"` — Fusion grip knob (default)

Unchanged from the first crank release: 25 mm tall hourglass knob, surface of revolution
from the 27-point sampled `crank_grip_table()`, scaled by `crank_handle_height` (25) in z and
`crank_handle_grip_scale` (1.0) in radius. The grip profile's waist is only Ø6.0, which is
the weak point of the original design.

### `"stubby"` — short, thick-necked mushroom knob

Keeps the knob look but removes the thin waist: overall height 16 mm, the narrowest section
is the neck (Ø11.5) just above the snap pockets, flaring out to a Ø16.8 cap with a flat
Ø10.6 top face. Profile control points (Hermite, C1): base 6.30 → slight belly 6.42 → neck
at 0.42 h → cap at 0.76 h → rounded shoulder → top edge at h. Prints standing like the
original, with at most 37° overhang under the cap; it uses about 1.3× the material volume
of the original (2.06 vs 1.57 cm³) for a ~7× larger bending section at the neck.

| Parameter | Default | Meaning |
| --- | --- | --- |
| `crank_stubby_height` | 16 | Overall height above the gear front face. |
| `crank_stubby_neck_diameter` | 11.6 | Narrowest neck diameter (must leave ≥ 0.5 mm wall around the snap pockets). |
| `crank_stubby_cap_diameter` | 16.8 | Widest cap diameter. |
| `crank_stubby_top_diameter` | 10.6 | Flat top face diameter. |

### `"hex"` — hexagonal knob

A chunky hex-nut style knob: a regular hexagonal prism whose sides taper inward toward the
top (16.5 mm across flats at the bottom → 14.0 mm at the top, i.e. 19.05 → 16.17 mm across
corners), 17 mm tall, with a 45° chamfer around the top face (1.6 mm) and a small 45°
chamfer on the bottom edge (0.5 mm). The six flat facets grip naturally between thumb and
fingers and echo the gear/nut theme; the thick, mostly solid body makes it the strongest of
the three styles while still printing standing on its bottom face. It is built as the convex
hull of coaxial regular-hexagon slices (`_crank_body_hex()`), so every face is an exact
plane and the normal bore / snap pocket cuts stay clean and fast.

The hexagon's inradius (half the across-flats distance) follows
`_crank_hex_inradius(z)`: 45° bottom chamfer → straight taper → 45° top chamfer. By default
the hex leaves ~3.6 mm of wall around the bore opening (z = 0), ~4.3 mm around the bore at
its ceiling (z = 6.1) and ~3.2 mm from the snap pockets (z = 5.1).

| Parameter | Default | Meaning |
| --- | --- | --- |
| `crank_hex_across_flats` | 16.5 | Across-flats size at the bottom (before the bottom chamfer). |
| `crank_hex_top_across_flats` | 14.0 | Across-flats size at the top (before the top chamfer); same as bottom gives a straight prism. Must be ≤ bottom. |
| `crank_hex_height` | 17 | Overall height above the gear front face. |
| `crank_hex_top_chamfer` | 1.6 | 45° chamfer around the top face (0 for a sharp edge). |
| `crank_hex_bottom_chamfer` | 0.5 | 45° chamfer around the bottom edge (0 for a sharp edge). |
| `crank_hex_rotation` | 0 | Rotation about the crank axis (deg). 0 puts corners on ±X and a flat facing the D-flat side (−Y); 30 puts flats on ±X. |

Style-specific design rules (asserts):

* **stubby**: height covers the bore; neck leaves wall around the pockets; `cap > neck + 0.5`,
  `cap > top + 0.5`, `top > 0.3 cap`; bottom radius covers the bore opening.
* **hex**: `0 < top across flats ≤ bottom across flats`; chamfers ≥ 0, leave flat top/bottom
  faces and a straight section (`bottom chamfer + top chamfer < height − 1.5`); hexagon
  inradius clears the bore opening at z = 0, the bore at its ceiling and the snap pockets
  (+0.8 mm wall).
* `crank_style` must be `original`, `stubby` or `hex`.

---

## Parameters (`Features - Crank`)

The 54 base parameters (`Part`, `Mount - Base`, `Mount - Center Post`, `Bearing`, `Gear`,
`Cap`) are identical to the base model and documented in
[`BASE_MODEL.md`](BASE_MODEL.md); the crank feature adds the 39 parameters listed here and
in the style section above (common crank parameters first, then the `original` handle
parameters; `stubby` / `hex` parameters are in the tables of the style section). Of the
39, 11 are exposed in the Customizer (`crank_enabled`, `crank_style`,
`crank_hole_edge_distance`, `crank_hole_angle`, `crank_handle_height`,
`crank_stubby_height`, `crank_stubby_neck_diameter`, `crank_stubby_cap_diameter`,
`crank_stubby_top_diameter`, `crank_hex_across_flats`, `crank_hex_height`); the other 28
are in the `/* [Hidden] */` section for deeper fit/snap/mechanism tuning.

| Parameter | Default | Meaning |
| --- | --- | --- |
| `crank_enabled` | `false` | Add the crank hole to the gear and show the crank in assembly / print plate (set `true` to enable the crank feature). |
| `crank_style` | `"original"` | Handle design: `original`, `stubby` or `hex` (see above). |
| `crank_hole_edge_distance` | 6.625 | Edge distance: distance from the tooth roots (base of the teeth) inward to the crank axis. The placement radius is derived as `gear_rf − crank_hole_edge_distance` (= 24.625 at defaults). |
| `crank_hole_angle` | 132 | Angle of the crank axis (deg from +X). |
| `crank_hole_diameter` | 7.3 | Through hole in the gear for the insert shaft. |
| `crank_counterbore_diameter` | 11.3 | Counterbore in the gear back face for the insert head. |
| `crank_counterbore_depth` | 5.0 | Counterbore depth from the gear back face. |
| `crank_insert_head_diameter` | 9.4 | Insert head diameter. |
| `crank_insert_head_height` | 2.0 | Insert head height. |
| `crank_insert_head_chamfer` | 0.6 | 45° lead-in chamfer on the bottom of the insert head. |
| `crank_axial_clearance` | 0.3 | Gap between insert head top and counterbore ceiling = axial play of the gear. |
| `crank_insert_shaft_diameter` | 6.8 | Insert shaft diameter. |
| `crank_shaft_clearance` | 0.1 | Radial clearance between insert shaft and handle bore, and between their D-flats. |
| `crank_insert_length` | 13.2 | Insert overall length, head bottom to shaft tip. |
| `crank_insert_top_cone_height` | 0.6 | Height of the 45° lead-in cone at the insert top. |
| `crank_insert_slot_width` | 2.5 | Width of the flex slot between the two snap legs. |
| `crank_insert_slot_floor` | 5.945 | Flex slot floor height above the insert head bottom. |
| `crank_flat_offset` | 2.6926 | Crank axis to D-flat of the handle bore (insert flat = this − `crank_shaft_clearance`). |
| `crank_handle_height` | 25 | `original` style: handle height above the gear front face. |
| `crank_handle_grip_scale` | 1.0 | `original` style: radial scale of the grip profile (bore and snap pockets are not scaled). |
| `crank_handle_bore_depth` | 6.1 | Depth of the D-shaped blind bore in the handle bottom (all styles). |
| `crank_handle_bore_lead_in` | 0.6 | 45° lead-in chamfer at the bore opening. |
| `crank_snap_z` | 2.896 | Height of the widest point of the snap pockets above the handle bottom face. |
| `crank_snap_depth` | 1.15 | Radial depth of the snap pockets beyond the bore wall. |
| `crank_snap_catch_angle` | 76.33 | Half-angle from the crank axis of the undercut catch cone. |
| `crank_snap_release_angle` | 27.48 | Half-angle from the crank axis of the lead-in slope cone. |
| `crank_snap_angle` | 30 | Center angle of the first barb/pocket; the second one sits at 180 − angle. |
| `crank_snap_pocket_angle` | 60 | Angular width of each snap pocket in the handle bore. |
| `crank_snap_barb_angle` | 31.86 | Angular width of the barb arc at its widest point. |

### Derived values

```
crank_hole_placement_radius = gear_rf - crank_hole_edge_distance                  (24.625)
crank_cx, crank_cy          = crank_hole_placement_radius * (cos, sin)(crank_hole_angle)
crank_bore_r                = crank_insert_shaft_diameter/2 + crank_shaft_clearance          (3.5)
crank_insert_flat           = crank_flat_offset - crank_shaft_clearance                      (2.5926)
crank_insert_asm_z          = crank_counterbore_depth - crank_axial_clearance - crank_insert_head_height   (2.7)
crank_snap_r_peak           = crank_bore_r + crank_snap_depth                                (4.65)
crank_snap_mc, _mr          = tan(crank_snap_catch_angle), tan(crank_snap_release_angle)     (4.111, 0.520)
pocket z (handle-local)     = crank_snap_z -+ crank_snap_depth / m{c,r}                      (2.617 ... 5.108)
barb z (handle-local)       = crank_snap_z -+ (r_peak - shaft_r) / m{c,r}                    (2.592 ... 5.300)
barb peak (insert-local)    = gear_thickness + crank_snap_z - crank_insert_asm_z             (10.196)
slot limit angle            = acos(crank_insert_slot_width/2 / shaft_r)                      (68.43 deg)
crank_style_h               = selected style height (original 25, stubby 16, hex 17)
crank_hex_inradius(z)       = 45 deg bottom chamfer -> linear taper -> 45 deg top chamfer between z = 0 and h
crank_handle_half_x / _y    = handle footprint half extents for the print plate layout (style dependent)
```

The barb's top must finish before the insert's top cone: with defaults it ends exactly at
the shaft top (insert-local 12.6 = `crank_insert_length − crank_insert_top_cone_height`).
If you change `gear_thickness`, `crank_counterbore_depth`, `crank_snap_z`, `crank_snap_depth`
or the clearances, the assertion tells you the minimum `crank_insert_length` to use (and
`crank_insert_slot_floor` must stay below the barb roots).

### Design-rule checks for the crank

Only checked when the crank is used (`crank_enabled`, or `part` is `crank_handle` /
`crank_insert`):

* counterbore sits between the gear back pocket and the tooth roots (no breaking into the
  gear cutaways or tooth roots)
* head fits counterbore (+0.2), shaft fits through hole (+0.1), head wider than shaft (+0.3),
  head is inside the counterbore (does not stick out of the gear back face)
* D-flat leaves enough shaft and bore, right order of head chamfer / height / top cone
* flex slot: legs keep ≥ 1 mm each, slot floor above head and below the barb roots
* snap geometry: pocket between lead-in and bore ceiling, catch/release angles valid, barb
  narrower than pocket, pocket sector stays clear of the flex slot and flat side, barbs fit
  the insert shaft, handle height covers the bore + pockets
* the selected `crank_style` is valid and its body leaves enough wall around the bore
  opening and the snap pockets (see the style section for the per-style rules: stubby
  neck/cap/top diameters and hexagon flats, taper and chamfers)
* all value ranges (grip scale, clearances, etc.)

Example for an invalid combination (assert message):
`snap barbs would run into the insert top cone: set crank_insert_length >= 13.6993 (...)`

---

## Barb geometry (how the loft is built)

The Fusion barbs are freeform blends; the OpenSCAD version lofts a solid through 18
cross-sections (`_crank_barb_stations`). Each cross-section is an outer arc at radius `R(z)`
(the same double cone as the snap pocket), two straight side edges, and an inner arc that is
buried 0.35 mm inside the shaft so the union with the shaft is clean (`r_e = shaft_r − 0.35`).

Angular half-widths relative to the barb center (calibrated against the Fusion insert):

* **Catch zone** (root → widest point, normalized height s = 0…1):
  * outer arc: 30° → `crank_snap_barb_angle / 2` following the measured taper
    `[[0, 0], [0.084, 0], [0.189, 0.154], [0.354, 0.375], [0.519, 0.565], [0.683, 0.731], [0.848, 0.878], [0.946, 0.960], [1, 1]]`
  * shaft side: 30° → 29.44° (last 22 % of the height)
* **Release zone** (widest point → tip, u = 0…1):
  * outer boundary lies in the plane `y = R_peak · sin(snap_angle − barb_angle/2)` (14.07° at
    the peak, 19.42° at the shaft radius)
  * shaft side runs linearly from 0.56° to the same tip angle; the barb closes toward the tip
  * the last station is taken at u = 0.99 (radius `shaft_r + 1 %` of the barb depth, i.e.
    3.41 mm instead of 3.40) so the tip always merges into the shaft transversally, for any
    insert length; volume effect < 0.01 mm³.

Small deliberate deviations for robust booleans (all invisible in print):

* the flat-cut bevels stop 0.002 mm short of the head-chamfer and top-cone seams
* revolved snap grooves / bore facets are twisted by half a facet so their facet vertices
  never land on the pocket sector planes

---

## Printing notes

* **Print plate**: with `crank_enabled = true`, `part = "print_plate"` lays out all five
  parts ready to slice. The plate footprint adapts to the selected handle style:
  original 85 × 124 mm (max height 25 mm), stubby 89 × 124 (17.2), hex 91 × 124 (17.2):
  * gear front face down (back cutaways and crank hole open upward)
  * mount upright (pause for magnets as described in [BASE_MODEL.md](BASE_MODEL.md))
  * cap flipped flat-top down
  * crank handle (selected style) standing on its bottom face (bore opening and pockets
    open upward)
  * crank insert lying on its D-flat
* **Crank insert**: the flat (y = −2.5926) is 12 mm long and is the bed contact; the bevels
  at both ends of the flat remove the sharp overhang edges.
* **Crank handle, `original`**: prints in the orientation of the STEP, 25 mm tall. Layer
  lines are horizontal, i.e. perpendicular to the handle axis — the Ø6 waist and the snap
  pockets are the weak spots under bending, and the snap pockets are short bridges/overhangs
  inside the bore.
* **Crank handle, `stubby`**: same orientation, 16 mm tall; its thick neck raises the
  bending section modulus ~7× over the original, and the cap overhang stays ≤ 37° from
  vertical.
* **Crank handle, `hex`**: standing on the bottom face, 17 mm tall; planar hexagonal
  faces, sides tapering inward toward the top, a 0.5 mm 45° bottom chamfer and a 1.6 mm 45°
  top chamfer — no supports needed.
* **Assembly**: handle on the gear front face (barb pockets facing the gear), insert from
  the gear back through the hole, press until the legs snap into the pockets. The head
  disappears in the counterbore; no glue or tools needed. The gear then has 0.3 mm axial
  play between the crank bottom and the insert head, and rotates with the crank. Any style
  can be swapped onto the same insert without changing the gear, mount or cap.
* **Separate objects in the slicer**: enable OpenSCAD's experimental `lazy-union`
  feature (GUI **Preferences → Features → `lazy-union`**, F6 re-render; CLI
  `--enable lazy-union`) and export `part="print_plate"` or `part="assembly"` via
  **File → Export → Export as 3MF**. The top-level output emits gear, mount, cap, crank
  handle and crank insert (and pattern layers in `magnet_gear_generator.scad`) as separate
  3MF objects/parts, so the slicer can assign a filament per part (e.g. a different cap
  color). The module definitions and all STL outputs are unchanged; [PATTERNS.md](PATTERNS.md)
  has the detailed workflow and caveats.

---

## Validation against the reference STEP files

The crank validation numbers below were measured with the crank feature enabled
(`crank_enabled = true`; the archived crank-only snapshot has it enabled by default).

Reference volumes from the STEP solids (OCCT): gear with crank hole 37 209.39 mm³, crank
handle 1 575.55 mm³, crank insert 388.77 mm³.

| Part | OpenSCAD (default 96 seg) | Difference | OpenSCAD (360 seg) | Difference |
| --- | --- | --- | --- | --- |
| Gear with crank hole | 37 209.88 mm³ | +0.001% | 37 208.98 mm³ | −0.001% |
| Crank handle (print frame) | 1 574.27 mm³ | −0.081% | 1 575.34 mm³ | −0.013% |
| Crank insert (print frame) | 388.61 mm³ | −0.041% | 388.84 mm³ | +0.019% |

At the defaults all three STL exports are watertight, manifold and free of zero-area
triangles. (Some parameter combinations make Manifold emit a few zero-area triangles; they
are harmless triangulation artifacts and dropping them leaves valid watertight meshes.)

Section comparisons against the STEP geometry (symmetric-difference area; values are at the
level of the mesh chord error):

* **Gear with crank hole**: horizontal slices and slices along the crank radial plane match
  the old reference gear exactly like the base gear (≤ 2.1 mm² on 3 119 mm² slices, 0.19 mm²
  on 517 mm²). The reference gear equals the current base gear minus the two hole cylinders.
* **Crank insert**: slices perpendicular to the axis, horizontal slices in print orientation
  and x-slices: max 0.08 mm² on 25–50 mm² slices — the barb loft reproduces the freeform
  barbs to within hundredths of a millimeter.
* **Crank handle**: horizontal slices max 0.47 mm² on 74 mm² (at the bore ceiling, 0.6%),
  radial slices through the axis max 0.25 mm² on 188 mm² (0.13%). The grip profile
  (27-point Hermite spline) deviates from the Fusion surface of revolution by at most
  0.037 mm (RMS 0.007 mm).

Sweeps: 30 randomized valid parameter combinations of all crank parts (heights 18–32 mm,
grip scales 0.95–1.25, gear thickness 10–13, head/shaft/clearance/flat/slot/snap variations,
`curve_segments` 48–96) plus ~110 targeted variations all render watertight and manifold
(250 runs, 0 failures); invalid combinations stop with an explanatory assertion. With
`crank_enabled = false`, the exported `gear`, `mount` and `cap` STLs are
byte-identical to those of `Previous Versions/magnet_gear.scad` at matching tessellation;
`print_plate` intentionally flips the gear front face down for printing.

**Handle styles**: the alternatives are original parametric designs (there is no STEP
counterpart to compare against). Their mating features are the same cutters used for the
original and therefore validated by the same checks. At the defaults all styles export
watertight, manifold, zero-area-free STLs:

| Style | Handle volume | Handle bounding box | Print plate footprint |
| --- | --- | --- | --- |
| `original` | 1 574.27 mm³ | Ø12.64 × 25.0 | 85.0 × 123.9 mm |
| `stubby` | 2 055.52 mm³ | Ø16.78 × 16.0 | 89.2 × 123.9 mm |
| `hex` | 3 098.28 mm³ | 19.05 × 16.5 × 17.0 | 91.5 × 123.9 mm |

The style suite runs 96 renders: defaults of every style for all parts (watertight,
manifold), targeted and randomized parameter variations for stubby/hex (0 failures), and 15
deliberately invalid combinations that stop with their assertions (unknown/removed style,
too-small neck/hex/height, top wider than bottom, chamfers leaving no face, hex taper cutting
into the pocket wall, …). The original suite still passes unchanged, and
`crank_style = "original"` and `"stubby"` produce byte-identical STLs to the previous release
(`crank_handle` MD5s unchanged).

---

## Adding handle styles or crank variants

* Adding a handle style is now a four-step recipe:
  1. add the name to the `crank_style` dropdown comment and the style assert;
  2. add its parameters (prefix `crank_<style>_`) and derived values;
  3. write a `_crank_body_<style>()` module whose solid contains the lower hub around the
     bore/pockets, call it from `crank_handle_body()`, and set `crank_handle_half_x/y` (and
     optionally `crank_style_h`) so the print plate and height checks work;
  4. add wall/geometry asserts and a short section to this document.
* Every body is cut by the shared `_crank_handle_bore_cut()` and
  `_crank_handle_snap_pockets()`, so anything that keeps ≥ 0.5 mm wall around
  `crank_snap_r_peak` above `crank_snap_pocket_z_hi` and around `bore_r + lead_in` at the
  bottom automatically mates with the existing `crank_insert()` and `gear_crank_hole_cut()`.
* Anything that mates with the existing insert must keep: bottom bore opening D-shape
  (r 3.5, flat y = −2.6926), lead-in 0.6, bore depth covering the pockets, and the two
  60° snap pockets at 30°/150° with the double-cone profile.
* A different insert only needs to keep the head (r 4.7 × 2, chamfer 0.6), the D-shaft
  (r 3.4, flat y = −2.5926) and the slot/barbs at the same heights relative to the gear.
* Other future features can get their own `/* [Features - ...] */` Customizer group, their
  own derived block and assertions, and a new `part` option; keep `crank_enabled = false`
  equivalent to the base model.

---

## Project status and development notes

### Current status

| Item | State |
| --- | --- |
| `../Previous Versions/magnet_gear.scad` (base: mount, cap, gear) | Archived base snapshot, validated against the STEP exports. 54 Customizer parameters. |
| `../Previous Versions/magnet_gear_features.scad` (crank feature) | Archived crank-only snapshot. 93 parameters = 54 base + 39 under `Features - Crank`. Superseded by the active model. |
| [`../magnet_gear_generator.scad`](../magnet_gear_generator.scad) (active) | Full model with `Features - Pattern`, `Features - Finger Hole` and the hidden assembly dummy-hardware parameters added (7 patterns + none, 8 pattern parameters incl. preview/export colors, 6 finger hole parameters, 7 hidden screw dummy-hardware parameters, 1 hidden exploded-view gap; 115 parameters total: 50 exposed in the Customizer and 65 in `/* [Hidden] */`). Contains all base + crank + pattern + finger hole functionality. Documented in [PATTERNS.md](PATTERNS.md) and [FINGER_HOLE.md](FINGER_HOLE.md). |
| Crank feature (defaults) | Validated against `Crank Components.step`, `Old Gear Design with Crank - Combined.step` and `Old Gear Design with Crank Hole.step` (numbers in the validation section above). |
| `crank_style` | `original` (Fusion knob, default), `stubby` (thick-necked mushroom knob), `hex` (tapered hexagonal knob). All interchangeable on the same insert/gear hole. |
| Removed experiments | `wheel` (Ø28 scalloped dial) and `wing` (T-bar with flared underside) were removed; they no longer exist in the code and the validation suite asserts that `wheel`/`wing` are rejected. |
| Documentation | This file, [BASE_MODEL.md](BASE_MODEL.md) (base model), [PATTERNS.md](PATTERNS.md) (patterns), [FINGER_HOLE.md](FINGER_HOLE.md) (finger hole), [`../tools/README.md`](../tools/README.md) (validation kit). |

Every parameter in the active generator has a description comment on the line directly
above its assignment (this is what the OpenSCAD Customizer shows as help text), mirrored
in the parameter tables of [BASE_MODEL.md](BASE_MODEL.md) and the feature docs
([FEATURES.md](FEATURES.md), [PATTERNS.md](PATTERNS.md), [FINGER_HOLE.md](FINGER_HOLE.md)).
Dropdown option lists stay in a trailing `// [option, ...]` comment on the assignment
(`part`, `gear_pattern`, `crank_style`).

Parameters not intended for routine Customizer use are kept with their description lines
in a single `/* [Hidden] */` section before the derived-values banner (65 of the 115 at
present). OpenSCAD omits that section from the Customizer, but the assignments remain
ordinary top-level variables, so `-D name=value` still overrides them. To expose one,
move its description + assignment pair into the matching `/* [Group] */` section above;
to hide a parameter later, move it into `/* [Hidden] */` the same way.

Derived values are expressions/functions below the `Derived values` banner and are
therefore hidden from the Customizer. When adding parameters, keep that convention:
literal top-level assignments in a `/* [Group] */` section with a `// ...` description
line above are visible; anything with an operator or a function body is hidden, and
anything in `/* [Hidden] */` is hidden. Avoid top-level vector literals (they show up as
parameters) — put tables in functions such as `crank_grip_table()`.

### Repository layout and development files

* [`../magnet_gear_generator.scad`](../magnet_gear_generator.scad) — active model (base +
  crank + patterns + finger hole); base code at the top, then `// FEATURES` with the crank,
  pattern and finger hole code, then assembly / print plate / top-level output.
* `../Previous Versions/magnet_gear.scad` — archived base model (edit only for
  base-model changes; keep in sync if both should change).
* `../Previous Versions/magnet_gear_features.scad` — archived crank-only snapshot.
* [BASE_MODEL.md](BASE_MODEL.md), [PATTERNS.md](PATTERNS.md),
  [FINGER_HOLE.md](FINGER_HOLE.md), [`../README.md`](../README.md),
  [`../tools/README.md`](../tools/README.md), and [`../reference/`](../reference).
* `../reference/` — archived original inputs (read-only, do not edit): the Fusion exports
  `Mount - Base.step`, `Mount - Cap.step`, `Gear - 15 tooth (5mod, 20deg).step`, the combined
  files, `Crank Components.step`, `Old Gear Design with Crank*.step`,
  `Magnet Gear - Back Screwed.f3z`, and `Fusion360 Parameter List.csv`. The base Customizer
  preset (`magnet_gear.json`) is archived in `../Previous Versions/`. The validation scripts
  read the STEP files from this folder.

### Construction details that must be preserved (they keep booleans manifold)

OpenSCAD's Manifold backend is exact, but tangent / coincident faces between separate CSG
operands still produce non-manifold edges or zero-area triangles. Each of these deliberate
details fixes such a case — if you refactor, keep them or re-run `tools/run_checks.sh`:

* **Gear tip chamfer**: `rotate_extrude` trimmer whose outer radius is the tip circle's
  circumscribed `curve_segments`-gon + 0.001 mm (so the facet cylinder never grazes the tooth
  tips); the cone passes through the exact chamfer points; the revolve is twisted by half a
  facet so its vertices miss the tooth tip vertices. Skipped entirely when `gear_tip_chamfer`
  is 0. Profile in `gear_tip_chamfer_profile()`.
* **Drive teeth (mount) and drive recesses (cap)**: frustum/ring cylinders and the sector
  planes share the same half-facet twist (`180 / curve_segments`) so facet vertices never lie
  on the radial side planes. Recess cutter is a revolved chamfered ring minus an inner
  cylinder, intersected with a wedge prism.
* **Magnet pockets**: the pocket cylinder stops exactly at the roof; the raised strip is
  `(circle ∩ slot)` starting `eps` below the roof, the vent window a square starting `eps`
  below the strip roof. Cutter volumes are `magnet_keyhole_depth`, never the full keyhole.
* **Bore / flat / lead-in (handles)**: the D-bore cylinder is twisted by half a facet (its
  facets would otherwise meet the radial pocket planes at multiples of 3.75°); the bore
  cylinder starts below the bottom face; the lead-in cone overlaps 0.05 mm into the bore void
  instead of ending coincident with it; the flat is cut by a tilted half-space
  (`_halfspace_y_ge`).
* **Snap pockets**: each pocket is a sector of a revolved double-cone groove ring whose
  profile starts at `rb0 = bore_r − 0.5` (not at the axis) with the two cone lines extended
  inward to `rb0`, so the two pocket cutters never share an axis edge; wedge apex stays at the
  origin so the sector sides are radial.
* **Insert barbs**: lofted polyhedron (`_crank_barb`); inner arc is buried at
  `shaft_r − 0.35`; the last station is at `u = 0.99` so the tip stays strictly outside the
  shaft cylinder for any insert length; barbs are unioned before the flat and slot are cut.
* **Insert flat cut**: bevels stop 0.002 mm short of the head-chamfer / top-cone seams
  (exact coincidence produces degenerate triangles at the flat/shaft edge).
* **Assembly STL is not a single watertight solid**: parts touch/interpenetrate (drive teeth,
  cap bore). This is expected; only individual parts and `print_plate` are printable exports.

### Verified reference numbers (defaults, `curve_segments = 96`)

| Part | Reference | Model | Notes |
| --- | --- | --- | --- |
| Gear | 37 920.10 mm³ | 37 915.62 mm³ | −0.012% (STEP: `Gear - 15 tooth…step`) |
| Mount | 4 773.91 mm³ | 4 770.51 mm³ | −0.070% (`Mount - Base.step`) |
| Cap | 1 081.90 mm³ | 1 081.13 mm³ | −0.071% (`Mount - Cap.step`) |
| Gear with crank hole | 37 209.39 mm³ | 37 209.88 mm³ | +0.001% (`Old Gear Design with Crank Hole.step`) |
| Crank handle (`original`) | 1 575.55 mm³ | 1 574.27 mm³ | −0.081% (`Crank Components.step` solid 0) |
| Crank insert | 388.77 mm³ | 388.61 mm³ | −0.041% (`Crank Components.step` solid 1) |

At `curve_segments = 360` all differences shrink to ≤ 0.02% (0.001–0.005% for the base
parts). Other verified identities (at matching tessellation): `crank_enabled = false` gives
`gear`, `mount` and `cap` STLs byte-identical to `Previous Versions/magnet_gear.scad`;
`crank_style = "original"` handle/insert STLs are byte-identical to the first crank release.

### How to re-validate after edits

From the repository root:

```bash
cd tools
./run_checks.sh        # see ../tools/README.md for one-time Python venv setup
```

Latest run: `validate.py` and `validate_crank.py` clean; `sweep_base_features.py` 217 runs
(0 bad, 5 expected assertion stops); `sweep_crank.py` 250 runs (0 bad, 5 assertion stops);
`sweep_styles.py` 96 runs (0 bad, 15 assertion stops). `tools/_work/` and `tools/cache/` are
generated and can be deleted.

### Ideas and future work

* Print-test the three handle styles and the insert fit; the snap fit is nominal zero
  clearance on the cone surfaces (same as the Fusion model), so real prints may need
  `crank_snap_depth` or `crank_shaft_clearance` nudged.
* New handle styles follow the recipe above (`crank_<style>_*` parameters, a body module,
  assertions, docs). New inserts or crank mechanisms can reuse `gear_crank_hole_cut()` and the
  same assembly slots.
* New features get their own `/* [Features - <Name>] */` Customizer group, derived block,
  assertions and `part` options; keep `crank_enabled = false` / a fresh file copy equivalent
  to the base model.
* If more base-model changes are made, consider making `Previous Versions/magnet_gear_features.scad` include
  the base file instead of duplicating its code (currently it is a copy, kept in sync by hand).
