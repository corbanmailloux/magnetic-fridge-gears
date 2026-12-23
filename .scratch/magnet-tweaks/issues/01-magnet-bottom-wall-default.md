# 01: Raise default magnet bottom wall thickness to 0.4 mm

**What to build:** The generator's magnet pocket bottom wall thickness defaults to 0.4 mm instead of 0.2 mm, while remaining an exposed, configurable generator parameter and website control. The curated presets and documentation reflect the new default so applying a preset or using the site does not silently restore the old value. The SCAD model remains directly usable with standard OpenSCAD.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `magnet_bottom_wall_thickness` defaults to `0.4` (still exposed in the Customizer and site advanced controls); the default mount geometry, magnet roof/vent placement and design-rule assertions remain valid.
- [ ] Every curated preset uses `0.4` for `magnet_bottom_wall_thickness`, and the parsed generator metadata fixture/tests reflect the new default without changing other defaults.
- [ ] Documentation that states the old 0.2 mm default, magnet roof height or magnet pause layer range is updated to the 0.4 mm values.
- [ ] Verification passes: native OpenSCAD renders default outputs with the new geometry without warnings/assertion failures, and the site test/check/build suite passes.
