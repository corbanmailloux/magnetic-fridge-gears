import type { ParameterOverrides } from '../openscad/types';
import { overridesForQuality, renderCacheKey, type RenderQuality } from './quality';

export type { RenderQuality };

export interface RenderTarget {
  /** Stable identity of the parameter set, including viewport-owned values. */
  key: string;
  /** Full-detail overrides for the target, before quality adjustments. */
  overrides: ParameterOverrides;
}

export interface PreviewRenderJob {
  targetKey: string;
  quality: RenderQuality;
  /** Cache identity including quality. */
  cacheKey: string;
  /** Overrides to pass to the renderer for this quality. */
  overrides: ParameterOverrides;
}

export interface PreviewRenderInfo {
  key: string;
  quality: RenderQuality;
}

export interface PreviewModelInfo extends PreviewRenderInfo {
  cached: boolean;
}

export interface PreviewSchedulerOptions<T> {
  render: (job: PreviewRenderJob) => Promise<T>;
  /** Small coalescing delay before a reduced preview render starts. */
  reducedDelayMs?: number;
  /** Idle period after the last parameter change before full detail renders. */
  fullDelayMs?: number;
  maxCacheEntries?: number;
  onLoadingChange?: (loading: boolean) => void;
  onRenderStart?: (info: PreviewRenderInfo) => void;
  onModel?: (model: T, info: PreviewModelInfo) => void;
  onError?: (error: unknown, info: PreviewRenderInfo) => void;
}

export const DEFAULT_REDUCED_DELAY_MS = 20;
export const DEFAULT_FULL_DELAY_MS = 400;
export const DEFAULT_MAX_CACHE_ENTRIES = 48;

interface PendingPreview {
  target: RenderTarget;
  quality: RenderQuality;
  token: number;
}

interface Waiter<T> {
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

interface PendingRequired<T> {
  job: PreviewRenderJob;
  waiters: Waiter<T>[];
}

interface ActiveRender<T> {
  job: PreviewRenderJob;
  /** Desired-request token when this render should update the preview. */
  previewToken: number | null;
  waiters: Waiter<T>[];
}

interface DesiredTarget {
  target: RenderTarget;
  token: number;
}

type CacheRead<T> = { hit: false } | { hit: true; value: T };

/**
 * Schedules two-tier preview renders for one view:
 *
 * - Parameter changes start a reduced-detail render quickly and reset an idle
 *   timer that starts a full-detail render once interaction settles.
 * - Results are cached by target key and quality so revisiting a configuration
 *   returns without touching the worker.
 * - At most one render is active at a time. Newer parameter changes supersede
 *   pending and in-flight preview work: stale results are cached but never
 *   applied, pending obsolete renders are dropped, and rapid changes coalesce
 *   to the latest target instead of building a queue.
 * - `ensureFullDetail` resolves a full-detail render for an explicit target,
 *   for download/export flows that must never use reduced preview geometry.
 */
export class PreviewRenderScheduler<T> {
  private readonly render: (job: PreviewRenderJob) => Promise<T>;
  private readonly reducedDelayMs: number;
  private readonly fullDelayMs: number;
  private readonly maxCacheEntries: number;
  private readonly onLoadingChange?: (loading: boolean) => void;
  private readonly onRenderStart?: (info: PreviewRenderInfo) => void;
  private readonly onModel?: (model: T, info: PreviewModelInfo) => void;
  private readonly onError?: (error: unknown, info: PreviewRenderInfo) => void;
  private readonly cache = new Map<string, T>();
  private readonly pendingRequired = new Map<string, PendingRequired<T>>();
  private desired: DesiredTarget | null = null;
  private tokenCounter = 0;
  private reducedTimer: ReturnType<typeof setTimeout> | undefined;
  private fullTimer: ReturnType<typeof setTimeout> | undefined;
  private pendingPreview: PendingPreview | null = null;
  private active: ActiveRender<T> | null = null;
  private loading = false;
  private disposed = false;

  constructor(options: PreviewSchedulerOptions<T>) {
    this.render = options.render;
    this.reducedDelayMs = options.reducedDelayMs ?? DEFAULT_REDUCED_DELAY_MS;
    this.fullDelayMs = options.fullDelayMs ?? DEFAULT_FULL_DELAY_MS;
    this.maxCacheEntries = Math.max(1, options.maxCacheEntries ?? DEFAULT_MAX_CACHE_ENTRIES);
    this.onLoadingChange = options.onLoadingChange;
    this.onRenderStart = options.onRenderStart;
    this.onModel = options.onModel;
    this.onError = options.onError;
  }

  get isLoading(): boolean {
    return this.loading;
  }

  /**
   * Request a target. Parameter changes use the two-tier reduced-then-full
   * flow; `immediate` skips reduced preview and renders full detail now
   * (initial load, tab switches, hardware toggle, history navigation).
   */
  request(target: RenderTarget, options: { immediate?: boolean } = {}): void {
    if (this.disposed) {
      return;
    }
    const token = ++this.tokenCounter;
    const immediate = options.immediate === true;
    if (this.fullTimer !== undefined) {
      clearTimeout(this.fullTimer);
      this.fullTimer = undefined;
    }
    // A new request always supersedes any pending preview from the old token.
    this.pendingPreview = null;
    this.desired = { target, token };

    const fullCached = this.readCache(renderCacheKey(target.key, 'full'));
    if (fullCached.hit) {
      this.clearReducedTimer();
      this.pendingPreview = null;
      this.emitModel(fullCached.value, { key: target.key, quality: 'full', cached: true });
      this.updateLoading();
      return;
    }

    const reducedCached = this.readCache(renderCacheKey(target.key, 'reduced'));
    if (immediate) {
      this.clearReducedTimer();
      this.pendingPreview = null;
      if (reducedCached.hit) {
        this.emitModel(reducedCached.value, {
          key: target.key,
          quality: 'reduced',
          cached: true,
        });
      }
      this.schedulePreview(target, 'full', token);
      return;
    }

    if (reducedCached.hit) {
      this.clearReducedTimer();
      this.emitModel(reducedCached.value, {
        key: target.key,
        quality: 'reduced',
        cached: true,
      });
    } else if (this.reducedTimer === undefined) {
      // Keep an already scheduled reduced timer instead of resetting it, so
      // continuous slider drags still refresh the preview at a steady pace.
      this.reducedTimer = setTimeout(() => {
        this.reducedTimer = undefined;
        const desired = this.desired;
        if (!desired) {
          return;
        }
        this.schedulePreview(desired.target, 'reduced', desired.token);
      }, this.reducedDelayMs);
    }

    // The full-detail idle timer always resets from the latest change.
    this.fullTimer = setTimeout(() => {
      this.fullTimer = undefined;
      const desired = this.desired;
      if (!desired) {
        return;
      }
      this.schedulePreview(desired.target, 'full', desired.token);
    }, this.fullDelayMs);
    this.updateLoading();
  }

  /**
   * Resolve a full-detail result for the exact target. Returns cached data
   * immediately when available; otherwise queues a full-quality render that is
   * never satisfied by reduced preview geometry.
   */
  ensureFullDetail(target: RenderTarget): Promise<T> {
    if (this.disposed) {
      return Promise.reject(new Error('Preview render scheduler was disposed'));
    }
    const job = this.createJob(target, 'full');
    const cached = this.readCache(job.cacheKey);
    if (cached.hit) {
      this.supersedePreviewForTarget(target);
      const desired = this.desired;
      if (desired && desired.target.key === target.key) {
        this.emitModel(cached.value, { key: target.key, quality: 'full', cached: true });
        this.updateLoading();
      }
      return Promise.resolve(cached.value);
    }

    const promise = new Promise<T>((resolve, reject) => {
      const waiter: Waiter<T> = { resolve, reject };
      const active = this.active;
      if (active && active.job.cacheKey === job.cacheKey) {
        active.waiters.push(waiter);
        const desired = this.desired;
        if (desired && desired.target.key === target.key) {
          this.supersedePreviewForTarget(target);
          if (active.previewToken !== desired.token) {
            active.previewToken = desired.token;
            this.emitRenderStart({ key: job.targetKey, quality: active.job.quality });
          }
          this.updateLoading();
        }
        return;
      }

      const existing = this.pendingRequired.get(job.cacheKey);
      if (existing) {
        existing.waiters.push(waiter);
        this.supersedePreviewForTarget(target);
        this.updateLoading();
        return;
      }

      this.pendingRequired.set(job.cacheKey, { job, waiters: [waiter] });
      this.supersedePreviewForTarget(target);
      this.pump();
      this.updateLoading();
    });
    return promise;
  }

  /** Return a cached result for a target and quality, if present. */
  getCached(target: RenderTarget, quality: RenderQuality): T | undefined {
    const cached = this.readCache(renderCacheKey(target.key, quality));
    return cached.hit ? cached.value : undefined;
  }

  /**
   * Drop scheduled and pending preview work for this view (for example when
   * switching tabs). In-flight results may still populate the cache but will
   * not be applied or reported.
   */
  cancelPending(): void {
    if (this.disposed) {
      return;
    }
    this.desired = null;
    this.clearDesiredTimers();
    this.pendingPreview = null;
    this.updateLoading();
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.desired = null;
    this.clearDesiredTimers();
    this.pendingPreview = null;
    const error = new Error('Preview render scheduler was disposed');
    for (const entry of this.pendingRequired.values()) {
      this.rejectWaiters(entry.waiters, error);
    }
    this.pendingRequired.clear();
    if (this.active) {
      this.rejectWaiters(this.active.waiters, error);
      this.active = null;
    }
    this.cache.clear();
    this.setLoading(false);
  }

  private createJob(target: RenderTarget, quality: RenderQuality): PreviewRenderJob {
    return {
      targetKey: target.key,
      quality,
      cacheKey: renderCacheKey(target.key, quality),
      overrides: overridesForQuality(target.overrides, quality),
    };
  }

  private schedulePreview(target: RenderTarget, quality: RenderQuality, token: number): void {
    if (this.disposed) {
      return;
    }
    const desired = this.desired;
    if (!desired || desired.token !== token || desired.target.key !== target.key) {
      return;
    }
    const cacheKey = renderCacheKey(target.key, quality);
    const cached = this.readCache(cacheKey);
    if (cached.hit) {
      if (quality === 'full') {
        this.clearDesiredTimers();
        this.pendingPreview = null;
      }
      this.emitModel(cached.value, { key: target.key, quality, cached: true });
      this.updateLoading();
      return;
    }

    if (quality === 'full') {
      this.clearDesiredTimers();
      if (this.pendingPreview && this.pendingPreview.token === token) {
        this.pendingPreview = null;
      }
    }
    this.pendingPreview = { target, quality, token };
    this.pump();
    this.updateLoading();
  }

  private supersedePreviewForTarget(target: RenderTarget): void {
    const desired = this.desired;
    if (!desired || desired.target.key !== target.key) {
      return;
    }
    this.clearDesiredTimers();
    if (this.pendingPreview && this.pendingPreview.token === desired.token) {
      this.pendingPreview = null;
    }
  }

  private pump(): void {
    if (this.disposed || this.active) {
      return;
    }
    for (;;) {
      const next = this.takeNextJob();
      if (!next) {
        break;
      }
      const cached = this.readCache(next.job.cacheKey);
      if (cached.hit) {
        this.resolveWaiters(next.waiters, cached.value);
        this.applyCachedJob(next.job, next.previewToken, cached.value);
        continue;
      }
      this.startJob(next.job, next.previewToken, next.waiters);
      break;
    }
    this.updateLoading();
  }

  private takeNextJob(): {
    job: PreviewRenderJob;
    previewToken: number | null;
    waiters: Waiter<T>[];
  } | null {
    if (
      this.pendingPreview &&
      (!this.desired ||
        this.pendingPreview.token !== this.desired.token ||
        this.pendingPreview.target.key !== this.desired.target.key)
    ) {
      this.pendingPreview = null;
    }

    const required = this.pendingRequired.entries().next();
    if (!required.done) {
      const [cacheKey, entry] = required.value;
      this.pendingRequired.delete(cacheKey);
      if (this.pendingPreview && this.pendingPreview.target.key === entry.job.targetKey) {
        // A full-detail required render also satisfies this preview target.
        this.pendingPreview = null;
      }
      const desired = this.desired;
      const previewToken =
        desired && desired.target.key === entry.job.targetKey ? desired.token : null;
      return { job: entry.job, previewToken, waiters: entry.waiters };
    }

    const preview = this.pendingPreview;
    if (!preview) {
      return null;
    }
    this.pendingPreview = null;
    return {
      job: this.createJob(preview.target, preview.quality),
      previewToken: preview.token,
      waiters: [],
    };
  }

  private startJob(
    job: PreviewRenderJob,
    previewToken: number | null,
    waiters: Waiter<T>[],
  ): void {
    const desired = this.desired;
    if (
      previewToken !== null &&
      desired &&
      desired.token === previewToken &&
      desired.target.key === job.targetKey
    ) {
      if (job.quality === 'full') {
        this.clearDesiredTimers();
        this.pendingPreview = null;
      }
    } else {
      previewToken = null;
    }

    const active: ActiveRender<T> = { job, previewToken, waiters };
    this.active = active;
    if (previewToken !== null) {
      this.emitRenderStart({ key: job.targetKey, quality: job.quality });
    }

    let renderPromise: Promise<T>;
    try {
      renderPromise = Promise.resolve(this.render(job));
    } catch (error) {
      renderPromise = Promise.reject(error);
    }
    renderPromise.then(
      (result) => this.finishSuccess(active, result),
      (error) => this.finishFailure(active, error),
    );
  }

  private applyCachedJob(
    job: PreviewRenderJob,
    previewToken: number | null,
    value: T,
  ): void {
    if (!this.isCurrentPreview(job.targetKey, previewToken)) {
      return;
    }
    if (job.quality === 'full') {
      this.clearDesiredTimers();
      this.pendingPreview = null;
    }
    this.emitModel(value, { key: job.targetKey, quality: job.quality, cached: true });
  }

  private finishSuccess(active: ActiveRender<T>, result: T): void {
    if (this.disposed) {
      return;
    }
    this.writeCache(active.job.cacheKey, result);
    if (this.isCurrentPreview(active.job.targetKey, active.previewToken)) {
      if (active.job.quality === 'full') {
        this.clearDesiredTimers();
        this.pendingPreview = null;
      }
      this.emitModel(result, {
        key: active.job.targetKey,
        quality: active.job.quality,
        cached: false,
      });
    }
    this.resolveWaiters(active.waiters, result);
    if (this.active === active) {
      this.active = null;
    }
    this.pump();
    this.updateLoading();
  }

  private finishFailure(active: ActiveRender<T>, error: unknown): void {
    if (this.disposed) {
      return;
    }
    if (this.isCurrentPreview(active.job.targetKey, active.previewToken)) {
      this.clearDesiredTimers();
      this.pendingPreview = null;
      this.emitError(error, { key: active.job.targetKey, quality: active.job.quality });
    }
    this.rejectWaiters(active.waiters, error);
    if (this.active === active) {
      this.active = null;
    }
    this.pump();
    this.updateLoading();
  }

  private isCurrentPreview(targetKey: string, previewToken: number | null): boolean {
    const desired = this.desired;
    return (
      previewToken !== null &&
      desired !== null &&
      desired.token === previewToken &&
      desired.target.key === targetKey
    );
  }

  private updateLoading(): void {
    const desired = this.desired;
    let next = false;
    if (desired && !this.disposed) {
      if (this.reducedTimer !== undefined || this.fullTimer !== undefined) {
        next = true;
      } else if (this.pendingPreview && this.pendingPreview.token === desired.token) {
        next = true;
      } else if (this.active && this.active.previewToken === desired.token) {
        next = true;
      } else {
        for (const entry of this.pendingRequired.values()) {
          if (entry.job.targetKey === desired.target.key) {
            next = true;
            break;
          }
        }
      }
    }
    this.setLoading(next);
  }

  private setLoading(next: boolean): void {
    if (this.loading === next) {
      return;
    }
    this.loading = next;
    this.onLoadingChange?.(next);
  }

  private readCache(cacheKey: string): CacheRead<T> {
    if (!this.cache.has(cacheKey)) {
      return { hit: false };
    }
    const value = this.cache.get(cacheKey) as T;
    // Touch for LRU eviction order.
    this.cache.delete(cacheKey);
    this.cache.set(cacheKey, value);
    return { hit: true, value };
  }

  private writeCache(cacheKey: string, value: T): void {
    if (this.cache.has(cacheKey)) {
      this.cache.delete(cacheKey);
    }
    this.cache.set(cacheKey, value);
    while (this.cache.size > this.maxCacheEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest === undefined) {
        break;
      }
      this.cache.delete(oldest);
    }
  }

  private clearDesiredTimers(): void {
    this.clearReducedTimer();
    if (this.fullTimer !== undefined) {
      clearTimeout(this.fullTimer);
      this.fullTimer = undefined;
    }
  }

  private clearReducedTimer(): void {
    if (this.reducedTimer !== undefined) {
      clearTimeout(this.reducedTimer);
      this.reducedTimer = undefined;
    }
  }

  private emitRenderStart(info: PreviewRenderInfo): void {
    this.onRenderStart?.(info);
  }

  private emitModel(model: T, info: PreviewModelInfo): void {
    this.onModel?.(model, info);
  }

  private emitError(error: unknown, info: PreviewRenderInfo): void {
    this.onError?.(error, info);
  }

  private resolveWaiters(waiters: Waiter<T>[], value: T): void {
    for (const waiter of waiters) {
      waiter.resolve(value);
    }
  }

  private rejectWaiters(waiters: Waiter<T>[], error: unknown): void {
    for (const waiter of waiters) {
      waiter.reject(error);
    }
  }
}
