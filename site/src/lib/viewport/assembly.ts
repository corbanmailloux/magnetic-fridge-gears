import { parseThreeMf, type ThreeMfModel } from './three-mf';

export interface AssemblyRenderer {
  renderPartToRaw3mf(
    part: 'assembly',
    overrides?: { show_hardware: boolean },
    options?: { lazyUnion: boolean },
  ): Promise<{ bytes: Uint8Array }>;
}

/**
 * Render the assembly with lazy-union so each printable part and the dummy
 * hardware keep their own preview color, then parse it for the viewport.
 */
export async function renderAssemblyModel(
  renderer: AssemblyRenderer,
  showHardware: boolean,
): Promise<ThreeMfModel> {
  const result = await renderer.renderPartToRaw3mf(
    'assembly',
    { show_hardware: showHardware },
    { lazyUnion: true },
  );
  return parseThreeMf(result.bytes);
}
