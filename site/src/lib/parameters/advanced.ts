import {
  GENERATOR_PARAMETER_LIST,
  GENERATOR_PARAMETERS_BY_NAME,
} from './metadata';
import {
  ADVANCED_GROUP_ORDER,
  ADVANCED_PARAMETER_OVERLAY,
  MAIN_PARAMETER_NAMES,
  VIEWPORT_OWNED_PARAMETERS,
  type AdvancedControlKind,
  type AdvancedOverlayEntry,
} from './overlay';
import type { GeneratorParameter } from './parser';

export interface AdvancedControl {
  name: string;
  label: string;
  description: string;
  showDescription: boolean;
  control: AdvancedControlKind;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: readonly string[];
}

export interface AdvancedControlGroup {
  id: string;
  title: string;
  controls: AdvancedControl[];
}

const MAIN_PARAMETER_SET: ReadonlySet<string> = new Set(MAIN_PARAMETER_NAMES);

/**
 * Choose the compact control for an advanced parameter from its parsed
 * metadata: enums become selects, booleans become toggles, numbers become
 * number inputs. Unsupported exposed types fail loudly so generator drift is
 * visible instead of silently dropping a parameter.
 */
export function advancedControlKind(
  parameter: GeneratorParameter,
  overlayControl?: AdvancedOverlayEntry['control'],
): AdvancedControlKind {
  if (overlayControl === 'color') {
    if (parameter.type !== 'string') {
      throw new Error(`Color parameter "${parameter.name}" must be a string`);
    }
    return 'color';
  }
  if (parameter.enumOptions && parameter.enumOptions.length > 0) {
    return 'select';
  }
  if (parameter.type === 'boolean') {
    return 'toggle';
  }
  if (parameter.type === 'number') {
    return 'number';
  }
  throw new Error(`Unsupported advanced parameter type for "${parameter.name}"`);
}

function humanizeParameterName(name: string): string {
  const words = name.split('_').filter((word) => word.length > 0);
  if (words.length === 0) {
    return name;
  }
  const [first, ...rest] = words;
  return [first[0].toUpperCase() + first.slice(1), ...rest].join(' ');
}

function validateOverlay(): void {
  for (const name of Object.keys(ADVANCED_PARAMETER_OVERLAY)) {
    if (VIEWPORT_OWNED_PARAMETERS.has(name)) {
      throw new Error(`Advanced overlay must not include viewport-owned parameter "${name}"`);
    }
    if (MAIN_PARAMETER_SET.has(name)) {
      throw new Error(`Advanced overlay must not include main parameter "${name}"`);
    }
    if (!GENERATOR_PARAMETERS_BY_NAME.has(name)) {
      throw new Error(`Advanced overlay parameter "${name}" is not exposed by the generator`);
    }
    const overlayGroup = ADVANCED_PARAMETER_OVERLAY[name].group;
    if (overlayGroup && !ADVANCED_GROUP_ORDER.some((group) => group.id === overlayGroup)) {
      throw new Error(`Advanced overlay parameter "${name}" has unknown group "${overlayGroup}"`);
    }
  }
}

function buildAdvancedControlGroups(): AdvancedControlGroup[] {
  validateOverlay();

  const generatorGroupToId = new Map<string, string>();
  for (const group of ADVANCED_GROUP_ORDER) {
    if (group.generatorGroup) {
      generatorGroupToId.set(group.generatorGroup, group.id);
    }
  }

  const controlsByGroup = new Map<string, AdvancedControl[]>();
  const extraGroupTitles = new Map<string, string>();

  for (const parameter of GENERATOR_PARAMETER_LIST) {
    if (VIEWPORT_OWNED_PARAMETERS.has(parameter.name) || MAIN_PARAMETER_SET.has(parameter.name)) {
      continue;
    }
    const overlay = ADVANCED_PARAMETER_OVERLAY[parameter.name];
    let groupId: string;
    if (overlay?.group) {
      groupId = overlay.group;
    } else {
      const mapped = generatorGroupToId.get(parameter.group);
      if (mapped) {
        groupId = mapped;
      } else {
        // A future Customizer group still appears, in generator order, rather
        // than dropping its parameters.
        groupId = `customizer:${parameter.group}`;
        extraGroupTitles.set(groupId, parameter.group);
      }
    }
    const control: AdvancedControl = {
      name: parameter.name,
      label: overlay?.label ?? humanizeParameterName(parameter.name),
      description: parameter.description,
      showDescription: overlay?.showDescription === true,
      control: advancedControlKind(parameter, overlay?.control),
      ...(overlay?.unit === undefined ? {} : { unit: overlay.unit }),
      ...(overlay?.min === undefined ? {} : { min: overlay.min }),
      ...(overlay?.max === undefined ? {} : { max: overlay.max }),
      ...(overlay?.step === undefined ? {} : { step: overlay.step }),
      ...(parameter.enumOptions ? { options: parameter.enumOptions } : {}),
    };
    const controls = controlsByGroup.get(groupId) ?? [];
    controls.push(control);
    controlsByGroup.set(groupId, controls);
  }

  const groups: AdvancedControlGroup[] = [];
  for (const definition of ADVANCED_GROUP_ORDER) {
    const controls = controlsByGroup.get(definition.id);
    if (controls && controls.length > 0) {
      groups.push({ id: definition.id, title: definition.title, controls });
      controlsByGroup.delete(definition.id);
    }
  }
  for (const [groupId, controls] of controlsByGroup) {
    groups.push({
      id: groupId,
      title: extraGroupTitles.get(groupId) ?? groupId,
      controls,
    });
  }
  return groups;
}

export const ADVANCED_CONTROL_GROUPS: readonly AdvancedControlGroup[] =
  buildAdvancedControlGroups();
