# 01: Raise default magnet bottom wall thickness to 0.4 mm

**What to build:** The generator's magnet pocket bottom wall thickness defaults to 0.4 mm instead of 0.2 mm, while remaining an exposed, configurable generator parameter and website control. The curated presets and documentation reflect the new default so applying a preset or using the site does not silently restore the old value. The SCAD model remains directly usable with standard OpenSCAD.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] `magnet_bottom_wall_thickness` defaults to `0.4` (still exposed in the Customizer and site advanced controls); the default mount geometry, magnet roof/vent placement and design-rule assertions remain valid.
- [x] Every curated preset uses `0.4` for `magnet_bottom_wall_thickness`, and the parsed generator metadata fixture/tests reflect the new default without changing other defaults.
- [x] Documentation that states the old 0.2 mm default, magnet roof height or magnet pause layer range is updated to the 0.4 mm values.
- [x] Verification passes: native OpenSCAD renders default outputs with the new geometry without warnings/assertion failures, and the site test/check/build suite passes.

## Comments

### Completion — 2026-12-23

Implemented in commit `4c71c0c` ("Raise default magnet bottom wall thickness to 0.4 mm (#01)").

Changes:
- `magnet_gear_generator.scad`: `magnet_bottom_wall_thickness` default changed from `0.2` to `0.4`; parameter remains exposed in the Customizer and site advanced controls.
- `site/presets.json`: all eight curated presets set `magnet_bottom_wall_thickness` to `"0.4"`.
- `magnet_gear_generator.json`: both saved active-generator parameter sets updated to `"0.4"`.
- `site/tests/generator-parameters.fixture.json`: parsed metadata default updated to `0.4` without changing any other parameter metadata.
- `docs/BASE_MODEL.md`: parameter default updated to `0.4`; magnet pocket roof height from the mount bottom updated from `2.9` to `3.1` mm (0.4 bottom wall + 2.0 magnet + 0.7 extra height); pause layer range updated from `2.2–2.8` to `2.4–3.0` mm; general pause note updated from `≈ 3.1` to `≈ 3.3` mm for 2.9 mm magnets.

Verification:
- `make -C site verify` → passed (25 test files, 145 tests; svelte-check 0 errors/0 warnings; Vite production build succeeded).
- Native OpenSCAD `2026.12.02` renders of default outputs (`assembly`, `assembly_section`, `assembly_exploded`, `mount`, `cap`, `gear`, `print_plate`) → all exited 0 with `Status: NoError`, no warnings or assertion failures.

Follow-ups: none.
