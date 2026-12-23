# 11: Dark theme, responsive layout, and polish

**What to build:** Automatic dark theme via `prefers-color-scheme` with tuned tokens and viewport colors; responsive desktop-first layout that collapses controls on phones; a notice for heavy configurations on small devices; a clear WASM loading state; and final visual and accessibility polish (focus states, labels, hover and selection clarity).

**Blocked by:** 04 — Print plate tab and part highlighting; 06 — Advanced parameter panel; 08 — Download 3MF button; 09 — Inline design-rule error handling; 10 — Preset thumbnail gallery

**Status:** ready-for-agent

- [ ] Light and dark themes both render cleanly across all panels, controls, error states, and the viewport, switching automatically with the OS preference.
- [ ] Phone and tablet widths have a usable layout with collapsible controls; heavy configurations show a mobile performance notice; download remains available.
- [ ] Initial WASM loading and render progress are clearly communicated without layout shift.
- [ ] Interactive controls are keyboard reachable with visible focus and proper labels.
