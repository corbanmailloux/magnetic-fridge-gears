import type { ParameterValue } from '../openscad/types';

export type MainControlKind = 'slider' | 'segmented' | 'select' | 'toggle' | 'color';

export type MainParameterGroupId = 'gear' | 'pattern' | 'crank' | 'finger-hole';

export interface ParameterVisibilityRule {
  parameter: string;
  equals?: ParameterValue;
  notEquals?: ParameterValue;
}

export interface ParameterOverlayEntry {
  label: string;
  group: MainParameterGroupId;
  control: MainControlKind;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  visibleWhen?: ParameterVisibilityRule;
}

export const MAIN_GROUP_ORDER: ReadonlyArray<{
  id: MainParameterGroupId;
  title: string;
}> = [
  { id: 'gear', title: 'Gear' },
  { id: 'pattern', title: 'Face pattern' },
  { id: 'crank', title: 'Crank' },
  { id: 'finger-hole', title: 'Finger hole' },
];

/**
 * Hand-authored presentation metadata for the always-visible main controls:
 * friendly labels, units, grouping, control types, slider bounds and
 * contextual visibility. Names, defaults, descriptions and enum options come
 * from the generator Customizer parser.
 */
export const MAIN_PARAMETER_OVERLAY: Readonly<Record<string, ParameterOverlayEntry>> = {
  gear_teeth: {
    label: 'Gear teeth',
    group: 'gear',
    control: 'slider',
    unit: 'teeth',
    min: 6,
    max: 40,
    step: 1,
  },
  gear_thickness: {
    label: 'Gear thickness',
    group: 'gear',
    control: 'slider',
    unit: 'mm',
    min: 1,
    max: 30,
    step: 0.5,
  },
  gear_pattern: {
    label: 'Face pattern',
    group: 'pattern',
    control: 'select',
  },
  gear_pattern_depth: {
    label: 'Pattern depth',
    group: 'pattern',
    control: 'slider',
    unit: 'mm',
    min: 0,
    max: 2,
    step: 0.05,
    visibleWhen: { parameter: 'gear_pattern', notEquals: 'none' },
  },
  pattern_body_preview_color: {
    label: 'Gear body color',
    group: 'pattern',
    control: 'color',
    visibleWhen: { parameter: 'gear_pattern', notEquals: 'none' },
  },
  pattern_color_1_preview_color: {
    label: 'Pattern color 1',
    group: 'pattern',
    control: 'color',
    visibleWhen: { parameter: 'gear_pattern', notEquals: 'none' },
  },
  pattern_color_2_preview_color: {
    label: 'Pattern color 2',
    group: 'pattern',
    control: 'color',
    visibleWhen: { parameter: 'gear_pattern', notEquals: 'none' },
  },
  crank_enabled: {
    label: 'Add crank',
    group: 'crank',
    control: 'toggle',
  },
  crank_style: {
    label: 'Crank style',
    group: 'crank',
    control: 'segmented',
    visibleWhen: { parameter: 'crank_enabled', equals: true },
  },
  finger_hole_enabled: {
    label: 'Add finger hole',
    group: 'finger-hole',
    control: 'toggle',
  },
  finger_hole_count: {
    label: 'Finger hole count',
    group: 'finger-hole',
    control: 'slider',
    unit: 'holes',
    min: 1,
    max: 12,
    step: 1,
    visibleWhen: { parameter: 'finger_hole_enabled', equals: true },
  },
  finger_hole_diameter: {
    label: 'Finger hole diameter',
    group: 'finger-hole',
    control: 'slider',
    unit: 'mm',
    min: 2,
    max: 30,
    step: 0.5,
    visibleWhen: { parameter: 'finger_hole_enabled', equals: true },
  },
};

/** Overlay parameter names in their generator-facing order for the main panel. */
export const MAIN_PARAMETER_NAMES: readonly string[] = [
  'gear_teeth',
  'gear_thickness',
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
];

/** Viewport navigation owns these generator parameters instead of the main panel. */
export const VIEWPORT_OWNED_PARAMETERS: ReadonlySet<string> = new Set([
  'part',
  'show_hardware',
]);
