import { describe, expect, it, vi } from 'vitest';
import {
  DARK_THEME_QUERY,
  DARK_VIEWPORT_THEME,
  LIGHT_VIEWPORT_THEME,
  THEME_STORAGE_KEY,
  currentThemeName,
  setThemeName,
  storedThemeName,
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

describe('manual theme override', () => {
  function memoryStorage() {
    const values = new Map<string, string>();
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    };
  }

  function fakeDocument() {
    const metas: Array<{ content: string; media: string | null; setAttribute: (k: string, v: string) => void; removeAttribute: (k: string) => void }> = [
      {
        content: '#f4f5f7',
        media: '(prefers-color-scheme: light)',
        setAttribute(k: string, v: string) {
          if (k === 'content') this.content = v;
        },
        removeAttribute(k: string) {
          if (k === 'media') this.media = null;
        },
      },
    ];
    return {
      documentElement: { dataset: {} as Record<string, string> },
      querySelectorAll: () => metas,
      metas,
    };
  }

  it('remembers a manual choice and applies it to the document', () => {
    const storage = memoryStorage();
    const document = fakeDocument();
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('document', document);
    vi.stubGlobal('window', {
      matchMedia: vi.fn(() => ({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
    const seen: string[] = [];
    const unsubscribe = watchTheme((theme) => seen.push(theme));
    try {
      expect(storedThemeName()).toBeNull();
      expect(currentThemeName()).toBe('dark');
      setThemeName('light');
      expect(storedThemeName()).toBe('light');
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
      expect(currentThemeName()).toBe('light');
      expect(document.documentElement.dataset.theme).toBe('light');
      expect(document.metas[0].content).toBe('#f4f5f7');
      expect(document.metas[0].media).toBeNull();
      expect(seen).toEqual(['light']);

      setThemeName('dark');
      expect(currentThemeName()).toBe('dark');
      expect(document.documentElement.dataset.theme).toBe('dark');
      expect(document.metas[0].content).toBe('#0f141a');
      expect(seen).toEqual(['light', 'dark']);
    } finally {
      unsubscribe();
      vi.unstubAllGlobals();
    }
  });

  it('ignores OS preference changes once a manual choice is stored', () => {
    const storage = memoryStorage();
    const listeners: Array<() => void> = [];
    const query = {
      matches: false,
      addEventListener: vi.fn((_event: string, listener: () => void) => {
        listeners.push(listener);
      }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('window', { matchMedia: vi.fn(() => query) });
    const seen: string[] = [];
    const unsubscribe = watchTheme((theme) => seen.push(theme));
    try {
      setThemeName('light');
      query.matches = true;
      listeners[0]();
      expect(currentThemeName()).toBe('light');
      expect(seen).toEqual(['light']);
    } finally {
      unsubscribe();
      vi.unstubAllGlobals();
    }
  });
});
