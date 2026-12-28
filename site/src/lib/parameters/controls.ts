import {
  GENERATOR_PARAMETERS_BY_NAME,
  type ParameterValues,
} from './metadata';
import {
  MAIN_GROUP_ORDER,
  MAIN_PARAMETER_NAMES,
  MAIN_PARAMETER_OVERLAY,
  type MainControlKind,
  type ParameterVisibilityRule,
} from './overlay';
import type { ParameterValue } from '../openscad/types';

export interface MainControl {
  name: string;
  label: string;
  description: string;
  group: string;
  control: MainControlKind;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: readonly string[];
  visibleWhen?: ParameterVisibilityRule;
}

export interface MainControlGroup {
  id: string;
  title: string;
  controls: MainControl[];
}

function buildMainControlGroups(): MainControlGroup[] {
  const controlsByName = new Map<string, MainControl>();
  for (const name of MAIN_PARAMETER_NAMES) {
    const overlay = MAIN_PARAMETER_OVERLAY[name];
    if (!overlay) {
      throw new Error(`Missing overlay entry for main parameter "${name}"`);
    }
    const parameter = GENERATOR_PARAMETERS_BY_NAME.get(name);
    if (!parameter) {
      throw new Error(`Main parameter "${name}" is not exposed by the generator`);
    }
    if (overlay.control === 'slider') {
      if (parameter.type !== 'number') {
        throw new Error(`Slider parameter "${name}" must have a number default`);
      }
      if (
        overlay.min === undefined ||
        overlay.max === undefined ||
        overlay.step === undefined
      ) {
        throw new Error(`Slider parameter "${name}" is missing bounds or step`);
      }
      if (!(overlay.min < overlay.max) || overlay.step <= 0) {
        throw new Error(`Slider parameter "${name}" has invalid bounds or step`);
      }
    }
    if (overlay.control === 'toggle' && parameter.type !== 'boolean') {
      throw new Error(`Toggle parameter "${name}" must have a boolean default`);
    }
    if (overlay.control === 'segmented' || overlay.control === 'select') {
      if (!parameter.enumOptions || parameter.enumOptions.length === 0) {
        throw new Error(`Enum control parameter "${name}" has no generator enum options`);
      }
    }
    if (overlay.control === 'color' && parameter.type !== 'string') {
      throw new Error(`Color parameter "${name}" must have a string default`);
    }
    controlsByName.set(name, {
      name,
      label: overlay.label,
      description: parameter.description,
      group: overlay.group,
      control: overlay.control,
      ...(overlay.unit === undefined ? {} : { unit: overlay.unit }),
      ...(overlay.min === undefined ? {} : { min: overlay.min }),
      ...(overlay.max === undefined ? {} : { max: overlay.max }),
      ...(overlay.step === undefined ? {} : { step: overlay.step }),
      ...(parameter.enumOptions ? { options: parameter.enumOptions } : {}),
      ...(overlay.visibleWhen ? { visibleWhen: overlay.visibleWhen } : {}),
    });
  }
  return MAIN_GROUP_ORDER.map((group) => ({
    id: group.id,
    title: group.title,
    controls: MAIN_PARAMETER_NAMES.filter(
      (name) => MAIN_PARAMETER_OVERLAY[name].group === group.id,
    ).map((name) => controlsByName.get(name)!),
  })).filter((group) => group.controls.length > 0);
}

export const MAIN_CONTROL_GROUPS: readonly MainControlGroup[] = buildMainControlGroups();

export function isMainControlVisible(
  control: Pick<MainControl, 'visibleWhen'>,
  values: ParameterValues,
): boolean {
  const rule = control.visibleWhen;
  if (!rule) {
    return true;
  }
  const value = values[rule.parameter];
  if (rule.equals !== undefined && value !== rule.equals) {
    return false;
  }
  if (rule.notEquals !== undefined && value === rule.notEquals) {
    return false;
  }
  return true;
}

const OPTION_LABELS: Readonly<Record<string, string>> = {
  none: 'None',
  enclosed: 'Enclosed',
  press_in: 'Press-in',
  screwed: 'Back screwed',
  clip: 'Clip post',
  solid: 'Glue-on cap',
  '10x2': '10 × 2 mm',
  '10x3': '10 × 3 mm',
  '8x2': '8 × 2 mm',
  '8x3': '8 × 3 mm',
  original: 'Original',
  stubby: 'Stubby',
  hex: 'Hex',
  spiral: 'Spiral',
  radioactive: 'Radioactive',
  eccentric: 'Eccentric',
  pinwheel: 'Pinwheel',
  sunburst: 'Sunburst',
  rosette: 'Rosette',
  cog: 'Cog',
};

export function formatOptionLabel(value: ParameterValue): string {
  const text = String(value);
  const known = OPTION_LABELS[text];
  if (known) {
    return known;
  }
  return text.length > 0 ? text[0].toUpperCase() + text.slice(1) : text;
}
