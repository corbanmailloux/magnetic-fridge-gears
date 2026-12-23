import type { OpenScadClient } from './openscad/client';
import type { ParameterValue } from './openscad/types';
import type { ParameterValues } from './parameters/metadata';
import { parameterOverrides } from './parameters/url';
import {
  renderPrintPlate3mf,
  type PrintPlateExportResult,
} from './print-plate-3mf';
import { overridesForQuality } from './render/quality';

export const PRINT_PLATE_3MF_MIME_TYPE = 'model/3mf';

const DEFAULT_GEAR_TEETH = 15;
const DEFAULT_GEAR_PATTERN_DEPTH = 0.8;
const DEFAULT_FINGER_HOLE_COUNT = 1;

export interface DownloadAnchor {
  href: string;
  download: string;
  rel: string;
  style: { display: string };
  click(): void;
  remove(): void;
}

export interface DownloadEnvironment {
  createObjectURL(blob: Blob): string;
  revokeObjectURL(url: string): void;
  createElement(tagName: 'a'): DownloadAnchor;
  appendToBody(anchor: DownloadAnchor): void;
}

export interface PrintPlateDownloadExport {
  filename: string;
  result: PrintPlateExportResult;
}

function readNumber(
  values: ParameterValues,
  name: string,
  fallback: number,
): number {
  const value: ParameterValue | undefined = values[name];
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

function sanitizeToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Deterministic filename describing the active print plate features:
 * `magnetic_gear_print_plate_<teeth>t[_<pattern>][_crank][_finger_<count>].3mf`.
 */
export function buildPrintPlateFilename(values: ParameterValues): string {
  const teeth = readNumber(values, 'gear_teeth', DEFAULT_GEAR_TEETH);
  const teethToken =
    Number.isInteger(teeth) && teeth > 0 ? `${teeth}t` : `${DEFAULT_GEAR_TEETH}t`;
  const tokens = [teethToken];

  const pattern =
    typeof values.gear_pattern === 'string'
      ? sanitizeToken(values.gear_pattern)
      : 'none';
  const patternDepth = readNumber(
    values,
    'gear_pattern_depth',
    DEFAULT_GEAR_PATTERN_DEPTH,
  );
  if (pattern !== '' && pattern !== 'none' && patternDepth > 0) {
    tokens.push(pattern);
  }

  if (values.crank_enabled === true) {
    tokens.push('crank');
  }

  if (values.finger_hole_enabled === true) {
    const count = readNumber(
      values,
      'finger_hole_count',
      DEFAULT_FINGER_HOLE_COUNT,
    );
    tokens.push(
      Number.isInteger(count) && count > 0 ? `finger_${count}` : 'finger',
    );
  }

  return `magnetic_gear_print_plate_${tokens.join('_')}.3mf`;
}

/**
 * Render the print plate 3MF for download at full detail regardless of the
 * preview quality, using the configuration snapshot for the filename.
 */
export async function renderPrintPlateForDownload(
  renderer: Pick<OpenScadClient, 'renderPartToRaw3mf'>,
  values: ParameterValues,
): Promise<PrintPlateDownloadExport> {
  const filename = buildPrintPlateFilename(values);
  const overrides = overridesForQuality(parameterOverrides(values), 'full');
  const result = await renderPrintPlate3mf(renderer, overrides);
  return { filename, result };
}

function browserDownloadEnvironment(): DownloadEnvironment {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function' ||
    typeof URL.revokeObjectURL !== 'function'
  ) {
    throw new Error('Browser download support is unavailable');
  }
  return {
    createObjectURL: (blob) => URL.createObjectURL(blob),
    revokeObjectURL: (url) => URL.revokeObjectURL(url),
    createElement: (tagName) => document.createElement(tagName),
    appendToBody: (anchor) => {
      document.body.append(anchor as HTMLAnchorElement);
    },
  };
}

/** Trigger a browser download for the 3MF bytes without navigating away. */
export function download3mfBytes(
  bytes: Uint8Array,
  filename: string,
  environment: DownloadEnvironment = browserDownloadEnvironment(),
): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: PRINT_PLATE_3MF_MIME_TYPE });
  const url = environment.createObjectURL(blob);
  let anchor: DownloadAnchor | undefined;
  try {
    anchor = environment.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    environment.appendToBody(anchor);
    anchor.click();
  } finally {
    try {
      anchor?.remove();
    } finally {
      environment.revokeObjectURL(url);
    }
  }
}
