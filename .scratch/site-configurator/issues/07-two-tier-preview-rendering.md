# 07: Two-tier preview rendering

**What to build:** Two-tier rendering for parameter changes: a fast reduced-detail preview render while adjusting, then an automatic full-detail render when interaction settles and before a download. Renders are cached by parameter hash, the last valid model stays visible while a new one renders with a progress indicator, and newer requests supersede stale in-flight renders so rapid slider drags never build a queue.

**Blocked by:** 05 — Main parameter controls, live preview, and URL state

**Status:** ready-for-agent

- [ ] Dragging a slider triggers reduced-detail preview updates quickly and settles to a full-detail render after a short idle period.
- [ ] Revisiting a previously rendered configuration returns from cache without a worker render.
- [ ] Superseded renders never overwrite a newer result; progress is visible during active renders.
- [ ] Full-detail geometry matches the generator at the configured curve_segments.

## Comments

Completed on branch `lane-07-two-tier-preview` in commit `db085e5` (Add two-tier preview rendering with cached, superseding renders (#07)).

### What changed

- Added `site/src/lib/render/quality.ts`: reduced quality caps `curve_segments` at 32 (`min(configured, 32)`), full quality preserves the configured value (so the generator default 128 applies when unset), and cache keys include quality.
- Added `site/src/lib/render/targets.ts`: stable parameter-hash targets independent of override order, with assembly targets including `show_hardware`.
- Added `site/src/lib/render/preview-scheduler.ts`: two-tier scheduler with a 20 ms coalescing delay for reduced previews and a 400 ms idle delay for full detail; bounded LRU cache keyed by target + quality; single-flight latest-wins dispatch that drops obsolete pending renders and ignores stale results/errors by request token; loading/render-start/model/error callbacks; `cancelPending()` for hidden tabs; `ensureFullDetail(target)` for full-quality on-demand renders; and `dispose()`.
- Updated `site/src/App.svelte` to use separate assembly and print-plate schedulers while preserving tab switching, URL round-trip/back-forward, hardware toggle, print plate view, last-valid-model behavior, and error display. The placeholder download path now awaits `printPlateScheduler.ensureFullDetail(...)` and documents the issue 08 integration point; reduced preview geometry is never exposed as full detail.
- Added `site/tests/render-quality.test.ts` and `site/tests/preview-scheduler.test.ts` covering reduced/full sequencing and overrides, quality-specific cache hits, stale result/error rejection, rapid-change coalescing, `ensureFullDetail`, failures, cancellation, and disposal.

### Verification

- `cd site && npm test` → 15 test files, 85 tests passed.
- `cd site && npm run check` → 0 errors, 0 warnings.
- `cd site && npm run build` → production build succeeded (existing chunk-size warning only).
- Headless Chromium/Playwright smoke against `vite preview` → passed: initial configured `curve_segments=64` full render; rapid slider drag produced reduced `curve_segments=32` updates with progress (`aria-busy`/status) and no full render until settling, then one full-detail render at the final value and `curve_segments=64`; revisiting a cached configuration made zero worker requests; print plate tab produced reduced then full renders with the full response larger than reduced; hardware toggle triggered an immediate assembly render; no console/page errors.
- `code-review` skill: review sub-agents could not be spawned in this session, so both Standards and Spec axes were run inline against `713ee2c...HEAD`; findings addressed were an unused pending-preview cache-key field and duplicated current-preview checks.

### Follow-ups

- Issue 08 should wire the actual download using full-detail data only (e.g. `overridesForQuality(overrides, 'full')` with `renderPrintPlate3mf`, or extend the scheduler's full-detail API to return the raw export) rather than the parsed preview model.
- Pending work is dropped/coalesced client-side with at most one active worker render per view; optional worker-side termination/cancel for aborting an already-running full render on resumed drag remains a possible future refinement.
- The pre-existing main bundle chunk-size warning is unrelated to this change.
