import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseGeneratorParameters } from '../src/lib/parameters/parser';
import fixture from './generator-parameters.fixture.json';

const generatorSource = readFileSync(
  new URL('../../magnet_gear_generator.scad', import.meta.url),
  'utf8',
);

describe('parseGeneratorParameters', () => {
  it('extracts every exposed Customizer parameter with default, description and enum options', () => {
    const parsed = parseGeneratorParameters(generatorSource);

    expect(parsed.groups).toEqual([
      'Part',
      'Mount - Base',
      'Mount - Center Post',
      'Bearing',
      'Gear',
      'Cap',
      'Features - Pattern',
      'Features - Crank',
      'Features - Finger Hole',
    ]);
    expect(parsed.parameters).toEqual(fixture);
    expect(parsed.parameters).toHaveLength(73);
  });

  it('sees every assignment in the exposed section of the real generator', () => {
    const visibleSource = generatorSource.split('/* [Hidden] */')[0];
    const exposedNames = [...visibleSource.matchAll(/^([A-Za-z_][A-Za-z0-9_]*)\s*=/gm)].map(
      (match) => match[1],
    );
    const parsed = parseGeneratorParameters(generatorSource);

    expect(parsed.parameters.map((parameter) => parameter.name)).toEqual(exposedNames);
    expect(parsed.parameters.every((parameter) => parameter.description.length > 0)).toBe(true);
    for (const parameter of parsed.parameters) {
      if (parameter.enumOptions) {
        expect(parameter.enumOptions).toContain(parameter.defaultValue);
      }
      expect(parameter.type).toBe(
        typeof parameter.defaultValue === 'number'
          ? 'number'
          : typeof parameter.defaultValue === 'boolean'
            ? 'boolean'
            : 'string',
      );
    }
  });

  it('keeps key main parameter metadata aligned with the generator contract', () => {
    const parsed = parseGeneratorParameters(generatorSource);
    const byName = new Map(parsed.parameters.map((parameter) => [parameter.name, parameter]));

    expect(byName.get('part')).toMatchObject({
      defaultValue: 'assembly',
      enumOptions: [
        'assembly',
        'assembly_section',
        'assembly_exploded',
        'mount',
        'cap',
        'gear',
        'gear_body',
        'gear_pattern_1',
        'gear_pattern_2',
        'crank_handle',
        'crank_insert',
        'print_plate',
        'print_plate_body',
        'print_plate_pattern_1',
        'print_plate_pattern_2',
      ],
    });
    expect(byName.get('gear_teeth')?.defaultValue).toBe(15);
    expect(byName.get('magnet_mount_style')).toMatchObject({
      defaultValue: 'enclosed',
      enumOptions: ['enclosed', 'press_in'],
    });
    expect(byName.get('center_post_style')).toMatchObject({
      defaultValue: 'screwed',
      enumOptions: ['screwed', 'clip', 'solid'],
    });
    expect(byName.get('center_post_slot_width')?.defaultValue).toBe(1.5);
    expect(byName.get('clip_barb_depth')?.defaultValue).toBe(0.7);
    expect(byName.get('press_in_vent_slots')?.defaultValue).toBe(true);
    expect(byName.get('press_in_vent_slot_length')?.defaultValue).toBe(0.6);
    expect(byName.get('press_in_retention_roof')?.defaultValue).toBe(true);
    expect(byName.get('press_in_roof_overhang')?.defaultValue).toBe(1.1);
    expect(byName.get('press_in_roof_clearance')?.defaultValue).toBe(0.4);
    expect(byName.get('press_in_roof_tip_thickness')?.defaultValue).toBe(0.16);
    expect(byName.get('gear_thickness')?.defaultValue).toBe(10);
    expect(byName.get('magnet_size')).toMatchObject({
      defaultValue: '10x2',
      enumOptions: ['10x2', '10x3', '8x2', '8x3', 'custom'],
    });
    expect(byName.get('magnet_diameter')?.defaultValue).toBe(10);
    expect(byName.get('magnet_thickness')?.defaultValue).toBe(2);
    expect(byName.get('magnet_hole_diameter_offset')?.defaultValue).toBe(0.1);
    expect(byName.get('magnet_bottom_wall_thickness')?.defaultValue).toBe(0.4);
    expect(byName.get('gear_pattern')).toMatchObject({
      defaultValue: 'none',
      enumOptions: [
        'none',
        'spiral',
        'radioactive',
        'eccentric',
        'pinwheel',
        'sunburst',
        'rosette',
        'cog',
      ],
    });
    expect(byName.get('gear_pattern_depth')?.defaultValue).toBe(0.8);
    expect(byName.get('pattern_body_preview_color')?.defaultValue).toBe('#3d7fb8');
    expect(byName.get('pattern_color_1_preview_color')?.defaultValue).toBe('#f2a65a');
    expect(byName.get('pattern_color_2_preview_color')?.defaultValue).toBe('#f4f1de');
    expect(byName.get('mount_preview_color')?.defaultValue).toBe('#ea9e33');
    expect(byName.get('cap_preview_color')?.defaultValue).toBe('#c64c42');
    expect(byName.get('crank_handle_preview_color')?.defaultValue).toBe('#669e5b');
    expect(byName.get('crank_insert_preview_color')?.defaultValue).toBe('#9e70bc');
    expect(byName.get('crank_enabled')?.defaultValue).toBe(false);
    expect(byName.get('crank_style')).toMatchObject({
      defaultValue: 'original',
      enumOptions: ['original', 'stubby', 'hex'],
    });
    expect(byName.get('finger_hole_enabled')?.defaultValue).toBe(false);
    expect(byName.get('finger_hole_count')?.defaultValue).toBe(1);
    expect(byName.get('finger_hole_diameter')?.defaultValue).toBe(15);
  });

  it('ignores hidden parameters and throws on unparsed exposed syntax', () => {
    const source = `/* [Gear] */
// Number of teeth
gear_teeth = 15;
/* [Hidden] */
// Hidden value
secret = 4;
derived = secret * 2;
`;
    const parsed = parseGeneratorParameters(source);
    expect(parsed.parameters).toEqual([
      {
        name: 'gear_teeth',
        group: 'Gear',
        description: 'Number of teeth',
        defaultValue: 15,
        type: 'number',
      },
    ]);

    expect(() =>
      parseGeneratorParameters(`/* [Gear] */
// Unsupported expression
gear_teeth = 3 * 5;
`),
    ).toThrow(/Unsupported parameter default/);
    expect(() =>
      parseGeneratorParameters(`/* [Gear] */
// Missing assignment
just some text
`),
    ).toThrow(/Unsupported Customizer line/);
    expect(() =>
      parseGeneratorParameters(`/* [Gear] */
gear_teeth = 15;
`),
    ).toThrow(/Missing description/);
  });
});
