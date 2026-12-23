import {
  GENERATOR_GROUPS,
  GENERATOR_PARAMETERS,
} from 'virtual:generator-parameters';
import type { ParameterValue } from '../openscad/types';
import type { GeneratorParameter } from './parser';

export type ParameterValues = Record<string, ParameterValue>;

export const GENERATOR_GROUP_NAMES: readonly string[] = GENERATOR_GROUPS;
export const GENERATOR_PARAMETER_LIST: readonly GeneratorParameter[] = GENERATOR_PARAMETERS;

export const GENERATOR_PARAMETERS_BY_NAME: ReadonlyMap<string, GeneratorParameter> = new Map(
  GENERATOR_PARAMETERS.map((parameter) => [parameter.name, parameter]),
);

export function defaultParameterValues(): ParameterValues {
  const values: ParameterValues = {};
  for (const parameter of GENERATOR_PARAMETERS) {
    values[parameter.name] = parameter.defaultValue;
  }
  return values;
}
