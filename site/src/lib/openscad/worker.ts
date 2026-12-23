import generatorSource from '../../../../magnet_gear_generator.scad?raw';
import { buildOpenScadArgs, INPUT_PATH, outputPathFor } from './cli';
import type { WorkerRequest, WorkerResponse } from './protocol';
import type { InitResult, RenderRequest, RenderResult } from './types';

interface OpenScadFS {
  writeFile(path: string, data: string | Uint8Array): void;
  readFile(path: string, options: { encoding: 'binary' }): Uint8Array;
}

interface OpenScadInstance {
  callMain(args: string[]): number;
  FS: OpenScadFS;
}

type OpenScadFactory = (options: Record<string, unknown>) => Promise<OpenScadInstance>;

const scope = self as unknown as DedicatedWorkerGlobalScope;

let logs: string[] = [];
let factoryPromise: Promise<OpenScadFactory> | undefined;
let buildInfoPromise: Promise<string[]> | undefined;

function wasmBaseUrl(): string {
  return new URL(`${import.meta.env.BASE_URL}wasm/`, scope.location.origin).href;
}

async function loadFactory(): Promise<OpenScadFactory> {
  if (!factoryPromise) {
    factoryPromise = (async () => {
      const factoryUrl = new URL('openscad.wasm.js', wasmBaseUrl()).href;
      const module = await import(/* @vite-ignore */ factoryUrl);
      return module.default as OpenScadFactory;
    })().catch((error) => {
      factoryPromise = undefined;
      throw error;
    });
  }
  return factoryPromise;
}

async function createInstance(): Promise<OpenScadInstance> {
  const factory = await loadFactory();
  const base = wasmBaseUrl();
  const instance = await factory({
    noInitialRun: true,
    locateFile: (path: string) => new URL(path, base).href,
    print: (text: string) => logs.push(text),
    printErr: (text: string) => logs.push(text),
  });
  instance.FS.writeFile(INPUT_PATH, generatorSource);
  return instance;
}

async function queryBuildInfo(): Promise<string[]> {
  if (!buildInfoPromise) {
    buildInfoPromise = (async () => {
      logs = [];
      const instance = await createInstance();
      // Some builds return a nonzero exit code for --info even though they
      // print the full report; rely on the captured output instead.
      try {
        instance.callMain(['--info']);
      } catch {
        // Keep the captured output below.
      }
      const output = [...logs];
      if (!output.some((entry) => entry.startsWith('OpenSCAD Version:'))) {
        throw new Error(`OpenSCAD --info did not report a version:\n${output.join('\n')}`);
      }
      return output;
    })().catch((error) => {
      buildInfoPromise = undefined;
      throw error;
    });
  }
  return buildInfoPromise;
}

function versionFromBuildInfo(buildInfo: string[]): string {
  const line = buildInfo.find((entry) => entry.startsWith('OpenSCAD Version:'));
  if (!line) {
    throw new Error('OpenSCAD --info did not report a version');
  }
  return line.slice('OpenSCAD Version:'.length).trim();
}

async function init(): Promise<InitResult> {
  const started = performance.now();
  const buildInfo = await queryBuildInfo();
  return {
    version: versionFromBuildInfo(buildInfo),
    buildInfo,
    loadMs: performance.now() - started,
  };
}

async function render(request: RenderRequest): Promise<RenderResult> {
  logs = [];
  // OpenSCAD's WASM build exits its Emscripten runtime after one callMain, so
  // each render gets a fresh instance from the cached module factory.
  const started = performance.now();
  const instance = await createInstance();
  const args = buildOpenScadArgs(request);
  const exitCode = instance.callMain(args);
  if (exitCode !== 0) {
    throw new Error(`OpenSCAD exited with code ${exitCode}`);
  }
  const output = instance.FS.readFile(outputPathFor(request.format), { encoding: 'binary' });
  const elapsedMs = performance.now() - started;
  return {
    format: request.format,
    bytes: output,
    elapsedMs,
    logs: [...logs],
  };
}

scope.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const message = event.data;
  if (message.type === 'init') {
    try {
      const result = await init();
      const response: WorkerResponse = { id: message.id, type: 'init', ok: true, result };
      scope.postMessage(response);
    } catch (error) {
      const response: WorkerResponse = {
        id: message.id,
        type: 'init',
        ok: false,
        error: {
          message: error instanceof Error ? error.message : String(error),
          logs: [...logs],
        },
      };
      scope.postMessage(response);
    }
    return;
  }

  try {
    const result = await render(message.request);
    const response: WorkerResponse = { id: message.id, type: 'render', ok: true, result };
    scope.postMessage(response, [result.bytes.buffer as ArrayBuffer]);
  } catch (error) {
    const response: WorkerResponse = {
      id: message.id,
      type: 'render',
      ok: false,
      error: {
        message: error instanceof Error ? error.message : String(error),
        logs: [...logs],
      },
    };
    scope.postMessage(response);
  }
});
