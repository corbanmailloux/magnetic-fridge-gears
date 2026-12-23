# Magnetic Fridge Gears site

Svelte + Vite workbench for the `magnet_gear_generator.scad` generator.

```bash
cd site
npm install
npm run dev       # local dev server
npm test          # unit tests
npm run check     # Svelte + TypeScript checks
npm run build     # production build in dist/
```

## Presets

Preset gallery data lives in [`presets.json`](presets.json) in the
[OpenSCAD Customizer parameter-set format](https://en.wikibooks.org/wiki/OpenSCAD_User_Manual/Customizer#Parameter_sets)
(`fileFormatVersion: "1"`, `parameterSets` with string values), with a complete
value for every exposed generator parameter. The eight curated sets are Base,
Crank original, Crank stubby, Crank hex, Pattern spiral, Pattern radioactive,
Pattern rosette, and Finger hole.

The same file can be loaded in OpenSCAD directly with
`openscad -p site/presets.json -P "Pattern spiral" magnet_gear_generator.scad`
or copied next to the generator as `magnet_gear_generator.json` to load it in
the OpenSCAD Customizer preset list.

### Thumbnails and adding a preset

The site serves pre-rendered PNG thumbnails from `public/presets/<slug>.png`;
it has no runtime dependency on OpenSCAD. Regenerate them with the local
OpenSCAD CLI:

```bash
cd site
npm run thumbnails
# or: OPENSCAD=/path/to/OpenSCAD ./scripts/render-preset-thumbnails.sh
```

The script reads `presets.json`, renders each set against the repository
generator with the local OpenSCAD (`--render`, 480×360, orthographic camera),
and writes one image named by the shared slug rule (`Crank hex` →
`public/presets/crank-hex.png`). `OPENSCAD` overrides the CLI path; on macOS it
defaults to `/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD`, otherwise
`openscad` on `PATH`.

To add a future preset:

1. Add a complete parameter set under `parameterSets` in `presets.json` (copy
   an existing set and change values; every exposed generator parameter is
   required).
2. Optionally assign gallery grouping and ordering for the name in
   `src/lib/presets/presets.ts` (`PRESET_GROUP_ASSIGNMENTS`). Unassigned names
   appear in the fallback "More presets" section.
3. Run `npm run thumbnails`. Its thumbnail is generated as
   `public/presets/<slug>.png`; no site code changes are needed for the card
   to appear.
4. Run `npm test` to confirm the new set is complete and has a thumbnail.
