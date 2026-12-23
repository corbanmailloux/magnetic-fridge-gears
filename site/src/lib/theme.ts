export type ThemeName = 'light' | 'dark';

export const DARK_THEME_QUERY = '(prefers-color-scheme: dark)';
export const THEME_STORAGE_KEY = 'magnetic-fridge-gears-theme';

type ThemeListener = (theme: ThemeName) => void;
const themeListeners = new Set<ThemeListener>();

export interface ViewportTheme {
  background: number;
  hemisphereSky: number;
  hemisphereGround: number;
  hemisphereIntensity: number;
  keyColor: number;
  keyIntensity: number;
  fillColor: number;
  fillIntensity: number;
  /** Soft bounce light from below so undersides stay readable. */
  bounceColor: number;
  bounceIntensity: number;
  groundShadowOpacity: number;
  bedSurface: number;
  bedGrid: number;
  bedGridOpacity: number;
  highlightEmissive: number;
  highlightIntensity: number;
}

/** Viewport colors matching the light workbench tokens in app.css. */
export const LIGHT_VIEWPORT_THEME: ViewportTheme = {
  background: 0xf5f6f8,
  hemisphereSky: 0xffffff,
  hemisphereGround: 0xe2e6ec,
  hemisphereIntensity: 1.3,
  keyColor: 0xffffff,
  keyIntensity: 2.2,
  fillColor: 0xfff0dc,
  fillIntensity: 0.6,
  bounceColor: 0xe9eef5,
  bounceIntensity: 0.95,
  groundShadowOpacity: 0.18,
  bedSurface: 0xe9edf2,
  bedGrid: 0xb8c2cf,
  bedGridOpacity: 0.85,
  highlightEmissive: 0xff8a3d,
  highlightIntensity: 0.55,
};

/** Viewport colors matching the dark workbench tokens in app.css. */
export const DARK_VIEWPORT_THEME: ViewportTheme = {
  background: 0x121920,
  hemisphereSky: 0xc2d4e8,
  hemisphereGround: 0x3a4654,
  hemisphereIntensity: 1.45,
  keyColor: 0xf2f7ff,
  keyIntensity: 2.35,
  fillColor: 0x8bb4dd,
  fillIntensity: 0.75,
  bounceColor: 0xa9c2dc,
  bounceIntensity: 0.95,
  groundShadowOpacity: 0.45,
  bedSurface: 0x1b2530,
  bedGrid: 0x3f5062,
  bedGridOpacity: 0.9,
  highlightEmissive: 0xff9b4f,
  highlightIntensity: 0.65,
};

export function themeNameFromDarkPreference(prefersDark: boolean): ThemeName {
  return prefersDark ? 'dark' : 'light';
}

export function viewportThemeForName(name: ThemeName): ViewportTheme {
  return name === 'dark' ? DARK_VIEWPORT_THEME : LIGHT_VIEWPORT_THEME;
}

export function viewportThemeForPreference(prefersDark: boolean): ViewportTheme {
  return viewportThemeForName(themeNameFromDarkPreference(prefersDark));
}

function isThemeName(value: unknown): value is ThemeName {
  return value === 'light' || value === 'dark';
}

/** Return the user's saved manual theme choice, if one has been made. */
export function storedThemeName(): ThemeName | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeName(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function currentThemeName(): ThemeName {
  const stored = storedThemeName();
  if (stored) {
    return stored;
  }
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return themeNameFromDarkPreference(window.matchMedia(DARK_THEME_QUERY).matches);
}

/** Reflect the active theme on the document so CSS tokens and browser chrome match. */
export function applyDocumentTheme(name: ThemeName): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.dataset.theme = name;
  const themeColor = name === 'dark' ? '#0f141a' : '#f4f5f7';
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', themeColor);
    meta.removeAttribute('media');
  });
}

/** Apply and remember a manual theme choice, notifying live listeners. */
export function setThemeName(name: ThemeName): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(THEME_STORAGE_KEY, name);
    }
  } catch {
    // Storage may be unavailable (for example private browsing); still apply the theme.
  }
  applyDocumentTheme(name);
  for (const listener of [...themeListeners]) {
    listener(name);
  }
}

/**
 * Subscribe to OS color-scheme changes (until the user chooses a theme
 * manually) and to manual theme changes, returning an unsubscribe callback.
 * Falls back to the legacy MediaQueryList listener API when needed.
 */
export function watchTheme(listener: ThemeListener): () => void {
  themeListeners.add(listener);
  let detachMedia = () => {};
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const query = window.matchMedia(DARK_THEME_QUERY);
    const handleChange = () => {
      if (storedThemeName() !== null) {
        return;
      }
      listener(themeNameFromDarkPreference(query.matches));
    };
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', handleChange);
      detachMedia = () => query.removeEventListener('change', handleChange);
    } else {
      query.addListener(handleChange);
      detachMedia = () => query.removeListener(handleChange);
    }
  }
  return () => {
    themeListeners.delete(listener);
    detachMedia();
  };
}
