export type ThemeName = 'light' | 'dark';

export const DARK_THEME_QUERY = '(prefers-color-scheme: dark)';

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

export function currentThemeName(): ThemeName {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return themeNameFromDarkPreference(window.matchMedia(DARK_THEME_QUERY).matches);
}

/**
 * Subscribe to OS color-scheme changes and return an unsubscribe callback.
 * Falls back to the legacy MediaQueryList listener API when needed.
 */
export function watchTheme(listener: (theme: ThemeName) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const query = window.matchMedia(DARK_THEME_QUERY);
  const handleChange = () => listener(themeNameFromDarkPreference(query.matches));
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }
  query.addListener(handleChange);
  return () => query.removeListener(handleChange);
}
