import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PreviewRenderScheduler,
  type PreviewModelInfo,
  type PreviewRenderInfo,
  type PreviewRenderJob,
} from '../src/lib/render/preview-scheduler';
import { createRenderTarget } from '../src/lib/render/targets';

const REDUCED_DELAY = 20;
const FULL_DELAY = 400;

interface PendingRender<T> {
  job: PreviewRenderJob;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

interface Recorder<T> {
  starts: PreviewRenderInfo[];
  models: Array<{ model: T; info: PreviewModelInfo }>;
  errors: Array<{ error: unknown; info: PreviewRenderInfo }>;
  loading: boolean[];
  handlers: {
    onLoadingChange: (loading: boolean) => void;
    onRenderStart: (info: PreviewRenderInfo) => void;
    onModel: (model: T, info: PreviewModelInfo) => void;
    onError: (error: unknown, info: PreviewRenderInfo) => void;
  };
}

function createRecorder<T>(): Recorder<T> {
  const starts: PreviewRenderInfo[] = [];
  const models: Array<{ model: T; info: PreviewModelInfo }> = [];
  const errors: Array<{ error: unknown; info: PreviewRenderInfo }> = [];
  const loading: boolean[] = [];
  return {
    starts,
    models,
    errors,
    loading,
    handlers: {
      onLoadingChange: (value) => loading.push(value),
      onRenderStart: (info) => starts.push(info),
      onModel: (model, info) => models.push({ model, info }),
      onError: (error, info) => errors.push({ error, info }),
    },
  };
}

async function flushMicrotasks(): Promise<void> {
  for (let index = 0; index < 8; index += 1) {
    await Promise.resolve();
  }
}

function createFakeRenderer<T>() {
  const calls: PreviewRenderJob[] = [];
  const pending: PendingRender<T>[] = [];
  const render = (job: PreviewRenderJob): Promise<T> => {
    calls.push(job);
    return new Promise<T>((resolve, reject) => {
      pending.push({ job, resolve, reject });
    });
  };

  const resolveNext = async (value: T): Promise<void> => {
    const next = pending.shift();
    if (!next) {
      throw new Error('No pending render to resolve');
    }
    next.resolve(value);
    await flushMicrotasks();
  };

  const rejectNext = async (error: unknown): Promise<void> => {
    const next = pending.shift();
    if (!next) {
      throw new Error('No pending render to reject');
    }
    next.reject(error);
    await flushMicrotasks();
  };

  return { calls, pending, render, resolveNext, rejectNext };
}

function createScheduler<T>(
  renderer: ReturnType<typeof createFakeRenderer<T>>,
  recorder: Recorder<T>,
): PreviewRenderScheduler<T> {
  return new PreviewRenderScheduler<T>({
    render: renderer.render,
    reducedDelayMs: REDUCED_DELAY,
    fullDelayMs: FULL_DELAY,
    ...recorder.handlers,
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('PreviewRenderScheduler', () => {
  it('renders reduced detail quickly, then full detail after the idle delay', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const target = createRenderTarget({ gear_teeth: 18, curve_segments: 64 });

    scheduler.request(target);
    expect(renderer.calls).toHaveLength(0);
    expect(recorder.loading.at(-1)).toBe(true);

    await vi.advanceTimersByTimeAsync(REDUCED_DELAY - 1);
    expect(renderer.calls).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    expect(renderer.calls).toHaveLength(1);
    expect(renderer.calls[0]).toMatchObject({
      targetKey: target.key,
      quality: 'reduced',
      overrides: { gear_teeth: 18, curve_segments: 32 },
    });
    expect(recorder.starts.at(-1)).toEqual({ key: target.key, quality: 'reduced' });
    expect(recorder.models).toHaveLength(0);

    await renderer.resolveNext('reduced-model');
    expect(recorder.models).toEqual([
      {
        model: 'reduced-model',
        info: { key: target.key, quality: 'reduced', cached: false },
      },
    ]);
    // Full detail is still pending, so progress stays visible.
    expect(scheduler.isLoading).toBe(true);
    expect(renderer.calls).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(FULL_DELAY - REDUCED_DELAY - 1);
    expect(renderer.calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(renderer.calls).toHaveLength(2);
    expect(renderer.calls[1]).toMatchObject({
      targetKey: target.key,
      quality: 'full',
      overrides: { gear_teeth: 18, curve_segments: 64 },
    });
    expect(recorder.starts.at(-1)).toEqual({ key: target.key, quality: 'full' });

    await renderer.resolveNext('full-model');
    expect(recorder.models.at(-1)).toEqual({
      model: 'full-model',
      info: { key: target.key, quality: 'full', cached: false },
    });
    expect(scheduler.isLoading).toBe(false);
    expect(recorder.loading.at(-1)).toBe(false);
  });

  it('renders full detail immediately for immediate requests', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const target = createRenderTarget({ gear_teeth: 18 });

    scheduler.request(target, { immediate: true });
    expect(renderer.calls).toHaveLength(1);
    expect(renderer.calls[0]).toMatchObject({
      targetKey: target.key,
      quality: 'full',
      overrides: { gear_teeth: 18 },
    });
    expect(scheduler.isLoading).toBe(true);

    await renderer.resolveNext('full-model');
    expect(recorder.models.at(-1)).toMatchObject({
      model: 'full-model',
      info: { quality: 'full', cached: false },
    });
    expect(scheduler.isLoading).toBe(false);
  });

  it('returns full cache hits without worker renders and clears pending timers', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const targetA = createRenderTarget({ gear_teeth: 18 });
    const targetB = createRenderTarget({ gear_teeth: 20 });

    scheduler.request(targetA);
    await vi.advanceTimersByTimeAsync(REDUCED_DELAY);
    await renderer.resolveNext('A-reduced');
    await vi.advanceTimersByTimeAsync(FULL_DELAY - REDUCED_DELAY);
    await renderer.resolveNext('A-full');
    expect(renderer.calls).toHaveLength(2);

    // Revisiting A returns from cache with no worker render or loading state.
    scheduler.request(targetA);
    expect(recorder.models.at(-1)).toMatchObject({
      model: 'A-full',
      info: { key: targetA.key, quality: 'full', cached: true },
    });
    expect(scheduler.isLoading).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(renderer.calls).toHaveLength(2);

    // Start B, then return to cached A before B's full render is due.
    scheduler.request(targetB);
    await vi.advanceTimersByTimeAsync(REDUCED_DELAY);
    expect(renderer.calls).toHaveLength(3);
    expect(renderer.calls[2]).toMatchObject({ quality: 'reduced', targetKey: targetB.key });

    scheduler.request(targetA);
    expect(recorder.models.at(-1)).toMatchObject({
      model: 'A-full',
      info: { quality: 'full', cached: true },
    });
    await renderer.resolveNext('B-reduced-stale');
    await vi.advanceTimersByTimeAsync(1000);
    expect(renderer.calls).toHaveLength(3);
    expect(recorder.models.at(-1)?.model).toBe('A-full');
    expect(scheduler.isLoading).toBe(false);
  });

  it('keeps reduced and full cache entries separate', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const targetA = createRenderTarget({ gear_teeth: 18 });
    const targetB = createRenderTarget({ gear_teeth: 20 });

    scheduler.request(targetA);
    await vi.advanceTimersByTimeAsync(REDUCED_DELAY);
    await renderer.resolveNext('A-reduced');
    expect(renderer.calls).toHaveLength(1);

    // Leave A before its full render; only its reduced result is cached.
    scheduler.request(targetB);
    await vi.advanceTimersByTimeAsync(0);
    scheduler.request(targetA);
    await vi.advanceTimersByTimeAsync(0);

    expect(renderer.calls).toHaveLength(1);
    expect(recorder.models).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          model: 'A-reduced',
          info: expect.objectContaining({ quality: 'reduced', cached: true }),
        }),
      ]),
    );
    expect(scheduler.getCached(targetA, 'reduced')).toBe('A-reduced');
    expect(scheduler.getCached(targetA, 'full')).toBeUndefined();

    // Reduced cache hit still schedules the missing full-detail render.
    await vi.advanceTimersByTimeAsync(REDUCED_DELAY);
    expect(renderer.calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(FULL_DELAY - REDUCED_DELAY);
    expect(renderer.calls).toHaveLength(2);
    expect(renderer.calls[1]).toMatchObject({
      quality: 'full',
      targetKey: targetA.key,
    });
    await renderer.resolveNext('A-full');
    expect(scheduler.getCached(targetA, 'full')).toBe('A-full');
  });

  it('never lets a superseded result overwrite a newer model', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const targetA = createRenderTarget({ gear_teeth: 18 });
    const targetB = createRenderTarget({ gear_teeth: 20 });

    // Populate B's full cache entry.
    scheduler.request(targetB, { immediate: true });
    await renderer.resolveNext('B-full');
    const modelsAfterB = recorder.models.length;

    // Start A, then return to cached B while A is still rendering.
    scheduler.request(targetA, { immediate: true });
    expect(renderer.calls).toHaveLength(2);
    scheduler.request(targetB, { immediate: true });
    expect(recorder.models.length).toBeGreaterThan(modelsAfterB);
    expect(recorder.models.at(-1)).toMatchObject({
      model: 'B-full',
      info: { quality: 'full', cached: true },
    });
    const countAfterNewerB = recorder.models.length;
    expect(scheduler.isLoading).toBe(false);

    await renderer.resolveNext('A-full-stale');
    expect(recorder.models).toHaveLength(countAfterNewerB);
    expect(recorder.models.at(-1)?.model).toBe('B-full');
    // Stale results may still populate the cache for later revisits.
    expect(scheduler.getCached(targetA, 'full')).toBe('A-full-stale');
  });

  it('ignores failures from superseded renders', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const targetA = createRenderTarget({ gear_teeth: 18 });
    const targetB = createRenderTarget({ gear_teeth: 20 });

    scheduler.request(targetB, { immediate: true });
    await renderer.resolveNext('B-full');
    scheduler.request(targetA, { immediate: true });
    scheduler.request(targetB, { immediate: true });

    await renderer.rejectNext(new Error('stale failure'));
    expect(recorder.errors).toEqual([]);
    expect(recorder.models.at(-1)?.model).toBe('B-full');
    expect(scheduler.isLoading).toBe(false);
  });

  it('coalesces rapid parameter changes into one reduced and one full render', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const targets = Array.from({ length: 12 }, (_, index) =>
      createRenderTarget({ gear_teeth: 10 + index }),
    );

    for (const target of targets) {
      scheduler.request(target);
      await vi.advanceTimersByTimeAsync(10);
    }
    // Ensure the coalesced reduced work for the final target is pending.
    await vi.advanceTimersByTimeAsync(REDUCED_DELAY);

    const latest = targets.at(-1)!;
    // Only one reduced render may be active; no obsolete full renders queued.
    expect(renderer.calls).toHaveLength(1);
    expect(renderer.calls[0].quality).toBe('reduced');
    expect(renderer.calls.some((call) => call.quality === 'full')).toBe(false);

    // Finish the active stale reduced render; only the latest target follows.
    await renderer.resolveNext('stale-reduced');
    expect(renderer.calls).toHaveLength(2);
    expect(renderer.calls[1]).toMatchObject({
      quality: 'reduced',
      targetKey: latest.key,
      overrides: { gear_teeth: 21, curve_segments: 32 },
    });
    expect(recorder.models).toEqual([]);

    await renderer.resolveNext('latest-reduced');
    expect(recorder.models.at(-1)).toMatchObject({
      model: 'latest-reduced',
      info: { key: latest.key, quality: 'reduced', cached: false },
    });

    // After the idle period only the final configuration renders full detail.
    await vi.advanceTimersByTimeAsync(FULL_DELAY);
    expect(renderer.calls).toHaveLength(3);
    expect(renderer.calls[2]).toMatchObject({
      quality: 'full',
      targetKey: latest.key,
      overrides: { gear_teeth: 21 },
    });
    await renderer.resolveNext('latest-full');
    expect(recorder.models.at(-1)).toMatchObject({
      model: 'latest-full',
      info: { key: latest.key, quality: 'full', cached: false },
    });
    expect(scheduler.isLoading).toBe(false);
  });

  it('ensures full detail on demand, waits for in-flight work, and reuses the full cache', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const target = createRenderTarget({ gear_teeth: 18, curve_segments: 96 });

    scheduler.request(target);
    await vi.advanceTimersByTimeAsync(REDUCED_DELAY);
    expect(renderer.calls).toHaveLength(1);
    expect(renderer.calls[0].quality).toBe('reduced');

    const fullPromise = scheduler.ensureFullDetail(target);
    // Single-flight: full detail waits for the active reduced render.
    expect(renderer.calls).toHaveLength(1);
    await renderer.resolveNext('reduced-model');
    expect(renderer.calls).toHaveLength(2);
    expect(renderer.calls[1]).toMatchObject({
      targetKey: target.key,
      quality: 'full',
      overrides: { gear_teeth: 18, curve_segments: 96 },
    });

    await renderer.resolveNext('full-model');
    await expect(fullPromise).resolves.toBe('full-model');
    expect(recorder.models.at(-1)).toMatchObject({
      model: 'full-model',
      info: { quality: 'full', cached: false },
    });
    expect(scheduler.isLoading).toBe(false);

    // Cached full detail resolves without another worker render.
    await expect(scheduler.ensureFullDetail(target)).resolves.toBe('full-model');
    await vi.advanceTimersByTimeAsync(1000);
    expect(renderer.calls).toHaveLength(2);
  });

  it('reports current render failures, clears pending full work, and stays usable', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const target = createRenderTarget({ gear_teeth: 18 });

    scheduler.request(target);
    await vi.advanceTimersByTimeAsync(REDUCED_DELAY);
    await renderer.rejectNext(new Error('bad geometry'));

    expect(recorder.errors).toHaveLength(1);
    expect(recorder.errors[0].info).toEqual({ key: target.key, quality: 'reduced' });
    expect(scheduler.isLoading).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(renderer.calls).toHaveLength(1);

    // A new request after a failure starts fresh.
    scheduler.request(target);
    await vi.advanceTimersByTimeAsync(REDUCED_DELAY);
    expect(renderer.calls).toHaveLength(2);
    await renderer.resolveNext('recovered');
    expect(recorder.models.at(-1)?.model).toBe('recovered');
  });

  it('cancels scheduled preview work for hidden tabs', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const target = createRenderTarget({ gear_teeth: 18 });

    scheduler.request(target);
    expect(scheduler.isLoading).toBe(true);
    scheduler.cancelPending();
    expect(scheduler.isLoading).toBe(false);

    await vi.advanceTimersByTimeAsync(1000);
    expect(renderer.calls).toHaveLength(0);
    expect(recorder.models).toHaveLength(0);
  });

  it('rejects pending ensureFullDetail promises on dispose', async () => {
    const renderer = createFakeRenderer<string>();
    const recorder = createRecorder<string>();
    const scheduler = createScheduler(renderer, recorder);
    const target = createRenderTarget({ gear_teeth: 18 });

    const fullPromise = scheduler.ensureFullDetail(target);
    expect(renderer.calls).toHaveLength(1);
    scheduler.dispose();
    await expect(fullPromise).rejects.toThrow('Preview render scheduler was disposed');

    await renderer.resolveNext('late-result');
    expect(recorder.models).toHaveLength(0);
  });
});
