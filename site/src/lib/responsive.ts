export const PHONE_MAX_WIDTH = 720;
export const TABLET_MAX_WIDTH = 960;

/** `curve_segments` above the generator default (128) marks a heavy render. */
export const HEAVY_CURVE_SEGMENTS = 192;

export type LayoutMode = 'desktop' | 'tablet' | 'phone';

export function layoutModeForWidth(width: number): LayoutMode {
  if (width <= PHONE_MAX_WIDTH) {
    return 'phone';
  }
  if (width <= TABLET_MAX_WIDTH) {
    return 'tablet';
  }
  return 'desktop';
}

export function isCompactLayout(mode: LayoutMode): boolean {
  return mode !== 'desktop';
}

/** Phones start with controls collapsed; tablets and desktops keep them open. */
export function shouldStartControlsOpen(mode: LayoutMode): boolean {
  return mode !== 'phone';
}

function numericValue(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function truthyBoolean(value: unknown): boolean {
  return value === true || value === 'true';
}

/**
 * A configuration is heavy when it activates geometry that renders
 * noticeably slower on phones: a face pattern, a crank, multiple finger
 * holes, or a high curve segment count.
 */
export function isHeavyConfiguration(
  values: Readonly<Record<string, unknown>>,
): boolean {
  const pattern = values.gear_pattern;
  if (
    typeof pattern === 'string' &&
    pattern.trim() !== '' &&
    pattern.trim().toLowerCase() !== 'none'
  ) {
    return true;
  }
  if (truthyBoolean(values.crank_enabled)) {
    return true;
  }
  if (truthyBoolean(values.finger_hole_enabled)) {
    const count = numericValue(values.finger_hole_count);
    if (count !== null && count > 1) {
      return true;
    }
  }
  const segments = numericValue(values.curve_segments);
  if (segments !== null && segments >= HEAVY_CURVE_SEGMENTS) {
    return true;
  }
  return false;
}
