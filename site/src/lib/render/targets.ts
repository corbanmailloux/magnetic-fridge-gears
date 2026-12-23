import type { ParameterOverrides } from '../openscad/types';
import type { RenderTarget } from './preview-scheduler';
export type { RenderTarget } from './preview-scheduler';

/** Stable JSON key for parameter overrides regardless of property order. */
export function stableOverridesKey(overrides: ParameterOverrides): string {
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(overrides).sort(([left], [right]) => left.localeCompare(right)),
    ),
  );
}

export function createRenderTarget(overrides: ParameterOverrides): RenderTarget {
  const snapshot: ParameterOverrides = { ...overrides };
  return { key: stableOverridesKey(snapshot), overrides: snapshot };
}

function previewRenderTarget(
  showHardware: boolean,
  overrides: ParameterOverrides,
): RenderTarget {
  return createRenderTarget({ ...overrides, show_hardware: showHardware });
}

export function assemblyRenderTarget(
  showHardware: boolean,
  overrides: ParameterOverrides,
): RenderTarget {
  return previewRenderTarget(showHardware, overrides);
}

export function sectionRenderTarget(
  showHardware: boolean,
  overrides: ParameterOverrides,
): RenderTarget {
  return previewRenderTarget(showHardware, overrides);
}

export function explodedRenderTarget(
  showHardware: boolean,
  overrides: ParameterOverrides,
): RenderTarget {
  return previewRenderTarget(showHardware, overrides);
}

export function printPlateRenderTarget(overrides: ParameterOverrides): RenderTarget {
  return createRenderTarget(overrides);
}
