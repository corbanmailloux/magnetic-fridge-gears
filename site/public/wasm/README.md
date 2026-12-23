# Rebuilding the vendored OpenSCAD WASM

The files in this directory are built by `site/scripts/rebuild-wasm.sh` from the
pinned `openscad-wasm` and `OpenSCAD` commits listed in `manifest.json`.

```bash
cd site
npm run rebuild:wasm
```

Requirements: Docker (running), Git, GNU make 4+ (`gmake` on macOS), and Node.js.
The script uses openscad-wasm's own Docker build, which pins OpenSCAD's
dependencies (including lib3mf and the Manifold submodule), and stamps the
OpenSCAD source with `VERSION.txt` so the binary reports the exact release
version instead of the build date. A small local patch to openscad-wasm's
Dockerfile compiles with `-O2` and one parallel job so the CGAL translation
units fit in an 8 GB Docker VM (the upstream `-O3` / four-job defaults were
killed by the OOM killer).

The generated files are not edited by hand:

- `openscad.wasm.js` — Emscripten ES module factory
- `openscad.wasm` — OpenSCAD 2026.12.02 binary (Manifold, lib3mf, lazy-union)
- `manifest.json` — exact versions, commits, file sizes, and SHA-256 checksums

This directory redistributes a GPL-2.0-or-later OpenSCAD binary. See
[`../../../THIRD_PARTY_NOTICES.md`](../../../THIRD_PARTY_NOTICES.md) for the license
notice, corresponding source links and full license text (also served at
`/third-party-notices.html` and linked from the site footer).
