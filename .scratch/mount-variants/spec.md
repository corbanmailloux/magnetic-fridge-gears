# Mount variants: magnet base styles and center post styles

Goal: add discrete, combinable options to the generator and web configurator:

- `magnet_mount_style`: `enclosed` (default, existing paused-print pockets) or
  `press_in` (open-top cylindrical magnet holes with an outer-edge vent/glue relief
  slot and a slight inner-edge retention roof, inspired by
  `Alternate Options - Inputs/Mount - Clip Post - Magnet Holes.step`).
- `center_post_style`: `screwed` (default, existing post + cap + M3 screw), `clip`
  (two-arm slotted snap post, no cap and no screw, inspired by
  `Alternate Options - Inputs/Mount - Enclosed - Clip Post.step`), or `solid` (existing
  toothed post and cap without screw holes, for a glue-on cap).

Defaults preserve the current geometry exactly. All combinations render a valid mount,
gear, assembly/cross-section/exploded previews and print plate; clip runs omit cap and
screw, solid runs omit screw holes and the screw. Site main controls get a Mount group
with the two style choices and the important clip fit controls; secondary parameters
live in the Advanced panel.

## Implementation issues

1. SCAD geometry + parameters + assertions for press-in magnet holes.
2. SCAD geometry + parameters + assertions for clip and solid center posts, plus
   conditional cap/screw emission, exploded view and print plate layout.
3. Site metadata, main/advanced controls, option labels, print-plate 3MF handling
   without a cap, presets/fixtures/tests, docs.
4. Validation: existing checks + sweep over the 2 x 3 combinations and invalid inputs.
