import type { ExportFormat, ParameterOverrides, ParameterValue, PartName } from './types';

export const GENERATOR_FILENAME = 'magnet_gear_generator.scad';
export const INPUT_PATH = `/${GENERATOR_FILENAME}`;

export interface OpenScadArgsOptions {
  part: PartName;
  format: ExportFormat;
  overrides?: ParameterOverrides;
  lazyUnion?: boolean;
}

/** Format a parameter value as an OpenSCAD `-D` expression value. */
export function formatParameterValue(value: ParameterValue): string {
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Cannot pass non-finite number to OpenSCAD: ${value}`);
    }
    return String(value);
  }
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
  return `"${escaped}"`;
}

export function outputPathFor(format: ExportFormat): string {
  return `/out.${format}`;
}

/**
 * Build the argv passed to OpenSCAD's callMain for a part render.
 * `part` always controls the requested output and cannot be overridden.
 */
export function buildOpenScadArgs(options: OpenScadArgsOptions): string[] {
  const { part, format, overrides = {} } = options;
  if (!part) {
    throw new Error('A part name is required');
  }
  const lazyUnion = options.lazyUnion ?? format === '3mf';
  const args: string[] = ['--backend=Manifold'];
  if (lazyUnion) {
    args.push('--enable', 'lazy-union');
  }
  args.push('-D', `part=${formatParameterValue(part)}`);
  for (const [name, value] of Object.entries(overrides)) {
    if (name === 'part') {
      continue;
    }
    args.push('-D', `${name}=${formatParameterValue(value)}`);
  }
  args.push('-o', outputPathFor(format), INPUT_PATH);
  return args;
}
