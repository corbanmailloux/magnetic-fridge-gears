# 01: Site Makefile

**What to build:** A Makefile in the site directory that gives one-command access to the site workflow: install dependencies, run the dev server, build and preview production, run tests and checks, verify (tests + typecheck + production build), regenerate preset thumbnails, rebuild the vendored OpenSCAD WASM, and refresh the site (`update`: clean dependency install, regenerate thumbnails, fresh production build). Also provide a default help target listing targets with short descriptions; it must work from the repo root as `make -C site <target>` and be documented in the site and root READMEs.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `make help` (or bare `make`) prints available targets with concise descriptions and marks phony targets.
- [ ] Targets cover install, dev, build, preview, test, check, verify, thumbnails, wasm, and update; they delegate to or produce the same results as the existing npm scripts and OpenSCAD commands.
- [ ] `make test`, `make check`, `make build`, and `make verify` pass; `make dev` and `make preview` start the servers; `make thumbnails` regenerates deterministic thumbnails; `make wasm` invokes the documented Docker rebuild; `make update` refreshes dependencies, regenerates thumbnails, and produces a fresh production build without requiring Docker or a WASM rebuild.
- [ ] Site README and root README document the Makefile targets and `make -C site` usage; existing npm commands remain valid.
