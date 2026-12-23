# 07: Two-tier preview rendering

**What to build:** Two-tier rendering for parameter changes: a fast reduced-detail preview render while adjusting, then an automatic full-detail render when interaction settles and before a download. Renders are cached by parameter hash, the last valid model stays visible while a new one renders with a progress indicator, and newer requests supersede stale in-flight renders so rapid slider drags never build a queue.

**Blocked by:** 05 — Main parameter controls, live preview, and URL state

**Status:** ready-for-agent

- [ ] Dragging a slider triggers reduced-detail preview updates quickly and settles to a full-detail render after a short idle period.
- [ ] Revisiting a previously rendered configuration returns from cache without a worker render.
- [ ] Superseded renders never overwrite a newer result; progress is visible during active renders.
- [ ] Full-detail geometry matches the generator at the configured curve_segments.
