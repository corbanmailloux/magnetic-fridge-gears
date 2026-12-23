import { describe, expect, it } from 'vitest';
import { LineSegments, Mesh, Raycaster, Vector3, type MeshStandardMaterial } from 'three';
import {
  applyPartHighlight,
  createModelGroup,
  disposeObject3D,
  PART_HIGHLIGHT_EMISSIVE,
  pickPart,
  pointerToNdc,
} from '../src/lib/viewport/scene-model';
import { computePlateBedLayout, createPrintPlateBed } from '../src/lib/viewport/plate-bed';
import type { ThreeMfModel } from '../src/lib/viewport/three-mf';

function twoPartModel(): ThreeMfModel {
  const triangle = [0, 0, 0, 10, 0, 0, 0, 20, 0];
  return {
    parts: [
      {
        objectId: '2',
        name: 'mount',
        colorHex: '#ea9e33',
        positions: new Float32Array(triangle),
        indices: new Uint32Array([0, 1, 2]),
        bounds: { min: [0, 0, 0], max: [10, 20, 0] },
      },
      {
        objectId: '3',
        name: 'gear - 15 teeth',
        colorHex: '#3d84c6',
        positions: new Float32Array(triangle),
        indices: new Uint32Array([0, 1, 2]),
        bounds: { min: [0, 0, 0], max: [10, 20, 0] },
      },
    ],
    bounds: { min: [0, 0, 0], max: [10, 20, 0] },
  };
}

function meshesOf(root: ReturnType<typeof createModelGroup>): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((object) => {
    if (object instanceof Mesh) {
      meshes.push(object);
    }
  });
  return meshes;
}

describe('part metadata and highlighting', () => {
  it('tags each mesh with its 3MF object id and name', () => {
    const group = createModelGroup(twoPartModel());
    const [mount, gear] = meshesOf(group);

    expect(mount.userData.partId).toBe('2');
    expect(mount.userData.partName).toBe('mount');
    expect(gear.userData.partId).toBe('3');
    expect(gear.userData.partName).toBe('gear - 15 teeth');
  });

  it('highlights the active part with an emissive glow and resets the rest', () => {
    const group = createModelGroup(twoPartModel());
    const [mount, gear] = meshesOf(group);
    const mountMaterial = mount.material as MeshStandardMaterial;
    const gearMaterial = gear.material as MeshStandardMaterial;

    applyPartHighlight(group, '3');
    expect(gearMaterial.emissive.getHex()).toBe(PART_HIGHLIGHT_EMISSIVE);
    expect(gearMaterial.emissiveIntensity).toBeGreaterThan(0);
    expect(mountMaterial.emissiveIntensity).toBe(0);

    applyPartHighlight(group, '2');
    expect(mountMaterial.emissive.getHex()).toBe(PART_HIGHLIGHT_EMISSIVE);
    expect(mountMaterial.emissiveIntensity).toBeGreaterThan(0);
    expect(gearMaterial.emissiveIntensity).toBe(0);

    applyPartHighlight(group, null);
    expect(mountMaterial.emissiveIntensity).toBe(0);
    expect(gearMaterial.emissiveIntensity).toBe(0);
  });
});

describe('pickPart', () => {
  it('returns the object id and name for a ray hit', () => {
    const group = createModelGroup(twoPartModel());
    group.updateMatrixWorld(true);
    const raycaster = new Raycaster(new Vector3(5, 5, -5), new Vector3(0, -1, 0));

    const hit = pickPart(group, raycaster);

    expect(hit).not.toBeNull();
    expect(hit!.objectId).toBe('2');
    expect(hit!.name).toBe('mount');
  });

  it('returns null when the ray misses the model', () => {
    const group = createModelGroup(twoPartModel());
    group.updateMatrixWorld(true);
    const raycaster = new Raycaster(new Vector3(50, 5, -5), new Vector3(0, -1, 0));

    expect(pickPart(group, raycaster)).toBeNull();
  });
});

describe('pointerToNdc', () => {
  const rect = { left: 100, top: 50, width: 200, height: 100 };

  it('maps pointer positions into normalized device coordinates', () => {
    expect(pointerToNdc(200, 100, rect)).toEqual({ x: 0, y: 0 });
    expect(pointerToNdc(100, 50, rect)).toEqual({ x: -1, y: 1 });
    expect(pointerToNdc(300, 150, rect)).toEqual({ x: 1, y: -1 });
    expect(pointerToNdc(150, 75, rect)).toEqual({ x: -0.5, y: 0.5 });
  });
});

describe('disposeObject3D with lines', () => {
  it('disposes bed mesh and grid geometries and materials', () => {
    const group = createPrintPlateBed(
      computePlateBedLayout({ minX: 0, maxX: 20, minZ: 0, maxZ: 10 }),
    );
    let disposed = 0;
    group.traverse((object) => {
      if (object instanceof Mesh || object instanceof LineSegments) {
        object.geometry.addEventListener('dispose', () => {
          disposed += 1;
        });
        (object.material as MeshStandardMaterial).addEventListener('dispose', () => {
          disposed += 1;
        });
      }
    });

    disposeObject3D(group);

    expect(disposed).toBe(4);
  });
});
