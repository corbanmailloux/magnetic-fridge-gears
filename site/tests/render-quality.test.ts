import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CURVE_SEGMENTS,
  REDUCED_CURVE_SEGMENTS,
  overridesForQuality,
  renderCacheKey,
} from '../src/lib/render/quality';
import {
  assemblyRenderTarget,
  createRenderTarget,
  explodedRenderTarget,
  printPlateRenderTarget,
  sectionRenderTarget,
  stableOverridesKey,
} from '../src/lib/render/targets';

describe('render quality overrides', () => {
  it('caps reduced detail at 32 while preserving configured full detail', () => {
    expect(REDUCED_CURVE_SEGMENTS).toBe(32);
    expect(DEFAULT_CURVE_SEGMENTS).toBe(128);
    expect(overridesForQuality({}, 'reduced')).toEqual({ curve_segments: 32 });
    expect(overridesForQuality({}, 'full')).toEqual({});

    const configured = { gear_teeth: 18, curve_segments: 64 };
    expect(overridesForQuality(configured, 'reduced')).toEqual({
      gear_teeth: 18,
      curve_segments: 32,
    });
    expect(overridesForQuality(configured, 'full')).toEqual({
      gear_teeth: 18,
      curve_segments: 64,
    });

    // Reduced detail never raises a configuration already coarser than 32.
    expect(overridesForQuality({ curve_segments: 16 }, 'reduced')).toEqual({
      curve_segments: 16,
    });
    expect(overridesForQuality({ curve_segments: 16 }, 'full')).toEqual({
      curve_segments: 16,
    });
  });

  it('does not mutate the input overrides', () => {
    const input = { gear_teeth: 18, curve_segments: 64 };
    const reduced = overridesForQuality(input, 'reduced');

    expect(reduced).not.toBe(input);
    expect(input).toEqual({ gear_teeth: 18, curve_segments: 64 });
  });

  it('keys caches by target and quality', () => {
    expect(renderCacheKey('target-a', 'reduced')).not.toBe(
      renderCacheKey('target-a', 'full'),
    );
    expect(renderCacheKey('target-a', 'reduced')).not.toBe(
      renderCacheKey('target-b', 'reduced'),
    );
  });
});

describe('render targets', () => {
  it('builds stable keys regardless of override order', () => {
    expect(stableOverridesKey({ gear_teeth: 18, show_hardware: true })).toBe(
      stableOverridesKey({ show_hardware: true, gear_teeth: 18 }),
    );
    expect(createRenderTarget({ gear_teeth: 18, show_hardware: true }).key).toBe(
      createRenderTarget({ show_hardware: true, gear_teeth: 18 }).key,
    );
  });

  it('includes viewport-owned hardware in assembly targets but not print plate targets', () => {
    const overrides = { gear_teeth: 18 };
    const withHardware = assemblyRenderTarget(true, overrides);
    const withoutHardware = assemblyRenderTarget(false, overrides);

    expect(withHardware.overrides).toEqual({ gear_teeth: 18, show_hardware: true });
    expect(withoutHardware.overrides).toEqual({ gear_teeth: 18, show_hardware: false });
    expect(withHardware.key).not.toBe(withoutHardware.key);
    expect(sectionRenderTarget(true, overrides)).toEqual(withHardware);
    expect(sectionRenderTarget(false, overrides)).toEqual(withoutHardware);
    expect(explodedRenderTarget(true, overrides)).toEqual(withHardware);
    expect(explodedRenderTarget(false, overrides)).toEqual(withoutHardware);
    expect(printPlateRenderTarget(overrides)).toEqual({
      key: createRenderTarget(overrides).key,
      overrides: { gear_teeth: 18 },
    });
  });

  it('snapshots overrides so later mutations cannot change a target', () => {
    const overrides = { gear_teeth: 18 };
    const target = createRenderTarget(overrides);
    overrides.gear_teeth = 20;

    expect(target.overrides).toEqual({ gear_teeth: 18 });
  });
});
