# 03: Make the presets pane collapsible with a top-right chevron

**What to build:** In the website control column, the Presets pane can be collapsed and expanded from a small chevron button in its top-right corner. Collapsing hides the preset gallery and shrinks the pane so the other controls (parameters, advanced, export/viewport) gain vertical space; expanding restores the gallery. The toggle is accessible from the keyboard and works in the light/dark themes and compact layouts.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The Presets panel header includes a small chevron control in the top-right corner that toggles the panel collapsed/expanded state while keeping the panel heading visible.
- [x] The toggle exposes accessible state/relationship attributes (`aria-expanded`, `aria-controls`), has a clear accessible label that changes with state, and shows a visible focus style; the chevron direction reflects collapsed versus expanded.
- [x] When collapsed, the preset groups are hidden and the panel uses less vertical space; selecting a preset, active-preset highlighting and existing preset grouping still work when expanded.
- [x] Site documentation is updated if it describes the Presets pane behavior, and verification covers the toggle interaction plus the site test/check/build suite.

## Comments

### Completion — 2026-12-23

Implemented in commit `25404a1` ("Make the presets pane collapsible with a top-right chevron (#03)").

Changes:
- `site/src/components/PresetsPanel.svelte`: added a local collapsed state and a small top-right chevron button in the Presets header (alongside the preserved `Curated` tag). The button has `aria-expanded`, `aria-controls="presets-gallery"`, a state-dependent accessible label/title (`Collapse presets` / `Expand presets`), an upward chevron when expanded and downward when collapsed, and a visible `:focus-visible` outline using theme variables. The preset groups now live in a `#presets-gallery` container with the `hidden` attribute when collapsed, the header stays visible with its bottom margin removed, and the collapsed panel shrinks to a compact header row. Existing preset selection, active highlighting and grouping are unchanged.
- `site/src/lib/presets/pane.ts`: added `presetsPaneState()` to derive the accessibility and chevron state for the collapsed/expanded pane and share it with tests.
- `site/tests/presets.test.ts`: added tests for the expanded, collapsed and restored pane state contract.
- `site/README.md`, `README.md`: documented the collapsible Presets pane and chevron button.

Verification:
- `make -C site verify` → passed (25 test files, 147 tests; `svelte-check` 0 errors/0 warnings; Vite production build succeeded).
- Headless Chrome interaction check against the built `dist/` at compact width (800 px, light theme) and desktop width (1280 px, dark theme): confirmed toggle position in the top-right, heading stays visible, `aria-expanded` and label toggle, `aria-controls` resolves to the gallery, gallery `hidden`/`display:none` and panel height drop (1949.58 px → 62 px compact), chevron path flips, Space keyboard activation expands, `:focus-visible` shows a 2px outline, and selecting `Crank hex` while expanded updates the active card.
- Code review: skill sub-agents were unavailable in this session, so Standards and Spec axes were reviewed inline; removed a redundant one-line toggle wrapper and rewrapped the root README line before final verification.

Follow-ups: none.

