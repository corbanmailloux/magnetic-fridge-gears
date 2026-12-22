# Previous Versions

Older generator snapshots kept so it is easy to go back to a simpler file:

* [`magnet_gear.scad`](magnet_gear.scad) — original base model (mount, cap, gear; 54 parameters, no crank or patterns).
* [`magnet_gear_features.scad`](magnet_gear_features.scad) — crank-only feature model (93 parameters: base + crank hole, handle styles, snap-in insert).

The current active file is [`../magnet_gear_patterns.scad`](../magnet_gear_patterns.scad)
(98 parameters), a superset of both:

* `crank_enabled = false` and `gear_pattern = "none"` reproduce the base model's output.
* `gear_pattern = "none"` reproduces the crank-only version.

These files are archived snapshots; development happens in the active model. The
validation scripts read the archived files from this folder. For documentation see
[`../docs/BASE_MODEL.md`](../docs/BASE_MODEL.md) and
[`../docs/FEATURES.md`](../docs/FEATURES.md).
