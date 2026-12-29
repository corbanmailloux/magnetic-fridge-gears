import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { OpenScadClient } from './openscad/client';
import type { ParameterOverrides, RenderResult } from './openscad/types';

export type PrintPlatePartRole =
  | 'mount'
  | 'cap'
  | 'gear'
  | 'pattern-1'
  | 'pattern-2'
  | 'crank-handle'
  | 'crank-insert';

/** Canonical print plate order: left-to-right, top-to-bottom, pattern after gear. */
export const PRINT_PLATE_ORDER: readonly PrintPlatePartRole[] = [
  'mount',
  'cap',
  'gear',
  'pattern-1',
  'pattern-2',
  'crank-handle',
  'crank-insert',
];

export const PRINT_PLATE_SENTINEL_COLORS = {
  mount: '#FF00E1',
  cap: '#FF00E2',
  crankHandle: '#FF00E4',
  crankInsert: '#FF00E5',
  gearBody: '#FF00F1',
  pattern1: '#FF00F2',
  pattern2: '#FF00F3',
} as const;

const DEFAULT_PREVIEW_COLORS = {
  mount: '#EA9E33',
  cap: '#C64C42',
  gearWithoutPattern: '#3D84C6',
  crankHandle: '#669E5B',
  crankInsert: '#9E70BC',
  gearBody: '#3D7FB8',
  pattern1: '#F2A65A',
  pattern2: '#F4F1DE',
} as const;

const DEFAULT_GEAR_TEETH = 15;

export interface PrintPlatePart {
  id: string;
  role: PrintPlatePartRole;
  name: string;
  color: string;
}

export interface PrintPlateTransformResult {
  bytes: Uint8Array;
  parts: PrintPlatePart[];
}

export interface PrintPlateExportResult extends PrintPlateTransformResult {
  /** Raw lazy-union OpenSCAD export before the transformation. */
  rawBytes: Uint8Array;
  renderMs: number;
  logs: string[];
}

interface PreviewSettings {
  gearTeeth: number;
  mountColor: string;
  capColor: string;
  gearBodyColor: string;
  pattern1Color: string;
  pattern2Color: string;
  crankHandleColor: string;
  crankInsertColor: string;
}

interface BaseMaterialsBlock {
  id: string;
  colors: Map<number, string>;
  start: number;
  end: number;
}

function escapeXmlAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function decodeXmlAttribute(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function parseAttributes(text: string): Map<string, string> {
  const attrs = new Map<string, string>();
  for (const match of text.matchAll(/([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const value = match[2] ?? match[3] ?? '';
    attrs.set(match[1], decodeXmlAttribute(value));
  }
  return attrs;
}

export function normalizePreviewColor(value: string, parameterName = 'preview color'): string {
  if (typeof value !== 'string') {
    throw new Error(`${parameterName} must be a hex color string`);
  }
  let hex = value.trim();
  if (
    hex.length >= 2 &&
    ((hex.startsWith('"') && hex.endsWith('"')) || (hex.startsWith("'") && hex.endsWith("'")))
  ) {
    hex = hex.slice(1, -1);
  }
  if (hex.startsWith('#')) {
    hex = hex.slice(1);
  }
  hex = hex.toUpperCase();
  if (hex.length === 3) {
    hex = [...hex].map((character) => character + character).join('');
  } else if (hex.length === 8) {
    hex = hex.slice(0, 6);
  }
  if (!/^[0-9A-F]{6}$/.test(hex)) {
    throw new Error(`Invalid ${parameterName}: ${value}`);
  }
  return `#${hex}`;
}

/** Overrides the configurable preview colors with collision-proof sentinels. */
export function printPlateSentinelOverrides(
  overrides: ParameterOverrides = {},
): ParameterOverrides {
  return {
    ...overrides,
    mount_preview_color: PRINT_PLATE_SENTINEL_COLORS.mount,
    cap_preview_color: PRINT_PLATE_SENTINEL_COLORS.cap,
    crank_handle_preview_color: PRINT_PLATE_SENTINEL_COLORS.crankHandle,
    crank_insert_preview_color: PRINT_PLATE_SENTINEL_COLORS.crankInsert,
    pattern_body_preview_color: PRINT_PLATE_SENTINEL_COLORS.gearBody,
    pattern_color_1_preview_color: PRINT_PLATE_SENTINEL_COLORS.pattern1,
    pattern_color_2_preview_color: PRINT_PLATE_SENTINEL_COLORS.pattern2,
  };
}

function parseBaseMaterials(xml: string): BaseMaterialsBlock[] {
  const blocks: BaseMaterialsBlock[] = [];
  for (const match of xml.matchAll(
    /<basematerials\b([^>]*)>([\s\S]*?)<\/basematerials>/g,
  )) {
    const start = match.index ?? 0;
    const attrs = parseAttributes(match[1]);
    const id = attrs.get('id');
    if (!id) {
      throw new Error('3MF basematerials resource is missing an id');
    }
    const colors = new Map<number, string>();
    let index = 0;
    for (const baseMatch of match[2].matchAll(/<base\b([^>]*?)\/?>/g)) {
      const baseAttrs = parseAttributes(baseMatch[1]);
      const displayColor = baseAttrs.get('displaycolor');
      if (displayColor) {
        colors.set(index, normalizePreviewColor(displayColor, '3MF base displaycolor'));
      }
      index += 1;
    }
    blocks.push({
      id,
      colors,
      start,
      end: start + match[0].length,
    });
  }
  return blocks;
}

interface ObjectBlock {
  id: string;
  color: string;
  role: PrintPlatePartRole;
  openTag: string;
  inner: string;
  start: number;
  end: number;
}

interface BuildItemBlock {
  objectId: string;
  raw: string;
}

function lookupBaseColor(
  blocks: BaseMaterialsBlock[],
  resourceId: string,
  baseIndex: number,
): string | undefined {
  const block = blocks.find((candidate) => candidate.id === resourceId);
  return block?.colors.get(baseIndex);
}

function findObjectBlocks(xml: string): Array<{
  start: number;
  end: number;
  openTag: string;
  inner: string;
}> {
  const blocks: Array<{ start: number; end: number; openTag: string; inner: string }> = [];
  for (const match of xml.matchAll(/<object\b[^>]*>/g)) {
    const start = match.index ?? 0;
    const openTag = match[0];
    if (openTag.endsWith('/>')) {
      blocks.push({ start, end: start + openTag.length, openTag, inner: '' });
      continue;
    }
    const close = xml.indexOf('</object>', start + openTag.length);
    if (close === -1) {
      throw new Error('3MF object is missing a closing </object> tag');
    }
    blocks.push({
      start,
      end: close + '</object>'.length,
      openTag,
      inner: xml.slice(start + openTag.length, close),
    });
  }
  return blocks;
}

function roleForRawColor(color: string): PrintPlatePartRole | undefined {
  switch (color) {
    case DEFAULT_PREVIEW_COLORS.mount:
    case PRINT_PLATE_SENTINEL_COLORS.mount:
      return 'mount';
    case DEFAULT_PREVIEW_COLORS.cap:
    case PRINT_PLATE_SENTINEL_COLORS.cap:
      return 'cap';
    case DEFAULT_PREVIEW_COLORS.gearWithoutPattern:
    case PRINT_PLATE_SENTINEL_COLORS.gearBody:
      return 'gear';
    case PRINT_PLATE_SENTINEL_COLORS.pattern1:
      return 'pattern-1';
    case PRINT_PLATE_SENTINEL_COLORS.pattern2:
      return 'pattern-2';
    case DEFAULT_PREVIEW_COLORS.crankHandle:
    case PRINT_PLATE_SENTINEL_COLORS.crankHandle:
      return 'crank-handle';
    case DEFAULT_PREVIEW_COLORS.crankInsert:
    case PRINT_PLATE_SENTINEL_COLORS.crankInsert:
      return 'crank-insert';
    default:
      return undefined;
  }
}

function parseObjectBlocks(xml: string, baseBlocks: BaseMaterialsBlock[]): ObjectBlock[] {
  const objects: ObjectBlock[] = [];
  for (const block of findObjectBlocks(xml)) {
    const attrs = parseAttributes(block.openTag.slice('<object'.length, -1));
    const id = attrs.get('id');
    if (!id) {
      throw new Error('3MF object is missing an id');
    }
    const objectPid = attrs.get('pid');
    const objectPindex = attrs.get('pindex');
    const materialKeys = new Set<string>();
    for (const triangleMatch of block.inner.matchAll(/<triangle\b([^>]*?)\/?>/g)) {
      const triangleAttrs = parseAttributes(triangleMatch[1]);
      const pid = triangleAttrs.get('pid') ?? objectPid;
      const pindex = triangleAttrs.get('p1') ?? objectPindex;
      if (!pid || pindex === undefined) {
        throw new Error(`3MF object ${id} has a triangle without a material reference`);
      }
      materialKeys.add(`${pid}:${pindex}`);
    }
    if (materialKeys.size > 1) {
      throw new Error(`3MF object ${id} has more than one material`);
    }
    let color: string | undefined;
    if (materialKeys.size === 1) {
      const [key] = [...materialKeys];
      const [pid, pindex] = key.split(':');
      color = lookupBaseColor(baseBlocks, pid, Number(pindex));
    } else if (objectPid && objectPindex !== undefined) {
      color = lookupBaseColor(baseBlocks, objectPid, Number(objectPindex));
    }
    if (!color) {
      throw new Error(`3MF object ${id} has no resolvable base material color`);
    }
    const role = roleForRawColor(color);
    if (!role) {
      throw new Error(`3MF object ${id} has an unexpected color ${color}`);
    }
    objects.push({
      id,
      color,
      role,
      openTag: block.openTag,
      inner: block.inner,
      start: block.start,
      end: block.end,
    });
  }
  return objects;
}

function parseBuildItems(xml: string): {
  openTag: string;
  items: BuildItemBlock[];
  start: number;
  end: number;
} {
  const buildMatch = /<build\b[^>]*>([\s\S]*?)<\/build>/.exec(xml);
  if (!buildMatch || buildMatch.index === undefined) {
    throw new Error('3MF model has no <build> section');
  }
  const openTagEnd = buildMatch[0].indexOf('>') + 1;
  const openTag = buildMatch[0].slice(0, openTagEnd);
  const items: BuildItemBlock[] = [];
  for (const itemMatch of buildMatch[1].matchAll(
    /<item\b[^>]*?(?:\/>|>[\s\S]*?<\/item>)/g,
  )) {
    const attrs = parseAttributes(itemMatch[0]);
    const objectId = attrs.get('objectid');
    if (!objectId) {
      throw new Error('3MF build item is missing an objectid');
    }
    items.push({ objectId, raw: itemMatch[0] });
  }
  const start = buildMatch.index;
  return {
    openTag,
    items,
    start,
    end: start + buildMatch[0].length,
  };
}

function replaceTagAttribute(tag: string, name: string, value: string): string {
  const pattern = new RegExp(`(\\s${name}\\s*=\\s*)("[^"]*"|'[^']*')`);
  const escaped = escapeXmlAttribute(value);
  if (pattern.test(tag)) {
    return tag.replace(pattern, (_match, prefix: string) => `${prefix}"${escaped}"`);
  }
  if (tag.endsWith('/>')) {
    return `${tag.slice(0, -2)} ${name}="${escaped}"/>`;
  }
  return `${tag.slice(0, -1)} ${name}="${escaped}">`;
}

function centerPostStyleFromOverrides(overrides: ParameterOverrides): string {
  const value = overrides.center_post_style;
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : 'screwed';
}

function gearTeethFromOverrides(overrides: ParameterOverrides): number {
  const value = overrides.gear_teeth;
  if (value === undefined) {
    return DEFAULT_GEAR_TEETH;
  }
  const teeth =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN;
  if (!Number.isInteger(teeth) || teeth <= 0) {
    throw new Error(`Invalid gear_teeth: ${String(value)}`);
  }
  return teeth;
}

function previewColorFromOverrides(
  overrides: ParameterOverrides,
  parameterName: string,
  fallback: string,
): string {
  const value = overrides[parameterName];
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== 'string') {
    throw new Error(`${parameterName} must be a hex color string`);
  }
  return normalizePreviewColor(value, parameterName);
}

function resolvePreviewSettings(overrides: ParameterOverrides): PreviewSettings {
  return {
    gearTeeth: gearTeethFromOverrides(overrides),
    mountColor: previewColorFromOverrides(
      overrides,
      'mount_preview_color',
      DEFAULT_PREVIEW_COLORS.mount,
    ),
    capColor: previewColorFromOverrides(
      overrides,
      'cap_preview_color',
      DEFAULT_PREVIEW_COLORS.cap,
    ),
    gearBodyColor: previewColorFromOverrides(
      overrides,
      'pattern_body_preview_color',
      DEFAULT_PREVIEW_COLORS.gearBody,
    ),
    pattern1Color: previewColorFromOverrides(
      overrides,
      'pattern_color_1_preview_color',
      DEFAULT_PREVIEW_COLORS.pattern1,
    ),
    pattern2Color: previewColorFromOverrides(
      overrides,
      'pattern_color_2_preview_color',
      DEFAULT_PREVIEW_COLORS.pattern2,
    ),
    crankHandleColor: previewColorFromOverrides(
      overrides,
      'crank_handle_preview_color',
      DEFAULT_PREVIEW_COLORS.crankHandle,
    ),
    crankInsertColor: previewColorFromOverrides(
      overrides,
      'crank_insert_preview_color',
      DEFAULT_PREVIEW_COLORS.crankInsert,
    ),
  };
}

function nameForRole(role: PrintPlatePartRole, gearTeeth: number): string {
  switch (role) {
    case 'mount':
      return 'mount';
    case 'cap':
      return 'cap';
    case 'gear':
      return `gear - ${gearTeeth} teeth`;
    case 'pattern-1':
      return 'pattern 1';
    case 'pattern-2':
      return 'pattern 2';
    case 'crank-handle':
      return 'crank handle';
    case 'crank-insert':
      return 'crank insert';
  }
}

function activeColorForRole(
  role: PrintPlatePartRole,
  settings: PreviewSettings,
  patternActive: boolean,
): string {
  switch (role) {
    case 'mount':
      return settings.mountColor;
    case 'cap':
      return settings.capColor;
    case 'gear':
      return patternActive
        ? settings.gearBodyColor
        : DEFAULT_PREVIEW_COLORS.gearWithoutPattern;
    case 'pattern-1':
      return settings.pattern1Color;
    case 'pattern-2':
      return settings.pattern2Color;
    case 'crank-handle':
      return settings.crankHandleColor;
    case 'crank-insert':
      return settings.crankInsertColor;
  }
}

export function transformPrintPlate3mf(
  rawBytes: Uint8Array,
  overrides: ParameterOverrides = {},
): PrintPlateTransformResult {
  const entries = unzipSync(rawBytes);
  const modelPath =
    Object.keys(entries).find((path) => path === '3D/3dmodel.model') ??
    Object.keys(entries).find((path) => path.endsWith('.model'));
  if (!modelPath) {
    throw new Error('No 3D model part found in 3MF archive');
  }
  const xml = strFromU8(entries[modelPath]);
  const baseBlocks = parseBaseMaterials(xml);
  if (baseBlocks.length === 0) {
    throw new Error('3MF model has no basematerials resource');
  }
  const materialId = baseBlocks[0].id;

  const objects = parseObjectBlocks(xml, baseBlocks);
  const objectsByRole = new Map<PrintPlatePartRole, ObjectBlock>();
  for (const object of objects) {
    if (objectsByRole.has(object.role)) {
      throw new Error(`Print plate 3MF has duplicate ${object.role} objects`);
    }
    objectsByRole.set(object.role, object);
  }
  const hasCap = centerPostStyleFromOverrides(overrides) !== 'clip';
  const requiredRoles = hasCap ? (['mount', 'cap', 'gear'] as const) : (['mount', 'gear'] as const);
  for (const required of requiredRoles) {
    if (!objectsByRole.has(required)) {
      throw new Error(`Print plate 3MF is missing the ${required} object`);
    }
  }
  if (!hasCap && objectsByRole.has('cap')) {
    throw new Error('Print plate 3MF with a clip post must not contain a cap object');
  }
  const patternActive =
    objectsByRole.get('gear')!.color === PRINT_PLATE_SENTINEL_COLORS.gearBody;
  if (!patternActive && (objectsByRole.has('pattern-1') || objectsByRole.has('pattern-2'))) {
    throw new Error('Print plate 3MF has pattern layers without a patterned gear body');
  }
  if (objectsByRole.has('pattern-2') && !objectsByRole.has('pattern-1')) {
    throw new Error('Print plate 3MF has pattern 2 without pattern 1');
  }
  if (
    objectsByRole.has('crank-handle') !==
    objectsByRole.has('crank-insert')
  ) {
    throw new Error('Print plate 3MF must contain both crank parts or neither');
  }

  const build = parseBuildItems(xml);
  const itemByObjectId = new Map<string, BuildItemBlock>();
  for (const item of build.items) {
    if (itemByObjectId.has(item.objectId)) {
      throw new Error(`Duplicate build item for object ${item.objectId}`);
    }
    itemByObjectId.set(item.objectId, item);
  }
  for (const object of objects) {
    if (!itemByObjectId.has(object.id)) {
      throw new Error(`Missing build item for object ${object.id}`);
    }
  }
  for (const item of build.items) {
    if (!objects.some((object) => object.id === item.objectId)) {
      throw new Error(`Build item references unknown object ${item.objectId}`);
    }
  }

  const previewSettings = resolvePreviewSettings(overrides);
  const gearTeeth = previewSettings.gearTeeth;
  const presentRoles = PRINT_PLATE_ORDER.filter((role) => objectsByRole.has(role));
  const baseIndexByRole = new Map<PrintPlatePartRole, number>();
  const parts: PrintPlatePart[] = [];
  const baseEntries: string[] = [];
  presentRoles.forEach((role, index) => {
    const object = objectsByRole.get(role)!;
    const name = nameForRole(role, gearTeeth);
    const color = activeColorForRole(role, previewSettings, patternActive);
    baseIndexByRole.set(role, index);
    baseEntries.push(
      `\t\t\t<base name="${escapeXmlAttribute(name)}" displaycolor="${color}FF"/>`,
    );
    parts.push({ id: object.id, role, name, color });
  });

  const newBaseBlock = [
    `\t\t<basematerials id="${escapeXmlAttribute(materialId)}">`,
    ...baseEntries,
    '\t\t</basematerials>',
  ].join('\n');

  const edits: Array<{ start: number; end: number; replacement: string }> = [];
  baseBlocks.forEach((block, index) => {
    edits.push({ start: block.start, end: block.end, replacement: index === 0 ? newBaseBlock : '' });
  });

  for (const object of objects) {
    const role = object.role;
    const index = baseIndexByRole.get(role)!;
    let openTag = replaceTagAttribute(object.openTag, 'name', nameForRole(role, gearTeeth));
    openTag = replaceTagAttribute(openTag, 'pid', materialId);
    openTag = replaceTagAttribute(openTag, 'pindex', String(index));
    const inner = object.inner.replace(/<triangle\b[^>]*?\/?>/g, (triangle) => {
      let updated = replaceTagAttribute(triangle, 'pid', materialId);
      updated = replaceTagAttribute(updated, 'p1', String(index));
      return updated;
    });
    const replacement = object.inner.length > 0
      ? `${openTag}${inner}</object>`
      : openTag;
    edits.push({ start: object.start, end: object.end, replacement });
  }

  const orderedItems = presentRoles.map((role) => {
    const object = objectsByRole.get(role)!;
    return itemByObjectId.get(object.id)!.raw;
  });
  const newBuild = `${build.openTag}\n\t\t${orderedItems.join('\n\t\t')}\n\t</build>`;
  edits.push({ start: build.start, end: build.end, replacement: newBuild });

  edits.sort((left, right) => right.start - left.start);
  let newXml = xml;
  for (const edit of edits) {
    newXml = newXml.slice(0, edit.start) + edit.replacement + newXml.slice(edit.end);
  }

  const outputEntries: Record<string, Uint8Array> = { ...entries };
  outputEntries[modelPath] = strToU8(newXml);
  return { bytes: zipSync(outputEntries), parts };
}

/**
 * Render the print plate with sentinel preview colors and transform the raw
 * lazy-union export into a named, ordered, material-assigned print plate 3MF.
 */
export async function renderPrintPlate3mf(
  client: Pick<OpenScadClient, 'renderPartToRaw3mf'>,
  overrides: ParameterOverrides = {},
): Promise<PrintPlateExportResult> {
  const raw: RenderResult = await client.renderPartToRaw3mf(
    'print_plate',
    printPlateSentinelOverrides(overrides),
    { lazyUnion: true },
  );
  const transformed = transformPrintPlate3mf(raw.bytes, overrides);
  return {
    ...transformed,
    rawBytes: raw.bytes,
    renderMs: raw.elapsedMs,
    logs: raw.logs,
  };
}
