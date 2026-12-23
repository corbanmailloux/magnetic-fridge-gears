import type { OpenScadClient } from '../openscad/client';
import type { ParameterOverrides } from '../openscad/types';
import { renderPrintPlate3mf } from '../print-plate-3mf';
import { parseThreeMf, type ThreeMfModel } from './three-mf';

export type PrintPlateRenderer = Pick<OpenScadClient, 'renderPartToRaw3mf'>;

/**
 * Render the processed print plate 3MF (named, ordered, active preview colors)
 * with the print plate parameter overrides and parse it for the viewport.
 */
export async function renderPrintPlateModel(
  renderer: PrintPlateRenderer,
  overrides: ParameterOverrides = {},
): Promise<ThreeMfModel> {
  const result = await renderPrintPlate3mf(renderer, overrides);
  return parseThreeMf(result.bytes);
}
