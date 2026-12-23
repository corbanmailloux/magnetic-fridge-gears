# 04: Exploded view

**What to build:** An exploded assembly view stacked along the vertical assembly axis to clarify assembly order: screw below the mount, mount (with magnets separated from their pockets), bearing, gear, cap, and crank parts aligned on their axes, with clear vertical gaps so each component is distinguishable. It is available as a standard OpenSCAD `part="assembly_exploded"` output and as an Exploded viewport tab in the site, rendered through the WASM worker with per-part preview colors; it respects the hardware toggle and all enabled features, frames the stack on reset, encodes `tab=exploded` in the URL, and follows dark/responsive/accessibility behavior.

**Blocked by:** 02 — Screw hardware in generator and assembly

**Status:** done

- [x] `part="assembly_exploded"` renders with standard OpenSCAD and lazy-union 3MF as separate colored objects; components are stacked in assembly order along the vertical axis with visible gaps and no overlapping geometry; includes screw/bearing/magnets when hardware is shown, crank parts when enabled, and reflects pattern/finger-hole features.
- [x] Existing part outputs and defaults remain unchanged; the known-parts list and unknown-part assertion include the new option; part offsets keep components aligned on the assembly axis with crank parts on the crank axis.
- [x] Site viewport adds an Exploded tab; selecting it renders the exploded model via WASM, updates URL state to `tab=exploded`, supports reload and back/forward, hardware toggle, reset view framing the full stack, keyboard/accessibility, dark theme, and phone layout; no console or runtime errors.
- [x] Docs (root README part/output tables, assembly/hardware docs, site docs) document the new part option and view; parser fixture, URL/view tests, and browser smoke verification cover the new tab and two-tier rendering.

## Comments

- **Completion (2026-12-23, branch `lane-04-exploded-view`, commit `3e383f2`):**
  Added `part="assembly_exploded"` to the generator's `[Part]` enum and unknown-part
  assertion, plus a hidden `exploded_gap = 12` layout parameter. Derived offsets shift
  each present component from its assembly position so the stack runs bottom-to-top as
  screw, magnets, mount, bearing, crank insert, gear (with pattern layers), cap and crank
  handle; each adjacent pair keeps the exact `exploded_gap` clearance, unused hardware or
  crank parts collapse out of the stack, and all components stay coaxial except the crank
  insert/handle on the crank axis (`crank_cx`, `crank_cy`). Top-level statements emit one
  colored object per component/pattern layer for lazy-union 3MF and standard OpenSCAD
  rendering. Updated the `show_hardware` description and hidden-parameter counts in the
  docs (115 parameters: 50 exposed, 65 hidden).
  Added the **Exploded** viewport tab between Cross-section and Print plate (`tab=exploded`
  URL state, lazy-union `part="assembly_exploded"` rendered through the WASM worker with
  two-tier preview scheduling, shared hardware toggle, reset framing, near side-on
  `EXPLODED_VIEW_DIRECTION` so vertical gaps stay visible, keyboard tab navigation,
  dark/phone styling, and loading/error states). Updated docs in root `README.md`,
  `docs/BASE_MODEL.md`, `docs/FEATURES.md`, `docs/FINGER_HOLE.md`, `docs/PATTERNS.md` and
  `site/README.md`; added parser-fixture/URL/target/framing/renderer/two-tier tests.
- **Verification (from the worktree root unless noted):**
  - Native OpenSCAD 2026.12.02 standard render `part="assembly_exploded"`: manifold /
    `NoError` (9,918 vertices, 19,804 facets). Lazy-union 3MF object counts: defaults 6,
    `show_hardware=false` 3, crank on 8, hardware off + stubby crank 5, pattern +
    finger hole 7, crank hex + rosette + finger hole + hardware 10 (pattern layers share
    the gear's z interval). All 3MF object meshes had 0 non-manifold edges and every
    adjacent component pair was separated by 12.000 mm with no overlap.
  - Existing outputs unchanged: STLs for `mount`, `cap`, `gear`, `print_plate`,
    `assembly` and `assembly_section` rendered from `7685236` and the branch are
    byte-identical.
  - `make -C site verify` → 25 test files / 145 tests passed, `svelte-check` 0 errors and
    0 warnings, production build succeeded.
  - Headless Chromium smoke against `vite preview` (production build, Playwright): tabs
    listed Assembly / Cross-section / Exploded / Print plate; Exploded selection sets
    `tab=exploded`, renders and updates accessible labels/hint; hardware toggle, reset
    view, reload, back/forward, keyboard ArrowLeft/ArrowRight navigation, dark theme and
    390 × 844 phone layout (all four tabs within viewport, collapsed controls) passed with
    no console or page errors.
- **Review:** `code-review` skill run inline (no sub-agent tool available) against
  `7685236...HEAD`. Standards: no documented-standard violations or required smell fixes;
  new renderer/target/scheduler wiring follows the existing cross-section pattern and the
  new hidden parameter count is reflected in all docs. Spec: all acceptance criteria
  covered; no blocking gaps.
- **Follow-ups:** Python mesh-sweep helpers under `tools/` were not run because
  `numpy`/`trimesh` are not installed in this environment; browser smoke script and
  screenshots were ad-hoc verification artifacts outside the repo.
