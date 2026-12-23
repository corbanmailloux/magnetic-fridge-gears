import { describe, expect, it, vi } from 'vitest';
import {
  DARK_THEME_QUERY,
  DARK_VIEWPORT_THEME,
  LIGHT_VIEWPORT_THEME,
  currentThemeName,
  themeNameFromDarkPreference,
  viewportThemeForName,
  viewportThemeForPreference,
  watchTheme,
} from '../src/lib/theme';

describe('theme palettes', () => {
  it('maps the OS preference to a theme name', () => {
    expect(themeNameFromDarkPreference(false)).toBe('light');
    expect(themeNameFromDarkPreference(true)).toBe('dark');
  });

  it('returns distinct tuned palettes for light and dark', () => {
    expect(viewportThemeForName('light')).toBe(LIGHT_VIEWPORT_THEME);
    expect(viewportThemeForName('dark')).toBe(DARK_VIEWPORT_THEME);
    expect(viewportThemeForPreference(true)).toBe(DARK_VIEWPORT_THEME);
    expect(viewportThemeForPreference(false)).toBe(LIGHT_VIEWPORT_THEME);

    expect(DARK_VIEWPORT_THEME.background).not.toBe(LIGHT_VIEWPORT_THEME.background);
    expect(DARK_VIEWPORT_THEME.bedSurface).not.toBe(LIGHT_VIEWPORT_THEME.bedSurface);
    expect(DARK_VIEWPORT_THEME.bedGrid).not.toBe(LIGHT_VIEWPORT_THEME.bedGrid);
    expect(DARK_VIEWPORT_THEME.groundShadowOpacity).toBeGreaterThan(
      LIGHT_VIEWPORT_THEME.groundShadowOpacity,
    );
    for (const palette of [LIGHT_VIEWPORT_THEME, DARK_VIEWPORT_THEME]) {
      expect(palette.background).toBeGreaterThanOrEqual(0);
      expect(palette.background).toBeLessThanOrEqual(0xffffff);
      expect(palette.hemisphereIntensity).toBeGreaterThan(0);
      expect(palette.keyIntensity).toBeGreaterThan(0);
      expect(palette.fillIntensity).toBeGreaterThan(0);
      expect(palette.bounceColor).toBeGreaterThanOrEqual(0);
      expect(palette.bounceColor).toBeLessThanOrEqual(0xffffff);
      expect(palette.bounceIntensity).toBeGreaterThan(0);
      expect(palette.highlightIntensity).toBeGreaterThan(0);
    }
  });
});

describe('theme detection and watching', () => {
  it('defaults to light without a browser window', () => {
    expect(currentThemeName()).toBe('light');
    expect(typeof watchTheme(() => {})).toBe('function');
  });

  it('reads the dark preference from matchMedia', () => {
    const listeners: Array<() => void> = [];
    const query = {
      matches: true,
      addEventListener: vi.fn((_event: string, listener: () => void) => {
        listeners.push(listener);
      }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('window', { matchMedia: vi.fn(() => query) });
    try {
      expect(currentThemeName()).toBe('dark');
      const seen: string[] = [];
      const unsubscribe = watchTheme((theme) => seen.push(theme));
      expect(query.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
      query.matches = false;
      listeners[0]();
      query.matches = true;
      listeners[0]();
      expect(seen).toEqual(['light', 'dark']);
      unsubscribe();
      expect(query.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('uses the dark media query string', () => {
    expect(DARK_THEME_QUERY).toBe('(prefers-color-scheme: dark)');
  });
});
