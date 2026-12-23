# 03: Cross-section view

**What to build:** A vertical mid-plane cross-section view of the assembly, cutting through the assembly axis and removing one half so the interior is visible — embedded magnets, bearing, screw, center post, gear back cutaways, cap interface, and optional crank/pattern/finger-hole features. It is available as a standard OpenSCAD `part="assembly_section"` output and as a Cross-section viewport tab in the site (alongside Assembly and Print plate), rendered through the WASM worker with per-part preview colors and solid cut faces. The site tab respects the hardware toggle, frames the cut face on reset, encodes `tab=cross-section` in the URL, and follows existing dark/responsive/accessibility behavior.

**Blocked by:** 02 — Screw hardware in generator and assembly

**Status:** ready-for-agent

- [ ] `part="assembly_section"` renders with standard OpenSCAD and lazy-union 3MF as separate colored objects; the cut plane passes vertically through the assembly axis, leaves solid capped cut faces, and clearly exposes the embedded magnets and other hardware when hardware is shown.
- [ ] The section includes bearing, magnets, and screw per `show_hardware`, mount/post, gear/pattern/finger holes, cap, and crank parts when enabled; existing part outputs and defaults remain unchanged; the known-parts list and unknown-part assertion include the new option.
- [ ] Site viewport adds a Cross-section tab; selecting it renders the section via WASM, updates URL state to `tab=cross-section`, supports reload and back/forward, hardware toggle, reset view framing on the cut face, keyboard/accessibility, dark theme, and phone layout; no console or runtime errors.
- [ ] Docs (root README part/output tables and site docs) document the new part option and view; parser fixture, URL/view tests, and browser smoke verification cover the new tab and two-tier rendering.

## Comments

- **Completion (2026-12-23, branch `lane-03-cross-section`, commits `cefbbc2`, `38844b7`):**
  Added `part="assembly_section"` to the generator's `[Part]` enum and unknown-part
  assertion. The new `_section_cut()` module intersects each assembly component with the
  large keep-half box `x <= 0`, so the cut plane `x = 0` passes vertically through the
  assembly axis (and the first magnet at the default `magnet_start_angle = 90`) with solid
  capped cut faces. Top-level statements emit separate colored objects for the gear
  (body + pattern layers, using the existing preview colors), mount, cap, crank handle,
  crank insert, and—per `show_hardware`—bearing, magnets and screw, preserving lazy-union
  3MF splitting and standard OpenSCAD rendering. Updated the `show_hardware` description
  and the known-parts list in the site's `PartName` type, parser fixture/test and docs.
  Added the **Cross-section** viewport tab between Assembly and Print plate: URL state
  `tab=cross-section`, lazy-union `part="assembly_section"` rendering through the WASM
  worker with two-tier preview scheduling, hardware toggle behavior, cancel-on-tab-switch,
  error/loading states, keyboard tab navigation and accessibility labels, dark theme,
  responsive/phone behavior, and reset framing from the +X side of the cut face
  (`CROSS_SECTION_VIEW_DIRECTION` + per-tab `frameBounds` view direction). Print plate
  keeps its hardware notice, and the shared preview-scheduler plumbing keeps the tab
  wiring extensible for ticket 04. Docs updated in root `README.md`,
  `docs/BASE_MODEL.md`, `docs/FEATURES.md`, `docs/FINGER_HOLE.md`, `docs/PATTERNS.md` and
  `site/README.md`; added parser/URL/render-target/framing/rendering/two-tier tests.
- **Verification (from the worktree root unless noted):**
  - Native OpenSCAD 2026.12.02 standard render `part="assembly_section"`:
    manifold/NoError, default hardware on (6 objects in lazy-union 3MF: gear, mount, cap,
    bearing, magnets, screw); `show_hardware=false` (3 objects, manifold); crank on (8
    objects); `gear_pattern="rosette"` (8 objects); `finger_hole_enabled=true` (6
    objects); crank + rosette + finger + hardware (10 objects, manifold). Every tested
    lazy-union 3MF had the expected colored objects and all vertices had `x <= 0` with
    cut-face vertices at `x = 0`; the magnets object spans `x = -14.298..0`,
    `z = -4.3..-2.3`.
  - Existing outputs unchanged: `part="assembly"`, `"mount"`, `"cap"`, `"gear"` and
    `"print_plate"` STLs rendered from `d0a8f5c` and the branch are byte-identical.
  - `make -C site verify` → 23 test files / 140 tests passed, `svelte-check` 0 errors
    and 0 warnings, production build succeeded.
  - Headless Chromium smoke against `vite preview` (production build, Playwright
    `playwright-core`): tab order Assembly / Cross-section / Print plate; selecting the
    tab sets `tab=cross-section` and requests lazy-union 3MF `part="assembly_section"`;
    changing `gear_teeth` triggers reduced (`curve_segments=32`) then full section
    renders; toggling hardware off requests `show_hardware: false`; Reset view works;
    Print plate ↔ Cross-section back/forward navigation, reload preserving tab and
    parameters, ArrowRight/ArrowLeft keyboard navigation, print-plate hardware notice,
    dark theme and 390 × 844 phone layout all passed with no console or page errors.
- **Review:** `code-review` skill run inline (no sub-agent tool available) against
  `d0a8f5c...HEAD`. Standards: duplicated preview-scheduler setup and tab dispatch across
  three tabs was flagged and fixed by extracting `createPreviewScheduler` and a
  `previewSchedulers` map (and keeping `previewRenderTarget` private); no remaining
  findings. Spec: all acceptance criteria covered; no gaps found.
- **Follow-ups:** None required for issue 03. `tools/` Python mesh sweeps were not run
  because `numpy`/`trimesh` are not installed in this environment; the browser smoke
  script is an ad-hoc verification artifact (not committed), matching earlier tickets.
