import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import type { ParameterOverrides, RenderResult } from '../src/lib/openscad/types';
import {
  PRINT_PLATE_SENTINEL_COLORS,
  printPlateSentinelOverrides,
} from '../src/lib/print-plate-3mf';
import { renderPrintPlateModel } from '../src/lib/viewport/print-plate';

const FIXED = {
  mount: '#EA9E33',
  cap: '#C64C42',
  gearNoPattern: '#3D84C6',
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
    .map((object, index) => {
      const colorIndex = colors.indexOf(object.color);
      const x = index * 10;
      return [
        `\t\t<object id="${object.id}" name="OpenSCAD Model ${index + 1}" type="model" pid="1" pindex="${colorIndex}">`,
        '\t\t\t<mesh>',
        '\t\t\t\t<vertices>',
        `\t\t\t\t\t<vertex x="${x}" y="0" z="0"/>`,
        `\t\t\t\t\t<vertex x="${x + 4}" y="0" z="0"/>`,
        `\t\t\t\t\t<vertex x="${x}" y="6" z="0"/>`,
        `\t\t\t\t\t<vertex x="${x}" y="0" z="5"/>`,
        '\t\t\t\t</vertices>',
        '\t\t\t\t<triangles>',
        `\t\t\t\t\t<triangle v1="0" v2="1" v3="2" pid="1" p1="${colorIndex}"/>`,
        `\t\t\t\t\t<triangle v1="0" v2="1" v3="3" pid="1" p1="${colorIndex}"/>`,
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

describe('renderPrintPlateModel', () => {
  it('renders the transformed print plate 3MF and parses named parts for the viewport', async () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: FIXED.gearNoPattern },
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
        return { format: '3mf', bytes: raw, elapsedMs: 80, logs: [] };
      },
    };
    const overrides = { gear_teeth: 18 };

    const model = await renderPrintPlateModel(renderer, overrides);

    expect(calls).toHaveLength(1);
    expect(calls[0].part).toBe('print_plate');
    expect(calls[0].options).toEqual({ lazyUnion: true });
    expect(calls[0].overrides).toEqual(printPlateSentinelOverrides(overrides));
    expect(model.parts.map((part) => part.name)).toEqual([
      'mount',
      'cap',
      'gear - 18 teeth',
    ]);
    expect(model.parts.map((part) => part.colorHex)).toEqual([
      '#ea9e33',
      '#c64c42',
      '#3d84c6',
    ]);
    expect(model.bounds.min).toEqual([0, 0, 0]);
    expect(model.bounds.max).toEqual([24, 6, 5]);
  });

  it('uses active preview colors and names for pattern layers and crank parts', async () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: PRINT_PLATE_SENTINEL_COLORS.gearBody },
      { id: '5', color: PRINT_PLATE_SENTINEL_COLORS.pattern1 },
      { id: '6', color: PRINT_PLATE_SENTINEL_COLORS.pattern2 },
    ]);
    const renderer = {
      async renderPartToRaw3mf(): Promise<RenderResult> {
        return { format: '3mf', bytes: raw, elapsedMs: 80, logs: [] };
      },
    };
    const overrides = {
      gear_pattern: 'rosette',
      gear_teeth: 16,
      pattern_body_preview_color: '#102030',
      pattern_color_1_preview_color: '#405060',
      pattern_color_2_preview_color: '#708090',
    };

    const model = await renderPrintPlateModel(renderer, overrides);

    expect(model.parts.map((part) => part.name)).toEqual([
      'mount',
      'cap',
      'gear - 16 teeth',
      'pattern 1',
      'pattern 2',
    ]);
    expect(model.parts.map((part) => part.colorHex)).toEqual([
      '#ea9e33',
      '#c64c42',
      '#102030',
      '#405060',
      '#708090',
    ]);
    for (const part of model.parts) {
      expect(part.colorHex).not.toMatch(/^#ff00f[123]$/);
    }
  });
});
