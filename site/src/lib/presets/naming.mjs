export const PRESET_THUMBNAIL_DIRECTORY = 'presets';

/**
 * Stable filename stem for a preset thumbnail, shared by the site and the
 * local OpenSCAD thumbnail script so future presets get matching files.
 */
export function presetSlug(name) {
  const slug = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'preset';
}

/** Public-relative path of a preset thumbnail, e.g. presets/base.png. */
export function presetThumbnailPath(name) {
  return `${PRESET_THUMBNAIL_DIRECTORY}/${presetSlug(name)}.png`;
}
