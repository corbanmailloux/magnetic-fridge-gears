# 05: Main parameter controls, live preview, and URL state

**What to build:** A build-time parser extracts parameter metadata from the generator's Customizer blocks (names, defaults, enum options, descriptions), combined with a hand-authored overlay for units, grouping, control types, and slider bounds. The always-visible main panel exposes gear teeth, gear thickness, crank enable and style, face pattern design, depth and three colors, and finger hole enable, count, and diameter using sliders with paired numeric inputs, selects or segmented controls, toggles, and color pickers. Changes trigger a debounced preview render of the current tab, and parameters round-trip through the URL so configurations can be shared.

**Blocked by:** 03 — Site shell and Assembly viewport

**Status:** done

- [x] The parser extracts every exposed generator parameter and its default, description, and enum options; automated tests catch drift from the generator.
- [x] Main controls cover the agreed set and display correct defaults and descriptions; style-dependent controls appear contextually.
- [x] Changing any main control updates the viewport after a debounced render without blocking the UI.
- [x] Reloading or opening a URL with encoded parameters restores the same configuration and preview.

## Comments

Completed in commit `2169315` (Add main parameter controls, live preview, and URL state (#05)).

### What changed

- Added `site/src/lib/parameters/parser.ts`, which parses exposed Customizer groups before `/* [Hidden] */` into names, groups, defaults, descriptions, enum options, and types, and throws on unsupported exposed syntax so drift is loud.
- Added a Vite plugin (`site/src/lib/parameters/build-plugin.ts`, wired in `site/vite.config.ts`) that runs the parser at build time and exposes the metadata through the typed `virtual:generator-parameters` module; `metadata.ts` builds defaults/maps from it.
- Added a hand-authored overlay (`overlay.ts`) for main labels, groups, units, control kinds, slider bounds/steps, and contextual `visibleWhen` rules, plus `controls.ts` to combine it with parsed generator metadata and validate the overlay contract.
- Added `MainParameters.svelte` to the always-visible panel: sliders with paired numeric inputs, select for the face pattern, segmented radios for crank style, toggles, and color pickers; descriptions come from the generator and units/bounds from the overlay. Typed numeric values outside slider bounds are preserved while the slider clamps visually. Contextual controls show for active pattern, enabled crank, and enabled finger hole.
- Added `site/src/lib/parameters/url.ts` for stable non-default parameter URL encoding/decoding, type/enum/color validation, malformed-value fallback to defaults, preservation of `tab` and unrelated query parameters, and render overrides excluding viewport-owned `part`/`show_hardware`.
- Updated `App.svelte` to initialize control state from the URL, replace the URL on control changes without flooding history, sync tab and parameters on `popstate`, debounce active-tab renders by 250 ms while keeping the last valid model, include all overrides in both caches, and guard stale in-flight results with desired keys.
- Extended `renderAssemblyModel` to accept parameter overrides alongside `show_hardware`; `renderPrintPlateModel` already accepted overrides.
- Added tests: generator parameter parser/drift fixture, main control metadata/visibility, parameter URL state, and assembly override plumbing.

### Verification

- `cd site && npm test` → 13 test files, 68 tests passed.
- `cd site && npm run check` → 0 errors, 0 warnings.
- `cd site && npm run build` → production build succeeded (existing chunk-size warning only).
- Headless Chromium/Playwright smoke against `vite preview` → passed: initial defaults/labels/descriptions, contextual controls, debounced slider/numeric/select/segmented/color/toggle changes updating the URL and rendering, out-of-bounds typed slider value preserved, assembly and print plate preview updates, tab switch preserving parameters, back/forward restoring tab + parameters, shared URL reload restoring controls and preview (`gear - 20 teeth`, `crank handle`), malformed URL falling back to defaults and canonicalizing on next change, no console/page errors.

### Follow-ups

- Issue 06 should add overlay entries and controls for the remaining exposed parameters (including a Render section for `curve_segments`); the parser, URL state, and render override path already cover all exposed parameters once controls exist.
- Issue 07 will add the reduced/full-detail two-tier rendering and superseding of in-flight renders; current behavior keeps the last valid model visible and ignores stale desired-key results but may still allow concurrent worker renders across different keys.
- Issue 09 will show generator assertion failures inline; currently an invalid combination surfaces as the existing viewport render error overlay.
