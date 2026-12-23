import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import type { ParameterOverrides, RenderResult } from '../src/lib/openscad/types';
import { defaultParameterValues, type ParameterValues } from '../src/lib/parameters/metadata';
import {
  PRINT_PLATE_SENTINEL_COLORS,
  printPlateSentinelOverrides,
} from '../src/lib/print-plate-3mf';
import {
  buildPrintPlateFilename,
  download3mfBytes,
  renderPrintPlateForDownload,
  type DownloadAnchor,
  type DownloadEnvironment,
} from '../src/lib/print-plate-download';

const FIXED = {
  mount: '#EA9E33',
  cap: '#C64C42',
  crankHandle: '#669E5B',
  crankInsert: '#9E70BC',
} as const;

interface RawObjectSpec {
  id: string;
  color: string;
}

function makeRaw3mf(objects: RawObjectSpec[]): Uint8Array {
  const colors = ['#F9D72C'];
  for (const object of objects) {
    if (!colors.includes(object.color)) {
      colors.push(object.color);
    }
  }
  const bases = colors
    .map(
      (color, index) =>
        `\t\t\t<base name="${index === 0 ? 'Default' : `Color ${index}`}" displaycolor="${color}FF"/>`,
    )
    .join('\n');
  const objectXml = objects
    .map((object) => {
      const colorIndex = colors.indexOf(object.color);
      return [
        `\t\t<object id="${object.id}" name="OpenSCAD Model ${object.id}" type="model" pid="1" pindex="${colorIndex}">`,
        '\t\t\t<mesh>',
        '\t\t\t\t<vertices>',
        '\t\t\t\t\t<vertex x="0" y="0" z="0"/>',
        '\t\t\t\t\t<vertex x="1" y="0" z="0"/>',
        '\t\t\t\t\t<vertex x="0" y="1" z="0"/>',
        '\t\t\t\t</vertices>',
        '\t\t\t\t<triangles>',
        `\t\t\t\t\t<triangle v1="0" v2="1" v3="2" pid="1" p1="${colorIndex}"/>`,
        '\t\t\t\t</triangles>',
        '\t\t\t</mesh>',
        '\t\t</object>',
      ].join('\n');
    })
    .join('\n');
  const items = objects
    .map((object) => `\t\t<item objectid="${object.id}"/>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" unit="millimeter">
\t<resources>
\t\t<basematerials id="1">
${bases}
\t\t</basematerials>
${objectXml}
\t</resources>
\t<build>
${items}
\t</build>
</model>`;
  return zipSync({ '3D/3dmodel.model': strToU8(xml) });
}

function withValues(overrides: ParameterOverrides): ParameterValues {
  return { ...defaultParameterValues(), ...overrides };
}

describe('buildPrintPlateFilename', () => {
  it('describes the base print plate with gear teeth only', () => {
    expect(buildPrintPlateFilename(defaultParameterValues())).toBe(
      'magnetic_gear_print_plate_15t.3mf',
    );
  });

  it('includes the active pattern and crank in a deterministic order', () => {
    expect(
      buildPrintPlateFilename(
        withValues({ gear_pattern: 'rosette', crank_enabled: true }),
      ),
    ).toBe('magnetic_gear_print_plate_15t_rosette_crank.3mf');

    expect(
      buildPrintPlateFilename(
        withValues({
          gear_teeth: 18,
          gear_pattern: 'spiral',
          crank_enabled: true,
          finger_hole_enabled: true,
          finger_hole_count: 2,
        }),
      ),
    ).toBe('magnetic_gear_print_plate_18t_spiral_crank_finger_2.3mf');
  });

  it('includes finger holes without a pattern or crank', () => {
    expect(
      buildPrintPlateFilename(
        withValues({
          gear_teeth: 22,
          finger_hole_enabled: true,
          finger_hole_count: 3,
        }),
      ),
    ).toBe('magnetic_gear_print_plate_22t_finger_3.3mf');
  });

  it('omits the pattern when none is selected or its depth is zero', () => {
    expect(buildPrintPlateFilename(withValues({ gear_pattern: 'none' }))).toBe(
      'magnetic_gear_print_plate_15t.3mf',
    );
    expect(
      buildPrintPlateFilename(
        withValues({ gear_pattern: 'rosette', gear_pattern_depth: 0 }),
      ),
    ).toBe('magnetic_gear_print_plate_15t.3mf');
  });

  it('normalizes tokens and falls back for missing or invalid values', () => {
    expect(
      buildPrintPlateFilename(withValues({ gear_pattern: ' Rosette ' })),
    ).toBe('magnetic_gear_print_plate_15t_rosette.3mf');
    expect(buildPrintPlateFilename({})).toBe('magnetic_gear_print_plate_15t.3mf');
  });
});

describe('renderPrintPlateForDownload', () => {
  it('renders the print plate at full detail with the active colors and filename', async () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: PRINT_PLATE_SENTINEL_COLORS.gearBody },
      { id: '5', color: PRINT_PLATE_SENTINEL_COLORS.pattern1 },
      { id: '6', color: PRINT_PLATE_SENTINEL_COLORS.pattern2 },
      { id: '7', color: FIXED.crankHandle },
      { id: '8', color: FIXED.crankInsert },
    ]);
    const calls: Array<{
      part: string;
      overrides: ParameterOverrides;
      options: { lazyUnion?: boolean } | undefined;
    }> = [];
    const renderer = {
      async renderPartToRaw3mf(
        part: string,
        overrides: ParameterOverrides = {},
        options?: { lazyUnion?: boolean },
      ): Promise<RenderResult> {
        calls.push({ part, overrides: { ...overrides }, options });
        return { format: '3mf', bytes: raw, elapsedMs: 123, logs: ['render log'] };
      },
    };
    const values = withValues({
      gear_teeth: 18,
      gear_pattern: 'rosette',
      crank_enabled: true,
      curve_segments: 64,
      pattern_body_preview_color: '#102030',
      pattern_color_1_preview_color: '#405060',
      pattern_color_2_preview_color: '#708090',
    });

    const exported = await renderPrintPlateForDownload(renderer, values);

    expect(calls).toHaveLength(1);
    expect(calls[0].part).toBe('print_plate');
    expect(calls[0].options).toEqual({ lazyUnion: true });
    // Full detail keeps the configured 64 segments; reduced preview would cap at 32.
    expect(calls[0].overrides.curve_segments).toBe(64);
    expect(calls[0].overrides).toEqual(
      printPlateSentinelOverrides({
        gear_teeth: 18,
        gear_pattern: 'rosette',
        crank_enabled: true,
        curve_segments: 64,
        pattern_body_preview_color: '#102030',
        pattern_color_1_preview_color: '#405060',
        pattern_color_2_preview_color: '#708090',
      }),
    );
    expect(exported.filename).toBe(
      'magnetic_gear_print_plate_18t_rosette_crank.3mf',
    );
    expect(exported.result.renderMs).toBe(123);
    expect(exported.result.logs).toEqual(['render log']);
    expect(exported.result.parts.map(({ role, color }) => ({ role, color }))).toEqual([
      { role: 'mount', color: '#EA9E33' },
      { role: 'cap', color: '#C64C42' },
      { role: 'gear', color: '#102030' },
      { role: 'pattern-1', color: '#405060' },
      { role: 'pattern-2', color: '#708090' },
      { role: 'crank-handle', color: '#669E5B' },
      { role: 'crank-insert', color: '#9E70BC' },
    ]);
  });

  it('leaves the generator default curve_segments in place for full detail', async () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: PRINT_PLATE_SENTINEL_COLORS.gearBody },
      { id: '5', color: PRINT_PLATE_SENTINEL_COLORS.pattern1 },
    ]);
    const calls: ParameterOverrides[] = [];
    const renderer = {
      async renderPartToRaw3mf(
        _part: string,
        overrides: ParameterOverrides = {},
      ): Promise<RenderResult> {
        calls.push({ ...overrides });
        return { format: '3mf', bytes: raw, elapsedMs: 50, logs: [] };
      },
    };

    const exported = await renderPrintPlateForDownload(
      renderer,
      withValues({ gear_pattern: 'rosette' }),
    );

    expect(calls).toHaveLength(1);
    expect(calls[0].curve_segments).toBeUndefined();
    expect(exported.filename).toBe('magnetic_gear_print_plate_15t_rosette.3mf');
  });
});

interface CapturedDownload {
  calls: string[];
  anchor: DownloadAnchor;
  blob: Blob | undefined;
  environment: DownloadEnvironment;
}

function captureDownload(options: { clickError?: Error } = {}): CapturedDownload {
  const calls: string[] = [];
  let blob: Blob | undefined;
  const anchor: DownloadAnchor = {
    href: '',
    download: '',
    rel: '',
    style: { display: '' },
    click() {
      calls.push('click');
      if (options.clickError) {
        throw options.clickError;
      }
    },
    remove() {
      calls.push('remove');
    },
  };
  const environment: DownloadEnvironment = {
    createObjectURL(next) {
      calls.push('create');
      blob = next;
      return 'blob:test-print-plate';
    },
    revokeObjectURL(url) {
      calls.push(`revoke:${url}`);
    },
    createElement(tag) {
      calls.push(`create:${tag}`);
      return anchor;
    },
    appendToBody(element) {
      calls.push('append');
      expect(element).toBe(anchor);
    },
  };
  return {
    calls,
    anchor,
    get blob() {
      return blob;
    },
    environment,
  };
}

describe('download3mfBytes', () => {
  it('triggers a Blob download through a temporary anchor and revokes the URL', async () => {
    const captured = captureDownload();
    const bytes = new Uint8Array([1, 2, 3, 4]);

    download3mfBytes(
      bytes,
      'magnetic_gear_print_plate_15t_rosette_crank.3mf',
      captured.environment,
    );

    expect(captured.calls).toEqual([
      'create',
      'create:a',
      'append',
      'click',
      'remove',
      'revoke:blob:test-print-plate',
    ]);
    expect(captured.anchor).toMatchObject({
      href: 'blob:test-print-plate',
      download: 'magnetic_gear_print_plate_15t_rosette_crank.3mf',
      rel: 'noopener',
      style: { display: 'none' },
    });
    expect(captured.blob?.type).toBe('model/3mf');
    expect(captured.blob?.size).toBe(4);
    expect(new Uint8Array(await captured.blob!.arrayBuffer())).toEqual(bytes);
  });

  it('removes the anchor and revokes the URL when clicking fails', () => {
    const captured = captureDownload({ clickError: new Error('Download blocked') });

    expect(() =>
      download3mfBytes(new Uint8Array([9]), 'plate.3mf', captured.environment),
    ).toThrow('Download blocked');
    expect(captured.calls).toEqual([
      'create',
      'create:a',
      'append',
      'click',
      'remove',
      'revoke:blob:test-print-plate',
    ]);
  });
});
