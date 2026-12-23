# 06: Advanced parameter panel

**What to build:** Collapsible Advanced sections mirroring the generator's Customizer groups for all remaining exposed parameters, generated from the parsed metadata and overlay, with compact number and select fields. `part` is replaced by the viewport tabs, `show_hardware` by the viewport toggle, and `curve_segments` lives under a Render section. Changes update the preview like main controls.

**Blocked by:** 05 — Main parameter controls, live preview, and URL state

**Status:** ready-for-agent

- [ ] Every exposed Customizer parameter other than the viewport-owned ones is editable under the matching Advanced group.
- [ ] Advanced values initialize from the generator defaults, participate in URL state, and affect the rendered model.
- [ ] Render settings including curve_segments are available in a Render section.
- [ ] Collapsing and expanding Advanced groups works on desktop and preserves state.

## Comments

Completed on branch `lane-06-advanced-panel` in commit `9a31877` (Add advanced parameter panel (#06)).

### What changed

- Added advanced presentation metadata in `site/src/lib/parameters/overlay.ts`: readable section order/titles, the `Render` section mapping for `curve_segments`, and friendly labels, units, steps, and bounds for the 36 remaining exposed parameters (excluding the 12 main controls and viewport-owned `part`/`show_hardware`).
- Added `site/src/lib/parameters/advanced.ts`, which builds advanced control groups from parsed generator metadata and the overlay. Every exposed non-main, non-viewport parameter is placed in its Customizer group exactly once; unknown future groups still appear in generator order instead of being dropped. Enum parameters map to selects, booleans to toggles, and numbers to number inputs; defaults, descriptions, and enum options all come from the parser. Overlay drift (unknown/misplaced names or groups) throws.
- Added `site/src/components/AdvancedParameters.svelte` with native `<details>`/`<summary>` collapsible sections (closed by default, state preserved while collapsed), compact number rows with units, and select/toggle support. Descriptions are exposed via accessible descriptions and tooltips. Each section shows its parameter count.
- Mounted the Advanced panel below `MainParameters` in `site/src/components/ControlsPanel.svelte`, wired through the existing `parameterValues`/`onParameterChange` path so preview rendering and URL updates behave like main controls.
- Added `site/tests/advanced-parameters.test.ts`: covers gap/duplicate-free coverage of all exposed parameters, group mapping and titles, the Render section for `curve_segments`, parsed metadata and overlay labels/units, control-kind selection for number/enum/boolean, and URL round-trip/override parsing for advanced values.

### Verification

- `cd site && npm test` → 14 test files, 73 tests passed.
- `cd site && npm run check` → 0 errors, 0 warnings.
- `cd site && npm run build` → production build succeeded (existing chunk-size warning only).
- Headless Chromium/Playwright smoke against `vite preview` → passed: 9 groups all collapsed by default with counts (1+8+4+3+1+4+3+9+3 = 36 controls), all controls labeled with descriptions, changing `curve_segments` to 64 and `mount_diameter` to 40 updated the URL and re-rendered (canvas screenshot changed for `mount_diameter`), collapsing/expanding preserved values and URL state, reloading `?curve_segments=64&mount_diameter=41` restored fields with groups collapsed, no console/page errors.

### Code review

- Run inline (no sub-agent tool available). Standards and Spec axes passed; removed unused `AdvancedControl.group` field before final verification and reran all checks.

### Follow-ups

- None. Out-of-range values typed into advanced fields flow through to generator assertions; inline error presentation remains issue 09.

