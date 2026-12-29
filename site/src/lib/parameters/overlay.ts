import type { ParameterValue } from '../openscad/types';

export type MainControlKind = 'slider' | 'segmented' | 'select' | 'toggle' | 'color';

export type MainParameterGroupId = 'gear' | 'mount' | 'magnets' | 'pattern' | 'crank' | 'finger-hole';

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
  { id: 'mount', title: 'Mount' },
  { id: 'magnets', title: 'Magnets' },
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
  magnet_mount_style: {
    label: 'Magnet mount',
    group: 'mount',
    control: 'segmented',
  },
  press_in_vent_slots: {
    label: 'Press-in vent slots',
    group: 'mount',
    control: 'toggle',
    visibleWhen: { parameter: 'magnet_mount_style', equals: 'press_in' },
  },
  press_in_retention_roof: {
    label: 'Press-in retention roof',
    group: 'mount',
    control: 'toggle',
    visibleWhen: { parameter: 'magnet_mount_style', equals: 'press_in' },
  },
  press_in_roof_clearance: {
    label: 'Retention roof clearance',
    group: 'mount',
    control: 'slider',
    unit: 'mm',
    min: 0.2,
    max: 1.5,
    step: 0.05,
    visibleWhen: { parameter: 'magnet_mount_style', equals: 'press_in' },
  },
  center_post_style: {
    label: 'Center post',
    group: 'mount',
    control: 'segmented',
  },
  center_post_slot_width: {
    label: 'Clip slot width',
    group: 'mount',
    control: 'slider',
    unit: 'mm',
    min: 0.4,
    max: 5,
    step: 0.1,
    visibleWhen: { parameter: 'center_post_style', equals: 'clip' },
  },
  clip_barb_depth: {
    label: 'Clip barb depth',
    group: 'mount',
    control: 'slider',
    unit: 'mm',
    min: 0.1,
    max: 2,
    step: 0.05,
    visibleWhen: { parameter: 'center_post_style', equals: 'clip' },
  },
  magnet_size: {
    label: 'Magnet size',
    group: 'magnets',
    control: 'select',
  },
  magnet_diameter: {
    label: 'Magnet diameter',
    group: 'magnets',
    control: 'slider',
    unit: 'mm',
    min: 2,
    max: 20,
    step: 0.1,
    visibleWhen: { parameter: 'magnet_size', equals: 'custom' },
  },
  magnet_thickness: {
    label: 'Magnet thickness',
    group: 'magnets',
    control: 'slider',
    unit: 'mm',
    min: 0.5,
    max: 10,
    step: 0.1,
    visibleWhen: { parameter: 'magnet_size', equals: 'custom' },
  },
  magnet_hole_diameter_offset: {
    label: 'Magnet hole diameter offset',
    group: 'magnets',
    control: 'slider',
    unit: 'mm',
    min: -2,
    max: 2,
    step: 0.05,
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
];

/** Viewport navigation owns these generator parameters instead of the main panel. */
export const VIEWPORT_OWNED_PARAMETERS: ReadonlySet<string> = new Set([
  'part',
  'show_hardware',
]);

export type AdvancedControlKind = 'number' | 'select' | 'toggle' | 'color';

export interface AdvancedOverlayEntry {
  label: string;
  /** Override the parsed Customizer group, e.g. curve_segments lives under Render. */
  group?: string;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  /** Render a string parameter as a hex color picker. */
  control?: 'color';
  /** Show the parsed description as helper text below the control. */
  showDescription?: boolean;
}

export interface AdvancedGroupDefinition {
  id: string;
  title: string;
  /** Parsed Customizer group that feeds this section, when it mirrors one. */
  generatorGroup?: string;
}

/**
 * Collapsible Advanced section order. All sections except Render mirror a
 * generator Customizer group; Render collects render-quality settings such as
 * curve_segments.
 */
export const ADVANCED_GROUP_ORDER: readonly AdvancedGroupDefinition[] = [
  { id: 'render', title: 'Render' },
  { id: 'mount-base', title: 'Mount base', generatorGroup: 'Mount - Base' },
  { id: 'mount-center-post', title: 'Mount center post', generatorGroup: 'Mount - Center Post' },
  { id: 'bearing', title: 'Bearing', generatorGroup: 'Bearing' },
  { id: 'gear', title: 'Gear', generatorGroup: 'Gear' },
  { id: 'cap', title: 'Cap', generatorGroup: 'Cap' },
  { id: 'face-pattern', title: 'Face pattern', generatorGroup: 'Features - Pattern' },
  { id: 'crank', title: 'Crank', generatorGroup: 'Features - Crank' },
  { id: 'finger-hole', title: 'Finger hole', generatorGroup: 'Features - Finger Hole' },
];

/**
 * Optional presentation metadata for advanced controls: friendly labels,
 * units, number input steps/bounds and section overrides. Names, defaults,
 * descriptions and enum options come from the parsed generator metadata.
 */
export const ADVANCED_PARAMETER_OVERLAY: Readonly<Record<string, AdvancedOverlayEntry>> = {
  curve_segments: {
    label: 'Curve segments',
    group: 'render',
    unit: 'facets',
    min: 3,
    step: 1,
    showDescription: true,
  },

  press_in_vent_slot_width: {
    label: 'Vent slot width',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },
  press_in_vent_slot_length: {
    label: 'Vent slot length',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },
  press_in_vent_hole_diameter: {
    label: 'Vent hole diameter',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },
  press_in_roof_overhang: {
    label: 'Retention roof overhang',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },
  press_in_roof_tip_thickness: {
    label: 'Retention roof tip',
    unit: 'mm',
    step: 0.01,
    showDescription: true,
  },
  mount_diameter: { label: 'Mount diameter', unit: 'mm', step: 0.1 },
  mount_thickness: { label: 'Mount thickness', unit: 'mm', step: 0.1 },
  num_magnets: { label: 'Number of magnets', unit: 'magnets', min: 1, step: 1 },
  magnet_extra_height: {
    label: 'Magnet pocket extra height',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },
  magnet_bottom_wall_thickness: {
    label: 'Magnet bottom wall',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },
  magnet_edge_distance: {
    label: 'Magnet edge distance',
    unit: 'mm',
    step: 0.01,
    showDescription: true,
  },
  mount_preview_color: { label: 'Mount color', control: 'color' },

  clip_barb_angle: {
    label: 'Clip barb angle',
    unit: 'deg',
    step: 1,
    showDescription: true,
  },
  clip_barb_catch_height: {
    label: 'Clip catch height',
    unit: 'mm',
    step: 0.01,
    showDescription: true,
  },
  clip_barb_lead_in_height: {
    label: 'Clip lead-in height',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },
  clip_gear_clearance: {
    label: 'Clip gear clearance',
    unit: 'mm',
    step: 0.01,
    showDescription: true,
  },
  center_post_screw_hole_diameter: {
    label: 'Screw hole diameter',
    unit: 'mm',
    step: 0.1,
    showDescription: true,
  },
  center_post_screw_head_diameter: {
    label: 'Screw head pocket diameter',
    unit: 'mm',
    step: 0.1,
    showDescription: true,
  },
  center_post_screw_head_depth: {
    label: 'Screw head pocket depth',
    unit: 'mm',
    step: 0.1,
    showDescription: true,
  },
  center_post_screw_head_taper_height: {
    label: 'Screw head taper height',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },

  bearing_od: { label: 'Bearing outer diameter', unit: 'mm', step: 0.1 },
  bearing_id: {
    label: 'Bearing inner diameter',
    unit: 'mm',
    step: 0.1,
    showDescription: true,
  },
  bearing_thickness: { label: 'Bearing thickness', unit: 'mm', step: 0.1 },

  gear_module: {
    label: 'Module',
    unit: 'mm',
    step: 0.1,
    showDescription: true,
  },

  cap_height: { label: 'Cap height', unit: 'mm', step: 0.1 },
  cap_outer_diameter: { label: 'Cap outer diameter', unit: 'mm', step: 0.1 },
  cap_bottom_to_gear_face: {
    label: 'Cap gap to gear',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },
  cap_screw_hole_diameter: {
    label: 'Screw pilot hole diameter',
    unit: 'mm',
    step: 0.1,
    showDescription: true,
  },
  cap_preview_color: { label: 'Cap color', control: 'color' },
  screw_length: {
    label: 'Screw length',
    unit: 'mm',
    step: 0.5,
    showDescription: true,
  },

  gear_pattern_line_width: { label: 'Pattern line width', unit: 'mm', step: 0.05 },
  gear_pattern_rotation: { label: 'Pattern rotation', unit: 'deg', step: 1 },
  gear_pattern_margin: {
    label: 'Pattern margin',
    unit: 'mm',
    step: 0.05,
    showDescription: true,
  },

  crank_hole_edge_distance: {
    label: 'Crank edge distance',
    unit: 'mm',
    step: 0.01,
    showDescription: true,
  },
  crank_hole_angle: {
    label: 'Crank hole angle',
    unit: 'deg',
    step: 1,
    showDescription: true,
  },
  crank_handle_height: {
    label: 'Handle height',
    unit: 'mm',
    step: 0.1,
    showDescription: true,
  },
  crank_stubby_height: { label: 'Stubby height', unit: 'mm', step: 0.1 },
  crank_stubby_neck_diameter: { label: 'Stubby neck diameter', unit: 'mm', step: 0.1 },
  crank_stubby_cap_diameter: { label: 'Stubby cap diameter', unit: 'mm', step: 0.1 },
  crank_stubby_top_diameter: { label: 'Stubby top diameter', unit: 'mm', step: 0.1 },
  crank_hex_across_flats: {
    label: 'Hex across flats',
    unit: 'mm',
    step: 0.1,
    showDescription: true,
  },
  crank_hex_height: { label: 'Hex height', unit: 'mm', step: 0.1 },
  crank_handle_preview_color: { label: 'Crank handle color', control: 'color' },
  crank_insert_preview_color: { label: 'Crank insert color', control: 'color' },

  finger_hole_edge_distance: {
    label: 'Finger hole edge distance',
    unit: 'mm',
    step: 0.01,
    showDescription: true,
  },
  finger_hole_angle: {
    label: 'Finger hole angle',
    unit: 'deg',
    step: 1,
    showDescription: true,
  },
  finger_hole_chamfer: {
    label: 'Finger hole chamfer',
    unit: 'mm',
    step: 0.1,
    showDescription: true,
  },
};
