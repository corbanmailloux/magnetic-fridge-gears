import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  Sphere,
  Vector3,
  MathUtils,
  type Material,
  type Object3D,
  type Raycaster,
} from 'three';
import type { ViewportTab } from '../url-state';
import type { ThreeMfModel } from './three-mf';

/** View direction from the assembly toward the camera in three.js Y-up space. */
export const DEFAULT_VIEW_DIRECTION = new Vector3(0.85, 0.9, 1.05).normalize();

/**
 * View direction for the cross-section tab. The cut plane is x = 0 in both
 * OpenSCAD and three.js space (the kept half is x <= 0), so the camera sits
 * on the +X side to look at the capped cut face.
 */
export const CROSS_SECTION_VIEW_DIRECTION = new Vector3(1, 0.28, 0.36).normalize();

/**
 * Nearly side-on view direction for the exploded tab so the vertical gaps
 * between stacked components stay visible instead of overlapping in
 * projection.
 */
export const EXPLODED_VIEW_DIRECTION = new Vector3(0.9, 0.2, 1.1).normalize();

export function viewDirectionForTab(tab: ViewportTab): Vector3 {
  if (tab === 'cross-section') {
    return CROSS_SECTION_VIEW_DIRECTION;
  }
  if (tab === 'exploded') {
    return EXPLODED_VIEW_DIRECTION;
  }
  return DEFAULT_VIEW_DIRECTION;
}

/** Emissive glow applied to the hovered or selected part. */
export const PART_HIGHLIGHT_EMISSIVE = 0xff8a3d;

export interface PickedPart {
  objectId: string;
  name: string;
}

export interface PointerRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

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
    mesh.userData.partId = part.objectId;
    mesh.userData.partName = part.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  return root;
}

export function disposeObject3D(root: Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof Mesh) && !(object instanceof LineSegments)) {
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

export interface PartHighlightStyle {
  emissive?: number;
  intensity?: number;
}

/** Apply an emissive highlight to the mesh for the active 3MF object, or clear it. */
export function applyPartHighlight(
  root: Object3D | null,
  partId: string | null,
  style: PartHighlightStyle = {},
): void {
  if (!root) {
    return;
  }
  const emissive = style.emissive ?? PART_HIGHLIGHT_EMISSIVE;
  const intensity = style.intensity ?? 0.55;
  root.traverse((object) => {
    if (!(object instanceof Mesh)) {
      return;
    }
    const materials: Material[] = Array.isArray(object.material)
      ? object.material
      : [object.material];
    const highlighted = partId !== null && object.userData.partId === partId;
    for (const material of materials) {
      if (!(material instanceof MeshStandardMaterial)) {
        continue;
      }
      material.emissive.setHex(highlighted ? emissive : 0x000000);
      material.emissiveIntensity = highlighted ? intensity : 0;
    }
  });
}

/** Return the first model mesh hit by a ray, if any. */
export function pickPart(root: Object3D | null, raycaster: Raycaster): PickedPart | null {
  if (!root) {
    return null;
  }
  const hits = raycaster.intersectObject(root, true);
  for (const hit of hits) {
    if (!(hit.object instanceof Mesh)) {
      continue;
    }
    const objectId = hit.object.userData.partId;
    const name = hit.object.userData.partName;
    if (typeof objectId === 'string' && typeof name === 'string') {
      return { objectId, name };
    }
  }
  return null;
}

/** Convert a client pointer position to normalized device coordinates. */
export function pointerToNdc(
  clientX: number,
  clientY: number,
  rect: PointerRect,
): { x: number; y: number } {
  const width = rect.width > 0 ? rect.width : 1;
  const height = rect.height > 0 ? rect.height : 1;
  const x = ((clientX - rect.left) / width) * 2 - 1;
  const y = -(((clientY - rect.top) / height) * 2 - 1);
  return { x: x === 0 ? 0 : x, y: y === 0 ? 0 : y };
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
  viewDirection: Vector3 = DEFAULT_VIEW_DIRECTION,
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
    .add(viewDirection.clone().normalize().multiplyScalar(distance));

  return { position, target };
}
