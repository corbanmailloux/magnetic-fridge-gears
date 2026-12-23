# 11: Dark theme, responsive layout, and polish

**What to build:** Automatic dark theme via `prefers-color-scheme` with tuned tokens and viewport colors; responsive desktop-first layout that collapses controls on phones; a notice for heavy configurations on small devices; a clear WASM loading state; and final visual and accessibility polish (focus states, labels, hover and selection clarity).

**Blocked by:** 04 — Print plate tab and part highlighting; 06 — Advanced parameter panel; 08 — Download 3MF button; 09 — Inline design-rule error handling; 10 — Preset thumbnail gallery

**Status:** done

- [x] Light and dark themes both render cleanly across all panels, controls, error states, and the viewport, switching automatically with the OS preference.
- [x] Phone and tablet widths have a usable layout with collapsible controls; heavy configurations show a mobile performance notice; download remains available.
- [x] Initial WASM loading and render progress are clearly communicated without layout shift.
- [x] Interactive controls are keyboard reachable with visible focus and proper labels.

## Comments

### Completion (2026-12-23)

Implemented automatic dark theme, responsive collapsible controls, mobile heavy-configuration notice, clearer renderer loading status, and accessibility/polish fixes.

- Theme: added light/dark CSS token sets in `site/src/app.css` with `color-scheme`, replaced hardcoded component colors, and added `site/src/lib/theme.ts` with tuned three.js palettes. The viewport now updates renderer clear color, scene background, lights, ground shadow, print bed surface/grid, and part highlight live on `prefers-color-scheme` changes. Added light/dark `theme-color` meta tags and an inline SVG favicon in `site/index.html`.
- Responsive: added `site/src/lib/responsive.ts` helpers and a collapsible controls column for `<= 960px` (closed by default on phones, open on tablets) with a keyboard-accessible toggle. On collapsed phones, Download 3MF stays available in the toolbar, and heavy configurations (active face pattern, crank, multiple finger holes, or high `curve_segments`) show a concise performance notice on compact layouts.
- Loading: app now initializes the OpenSCAD client up front, reports "Loading renderer…" with an overlay detail before WASM is ready, then switches to the existing render progress statuses without shifting the viewport.
- Accessibility/polish: global focus-visible styles for buttons, inputs, selects, summaries, links, and tab stops; visible focus on custom toggles; compact phone tab/status positioning; clear hover/active/selected states in both themes; semantic performance notice markup.
- Tests: added `site/tests/theme.test.ts` and `site/tests/responsive.test.ts`, plus bed theme coverage in `site/tests/plate-bed.test.ts` (132 tests total).

Verification:
- `cd site && npm test` -> 21 test files, 132 tests passed.
- `cd site && npm run check` -> 0 errors, 0 warnings.
- `cd site && npm run build` -> production build succeeded (`index.html`, `spike.html`, worker and assets emitted).
- Headless Chromium/Playwright smoke (temporary script, production `vite preview`) -> 21/21 checks passed: light/dark tokens and live OS preference switch, viewport canvas color changed between themes and live, dark error panel tokens, initial loading state and no viewport shift, 3MF download, tab switch, keyboard focus ring, phone collapsed/expanded controls with keyboard toggle, phone download while collapsed, phone heavy-config notice, tablet collapsible layout, no console/page errors.

Commit: `ca841de` Add dark theme, responsive controls, and loading polish (#11)

Follow-ups: none.
