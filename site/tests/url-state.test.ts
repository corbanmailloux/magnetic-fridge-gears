import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VIEWPORT_TAB,
  VIEWPORT_TABS,
  parseViewportTab,
  searchWithTab,
  tabFromSearch,
} from '../src/lib/url-state';

describe('viewport tab URL state', () => {
  it('defaults to the assembly tab when the query parameter is missing or unknown', () => {
    expect(parseViewportTab(null)).toBe(DEFAULT_VIEWPORT_TAB);
    expect(parseViewportTab('')).toBe(DEFAULT_VIEWPORT_TAB);
    expect(parseViewportTab('nope')).toBe(DEFAULT_VIEWPORT_TAB);
    expect(tabFromSearch('')).toBe('assembly');
    expect(tabFromSearch('?tab=unknown')).toBe('assembly');
  });

  it('reads the print plate tab from the query string', () => {
    expect(tabFromSearch('?tab=print-plate')).toBe('print-plate');
    expect(tabFromSearch('?gear_teeth=18&tab=print-plate')).toBe('print-plate');
  });

  it('reads the cross-section tab from the query string', () => {
    expect(tabFromSearch('?tab=cross-section')).toBe('cross-section');
    expect(tabFromSearch('?gear_teeth=18&tab=cross-section')).toBe('cross-section');
  });

  it('reads the exploded tab from the query string', () => {
    expect(tabFromSearch('?tab=exploded')).toBe('exploded');
    expect(tabFromSearch('?gear_teeth=18&tab=exploded')).toBe('exploded');
  });

  it('writes the selected tab and omits the default tab from the query string', () => {
    expect(searchWithTab('', 'assembly')).toBe('');
    expect(searchWithTab('?tab=print-plate', 'assembly')).toBe('');
    expect(searchWithTab('', 'print-plate')).toBe('?tab=print-plate');
    expect(searchWithTab('?tab=cross-section', 'print-plate')).toBe('?tab=print-plate');
    expect(searchWithTab('', 'cross-section')).toBe('?tab=cross-section');
    expect(searchWithTab('', 'exploded')).toBe('?tab=exploded');
    expect(searchWithTab('?tab=assembly', 'exploded')).toBe('?tab=exploded');
    expect(searchWithTab('?tab=exploded', 'assembly')).toBe('');
    expect(searchWithTab('?tab=assembly', 'cross-section')).toBe('?tab=cross-section');
    expect(searchWithTab('?tab=assembly', 'print-plate')).toBe('?tab=print-plate');
  });

  it('preserves unrelated query parameters when the tab changes', () => {
    const toPrintPlate = new URLSearchParams(
      searchWithTab('?gear_teeth=18&gear_pattern=spiral', 'print-plate'),
    );
    expect(toPrintPlate.get('gear_teeth')).toBe('18');
    expect(toPrintPlate.get('gear_pattern')).toBe('spiral');
    expect(toPrintPlate.get('tab')).toBe('print-plate');

    const toAssembly = new URLSearchParams(
      searchWithTab('?gear_teeth=18&tab=print-plate&gear_pattern=spiral', 'assembly'),
    );
    expect(toAssembly.get('gear_teeth')).toBe('18');
    expect(toAssembly.get('gear_pattern')).toBe('spiral');
    expect(toAssembly.has('tab')).toBe(false);

    const toCrossSection = new URLSearchParams(
      searchWithTab('?gear_teeth=18&tab=print-plate&gear_pattern=spiral', 'cross-section'),
    );
    expect(toCrossSection.get('gear_teeth')).toBe('18');
    expect(toCrossSection.get('gear_pattern')).toBe('spiral');
    expect(toCrossSection.get('tab')).toBe('cross-section');
    const toExploded = new URLSearchParams(
      searchWithTab('?gear_teeth=18&tab=assembly&gear_pattern=spiral', 'exploded'),
    );
    expect(toExploded.get('gear_teeth')).toBe('18');
    expect(toExploded.get('gear_pattern')).toBe('spiral');
    expect(toExploded.get('tab')).toBe('exploded');
  });

  it('lists the exploded tab between cross-section and print plate', () => {
    expect(VIEWPORT_TABS).toEqual(['assembly', 'cross-section', 'exploded', 'print-plate']);
  });
});
