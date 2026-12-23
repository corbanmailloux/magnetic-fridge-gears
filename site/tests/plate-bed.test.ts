import { describe, expect, it } from 'vitest';
import { LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial } from 'three';
import {
  applyPrintPlateBedTheme,
  computePlateBedLayout,
  createPlateGridPositions,
  createPrintPlateBed,
  PRINT_PLATE_BED_MARGIN_MM,
  PRINT_PLATE_GRID_SPACING_MM,
} from '../src/lib/viewport/plate-bed';
import { DARK_VIEWPORT_THEME, LIGHT_VIEWPORT_THEME } from '../src/lib/theme';

describe('computePlateBedLayout', () => {
  it('pads the model bounds and snaps the bed to 10 mm grid lines', () => {
    const layout = computePlateBedLayout({
      minX: -12.3,
      maxX: 33.7,
      minZ: -24.2,
      maxZ: 8.8,
    });

    expect(layout.spacing).toBe(PRINT_PLATE_GRID_SPACING_MM);
    expect(layout.spacing).toBe(10);
    expect(PRINT_PLATE_BED_MARGIN_MM).toBe(20);
    expect(layout.minX).toBe(-40);
    expect(layout.maxX).toBe(60);
    expect(layout.minZ).toBe(-50);
    expect(layout.maxZ).toBe(30);
    expect(layout.width).toBe(100);
    expect(layout.depth).toBe(80);
    expect(layout.centerX).toBe(10);
    expect(layout.centerZ).toBe(-10);
    expect(layout.xLines).toEqual([-40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60]);
    expect(layout.zLines).toEqual([-50, -40, -30, -20, -10, 0, 10, 20, 30]);
  });

  it('still creates a bed around a point-sized model', () => {
    const layout = computePlateBedLayout({ minX: 0, maxX: 0, minZ: 0, maxZ: 0 });

    expect(layout.width).toBeGreaterThan(0);
    expect(layout.depth).toBeGreaterThan(0);
    expect(layout.minX).toBe(-20);
    expect(layout.maxX).toBe(20);
    expect(layout.minZ).toBe(-20);
    expect(layout.maxZ).toBe(20);
  });
});

describe('createPlateGridPositions', () => {
  it('builds line segments on a 10 mm grid across the bed', () => {
    const layout = computePlateBedLayout({ minX: 0, maxX: 20, minZ: 0, maxZ: 10 });
    const positions = createPlateGridPositions(layout);

    expect(positions.length).toBe((layout.xLines.length + layout.zLines.length) * 2 * 3);
    const firstSegment = Array.from(positions.slice(0, 6));
    expect(firstSegment).toEqual([layout.minX, 0, layout.minZ, layout.minX, 0, layout.maxZ]);

    const xCoordinates = [...new Set(Array.from(positions).filter((_, index) => index % 3 === 0))].sort(
      (left, right) => left - right,
    );
    const steps = xCoordinates.slice(1).map((value, index) => value - xCoordinates[index]);
    expect(xCoordinates[1] - xCoordinates[0]).toBe(10);
    expect(steps.every((step) => step === 10)).toBe(true);
  });
});

describe('createPrintPlateBed', () => {
  it('builds a shadow-receiving bed surface with a 10 mm grid', () => {
    const layout = computePlateBedLayout({ minX: 0, maxX: 20, minZ: 0, maxZ: 10 });
    const group = createPrintPlateBed(layout);

    let surface: Mesh | null = null;
    let grid: LineSegments | null = null;
    group.traverse((object) => {
      if (object instanceof Mesh) {
        surface = object;
      }
      if (object instanceof LineSegments) {
        grid = object;
      }
    });

    expect(group.name).toBe('print-plate-bed');
    expect(surface).not.toBeNull();
    expect(surface!.name).toBe('print-plate-bed-surface');
    expect(surface!.receiveShadow).toBe(true);
    expect(surface!.castShadow).toBe(false);
    expect(grid).not.toBeNull();
    expect(grid!.name).toBe('print-plate-grid');
    const gridPosition = grid!.geometry.getAttribute('position');
    expect(gridPosition.count).toBe(positionsCount(layout));
    expect(group.position.x).toBe(0);
    expect(group.position.z).toBe(0);
  });

  it('uses and updates theme colors for the bed surface and grid', () => {
    const layout = computePlateBedLayout({ minX: 0, maxX: 20, minZ: 0, maxZ: 10 });
    const group = createPrintPlateBed(layout, DARK_VIEWPORT_THEME);

    let surface: Mesh | null = null;
    let grid: LineSegments | null = null;
    group.traverse((object) => {
      if (object instanceof Mesh) {
        surface = object;
      }
      if (object instanceof LineSegments) {
        grid = object;
      }
    });
    const surfaceMaterial = surface!.material as MeshStandardMaterial;
    const gridMaterial = grid!.material as LineBasicMaterial;
    expect(surfaceMaterial.color.getHex()).toBe(DARK_VIEWPORT_THEME.bedSurface);
    expect(gridMaterial.color.getHex()).toBe(DARK_VIEWPORT_THEME.bedGrid);
    expect(gridMaterial.opacity).toBe(DARK_VIEWPORT_THEME.bedGridOpacity);

    applyPrintPlateBedTheme(group, LIGHT_VIEWPORT_THEME);
    expect(surfaceMaterial.color.getHex()).toBe(LIGHT_VIEWPORT_THEME.bedSurface);
    expect(gridMaterial.color.getHex()).toBe(LIGHT_VIEWPORT_THEME.bedGrid);
    expect(gridMaterial.opacity).toBe(LIGHT_VIEWPORT_THEME.bedGridOpacity);
  });
});

function positionsCount(layout: ReturnType<typeof computePlateBedLayout>): number {
  return createPlateGridPositions(layout).length / 3;
}
