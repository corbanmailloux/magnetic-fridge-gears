import type { ParameterOverrides } from '../openscad/types';
import {
  renderPreviewModel,
  type PreviewRenderer,
} from './assembly';
import type { ThreeMfModel } from './three-mf';

export type ExplodedRenderer = PreviewRenderer;

/** Render the exploded assembly stack (`part="assembly_exploded"`). */
export function renderExplodedModel(
  renderer: ExplodedRenderer,
  showHardware: boolean,
  overrides: ParameterOverrides = {},
): Promise<ThreeMfModel> {
  return renderPreviewModel(renderer, 'assembly_exploded', showHardware, overrides);
}
