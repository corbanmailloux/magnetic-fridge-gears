# 03: Make the presets pane collapsible with a top-right chevron

**What to build:** In the website control column, the Presets pane can be collapsed and expanded from a small chevron button in its top-right corner. Collapsing hides the preset gallery and shrinks the pane so the other controls (parameters, advanced, export/viewport) gain vertical space; expanding restores the gallery. The toggle is accessible from the keyboard and works in the light/dark themes and compact layouts.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The Presets panel header includes a small chevron control in the top-right corner that toggles the panel collapsed/expanded state while keeping the panel heading visible.
- [ ] The toggle exposes accessible state/relationship attributes (`aria-expanded`, `aria-controls`), has a clear accessible label that changes with state, and shows a visible focus style; the chevron direction reflects collapsed versus expanded.
- [ ] When collapsed, the preset groups are hidden and the panel uses less vertical space; selecting a preset, active-preset highlighting and existing preset grouping still work when expanded.
- [ ] Site documentation is updated if it describes the Presets pane behavior, and verification covers the toggle interaction plus the site test/check/build suite.
