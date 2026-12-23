# 01: WASM build and browser render spike

**What to build:** A reproducible build script that produces a vendored, checksummed OpenSCAD 2026.12.02 WASM binary with Manifold, 3MF export, and `lazy-union` enabled, plus a minimal browser harness that runs the generator in a Web Worker, renders the default print plate and assembly, returns STL and the raw multi-object 3MF from a lazy-union print plate export, and records render times. Confirms the risky assumptions before any UI work; if the WASM build cannot produce a lazy-union 3MF, stop and report before building the fallback.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] A documented Docker build produces the WASM binary pinned to OpenSCAD 2026.12.02 with Manifold and 3MF support; the artifact is vendored with its version and checksum and a rebuild script.
- [x] The minimal browser harness loads the vendored binary from static files and renders the default assembly and print plate in a Web Worker without blocking the main thread.
- [x] A lazy-union print plate export returns a 3MF containing separate top-level objects (before renaming) and an STL of the same plate.
- [x] Render times for default assembly and print plate (reduced and full detail) are measured and recorded, along with binary size and initial load time.
- [x] If lazy-union 3MF export is unavailable or broken in WASM, the ticket stops and reports the finding instead of silently switching pipelines.

## Comments

Completed in commits `98c033d` (Add OpenSCAD WASM spike harness and site scaffold) and `d2ba607` (Refine WASM spike harness and rebuild script).

- Built and vendored OpenSCAD 2026.12.02 WASM at `site/public/wasm/` from pinned openscad-wasm `dc2ff913` and OpenSCAD `b9b9870d`, with Manifold 3.5.5, lib3mf 2.3.2, and `lazy-union` enabled. `site/public/wasm/manifest.json` records versions, commits, sizes, and SHA-256 checksums; `site/scripts/rebuild-wasm.sh` reproduces the Docker build (with a documented low-memory Dockerfile patch: `-O2`, one compile job, ccache off).
- Added the `site/` Vite + Svelte 5 + TypeScript + three.js + fflate + vitest scaffold, the `site/src/lib/openscad/` Web Worker client API (`OpenScadClient.renderPart`, `renderPartToStl`, `renderPartToRaw3mf`), and the minimal harness at `site/spike.html`.
- Recorded measurements and findings in `docs/WASM_SPIKE.md`: binary ~10.96 MB total; initial load 195–198 ms (production preview); default assembly 265–267 ms full / 104–107 ms reduced (`curve_segments=32`); default print plate 167–172 ms full / 88–89 ms reduced; raw lazy-union print plate 3MF 163–169 ms; main-thread max frame gap 17 ms.
- Lazy-union print plate 3MF contains 3 separate top-level objects (`OpenSCAD Model 1`–`3`) and 3 build items; the matching STL has 13,928 facets, matching the native OpenSCAD output. Raw 3MF remains unnamed/unprocessed for issue 02.

Verification:
- `cd site && npm test` → 2 files, 12 tests passed.
- `cd site && npm run check` → svelte-check 0 errors, 0 warnings.
- `cd site && npm run build` → Vite production build succeeded.
- Headless Chromium (Playwright) against `vite preview` `/spike.html` → Spike complete; rendered and downloaded assembly STL, reduced assembly STL, print plate STL, reduced print plate STL, and raw lazy-union 3MF; 3MF inspection showed 3 objects / 3 build items; main-thread frame gap 17 ms.
- `WASM_BUILD_ROOT=<cache> site/scripts/rebuild-wasm.sh` → succeeded and wrote the vendored artifacts plus manifest.

Divergences / follow-ups:
- WASM `--info` reports `OpenSCAD Version: 2026.12.02` (short form) while local macOS OpenSCAD reports `2026.12.02 (git b9b9870d)`; the manifest pins commit `b9b9870d`. WASM also uses Manifold 3.5.5 / lib3mf 2.3.2 vs. local 3.5.4 / 2.5.0; full-detail assembly facet count is 15,948 vs. 15,956 native, while reduced assembly and both print plate outputs match.
- Because OpenSCAD's WASM runtime exits after one `callMain`, each render creates a fresh Emscripten instance. Later rendering/caching work may revisit this if per-render setup becomes significant.
- Raw 3MF naming/ordering/material post-processing is left to issue 02 as scoped.
