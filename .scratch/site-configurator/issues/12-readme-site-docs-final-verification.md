# 12: README, site docs, and final verification

**What to build:** A README section covering the site (usage, dev and build commands, WASM rebuild, thumbnail regeneration, adding presets), plus a final end-to-end verification across the feature matrix in browser and slicer, confirming existing OpenSCAD CLI and tools behavior is unchanged.

**Blocked by:** 01–11 — all preceding tickets

**Status:** ready-for-agent

- [ ] README documents the site, local development, static build, WASM rebuild and checksum, thumbnail regeneration, and how to add a preset.
- [ ] Final verification covers base, each crank style, one- and two-color patterns, finger holes, custom colors, and an invalid combination; downloaded 3MFs import correctly in Bambu Studio/Orca.
- [ ] Existing generator defaults and CLI/tool outputs remain unchanged; existing validation scripts still pass.
