# Previous Versions

Older generator snapshots kept so it is easy to go back to a simpler file:

* [`magnet_gear.scad`](magnet_gear.scad) — original base model (mount, cap, gear; 54 parameters, no crank or patterns).
* [`magnet_gear_features.scad`](magnet_gear_features.scad) — crank-only feature model (93 parameters: base + crank hole, handle styles, snap-in insert).

The current active file is [`../magnet_gear_generator.scad`](../magnet_gear_generator.scad)
(98 parameters), a superset of both. It defaults to the simple base model
(`crank_enabled = false`, `gear_pattern = "none"`):

* With the defaults it reproduces the base model's output.
* `crank_enabled = true` with `gear_pattern = "none"` reproduces the crank-only version.

These files are archived snapshots; development happens in the active model. When the
generator evolves, keep the filename `magnet_gear_generator.scad` and copy the previous
version here, so documentation and scripts can keep using the same filename. The
validation scripts read the archived files from this folder. For documentation see
[`../docs/BASE_MODEL.md`](../docs/BASE_MODEL.md) and
[`../docs/FEATURES.md`](../docs/FEATURES.md).
