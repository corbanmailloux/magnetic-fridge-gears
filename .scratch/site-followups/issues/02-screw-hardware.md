# 02: Screw hardware in generator and assembly

**What to build:** The reference M3 pan-head screw (M3 × 16 mm) modeled as dummy hardware in the generator and rendered in the website assembly. It sits along the assembly axis: pan head seated in the mount's bottom screw-head pocket, shaft passing up through the center post clearance hole into the cap pilot hole. It is included as its own colored object in `part="assembly"` whenever hardware is shown, hidden when hardware is hidden, shown in the website Assembly view, and recognized by the 3MF naming helper as `screw (preview)`. Standard OpenSCAD compatibility is preserved; printable parts, print plate outputs, and existing defaults remain unchanged apart from the preview assembly gaining the screw object. Hidden screw-dimension parameters are documented.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Screw geometry is modeled in the generator with hidden parameters (head diameter and height, shaft diameter, length, pan-head profile) fitting the existing mount head pocket and cap pilot path; a design-rule assertion catches screw dimensions that cannot fit that pocket/hole path.
- [x] `part="assembly"` includes the screw as a separate colored object when `show_hardware = true` and excludes it when false; lazy-union 3MF export shows it as its own object; existing printable outputs (`mount`, `cap`, `gear`, `print_plate`, and feature parts) are unchanged.
- [x] The website Assembly view renders the screw when hardware is on, and the hardware toggle hint reflects bearing, magnets, and screw; the 3MF naming helper recognizes the screw preview color.
- [x] Docs describe the modeled screw, its hidden parameters, and the hardware object names; verification covers standard OpenSCAD rendering, manifoldness of the screw object, naming-helper mapping, and the site assembly hardware toggle.

## Comments

- **Completion (2026-12-23, branch `lane-02-screw-hardware`, commit `48ad379`):**
  Added the hidden dummy-hardware parameters `screw_head_diameter` (5.6), `screw_head_height`
  (2.0), `screw_head_crown_diameter` (4.4), `screw_head_crown_height` (1.2),
  `screw_shaft_diameter` (3.0), `screw_length` (16) and `screw_tip_chamfer` (0.4) under
  `/* [Hidden] */`, plus `_screw_profile()`/`_screw_dummy()`: a single revolved pan-head
  screw centered on the assembly axis, head bearing face seated at the mount bottom pocket
  ceiling (z = −1.0), head extending down to −3.0 inside the pocket, shaft running up
  through the post clearance hole into the cap pilot hole to z = 15.0. Added design-rule
  assertions that reject invalid screw dimensions: head diameter/height vs the mount
  pocket, shaft clearance of the post hole, shaft > cap pilot hole, crown radius/height
  and tip-chamfer validity, tip reaching the pilot hole, and tip staying at least 0.2 mm
  below the cap top. `part="assembly"` and `assembly()` now emit the screw as its own
  color([0.85, 0.85, 0.90]) = `#D8D8E5` top-level object under `show_hardware`.
  Updated `tools/name_3mf_parts.py` with `'#D8D8E5': 'screw (preview)'` (plus docstring,
  `tools/export_named_3mf.sh`, `tools/README.md`), updated the site toggle hint in
  `ControlsPanel.svelte` to “Dummy bearing, magnets, and screw in the assembly”, updated
  the `show_hardware` description fixture, added a `viewport-assembly` test for the screw
  object appearing/omitting with hardware on/off, and documented the screw, hidden
  parameters, assertions and hardware object names in `docs/BASE_MODEL.md`,
  `docs/PATTERNS.md`, `docs/FEATURES.md`, `docs/FINGER_HOLE.md`, root `README.md`,
  `Previous Versions/README.md` and `site/README.md`.
  Minimal validation update outside the lane's listed ownership: `tools/sweep_patterns.py`
  equivalence checks for `assembly` now pass `show_hardware=false` so printed-part
  geometry is still compared byte-for-byte after the preview assembly gained the screw.
- **Verification (from the worktree root):**
  - Native OpenSCAD 2026.12.02 standard render: `part="assembly"` STL with hardware on
    and `show_hardware=false` rendered with no warnings/errors; `--enable lazy-union`
    3MF export with `show_hardware=true` produced 6 objects (gear, mount, cap, bearing,
    magnets, screw) and `show_hardware=false` produced 3 objects (no screw).
  - Screw object manifoldness (parsed from the lazy-union assembly 3MF): 3,328 triangles,
    every undirected edge shared by exactly 2 oppositely oriented triangles, 0 degenerate
    triangles, volume 158.960 mm³, bounds z −3.0…15.0 and radius 2.8 mm; all assembly
    objects were edge-manifold/oriented.
  - Printable outputs: default `mount`, `cap`, `gear`, `print_plate`, `crank_handle`,
    `crank_insert`, `gear_body` and `print_plate_body` STLs are byte-identical to base
    commit `e9df3bb`; patterned `spiral` + `crank_enabled=true` `gear`, `gear_body`,
    `gear_pattern_1`, `gear_pattern_2`, `print_plate`, `print_plate_body`,
    `print_plate_pattern_1` and `print_plate_pattern_2` are also byte-identical; assembly
    with `show_hardware=false` is byte-identical to `e9df3bb`.
  - Assertions: 10 targeted invalid screw cases (head diameter/height too large, crown
    diameter/height invalid, shaft too large/small, length too short/long, tip chamfer
    too large) plus tip-chamfer ≥ length all failed with the expected assertions.
  - Naming helper: `tools/name_3mf_parts.py` renamed assembly hardware on output to 6
    objects including `screw (preview) [#D8D8E5]`, and off output to 3 objects;
    `tools/export_named_3mf.sh assembly ...` confirmed the same end-to-end.
  - Site: `make -C site verify` → 21 test files / 133 tests passed, svelte-check 0 errors
    and 0 warnings, production build succeeded. Added site test verifies the assembly
    render includes the screw preview object (`#d8d8e5`) when hardware is on and omits it
    when off. Headless Chrome smoke against `vite preview` returned HTTP 200, rendered
    the updated “Dummy bearing, magnets, and screw in the assembly” hint, the Show
    hardware toggle and a three.js canvas (only headless WebGL/CVDisplayLink stderr noise).
  - `python3 -m py_compile tools/name_3mf_parts.py tools/sweep_patterns.py` passed.
    Full `tools/sweep_patterns.py` was not run because `numpy`/`trimesh` are not installed
    in this environment.
- **Review:** `code-review` skill run inline (no sub-agent tool available): Standards and
  Spec axes both checked against `e9df3bb...HEAD`; one gap found (tip chamfer was not
  constrained against screw length) and fixed by adding
  `screw_tip_chamfer < screw_length - eps`; no remaining findings.
- **Follow-ups:** Re-run `tools/sweep_patterns.py` in an environment with `numpy` and
  `trimesh` to confirm the updated assembly equivalence checks against the base/crank
  snapshots (not run here due missing Python mesh packages).
