import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three';
import {
  LIGHT_VIEWPORT_THEME,
  type ViewportTheme,
} from '../theme';

export const PRINT_PLATE_GRID_SPACING_MM = 10;
export const PRINT_PLATE_BED_MARGIN_MM = 20;

export interface PlateBedBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface PlateBedLayout extends PlateBedBounds {
  spacing: number;
  width: number;
  depth: number;
  centerX: number;
  centerZ: number;
  xLines: number[];
  zLines: number[];
}

function alignedFloor(value: number, spacing: number): number {
  return Math.floor(value / spacing + 1e-9) * spacing;
}

function alignedCeil(value: number, spacing: number): number {
  return Math.ceil(value / spacing - 1e-9) * spacing;
}

function axisLines(min: number, max: number, spacing: number): number[] {
  const count = Math.round((max - min) / spacing);
  const lines: number[] = [];
  for (let index = 0; index <= count; index += 1) {
    lines.push(min + index * spacing);
  }
  return lines;
}

/**
 * Compute a rectangular print bed around the model bounds, padded by a margin
 * and snapped to whole 10 mm grid cells.
 */
export function computePlateBedLayout(
  bounds: PlateBedBounds,
  spacing = PRINT_PLATE_GRID_SPACING_MM,
  margin = PRINT_PLATE_BED_MARGIN_MM,
): PlateBedLayout {
  if (!(spacing > 0)) {
    throw new Error('Print plate grid spacing must be positive');
  }
  let minX = alignedFloor(bounds.minX - margin, spacing);
  let maxX = alignedCeil(bounds.maxX + margin, spacing);
  let minZ = alignedFloor(bounds.minZ - margin, spacing);
  let maxZ = alignedCeil(bounds.maxZ + margin, spacing);
  if (maxX === minX) {
    minX -= spacing;
    maxX += spacing;
  }
  if (maxZ === minZ) {
    minZ -= spacing;
    maxZ += spacing;
  }
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    spacing,
    width: maxX - minX,
    depth: maxZ - minZ,
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
    xLines: axisLines(minX, maxX, spacing),
    zLines: axisLines(minZ, maxZ, spacing),
  };
}

/** Line-segment vertex positions for the bed grid, on the y = 0 plane. */
export function createPlateGridPositions(layout: PlateBedLayout): Float32Array {
  const positions: number[] = [];
  for (const x of layout.xLines) {
    positions.push(x, 0, layout.minZ, x, 0, layout.maxZ);
  }
  for (const z of layout.zLines) {
    positions.push(layout.minX, 0, z, layout.maxX, 0, z);
  }
  return new Float32Array(positions);
}

/**
 * Create the virtual print bed: a bed surface that receives soft shadows with
 * a 10 mm grid on top, colored for the active theme.
 */
export function createPrintPlateBed(
  layout: PlateBedLayout,
  theme: ViewportTheme = LIGHT_VIEWPORT_THEME,
): Group {
  const group = new Group();
  group.name = 'print-plate-bed';

  const surface = new Mesh(
    new PlaneGeometry(layout.width, layout.depth),
    new MeshStandardMaterial({
      color: theme.bedSurface,
      roughness: 0.94,
      metalness: 0,
    }),
  );
  surface.name = 'print-plate-bed-surface';
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(layout.centerX, 0, layout.centerZ);
  surface.receiveShadow = true;
  group.add(surface);

  const gridGeometry = new BufferGeometry();
  gridGeometry.setAttribute(
    'position',
    new Float32BufferAttribute(createPlateGridPositions(layout), 3),
  );
  const grid = new LineSegments(
    gridGeometry,
    new LineBasicMaterial({
      color: theme.bedGrid,
      transparent: true,
      opacity: theme.bedGridOpacity,
    }),
  );
  grid.name = 'print-plate-grid';
  grid.position.y = 0.03;
  group.add(grid);

  return group;
}

/** Update an existing print bed's surface and grid colors for a theme. */
export function applyPrintPlateBedTheme(
  bed: Group | null,
  theme: ViewportTheme,
): void {
  if (!bed) {
    return;
  }
  bed.traverse((object) => {
    if (
      object instanceof Mesh &&
      object.name === 'print-plate-bed-surface' &&
      object.material instanceof MeshStandardMaterial
    ) {
      object.material.color.setHex(theme.bedSurface);
    }
    if (
      object instanceof LineSegments &&
      object.name === 'print-plate-grid' &&
      object.material instanceof LineBasicMaterial
    ) {
      object.material.color.setHex(theme.bedGrid);
      object.material.opacity = theme.bedGridOpacity;
    }
  });
}
