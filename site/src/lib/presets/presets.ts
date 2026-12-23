import presetFile from '../../../presets.json';
import type { ParameterValue } from '../openscad/types';
import {
  GENERATOR_PARAMETER_LIST,
  GENERATOR_PARAMETERS_BY_NAME,
  type ParameterValues,
} from '../parameters/metadata';
import type { GeneratorParameter } from '../parameters/parser';
import { parseParameterValue } from '../parameters/url';
import { presetSlug, presetThumbnailPath } from './naming.mjs';

export { presetSlug, presetThumbnailPath } from './naming.mjs';

export const PRESET_FILE_FORMAT_VERSION = '1';

export type PresetGroupId = 'base' | 'crank' | 'patterns' | 'finger-holes' | 'more';

export interface PresetGroupDefinition {
  id: PresetGroupId;
  title: string;
}

/**
 * Preset gallery sections in display order. ParameterSets JSON has no group
 * metadata, so grouping stays in presentation code; presets added to the
 * file without an assignment fall back to the last "More presets" section.
 */
export const PRESET_GROUP_ORDER: readonly PresetGroupDefinition[] = [
  { id: 'base', title: 'Base' },
  { id: 'crank', title: 'Crank' },
  { id: 'patterns', title: 'Face patterns' },
  { id: 'finger-holes', title: 'Finger holes' },
  { id: 'more', title: 'More presets' },
];

const PRESET_GROUP_ASSIGNMENTS: Readonly<Record<string, PresetGroupId>> = {
  Base: 'base',
  'Crank original': 'crank',
  'Crank stubby': 'crank',
  'Crank hex': 'crank',
  'Pattern spiral': 'patterns',
  'Pattern radioactive': 'patterns',
  'Pattern rosette': 'patterns',
  'Finger hole': 'finger-holes',
};

export interface Preset {
  name: string;
  values: ParameterValues;
  group: PresetGroupId;
  slug: string;
  thumbnailPath: string;
  thumbnailUrl: string;
}

export interface PresetGroup extends PresetGroupDefinition {
  presets: readonly Preset[];
}

export function presetGroupId(name: string): PresetGroupId {
  return PRESET_GROUP_ASSIGNMENTS[name] ?? 'more';
}

function presetThumbnailUrl(path: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}${path}`;
}

function parsePresetParameter(parameter: GeneratorParameter, raw: unknown): ParameterValue {
  if (typeof raw !== 'string') {
    throw new Error(`Preset parameter "${parameter.name}" must be a string`);
  }
  const parsed = parseParameterValue(parameter.name, raw, parameter);
  if (parsed === undefined) {
    throw new Error(
      `Invalid value for preset parameter "${parameter.name}": ${JSON.stringify(raw)}`,
    );
  }
  return parsed;
}

function parseParameterSet(name: string, raw: unknown): ParameterValues {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error(`Preset "${name}" must be a parameter object`);
  }
  const set = raw as Record<string, unknown>;
  for (const key of Object.keys(set)) {
    if (!GENERATOR_PARAMETERS_BY_NAME.has(key)) {
      throw new Error(`Preset "${name}" has unknown parameter "${key}"`);
    }
  }
  const values: ParameterValues = {};
  for (const parameter of GENERATOR_PARAMETER_LIST) {
    if (!Object.prototype.hasOwnProperty.call(set, parameter.name)) {
      throw new Error(`Preset "${name}" is missing parameter "${parameter.name}"`);
    }
    values[parameter.name] = parsePresetParameter(parameter, set[parameter.name]);
  }
  return values;
}

/**
 * Parse an OpenSCAD parameterSets JSON file into complete presets validated
 * against the generator's exposed Customizer parameters. Any missing,
 * unknown, mistyped or out-of-range value throws so drift is visible.
 */
export function parsePresetFile(raw: unknown): Preset[] {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('Preset file must be a JSON object');
  }
  const file = raw as { fileFormatVersion?: unknown; parameterSets?: unknown };
  if (file.fileFormatVersion !== PRESET_FILE_FORMAT_VERSION) {
    throw new Error(
      `Preset file fileFormatVersion must be "${PRESET_FILE_FORMAT_VERSION}"`,
    );
  }
  if (
    typeof file.parameterSets !== 'object' ||
    file.parameterSets === null ||
    Array.isArray(file.parameterSets)
  ) {
    throw new Error('Preset file parameterSets must be an object');
  }
  const parameterSets = file.parameterSets as Record<string, unknown>;
  const names = Object.keys(parameterSets);
  if (names.length === 0) {
    throw new Error('Preset file has no parameter sets');
  }

  const presets: Preset[] = [];
  const seenSlugs = new Set<string>();
  for (const name of names) {
    if (name.trim().length === 0) {
      throw new Error('Preset names must not be empty');
    }
    const slug = presetSlug(name);
    if (seenSlugs.has(slug)) {
      throw new Error(`Preset "${name}" has duplicate thumbnail slug "${slug}"`);
    }
    seenSlugs.add(slug);
    const thumbnailPath = presetThumbnailPath(name);
    presets.push({
      name,
      values: parseParameterSet(name, parameterSets[name]),
      group: presetGroupId(name),
      slug,
      thumbnailPath,
      thumbnailUrl: presetThumbnailUrl(thumbnailPath),
    });
  }
  return presets;
}

export function groupPresets(presets: readonly Preset[]): PresetGroup[] {
  return PRESET_GROUP_ORDER.map((definition) => ({
    ...definition,
    presets: presets.filter((preset) => preset.group === definition.id),
  })).filter((group) => group.presets.length > 0);
}

export function presetMatchesValues(
  preset: Pick<Preset, 'values'>,
  values: ParameterValues,
): boolean {
  for (const parameter of GENERATOR_PARAMETER_LIST) {
    if (preset.values[parameter.name] !== values[parameter.name]) {
      return false;
    }
  }
  return true;
}

export function findActivePreset(
  presets: readonly Preset[],
  values: ParameterValues,
): Preset | null {
  return presets.find((preset) => presetMatchesValues(preset, values)) ?? null;
}

export const PRESETS: readonly Preset[] = parsePresetFile(presetFile);
export const PRESET_GROUPS: readonly PresetGroup[] = groupPresets(PRESETS);
