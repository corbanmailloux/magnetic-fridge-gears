# Mount and Center Post Variants

The generator can build any combination of two magnet-mount base designs and three
center-post designs. The defaults (`magnet_mount_style = "enclosed"`,
`center_post_style = "screwed"`) reproduce the original back-screwed model exactly;
all other choices are discrete opt-in variants that leave the gear, bearing, gear
cutaways and their locked clearances unchanged.

![Assembly cross-sections](images/magnet_gear_section.png)

## Magnet mount styles (`magnet_mount_style`)

| Value | Behavior |
| --- | --- |
| `"enclosed"` (default) | Existing paused-print pockets with a roof, raised strip and square vent window. Uses `magnet_extra_height`, `magnet_slot_width` and `magnet_vent_step`. |
| `"press_in"` | Open-top cylindrical magnet holes extending from the mount top face down to `magnet_bottom_wall_thickness` above the bottom, so magnets are pressed in after printing. Includes a radial vent/glue relief slot on the outer edge of each hole and a slight inner-edge retention roof over the magnet, inspired by the older alternate mount. |

The press-in hole uses the same pocket diameter (`nominal magnet diameter +
magnet_hole_diameter_offset`) and the same floor height as the enclosed pocket, so
switching base design keeps the magnets at the same height when `mount_thickness`
stays the same. To reproduce the slim old-style press-in base, set `mount_thickness`
to about magnet thickness + `magnet_bottom_wall_thickness` + clearance (for example
`mount_thickness = 4` with `magnet_size = "10x3"`, `center_post_style = "clip"`).

Press-in parameters:

| Parameter | Default | Meaning |
| --- | --- | --- |
| `press_in_vent_slots` | `true` | Add a radial vent/glue relief slot on the outer edge of each magnet hole (never toward the center/screw pocket). |
| `press_in_vent_slot_width` | `1.0` | Width of each outer vent slot. |
| `press_in_vent_slot_length` | `0.6` | Radial length of each outer vent slot beyond the magnet hole edge to the round hole center. |
| `press_in_vent_hole_diameter` | `1.0` | Diameter of the round vent hole at the outer end of each slot. |
| `press_in_retention_roof` | `true` | Add a slight inner-edge roof over each pressed-in magnet to retain it against upward pull. |
| `press_in_roof_overhang` | `1.1` | Radial overhang of the retention roof into the magnet hole. |
| `press_in_roof_clearance` | `0.4` | Gap left above the seated magnet; the roof thickness dynamically fills the rest of the remaining mount thickness. Minimum `0.2` mm so the magnet can slip into place. |
| `press_in_roof_tip_thickness` | `0.16` | Roof thickness at the free tip of the overhang. |

The retention roof thickness at the inner hole wall is derived dynamically:
`mount_thickness - magnet_bottom_wall_thickness - magnet_nominal_thickness -
press_in_roof_clearance`, so it fills most of the remaining depth and keeps the
magnet seated near the bottom of the hole. Assertions reject press-in holes that
are too shallow for the selected magnet, too-tight roof clearances (below
`0.2` mm), roof geometry that leaves less than the tip thickness, and invalid
vent/roof dimensions. The press-in hole requires at least 0.1 mm of top
wall between the hole and the bearing shoulder.

## Center post styles (`center_post_style`)

| Value | Cap | Screw | Behavior |
| --- | --- | --- | --- |
| `"screwed"` (default) | Yes | Yes | Existing toothed post with clearance hole and screw-head pocket; cap with drive recesses and pilot hole. |
| `"clip"` | No | No | Post split by a vertical slot into two flexible arms with two opposite snap barbs at ±X. The gear pushes over the barb lead-in and snaps past the catch ramp; no cap or screw is needed. Print plate, assembly, cross-section and exploded views omit the cap and screw. |
| `"solid"` | Yes | No | Existing toothed post and cap with the screw clearance hole, head pocket and cap pilot hole omitted; the cap can be glued onto the post teeth. The screw is omitted from the preview, exploded view and print plate. |

Clip post parameters (the first two are also in the site's main Mount group):

| Parameter | Default | Meaning |
| --- | --- | --- |
| `center_post_slot_width` | `1.5` | Width of the vertical slot that splits the clip post into two flexible arms. |
| `clip_barb_depth` | `0.7` | Radial protrusion of each snap barb beyond the post wall. Must leave the barb radius larger than the gear center hole radius so the gear is retained. |
| `clip_barb_angle` | `36` | Angular width of each barb around the post. |
| `clip_barb_catch_height` | `0.28` | Height of the steep underside catch ramp. |
| `clip_barb_lead_in_height` | `2.2` | Height of the tapered lead-in ramp from the barb peak to the post top. |
| `clip_gear_clearance` | `0.1` | Gap between the gear front face and the bottom of the clip barbs in the assembly. |

The clip barb peak radius is `bearing_id / 2 + clip_barb_depth`; the default is
4.675 mm against a 4.375 mm gear center hole radius, leaving a 0.3 mm snap
engagement per side. Assertions reject barbs that are too shallow to retain the gear,
slots that leave too little arm wall, and invalid geometry values. Requesting
`part = "cap"` with the clip post is rejected because no cap is used; the other parts
and preview outputs simply omit the cap and screw.

## Compatibility notes

* Gear geometry, bearing, gear cutaways and crank/finger-hole/pattern features are
  identical for all six mount/post combinations.
* `print_plate` and `print_plate_body` omit the cap for the clip post and adapt the
  layout and row-2 spacing accordingly. The browser print-plate 3MF transform accepts
  a cap-less plate when `center_post_style = "clip"` is selected.
* The clip post and solid post ignore the screw hardware parameters; their assertions
  are only enforced for the screwed post. The clip post also ignores the toothed-post
  parameters (`center_post_top_height`, drive teeth and cap parameters).
* Standalone files: `tools/sweep_mount_variants.py` checks all six combinations,
  parameter variations and invalid inputs.
