import { describe, expect, it } from 'vitest';
import {
  MAIN_CONTROL_GROUPS,
  isMainControlVisible,
  type MainControl,
} from '../src/lib/parameters/controls';
import { defaultParameterValues, GENERATOR_PARAMETER_LIST } from '../src/lib/parameters/metadata';
import { parametersPaneState } from '../src/lib/parameters/pane';

function allMainControls(): MainControl[] {
  return MAIN_CONTROL_GROUPS.flatMap((group) => group.controls);
}

describe('main parameter controls', () => {
  it('covers the agreed main control set in generator metadata order', () => {
    expect(MAIN_CONTROL_GROUPS.map((group) => group.id)).toEqual([
      'gear',
      'mount',
      'magnets',
      'pattern',
      'crank',
      'finger-hole',
    ]);
    expect(MAIN_CONTROL_GROUPS.flatMap((group) => group.controls.map((c) => c.name))).toEqual([
      'gear_teeth',
      'gear_thickness',
      'magnet_mount_style',
      'press_in_vent_slots',
      'press_in_retention_roof',
      'press_in_roof_clearance',
      'center_post_style',
      'center_post_slot_width',
      'clip_barb_depth',
      'magnet_size',
      'magnet_diameter',
      'magnet_thickness',
      'magnet_hole_diameter_offset',
      'gear_pattern',
      'gear_pattern_depth',
      'pattern_body_preview_color',
      'pattern_color_1_preview_color',
      'pattern_color_2_preview_color',
      'crank_enabled',
      'crank_style',
      'finger_hole_enabled',
      'finger_hole_count',
      'finger_hole_diameter',
    ]);
  });

  it('uses generator descriptions and defaults through the parsed metadata', () => {
    const defaults = defaultParameterValues();
    const byName = new Map(
      allMainControls().map((control) => [control.name, control] as const),
    );
    const generatorNames = new Set(GENERATOR_PARAMETER_LIST.map((parameter) => parameter.name));

    for (const control of allMainControls()) {
      expect(generatorNames.has(control.name)).toBe(true);
      expect(control.description.length).toBeGreaterThan(0);
      expect(defaults[control.name]).toBeDefined();
    }

    expect(byName.get('gear_teeth')).toMatchObject({
      label: 'Gear teeth',
      unit: 'teeth',
      control: 'slider',
      min: 6,
      max: 40,
      step: 1,
      description: 'Number of teeth',
    });
    expect(byName.get('gear_thickness')).toMatchObject({
      unit: 'mm',
      control: 'slider',
    });
    expect(byName.get('magnet_mount_style')).toMatchObject({
      label: 'Magnet mount',
      control: 'segmented',
      options: ['enclosed', 'press_in'],
    });
    expect(byName.get('press_in_vent_slots')).toMatchObject({
      label: 'Press-in vent slots',
      control: 'toggle',
    });
    expect(byName.get('press_in_retention_roof')).toMatchObject({
      label: 'Press-in retention roof',
      control: 'toggle',
    });
    expect(byName.get('press_in_roof_clearance')).toMatchObject({
      label: 'Retention roof clearance',
      control: 'slider',
      unit: 'mm',
      min: 0.2,
    });
    expect(byName.get('center_post_style')).toMatchObject({
      label: 'Center post',
      control: 'segmented',
      options: ['screwed', 'clip', 'solid'],
    });
    expect(byName.get('center_post_slot_width')).toMatchObject({
      label: 'Clip slot width',
      control: 'slider',
      unit: 'mm',
    });
    expect(byName.get('clip_barb_depth')).toMatchObject({
      label: 'Clip barb depth',
      control: 'slider',
      unit: 'mm',
    });
    expect(byName.get('magnet_size')).toMatchObject({
      label: 'Magnet size',
      control: 'select',
      options: ['10x2', '10x3', '8x2', '8x3', 'custom'],
    });
    expect(byName.get('magnet_hole_diameter_offset')).toMatchObject({
      label: 'Magnet hole diameter offset',
      control: 'slider',
      unit: 'mm',
      min: -2,
      max: 2,
    });
    expect(byName.get('magnet_diameter')).toMatchObject({
      control: 'slider',
      unit: 'mm',
    });
    expect(byName.get('magnet_thickness')).toMatchObject({
      control: 'slider',
      unit: 'mm',
    });
    expect(byName.get('gear_pattern')?.options).toEqual([
      'none',
      'spiral',
      'radioactive',
      'eccentric',
      'pinwheel',
      'sunburst',
      'rosette',
      'cog',
    ]);
    expect(byName.get('crank_style')?.options).toEqual(['original', 'stubby', 'hex']);
    expect(byName.get('pattern_body_preview_color')?.control).toBe('color');
    expect(byName.get('finger_hole_diameter')?.unit).toBe('mm');
  });

  it('shows style-dependent and feature-dependent controls contextually', () => {
    const defaults = defaultParameterValues();
    const byName = new Map(
      allMainControls().map((control) => [control.name, control] as const),
    );

    expect(isMainControlVisible(byName.get('magnet_mount_style')!, defaults)).toBe(true);
    expect(isMainControlVisible(byName.get('press_in_vent_slots')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('press_in_retention_roof')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('press_in_roof_clearance')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('center_post_style')!, defaults)).toBe(true);
    expect(isMainControlVisible(byName.get('center_post_slot_width')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('clip_barb_depth')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('gear_pattern')!, defaults)).toBe(true);
    expect(isMainControlVisible(byName.get('gear_pattern_depth')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('magnet_size')!, defaults)).toBe(true);
    expect(isMainControlVisible(byName.get('magnet_hole_diameter_offset')!, defaults)).toBe(true);
    expect(isMainControlVisible(byName.get('magnet_diameter')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('magnet_thickness')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('pattern_color_1_preview_color')!, defaults)).toBe(
      false,
    );
    expect(isMainControlVisible(byName.get('crank_style')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('finger_hole_count')!, defaults)).toBe(false);
    expect(isMainControlVisible(byName.get('finger_hole_diameter')!, defaults)).toBe(false);

    const pressInValues = { ...defaults, magnet_mount_style: 'press_in' };
    expect(isMainControlVisible(byName.get('press_in_vent_slots')!, pressInValues)).toBe(true);
    expect(isMainControlVisible(byName.get('press_in_retention_roof')!, pressInValues)).toBe(true);
    expect(isMainControlVisible(byName.get('press_in_roof_clearance')!, pressInValues)).toBe(true);

    const clipValues = { ...defaults, center_post_style: 'clip' };
    expect(isMainControlVisible(byName.get('center_post_slot_width')!, clipValues)).toBe(true);
    expect(isMainControlVisible(byName.get('clip_barb_depth')!, clipValues)).toBe(true);

    const enabled = {
      ...defaults,
      magnet_size: 'custom',
      gear_pattern: 'spiral',
      crank_enabled: true,
      finger_hole_enabled: true,
    };
    for (const name of [
      'magnet_diameter',
      'magnet_thickness',
      'gear_pattern_depth',
      'pattern_body_preview_color',
      'pattern_color_1_preview_color',
      'pattern_color_2_preview_color',
      'crank_style',
      'finger_hole_count',
      'finger_hole_diameter',
    ]) {
      expect(isMainControlVisible(byName.get(name)!, enabled)).toBe(true);
    }
  });
});

describe('collapsible parameters pane state', () => {
  it('starts expanded with the controls shown and an upward chevron', () => {
    expect(parametersPaneState(false)).toEqual({
      collapsed: false,
      ariaExpanded: true,
      toggleLabel: 'Collapse parameters',
      chevron: 'up',
      contentHidden: false,
    });
  });

  it('collapses to a compact header and restores', () => {
    const expanded = parametersPaneState(false);
    const collapsed = parametersPaneState(!expanded.collapsed);
    expect(collapsed).toEqual({
      collapsed: true,
      ariaExpanded: false,
      toggleLabel: 'Expand parameters',
      chevron: 'down',
      contentHidden: true,
    });
    expect(parametersPaneState(!collapsed.collapsed)).toEqual(expanded);
  });
});
