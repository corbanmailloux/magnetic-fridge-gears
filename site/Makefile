# One-command access to the site workflow. Run from the repo root with
# `make -C site <target>`, or from this directory with `make <target>`.
#
# Variables:
#   NPM       npm executable (default: npm)
#   OPENSCAD  local OpenSCAD CLI for `make thumbnails`
#             (exported to the script; defaults to openscad on PATH or the macOS app)
#   WASM_BUILD_ROOT  build tree for `make wasm` (default: site/.wasm-build)

NPM ?= npm

.DEFAULT_GOAL := help
.NOTPARALLEL:

.PHONY: help install dev build preview test check verify thumbnails wasm update

help:
	@printf '%s\n' 'Magnetic Fridge Gears site — make targets'
	@printf '%s\n' ''
	@printf '%s\n' 'Usage: make -C site [target]    (default target: help)'
	@printf '%s\n' ''
	@printf '  %-12s %-6s %s\n' 'Target' 'Phony' 'Description'
	@printf '  %-12s %-6s %s\n' 'help' 'yes' 'Show this target list (default)'
	@printf '  %-12s %-6s %s\n' 'install' 'yes' 'Install dependencies with npm ci'
	@printf '  %-12s %-6s %s\n' 'dev' 'yes' 'Start the Vite dev server (http://127.0.0.1:5173/)'
	@printf '  %-12s %-6s %s\n' 'build' 'yes' 'Build the static production site into dist/'
	@printf '  %-12s %-6s %s\n' 'preview' 'yes' 'Build, then serve dist/ locally (http://127.0.0.1:4173/)'
	@printf '  %-12s %-6s %s\n' 'test' 'yes' 'Run the Vitest unit tests once'
	@printf '  %-12s %-6s %s\n' 'check' 'yes' 'Run Svelte and TypeScript checks'
	@printf '  %-12s %-6s %s\n' 'verify' 'yes' 'Run test, check and build'
	@printf '  %-12s %-6s %s\n' 'thumbnails' 'yes' 'Regenerate preset thumbnails with local OpenSCAD'
	@printf '  %-12s %-6s %s\n' 'wasm' 'yes' 'Rebuild the vendored OpenSCAD WASM (Docker + GNU make 4+)'
	@printf '  %-12s %-6s %s\n' 'update' 'yes' 'Clean install, regenerate thumbnails, then verify'
	@printf '%s\n' ''
	@printf '%s\n' 'Overrides: NPM=/path/to/npm  OPENSCAD=/path/to/OpenSCAD  WASM_BUILD_ROOT=/path/to/build'

install:
	$(NPM) ci

dev:
	$(NPM) run dev

build:
	$(NPM) run build

preview: build
	$(NPM) run preview

test:
	$(NPM) test

check:
	$(NPM) run check

verify: test check build

thumbnails:
	$(NPM) run thumbnails

wasm:
	$(NPM) run rebuild:wasm

update:
	$(MAKE) --no-print-directory install
	$(MAKE) --no-print-directory thumbnails
	$(MAKE) --no-print-directory verify
