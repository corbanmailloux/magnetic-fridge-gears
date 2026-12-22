# Previous Versions

Older generator snapshots kept so it is easy to go back to a simpler file:

* `magnet_gear.scad` — original base model (mount, cap, gear; 54 parameters, no crank or patterns).
* `magnet_gear_features.scad` — crank-only feature model (93 parameters: base + crank hole, handle styles, snap-in insert).

The current active file is `../magnet_gear_patterns.scad` (98 parameters), which is a
superset of both: set `crank_enabled = false` and `gear_pattern = "none"` to reproduce
the base model's output, or just `gear_pattern = "none"` for the crank-only version.
Validation tools read the archived files from this folder.
