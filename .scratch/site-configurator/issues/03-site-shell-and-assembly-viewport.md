# 03: Site shell and Assembly viewport

**What to build:** The static site app (Svelte + Vite + TypeScript + three.js) with the "Magnetic Fridge Gears" workbench layout: viewport dominant, control sidebar placeholder, prominent download placeholder, and a three.js viewport that shows the default colored assembly rendered by the WASM worker, with orbit/zoom, reset view, and the hardware toggle. Light workbench styling.

**Blocked by:** 01 — WASM build and browser render spike

**Status:** ready-for-agent

- [x] The site builds as static files and loads the vendored WASM from local assets.
- [x] On first load the default assembly appears in the viewport with part preview colors; orbit and zoom work; reset view restores the initial framing.
- [x] The hardware toggle shows and hides the dummy bearing and magnets in the assembly view.
- [x] The layout matches the light, clean workbench direction (title "Magnetic Fridge Gears", viewport dominant, sidebar controls, prominent download action) at desktop widths.

## Comments

Completed on branch `lane-03-site-shell` in commits `dbbeb32` (Add site shell and assembly viewport (#03)) and `0981f33` (Polish shell copy and accessibility (#03)).

- Built the light workbench shell in `site/src/App.svelte`, `site/src/app.css`, `site/src/components/ControlsPanel.svelte`, and `site/src/components/Viewport.svelte`: "Magnetic Fridge Gears" header, dominant viewport with overlays (Assembly badge, orbit/zoom hint, Reset view), right-hand control sidebar with a prominent Download 3MF placeholder, Show hardware toggle, and Parameters placeholder using glossary terms (gear, mount, cap, face pattern, finger hole, crank, print plate, assembly, hardware).
- Added the lazy-union assembly pipeline in `site/src/lib/viewport/assembly.ts` (`renderAssemblyModel`) and the 3MF geometry parser in `site/src/lib/viewport/three-mf.ts`, which extracts per-object indexed meshes, bounds, and base-material preview colors with `fflate`.
- Added the three.js scene in `site/src/lib/viewport/scene-model.ts` and `site/src/lib/viewport/viewport-scene.ts`: OpenSCAD Z-up to three.js Y-up conversion, flat-shaded standard materials, hemisphere/key/fill lighting with a soft ground shadow, OrbitControls (orbit/zoom, pan disabled, polar angle constrained above the ground), resize observer, initial framing from model bounds, and reset-to-saved-view. The hardware toggle re-renders `part="assembly"` with the `show_hardware` override and caches both states.
- Added tests in `site/tests/three-mf.test.ts`, `site/tests/viewport-assembly.test.ts`, and `site/tests/viewport-scene.test.ts`.

Verification:
- `cd site && npm test` → 5 files, 20 tests passed.
- `cd site && npm run check` → `svelte-check` 0 errors, 0 warnings.
- `cd site && npm run build` → Vite production build succeeded; `dist/wasm/` contains the vendored `openscad.wasm` and `openscad.wasm.js`.
- Headless Chromium (CDP against `vite preview`): title/h1 "Magnetic Fridge Gears"; canvas 1034×795 in a 1036×797 viewport beside a 340×797 sidebar; WebGL context present; default assembly rendered with preview colors; orbit drag + wheel changed the screenshot; Reset view restored the exact initial screenshot hash; hardware toggle re-rendered ("Assembly ready") and changed the screenshot; Download 3MF shows the placeholder note; resize to 1180×820 resized the canvas to 774×715; no console errors or exceptions.
- Node check of the parser against real WASM outputs: `part="assembly"` → 5 objects with colors `#3d84c6`/`#ea9e33`/`#c64c42`/`#8c8c93`/`#333338`; `show_hardware=false` → 3 objects.

Follow-ups:
- The dummy bearing and magnets are fully enclosed by the gear and mount in the solid assembly, so toggling Show hardware re-renders 5→3 objects but has no visible change from any opaque orbit angle. A cutaway/transparency/x-ray view would be needed if the hardware should be visually inspected (outside issue 03 scope).
- The main JS bundle is ~575 kB minified (three.js) and triggers Vite's 500 kB chunk-size warning; code splitting can be considered later.
