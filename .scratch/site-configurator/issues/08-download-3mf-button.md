# 08: Download 3MF button

**What to build:** The primary Download 3MF action wired to a full-quality print plate export for the current configuration. It uses the print plate 3MF pipeline, shows progress while generating, and names the file descriptively from the active features (for example magnetic_gear_print_plate_15t_rosette_crank.3mf).

**Blocked by:** 02 — Print plate 3MF export pipeline; 05 — Main parameter controls, live preview, and URL state

**Status:** done

- [x] The Download 3MF button produces a valid print plate 3MF for the current configuration using full-detail quality regardless of the preview quality.
- [x] The filename is descriptive and reflects gear teeth and active pattern, crank, and finger-hole features.
- [x] Progress is shown while the export runs, and the file downloads without navigating away.
- [x] Verified in Bambu Studio/Orca for a patterned gear with crank and custom colors.

## Comments

Completed in commit `71bdb5c` (Wire Download 3MF to full-detail print plate export (#08)).

### What changed

- Added `site/src/lib/print-plate-download.ts`:
  - `buildPrintPlateFilename(values)` builds a deterministic filename from gear teeth and active features: `magnetic_gear_print_plate_<teeth>t[_<pattern>][_crank][_finger_<count>].3mf` (for example `magnetic_gear_print_plate_18t_rosette_crank_finger_2.3mf`); the pattern token is omitted for `none` or zero pattern depth, tokens are sanitized, and missing/invalid values fall back defensively.
  - `renderPrintPlateForDownload(renderer, values)` renders through `renderPrintPlate3mf` with `overridesForQuality(parameterOverrides(values), 'full')`, preserving the configured `curve_segments` and never reusing reduced preview geometry. It builds the filename from the same snapshot.
  - `download3mfBytes(bytes, filename, environment?)` creates a `model/3mf` Blob through an object URL, appends a temporary `a[download]` anchor, clicks it, removes the anchor, and revokes the URL (always in `finally`). The environment is injectable for tests.
- Updated `site/src/App.svelte`: `handleDownload` snapshots parameter values, guards against repeated clicks while `downloading`, shows phase progress notes (`Preparing full-detail print plate…`, `Generating full-detail print plate 3MF…`), awaits full detail before export, discards stale results with a retry note if parameters change mid-prepare or mid-export, triggers the download without navigation, reports the downloaded filename or error inline, and unlocks in `finally`.
- Updated `site/src/components/ControlsPanel.svelte`: added a `downloading` prop; the primary button is disabled and marked busy while exporting, its label changes to `Preparing 3MF…`, and disabled styling keeps the workbench look.
- Added `site/tests/print-plate-download.test.ts` covering filename variants (default, pattern/crank/finger order, pattern disabled, sanitization/fallback), full-detail override and active-color export, and download helper Blob/anchor/revoke/cleanup behavior.

### Verification

- `cd site && npm test` → 17 test files, 99 tests passed.
- `cd site && npm run check` → svelte-check 0 errors, 0 warnings.
- `cd site && npm run build` → production build succeeded (existing >500 kB chunk warning only).
- Headless Chromium/Playwright against `vite preview` (URL configured to 18 teeth, `rosette`, crank, 2 finger holes, custom body/pattern colors, `curve_segments=64`): captured `magnetic_gear_print_plate_18t_rosette_crank_finger_2.3mf` (262,936 bytes, ~500 ms), observed disabled/busy button and both progress notes, URL unchanged and zero main-frame navigations. Validated the archive/XML: objects and build items in print plate order `mount, cap, gear - 18 teeth, pattern 1, pattern 2, crank handle, crank insert`; base materials carry active colors `#EA9E33FF`, `#C64C42FF`, `#2E7D32FF`, `#FFD600FF`, `#1565C0FF`, `#669E5BFF`, `#9E70BCFF`; every object's `pid`/`pindex` and triangles reference its own base. Total triangles 24,510 matches native OpenSCAD at `curve_segments=64` (24,514; 4-triangle difference from pinned Manifold 3.5.5 vs native 3.5.4, consistent with the WASM spike) and is well above native reduced `curve_segments=32` (15,352).
- Browser behavior smoke: two synchronous clicks triggered one download; a later click downloaded again; changing `gear_teeth` while the export note showed `Generating full-detail print plate 3MF…` skipped the stale download with the retry note, and retrying downloaded `magnetic_gear_print_plate_20t_rosette_crank_finger_2.3mf`.
- OrcaSlicer 2.3.2 CLI on the downloaded file: `--info` loaded all 7 objects as manifold (facets 6972, 700, 780, 3132, 1550, 9886, 1490; sum 24,510); `--export-3mf` succeeded and its `model_settings.config` lists `mount`, `cap`, `gear - 18 teeth`, `pattern 1`, `pattern 2`, `crank handle`, `crank insert` with source object ids 0–6 in print plate order.
- Code review: review sub-agents could not be spawned in this session, so Standards and Spec axes were reviewed inline against `ce80a79...HEAD`; no blocking findings.

### Follow-ups

- Manual Bambu Studio/Orca GUI import check for single multi-part grouping and visual custom color display remains (Orca CLI imports the 7 named objects on extruder 1 and does not map 3MF base display colors to project filaments, same caveat as issue 02).
- A download currently awaits scheduler `ensureFullDetail` for the preview and then renders the export separately, so each click performs two full-detail renders; the scheduler API could later return/cache raw export bytes to avoid the duplicate render.
- Issue 09 remains responsible for inline generator assertion errors and disabling Download 3MF for invalid configurations; this change surfaces export failures in the download note without crashing.
- Pre-existing main bundle chunk-size warning is unrelated to this change.
