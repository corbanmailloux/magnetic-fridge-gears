import { describe, expect, it } from 'vitest';
import {
  ADVANCED_CONTROL_GROUPS,
  advancedControlKind,
  type AdvancedControl,
} from '../src/lib/parameters/advanced';
import { MAIN_CONTROL_GROUPS } from '../src/lib/parameters/controls';
import {
  defaultParameterValues,
  GENERATOR_PARAMETER_LIST,
} from '../src/lib/parameters/metadata';
import { VIEWPORT_OWNED_PARAMETERS } from '../src/lib/parameters/overlay';
import {
  parameterOverrides,
  parseParameterValues,
  searchWithParameters,
} from '../src/lib/parameters/url';

function allAdvancedControls(): AdvancedControl[] {
  return ADVANCED_CONTROL_GROUPS.flatMap((group) => group.controls);
}

describe('advanced parameter controls', () => {
  it('places every exposed generator parameter in exactly one place', () => {
    const mainNames = MAIN_CONTROL_GROUPS.flatMap((group) =>
      group.controls.map((control) => control.name),
    );
    const advancedNames = allAdvancedControls().map((control) => control.name);
    const viewportNames = [...VIEWPORT_OWNED_PARAMETERS];
    const generatorNames = GENERATOR_PARAMETER_LIST.map((parameter) => parameter.name);

    expect(new Set(advancedNames).size).toBe(advancedNames.length);
    const all = [...mainNames, ...advancedNames, ...viewportNames];
    expect(new Set(all).size).toBe(all.length);
    expect([...all].sort()).toEqual([...generatorNames].sort());
  });

  it('mirrors generator Customizer groups with readable titles and a Render section', () => {
    expect(ADVANCED_CONTROL_GROUPS.map((group) => ({ id: group.id, title: group.title }))).toEqual([
      { id: 'render', title: 'Render' },
      { id: 'mount-base', title: 'Mount base' },
      { id: 'mount-center-post', title: 'Mount center post' },
      { id: 'bearing', title: 'Bearing' },
      { id: 'gear', title: 'Gear' },
      { id: 'cap', title: 'Cap' },
      { id: 'face-pattern', title: 'Face pattern' },
      { id: 'crank', title: 'Crank' },
      { id: 'finger-hole', title: 'Finger hole' },
    ]);

    const groupFor = (name: string) =>
      ADVANCED_CONTROL_GROUPS.find((group) =>
        group.controls.some((control) => control.name === name),
      )?.id;

    expect(ADVANCED_CONTROL_GROUPS[0].controls.map((control) => control.name)).toEqual([
      'curve_segments',
    ]);
    expect(groupFor('curve_segments')).toBe('render');
    expect(groupFor('mount_diameter')).toBe('mount-base');
    expect(
      ADVANCED_CONTROL_GROUPS.find((group) => group.id === 'mount-base')?.controls.map(
        (control) => control.name,
      ),
    ).toEqual([
      'mount_diameter',
      'mount_thickness',
      'num_magnets',
      'magnet_extra_height',
      'magnet_bottom_wall_thickness',
      'magnet_edge_distance',
      'press_in_vent_slot_width',
      'press_in_vent_slot_length',
      'press_in_vent_hole_diameter',
      'press_in_roof_overhang',
      'press_in_roof_thickness',
      'press_in_roof_tip_thickness',
      'mount_preview_color',
    ]);
    expect(
      ADVANCED_CONTROL_GROUPS.find((group) => group.id === 'mount-center-post')?.controls.map(
        (control) => control.name,
      ),
    ).toEqual([
      'clip_barb_angle',
      'clip_barb_catch_height',
      'clip_barb_lead_in_height',
      'clip_gear_clearance',
      'center_post_screw_hole_diameter',
      'center_post_screw_head_diameter',
      'center_post_screw_head_depth',
      'center_post_screw_head_taper_height',
    ]);
    expect(groupFor('center_post_screw_hole_diameter')).toBe('mount-center-post');
    expect(groupFor('bearing_od')).toBe('bearing');
    expect(groupFor('gear_module')).toBe('gear');
    expect(groupFor('cap_height')).toBe('cap');
    expect(groupFor('gear_pattern_line_width')).toBe('face-pattern');
    expect(groupFor('crank_hole_angle')).toBe('crank');
    expect(groupFor('finger_hole_chamfer')).toBe('finger-hole');
  });

  it('uses parsed descriptions, defaults, enum options, and overlay labels and units', () => {
    const defaults = defaultParameterValues();
    const parameters = new Map(
      GENERATOR_PARAMETER_LIST.map((parameter) => [parameter.name, parameter] as const),
    );

    expect(allAdvancedControls()).toHaveLength(49);
    for (const control of allAdvancedControls()) {
      const parameter = parameters.get(control.name);
      expect(parameter).toBeDefined();
      expect(control.description).toBe(parameter!.description);
      expect(control.description.length).toBeGreaterThan(0);
      expect(typeof control.showDescription).toBe('boolean');
      expect(control.label.length).toBeGreaterThan(0);
      expect(defaults[control.name]).toBe(parameter!.defaultValue);
      expect(control.options).toEqual(parameter!.enumOptions);
      expect(control.control).toBe(
        parameter!.enumOptions
          ? 'select'
          : parameter!.type === 'boolean'
            ? 'toggle'
            : parameter!.type === 'string'
              ? 'color'
              : 'number',
      );
    }

    const byName = new Map(
      allAdvancedControls().map((control) => [control.name, control] as const),
    );
    expect(byName.get('curve_segments')).toMatchObject({
      label: 'Curve segments',
      description: 'Facets per full circle; higher values give smoother curves but slower renders',
      control: 'number',
      unit: 'facets',
      min: 3,
      step: 1,
      showDescription: true,
    });
    expect(byName.get('mount_diameter')).toMatchObject({
      label: 'Mount diameter',
      unit: 'mm',
      control: 'number',
    });
    expect(byName.get('num_magnets')).toMatchObject({
      label: 'Number of magnets',
      unit: 'magnets',
      control: 'number',
      min: 1,
      step: 1,
    });
    expect(byName.get('crank_hole_angle')).toMatchObject({
      label: 'Crank hole angle',
      unit: 'deg',
      step: 1,
    });
    expect(byName.get('gear_module')?.unit).toBe('mm');
    expect(byName.get('finger_hole_chamfer')?.unit).toBe('mm');
    expect(byName.get('mount_preview_color')).toMatchObject({
      label: 'Mount color',
      control: 'color',
      description: 'Preview/export color of the mount base (hex)',
    });
    expect(byName.get('cap_preview_color')).toMatchObject({
      label: 'Cap color',
      control: 'color',
    });
    expect(byName.get('crank_handle_preview_color')).toMatchObject({
      label: 'Crank handle color',
      control: 'color',
    });
    expect(byName.get('crank_insert_preview_color')).toMatchObject({
      label: 'Crank insert color',
      control: 'color',
    });
  });

  it('shows helper descriptions only for non-obvious advanced controls', () => {
    const byName = new Map(
      allAdvancedControls().map((control) => [control.name, control] as const),
    );

    expect(byName.get('magnet_edge_distance')).toMatchObject({
      showDescription: true,
      description:
        'Distance inward from the outer edge of the mount to each magnet center',
    });
    expect(byName.get('mount_diameter')?.showDescription).toBe(false);
    expect(byName.get('bearing_od')?.showDescription).toBe(false);
    expect(byName.get('crank_stubby_cap_diameter')?.showDescription).toBe(false);
    expect(byName.get('finger_hole_edge_distance')).toMatchObject({
      showDescription: true,
      description: 'Distance inward from the tooth roots to each finger hole center',
    });
    expect(byName.get('cap_screw_hole_diameter')?.showDescription).toBe(true);
    expect(byName.get('screw_length')).toMatchObject({
      label: 'Screw length',
      unit: 'mm',
      step: 0.5,
      showDescription: true,
    });
    expect(byName.get('gear_module')?.showDescription).toBe(true);
  });

  it('chooses controls from parsed parameter types and enum options', () => {
    expect(
      advancedControlKind({
        name: 'example_toggle',
        group: 'Bearing',
        description: 'Example toggle',
        defaultValue: true,
        type: 'boolean',
      }),
    ).toBe('toggle');
    expect(
      advancedControlKind({
        name: 'example_select',
        group: 'Bearing',
        description: 'Example select',
        defaultValue: 'a',
        type: 'string',
        enumOptions: ['a', 'b'],
      }),
    ).toBe('select');
    expect(
      advancedControlKind({
        name: 'example_number',
        group: 'Bearing',
        description: 'Example number',
        defaultValue: 1,
        type: 'number',
      }),
    ).toBe('number');
    expect(
      advancedControlKind(
        {
          name: 'example_color',
          group: 'Bearing',
          description: 'Example color',
          defaultValue: '#aabbcc',
          type: 'string',
        },
        'color',
      ),
    ).toBe('color');
  });

  it('defaults advanced values from generator metadata and round-trips them through URL state', () => {
    const defaults = parseParameterValues('');
    expect(defaults.curve_segments).toBe(128);
    expect(defaults.mount_diameter).toBe(35);
    expect(defaults.crank_hole_angle).toBe(132);
    expect(defaults.finger_hole_chamfer).toBe(1.5);

    const configured = {
      ...defaultParameterValues(),
      curve_segments: 64,
      mount_diameter: 40,
      mount_thickness: 6.5,
      num_magnets: 4,
      crank_hole_angle: 90,
      cap_height: 7,
    };
    const search = searchWithParameters('?tab=print-plate', configured);
    const params = new URLSearchParams(search);

    expect(params.get('tab')).toBe('print-plate');
    expect(params.get('curve_segments')).toBe('64');
    expect(params.get('mount_diameter')).toBe('40');
    expect(params.get('crank_hole_angle')).toBe('90');
    expect(params.has('mount_thickness')).toBe(true);

    const restored = parseParameterValues(search);
    expect(restored).toEqual(configured);
    expect(parameterOverrides(restored)).toEqual({
      curve_segments: 64,
      mount_diameter: 40,
      mount_thickness: 6.5,
      num_magnets: 4,
      crank_hole_angle: 90,
      cap_height: 7,
    });

    const malformed = parseParameterValues(
      '?curve_segments=fast&mount_diameter=wide&num_magnets=3.5.1',
    );
    expect(malformed.curve_segments).toBe(128);
    expect(malformed.mount_diameter).toBe(35);
    expect(malformed.num_magnets).toBe(3);
  });
});
