import { describe, expect, it } from 'vitest';
import {
  HEAVY_CURVE_SEGMENTS,
  PHONE_MAX_WIDTH,
  TABLET_MAX_WIDTH,
  isCompactLayout,
  isHeavyConfiguration,
  layoutModeForWidth,
  shouldStartControlsOpen,
} from '../src/lib/responsive';

describe('layout modes', () => {
  it('picks desktop, tablet, and phone modes from the viewport width', () => {
    expect(layoutModeForWidth(1440)).toBe('desktop');
    expect(layoutModeForWidth(TABLET_MAX_WIDTH + 1)).toBe('desktop');
    expect(layoutModeForWidth(TABLET_MAX_WIDTH)).toBe('tablet');
    expect(layoutModeForWidth(PHONE_MAX_WIDTH + 1)).toBe('tablet');
    expect(layoutModeForWidth(PHONE_MAX_WIDTH)).toBe('phone');
    expect(layoutModeForWidth(390)).toBe('phone');
  });

  it('marks tablet and phone layouts compact', () => {
    expect(isCompactLayout('desktop')).toBe(false);
    expect(isCompactLayout('tablet')).toBe(true);
    expect(isCompactLayout('phone')).toBe(true);
  });

  it('starts with controls collapsed only on phones', () => {
    expect(shouldStartControlsOpen('desktop')).toBe(true);
    expect(shouldStartControlsOpen('tablet')).toBe(true);
    expect(shouldStartControlsOpen('phone')).toBe(false);
  });
});

describe('isHeavyConfiguration', () => {
  it('treats the plain default configuration as light', () => {
    expect(
      isHeavyConfiguration({
        gear_pattern: 'none',
        crank_enabled: false,
        finger_hole_enabled: false,
        finger_hole_count: 3,
        curve_segments: 128,
      }),
    ).toBe(false);
  });

  it('detects an active face pattern, crank, or multiple finger holes', () => {
    expect(isHeavyConfiguration({ gear_pattern: 'rosette' })).toBe(true);
    expect(isHeavyConfiguration({ gear_pattern: 'None' })).toBe(false);
    expect(isHeavyConfiguration({ crank_enabled: true })).toBe(true);
    expect(
      isHeavyConfiguration({ finger_hole_enabled: true, finger_hole_count: 3 }),
    ).toBe(true);
    expect(
      isHeavyConfiguration({ finger_hole_enabled: true, finger_hole_count: 1 }),
    ).toBe(false);
    expect(isHeavyConfiguration({ finger_hole_enabled: false })).toBe(false);
  });

  it('detects high curve segment counts including string values', () => {
    expect(isHeavyConfiguration({ curve_segments: HEAVY_CURVE_SEGMENTS })).toBe(true);
    expect(isHeavyConfiguration({ curve_segments: String(HEAVY_CURVE_SEGMENTS + 8) })).toBe(
      true,
    );
    expect(isHeavyConfiguration({ curve_segments: 128 })).toBe(false);
    expect(isHeavyConfiguration({ curve_segments: 'not-a-number' })).toBe(false);
  });
});
