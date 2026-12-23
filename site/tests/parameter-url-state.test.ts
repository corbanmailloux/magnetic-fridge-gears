import { describe, expect, it } from 'vitest';
import { defaultParameterValues } from '../src/lib/parameters/metadata';
import {
  parameterOverrides,
  parseParameterValues,
  sameParameterValues,
  searchWithParameters,
} from '../src/lib/parameters/url';

describe('parameter URL state', () => {
  it('starts from the generator defaults', () => {
    const values = parseParameterValues('');
    const defaults = defaultParameterValues();

    expect(values).toEqual(defaults);
    expect(values.gear_teeth).toBe(15);
    expect(values.gear_pattern).toBe('none');
    expect(values.crank_enabled).toBe(false);
    expect(values.finger_hole_enabled).toBe(false);
    expect(values.magnet_size).toBe('10x2');
    expect(values.magnet_hole_diameter_offset).toBe(0.1);
    expect(values.magnet_diameter).toBe(10);
    expect(values.magnet_thickness).toBe(2);
  });

  it('parses valid values and ignores malformed or unknown query values', () => {
    const values = parseParameterValues(
      '?gear_teeth=18&gear_thickness=12.5&magnet_size=8x3&magnet_hole_diameter_offset=-0.25&magnet_diameter=12.5&magnet_thickness=4.2&gear_pattern=spiral&crank_enabled=true&crank_style=stubby&finger_hole_enabled=false&pattern_body_preview_color=%23aBc123&tab=print-plate&unknown=1',
    );

    expect(values.gear_teeth).toBe(18);
    expect(values.gear_thickness).toBe(12.5);
    expect(values.magnet_size).toBe('8x3');
    expect(values.magnet_hole_diameter_offset).toBe(-0.25);
    expect(values.magnet_diameter).toBe(12.5);
    expect(values.magnet_thickness).toBe(4.2);
    expect(values.gear_pattern).toBe('spiral');
    expect(values.crank_enabled).toBe(true);
    expect(values.crank_style).toBe('stubby');
    expect(values.pattern_body_preview_color).toBe('#abc123');
    expect(values.finger_hole_enabled).toBe(false);

    const malformed = parseParameterValues(
      '?gear_teeth=nope&gear_thickness=Infinity&magnet_size=12x2&magnet_hole_diameter_offset=wide&magnet_diameter=thick&gear_pattern=zigzag&crank_enabled=maybe&crank_style=round&pattern_body_preview_color=red&mount_preview_color=orange&finger_hole_count=1.5.2',
    );
    expect(malformed.gear_teeth).toBe(15);
    expect(malformed.gear_thickness).toBe(10);
    expect(malformed.magnet_size).toBe('10x2');
    expect(malformed.magnet_hole_diameter_offset).toBe(0.1);
    expect(malformed.magnet_diameter).toBe(10);
    expect(malformed.gear_pattern).toBe('none');
    expect(malformed.crank_enabled).toBe(false);
    expect(malformed.crank_style).toBe('original');
    expect(malformed.pattern_body_preview_color).toBe('#3d7fb8');
    expect(malformed.mount_preview_color).toBe('#ea9e33');
    expect(malformed.finger_hole_count).toBe(1);
  });

  it('encodes only non-default parameters and preserves tab and unrelated query state', () => {
    const values = {
      ...defaultParameterValues(),
      gear_teeth: 18,
      gear_pattern: 'spiral',
      crank_enabled: true,
      pattern_color_2_preview_color: '#ABCDEF',
      mount_preview_color: '#aBc123',
      crank_insert_preview_color: '#123abc',
    };

    const search = searchWithParameters('?tab=print-plate&utm_source=share', values);
    const params = new URLSearchParams(search);

    expect(params.get('tab')).toBe('print-plate');
    expect(params.get('utm_source')).toBe('share');
    expect(params.get('gear_teeth')).toBe('18');
    expect(params.get('gear_pattern')).toBe('spiral');
    expect(params.get('crank_enabled')).toBe('true');
    expect(params.get('pattern_color_2_preview_color')).toBe('#abcdef');
    expect(params.get('mount_preview_color')).toBe('#abc123');
    expect(params.get('crank_insert_preview_color')).toBe('#123abc');
    expect(params.has('gear_thickness')).toBe(false);
    expect(params.has('crank_style')).toBe(false);
  });

  it('drops malformed known parameters when writing canonical state', () => {
    const values = parseParameterValues('?gear_teeth=nope&gear_pattern=spiral&tab=assembly');
    const search = searchWithParameters('?gear_teeth=nope&gear_pattern=spiral&tab=assembly', values);
    const params = new URLSearchParams(search);

    expect(params.get('gear_teeth')).toBeNull();
    expect(params.get('gear_pattern')).toBe('spiral');
    expect(params.get('tab')).toBe('assembly');
  });

  it('round-trips configurations through the URL', () => {
    const original = {
      ...defaultParameterValues(),
      gear_teeth: 21,
      gear_thickness: 14.5,
      magnet_size: 'custom',
      magnet_hole_diameter_offset: -0.3,
      magnet_diameter: 12,
      magnet_thickness: 3.5,
      gear_pattern: 'rosette',
      gear_pattern_depth: 1.2,
      pattern_body_preview_color: '#112233',
      pattern_color_1_preview_color: '#445566',
      pattern_color_2_preview_color: '#778899',
      crank_enabled: true,
      crank_style: 'hex',
      finger_hole_enabled: true,
      finger_hole_count: 3,
      finger_hole_diameter: 12.5,
      mount_preview_color: '#112233',
      cap_preview_color: '#445566',
      crank_handle_preview_color: '#778899',
      crank_insert_preview_color: '#aabbcc',
    };

    const search = searchWithParameters('?tab=print-plate', original);
    const restored = parseParameterValues(search);

    expect(restored).toEqual(original);
    expect(sameParameterValues(restored, original)).toBe(true);
    expect(new URLSearchParams(search).get('tab')).toBe('print-plate');
  });

  it('builds render overrides without viewport-owned parameters', () => {
    const values = {
      ...defaultParameterValues(),
      part: 'print_plate',
      show_hardware: false,
      curve_segments: 64,
      gear_teeth: 18,
      crank_enabled: true,
    };

    expect(parameterOverrides(values)).toEqual({
      curve_segments: 64,
      gear_teeth: 18,
      crank_enabled: true,
    });
  });

  it('compares parameter values for popstate updates', () => {
    const defaults = defaultParameterValues();
    const changed = { ...defaults, gear_teeth: 20 };

    expect(sameParameterValues(defaults, defaultParameterValues())).toBe(true);
    expect(sameParameterValues(defaults, changed)).toBe(false);
  });
});
