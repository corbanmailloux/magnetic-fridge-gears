import type { ParameterOverrides } from '../openscad/types';
import {
  renderPreviewModel,
  type PreviewRenderer,
} from './assembly';
import type { ThreeMfModel } from './three-mf';

export type SectionRenderer = PreviewRenderer;

/** Render the vertical mid-plane cross-section (`part="assembly_section"`). */
export function renderSectionModel(
  renderer: SectionRenderer,
  showHardware: boolean,
  overrides: ParameterOverrides = {},
): Promise<ThreeMfModel> {
  return renderPreviewModel(renderer, 'assembly_section', showHardware, overrides);
}
