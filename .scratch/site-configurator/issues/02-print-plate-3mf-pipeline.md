# 02: Print plate 3MF export pipeline

**What to build:** A browser-side transformation that turns the raw lazy-union print plate export into a print plate 3MF: one named object per printable part and pattern layer, positioned on the print plate, listed in print plate order (mount, cap, gear - N teeth, pattern 1, pattern 2, crank handle, crank insert as applicable), each carrying its own standard base material in the active preview colors. Handles no pattern, one-color and two-color face patterns, crank on/off, and user-chosen preview colors without color collisions.

**Blocked by:** 01 — WASM build and browser render spike

**Status:** ready-for-agent

- [ ] Raw 3MF objects are renamed to human-readable names matching the existing export scripts, and build items are ordered in print plate order.
- [ ] Each object has one base material using the active preview color, including custom user colors that match another part's color (no misidentification).
- [ ] Works for the base configuration, each crank state, and 0/1/2 pattern layers; output contains only the objects expected for that configuration.
- [ ] XML transformation logic has automated tests covering naming, ordering, materials, and color-collision cases.
- [ ] A downloaded demo print plate 3MF imports into Bambu Studio/Orca as one multi-part object with the expected named parts, order, and colors.

## Comments

Completed on branch `lane-02-print-plate-3mf` (base `5f5e0fe`) in commits `f612490` (Add print plate 3MF export pipeline (#02)) and `d1e780e` (Refine print plate 3MF pipeline after review (#02)).

- Added `site/src/lib/print-plate-3mf.ts`: `printPlateSentinelOverrides`, `transformPrintPlate3mf`, and `renderPrintPlate3mf`. The pipeline renders the `print_plate` export with unique sentinel pattern preview colors, identifies each raw object by its base material color, renames it to `mount`, `cap`, `gear - N teeth`, `pattern 1`, `pattern 2`, `crank handle`, or `crank insert`, reorders build items in print plate order, and rewrites the basematerials resource to one named base per object using the active preview colors (including collision-safe custom colors). Handles 0/1/2 pattern layers and crank on/off; rejects unexpected, duplicate, or missing objects.
- Added `site/tests/print-plate-3mf.test.ts` covering naming, print plate order, materials, color-collision cases, the crank/pattern matrix, render orchestration, and error handling.
- Extended `site/src/spike/SpikeHarness.svelte` with a print plate 3MF demo (rosette + crank + custom colors) that renders through the real WASM pipeline and downloads `magnetic_gear_print_plate_15t_rosette_crank.3mf`.

Verification:
- `cd site && npm test` → 3 files, 29 tests passed.
- `cd site && npm run check` → svelte-check 0 errors, 0 warnings.
- `cd site && npm run build` → Vite production build succeeded.
- Headless Chromium against `vite preview` `/spike.html` → demo rendered raw export in ~409 ms, downloaded `magnetic_gear_print_plate_15t_rosette_crank.3mf` (437,847 bytes), no console errors; displayed parts in print plate order with expected colors.
- Downloaded demo 3MF structure validated: zip test clean, `xmllint` clean, 7 objects / 7 build items in print plate order, basematerials `mount`, `cap`, `gear - 15 teeth`, `pattern 1`, `pattern 2`, `crank handle`, `crank insert` with expected display colors, and each object's triangles all reference its own base material index.
- `OrcaSlicer --info` / `--export-3mf` CLI on the downloaded demo → loaded 7 manifold objects with expected names and source order `mount, cap, gear - 15 teeth, pattern 1, pattern 2, crank handle, crank insert`; export succeeded.

Divergences / follow-ups:
- OrcaSlicer CLI imports the 7 build items as 7 named objects rather than automatically grouping them as one multi-part object; grouping relies on the slicer's "load as a single object with multiple parts"/assembly import option (same caveat as the existing export scripts). Manual Bambu Studio/Orca GUI import check for single multi-part grouping and displayed colors remains a follow-up.
- OrcaSlicer 2.3.2 CLI assigns all imported parts to extruder 1 and does not carry 3MF base display colors into its exported project filaments, so color verification was done at the 3MF XML/base-material level; the 3MF file itself carries the active preview colors as standard base materials.
