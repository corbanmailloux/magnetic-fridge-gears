import type { ParameterOverrides } from '../openscad/types';
import { parseThreeMf, type ThreeMfModel } from './three-mf';

export type PreviewModelPart = 'assembly' | 'assembly_section' | 'assembly_exploded';

export interface PreviewRenderer {
  renderPartToRaw3mf(
    part: PreviewModelPart,
    overrides?: ParameterOverrides,
    options?: { lazyUnion: boolean },
  ): Promise<{ bytes: Uint8Array }>;
}

export type AssemblyRenderer = PreviewRenderer;

/**
 * Render an assembly-style preview part with lazy-union so each component and
 * the dummy hardware keep their own preview color, then parse it for the
 * viewport. `show_hardware` is always set from the viewport toggle.
 */
export async function renderPreviewModel(
  renderer: PreviewRenderer,
  part: PreviewModelPart,
  showHardware: boolean,
  overrides: ParameterOverrides = {},
): Promise<ThreeMfModel> {
  const result = await renderer.renderPartToRaw3mf(
    part,
    { ...overrides, show_hardware: showHardware },
    { lazyUnion: true },
  );
  return parseThreeMf(result.bytes);
}

/** Render the assembled preview (`part="assembly"`). */
export function renderAssemblyModel(
  renderer: AssemblyRenderer,
  showHardware: boolean,
  overrides: ParameterOverrides = {},
): Promise<ThreeMfModel> {
  return renderPreviewModel(renderer, 'assembly', showHardware, overrides);
}
