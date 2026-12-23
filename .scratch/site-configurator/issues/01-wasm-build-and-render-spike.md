# 01: WASM build and browser render spike

**What to build:** A reproducible build script that produces a vendored, checksummed OpenSCAD 2026.12.02 WASM binary with Manifold, 3MF export, and `lazy-union` enabled, plus a minimal browser harness that runs the generator in a Web Worker, renders the default print plate and assembly, returns STL and the raw multi-object 3MF from a lazy-union print plate export, and records render times. Confirms the risky assumptions before any UI work; if the WASM build cannot produce a lazy-union 3MF, stop and report before building the fallback.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A documented Docker build produces the WASM binary pinned to OpenSCAD 2026.12.02 with Manifold and 3MF support; the artifact is vendored with its version and checksum and a rebuild script.
- [ ] The minimal browser harness loads the vendored binary from static files and renders the default assembly and print plate in a Web Worker without blocking the main thread.
- [ ] A lazy-union print plate export returns a 3MF containing separate top-level objects (before renaming) and an STL of the same plate.
- [ ] Render times for default assembly and print plate (reduced and full detail) are measured and recorded, along with binary size and initial load time.
- [ ] If lazy-union 3MF export is unavailable or broken in WASM, the ticket stops and reports the finding instead of silently switching pipelines.
