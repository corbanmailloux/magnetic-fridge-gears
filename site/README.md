# Magnetic Fridge Gears site

A static browser workbench for the `magnet_gear_generator.scad` generator, built with
Svelte 5, Vite, TypeScript, three.js and a vendored OpenSCAD WebAssembly build. It renders
the assembly, a vertical cross-section of the assembly, an exploded assembly stack and
the print plate in the browser, exposes the generator's parameters and
curated presets, and exports a full-detail print plate 3MF. Rendering runs entirely on the
client in a Web Worker; there is no backend and no runtime dependency on a local OpenSCAD
installation.

## What the site does

- **Assembly, cross-section, exploded and print plate views.** The Assembly tab shows the
  assembled model with an optional dummy-hardware toggle (bearing, magnets and screw). The
  Cross-section tab renders `part="assembly_section"`: a vertical mid-plane cut through the
  assembly axis with solid capped cut faces that exposes the embedded magnets, bearing,
  screw, center post, gear cutaways, cap interface and optional features. It shares the
  hardware toggle and frames the cut face on reset. The Exploded tab renders
  `part="assembly_exploded"`: components stacked bottom-to-top along the assembly axis in
  assembly order (screw, magnets, mount, bearing, crank insert, gear, cap, crank handle)
  with visible vertical gaps, separate preview colors, the same hardware toggle and reset
  view framing the full stack. The Print plate tab shows the print-ready layout in print
  plate order with hover/click part highlighting and a part name label.
- **Parameters and presets.** Main controls cover gear, mount design, magnet size and
  pocket clearance, face pattern, crank and finger hole settings with contextual visibility.
  The Mount group chooses the magnet mount style (enclosed or press-in; press-in adds outer-edge
  vent slots and a dynamic inner-edge retention roof) and the center
  post style (back screwed, clip post or glue-on cap), showing the clip slot width and
  barb depth only when the clip post is selected; the other clip and press-in vent
  parameters are in Advanced. Magnet diameter and thickness appear only when magnet size
  is `custom`, and crank style appears only when the crank is enabled. The magnet hole
  diameter offset is a slider from −2 to +2 mm. A collapsible Advanced panel exposes the
  remaining exposed generator parameters (mount, bearing, cap, pattern, crank and finger
  hole details, plus render quality), with short helper text under the non-obvious
  controls and color pickers for the mount, cap, crank handle, crank insert, and pattern
  preview/export colors. Eight
  curated presets appear as thumbnail cards in a Presets pane that can be collapsed to its
  header by clicking anywhere in the header (with accessible expanded state and label on
  its chevron button) to give the other controls more vertical room. The main Parameters
  pane collapses the same way.
- **Generator metadata.** Parameter names, groups, descriptions, defaults and enum options
  are parsed from `../magnet_gear_generator.scad` at build time and injected as a Vite
  virtual module, so the site controls stay in sync with the generator's exposed Customizer
  parameters.
- **Live preview and shareable URL.** Preview renders are two-tier: a reduced-detail render
  (`curve_segments` capped at 32) updates immediately, then a full-detail render at the
  configured `curve_segments` (default 128) replaces it. Non-default parameter values and
  the selected tab are stored in the query string (for example
  `?gear_teeth=18&gear_pattern=rosette&tab=print-plate`, `?tab=cross-section` or
  `?tab=exploded`); defaults
  and the assembly tab are omitted. Malformed query values fall back to the generator
  default.
- **Design-rule errors.** A parameter combination that trips a generator assertion shows
  an inline **Design rule not met** panel with the generator's message, keeps the last
  valid model visible, and disables **Download 3MF**. Rendering a valid configuration again
  clears the error and re-enables download.
- **Download 3MF.** Downloads a full-detail print plate 3MF with one named object per
  printable part and pattern layer, in print plate order, each with its own standard base
  material and active preview color (see below). The clip-post option omits cap and screw
  from the print plate, assembly, cross-section and exploded views.
- **Theme and responsive layout.** Light and dark themes follow the OS
  `prefers-color-scheme` setting, including viewport colors, until you tap the sun icon in
  the header to toggle the theme manually (the choice is remembered). On narrow screens the
  controls collapse behind a keyboard-accessible toggle, **Download 3MF** stays available in
  the compact toolbar, and the viewport shows a spinner while previews load or update.
- **Diagnostic harness.** The earlier WASM spike page remains at `/spike.html` (served in
  dev and built into `dist/`); see [`../docs/WASM_SPIKE.md`](../docs/WASM_SPIKE.md).

## Requirements

- **Node.js 20.19+ or 22.12+** (Vite 8's Node requirement; tested with Node 25) and npm.
  Run `npm install` once in `site/`; no global packages are required. Optional: GNU make
  3.81+ for the `site/Makefile` shortcuts (`make -C site help`).
- A modern browser with WebAssembly, Web Workers and WebGL (for the three.js viewports).
- The **local OpenSCAD CLI** only for regenerating preset thumbnails (tested with
  2026.12.02). The site itself and its build use the vendored WASM binary.
- **Docker** (running), Git, GNU make 4+ and Node.js only for rebuilding the vendored WASM.

## Local development and static build

[`site/Makefile`](Makefile) wraps the workflow below so every step is one command. From
the repository root:

```bash
make -C site help        # list targets with descriptions (also the default target)
make -C site install     # install dependencies (npm ci)
make -C site dev         # local dev server (default http://127.0.0.1:5173/)
make -C site test        # unit tests (Vitest, Node environment)
make -C site check       # Svelte + TypeScript checks (svelte-check)
make -C site build       # production build in dist/
make -C site preview     # build, then serve dist/ locally (default http://127.0.0.1:4173/)
make -C site verify      # test + check + build
make -C site thumbnails  # regenerate preset thumbnails with local OpenSCAD
make -C site wasm        # rebuild the vendored OpenSCAD WASM (Docker, GNU make 4+)
make -C site update      # npm ci + thumbnails + verify (no Docker)
```

All targets are phony, and `make help` marks them as such. `cd site` also works and
drops the `-C site`. `NPM=/path/to/npm` overrides the npm executable;
`OPENSCAD=/path/to/OpenSCAD` overrides the OpenSCAD CLI used by `thumbnails`;
`WASM_BUILD_ROOT=/path/to/tree` overrides the `wasm` build tree. `make update` does a
clean dependency install, regenerates thumbnails and runs `verify` (tests, checks and a
fresh production build) without Docker or a WASM rebuild.

The underlying npm scripts remain valid directly:

```bash
cd site
npm install
npm run dev       # local dev server (default http://127.0.0.1:5173/)
npm test          # unit tests (Vitest, Node environment)
npm run test:watch
npm run check     # Svelte + TypeScript checks (svelte-check)
npm run build     # production build in dist/
npm run preview   # serve the built dist/ locally (default http://127.0.0.1:4173/)
```

`npm run build` emits a static site into `site/dist/`: `index.html`, the diagnostic
`spike.html`, the Web Worker and assets, plus the contents of `public/` (the vendored WASM
files and preset thumbnails). Serve `dist/` from any static host; the default base path is
`/`. For a subpath deployment, pass Vite's base, for example
`npm run build -- --base=/magnetic-gears/`. All rendering and 3MF generation happen in the
browser.

`npm test` runs the Vitest suite covering generator parameter parsing, parameter and URL
state, presets and thumbnail presence, preview scheduling and quality, print plate 3MF
transformation and download filenames, design-rule error handling, viewports (including
the cross-section and exploded tabs, framing and renderers), theme and responsive helpers.

## Vendored OpenSCAD WASM

The browser renderer uses the files in [`public/wasm/`](public/wasm/):

- `openscad.wasm.js` — Emscripten ES module factory
- `openscad.wasm` — OpenSCAD 2026.12.02 (Manifold 3.5.5, lib3mf 2.3.2, `lazy-union`)
- `manifest.json` — the source of truth for versions, commits, file sizes and SHA-256
  checksums. It pins OpenSCAD commit `b9b9870dbc0f8b7c4fe71e8ed2c4a4a763802c62` and
  openscad-wasm commit `dc2ff913b4193b1ebfef863da3f7e84f8fbc1e11`.

Current pinned checksums (recorded in `manifest.json`):

| File | Size | SHA-256 |
| --- | ---: | --- |
| `openscad.wasm.js` | 102,907 B (100.5 KiB) | `16c2e0cc4e1e1a23820e3488514f7c6bc2e0d33f2b23858b013fbad4d77c50b9` |
| `openscad.wasm` | 10,860,630 B (10,606.1 KiB) | `46f0f3f52019bcc3c3950c9d2d570dd33f4f24d4f12bb290e853402f0a73435d` |

After a rebuild (or when checking a checkout), compare the files with the manifest:

```bash
cd site
shasum -a 256 public/wasm/openscad.wasm public/wasm/openscad.wasm.js   # sha256sum on Linux
```

### Rebuilding

The generated WASM files are never edited by hand. Rebuild and re-checksum them with:

```bash
make -C site wasm
# or: cd site && npm run rebuild:wasm
```

`scripts/rebuild-wasm.sh` requires a running Docker daemon, Git, GNU make 4+ (`gmake` on
macOS; install with `brew install make`) and Node.js. It clones the pinned openscad-wasm
commit into `site/.wasm-build/` (git-ignored; override with `WASM_BUILD_ROOT`, reuse the
existing tree), fetches pinned dependencies through openscad-wasm's own Makefile, and
stamps the pinned OpenSCAD source with `VERSION.txt` (`2026.12.02`) so the binary reports
the release version instead of the build date. It applies
`scripts/patches/openscad-wasm-low-memory.patch`, which lowers the upstream `-O3` / four
parallel jobs build to `-O2` and one job so the CGAL translation units fit in an 8 GB
Docker Desktop VM. The script copies the built JS/WASM files into `public/wasm/` and
rewrites `manifest.json` with the new sizes, SHA-256 checksums and build timestamp. See
[`public/wasm/README.md`](public/wasm/README.md) and
[`../docs/WASM_SPIKE.md`](../docs/WASM_SPIKE.md) for the build details and render
measurements.

## Presets

Preset gallery data lives in [`presets.json`](presets.json) in the
[OpenSCAD Customizer parameter-set format](https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/Customizer#Parameter_sets)
(`fileFormatVersion: "1"`, `parameterSets` with string values), with a complete
value for every exposed generator parameter. The eight curated sets are Base,
Crank original, Crank stubby, Crank hex, Pattern spiral, Pattern radioactive,
Pattern rosette, and Finger hole. The site parser rejects missing, unknown or
malformed values so drift against the generator metadata is visible.

The same file can be loaded in OpenSCAD directly with
`openscad -p site/presets.json -P "Pattern spiral" magnet_gear_generator.scad`
or copied next to the generator as `magnet_gear_generator.json` to load it in
the OpenSCAD Customizer preset list.

### Thumbnails and adding a preset

The site serves pre-rendered PNG thumbnails from `public/presets/<slug>.png`;
it has no runtime dependency on OpenSCAD. Regenerate them with the local
OpenSCAD CLI:

```bash
make -C site thumbnails
# or: cd site && npm run thumbnails
# or: OPENSCAD=/path/to/OpenSCAD ./scripts/render-preset-thumbnails.sh
```

The script reads `presets.json`, renders each set against the repository
generator with the local OpenSCAD (`--render`, 480×360, orthographic camera),
and writes one image named by the shared slug rule (`Crank hex` →
`public/presets/crank-hex.png`). `OPENSCAD` overrides the CLI path; on macOS it
defaults to `/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD`, otherwise
`openscad` on `PATH`. `PRESET_FILE` and `PRESET_PUBLIC_DIR` override the input and
output locations, and `PRESET_THUMBNAIL_SIZE` changes the image size.

To add a future preset:

1. Add a complete parameter set under `parameterSets` in `presets.json` (copy
   an existing set and change values; every exposed generator parameter is
   required).
2. Optionally assign gallery grouping and ordering for the name in
   `src/lib/presets/presets.ts` (`PRESET_GROUP_ASSIGNMENTS`). Unassigned names
   appear in the fallback "More presets" section.
3. Run `npm run thumbnails`. Its thumbnail is generated as
   `public/presets/<slug>.png`; no site code changes are needed for the card
   to appear. If a preset is renamed or removed, delete its old thumbnail so no
   orphaned image remains.
4. Run `npm test` to confirm the new set is complete and has a thumbnail. The
   preset tests pin the curated list and names in `tests/presets.test.ts`; update
   those expectations (and remove any stale thumbnails) when the curated set
   itself changes.

## Print plate 3MF download

The **Download 3MF** button exports the print plate for the current parameter values at
full detail, regardless of the preview quality:

- **Full detail.** Export uses the configured `curve_segments` (default 128), never the
  reduced preview cap of 32. The preview's full-detail render finishes first, then the
  export renders separately. The button stays disabled while an export is running or a
  design-rule error is active, and shows progress notes (`Preparing full-detail print
  plate…`, `Generating full-detail print plate 3MF…`). Parameter changes made during an
  export discard the stale result and ask for another click.
- **Named objects in print plate order.** The raw `lazy-union` print plate export is
  transformed into a [print plate 3MF](../GLOSSARY.md) with one object per applicable
  printable part or pattern layer: `mount`, `cap`, `gear - N teeth`, optional
  `pattern 1` and `pattern 2` directly after the gear body, optional `crank handle`, and
  `crank insert`. Build items are ordered left-to-right, top-to-bottom in that same order,
  and only the objects expected for the active configuration are included.
- **Standard base materials and colors.** Each object carries its own named standard 3MF
  base material with `displaycolor` set to its active preview color: fixed preview colors
  for the mount, cap, unpatterned gear and crank parts, and the configurable preview colors
  for the gear body and pattern layers. The raw export uses collision-proof sentinel colors
  to identify pattern layers before rewriting, so a user color that matches another part's
  color is preserved correctly.
- **Filename.** Files download without navigating away and are named
  `magnetic_gear_print_plate_<teeth>t[_<pattern>][_crank][_finger_<count>].3mf`, for
  example `magnetic_gear_print_plate_18t_rosette_crank_finger_2.3mf` (the pattern token is
  omitted when the face pattern is `none` or its depth is zero).
- **Slicer import.** The file uses standard 3MF objects and base materials. In a slicer,
  use the multi-part or assembly import option to keep the printable parts and pattern
  layers as assignable parts; some slicers and command-line tools do not automatically map
  3MF base display colors to project filaments, while the colors remain in the 3MF base
  materials.

## Deployment

The site is hosted on Cloudflare Pages at <https://gears.corb.co> from the
[`corbanmailloux/magnetic-fridge-gears`](https://github.com/corbanmailloux/magnetic-fridge-gears)
GitHub repository. Push to `main` to trigger a production build and deploy.

Cloudflare Pages build settings:

| Setting | Value |
| --- | --- |
| Git branch | `main` |
| Root directory | `site` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Production domain | `gears.corb.co` |

The deployment uses the GitHub integration, Pages direct upload is not required for normal
updates, and the repository is public so GitHub-hosted CI/build minutes are free.
