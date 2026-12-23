import type { ParameterOverrides } from '../openscad/types';

export type RenderQuality = 'reduced' | 'full';

/** Generator default `curve_segments`; full detail keeps the configured value. */
export const DEFAULT_CURVE_SEGMENTS = 128;

/** Reduced preview detail used while parameters are being adjusted. */
export const REDUCED_CURVE_SEGMENTS = 32;

function configuredCurveSegments(overrides: ParameterOverrides): number {
  const value = overrides.curve_segments;
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : DEFAULT_CURVE_SEGMENTS;
}

/**
 * Return the overrides for a render quality without mutating the input.
 * Full detail preserves the configured `curve_segments` (so the generator
 * default applies when it is absent); reduced detail caps it at 32.
 */
export function overridesForQuality(
  overrides: ParameterOverrides,
  quality: RenderQuality,
): ParameterOverrides {
  if (quality === 'full') {
    return { ...overrides };
  }
  return {
    ...overrides,
    curve_segments: Math.min(configuredCurveSegments(overrides), REDUCED_CURVE_SEGMENTS),
  };
}

/** Cache keys include quality so reduced and full results never collide. */
export function renderCacheKey(targetKey: string, quality: RenderQuality): string {
  return `${quality}:${targetKey}`;
}
