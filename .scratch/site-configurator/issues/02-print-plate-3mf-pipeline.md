# 02: Print plate 3MF export pipeline

**What to build:** A browser-side transformation that turns the raw lazy-union print plate export into a print plate 3MF: one named object per printable part and pattern layer, positioned on the print plate, listed in print plate order (mount, cap, gear - N teeth, pattern 1, pattern 2, crank handle, crank insert as applicable), each carrying its own standard base material in the active preview colors. Handles no pattern, one-color and two-color face patterns, crank on/off, and user-chosen preview colors without color collisions.

**Blocked by:** 01 — WASM build and browser render spike

**Status:** ready-for-agent

- [ ] Raw 3MF objects are renamed to human-readable names matching the existing export scripts, and build items are ordered in print plate order.
- [ ] Each object has one base material using the active preview color, including custom user colors that match another part's color (no misidentification).
- [ ] Works for the base configuration, each crank state, and 0/1/2 pattern layers; output contains only the objects expected for that configuration.
- [ ] XML transformation logic has automated tests covering naming, ordering, materials, and color-collision cases.
- [ ] A downloaded demo print plate 3MF imports into Bambu Studio/Orca as one multi-part object with the expected named parts, order, and colors.
