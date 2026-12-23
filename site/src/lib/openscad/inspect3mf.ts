import { strFromU8, unzipSync } from 'fflate';

export interface Raw3mfObject {
  id: string;
  name: string;
  type?: string;
}

export interface Raw3mfBuildItem {
  objectId: string;
  partNumber?: string;
}

export interface Raw3mfInfo {
  modelPath: string;
  objects: Raw3mfObject[];
  buildItems: Raw3mfBuildItem[];
}

function parseAttributes(tag: string): Map<string, string> {
  const attrs = new Map<string, string>();
  for (const match of tag.matchAll(/([A-Za-z_][\w:.-]*)="([^"]*)"/g)) {
    attrs.set(match[1], match[2]);
  }
  return attrs;
}

/**
 * Read top-level object and build-item metadata from a raw OpenSCAD 3MF.
 * This only inspects the archive; it does not rewrite names or order.
 */
export function inspectRaw3mf(bytes: Uint8Array): Raw3mfInfo {
  const entries = unzipSync(bytes);
  const modelPath =
    Object.keys(entries).find((path) => path === '3D/3dmodel.model') ??
    Object.keys(entries).find((path) => path.endsWith('.model'));
  if (!modelPath) {
    throw new Error('No 3D model part found in 3MF archive');
  }
  const xml = strFromU8(entries[modelPath]);

  const objects: Raw3mfObject[] = [];
  for (const match of xml.matchAll(/<object\b([^>]*)>/g)) {
    const attrs = parseAttributes(match[1]);
    const id = attrs.get('id');
    if (!id) {
      continue;
    }
    const object: Raw3mfObject = {
      id,
      name: attrs.get('name') ?? '',
    };
    const type = attrs.get('type');
    if (type) {
      object.type = type;
    }
    objects.push(object);
  }

  const buildItems: Raw3mfBuildItem[] = [];
  for (const match of xml.matchAll(/<item\b([^>]*)\/?>/g)) {
    const attrs = parseAttributes(match[1]);
    const objectId = attrs.get('objectid');
    if (!objectId) {
      continue;
    }
    const item: Raw3mfBuildItem = { objectId };
    const partNumber = attrs.get('partnumber');
    if (partNumber) {
      item.partNumber = partNumber;
    }
    buildItems.push(item);
  }

  return { modelPath, objects, buildItems };
}
