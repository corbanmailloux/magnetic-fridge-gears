# Previous Versions

Older generator snapshots kept so it is easy to go back to a simpler file:

* [`magnet_gear.scad`](magnet_gear.scad) — original base model (mount, cap, gear; 54 parameters, no crank or patterns).
* [`magnet_gear_features.scad`](magnet_gear_features.scad) — crank-only feature model (93 parameters: base + crank hole, handle styles, snap-in insert).
* [`magnet_gear.json`](magnet_gear.json) — Customizer preset saved from the base file.
* [`magnet_gear_features.json`](magnet_gear_features.json) — archived Customizer preset for the crank-only snapshot.

Note: the archived crank snapshot and its preset keep the historical
`crank_hole_radius` parameter name; the active generator renamed it to
`crank_hole_placement_radius`.

The current active file is [`../magnet_gear_generator.scad`](../magnet_gear_generator.scad)
(106 parameters: 49 exposed in the Customizer, 57 in a hidden section), a superset of both. It defaults to the simple base model
(`crank_enabled = false`, `gear_pattern = "none"`, `finger_hole_enabled = false`):

* With the defaults it reproduces the base model's output.
* `crank_enabled = true` with `gear_pattern = "none"` reproduces the crank-only version.

These files are archived snapshots; development happens in the active model. When the
generator evolves, keep the filename `magnet_gear_generator.scad` and copy the previous
version here, so documentation and scripts can keep using the same filename. The
validation scripts read the archived files from this folder. For documentation see
[`../docs/BASE_MODEL.md`](../docs/BASE_MODEL.md) and
[`../docs/FEATURES.md`](../docs/FEATURES.md).
