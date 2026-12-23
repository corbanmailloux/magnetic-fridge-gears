export type PresetsChevronDirection = 'up' | 'down';

export interface PresetsPaneState {
  collapsed: boolean;
  ariaExpanded: boolean;
  toggleLabel: string;
  chevron: PresetsChevronDirection;
  galleryHidden: boolean;
}

/**
 * Accessible state for the collapsible Presets pane. The chevron points up
 * while the gallery is expanded (click to collapse) and down while collapsed
 * (click to expand).
 */
export function presetsPaneState(collapsed: boolean): PresetsPaneState {
  return {
    collapsed,
    ariaExpanded: !collapsed,
    toggleLabel: collapsed ? 'Expand presets' : 'Collapse presets',
    chevron: collapsed ? 'down' : 'up',
    galleryHidden: collapsed,
  };
}
