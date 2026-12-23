# OpenSCAD WASM build and render spike

Date: 2026-12-23 (build started 2026-12-22 evening local time).

## Result

OpenSCAD 2026.12.02 compiles to WASM with Manifold, lib3mf (3MF export), and
`lazy-union` enabled. A print plate exported with `--enable lazy-union` produces
a raw 3MF with three separate top-level objects (`OpenSCAD Model 1`–`3`) and
three build items, plus an STL of the same plate from the same generator run.

## Pinned build

Vendored files live in `site/public/wasm/` with checksums and pins in
`site/public/wasm/manifest.json`. Rebuild with:

```bash
cd site
npm run rebuild:wasm
```

The rebuild script uses the openscad-wasm Docker build pinned to:

- openscad-wasm commit `dc2ff913b4193b1ebfef863da3f7e84f8fbc1e11`
- OpenSCAD commit `b9b9870dbc0f8b7c4fe71e8ed2c4a4a763802c62`
  (`VERSION.txt` stamped `2026.12.02`)
- openscad-wasm's own dependency pins (lib3mf v2.3.2, Manifold 3.5.5, CGAL
  6.0.3, Emscripten 6.0.5, etc.)

A small patch (`site/scripts/patches/openscad-wasm-low-memory.patch`) lowers the
Release compiler flags to `-O2` and limits the build to one job so CGAL
translation units fit in an 8 GB Docker Desktop VM; the upstream `-O3` / four
parallel jobs setting was OOM-killed there.

`openscad.wasm --info` reports:

- `OpenSCAD Version: 2026.12.02`
- `Features: roof, input-driver-dbus, lazy-union, ...`
- `Manifold version: 3.5.5`, `lib3mf version: 2.3.2`

The native macOS OpenSCAD reports `2026.12.02 (git b9b9870d)` (same commit,
short vs. git-suffixed display string because `.git` is excluded from the Docker
context) and uses Manifold 3.5.4 / lib3mf 2.5.0.

## Binary size and load time

| File | Size | SHA-256 |
| --- | ---: | --- |
| `openscad.wasm.js` | 102,907 B (100.5 KiB) | `16c2e0cc4e1e1a23820e3488514f7c6bc2e0d33f2b23858b013fbad4d77c50b9` |
| `openscad.wasm` | 10,860,630 B (10,606.1 KiB) | `46f0f3f52019bcc3c3950c9d2d570dd33f4f24d4f12bb290e853402f0a73435d` |

Total vendored binary size: ~10.96 MB (10.45 MiB).

Initial load time (worker fetch/instantiate plus `--info` query): 195–198 ms in
three headless Chromium runs against the production build (`vite preview`), and
49 ms in one dev-server run.

## Render times

Measured in headless Chromium (Playwright, Chromium 1248 headless shell) on an
Apple M5 Pro against the production `dist/` build. Reduced detail uses
`curve_segments=32`; full detail uses the generator default `curve_segments=128`.
Each render request uses a fresh Emscripten instance because the WASM runtime
exits after one `callMain`; times include that instance setup.

| Case | Output | Bytes | Render time |
| --- | --- | ---: | ---: |
| Default assembly, full detail | STL | 4,140,223 B (4,043.2 KiB) | 265–267 ms |
| Default assembly, reduced detail | STL | 1,520,497 B (1,484.9 KiB) | 104–107 ms |
| Default print plate, full detail | STL | 3,644,974 B (3,559.5 KiB) | 167–172 ms |
| Default print plate, reduced detail | STL | 1,380,827 B (1,348.5 KiB) | 88–89 ms |
| Default print plate, lazy-union raw 3MF, full detail | 3MF | 171,008–171,021 B (167.0 KiB) | 163–169 ms |

Main-thread max frame gap during the full spike (a `requestAnimationFrame`
monitor running while the worker rendered all five cases): 17 ms, i.e. the main
thread stayed responsive.

## Lazy-union 3MF check

The raw lazy-union print plate 3MF contains:

- 3 top-level objects named `OpenSCAD Model 1`, `OpenSCAD Model 2`,
  `OpenSCAD Model 3` (object ids 2, 3, 4)
- 3 build items referencing object ids 2, 3, 4

The print plate STL from the same configuration has 13,928 facets; the native
macOS OpenSCAD output has the same 13,928 facets (WASM output uses ASCII STL
with slightly different byte size). Reduced-detail facet counts also match the
native output exactly (5,384 plate / 5,936 assembly); full-detail assembly is
15,948 facets in WASM vs. 15,956 native, attributable to the pinned Manifold
3.5.5 vs. local 3.5.4.

## Harness

`site/` is the Vite + Svelte 5 + TypeScript + three.js + fflate + vitest
scaffold. The minimal spike page is `site/spike.html` (served at `/spike.html`
in dev and built into `dist/`). Run:

```bash
cd site
npm run dev
# open http://127.0.0.1:5173/spike.html
```

Click **Run full spike** to load the vendored binary, render the five cases in
the Web Worker, inspect the raw 3MF object list, see render times and the
main-thread frame gap, and download the assembly STL, print plate STL, and raw
lazy-union print plate 3MF.

The reusable worker client API is in `site/src/lib/openscad/`:
`OpenScadClient.renderPartToStl` / `renderPartToRaw3mf` (or `renderPart` with a
`RenderRequest`) take a part name plus parameter overrides, run the generator
in the worker, and return bytes, render time, and logs. `OpenScadClient.init()`
returns the exact reported version and load time.
