import { describe, expect, it } from 'vitest';
import {
  PHONE_MAX_WIDTH,
  TABLET_MAX_WIDTH,
  isCompactLayout,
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
