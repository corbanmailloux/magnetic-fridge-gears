# 02: Add magnet size presets, custom dimensions, and hole diameter offset

**What to build:** Magnet dimensions support common size presets (`10x2`, `10x3`, `8x2`, `8x3`) plus a `custom` option in both the SCAD generator and the website. A new `magnet_hole_diameter_offset` clearance parameter adjusts the printed pocket diameter relative to the nominal magnet diameter so different printers can be dialed in. In the website, the magnet diameter and thickness controls are only shown when the magnet size is `custom`. Defaults preserve the existing 10×2 magnet pocket geometry (10.1 mm pocket diameter with the 0.1 mm offset), apart from ticket 01's bottom wall change.

**Blocked by:** 01 (shares generator, preset and documentation updates)

**Status:** done

- [x] The generator exposes `magnet_size` with enum choices `10x2`, `10x3`, `8x2`, `8x3`, `custom`, defaulting to `10x2`; named presets derive nominal magnet diameter/thickness from the choice, while `custom` uses the exposed `magnet_diameter` and `magnet_thickness` parameters (defaults 10 mm diameter and 2 mm thickness).
- [x] The generator exposes `magnet_hole_diameter_offset` (default `0.1` mm); the actual magnet pocket diameter is nominal magnet diameter plus this offset, and the offset affects pocket geometry, assertions and dummy magnet clearance consistently.
- [x] The website exposes magnet size selection and the hole diameter offset with a slider/input range of −2 to +2 mm; magnet diameter and thickness appear only when size is `custom`. New parameters participate in URL state, presets and the site's generator metadata.
- [x] Curated presets, generator metadata fixtures, tests and documentation are updated for the new parameters and magnet size behavior; direct SCAD use and existing preset/direct geometry remain valid.
- [x] Verification covers direct OpenSCAD rendering for named presets, custom dimensions and positive/negative offsets (including design-rule failures for invalid pockets), plus the site test/check/build suite.

## Comments

### Completion — 2026-12-23

Implemented in commit `3ff0b7e` ("Add magnet size presets and hole diameter offset (#02)").

Changes:
- `magnet_gear_generator.scad`: exposed `magnet_size` (`10x2`, `10x3`, `8x2`, `8x3`, `custom`; default `10x2`), `magnet_diameter` (nominal default 10 mm), `magnet_thickness` (nominal default 2 mm) and `magnet_hole_diameter_offset` (default 0.1 mm). Named presets derive nominal diameter/thickness and `custom` uses `magnet_diameter`/`magnet_thickness`; the effective pocket diameter is nominal diameter + offset. Pocket geometry, assertions (including adjacent-pocket overlap, shoulder/outer wall, slot width and a positive pocket-diameter rule) and dummy magnet clearance/height all use the derived nominal/pocket values, preserving the previous 10.1 mm pocket geometry and byte-identical default mount/assembly/print_plate renders.
- `site/src/lib/parameters/overlay.ts`, `controls.ts`: added a Magnets main group with magnet size selector, ±2 mm hole-diameter offset slider (step 0.05), and custom diameter/thickness sliders shown only when `magnet_size = custom`. Magnet diameter/thickness moved out of Advanced; `magnet_bottom_wall_thickness` remains in Advanced. Option labels display sizes in mm.
- `site/presets.json`, `magnet_gear_generator.json`: all saved/curated sets include `magnet_size: "10x2"`, `magnet_hole_diameter_offset: "0.1"`, `magnet_diameter: "10"` and `magnet_thickness: "2"`.
- `site/tests/`: generator metadata fixture and parser, main/advanced control, preset and URL-state tests updated for the new parameters, conditional visibility, slider bounds, URL round-tripping and preset validation.
- `README.md`, `docs/BASE_MODEL.md`, `site/README.md`: documented magnet presets, custom dimensions, pocket offset, derived pocket geometry/assertions, parameter counts and updated pause/setup notes.

Verification:
- `make -C site verify` → passed (25 test files, 145 tests; svelte-check 0 errors/0 warnings; Vite production build succeeded).
- Native OpenSCAD `2026.12.02` direct renders (`part="mount"`) for named presets `10x2`, `10x3`, `8x2`, `8x3`, custom dimensions (`magnet_diameter=9.5`, `magnet_thickness=2.4`) and offsets `+0.4` / `-1` → all exited 0, produced watertight STLs and no warnings/assertions; corresponding assembly renders also exited 0 cleanly. Default mount/assembly/print_plate renders matched pre-change HEAD byte-for-byte.
- Native OpenSCAD invalid-pocket checks: custom diameter 1 mm with offset −2 mm tripped `magnet_pocket_diameter > 0`; preset `10x2` with offset +2 mm tripped the bearing-shoulder overlap assertion; both exited 1 with no STL.
- OpenSCAD direct preset load (`-p site/presets.json -P "Base" -D 'part="mount"'`) rendered cleanly.
- Code review: skill sub-agents were unavailable in this session, so Standards and Spec axes were reviewed inline; one documentation line-wrap cleanup was applied before final verification.

Follow-ups: `tools/sweep_patterns.py` and `tools/sweep_finger_hole.py` snapshot-equivalence checks compare active-generator defaults against `Previous Versions/` snapshots whose `magnet_bottom_wall_thickness` default is still 0.2 mm; they likely need an explicit 0.2 override (or updated snapshots) following issue 01 and were not part of this ticket's verification.
