export const VIEWPORT_TABS = ['assembly', 'cross-section', 'exploded', 'print-plate'] as const;

export type ViewportTab = (typeof VIEWPORT_TABS)[number];

export const DEFAULT_VIEWPORT_TAB: ViewportTab = 'assembly';

export const VIEWPORT_TAB_QUERY_PARAM = 'tab';

export function isViewportTab(value: unknown): value is ViewportTab {
  return typeof value === 'string' && (VIEWPORT_TABS as readonly string[]).includes(value);
}

export function parseViewportTab(value: string | null | undefined): ViewportTab {
  return isViewportTab(value) ? value : DEFAULT_VIEWPORT_TAB;
}

export function tabFromSearch(search: string): ViewportTab {
  return parseViewportTab(new URLSearchParams(search).get(VIEWPORT_TAB_QUERY_PARAM));
}

/**
 * Return the query string for the selected tab (with a leading `?`, or empty
 * when there are no parameters), preserving any other query state.
 */
export function searchWithTab(search: string, tab: ViewportTab): string {
  const params = new URLSearchParams(search);
  if (tab === DEFAULT_VIEWPORT_TAB) {
    params.delete(VIEWPORT_TAB_QUERY_PARAM);
  } else {
    params.set(VIEWPORT_TAB_QUERY_PARAM, tab);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}
