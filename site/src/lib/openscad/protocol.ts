import type { InitResult, RenderRequest, RenderResult } from './types';

export type WorkerRequest =
  | { id: number; type: 'init' }
  | { id: number; type: 'render'; request: RenderRequest };

export type WorkerResponse =
  | { id: number; type: 'init'; ok: true; result: InitResult }
  | { id: number; type: 'render'; ok: true; result: RenderResult }
  | {
      id: number;
      type: 'init' | 'render';
      ok: false;
      error: { message: string; logs: string[] };
    };
