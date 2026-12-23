# 09: Inline design-rule error handling

**What to build:** When a parameter combination trips a generator design-rule assertion, show the assertion message in an inline error panel, keep the last valid model visible in the viewport, and disable the Download 3MF action until the configuration is valid again. Recovering a valid configuration clears the error and resumes rendering.

**Blocked by:** 05 — Main parameter controls, live preview, and URL state; 08 — Download 3MF button

**Status:** done

- [x] Invalid combinations (for example conflicting pattern, crank, or finger-hole constraints) show a readable inline error containing the generator's message.
- [x] The last valid preview stays visible while invalid; Download 3MF is disabled.
- [x] Fixing the parameters clears the error, re-enables download, and renders the new model.
- [x] The app does not crash or hang on assertion failures.

## Comments

Completed in commit `19ff503` (Show inline design-rule errors and block 3MF export (#09)).

### What changed

- Added `site/src/lib/render/render-errors.ts`:
  - `designRuleErrorMessage(error)` splits OpenSCAD worker logs (including multiline entries), extracts distinct assertion messages from lines such as `ERROR: Assertion '<cond>' failed: "<message>" in file ..., line N`, unquotes/unescapes them, falls back to the assertion condition when a line has no message, and falls back to the worker error message when no assertion line exists.
  - `RenderErrorState`, `recordRenderError`, `recordRenderSuccess`, `renderErrorMessage`, and `isDownloadBlocked` track the failed configuration by its parameter key, show the message only while that configuration is current, keep Download 3MF blocked until a successful render, and clear the error on success.
- Updated `site/src/App.svelte`:
  - Replaced per-tab error strings with keyed render error state shared across assembly and print-plate schedulers, derived from the current non-viewport parameter overrides; successful reduced or full renders clear the error, failures record the readable message, and tab switches while invalid keep the inline error and blocked download coherent without stale errors overwriting valid results.
  - Passed `designRuleError` and `downloadBlocked` to `ControlsPanel`; `errorMessage` (including the viewport status/overlay) now derives from the same keyed state.
  - Guarded `handleDownload` against blocked configurations and stale snapshots; download-pipeline failures (including `ensureFullDetail` or full-detail export) surface the extracted assertion message in the download note and mark the current configuration invalid without mislabeling download-helper click failures.
- Updated `site/src/components/ControlsPanel.svelte`:
  - Added an inline `role="alert"` “Design rule not met” panel with the generator message (readable wrapping, `white-space: pre-line`) near the download panel, styled in the existing light workbench error palette.
  - Disabled Download 3MF while downloading or configuration-blocked; kept the progress cursor only while exporting and linked the disabled button to the panel with `aria-describedby`.
- Updated `site/src/components/Viewport.svelte`:
  - Raised the view tab strip above the full-viewport loading/error overlay (`z-index: 5`) so users can still switch tabs when an error leaves no model on the active tab (for example initial invalid URL).
- Added `site/tests/render-errors.test.ts` covering assertion extraction (single line, multiple/multiline, no-message condition fallback, plain logs, empty logs, non-worker errors) and error-state transitions (initial, failure keyed visibility, replacement, successful recovery).

### Verification

- `cd site && npm test` → 18 test files, 108 tests passed.
- `cd site && npm run check` → svelte-check 0 errors, 0 warnings.
- `cd site && npm run build` → production build succeeded (existing >500 kB chunk-size warning only).
- Headless Chromium/Playwright smoke against `vite preview` (production build) → passed:
  - Valid default assembly loads with no inline error and Download 3MF enabled; setting `gear_teeth` to `3` via the number control triggers a worker assertion failure whose logs contain `ERROR: Assertion '...' failed: "gear_teeth must be a whole number >= 6" ...`; the inline `role="alert"` panel titled “Design rule not met” shows the message, Download 3MF is disabled, clicking it triggers no download, the last valid assembly model remains visible (`Reset view` still enabled, no overlay), and the viewport shows the error pill.
  - Switching to the Print plate tab while invalid keeps the inline error and disabled download, shows the print plate error overlay/sensible empty state, remains clickable; switching back to Assembly keeps its last valid model visible and error coherent.
  - Fixing `gear_teeth` to `18` renders the new assembly, clears the inline error and viewport error indicator, updates the URL, and re-enables Download 3MF; the valid Print plate tab also renders ready with download enabled.
  - Fresh initial load with `/?gear_teeth=3` shows the inline generator message and viewport “Could not render the assembly” error with download disabled and no model, then recovers when set to `18`; fresh initial load with invalid finger-hole URL (`?finger_hole_enabled=true&finger_hole_count=12&finger_hole_diameter=30`) shows “finger hole would cut into the tooth roots...” inline and disables download.
  - No page errors, console errors, or hangs observed.
- Code review: review sub-agents could not be spawned in this session, so Standards and Spec axes were reviewed inline against `6b08ca3...19ff503`; no blocking findings (AGENTS/GLOSSARY vocabulary, no smell issues; acceptance criteria and stale-state handling verified).

### Follow-ups

- None for issue 09. (The one-off browser smoke script is not checked into `site/tests`; repo has no existing browser-test runner.)
