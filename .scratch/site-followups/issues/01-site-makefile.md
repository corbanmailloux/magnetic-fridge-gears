# 01: Site Makefile

**What to build:** A Makefile in the site directory that gives one-command access to the site workflow: install dependencies, run the dev server, build and preview production, run tests and checks, verify (tests + typecheck + production build), regenerate preset thumbnails, rebuild the vendored OpenSCAD WASM, and refresh the site (`update`: clean dependency install, regenerate thumbnails, fresh production build). Also provide a default help target listing targets with short descriptions; it must work from the repo root as `make -C site <target>` and be documented in the site and root READMEs.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] `make help` (or bare `make`) prints available targets with concise descriptions and marks phony targets.
- [ ] Targets cover install, dev, build, preview, test, check, verify, thumbnails, wasm, and update; they delegate to or produce the same results as the existing npm scripts and OpenSCAD commands.
- [ ] `make test`, `make check`, `make build`, and `make verify` pass; `make dev` and `make preview` start the servers; `make thumbnails` regenerates deterministic thumbnails; `make wasm` invokes the documented Docker rebuild; `make update` refreshes dependencies, regenerates thumbnails, and produces a fresh production build without requiring Docker or a WASM rebuild.
- [ ] Site README and root README document the Makefile targets and `make -C site` usage; existing npm commands remain valid.

## Comments

- **Completion (2026-12-23, branch `lane-01-site-makefile`, commit `ed40b6a`):**
  Added `site/Makefile` with phony targets `help` (default), `install`, `dev`, `build`,
  `preview`, `test`, `check`, `verify`, `thumbnails`, `wasm`, and `update`. `help` lists
  targets, descriptions, and marks them as phony; `NPM` overrides the npm executable,
  `OPENSCAD` passes through to the thumbnail script, and `WASM_BUILD_ROOT` passes through
  to the WASM rebuild. `preview` builds before serving `dist/`; `verify` runs
  `test check build`; `update` runs a clean `npm ci`, regenerates thumbnails, and runs
  `verify` without Docker or a WASM rebuild. Documented the targets, `make -C site` usage,
  and overrides in `site/README.md` and the root `README.md`; existing npm scripts remain
  valid.
- **Verification (from the worktree root):**
  - `make -C site help` and bare `make -C site` → printed targets, descriptions, phony markers.
  - `make -C site test` → 21 files / 132 tests passed.
  - `make -C site check` → 0 errors, 0 warnings.
  - `make -C site build` → production build succeeded in `dist/`.
  - `make -C site verify` → test + check + build passed.
  - `make -C site thumbnails` → rendered all 8 preset thumbnails; SHA-256 hashes of
    `site/public/presets/*.png` unchanged before/after.
  - `make -C site update` → `npm ci`, thumbnails, and verify passed; thumbnail hashes
    still unchanged.
  - `make -C site dev` → started Vite (port 5174 because 5173 was occupied by another
    checkout's server), HTTP 200 + expected title, shut down cleanly.
  - `make -C site preview` → built, served HTTP 200 + expected title on 4173, shut down
    cleanly.
  - `make -n -C site wasm` → prints `npm run rebuild:wasm`; full Docker rebuild not run
    (as instructed).
- **Review:** `code-review` skill run inline (no sub-agent tool available): Standards and
  Spec axes both clean; no follow-ups.
- **Follow-ups:** none.
