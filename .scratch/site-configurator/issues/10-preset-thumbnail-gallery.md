# 10: Preset thumbnail gallery

**What to build:** A gallery of eight curated presets stored in OpenSCAD parameterSets JSON format — Base, crank original, stubby, and hex, face patterns spiral, radioactive, and rosette, and one finger hole preset — presented as grouped thumbnail cards. A local-OpenSCAD script pre-renders the thumbnails; selecting a card applies the full parameter set, updates the preview and URL, and highlights the active preset. Adding a future preset means adding a parameter set and rerunning the thumbnail script.

**Blocked by:** 05 — Main parameter controls, live preview, and URL state; 06 — Advanced parameter panel

**Status:** done

- [x] All eight presets exist in OpenSCAD parameterSets JSON format and appear as grouped cards with pre-rendered thumbnails.
- [x] Selecting a preset applies all parameters, updates the viewport, updates the URL, and marks the card active.
- [x] Modifying parameters after selecting a preset unmarks it as active.
- [x] A documented thumbnail regeneration script reproduces the images from the preset file, and adding a new set to the preset file plus rerunning the script shows a new card.

## Comments

Completed in commit `d507e6f` (Add preset thumbnail gallery (#10)).

### What changed

- Added `site/presets.json` in OpenSCAD parameterSets JSON format (`fileFormatVersion: "1"`, string values) with eight complete sets covering all 50 exposed Customizer parameters, including default `part`/`show_hardware` for direct OpenSCAD use: Base, Crank original, Crank stubby, Crank hex, Pattern spiral, Pattern radioactive, Pattern rosette, and Finger hole.
- Added `site/src/lib/presets/presets.ts` and shared `naming.mjs`/`naming.d.mts`:
  - Parses and validates the parameter-set file against parsed generator metadata (completeness, unknown keys, types, enums, colors, duplicate slugs); values reuse `parseParameterValue` (exported from `parameters/url.ts`).
  - Presentation metadata separates gallery groups (Base, Crank, Face patterns, Finger holes); future names fall back to “More presets”.
  - Slug-based thumbnail paths (`presets/<slug>.png`) are shared by the site and thumbnail script, so adding a parameter set plus rerunning the script needs no site code change.
  - Active preset matching compares current `parameterValues` against each complete preset set.
- Added `site/src/components/PresetsPanel.svelte` and wired it into `ControlsPanel.svelte`: grouped thumbnail cards with accessible pressed buttons, `aria-label`, active accent styling, and pre-rendered PNG thumbnails from `site/public/presets/`.
- Updated `site/src/App.svelte` (`handlePresetSelect`): replaces all parameter values (main and advanced), replaces URL state preserving tab/unrelated query, cancels pending renders on both tabs, and requests an immediate full-detail render on the active tab via the existing scheduler. Active state remains derived from parameter values, so editing a parameter unmarks the preset and URL reload restores it.
- Added `site/scripts/render-preset-thumbnails.sh` and `npm run thumbnails`: finds local OpenSCAD (`OPENSCAD` override, `openscad` on PATH, or macOS app path), reads `site/presets.json`, renders each preset with `-p/-P` (`--render`, 480×360, orthographic camera, Tomorrow color scheme), and writes committed PNGs under `site/public/presets/`. `PRESET_FILE`/`PRESET_PUBLIC_DIR` allow alternate paths.
- Added `site/README.md` with preset usage in OpenSCAD (`-p/-P` or as `magnet_gear_generator.json` for the Customizer) and exact steps for adding a future preset and regenerating thumbnails.
- Added `site/tests/presets.test.ts`: 12 tests covering eight presets, completeness/validity, exact preset contents, malformed-file errors, URL round-trip, grouping/fallback/slug behavior, real PNG assets with no orphans, script wiring/documentation, and active matching/unmarking.

### Verification

- `cd site && npm test` → 19 test files, 120 tests passed.
- `cd site && npm run check` → svelte-check 0 errors, 0 warnings.
- `cd site && npm run build` → production build succeeded (existing >500 kB chunk-size warning only); `dist/presets/` contains all eight thumbnails.
- `cd site && npm run thumbnails` → rendered all eight thumbnails; SHA-1 hashes before/after regeneration matched (reproducible). Also smoke-tested with a temporary `Future / Gear 24` preset file and output directory → generated `presets/future-gear-24.png`.
- Headless Chromium/Playwright smoke against `vite preview` production build → passed:
  - Eight grouped cards render (`Base`, `Crank`, `Face patterns`, `Finger holes`) with all eight 480×360 thumbnails loaded; Base starts active and pressed.
  - Selecting Crank hex updates main controls, URL (`crank_enabled=true&crank_style=hex`), highlights the card, and requests a full-detail assembly render with those overrides.
  - On the Print plate tab, selecting Pattern rosette preserves `tab=print-plate`, applies the pattern to controls/URL, and renders the print plate with it.
  - Finger hole card applies `finger_hole_enabled=true`; editing gear teeth to `16` updates the URL and leaves zero active cards; reload after selecting Pattern spiral restores controls, active card, and preview.
  - No console errors or page errors.
- Code review: review sub-agents could not be spawned in this session, so Standards and Spec axes were reviewed inline against `bd2cd63...HEAD`; fixed one JSDoc wording issue, no other findings (AGENTS/GLOSSARY vocabulary, shared naming/parser reuse, acceptance criteria verified).

### Follow-ups

- None for issue 10. (Root README/site documentation final verification remains issue 12; the one-off browser smoke script is not checked in, matching earlier tickets.)
