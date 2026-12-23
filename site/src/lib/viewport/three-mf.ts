import { strFromU8, unzipSync } from 'fflate';

export type Vec3Tuple = [number, number, number];

export interface ThreeMfBounds {
  min: Vec3Tuple;
  max: Vec3Tuple;
}

export interface ThreeMfPart {
  objectId: string;
  name: string;
  /** Normalized sRGB color as #rrggbb. */
  colorHex: string;
  /** Triangle vertex positions, three floats per vertex. */
  positions: Float32Array;
  /** Triangle indices into positions, three per triangle. */
  indices: Uint32Array;
  bounds: ThreeMfBounds;
}

export interface ThreeMfModel {
  parts: ThreeMfPart[];
  bounds: ThreeMfBounds;
}

const FALLBACK_COLOR = '#cccccc';

function parseAttributes(tag: string): Map<string, string> {
  const attrs = new Map<string, string>();
  for (const match of tag.matchAll(/([A-Za-z_][\w:.-]*)="([^"]*)"/g)) {
    attrs.set(match[1], match[2]);
  }
  return attrs;
}

function normalizeColor(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const match = /^#([0-9a-fA-F]{6})(?:[0-9a-fA-F]{2})?$/.exec(value.trim());
  return match ? `#${match[1].toLowerCase()}` : null;
}

function numberAttribute(attrs: Map<string, string>, name: string): number | undefined {
  const raw = attrs.get(name);
  if (raw === undefined) {
    return undefined;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

/**
 * Parse the raw 3MF archive emitted by OpenSCAD into per-object geometry and
 * preview colors for the three.js viewport.
 */
export function parseThreeMf(bytes: Uint8Array): ThreeMfModel {
  const entries = unzipSync(bytes);
  const modelPath =
    Object.keys(entries).find((path) => path === '3D/3dmodel.model') ??
    Object.keys(entries).find((path) => path.endsWith('.model'));
  if (!modelPath) {
    throw new Error('No 3D model part found in 3MF archive');
  }
  const xml = strFromU8(entries[modelPath]);

  const materialGroups = new Map<string, string[]>();
  for (const groupMatch of xml.matchAll(/<basematerials\b([^>]*)>([\s\S]*?)<\/basematerials>/g)) {
    const groupAttrs = parseAttributes(groupMatch[1]);
    const groupId = groupAttrs.get('id');
    if (!groupId) {
      continue;
    }
    const colors: string[] = [];
    for (const baseMatch of groupMatch[2].matchAll(/<base\b([^>]*)\/?>/g)) {
      const baseAttrs = parseAttributes(baseMatch[1]);
      colors.push(normalizeColor(baseAttrs.get('displaycolor')) ?? FALLBACK_COLOR);
    }
    materialGroups.set(groupId, colors);
  }
  const firstMaterialGroup = materialGroups.values().next();
  const defaultColor = firstMaterialGroup.done
    ? FALLBACK_COLOR
    : (firstMaterialGroup.value[0] ?? FALLBACK_COLOR);

  const resolveMaterial = (pid: string | undefined, pindex: string | undefined): string | null => {
    if (pid === undefined || pindex === undefined) {
      return null;
    }
    const group = materialGroups.get(pid);
    if (!group) {
      return null;
    }
    const index = Number(pindex);
    if (!Number.isInteger(index) || index < 0 || index >= group.length) {
      return null;
    }
    return group[index];
  };

  const parts: ThreeMfPart[] = [];
  let objectIndex = 0;
  for (const objectMatch of xml.matchAll(/<object\b([^>]*)>([\s\S]*?)<\/object>/g)) {
    objectIndex += 1;
    const objectAttrs = parseAttributes(objectMatch[1]);
    const objectId = objectAttrs.get('id');
    if (!objectId) {
      continue;
    }
    const body = objectMatch[2];
    const objectPid = objectAttrs.get('pid');
    const objectPindex = objectAttrs.get('pindex');
    const objectDefaultColor =
      resolveMaterial(objectPid, objectPindex) ?? defaultColor;

    const positions: number[] = [];
    const min: Vec3Tuple = [Infinity, Infinity, Infinity];
    const max: Vec3Tuple = [-Infinity, -Infinity, -Infinity];
    for (const vertexMatch of body.matchAll(/<vertex\b([^>]*)\/?>/g)) {
      const attrs = parseAttributes(vertexMatch[1]);
      const x = numberAttribute(attrs, 'x');
      const y = numberAttribute(attrs, 'y');
      const z = numberAttribute(attrs, 'z');
      if (x === undefined || y === undefined || z === undefined) {
        continue;
      }
      positions.push(x, y, z);
      min[0] = Math.min(min[0], x);
      min[1] = Math.min(min[1], y);
      min[2] = Math.min(min[2], z);
      max[0] = Math.max(max[0], x);
      max[1] = Math.max(max[1], y);
      max[2] = Math.max(max[2], z);
    }
    if (positions.length === 0) {
      continue;
    }

    const indices: number[] = [];
    let triangleColor: string | null = null;
    for (const triangleMatch of body.matchAll(/<triangle\b([^>]*)\/?>/g)) {
      const attrs = parseAttributes(triangleMatch[1]);
      const v1 = numberAttribute(attrs, 'v1');
      const v2 = numberAttribute(attrs, 'v2');
      const v3 = numberAttribute(attrs, 'v3');
      if (v1 === undefined || v2 === undefined || v3 === undefined) {
        continue;
      }
      indices.push(v1, v2, v3);
      if (triangleColor === null) {
        const pid = attrs.get('pid') ?? objectPid;
        const pindex =
          attrs.get('p1') ??
          attrs.get('p2') ??
          attrs.get('p3') ??
          (pid === objectPid ? objectPindex : undefined);
        triangleColor = resolveMaterial(pid, pindex);
      }
    }
    if (indices.length === 0) {
      continue;
    }

    parts.push({
      objectId,
      name: objectAttrs.get('name') ?? `Object ${objectId ?? objectIndex}`,
      colorHex: triangleColor ?? objectDefaultColor,
      positions: new Float32Array(positions),
      indices: new Uint32Array(indices),
      bounds: { min, max },
    });
  }

  if (parts.length === 0) {
    throw new Error('3MF archive contains no mesh objects');
  }

  const bounds: ThreeMfBounds = {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  for (const part of parts) {
    for (let axis = 0; axis < 3; axis += 1) {
      bounds.min[axis] = Math.min(bounds.min[axis], part.bounds.min[axis]);
      bounds.max[axis] = Math.max(bounds.max[axis], part.bounds.max[axis]);
    }
  }

  return { parts, bounds };
}
