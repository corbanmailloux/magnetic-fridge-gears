import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { defaultParameterValues } from '../src/lib/parameters/metadata';
import {
  parseParameterValues,
  searchWithParameters,
} from '../src/lib/parameters/url';
import {
  PRESETS,
  PRESET_GROUPS,
  findActivePreset,
  groupPresets,
  parsePresetFile,
  presetGroupId,
  presetMatchesValues,
  presetSlug,
} from '../src/lib/presets/presets';
import { presetsPaneState } from '../src/lib/presets/pane';
import presetFile from '../presets.json';

const BASE_NAMES = [
  'Base',
  'Crank original',
  'Crank stubby',
  'Crank hex',
  'Pattern spiral',
  'Pattern radioactive',
  'Pattern rosette',
  'Finger hole',
] as const;

function rawFile(): typeof presetFile {
  return JSON.parse(JSON.stringify(presetFile)) as typeof presetFile;
}

function valuesWith(overrides: Record<string, string | number | boolean>) {
  const values = { ...defaultParameterValues() };
  for (const [name, value] of Object.entries(overrides)) {
    if (!(name in values)) {
      throw new Error(`Test override uses unknown parameter "${name}"`);
    }
    values[name] = value;
  }
  return values;
}

describe('preset file', () => {
  it('loads the eight curated presets in OpenSCAD parameterSets format', () => {
    expect(presetFile.fileFormatVersion).toBe('1');
    expect(Object.keys(presetFile.parameterSets)).toEqual([...BASE_NAMES]);
    expect(PRESETS.map((preset) => preset.name)).toEqual([...BASE_NAMES]);
  });

  it('gives every preset a complete, metadata-valid parameter set', () => {
    for (const preset of PRESETS) {
      expect(Object.keys(preset.values)).toHaveLength(56);
      expect(presetMatchesValues(preset, preset.values)).toBe(true);
    }
    expect(parsePresetFile(rawFile())).toHaveLength(8);
  });

  it('stores generator defaults in Base and only the named feature changes in each other preset', () => {
    const base = PRESETS.find((preset) => preset.name === 'Base')!;
    expect(base.values).toEqual(defaultParameterValues());
    expect(base.values.magnet_size).toBe('10x2');
    expect(base.values.magnet_hole_diameter_offset).toBe(0.1);
    expect(base.values.magnet_diameter).toBe(10);
    expect(base.values.magnet_thickness).toBe(2);

    const expectedChanges: Record<string, Record<string, string | boolean>> = {
      'Crank original': { crank_enabled: true, crank_style: 'original' },
      'Crank stubby': { crank_enabled: true, crank_style: 'stubby' },
      'Crank hex': { crank_enabled: true, crank_style: 'hex' },
      'Pattern spiral': { gear_pattern: 'spiral' },
      'Pattern radioactive': { gear_pattern: 'radioactive' },
      'Pattern rosette': { gear_pattern: 'rosette' },
      'Finger hole': { finger_hole_enabled: true },
    };

    for (const [name, changes] of Object.entries(expectedChanges)) {
      const preset = PRESETS.find((entry) => entry.name === name)!;
      expect(preset.values).toEqual({ ...base.values, ...changes });
    }

    const fingerHole = PRESETS.find((preset) => preset.name === 'Finger hole')!;
    expect(fingerHole.values.finger_hole_count).toBe(1);
    expect(fingerHole.values.finger_hole_diameter).toBe(15);
  });

  it('rejects malformed preset files and invalid values loudly', () => {
    const missing = rawFile();
    delete (missing.parameterSets.Base as Record<string, string>).gear_teeth;
    expect(() => parsePresetFile(missing)).toThrow(/missing parameter "gear_teeth"/);

    const unknown = rawFile();
    (unknown.parameterSets.Base as Record<string, string>).not_a_parameter = '1';
    expect(() => parsePresetFile(unknown)).toThrow(/unknown parameter "not_a_parameter"/);

    const badEnum = rawFile();
    badEnum.parameterSets.Base.gear_pattern = 'zigzag';
    expect(() => parsePresetFile(badEnum)).toThrow(/Invalid value for preset parameter "gear_pattern"/);

    const badNumber = rawFile();
    badNumber.parameterSets.Base.gear_teeth = 'many';
    expect(() => parsePresetFile(badNumber)).toThrow(/Invalid value for preset parameter "gear_teeth"/);

    const badMagnetSize = rawFile();
    badMagnetSize.parameterSets.Base.magnet_size = '12x2';
    expect(() =>
      parsePresetFile(badMagnetSize),
    ).toThrow(/Invalid value for preset parameter "magnet_size"/);

    const badBoolean = rawFile();
    badBoolean.parameterSets.Base.crank_enabled = 'yes';
    expect(() => parsePresetFile(badBoolean)).toThrow(/Invalid value for preset parameter "crank_enabled"/);

    const badColor = rawFile();
    badColor.parameterSets.Base.pattern_body_preview_color = 'blue';
    expect(() =>
      parsePresetFile(badColor),
    ).toThrow(/Invalid value for preset parameter "pattern_body_preview_color"/);

    const badAdvancedColor = rawFile();
    badAdvancedColor.parameterSets.Base.mount_preview_color = 'orange';
    expect(() =>
      parsePresetFile(badAdvancedColor),
    ).toThrow(/Invalid value for preset parameter "mount_preview_color"/);

    const nonString = rawFile();
    (nonString.parameterSets.Base as unknown as Record<string, unknown>).gear_teeth = 15;
    expect(() => parsePresetFile(nonString)).toThrow(/must be a string/);

    const badVersion = rawFile() as { fileFormatVersion: string };
    badVersion.fileFormatVersion = '2';
    expect(() => parsePresetFile(badVersion)).toThrow(/fileFormatVersion/);

    expect(() => parsePresetFile({ fileFormatVersion: '1', parameterSets: {} })).toThrow(
      /no parameter sets/,
    );
  });

  it('round-trips a preset through the parameter URL', () => {
    for (const preset of PRESETS) {
      const search = searchWithParameters('?tab=print-plate', preset.values);
      const restored = parseParameterValues(search);
      expect(restored).toEqual(preset.values);
      expect(new URLSearchParams(search).get('tab')).toBe('print-plate');
    }
  });
});

describe('preset grouping and thumbnails', () => {
  it('groups curated presets into ordered sections with generated thumbnail paths', () => {
    expect(PRESET_GROUPS.map((group) => group.title)).toEqual([
      'Base',
      'Crank',
      'Face patterns',
      'Finger holes',
    ]);
    expect(PRESET_GROUPS.map((group) => group.presets.map((preset) => preset.name))).toEqual([
      ['Base'],
      ['Crank original', 'Crank stubby', 'Crank hex'],
      ['Pattern spiral', 'Pattern radioactive', 'Pattern rosette'],
      ['Finger hole'],
    ]);
    for (const preset of PRESETS) {
      expect(preset.thumbnailPath).toBe(`presets/${presetSlug(preset.name)}.png`);
      expect(preset.thumbnailUrl).toBe(`/presets/${presetSlug(preset.name)}.png`);
    }
    expect(PRESETS.map((preset) => preset.slug)).toEqual([
      'base',
      'crank-original',
      'crank-stubby',
      'crank-hex',
      'pattern-spiral',
      'pattern-radioactive',
      'pattern-rosette',
      'finger-hole',
    ]);
  });

  it('gives an unknown future preset a sensible fallback group, slug and thumbnail', () => {
    const file = rawFile();
    const futureSet = { ...file.parameterSets.Base, gear_teeth: '24' };
    const extended = {
      fileFormatVersion: '1',
      parameterSets: { ...file.parameterSets, 'Future / Gear 24': futureSet },
    };
    const parsed = parsePresetFile(extended);
    const future = parsed.find((preset) => preset.name === 'Future / Gear 24')!;

    expect(future.group).toBe('more');
    expect(future.slug).toBe('future-gear-24');
    expect(future.thumbnailPath).toBe('presets/future-gear-24.png');
    expect(presetGroupId('Future / Gear 24')).toBe('more');

    const groups = groupPresets(parsed);
    expect(groups.at(-1)?.title).toBe('More presets');
    expect(groups.at(-1)?.presets.map((preset) => preset.name)).toEqual(['Future / Gear 24']);
  });

  it('builds safe non-empty slugs and rejects duplicate slugs', () => {
    expect(presetSlug('  Crank   HEX!! ')).toBe('crank-hex');
    expect(presetSlug('!!!')).toBe('preset');

    const file = rawFile();
    const duplicate = {
      fileFormatVersion: '1',
      parameterSets: {
        ...file.parameterSets,
        'crank-original': { ...file.parameterSets['Crank original'] },
      },
    };
    expect(() => parsePresetFile(duplicate)).toThrow(/duplicate thumbnail slug/);
  });

  it('ships a real PNG thumbnail for every preset and no orphaned images', () => {
    const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
    const thumbnailDir = fileURLToPath(new URL('../public/presets/', import.meta.url));
    const files = readdirSync(thumbnailDir).filter((file) => file.endsWith('.png')).sort();

    expect(files).toEqual(PRESETS.map((preset) => `${preset.slug}.png`).sort());
    for (const preset of PRESETS) {
      const path = `${publicDir}${preset.thumbnailPath}`;
      expect(existsSync(path)).toBe(true);
      const bytes = readFileSync(path);
      expect(bytes.length).toBeGreaterThan(1000);
      expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    }
  });

  it('documents and wires the local OpenSCAD thumbnail regeneration script', () => {
    const scriptPath = fileURLToPath(
      new URL('../scripts/render-preset-thumbnails.sh', import.meta.url),
    );
    const readmePath = fileURLToPath(new URL('../README.md', import.meta.url));
    const packageJson = JSON.parse(
      readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    ) as { scripts: Record<string, string> };
    const script = readFileSync(scriptPath, 'utf8');
    const readme = readFileSync(readmePath, 'utf8');

    expect(statSync(scriptPath).mode & 0o111).not.toBe(0);
    expect(script).toMatch(/presets\.json/);
    expect(script).toMatch(/OPENSCAD/);
    expect(script).toMatch(/naming\.mjs/);
    expect(packageJson.scripts.thumbnails).toBe('./scripts/render-preset-thumbnails.sh');
    expect(readme).toContain('npm run thumbnails');
    expect(readme).toContain('presets.json');
  });
});

describe('collapsible presets pane state', () => {
  it('starts expanded with the gallery shown and an upward chevron', () => {
    expect(presetsPaneState(false)).toEqual({
      collapsed: false,
      ariaExpanded: true,
      toggleLabel: 'Collapse presets',
      chevron: 'up',
      galleryHidden: false,
    });
  });

  it('toggles to a compact collapsed pane with accessible state changes', () => {
    const expandedState = presetsPaneState(false);
    const collapsed = !expandedState.collapsed;
    expect(collapsed).toBe(true);
    const state = presetsPaneState(collapsed);
    expect(state).toEqual({
      collapsed: true,
      ariaExpanded: false,
      toggleLabel: 'Expand presets',
      chevron: 'down',
      galleryHidden: true,
    });
    expect(state.toggleLabel).not.toBe(expandedState.toggleLabel);
    expect(state.chevron).not.toBe(expandedState.chevron);

    const restored = !state.collapsed;
    expect(restored).toBe(false);
    expect(presetsPaneState(restored)).toEqual(expandedState);
  });
});

describe('active preset matching', () => {
  it('recognizes each preset from its applied parameter values', () => {
    for (const preset of PRESETS) {
      expect(presetMatchesValues(preset, preset.values)).toBe(true);
      expect(findActivePreset(PRESETS, preset.values)?.name).toBe(preset.name);
    }
  });

  it('starts with Base active and unmarks it when any parameter changes', () => {
    const defaults = defaultParameterValues();
    expect(findActivePreset(PRESETS, defaults)?.name).toBe('Base');
    expect(findActivePreset(PRESETS, valuesWith({ gear_teeth: 16 }))).toBeNull();
    expect(findActivePreset(PRESETS, valuesWith({ magnet_size: '10x3' }))).toBeNull();
    expect(findActivePreset(PRESETS, valuesWith({ magnet_hole_diameter_offset: 0.2 }))).toBeNull();
    expect(
      findActivePreset(
        PRESETS,
        valuesWith({ magnet_size: 'custom', magnet_diameter: 12, magnet_thickness: 3 }),
      ),
    ).toBeNull();
    expect(findActivePreset(PRESETS, valuesWith({ crank_style: 'hex' }))).toBeNull();
    expect(findActivePreset(PRESETS, valuesWith({ crank_enabled: true, crank_style: 'hex' }))?.name).toBe(
      'Crank hex',
    );
    expect(findActivePreset(PRESETS, valuesWith({ gear_pattern: 'spiral' }))?.name).toBe(
      'Pattern spiral',
    );
    expect(findActivePreset(PRESETS, valuesWith({ finger_hole_enabled: true }))?.name).toBe(
      'Finger hole',
    );
    expect(findActivePreset(PRESETS, valuesWith({ finger_hole_enabled: true, finger_hole_diameter: 16 }))).toBeNull();
  });
});
