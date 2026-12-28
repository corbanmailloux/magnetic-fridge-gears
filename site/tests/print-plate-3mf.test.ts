import { describe, expect, it } from 'vitest';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { ParameterOverrides, RenderResult } from '../src/lib/openscad/types';
import {
  PRINT_PLATE_SENTINEL_COLORS,
  printPlateSentinelOverrides,
  renderPrintPlate3mf,
  transformPrintPlate3mf,
} from '../src/lib/print-plate-3mf';

const FIXED = {
  mount: '#EA9E33',
  cap: '#C64C42',
  gearNoPattern: '#3D84C6',
  crankHandle: '#669E5B',
  crankInsert: '#9E70BC',
} as const;

interface RawObjectSpec {
  id: string;
  color: string;
}

function makeRaw3mf(
  objects: RawObjectSpec[],
  options: { buildOrder?: string[] } = {},
): Uint8Array {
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
      return [
        `\t\t<object id="${object.id}" name="OpenSCAD Model ${index + 1}" type="model" pid="1" pindex="0">`,
        '\t\t\t<mesh>',
        '\t\t\t\t<vertices/>',
        '\t\t\t\t<triangles>',
        `\t\t\t\t\t<triangle v1="0" v2="1" v3="2" pid="1" p1="${colorIndex}"/>`,
        '\t\t\t\t\t<triangle v1="0" v2="2" v3="3" pid="1" p1="' + colorIndex + '"/>',
        '\t\t\t\t</triangles>',
        '\t\t\t</mesh>',
        '\t\t</object>',
      ].join('\n');
    })
    .join('\n');

  const order = options.buildOrder ?? objects.map((object) => object.id);
  const itemXml = order
    .map(
      (objectId, index) =>
        `\t\t<item objectid="${objectId}" partnumber="Part ${index + 1}"/>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<model xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" unit="millimeter" xml:lang="en-US">
\t<metadata name="Title" preserve="1">magnet_gear_generator.scad</metadata>
\t<resources>
\t\t<basematerials id="1">
${bases}
\t\t</basematerials>
${objectXml}
\t</resources>
\t<build>
${itemXml}
\t</build>
</model>`;

  return zipSync({
    '3D/3dmodel.model': strToU8(xml),
    '[Content_Types].xml': strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
    ),
    '_rels/.rels': strToU8('<Relationships/>'),
  });
}

function parseAttributes(text: string): Map<string, string> {
  const attrs = new Map<string, string>();
  for (const match of text.matchAll(/([A-Za-z_][\w:.-]*)="([^"]*)"/g)) {
    attrs.set(match[1], match[2]);
  }
  return attrs;
}

interface ParsedModel {
  xml: string;
  bases: Array<{ name: string | undefined; displayColor: string | undefined }>;
  objects: Array<{
    id: string;
    name: string | undefined;
    pid: string | undefined;
    pindex: string | undefined;
    triangleP1s: number[];
  }>;
  items: Array<{ objectId: string; partNumber: string | undefined }>;
}

function parseModel(bytes: Uint8Array): ParsedModel {
  const entries = unzipSync(bytes);
  const xml = strFromU8(entries['3D/3dmodel.model']);
  const bases = [...xml.matchAll(/<base\b([^>]*?)\/?>/g)].map((match) => {
    const attrs = parseAttributes(match[1]);
    return { name: attrs.get('name'), displayColor: attrs.get('displaycolor') };
  });
  const objects: ParsedModel['objects'] = [];
  for (const match of xml.matchAll(/<object\b[^>]*>[\s\S]*?<\/object>/g)) {
    const block = match[0];
    const openTag = block.slice(0, block.indexOf('>') + 1);
    const attrs = parseAttributes(openTag.slice('<object'.length, -1));
    const triangleP1s = [...block.matchAll(/<triangle\b[^>]*\bp1="(\d+)"/g)].map(
      (triangle) => Number(triangle[1]),
    );
    objects.push({
      id: attrs.get('id') ?? '',
      name: attrs.get('name'),
      pid: attrs.get('pid'),
      pindex: attrs.get('pindex'),
      triangleP1s,
    });
  }
  const items = [...xml.matchAll(/<item\b([^>]*?)\/>/g)].map((match) => {
    const attrs = parseAttributes(match[1]);
    return { objectId: attrs.get('objectid') ?? '', partNumber: attrs.get('partnumber') };
  });
  return { xml, bases, objects, items };
}

function objectColor(doc: ParsedModel, object: ParsedModel['objects'][number]): string | undefined {
  const indexes = [...new Set(object.triangleP1s)];
  if (indexes.length !== 1) {
    return undefined;
  }
  return doc.bases[indexes[0]]?.displayColor;
}

describe('printPlateSentinelOverrides', () => {
  it('replaces every configurable preview color with distinct sentinels and preserves other overrides', () => {
    const input = {
      gear_pattern: 'spiral',
      crank_enabled: true,
      curve_segments: 64,
      mount_preview_color: '#123456',
      cap_preview_color: '#234567',
      crank_handle_preview_color: '#456789',
      crank_insert_preview_color: '#56789a',
      pattern_body_preview_color: '#345678',
      pattern_color_1_preview_color: '#6789ab',
      pattern_color_2_preview_color: '#789abc',
    };
    const original = structuredClone(input);

    const overrides = printPlateSentinelOverrides(input);

    expect(input).toEqual(original);
    expect(overrides.gear_pattern).toBe('spiral');
    expect(overrides.crank_enabled).toBe(true);
    expect(overrides.curve_segments).toBe(64);

    const sentinels = [
      overrides.mount_preview_color,
      overrides.cap_preview_color,
      overrides.crank_handle_preview_color,
      overrides.crank_insert_preview_color,
      overrides.pattern_body_preview_color,
      overrides.pattern_color_1_preview_color,
      overrides.pattern_color_2_preview_color,
    ] as string[];
    expect(new Set(sentinels).size).toBe(7);
    const avoid = [
      FIXED.mount,
      FIXED.cap,
      FIXED.gearNoPattern,
      FIXED.crankHandle,
      FIXED.crankInsert,
      '#123456',
      '#234567',
      '#456789',
      '#56789a',
      '#345678',
      '#6789ab',
      '#789abc',
    ];
    for (const sentinel of sentinels) {
      expect(avoid).not.toContain(sentinel);
    }
    expect(sentinels).toEqual([
      PRINT_PLATE_SENTINEL_COLORS.mount,
      PRINT_PLATE_SENTINEL_COLORS.cap,
      PRINT_PLATE_SENTINEL_COLORS.crankHandle,
      PRINT_PLATE_SENTINEL_COLORS.crankInsert,
      PRINT_PLATE_SENTINEL_COLORS.gearBody,
      PRINT_PLATE_SENTINEL_COLORS.pattern1,
      PRINT_PLATE_SENTINEL_COLORS.pattern2,
    ]);
  });
});

describe('transformPrintPlate3mf', () => {
  it('names and orders the base print plate objects and rewrites materials', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: FIXED.gearNoPattern },
    ]);

    const result = transformPrintPlate3mf(raw);
    const doc = parseModel(result.bytes);

    expect(doc.objects.map((object) => ({ id: object.id, name: object.name }))).toEqual([
      { id: '2', name: 'mount' },
      { id: '3', name: 'cap' },
      { id: '4', name: 'gear - 15 teeth' },
    ]);
    expect(doc.items.map((item) => item.objectId)).toEqual(['2', '3', '4']);
    expect(doc.bases).toEqual([
      { name: 'mount', displayColor: '#EA9E33FF' },
      { name: 'cap', displayColor: '#C64C42FF' },
      { name: 'gear - 15 teeth', displayColor: '#3D84C6FF' },
    ]);
    for (const [index, object] of doc.objects.entries()) {
      expect(object.pid).toBe('1');
      expect(object.pindex).toBe(String(index));
      expect(object.triangleP1s).toEqual([index, index]);
    }
    expect(objectColor(doc, doc.objects[0])).toBe('#EA9E33FF');
    expect(objectColor(doc, doc.objects[1])).toBe('#C64C42FF');
    expect(objectColor(doc, doc.objects[2])).toBe('#3D84C6FF');
    expect(result.parts).toEqual([
      { id: '2', role: 'mount', name: 'mount', color: '#EA9E33' },
      { id: '3', role: 'cap', name: 'cap', color: '#C64C42' },
      { id: '4', role: 'gear', name: 'gear - 15 teeth', color: '#3D84C6' },
    ]);
  });

  it('names pattern layers and crank parts with active preview colors', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: PRINT_PLATE_SENTINEL_COLORS.gearBody },
      { id: '5', color: PRINT_PLATE_SENTINEL_COLORS.pattern1 },
      { id: '6', color: PRINT_PLATE_SENTINEL_COLORS.pattern2 },
      { id: '7', color: FIXED.crankHandle },
      { id: '8', color: FIXED.crankInsert },
    ]);

    const result = transformPrintPlate3mf(raw, {
      gear_pattern: 'rosette',
      crank_enabled: true,
      gear_teeth: 18,
      pattern_body_preview_color: '#102030',
      pattern_color_1_preview_color: '#405060',
      pattern_color_2_preview_color: '#708090',
    });
    const doc = parseModel(result.bytes);
    const expected = [
      { id: '2', name: 'mount', color: '#EA9E33' },
      { id: '3', name: 'cap', color: '#C64C42' },
      { id: '4', name: 'gear - 18 teeth', color: '#102030' },
      { id: '5', name: 'pattern 1', color: '#405060' },
      { id: '6', name: 'pattern 2', color: '#708090' },
      { id: '7', name: 'crank handle', color: '#669E5B' },
      { id: '8', name: 'crank insert', color: '#9E70BC' },
    ];

    expect(doc.objects.map((object) => ({ id: object.id, name: object.name }))).toEqual(
      expected.map(({ id, name }) => ({ id, name })),
    );
    expect(doc.items.map((item) => item.objectId)).toEqual(expected.map(({ id }) => id));
    expect(doc.bases).toEqual(
      expected.map(({ name, color }) => ({ name, displayColor: `${color}FF` })),
    );
    for (const [index, object] of doc.objects.entries()) {
      expect(object.pid).toBe('1');
      expect(object.pindex).toBe(String(index));
      expect(object.triangleP1s).toEqual([index, index]);
      expect(objectColor(doc, object)).toBe(`${expected[index].color}FF`);
    }
    expect(result.parts).toEqual([
      { id: '2', role: 'mount', name: 'mount', color: '#EA9E33' },
      { id: '3', role: 'cap', name: 'cap', color: '#C64C42' },
      { id: '4', role: 'gear', name: 'gear - 18 teeth', color: '#102030' },
      { id: '5', role: 'pattern-1', name: 'pattern 1', color: '#405060' },
      { id: '6', role: 'pattern-2', name: 'pattern 2', color: '#708090' },
      { id: '7', role: 'crank-handle', name: 'crank handle', color: '#669E5B' },
      { id: '8', role: 'crank-insert', name: 'crank insert', color: '#9E70BC' },
    ]);
  });

  it('omits pattern 2 and crank parts for a one-color pattern without crank', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: PRINT_PLATE_SENTINEL_COLORS.gearBody },
      { id: '5', color: PRINT_PLATE_SENTINEL_COLORS.pattern1 },
    ]);

    const result = transformPrintPlate3mf(raw, { gear_pattern: 'radioactive' });
    const doc = parseModel(result.bytes);

    expect(doc.objects.map((object) => object.name)).toEqual([
      'mount',
      'cap',
      'gear - 15 teeth',
      'pattern 1',
    ]);
    expect(doc.items.map((item) => item.objectId)).toEqual(['2', '3', '4', '5']);
    expect(doc.bases).toEqual([
      { name: 'mount', displayColor: '#EA9E33FF' },
      { name: 'cap', displayColor: '#C64C42FF' },
      { name: 'gear - 15 teeth', displayColor: '#3D7FB8FF' },
      { name: 'pattern 1', displayColor: '#F2A65AFF' },
    ]);
    expect(result.parts.map((part) => part.name)).toEqual([
      'mount',
      'cap',
      'gear - 15 teeth',
      'pattern 1',
    ]);
  });

  it('keeps part identities and colors when custom colors match other parts', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: PRINT_PLATE_SENTINEL_COLORS.gearBody },
      { id: '5', color: PRINT_PLATE_SENTINEL_COLORS.pattern1 },
      { id: '6', color: PRINT_PLATE_SENTINEL_COLORS.pattern2 },
      { id: '7', color: FIXED.crankHandle },
      { id: '8', color: FIXED.crankInsert },
    ]);

    const result = transformPrintPlate3mf(raw, {
      gear_pattern: 'rosette',
      crank_enabled: true,
      pattern_body_preview_color: '#ea9e33',
      pattern_color_1_preview_color: '#c64c42',
      pattern_color_2_preview_color: '#669e5b',
    });
    const doc = parseModel(result.bytes);
    const expected = [
      { id: '2', role: 'mount', name: 'mount', color: '#EA9E33' },
      { id: '3', role: 'cap', name: 'cap', color: '#C64C42' },
      { id: '4', role: 'gear', name: 'gear - 15 teeth', color: '#EA9E33' },
      { id: '5', role: 'pattern-1', name: 'pattern 1', color: '#C64C42' },
      { id: '6', role: 'pattern-2', name: 'pattern 2', color: '#669E5B' },
      { id: '7', role: 'crank-handle', name: 'crank handle', color: '#669E5B' },
      { id: '8', role: 'crank-insert', name: 'crank insert', color: '#9E70BC' },
    ];

    expect(result.parts).toEqual(expected);
    expect(doc.objects.map((object) => object.name)).toEqual(expected.map(({ name }) => name));
    expect(doc.bases).toEqual(
      expected.map(({ name, color }) => ({ name, displayColor: `${color}FF` })),
    );
    for (const [index, object] of doc.objects.entries()) {
      expect(object.pindex).toBe(String(index));
      expect(objectColor(doc, object)).toBe(`${expected[index].color}FF`);
    }
  });

  it.each([
    { crank: false, layers: 0, names: ['mount', 'cap', 'gear - 15 teeth'] },
    { crank: false, layers: 1, names: ['mount', 'cap', 'gear - 15 teeth', 'pattern 1'] },
    {
      crank: false,
      layers: 2,
      names: ['mount', 'cap', 'gear - 15 teeth', 'pattern 1', 'pattern 2'],
    },
    {
      crank: true,
      layers: 0,
      names: ['mount', 'cap', 'gear - 15 teeth', 'crank handle', 'crank insert'],
    },
    {
      crank: true,
      layers: 1,
      names: ['mount', 'cap', 'gear - 15 teeth', 'pattern 1', 'crank handle', 'crank insert'],
    },
    {
      crank: true,
      layers: 2,
      names: [
        'mount',
        'cap',
        'gear - 15 teeth',
        'pattern 1',
        'pattern 2',
        'crank handle',
        'crank insert',
      ],
    },
  ])(
    'emits only the expected objects for crank=$crank and $layers pattern layers',
    ({ crank, layers, names }) => {
      const rawObjects: RawObjectSpec[] = [
        { id: '2', color: FIXED.mount },
        { id: '3', color: FIXED.cap },
        {
          id: '4',
          color: layers > 0 ? PRINT_PLATE_SENTINEL_COLORS.gearBody : FIXED.gearNoPattern,
        },
      ];
      if (layers >= 1) {
        rawObjects.push({ id: String(rawObjects.length + 2), color: PRINT_PLATE_SENTINEL_COLORS.pattern1 });
      }
      if (layers >= 2) {
        rawObjects.push({ id: String(rawObjects.length + 2), color: PRINT_PLATE_SENTINEL_COLORS.pattern2 });
      }
      if (crank) {
        rawObjects.push(
          { id: String(rawObjects.length + 2), color: FIXED.crankHandle },
          { id: String(rawObjects.length + 3), color: FIXED.crankInsert },
        );
      }

      const result = transformPrintPlate3mf(makeRaw3mf(rawObjects), {
        gear_pattern: layers > 0 ? 'rosette' : 'none',
        crank_enabled: crank,
      });
      const doc = parseModel(result.bytes);

      expect(result.parts.map((part) => part.name)).toEqual(names);
      expect(doc.objects.map((object) => object.name)).toEqual(names);
      expect(doc.bases).toHaveLength(names.length);
    },
  );

  it('omits the cap for a clip post print plate', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '4', color: FIXED.gearNoPattern },
    ]);

    const result = transformPrintPlate3mf(raw, { center_post_style: 'clip' });
    const doc = parseModel(result.bytes);

    expect(result.parts.map((part) => part.role)).toEqual(['mount', 'gear']);
    expect(doc.objects.map((object) => object.name)).toEqual(['mount', 'gear - 15 teeth']);
    expect(doc.items.map((item) => item.objectId)).toEqual(['2', '4']);
  });

  it('rejects a cap object when the clip post is selected', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: FIXED.gearNoPattern },
    ]);

    expect(() => transformPrintPlate3mf(raw, { center_post_style: 'clip' })).toThrow(
      /must not contain a cap/i,
    );
  });

  it('orders build items into print plate order regardless of raw object order', () => {
    const raw = makeRaw3mf(
      [
        { id: '7', color: FIXED.crankInsert },
        { id: '4', color: PRINT_PLATE_SENTINEL_COLORS.pattern2 },
        { id: '2', color: FIXED.mount },
        { id: '8', color: PRINT_PLATE_SENTINEL_COLORS.gearBody },
        { id: '5', color: PRINT_PLATE_SENTINEL_COLORS.pattern1 },
        { id: '3', color: FIXED.cap },
        { id: '6', color: FIXED.crankHandle },
      ],
      { buildOrder: ['6', '5', '4', '3', '2', '8', '7'] },
    );

    const result = transformPrintPlate3mf(raw, {
      gear_pattern: 'rosette',
      crank_enabled: true,
    });
    const doc = parseModel(result.bytes);

    expect(result.parts.map((part) => part.id)).toEqual(['2', '3', '8', '5', '4', '6', '7']);
    expect(doc.items.map((item) => item.objectId)).toEqual([
      '2',
      '3',
      '8',
      '5',
      '4',
      '6',
      '7',
    ]);
    const namesById = Object.fromEntries(
      doc.objects.map((object) => [object.id, object.name]),
    );
    expect(namesById).toEqual({
      '2': 'mount',
      '3': 'cap',
      '8': 'gear - 15 teeth',
      '5': 'pattern 1',
      '4': 'pattern 2',
      '6': 'crank handle',
      '7': 'crank insert',
    });
  });

  it('recognizes sentinel raw colors and applies custom mount, cap, and crank colors', () => {
    const raw = makeRaw3mf([
      { id: '2', color: PRINT_PLATE_SENTINEL_COLORS.mount },
      { id: '3', color: PRINT_PLATE_SENTINEL_COLORS.cap },
      { id: '4', color: FIXED.gearNoPattern },
      { id: '5', color: PRINT_PLATE_SENTINEL_COLORS.crankHandle },
      { id: '6', color: PRINT_PLATE_SENTINEL_COLORS.crankInsert },
    ]);

    const result = transformPrintPlate3mf(raw, {
      crank_enabled: true,
      mount_preview_color: '#102030',
      cap_preview_color: '#405060',
      crank_handle_preview_color: '#708090',
      crank_insert_preview_color: '#a0b0c0',
    });
    const doc = parseModel(result.bytes);
    const expected = [
      { id: '2', role: 'mount', name: 'mount', color: '#102030' },
      { id: '3', role: 'cap', name: 'cap', color: '#405060' },
      { id: '4', role: 'gear', name: 'gear - 15 teeth', color: '#3D84C6' },
      { id: '5', role: 'crank-handle', name: 'crank handle', color: '#708090' },
      { id: '6', role: 'crank-insert', name: 'crank insert', color: '#A0B0C0' },
    ];

    expect(result.parts).toEqual(expected);
    expect(doc.bases).toEqual(
      expected.map(({ name, color }) => ({ name, displayColor: `${color}FF` })),
    );
    for (const [index, object] of doc.objects.entries()) {
      expect(objectColor(doc, object)).toBe(`${expected[index].color}FF`);
    }
  });

  it('fails clearly when an object has an unexpected color', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: FIXED.gearNoPattern },
      { id: '5', color: '#010203' },
    ]);

    expect(() => transformPrintPlate3mf(raw)).toThrow(/unexpected color/i);
  });

  it('fails clearly when a required part is missing', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
    ]);

    expect(() => transformPrintPlate3mf(raw)).toThrow(/missing the gear/i);
  });

  it('rejects duplicate part roles', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: FIXED.gearNoPattern },
      { id: '5', color: FIXED.mount },
    ]);

    expect(() => transformPrintPlate3mf(raw)).toThrow(/duplicate mount/i);
  });

  it('rejects invalid preview color overrides', () => {
    const raw = makeRaw3mf([
      { id: '2', color: FIXED.mount },
      { id: '3', color: FIXED.cap },
      { id: '4', color: PRINT_PLATE_SENTINEL_COLORS.gearBody },
      { id: '5', color: PRINT_PLATE_SENTINEL_COLORS.pattern1 },
    ]);

    expect(() =>
      transformPrintPlate3mf(raw, { pattern_color_1_preview_color: 'not-a-color' }),
    ).toThrow(/invalid pattern_color_1_preview_color/i);
  });
});

describe('renderPrintPlate3mf', () => {
  it('renders with sentinel overrides and transforms to active preview colors', async () => {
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
    const client = {
      async renderPartToRaw3mf(
        part: string,
        overrides: ParameterOverrides = {},
        options?: { lazyUnion?: boolean },
      ): Promise<RenderResult> {
        calls.push({ part, overrides: { ...overrides }, options });
        return { format: '3mf', bytes: raw, elapsedMs: 123, logs: ['render log'] };
      },
    };
    const overrides = {
      gear_pattern: 'rosette',
      crank_enabled: true,
      gear_teeth: 16,
      curve_segments: 64,
      pattern_body_preview_color: FIXED.mount,
      pattern_color_1_preview_color: FIXED.cap,
      pattern_color_2_preview_color: FIXED.crankHandle,
    };

    const result = await renderPrintPlate3mf(client, overrides);

    expect(calls).toHaveLength(1);
    expect(calls[0].part).toBe('print_plate');
    expect(calls[0].options).toEqual({ lazyUnion: true });
    expect(calls[0].overrides).toEqual(printPlateSentinelOverrides(overrides));
    expect(calls[0].overrides.pattern_body_preview_color).toBe(
      PRINT_PLATE_SENTINEL_COLORS.gearBody,
    );
    expect(calls[0].overrides.gear_pattern).toBe('rosette');
    expect(calls[0].overrides.curve_segments).toBe(64);
    expect(result.rawBytes).toBe(raw);
    expect(result.renderMs).toBe(123);
    expect(result.logs).toEqual(['render log']);

    const doc = parseModel(result.bytes);
    expect(doc.objects.map((object) => object.name)).toEqual([
      'mount',
      'cap',
      'gear - 16 teeth',
      'pattern 1',
      'pattern 2',
      'crank handle',
      'crank insert',
    ]);
    expect(result.parts.map(({ role, color }) => ({ role, color }))).toEqual([
      { role: 'mount', color: '#EA9E33' },
      { role: 'cap', color: '#C64C42' },
      { role: 'gear', color: '#EA9E33' },
      { role: 'pattern-1', color: '#C64C42' },
      { role: 'pattern-2', color: '#669E5B' },
      { role: 'crank-handle', color: '#669E5B' },
      { role: 'crank-insert', color: '#9E70BC' },
    ]);
  });
});
