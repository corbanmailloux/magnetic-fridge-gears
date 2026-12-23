import type { ParameterOverrides, ParameterValue } from '../openscad/types';
import {
  GENERATOR_PARAMETER_LIST,
  defaultParameterValues,
  type ParameterValues,
} from './metadata';
import {
  ADVANCED_PARAMETER_OVERLAY,
  MAIN_PARAMETER_OVERLAY,
  VIEWPORT_OWNED_PARAMETERS,
} from './overlay';
import type { GeneratorParameter } from './parser';

const NUMBER_VALUE = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const HEX_COLOR = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/;

function isViewportOwned(name: string): boolean {
  return VIEWPORT_OWNED_PARAMETERS.has(name);
}

function isColorParameter(name: string): boolean {
  return (
    MAIN_PARAMETER_OVERLAY[name]?.control === 'color' ||
    ADVANCED_PARAMETER_OVERLAY[name]?.control === 'color'
  );
}

function normalizeColor(raw: string): string | undefined {
  const match = HEX_COLOR.exec(raw.trim().toLowerCase());
  if (!match) {
    return undefined;
  }
  const hex =
    match[1].length === 3
      ? [...match[1]].map((character) => character + character).join('')
      : match[1];
  return `#${hex}`;
}

/**
 * Validate and coerce one raw string value for an exposed generator
 * parameter against its parsed metadata. Returns undefined when the value is
 * malformed for its parameter type (enum option, boolean, number or color).
 */
export function parseParameterValue(
  name: string,
  raw: string,
  parameter: GeneratorParameter,
): ParameterValue | undefined {
  if (parameter.enumOptions) {
    const value = raw.trim();
    return parameter.enumOptions.includes(value) ? value : undefined;
  }
  if (parameter.type === 'boolean') {
    if (raw === 'true') {
      return true;
    }
    if (raw === 'false') {
      return false;
    }
    return undefined;
  }
  if (parameter.type === 'number') {
    const value = raw.trim();
    if (!NUMBER_VALUE.test(value)) {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  if (isColorParameter(name)) {
    return normalizeColor(raw);
  }
  return raw.length > 0 ? raw : undefined;
}

function sameValue(left: ParameterValue, right: ParameterValue): boolean {
  return left === right;
}

/**
 * Read known generator parameters from a query string, validating and coercing
 * each value against its parsed metadata. Malformed values are ignored and
 * fall back to the generator default.
 */
export function parseParameterValues(search: string): ParameterValues {
  const values = defaultParameterValues();
  const params = new URLSearchParams(search);
  for (const parameter of GENERATOR_PARAMETER_LIST) {
    if (isViewportOwned(parameter.name)) {
      continue;
    }
    const raw = params.get(parameter.name);
    if (raw === null) {
      continue;
    }
    const parsed = parseParameterValue(parameter.name, raw, parameter);
    if (parsed !== undefined) {
      values[parameter.name] = parsed;
    }
  }
  return values;
}

/** Non-default parameter values, excluding viewport-owned parameters. */
export function parameterOverrides(values: ParameterValues): ParameterOverrides {
  const overrides: ParameterOverrides = {};
  for (const parameter of GENERATOR_PARAMETER_LIST) {
    if (isViewportOwned(parameter.name)) {
      continue;
    }
    const value = values[parameter.name];
    if (value === undefined) {
      continue;
    }
    if (!sameValue(value, parameter.defaultValue)) {
      overrides[parameter.name] = value;
    }
  }
  return overrides;
}

function formatQueryValue(name: string, value: ParameterValue): string {
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  if (typeof value === 'number') {
    return String(value);
  }
  if (isColorParameter(name)) {
    return normalizeColor(value) ?? value;
  }
  return value;
}

/**
 * Return the query string for the parameter values (leading `?` or empty),
 * omitting defaults and preserving `tab` plus any unrelated query parameters.
 */
export function searchWithParameters(search: string, values: ParameterValues): string {
  const params = new URLSearchParams(search);
  for (const parameter of GENERATOR_PARAMETER_LIST) {
    if (!isViewportOwned(parameter.name)) {
      params.delete(parameter.name);
    }
  }
  for (const [name, value] of Object.entries(parameterOverrides(values))) {
    params.set(name, formatQueryValue(name, value));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function sameParameterValues(left: ParameterValues, right: ParameterValues): boolean {
  for (const parameter of GENERATOR_PARAMETER_LIST) {
    if (isViewportOwned(parameter.name)) {
      continue;
    }
    if (left[parameter.name] !== right[parameter.name]) {
      return false;
    }
  }
  return true;
}
