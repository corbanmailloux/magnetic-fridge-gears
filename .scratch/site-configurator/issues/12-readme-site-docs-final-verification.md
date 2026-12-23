# 12: README, site docs, and final verification

**What to build:** A README section covering the site (usage, dev and build commands, WASM rebuild, thumbnail regeneration, adding presets), plus a final end-to-end verification across the feature matrix in browser and slicer, confirming existing OpenSCAD CLI and tools behavior is unchanged.

**Blocked by:** 01–11 — all preceding tickets

**Status:** done

- [x] README documents the site, local development, static build, WASM rebuild and checksum, thumbnail regeneration, and how to add a preset.
- [x] Final verification covers base, each crank style, one- and two-color patterns, finger holes, custom colors, and an invalid combination; downloaded 3MFs import correctly in Bambu Studio/Orca.
- [x] Existing generator defaults and CLI/tool outputs remain unchanged; existing validation scripts still pass.

## Comments

Completed in commit `f62ab5c` (Document site, presets, WASM, and 3MF download (#12)).

### What changed

- `site/README.md` expanded into complete site documentation:
  - What the site does (browser-only Svelte 5 + Vite + TypeScript + three.js workbench, Assembly and Print plate views, main/Advanced controls, generator metadata parsed at build time, two-tier preview and shareable URL state, inline design-rule errors, automatic dark theme and responsive layout, diagnostic `/spike.html` harness).
  - Requirements (Node.js 20.19+ or 22.12+, npm, WebAssembly/Workers/WebGL; local OpenSCAD only for thumbnails; Docker/Git/GNU make/Node only for WASM rebuild) and local dev/build/test/check/preview commands, static `dist/` output and subpath `--base` build, test coverage summary.
  - Vendored OpenSCAD 2026.12.02 WASM details: pinned OpenSCAD and openscad-wasm commits, current file sizes and SHA-256 checksums matching `public/wasm/manifest.json`, checksum verification command, and `npm run rebuild:wasm` requirements/flow (Docker, git-ignored `.wasm-build`, low-memory `-O2`/single-job patch, `VERSION.txt` stamp, manifest regeneration).
  - Presets section preserved and extended with parser validation behavior, thumbnail script environment overrides, orphan-thumbnail cleanup, and updating `tests/presets.test.ts` expectations when the curated set changes.
  - Print plate 3MF download behavior: full-detail export at the configured `curve_segments` (default 128, not reduced preview cap 32), separate preview and export renders, progress/disabled/stale-snapshot handling, named objects and build-item order, per-object standard base materials in active preview colors (collision-proof sentinel classification), deterministic filenames, and slicer import notes.
- Root `README.md`:
  - Added repository-layout rows for `site/`, `docs/WASM_SPIKE.md`, and `GLOSSARY.md`.
  - Added a concise **Browser configurator site** section with what the site does, Node.js requirement, dev/test/check/build/preview commands, WASM version/checksums and `npm run rebuild:wasm` with Docker/low-memory patch note, presets/thumbnails regeneration and adding a preset, and print plate 3MF download behavior. Existing generator docs were left unchanged.

### Verification

- `cd site && npm test && npm run check && npm run build` → 21 test files, 132 tests passed; svelte-check 0 errors, 0 warnings; static production build succeeded (`dist/index.html`, `spike.html`, worker/assets; existing >500 kB chunk warning only).
- Browser end-to-end verification (headless Chromium via Playwright 1.64.1, temporary script, production `vite preview`): 12 downloaded 3MFs across 12 cases, no console/page errors:
  - Base default (clean URL, Base preset active, 8 thumbnails loaded 480×360, controls defaults, assembly and print plate tabs ready, print plate tab URL state).
  - Crank presets original, stubby, hex (crank toggle, 3 style options, correct checked style; URL omits default `original`, includes `stubby`/`hex`; distinct crank geometry hashes).
  - One-color patterns radioactive (preset), eccentric and cog (main controls; cog also opened Advanced Face pattern details and changed line width to 2), and two-color patterns spiral and rosette (presets); contextual pattern controls visible; expected object counts (4 vs 5) and colors.
  - Finger hole preset (1 hole, 15 mm), contextual controls, download filename `magnetic_gear_print_plate_15t_finger_1.3mf`.
  - Custom collision case via controls: 18 teeth, rosette, crank enabled + hex style, 2 finger holes, Advanced `curve_segments=64`, and custom colors colliding with other parts (gear body `#ea9e33` = mount, pattern 1 `#c64c42` = cap, pattern 2 `#669e5b` = crank handle); URL state and shared-URL reload in a fresh page reproduced all controls/tab and downloaded `magnetic_gear_print_plate_18t_rosette_crank_finger_2.3mf`; observed disabled/progress download state and success note.
  - Invalid combination (`finger_hole_enabled=true`, count 12, diameter 30): inline **Design rule not met** panel with generator message, Download 3MF disabled and click triggering no download, last valid model retained, error coherent on Print plate tab; fixing to count 1 / diameter 15 cleared the error and re-enabled download.
- Downloaded 3MF structural validation (all 12 files): `unzip -tq` and fflate unzip clean; `xmllint` clean on every XML/rels/model entry; single `basematerials` block with per-object named bases and expected `displaycolor`s (fixed colors for mount/cap/unpatterned gear/crank, active custom colors for patterned gear/pattern layers, collision cases correct); build items and names in print plate order (`mount`, `cap`, `gear - N teeth`, optional `pattern 1`/`pattern 2`, optional `crank handle`/`crank insert`), only expected objects present; every object/triangle references its own `pid`/`pindex` base; welded-edge manifold check 0 bad edges on every object; nonzero volumes; base 13,928 triangles, complex collision case 15,224 triangles. All downloaded filenames matched the descriptive naming rule.
- OrcaSlicer 2.3.2 CLI (`/Applications/OrcaSlicer.app/Contents/MacOS/OrcaSlicer`): `--info` on all 12 files reported every object `manifold = yes` with object counts 3–7 and facet sums matching structural validation (base 13,928; crank original 36,844; stubby 30,700; hex 18,214; radioactive 17,068; spiral 25,760; rosette 16,656; finger 14,826; eccentric 18,472; cog 16,168; collision 15,224). `--export-3mf` succeeded for representative pattern-radioactive, crank-hex, and custom-collision files; exported `Metadata/model_settings.config` lists names with source object ids 0..N-1 in print plate order and `mesh_stat` with zero fixed/degenerate/backwards elements.
- Full-detail check: native OpenSCAD 2026.12.02 with the same complex parameters at `curve_segments=64` (lazy-union `print_plate` 3MF) reported 15,228 total facets vs 15,224 from the browser download (4-facet Manifold 3.5.5 vs 3.5.4 delta, consistent with issue 08), confirming the export used the configured full detail rather than the reduced 32-segment preview. Native CLI README examples (default gear/mount/cap/print_plate, 20 teeth, crank, spiral, finger hole) all succeeded; default print_plate STL 13,928 facets matches the downloaded base 3MF.
- Existing behavior unchanged: `git diff ba09cd3..HEAD -- magnet_gear_generator.scad magnet_gear_generator.json tools docs/BASE_MODEL.md docs/FEATURES.md docs/PATTERNS.md docs/FINGER_HOLE.md docs/images 'Previous Versions' reference` is empty; generator SHA-256 identical to pre-site baseline; `tools/export_named_3mf.sh print_plate` with rosette + crank still wrote 7 named objects in print plate order.
- `cd tools && ./run_checks.sh` → exit 0, all checks finished: `validate.py` watertight base parts (gear 37,920.077 mm³ / mount 4,770.514 / cap 1,081.128; max slice mismatches within mesh chord error); `validate_crank.py` passed; `sweep_base_features total 217 bad 0 expected_assert_fails 5`; `sweep_crank total 250 bad 0 expected_assert_fails 5`; `sweep_styles total 96 bad 0 expected_assert_fails 15`; `sweep_patterns total 434 bad 0 expected_assert_fails 18`; `sweep_finger_hole total 135 bad 0 expected_assert_fails 15`; `check_orientation total 25 bad 0`. (The local `tools/.venv` initially lacked the README-listed Python packages; installed them with `uv pip install` per `tools/README.md`; untracked environment setup only.)
- Manifest/checksum check: `openscad.wasm.js` 102,907 B and `openscad.wasm` 10,860,630 B SHA-256 values match `site/public/wasm/manifest.json`; all relative Markdown links in `README.md` and `site/README.md` resolve.
- Code review: review sub-agents could not be spawned in this session, so Standards and Spec axes were reviewed inline against `ed22685..f62ab5c`; no findings (American English, glossary vocabulary, link integrity, scope exactly issue 12, all acceptance documentation and verification covered).

### Follow-ups / divergences

- Manual Bambu Studio/Orca GUI import check for single multi-part grouping and visual custom-color display remains (OrcaSlicer CLI verified import/info/export; CLI imports the named objects on extruder 1 and does not map 3MF base display colors to project filaments, so colors are verified in the 3MF base materials; same caveat as issues 02 and 08). Bambu Studio is not installed in this environment.
- Pre-existing Vite bundle chunk-size warning (>500 kB main chunk) remains; unrelated to issue 12.
