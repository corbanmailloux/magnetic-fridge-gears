# 02: Add magnet size presets, custom dimensions, and hole diameter offset

**What to build:** Magnet dimensions support common size presets (`10x2`, `10x3`, `8x2`, `8x3`) plus a `custom` option in both the SCAD generator and the website. A new `magnet_hole_diameter_offset` clearance parameter adjusts the printed pocket diameter relative to the nominal magnet diameter so different printers can be dialed in. In the website, the magnet diameter and thickness controls are only shown when the magnet size is `custom`. Defaults preserve the existing 10×2 magnet pocket geometry (10.1 mm pocket diameter with the 0.1 mm offset), apart from ticket 01's bottom wall change.

**Blocked by:** 01 (shares generator, preset and documentation updates)

**Status:** ready-for-agent

- [ ] The generator exposes `magnet_size` with enum choices `10x2`, `10x3`, `8x2`, `8x3`, `custom`, defaulting to `10x2`; named presets derive nominal magnet diameter/thickness from the choice, while `custom` uses the exposed `magnet_diameter` and `magnet_thickness` parameters (defaults 10 mm diameter and 2 mm thickness).
- [ ] The generator exposes `magnet_hole_diameter_offset` (default `0.1` mm); the actual magnet pocket diameter is nominal magnet diameter plus this offset, and the offset affects pocket geometry, assertions and dummy magnet clearance consistently.
- [ ] The website exposes magnet size selection and the hole diameter offset with a slider/input range of −2 to +2 mm; magnet diameter and thickness appear only when size is `custom`. New parameters participate in URL state, presets and the site's generator metadata.
- [ ] Curated presets, generator metadata fixtures, tests and documentation are updated for the new parameters and magnet size behavior; direct SCAD use and existing preset/direct geometry remain valid.
- [ ] Verification covers direct OpenSCAD rendering for named presets, custom dimensions and positive/negative offsets (including design-rule failures for invalid pockets), plus the site test/check/build suite.
