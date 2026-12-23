# 10: Preset thumbnail gallery

**What to build:** A gallery of eight curated presets stored in OpenSCAD parameterSets JSON format — Base, crank original, stubby, and hex, face patterns spiral, radioactive, and rosette, and one finger hole preset — presented as grouped thumbnail cards. A local-OpenSCAD script pre-renders the thumbnails; selecting a card applies the full parameter set, updates the preview and URL, and highlights the active preset. Adding a future preset means adding a parameter set and rerunning the thumbnail script.

**Blocked by:** 05 — Main parameter controls, live preview, and URL state; 06 — Advanced parameter panel

**Status:** ready-for-agent

- [ ] All eight presets exist in OpenSCAD parameterSets JSON format and appear as grouped cards with pre-rendered thumbnails.
- [ ] Selecting a preset applies all parameters, updates the viewport, updates the URL, and marks the card active.
- [ ] Modifying parameters after selecting a preset unmarks it as active.
- [ ] A documented thumbnail regeneration script reproduces the images from the preset file, and adding a new set to the preset file plus rerunning the script shows a new card.
