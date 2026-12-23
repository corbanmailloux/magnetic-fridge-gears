export type ParametersChevronDirection = 'up' | 'down';

export interface ParametersPaneState {
  collapsed: boolean;
  ariaExpanded: boolean;
  toggleLabel: string;
  chevron: ParametersChevronDirection;
  contentHidden: boolean;
}

/**
 * Accessible state for the collapsible Parameters pane. The chevron points up
 * while the controls are expanded (click to collapse) and down while collapsed
 * (click to expand).
 */
export function parametersPaneState(collapsed: boolean): ParametersPaneState {
  return {
    collapsed,
    ariaExpanded: !collapsed,
    toggleLabel: collapsed ? 'Expand parameters' : 'Collapse parameters',
    chevron: collapsed ? 'down' : 'up',
    contentHidden: collapsed,
  };
}
