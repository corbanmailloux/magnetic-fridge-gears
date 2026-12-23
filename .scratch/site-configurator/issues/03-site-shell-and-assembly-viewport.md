# 03: Site shell and Assembly viewport

**What to build:** The static site app (Svelte + Vite + TypeScript + three.js) with the "Magnetic Fridge Gears" workbench layout: viewport dominant, control sidebar placeholder, prominent download placeholder, and a three.js viewport that shows the default colored assembly rendered by the WASM worker, with orbit/zoom, reset view, and the hardware toggle. Light workbench styling.

**Blocked by:** 01 — WASM build and browser render spike

**Status:** ready-for-agent

- [ ] The site builds as static files and loads the vendored WASM from local assets.
- [ ] On first load the default assembly appears in the viewport with part preview colors; orbit and zoom work; reset view restores the initial framing.
- [ ] The hardware toggle shows and hides the dummy bearing and magnets in the assembly view.
- [ ] The layout matches the light, clean workbench direction (title "Magnetic Fridge Gears", viewport dominant, sidebar controls, prominent download action) at desktop widths.
