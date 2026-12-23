import type { WorkerResponse } from './protocol';
import type {
  ExportFormat,
  InitResult,
  ParameterOverrides,
  PartName,
  RenderRequest,
  RenderResult,
} from './types';

export class OpenScadWorkerError extends Error {
  readonly logs: string[];

  constructor(message: string, logs: string[] = []) {
    super(message);
    this.name = 'OpenScadWorkerError';
    this.logs = logs;
  }
}

interface PendingRequest {
  resolve: (value: never) => void;
  reject: (reason: unknown) => void;
}

export interface OpenScadClientOptions {
  workerFactory?: () => Worker;
}

/**
 * Browser-side client for the OpenSCAD Web Worker.
 * The worker is created lazily and kept alive across renders.
 */
export class OpenScadClient {
  private worker: Worker | undefined;
  private readonly workerFactory: () => Worker;
  private nextId = 1;
  private readonly pending = new Map<number, PendingRequest>();
  private initPromise: Promise<InitResult> | undefined;

  constructor(options: OpenScadClientOptions = {}) {
    this.workerFactory =
      options.workerFactory ??
      (() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
  }

  init(): Promise<InitResult> {
    if (!this.initPromise) {
      this.initPromise = this.request<InitResult>({ type: 'init' }).catch((error) => {
        this.initPromise = undefined;
        throw error;
      });
    }
    return this.initPromise;
  }

  async renderPart(request: RenderRequest): Promise<RenderResult> {
    await this.init();
    return this.request<RenderResult>({ type: 'render', request });
  }

  renderPartToStl(
    part: PartName,
    overrides: ParameterOverrides = {},
    options: { lazyUnion?: boolean } = {},
  ): Promise<RenderResult> {
    return this.renderPart({
      part,
      format: 'stl',
      overrides,
      ...(options.lazyUnion === undefined ? {} : { lazyUnion: options.lazyUnion }),
    });
  }

  renderPartToRaw3mf(
    part: PartName,
    overrides: ParameterOverrides = {},
    options: { lazyUnion?: boolean } = {},
  ): Promise<RenderResult> {
    return this.renderPart({
      part,
      format: '3mf',
      overrides,
      ...(options.lazyUnion === undefined ? {} : { lazyUnion: options.lazyUnion }),
    });
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = undefined;
    this.initPromise = undefined;
    for (const pending of this.pending.values()) {
      pending.reject(new Error('OpenSCAD worker was disposed'));
    }
    this.pending.clear();
  }

  private getWorker(): Worker {
    if (!this.worker) {
      this.worker = this.workerFactory();
      this.worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
        this.handleMessage(event.data);
      });
      this.worker.addEventListener('error', (event) => {
        const message = event.message || 'OpenSCAD worker failed';
        for (const pending of this.pending.values()) {
          pending.reject(new OpenScadWorkerError(message));
        }
        this.pending.clear();
      });
    }
    return this.worker;
  }

  private request<T>(
    payload: { type: 'init' } | { type: 'render'; request: RenderRequest },
  ): Promise<T> {
    const worker = this.getWorker();
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (value: never) => void,
        reject,
      });
      worker.postMessage({ ...payload, id });
    });
  }

  private handleMessage(message: WorkerResponse): void {
    const pending = this.pending.get(message.id);
    if (!pending) {
      return;
    }
    this.pending.delete(message.id);
    if (message.ok) {
      pending.resolve(message.result as never);
    } else {
      pending.reject(new OpenScadWorkerError(message.error.message, message.error.logs));
    }
  }
}

export type { ExportFormat, InitResult, ParameterOverrides, PartName, RenderRequest, RenderResult };
