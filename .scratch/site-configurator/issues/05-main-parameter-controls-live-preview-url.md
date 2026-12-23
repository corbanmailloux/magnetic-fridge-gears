# 05: Main parameter controls, live preview, and URL state

**What to build:** A build-time parser extracts parameter metadata from the generator's Customizer blocks (names, defaults, enum options, descriptions), combined with a hand-authored overlay for units, grouping, control types, and slider bounds. The always-visible main panel exposes gear teeth, gear thickness, crank enable and style, face pattern design, depth and three colors, and finger hole enable, count, and diameter using sliders with paired numeric inputs, selects or segmented controls, toggles, and color pickers. Changes trigger a debounced preview render of the current tab, and parameters round-trip through the URL so configurations can be shared.

**Blocked by:** 03 — Site shell and Assembly viewport

**Status:** ready-for-agent

- [ ] The parser extracts every exposed generator parameter and its default, description, and enum options; automated tests catch drift from the generator.
- [ ] Main controls cover the agreed set and display correct defaults and descriptions; style-dependent controls appear contextually.
- [ ] Changing any main control updates the viewport after a debounced render without blocking the UI.
- [ ] Reloading or opening a URL with encoded parameters restores the same configuration and preview.
