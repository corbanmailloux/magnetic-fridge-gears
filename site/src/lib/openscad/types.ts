export type PartName =
  | 'assembly'
  | 'assembly_section'
  | 'assembly_exploded'
  | 'mount'
  | 'cap'
  | 'gear'
  | 'gear_body'
  | 'gear_pattern_1'
  | 'gear_pattern_2'
  | 'crank_handle'
  | 'crank_insert'
  | 'print_plate'
  | 'print_plate_body'
  | 'print_plate_pattern_1'
  | 'print_plate_pattern_2'
  | (string & {});

export type ParameterValue = string | number | boolean;

export type ParameterOverrides = Record<string, ParameterValue>;

export type ExportFormat = 'stl' | '3mf';

export interface RenderRequest {
  part: PartName;
  format: ExportFormat;
  overrides?: ParameterOverrides;
  /**
   * Keep a top-level union of objects in the exported file. Defaults to true
   * for raw 3MF exports and false for STL exports.
   */
  lazyUnion?: boolean;
}

export interface RenderResult {
  format: ExportFormat;
  bytes: Uint8Array;
  /** Wall time of the OpenSCAD render call inside the worker. */
  elapsedMs: number;
  logs: string[];
}

export interface InitResult {
  /** Exact version string reported by OpenSCAD's --info output. */
  version: string;
  buildInfo: string[];
  /** Time to fetch, instantiate, and query the WASM binary. */
  loadMs: number;
}
