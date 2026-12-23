import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  Sphere,
  Vector3,
  MathUtils,
  type Material,
  type Object3D,
} from 'three';
import type { ThreeMfModel } from './three-mf';

/** View direction from the assembly toward the camera in three.js Y-up space. */
export const DEFAULT_VIEW_DIRECTION = new Vector3(0.85, 0.9, 1.05).normalize();

export interface ViewFraming {
  position: Vector3;
  target: Vector3;
}

/**
 * Convert the parsed 3MF parts into three.js meshes. OpenSCAD models are
 * Z-up, so the group is rotated into three.js Y-up space.
 */
export function createModelGroup(model: ThreeMfModel): Group {
  const root = new Group();
  root.name = 'assembly-model';
  root.rotation.x = -Math.PI / 2;

  for (const part of model.parts) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(part.positions, 3));
    geometry.setIndex(new BufferAttribute(part.indices, 1));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    const material = new MeshStandardMaterial({
      color: new Color(part.colorHex),
      roughness: 0.58,
      metalness: 0.04,
      flatShading: true,
    });

    const mesh = new Mesh(geometry, material);
    mesh.name = part.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  return root;
}

export function disposeObject3D(root: Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) {
      return;
    }
    object.geometry.dispose();
    const materials: Material[] = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of materials) {
      material.dispose();
    }
  });
}

/**
 * Compute an orbit camera position and target that fit the bounding sphere of
 * the model for the given viewport aspect ratio.
 */
export function frameBounds(
  bounds: Box3,
  aspect: number,
  fovDegrees = 38,
  padding = 1.12,
): ViewFraming {
  const sphere = bounds.getBoundingSphere(new Sphere());
  const target = sphere.center.clone();
  const radius = Math.max(sphere.radius, 1e-3);

  const verticalFov = MathUtils.degToRad(fovDegrees);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(aspect, 0.01));
  const fitFov = Math.min(verticalFov, horizontalFov);
  const distance = (radius / Math.sin(fitFov / 2)) * padding;

  const position = target
    .clone()
    .add(DEFAULT_VIEW_DIRECTION.clone().multiplyScalar(distance));

  return { position, target };
}
