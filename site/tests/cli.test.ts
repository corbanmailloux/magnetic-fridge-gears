import { describe, expect, it } from 'vitest';
import {
  buildOpenScadArgs,
  formatParameterValue,
  GENERATOR_FILENAME,
  outputPathFor,
} from '../src/lib/openscad/cli';

describe('formatParameterValue', () => {
  it('formats booleans as OpenSCAD literals', () => {
    expect(formatParameterValue(true)).toBe('true');
    expect(formatParameterValue(false)).toBe('false');
  });

  it('formats finite numbers directly', () => {
    expect(formatParameterValue(32)).toBe('32');
    expect(formatParameterValue(12.5)).toBe('12.5');
  });

  it('rejects non-finite numbers', () => {
    expect(() => formatParameterValue(Number.NaN)).toThrow();
    expect(() => formatParameterValue(Number.POSITIVE_INFINITY)).toThrow();
  });

  it('quotes and escapes strings', () => {
    expect(formatParameterValue('print_plate')).toBe('"print_plate"');
    expect(formatParameterValue('a"b\\c\nd')).toBe('"a\\"b\\\\c\\nd"');
  });
});

describe('buildOpenScadArgs', () => {
  it('builds a default STL render with Manifold and no lazy-union', () => {
    expect(buildOpenScadArgs({ part: 'assembly', format: 'stl' })).toEqual([
      '--backend=Manifold',
      '-D',
      'part="assembly"',
      '-o',
      '/out.stl',
      `/${GENERATOR_FILENAME}`,
    ]);
  });

  it('enables lazy-union by default for raw 3MF exports', () => {
    expect(buildOpenScadArgs({ part: 'print_plate', format: '3mf' })).toEqual([
      '--backend=Manifold',
      '--enable',
      'lazy-union',
      '-D',
      'part="print_plate"',
      '-o',
      '/out.3mf',
      `/${GENERATOR_FILENAME}`,
    ]);
  });

  it('allows explicitly disabling lazy-union', () => {
    const args = buildOpenScadArgs({
      part: 'print_plate',
      format: '3mf',
      lazyUnion: false,
    });
    expect(args).not.toContain('lazy-union');
  });

  it('appends parameter overrides and lets the part argument win', () => {
    const args = buildOpenScadArgs({
      part: 'print_plate',
      format: 'stl',
      overrides: {
        part: 'assembly',
        curve_segments: 32,
        crank_enabled: true,
        gear_pattern: 'spiral',
      },
    });
    expect(args).toEqual([
      '--backend=Manifold',
      '-D',
      'part="print_plate"',
      '-D',
      'curve_segments=32',
      '-D',
      'crank_enabled=true',
      '-D',
      'gear_pattern="spiral"',
      '-o',
      '/out.stl',
      `/${GENERATOR_FILENAME}`,
    ]);
  });

  it('rejects an empty part name', () => {
    expect(() => buildOpenScadArgs({ part: '', format: 'stl' })).toThrow();
  });
});

describe('outputPathFor', () => {
  it('uses the requested format extension', () => {
    expect(outputPathFor('stl')).toBe('/out.stl');
    expect(outputPathFor('3mf')).toBe('/out.3mf');
  });
});
