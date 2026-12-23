# 04: Print plate tab and part highlighting

**What to build:** Assembly and Print plate tabs in the viewport. The Print plate tab renders the current print plate on a virtual build bed with a 10 mm grid and soft ground shadow; hovering or clicking a part highlights it and shows its print plate 3MF object name. The hardware toggle applies only to the Assembly tab.

**Blocked by:** 02 — Print plate 3MF export pipeline; 03 — Site shell and Assembly viewport

**Status:** done

- [x] Switching tabs changes the viewport between the colored assembly and the print plate; the selected tab is reflected in URL state.
- [x] Print plate view shows the virtual bed, 10 mm grid, and soft shadows; parts appear in their print-ready orientations.
- [x] Hovering or clicking a part highlights it and displays its 3MF object name (for example gear - 15 teeth, pattern 1, crank handle).
- [x] The hardware toggle is only available and effective in the Assembly tab.

## Comments

Completed in commit `293c155` (Add print plate tab and part highlighting (#04)).

- Added Assembly / Print plate tabs in `site/src/components/Viewport.svelte` as an accessible ARIA tablist overlay (roving `tabindex`, arrow/Home/End navigation). Tab selection lives in URL state via `site/src/lib/url-state.ts` (`tab=print-plate`; default Assembly omitted, other query parameters preserved for issue 05). `App.svelte` pushes tab changes with `history.pushState` and restores the tab on `popstate` and direct reload.
- Added the print plate viewport pipeline: `site/src/lib/viewport/print-plate.ts` calls `renderPrintPlate3mf` with optional parameter overrides and parses the transformed 3MF (human-readable object names, active preview colors) via `parseThreeMf`. `App.svelte` caches assembly and print plate renders separately, loads the active tab on demand, and keeps in-flight/desired keys safe across fast tab or hardware switching.
- Added the virtual print bed in `site/src/lib/viewport/plate-bed.ts`: a shadow-receiving light bed surface sized and snapped from the model bounds with 20 mm margin, plus a 10 mm grid aligned to the world origin. `ViewportScene` frames the model plus bed in print plate mode, disables the assembly-only ground shadow plane, adds soft shadow radius, rebuilds/disposes the bed on model changes, and disposes bed geometries/materials.
- Added part highlighting and naming in `scene-model.ts` and `viewport-scene.ts`: meshes carry their 3MF object id/name; pointer raycasting on the print plate tab highlights the hovered part with an emissive glow; clicking pins a part (drag-click tolerance enforced), clicking empty space or pressing Escape clears it; the viewport overlays the active object name in a live `Print plate object` status label.
- Restricted the Show hardware toggle to the Assembly tab: the control is replaced by an explanatory note in Print plate view, and `handleHardwareChange` ignores changes outside Assembly. Print plate rendering never receives `show_hardware`.
- Added unit tests in `site/tests/url-state.test.ts`, `site/tests/viewport-print-plate.test.ts`, `site/tests/plate-bed.test.ts`, and `site/tests/viewport-highlight.test.ts`.

Verification:
- `cd site && npm test` → 10 files, 53 tests passed.
- `cd site && npm run check` → `svelte-check` 0 errors, 0 warnings.
- `cd site && npm run build` → Vite production build succeeded.
- Headless Chromium (Playwright against `vite preview`): assembly loads by default with no query; switching to Print plate updates URL to `?tab=print-plate`, renders the print plate on the 10 mm bed with soft shadows and print-ready orientations (screenshot inspected), and hides the hardware toggle (note shown); hovering the three parts reported `mount`, `cap`, and `gear - 15 teeth` with the `Print plate object` label; clicking pinned the label after moving away and Escape cleared it; clicking another part updated the label and clicking empty space cleared it; reload with `?tab=print-plate` restored the tab; browser back/forward restored tabs; ArrowRight moved tab focus/selection; toggling hardware in Assembly updated the control state; no console errors (ignoring the pre-existing missing `/favicon.ico` 404).

Code review: run inline (no sub-agent tool available); Standards and Spec axes passed with no blocking findings.

Follow-ups:
- Browsers request `/favicon.ico`, which returns 404 and logs a console error (pre-existing in `site/index.html`; outside issue 04 scope).
- Known from issue 03: toggling Show hardware re-renders 5→3 objects but the enclosed dummy bearing and magnets are not visible from opaque angles; still a separate follow-up.
- Issue 05 can pass parameter overrides to `renderPrintPlateModel`, and `searchWithTab` preserves other query parameters for the parameter URL state.
