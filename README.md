# Magnetic Fridge Gears — OpenSCAD model

Parametric OpenSCAD conversion of the Fusion 360 project `Magnet Gear - Back Screwed.f3z`.
It generates the three printed parts (mount base, cap, spur gear) and an assembly view,
and reproduces the exported STEP geometry:

| File | What it is |
| --- | --- |
| `magnet_gear_patterns.scad` | **Active superset model** (98 parameters): base mount/cap/gear + **Crank** feature (crank hole, handle styles, snap-in insert) + **Pattern** feature (inlaid multi-color front-face patterns: spiral, radioactive, eccentric circles, pinwheel, sunburst, rosette, cog). With `gear_pattern = "none"` and `crank_enabled = false` it reproduces the base model; with just `gear_pattern = "none"` it reproduces the crank-only version. Documented in `PATTERNS.md` and `FEATURES.md`. |
| `Previous Versions/magnet_gear_features.scad` | Earlier crank-only model (93 parameters: 54 base + 39 crank). Archived; superseded by `magnet_gear_patterns.scad`. Documented in `FEATURES.md`. |
| `Previous Versions/magnet_gear.scad` | Original base parametric model (mount, cap, gear; 54 parameters). Archived simple version. |
| `FEATURES.md` | Documentation of the feature copy: crank mechanics, handle styles, parameters, invariants, project status and handoff notes. |
| `PATTERNS.md` | Documentation of the pattern feature copy: pattern designs, parameters, multi-color export workflow, print orientation, validation and handoff notes. |
| `tools/` | Validation kit (`tools/run_checks.sh`): compares renders against the STEP exports and runs the parameter sweeps. See `tools/README.md`. |
| `reference/` | Archived original inputs, read-only: Fusion 360 exports (`*.step`, `Magnet Gear - Back Screwed.f3z`), `Fusion360 Parameter List.csv`, and the saved Customizer preset `magnet_gear.json`. Used by `tools/` for validation. |
| `magnet_gear_section.png` | Cross-sections of the base model (generated from the rendered STLs). |
| `magnet_gear_crank_section.png`, `magnet_gear_crank_styles.png` | Sections of the crank assembly and the three handle styles. |
| `magnet_gear_patterns.png` | Top-view preview of the gear face pattern options. |
| `README.md` | This document: base model reference. |

All original Fusion 360 exports (`*.step`, `*.f3z`, parameter CSV) and the Customizer
preset `magnet_gear.json` (saved from the base file in the OpenSCAD GUI) are archived untouched
in `reference/`; `tools/` only reads them.

![Assembly cross-sections](magnet_gear_section.png)

---

## Quick start

Open `magnet_gear_patterns.scad` in OpenSCAD (2021.01 or newer recommended; the Manifold backend
renders the full set in well under a second). It is the full-featured superset of the
older files; set `gear_pattern = "none"` and `crank_enabled = false` for the simple base
behavior, or open `Previous Versions/magnet_gear.scad` directly. Pick `part` in the
**Customizer**:

| `part` | Output |
| --- | --- |
| `"assembly"` (default) | Assembled view like `Magnet Gear - Combined.step` (gear + mount + cap + optional dummy bearing/magnets). For viewing only. |
| `"mount"` | Mount base, bottom on z = 0, post pointing up (print orientation). |
| `"cap"` | Cap in its natural orientation (bore side on z = 0, matching `Mount - Cap.step` shifted to the origin). |
| `"gear"` | Spur gear, back face on z = 0 (print orientation). |
| `"print_plate"` | All three parts laid out on z = 0, ready to slice: mount upright, cap flipped top-down, gear back-down. Footprint 144 × 85 mm. |

Command line examples:

```bash
openscad -D 'part="gear"'        -o gear.stl        magnet_gear_patterns.scad
openscad -D 'part="mount"'       -o mount.stl       magnet_gear_patterns.scad
openscad -D 'part="cap"'         -o cap.stl         magnet_gear_patterns.scad
openscad -D 'part="print_plate"' -o print_plate.stl magnet_gear_patterns.scad
openscad -D 'part="gear"' -D 'gear_teeth=20' -o gear_20t.stl magnet_gear_patterns.scad
# original 3-part model without crank hole/patterns:
openscad -D 'part="gear"' -o gear.stl "Previous Versions/magnet_gear.scad"
```

All dimensions are in millimetres and degrees.

### Separate parts in a slicer (multi-color / cap in a different color)

With OpenSCAD's experimental **`lazy-union`** feature enabled in the GUI
(**Preferences → Features → `lazy-union`**, then re-render with F6), **File → Export →
Export as 3MF** for `part="print_plate"` or `part="assembly"` emits each component as a
separate 3MF object/part: gear, mount, cap (and crank handle/insert when enabled; pattern
layers are split out in `magnet_gear_patterns.scad`). Import into the slicer as one object
with multiple parts and assign a filament per part — e.g. a different color for the cap.
On the command line the equivalent flag is `--enable lazy-union`. This is an experimental
OpenSCAD feature, so the files keep one component per top-level statement; without
lazy-union the same statements are implicitly unioned into the same single solid and all
STL outputs are unchanged. `PATTERNS.md` documents the GUI workflow, object order and
caveats, and the `tools/` multi-part 3MF scripts provide a stable named-object alternative.

---

## How the assembly works

```
                 cap  (pressed over the post teeth, screw bites into its pilot hole)
                  |
   gear  =========|=========   front face
     |  back cutaways:        \
     |   - back pocket         |  mount top face sits 1.0 mm above the gear back
     |   - bearing pocket      |  bearing (OD 21.9 / ID 7.95 / 7 thick)
     |   - upper recess        |  sits on the mount shoulder
     |   - center hole        /
   ================|===========  back face
                  |
               mount  (magnets embedded during a paused print)
                  |
             M3 screw from the bottom (head pocket in the mount)
```

In assembly coordinates (gear back face at `z = 0`):

| Feature | z range | Notes |
| --- | --- | --- |
| Gear | 0 … 10 | front face at `gear_thickness` |
| Mount top face | 1.0 | `= gear_mount_overlap`; mount body occupies −4.5 … 1.0 |
| Mount post / drive teeth | 1.0 … 11.2 / 11.2 … 12.7 | post top `= gear_thickness + center_post_top_height` |
| Bearing (dummy) | 1.6 … 8.6 | shoulder `= gear_mount_overlap + center_post_standoff`; height `= bearing_thickness` |
| Cap | 10.45 … 16.45 | bottom `= gear_thickness + cap_bottom_to_gear_face`; height `= cap_height` |

### Mating surfaces and clearances (defaults)

| Interface | Parameter(s) | Default |
| --- | --- | --- |
| Gear back pocket ↔ mount flange | `gear_to_mount_clearance` (radial) / `gear_back_to_mount_face` (axial) | 0.5 / 0.7 |
| Gear skirt wraps over mount flange | `gear_mount_overlap` | 1.0 |
| Gear bearing pocket ↔ bearing OD | `gear_bearing_press_fit` (radial) | 0.08 |
| Mount post OD ↔ bearing ID | post OD `= bearing_id` | 7.95 |
| Bearing shoulder | `center_post_standoff` (height) / `bearing_wall_thickness` (radial width) | 0.6 / 1.5 |
| Gear top center hole ↔ post OD | `gear_center_hole_to_center_post_edge` (radial) | 0.4 |
| Cap bottom ↔ gear front face | `cap_bottom_to_gear_face` | 0.45 |
| Cap bore ↔ post OD | `cap_post_clearance` (radial) | 0.1 |
| Cap recesses ↔ post drive teeth | zero clearance at the tooth base; the 7° tooth taper gives a wedge fit | – |
| Post screw hole ↔ cap pilot hole | `center_post_screw_hole_diameter` / `cap_screw_hole_diameter` | 3.9 / 2.7 |

The gear's back cutaways (must match the mount and bearing exactly):

| Cutaway (gear local z) | Radius | z range | Formula |
| --- | --- | --- | --- |
| Back pocket (mount flange) | 18.0 | 0 … 1.7 | `mount_diameter/2 + gear_to_mount_clearance`; depth `gear_mount_overlap + gear_back_to_mount_face` |
| Bearing pocket | 11.03 | 1.7 … 8.6 | `bearing_od/2 + gear_bearing_press_fit`; top `gear_mount_overlap + center_post_standoff + bearing_thickness` |
| Upper relief recess | 9.53 | 8.6 … 9.2 | bearing pocket radius `− bearing_wall_thickness`; height `center_post_standoff` |
| Center hole (through front face) | 4.375 | 9.2 … 10 | `bearing_id/2 + gear_center_hole_to_center_post_edge` |

The top-side recesses above the bearing pocket come from Fusion's `Gear Cutting Body` and are
kept for an exact match; in the final "back screwed" design the cap does not enter them.

---

## Parameters

Every parameter below appears in the OpenSCAD Customizer. “Fusion name” is the matching name
in `Fusion360 Parameter List.csv` (or the sketch dimension where the Fusion file hard-coded it).

### Part / quality

| Parameter | Default | Meaning |
| --- | --- | --- |
| `part` | `"assembly"` | `assembly`, `mount`, `cap`, `gear` or `print_plate`. |
| `show_hardware` | `true` | Assembly view only: shows a dummy bearing and magnets in place. |
| `print_plate_spacing` | `4` | Gap between parts on the print plate. |
| `curve_segments` | `96` | Facets per full circle. 96 gives ≈ 0.02 mm chord error on the largest diameter; use 128–256 for very smooth STLs. |

### Mount — Base (`mount_base()`)

| Parameter | Default | Fusion name | Meaning |
| --- | --- | --- | --- |
| `mount_diameter` | 35 | `mount_diameter` | Outer diameter of the base disc. |
| `mount_thickness` | 5.5 | `enclosed_mount_thickness` | Total base height, top face to bottom. (The CSV's `mount_thickness = 4` belongs to the older exposed-magnet variant and is not used.) |
| `mount_bottom_chamfer` | 0.6 | sketch chamfer | 45° chamfer on the outer bottom edge. |
| `mount_top_chamfer` | 1.077 | sketch chamfer | 45° chamfer on the outer top edge (it clears the gear skirt as it rotates). |
| `num_magnets` | 3 | `num_magnets` | Number of embedded magnets, evenly spaced. |
| `magnet_diameter` | 10.1 | `magnet_diameter` | Magnet and pocket diameter. |
| `magnet_thickness` | 2.0 | `magnet_thickness` | Magnet thickness (use 2.9 for 10×3 magnets). |
| `magnet_extra_height` | 0.7 | `tol_enclosed_magnet_height` | Pocket height above the magnet before the roof starts (room to bridge over the magnet). |
| `magnet_bottom_wall_thickness` | 0.2 | `magnet_bottom_wall_thickness` | Material between the magnet pocket bottom and the bottom of the mount. |
| `magnet_center_radius` | 10.7375 | sketch dim | Radius at which the magnet centres sit. |
| `magnet_start_angle` | 90 | sketch | Angle of the first magnet centre (the other magnets follow at `360/num_magnets`). |
| `magnet_slot_width` | 3.1939 | sketch dim (`= magnet_diameter/√10`) | Width of the raised strip and of the square vent window over each magnet. |
| `magnet_vent_step` | 0.4 | sketch dims (three 0.4 dims) | Height of each of the two vent steps above the pocket roof. Set to 0 for plain pockets. |

Magnet pocket geometry (from the bottom up, mount-local z): bottom wall → cylindrical pocket
`magnet_thickness + magnet_extra_height` tall → a radial strip (circle clipped to
`magnet_slot_width`, `magnet_vent_step` tall) → a central square window of side
`magnet_slot_width`, one more `magnet_vent_step` tall → solid roof.

### Mount — Center Post

| Parameter | Default | Fusion name | Meaning |
| --- | --- | --- | --- |
| `center_post_standoff` | 0.6 | `center_post_standoff` | Height of the bearing shoulder above the mount top face. |
| `bearing_wall_thickness` | 1.5 | `bearing_wall_thickness` | Radial width of the bearing shoulder; also the radial wall left around the gear's upper recess. |
| `center_post_top_height` | 1.2 | `center_post_top_height` | How far the post top rises above the gear front face. |
| `center_post_screw_hole_diameter` | 3.9 | `center_post_screw_hole_diameter` | Clearance hole through the entire post. Must be ≤ `bearing_id − 0.6`. |
| `center_post_screw_head_diameter` | 7.2 | `center_post_screw_hole_shoulder_diameter` | Screw head pocket diameter (fits an M3 pan head / washer). |
| `center_post_screw_head_depth` | 3.5 | sketch dim | Screw head pocket depth, measured from the bottom of the mount. |
| `center_post_screw_head_taper_height` | 0.6 | sketch chamfer | Height of the conical funnel from the head pocket down to the screw hole (0 for a flat floor). |
| `center_post_teeth` | 4 | pattern count | Number of drive teeth on the post top and matching recesses in the cap. |
| `center_post_teeth_gap_angle` | 40 | sketch 40° | Angular gap between adjacent teeth; tooth width = `360/teeth − gap`. |
| `center_post_teeth_height` | 1.5 | extrude depth | Tooth height above the post top = depth of the cap recesses. |
| `center_post_teeth_taper` | 7 | taper −7° | Draft angle on every tooth face (outer cone, inner cone and both side planes lean inward). |
| `center_post_teeth_rotation` | 45 | sketch | Angle of the first tooth centre. |

### Bearing

| Parameter | Default | Fusion name | Meaning |
| --- | --- | --- | --- |
| `bearing_od` | 21.9 | `bearing_od` | Outer diameter; the gear bearing pocket is sized from this. |
| `bearing_id` | 7.95 | `bearing_id` | Inner diameter; also sets the post outer diameter. |
| `bearing_thickness` | 7.0 | `bearing_thickness` | Bearing height between the mount shoulder and the gear pocket ceiling. |

These defaults match the dummy bearing in `Magnet Gear - Combined plus bearing and magnet.step`
(21.9 × 7.95 × 7.0 — a 608-size bearing measured for the printed fit).

### Gear

| Parameter | Default | Fusion name | Meaning |
| --- | --- | --- | --- |
| `gear_teeth` | 15 | `z=15` | Number of teeth. |
| `gear_module` | 5 | `m= 5.00 mm` | Module (mm). Keep equal across gears that should mesh. |
| `gear_pressure_angle` | 20 | `PA=20.0` | Pressure angle (deg). |
| `gear_addendum` | 1.0 | – | Addendum in modules: tip radius = pitch radius + `gear_addendum · module`. |
| `gear_dedendum` | 1.25 | – | Dedendum in modules: root radius = pitch radius − `gear_dedendum · module`. |
| `gear_thickness` | 10 | `gear_thickness` | Gear thickness, back face to front face. |
| `gear_tip_chamfer` | 1.5 | `gear_tip_chamfer` | 45° chamfer on the tooth tips at the front and back faces (0 disables it). |
| `gear_flank_steps` | 14 | – | Polyline segments along each involute flank (mesh resolution of the tooth curve). |
| `gear_mount_overlap` | 1.0 | `gear_mount_overlap` | How far the mount top face sits above the gear back face (skirt overlap). |
| `gear_to_mount_clearance` | 0.5 | `tol_gear_to_mount` | Radial gap between the gear back pocket and the mount edge. |
| `gear_back_to_mount_face` | 0.7 | `tol_mount_face_to_gear_face` | Axial gap between the gear pocket ceiling and the mount top face. |
| `gear_bearing_press_fit` | 0.08 | `tol_bearing_press_fit` | Radial clearance of the bearing pocket. |
| `gear_center_hole_to_center_post_edge` | 0.4 | `tol_post_to_gear` | Radial gap between the gear's top center hole and the center post. |

The tooth profile is a true involute with zero profile shift (tooth thickness at the pitch
circle = half the circular pitch), no undercut shortcuts: from the root circle a radial step
rises to the base circle when the base circle is larger than the root circle (as in the
original 15-tooth gear), then the involute runs to the tip circle, the tip land closes the
tooth. Tooth 0 is centred on +X, like the exported STEP. The tip chamfer trims the extruded
profile with a 45° cone on a revolved blank, so the chamfer follows the involute flanks
exactly as in Fusion.

### Cap

| Parameter | Default | Fusion name | Meaning |
| --- | --- | --- | --- |
| `cap_height` | 6.0 | `cap_height` | Cap thickness, bottom face to top face. |
| `cap_outer_diameter` | 16.0 | `post_cap_outer_diameter` | Cap outer diameter. |
| `cap_bottom_to_gear_face` | 0.45 | (measured; CSV `tol_cap_to_gear` is marked unused) | Gap between the cap bottom face and the gear front face. |
| `cap_outer_chamfer` | 0.814 | sketch chamfer | 45° chamfer on the outer top and bottom edges. |
| `cap_screw_hole_diameter` | 2.7 | `cap_screw_hole` | Pilot hole the screw cuts its thread into; must be smaller than `center_post_screw_hole_diameter`. |
| `cap_screw_hole_roof` | 1.5 | extrude 1.5 | Material left above the pilot hole. |
| `cap_post_clearance` | 0.1 | sketch 0.1 dims | Radial clearance between the cap bore and the center post. |
| `cap_bore_chamfer` | 0.14 | sketch chamfer | 45° chamfer at the bore opening on the cap bottom. |
| `cap_tooth_chamfer` | 0.069 | sketch chamfer | 45° chamfer on the outer opening edge of each drive recess. Automatically limited to `cap_post_clearance − 0.01` so it stays inside the bore wall. |

Cap-local z (bottom face = 0): bore radius `bearing_id/2 + cap_post_clearance` up to
`cap_bore_depth = center_post_top_height − cap_bottom_to_gear_face` (= 0.75, i.e. the post top).
The drive recesses continue from there for `center_post_teeth_height`; the pilot hole runs
from the bore ceiling up to `cap_height − cap_screw_hole_roof` (depth 3.75).

---

## Design-rule checks

`assert` statements at the top of the file stop generation with an explanatory message
instead of producing invalid geometry. They check, among others:

* `center_post_screw_hole_diameter ≤ bearing_id − 0.6` (post wall thickness).
* Screw head pocket + funnel fit inside the mount; head diameter ≥ hole diameter.
* Magnet pockets stay inside the outer wall, outside the bearing shoulder, do not overlap
  each other, and their roofs/vent steps stay below the mount top face.
* Drive teeth: positive width and gap; tapered teeth do not vanish at the top; the cap
  recess inner radius equals the screw-hole radius and stays inside the post radius.
* Cap fits: positive overlap on the post, bore leaves an outer wall, pilot hole smaller than
  the post hole and inside the recess inner radius, chamfers fit the height.
* Gear: tooth count ≥ 6, tip chamfer fits the thickness and stays above the root circle,
  back pocket stays inside the root circle, pockets are nested with positive heights, the
  thickness covers the whole pocket stack (`gear_mount_overlap + center_post_standoff +
  bearing_thickness + center_post_standoff + 0.2`), and the center hole stays inside the
  cap footprint.

Typical adjustments if an assertion fires:

* Smaller gear teeth (e.g. 8–9 teeth at module 5): the back pocket is wider than the root
  circle — reduce `mount_diameter` / `gear_to_mount_clearance`, or use a smaller module.
* Thicker magnets (10×3): set `magnet_thickness = 2.9` (pocket roof and vent steps still fit
  the 5.5 mm base).
* More magnets: with 10.1 mm magnets on a 35 mm base, 6 is the maximum; 7+ needs a larger
  `mount_diameter` and matching `magnet_center_radius`.
* Changing `center_post_teeth` or `center_post_teeth_gap_angle`: mount and cap share these
  parameters, so they always stay compatible.

---

## Printing notes

* **Print plate**: `part="print_plate"` already has the parts in their intended orientations.
  None of them needs supports: the gear bridges across its pockets (largest span ≈ 7 mm, the
  back pocket ceiling), the mount bridges over the magnets, and the cap is flipped flat-top
  down so every cavity opens upward.
* **Mount (magnets embedded)**: with the default 2 mm magnets the pocket roof starts at
  2.9 mm (0.2 bottom wall + 2.0 magnet + 0.7 extra height) — pause the print once the layer
  height reaches 2.2–2.8 mm, drop the magnets in, and resume. In general pause at
  `magnet_bottom_wall_thickness + magnet_thickness` (≈ 3.1 mm for 2.9 mm magnets).
* **Hardware** (from the Fusion assembly): a 608-size bearing (21.9 × 7.95 × 7.0 mm model),
  three 10 × 2 mm magnets, and an M3 pan-head screw (the reference part is
  `M3x0.5 × 16 mm`). The screw passes through the mount's Ø3.9 hole and cuts its thread
  into the cap's Ø2.7 pilot hole; the head is captured in the Ø7.2 pocket from below.
* **Tolerances**: all clearances are parameters; if your printer runs tight or loose, adjust
  `gear_bearing_press_fit`, `cap_post_clearance`, `gear_to_mount_clearance`,
  `gear_center_hole_to_center_post_edge` and `gear_back_to_mount_face` rather than scaling
  the model.

---

## Validation against the STEP exports

The model was checked against the individual STEP exports (the mount and cap were shifted
by the +1.0 mm assembly offset seen in `Magnet Gear - Combined.step`):

| Part | OpenSCAD volume | STEP volume | Difference | Watertight | Surface area (ours / STEP) |
| --- | --- | --- | --- | --- | --- |
| Gear | 37 920.08 mm³ | 37 920.10 mm³ | −0.0001% | yes | 13 916.97 / 13 920.49 mm² |
| Mount | 4 770.51 mm³ | 4 773.91 mm³ | −0.071% | yes | 3 705.65 / 3 707.52 mm² |
| Cap | 1 081.13 mm³ | 1 081.90 mm³ | −0.071% | yes | 757.44 / 757.78 mm² |

The small remaining volume deficit is the inscribed-polygon approximation of circles at the
default `curve_segments = 96`; regenerating with `curve_segments = 360` gives
−0.001%, −0.005% and −0.005% respectively, so the geometry converges to the STEP solids.

Cross-section checks (horizontal slices and vertical/radial slices at many angles and
offsets) were compared against the STEP geometry; symmetric-difference areas stay at the
level of the mesh chord error, e.g. at the defaults:

* gear: max 2.4 mm² on a 3 230 mm² slice (0.07%), vertical slices 0.25 mm² on 496 mm²;
* mount: max 0.75 mm² on 681 mm², vertical slices 0.18 mm² on 204 mm²;
* cap: max 0.14 mm² on 145 mm², radial slices 0.05 mm² on 75 mm².

Other checks that were performed:

* The 15-tooth profile matches the theoretical involute to < 0.0001 mm at sampled points,
  including the radial step to the base circle (r = 35.2385) and the tip land (r = 42.5).
* Constant sweeps: gear teeth 10–60 (all watertight/manifold), pressure angles 14.5–25°,
  modules 3–8, thicknesses, chamfer settings, 1–6 magnets, magnet diameters 8–10.1 mm,
  drive teeth 2–8 with many gap angles, tapers 0–14°, cap clearances and chamfer settings,
  and `curve_segments` 24–180. All produce watertight, non-manifold-free meshes (or trip a
  deliberate assertion).
* The assembly placement equals `Magnet Gear - Combined.step`: gear z 0…10, mount
  −4.5…12.7, cap 10.45…16.45.

---

## Notes on the conversion

* **Naming**: the key parameters keep the CSV names where one exists (`num_magnets`,
  `magnet_diameter`, `magnet_thickness`, `magnet_bottom_wall_thickness`, `bearing_*`,
  `gear_teeth`, `gear_thickness`, `gear_tip_chamfer`, `cap_height`, `cap_outer_diameter`,
  `cap_screw_hole_diameter`, `center_post_screw_hole_diameter`, `center_post_standoff`, …).
  Fusion names that were misleading were renamed: `post_cap_outer_diameter` →
  `cap_outer_diameter`, `center_post_screw_hole_shoulder_diameter` →
  `center_post_screw_head_diameter`, `tol_enclosed_magnet_height` → `magnet_extra_height`,
  `tol_gear_to_mount` → `gear_to_mount_clearance`, `tol_mount_face_to_gear_face` →
  `gear_back_to_mount_face`, `tol_bearing_press_fit` → `gear_bearing_press_fit`,
  `tol_post_to_gear` → `gear_center_hole_to_center_post_edge`, `cap_screw_hole` →
  `cap_screw_hole_diameter`.
* **Fusion values that were hard-coded** in sketches/extrudes became parameters with the
  measured defaults: `center_post_screw_head_depth` (3.5), `center_post_screw_head_taper_height`
  (0.6), `center_post_teeth*` (4 teeth, 40° gaps, 1.5 high, 7° taper, 45° rotation),
  `magnet_center_radius` (10.7375), `magnet_start_angle` (90°), `magnet_slot_width`
  (3.1939 = 10.1/√10), `magnet_vent_step` (0.4), `mount_top_chamfer` (1.077),
  `mount_bottom_chamfer` (0.6), `cap_bottom_to_gear_face` (0.45), `cap_outer_chamfer`
  (0.814), `cap_screw_hole_roof` (1.5), `cap_post_clearance` (0.1), `cap_bore_chamfer`
  (0.14), `cap_tooth_chamfer` (0.069), `gear_flank_steps` (14) and `curve_segments` (96).
* **CSV parameters not used by the final three parts**: `mount_thickness` (4 mm, older
  non-enclosed mount), `center_post_slot_width`, `tol_post_clip_to_gear_top`,
  `tol_cap_to_gear` (marked unused; its role is taken by `cap_bottom_to_gear_face`),
  `tol_post_cap_to_post` (0.4; the final cap uses a 0.1 radial clearance —
  `cap_post_clearance`), `cap_slot_width`, `cap_slot_depth`, and all `crank_*` parameters
  (they belong to other gear variants in the Fusion file).
* **Drive teeth**: the post teeth and cap recesses share the same angular width (50° at the
  default) and radii (screw-hole radius to post radius) at the tooth base, exactly like the
  Fusion solids. The 7° taper narrows the post teeth upward, so the cap slides on and locks
  with line contact at the base; the small 0.069 mm chamfer on the recess opening helps
  lead-in.
* **Tessellation details**: to keep OpenSCAD booleans robust, the revolved tip-chamfer
  trimmer and the revolved drive-tooth/recess rings are twisted by half a facet so their
  facet vertices never coincide with tooth vertices or sector planes. The chamfer trimmer's
  outer diameter is a hair larger than the tip circle (by less than 0.025 mm) for the same
  reason; the 45° chamfer planes themselves pass exactly through the nominal chamfer points.
