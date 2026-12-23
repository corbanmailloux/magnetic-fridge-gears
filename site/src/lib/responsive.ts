export const PHONE_MAX_WIDTH = 720;
export const TABLET_MAX_WIDTH = 960;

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
