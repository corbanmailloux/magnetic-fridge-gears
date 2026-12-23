import { describe, expect, it } from 'vitest';
import { Box3, Mesh, PerspectiveCamera, Vector3, type MeshStandardMaterial } from 'three';
import {
  DEFAULT_VIEW_DIRECTION,
  createModelGroup,
  disposeObject3D,
  frameBounds,
  viewDirectionForTab,
} from '../src/lib/viewport/scene-model';
import type { ThreeMfModel } from '../src/lib/viewport/three-mf';

function sampleModel(): ThreeMfModel {
  return {
    parts: [
      {
        objectId: '2',
        name: 'OpenSCAD Model 1',
        colorHex: '#3d84c6',
        positions: new Float32Array([0, 0, 0, 10, 0, 0, 0, 20, 0, 0, 0, 5]),
        indices: new Uint32Array([0, 1, 2, 0, 1, 3]),
        bounds: { min: [0, 0, 0], max: [10, 20, 5] },
      },
    ],
    bounds: { min: [0, 0, 0], max: [10, 20, 5] },
  };
}

describe('createModelGroup', () => {
  it('creates shadowed meshes with preview materials and OpenSCAD Z-up orientation', () => {
    const group = createModelGroup(sampleModel());
    group.updateMatrixWorld(true);

    const meshes: Mesh[] = [];
    group.traverse((object) => {
      if (object instanceof Mesh) {
        meshes.push(object);
      }
    });

    expect(meshes).toHaveLength(1);
    const [mesh] = meshes;
    expect(mesh.name).toBe('OpenSCAD Model 1');
    expect(mesh.castShadow).toBe(true);
    expect(mesh.receiveShadow).toBe(true);
    expect(mesh.geometry.getAttribute('position').count).toBe(4);
    expect(mesh.geometry.index?.count).toBe(6);

    const material = mesh.material as MeshStandardMaterial;
    expect(material.flatShading).toBe(true);
    expect(material.color.getHexString()).toBe('3d84c6');

    const bounds = new Box3().setFromObject(group);
    expect(bounds.min.x).toBeCloseTo(0);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(bounds.min.z).toBeCloseTo(-20);
    expect(bounds.max.x).toBeCloseTo(10);
    expect(bounds.max.y).toBeCloseTo(5);
    expect(bounds.max.z).toBeCloseTo(0);
  });

  it('disposes mesh geometries and materials', () => {
    const group = createModelGroup(sampleModel());
    let disposed = 0;
    group.traverse((object) => {
      if (object instanceof Mesh) {
        object.geometry.addEventListener('dispose', () => {
          disposed += 1;
        });
        (object.material as MeshStandardMaterial).addEventListener('dispose', () => {
          disposed += 1;
        });
      }
    });

    disposeObject3D(group);

    expect(disposed).toBe(2);
  });
});

describe('frameBounds', () => {
  it('targets the bounds center and frames every corner inside the view', () => {
    const bounds = new Box3(new Vector3(-10, -5, -10), new Vector3(10, 15, 10));
    const aspect = 1.5;
    const framing = frameBounds(bounds, aspect, 38);

    expect(framing.target.toArray()).toEqual([0, 5, 0]);
    expect(framing.position.y).toBeGreaterThan(framing.target.y);

    const camera = new PerspectiveCamera(38, aspect, 0.1, 10_000);
    camera.position.copy(framing.position);
    camera.lookAt(framing.target);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();

    const corners = [
      new Vector3(bounds.min.x, bounds.min.y, bounds.min.z),
      new Vector3(bounds.min.x, bounds.min.y, bounds.max.z),
      new Vector3(bounds.min.x, bounds.max.y, bounds.min.z),
      new Vector3(bounds.min.x, bounds.max.y, bounds.max.z),
      new Vector3(bounds.max.x, bounds.min.y, bounds.min.z),
      new Vector3(bounds.max.x, bounds.min.y, bounds.max.z),
      new Vector3(bounds.max.x, bounds.max.y, bounds.min.z),
      new Vector3(bounds.max.x, bounds.max.y, bounds.max.z),
    ];
    for (const corner of corners) {
      const projected = corner.clone().project(camera);
      expect(Math.abs(projected.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(projected.y)).toBeLessThanOrEqual(1);
    }
  });

  it('pulls the camera back for narrower aspect ratios', () => {
    const bounds = new Box3(new Vector3(-10, -10, -10), new Vector3(10, 10, 10));
    const wide = frameBounds(bounds, 1.8, 38);
    const narrow = frameBounds(bounds, 0.6, 38);

    const wideDistance = wide.position.distanceTo(wide.target);
    const narrowDistance = narrow.position.distanceTo(narrow.target);
    expect(narrowDistance).toBeGreaterThan(wideDistance);
  });

  it('frames the cross-section cut face from the +X side on reset', () => {
    const bounds = new Box3(new Vector3(-40, -5, -30), new Vector3(0, 15, 30));
    const framing = frameBounds(bounds, 1.5, 38, 1.12, viewDirectionForTab('cross-section'));

    expect(framing.position.x).toBeGreaterThan(framing.target.x);
    expect(framing.position.x).toBeGreaterThan(0);
    expect(viewDirectionForTab('cross-section').x).toBeGreaterThan(viewDirectionForTab('assembly').x);
    expect(viewDirectionForTab('assembly')).toBe(DEFAULT_VIEW_DIRECTION);
    expect(viewDirectionForTab('exploded').y).toBeLessThan(viewDirectionForTab('assembly').y);
    expect(viewDirectionForTab('exploded').length()).toBeCloseTo(1);
  });
});
