<script lang="ts">
  import { onMount } from 'svelte';
  import ControlsPanel from './components/ControlsPanel.svelte';
  import Viewport from './components/Viewport.svelte';
  import { OpenScadClient } from './lib/openscad/client';
  import type { ParameterOverrides, ParameterValue } from './lib/openscad/types';
  import {
    parseParameterValues,
    parameterOverrides,
    sameParameterValues,
    searchWithParameters,
  } from './lib/parameters/url';
  import type { ParameterValues } from './lib/parameters/metadata';
  import { PreviewRenderScheduler } from './lib/render/preview-scheduler';
  import {
    assemblyRenderTarget,
    explodedRenderTarget,
    printPlateRenderTarget,
    sectionRenderTarget,
    type RenderTarget,
  } from './lib/render/targets';
  import { searchWithTab, tabFromSearch, type ViewportTab } from './lib/url-state';
  import { renderAssemblyModel } from './lib/viewport/assembly';
  import { renderExplodedModel } from './lib/viewport/exploded';
  import { renderPrintPlateModel } from './lib/viewport/print-plate';
  import { renderSectionModel } from './lib/viewport/section';
  import {
    download3mfBytes,
    renderPrintPlateForDownload,
  } from './lib/print-plate-download';
  import {
    designRuleErrorMessage,
    initialRenderErrorState,
    isDownloadBlocked,
    recordRenderError,
    recordRenderSuccess,
    renderErrorMessage,
    type RenderErrorState,
  } from './lib/render/render-errors';
  import type { ThreeMfModel } from './lib/viewport/three-mf';
  import type { Preset } from './lib/presets/presets';
  import {
    isCompactLayout,
    isHeavyConfiguration,
    layoutModeForWidth,
    shouldStartControlsOpen,
  } from './lib/responsive';

  const initialSearch = typeof window === 'undefined' ? '' : window.location.search;
  const initialWidth = typeof window === 'undefined' ? 1280 : window.innerWidth;
  const initialLayoutMode = layoutModeForWidth(initialWidth);

  let activeTab = $state<ViewportTab>(
    typeof window === 'undefined' ? 'assembly' : tabFromSearch(initialSearch),
  );
  let showHardware = $state(true);
  let parameterValues = $state<ParameterValues>(parseParameterValues(initialSearch));
  let renderErrors = $state<RenderErrorState>(initialRenderErrorState);
  let viewportWidth = $state(initialWidth);
  let controlsOpen = $state(shouldStartControlsOpen(initialLayoutMode));
  let rendererReady = $state(false);
  let activeLayoutMode = initialLayoutMode;

  const configurationKey = $derived(
    printPlateRenderTarget(parameterOverrides(parameterValues)).key,
  );

  let assemblyModel = $state.raw<ThreeMfModel | null>(null);
  let assemblyLoading = $state(true);
  let assemblyStatus = $state('Rendering assembly…');

  let sectionModel = $state.raw<ThreeMfModel | null>(null);
  let sectionLoading = $state(true);
  let sectionStatus = $state('Rendering cross-section…');

  let explodedModel = $state.raw<ThreeMfModel | null>(null);
  let explodedLoading = $state(true);
  let explodedStatus = $state('Rendering exploded view…');

  let printPlateModel = $state.raw<ThreeMfModel | null>(null);
  let printPlateLoading = $state(true);
  let printPlateStatus = $state('Rendering print plate…');

  let downloadNote = $state('');
  let downloading = $state(false);
  let disposed = false;

  const client = new OpenScadClient();

  interface PreviewTabState {
    getModel: () => ThreeMfModel | null;
    setModel: (model: ThreeMfModel) => void;
    setLoading: (loading: boolean) => void;
    getStatus: () => string;
    setStatus: (status: string) => void;
  }

  function createPreviewScheduler(
    load: (overrides: ParameterOverrides) => Promise<ThreeMfModel>,
    state: PreviewTabState,
    labels: { initial: string; ready: string },
  ): PreviewRenderScheduler<ThreeMfModel> {
    return new PreviewRenderScheduler<ThreeMfModel>({
      render: (job) => load(job.overrides),
      onLoadingChange: (loading) => {
        if (disposed) {
          return;
        }
        state.setLoading(loading);
        if (loading) {
          const status = state.getStatus();
          if (status === labels.ready || status === 'Render failed') {
            state.setStatus('Updating preview…');
          }
        }
      },
      onRenderStart: (info) => {
        if (disposed) {
          return;
        }
        if (info.quality === 'reduced') {
          state.setStatus('Rendering preview…');
        } else {
          state.setStatus(
            state.getModel() === null ? labels.initial : 'Rendering full detail…',
          );
        }
      },
      onModel: (model, info) => {
        if (disposed) {
          return;
        }
        state.setModel(model);
        renderErrors = recordRenderSuccess(renderErrors);
        state.setStatus(
          info.quality === 'full' ? labels.ready : 'Refining full detail…',
        );
      },
      onError: (error) => {
        if (disposed) {
          return;
        }
        renderErrors = recordRenderError(renderErrors, configurationKey, error);
        state.setStatus('Render failed');
      },
    });
  }

  const assemblyScheduler = createPreviewScheduler(
    (overrides) => renderAssemblyModel(client, overrides.show_hardware === true, overrides),
    {
      getModel: () => assemblyModel,
      setModel: (model) => {
        assemblyModel = model;
      },
      setLoading: (loading) => {
        assemblyLoading = loading;
      },
      getStatus: () => assemblyStatus,
      setStatus: (status) => {
        assemblyStatus = status;
      },
    },
    { initial: 'Rendering assembly…', ready: 'Assembly ready' },
  );

  const sectionScheduler = createPreviewScheduler(
    (overrides) => renderSectionModel(client, overrides.show_hardware === true, overrides),
    {
      getModel: () => sectionModel,
      setModel: (model) => {
        sectionModel = model;
      },
      setLoading: (loading) => {
        sectionLoading = loading;
      },
      getStatus: () => sectionStatus,
      setStatus: (status) => {
        sectionStatus = status;
      },
    },
    { initial: 'Rendering cross-section…', ready: 'Cross-section ready' },
  );

  const explodedScheduler = createPreviewScheduler(
    (overrides) => renderExplodedModel(client, overrides.show_hardware === true, overrides),
    {
      getModel: () => explodedModel,
      setModel: (model) => {
        explodedModel = model;
      },
      setLoading: (loading) => {
        explodedLoading = loading;
      },
      getStatus: () => explodedStatus,
      setStatus: (status) => {
        explodedStatus = status;
      },
    },
    { initial: 'Rendering exploded view…', ready: 'Exploded view ready' },
  );

  const printPlateScheduler = createPreviewScheduler(
    (overrides) => renderPrintPlateModel(client, overrides),
    {
      getModel: () => printPlateModel,
      setModel: (model) => {
        printPlateModel = model;
      },
      setLoading: (loading) => {
        printPlateLoading = loading;
      },
      getStatus: () => printPlateStatus,
      setStatus: (status) => {
        printPlateStatus = status;
      },
    },
    { initial: 'Rendering print plate…', ready: 'Print plate ready' },
  );

  const previewSchedulers: Record<ViewportTab, PreviewRenderScheduler<ThreeMfModel>> = {
    assembly: assemblyScheduler,
    'cross-section': sectionScheduler,
    exploded: explodedScheduler,
    'print-plate': printPlateScheduler,
  };

  const activeModel = $derived(
    activeTab === 'assembly'
      ? assemblyModel
      : activeTab === 'cross-section'
        ? sectionModel
        : activeTab === 'exploded'
          ? explodedModel
          : printPlateModel,
  );
  const loading = $derived(
    activeTab === 'assembly'
      ? assemblyLoading
      : activeTab === 'cross-section'
        ? sectionLoading
        : activeTab === 'exploded'
          ? explodedLoading
          : printPlateLoading,
  );
  const errorMessage = $derived(renderErrorMessage(renderErrors, configurationKey));
  const downloadBlocked = $derived(isDownloadBlocked(renderErrors));
  const layoutMode = $derived(layoutModeForWidth(viewportWidth));
  const compactLayout = $derived(isCompactLayout(layoutMode));
  const heavyConfiguration = $derived(isHeavyConfiguration(parameterValues));
  const statusMessage = $derived(
    !rendererReady && activeModel === null && loading
      ? 'Loading renderer…'
      : activeTab === 'assembly'
        ? assemblyStatus
        : activeTab === 'cross-section'
          ? sectionStatus
          : activeTab === 'exploded'
            ? explodedStatus
            : printPlateStatus,
  );

  function requestTabRender(
    tab: ViewportTab,
    overrides: ParameterOverrides,
    options: { immediate: boolean } = { immediate: false },
  ): void {
    if (tab === 'assembly') {
      assemblyScheduler.request(assemblyRenderTarget(showHardware, overrides), options);
    } else if (tab === 'cross-section') {
      sectionScheduler.request(sectionRenderTarget(showHardware, overrides), options);
    } else if (tab === 'exploded') {
      explodedScheduler.request(explodedRenderTarget(showHardware, overrides), options);
    } else {
      printPlateScheduler.request(printPlateRenderTarget(overrides), options);
    }
  }

  function ensureTabLoaded(tab: ViewportTab): void {
    requestTabRender(tab, parameterOverrides(parameterValues), { immediate: true });
  }

  function scheduleParameterRender(): void {
    requestTabRender(activeTab, parameterOverrides(parameterValues));
  }

  function cancelInactiveTabRender(tab: ViewportTab): void {
    previewSchedulers[tab].cancelPending();
  }

  function pushUrlForTab(tab: ViewportTab): void {
    if (typeof window === 'undefined') {
      return;
    }
    const search = searchWithTab(window.location.search, tab);
    const nextUrl = `${window.location.pathname}${search}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.pushState(null, '', nextUrl);
    }
  }

  function replaceUrlForParameters(values: ParameterValues): void {
    if (typeof window === 'undefined') {
      return;
    }
    const search = searchWithParameters(window.location.search, values);
    const nextUrl = `${window.location.pathname}${search}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      // Replace rather than push so continuous control changes stay shareable
      // without flooding the history stack. Tab changes still push history.
      window.history.replaceState(null, '', nextUrl);
    }
  }

  function handleTabChange(tab: ViewportTab): void {
    if (tab === activeTab) {
      return;
    }
    cancelInactiveTabRender(activeTab);
    activeTab = tab;
    pushUrlForTab(tab);
    ensureTabLoaded(tab);
  }

  function handleParameterChange(name: string, value: ParameterValue): void {
    if (parameterValues[name] === value) {
      return;
    }
    parameterValues = { ...parameterValues, [name]: value };
    replaceUrlForParameters(parameterValues);
    scheduleParameterRender();
  }

  function handlePresetSelect(preset: Preset): void {
    const nextValues = { ...preset.values };
    parameterValues = nextValues;
    replaceUrlForParameters(nextValues);
    for (const scheduler of Object.values(previewSchedulers)) {
      scheduler.cancelPending();
    }
    requestTabRender(activeTab, parameterOverrides(nextValues), { immediate: true });
  }

  function toggleControls(): void {
    controlsOpen = !controlsOpen;
  }

  function handleWindowResize(): void {
    viewportWidth = window.innerWidth;
    const nextMode = layoutModeForWidth(viewportWidth);
    if (nextMode !== activeLayoutMode) {
      activeLayoutMode = nextMode;
      controlsOpen = shouldStartControlsOpen(nextMode);
    }
  }

  function handlePopState(): void {
    const tab = tabFromSearch(window.location.search);
    const nextValues = parseParameterValues(window.location.search);
    const valuesChanged = !sameParameterValues(parameterValues, nextValues);
    parameterValues = nextValues;
    if (tab !== activeTab) {
      cancelInactiveTabRender(activeTab);
      activeTab = tab;
      ensureTabLoaded(tab);
    } else if (valuesChanged) {
      ensureTabLoaded(tab);
    }
  }

  function handleHardwareChange(next: boolean): void {
    const viewShowsHardware =
      activeTab === 'assembly' || activeTab === 'cross-section' || activeTab === 'exploded';
    if (!viewShowsHardware || next === showHardware) {
      return;
    }
    showHardware = next;
    requestTabRender(activeTab, parameterOverrides(parameterValues), { immediate: true });
  }

  async function handleDownload(): Promise<void> {
    if (downloading || disposed || downloadBlocked) {
      return;
    }
    const snapshot = { ...parameterValues };
    const target: RenderTarget = printPlateRenderTarget(parameterOverrides(snapshot));
    downloading = true;
    downloadNote = 'Preparing full-detail print plate…';
    let markInvalidOnError = true;
    try {
      await printPlateScheduler.ensureFullDetail(target);
      if (disposed) {
        return;
      }
      if (!sameParameterValues(parameterValues, snapshot)) {
        downloadNote =
          'Parameters changed while preparing the 3MF; click Download 3MF again.';
        return;
      }
      downloadNote = 'Generating full-detail print plate 3MF…';
      const exported = await renderPrintPlateForDownload(client, snapshot);
      if (disposed) {
        return;
      }
      if (!sameParameterValues(parameterValues, snapshot)) {
        downloadNote =
          'Parameters changed during the 3MF export; click Download 3MF again.';
        return;
      }
      markInvalidOnError = false;
      download3mfBytes(exported.result.bytes, exported.filename);
      downloadNote = `Downloaded ${exported.filename}.`;
    } catch (error) {
      if (disposed) {
        return;
      }
      downloadNote = `Could not download the print plate 3MF: ${designRuleErrorMessage(
        error,
      )}`;
      if (markInvalidOnError && sameParameterValues(parameterValues, snapshot)) {
        renderErrors = recordRenderError(renderErrors, configurationKey, error);
      }
    } finally {
      if (!disposed) {
        downloading = false;
      }
    }
  }

  onMount(() => {
    void client
      .init()
      .catch(() => {
        // Render errors surface through the scheduler; keep the state transition.
      })
      .finally(() => {
        if (!disposed) {
          rendererReady = true;
        }
      });
    ensureTabLoaded(activeTab);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('resize', handleWindowResize);
    return () => {
      disposed = true;
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('resize', handleWindowResize);
      for (const scheduler of Object.values(previewSchedulers)) {
        scheduler.dispose();
      }
      client.dispose();
    };
  });
</script>

<div class="workbench">
  <header class="topbar">
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="4.25" />
          <path d="M12 2.5v2.9M12 18.6v2.9M2.5 12h2.9M18.6 12h2.9M5.3 5.3l2 2M16.7 16.7l2 2M18.7 5.3l-2 2M7.3 16.7l-2 2" />
        </svg>
      </span>
      <div>
        <h1>Magnetic Fridge Gears</h1>
        <p>Parametric assembly workbench</p>
      </div>
    </div>
    <div class="render-status" aria-live="polite">
      <span
        class="status-dot{!loading && !errorMessage ? ' ready' : ''}{errorMessage ? ' error' : ''}"
        aria-hidden="true"
      ></span>
      {statusMessage}
    </div>
  </header>

  <main class="workspace">
    <Viewport
      {activeTab}
      model={activeModel}
      {loading}
      {statusMessage}
      {errorMessage}
      {rendererReady}
      onTabChange={handleTabChange}
    />
    <div class="controls-column">
      {#if compactLayout && heavyConfiguration}
        <aside class="mobile-notice" aria-label="Performance notice">
          <strong>Heavy configuration</strong>
          <span>
            Previews may be slow on this device. Download 3MF still exports full detail.
          </span>
        </aside>
      {/if}
      {#if compactLayout}
        <div class="controls-toolbar">
          <button
            type="button"
            class="controls-toggle"
            aria-expanded={controlsOpen}
            aria-controls="controls-panel"
            onclick={toggleControls}
          >
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              {#if controlsOpen}
                <path d="M3.5 6.5 8 11l4.5-4.5" />
              {:else}
                <path d="M3.5 9.5 8 5l4.5 4.5" />
              {/if}
            </svg>
            {controlsOpen ? 'Hide controls' : 'Controls'}
          </button>
          {#if !controlsOpen}
            <button
              type="button"
              class="mobile-download"
              onclick={handleDownload}
              disabled={downloading || downloadBlocked}
              aria-busy={downloading}
              aria-describedby={errorMessage ? 'design-rule-error-mobile' : undefined}
            >
              {downloading ? 'Preparing 3MF…' : 'Download 3MF'}
            </button>
          {/if}
        </div>
        {#if !controlsOpen && downloadNote}
          <p class="mobile-download-note" role="status">{downloadNote}</p>
        {/if}
        {#if !controlsOpen && errorMessage}
          <p class="mobile-error-note" id="design-rule-error-mobile" role="alert">
            {errorMessage}
          </p>
        {/if}
      {/if}
      <div
        id="controls-panel"
        class="controls-region"
        hidden={compactLayout && !controlsOpen}
      >
        <ControlsPanel
          {activeTab}
          {showHardware}
          {downloadNote}
          {downloading}
          downloadBlocked={downloadBlocked}
          designRuleError={errorMessage}
          {parameterValues}
          onShowHardwareChange={handleHardwareChange}
          onParameterChange={handleParameterChange}
          onPresetSelect={handlePresetSelect}
          onDownload={handleDownload}
        />
      </div>
    </div>
  </main>

  <footer class="site-footer">
    <span>Rendered in your browser by OpenSCAD (GPL-2.0).</span>
    <a
      href={`${import.meta.env.BASE_URL}third-party-notices.html`}
      target="_blank"
      rel="license noopener"
    >
      Third-party notices &amp; licenses
    </a>
  </footer>
</div>

<style>
  .workbench {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    min-height: 0;
  }

  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.8rem 1.5rem;
    border-bottom: 1px solid var(--border);
    background: var(--topbar-bg);
    backdrop-filter: blur(8px);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    min-width: 0;
  }

  .brand-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    flex: 0 0 auto;
    border-radius: 9px;
    background: var(--accent-soft);
    color: var(--accent-strong);
    border: 1px solid var(--accent-border);
  }

  .brand h1 {
    margin: 0;
    color: var(--text);
    font-size: 1.05rem;
    font-weight: 680;
    letter-spacing: -0.015em;
    line-height: 1.2;
  }

  .brand p {
    margin: 0.12rem 0 0;
    color: var(--muted);
    font-size: 0.76rem;
    line-height: 1.2;
  }

  .render-status {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.45rem;
    min-width: 10rem;
    color: var(--muted);
    font-size: 0.78rem;
    white-space: nowrap;
  }

  .status-dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--border-strong);
  }

  .status-dot.ready {
    background: var(--success);
  }

  .status-dot.error {
    background: var(--danger);
  }

  .workspace {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    grid-template-rows: minmax(0, 1fr);
    gap: 1rem;
    padding: 1rem 1.5rem 1.5rem;
  }

  .site-footer {
    display: flex;
    flex: 0 0 auto;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.15rem 0.6rem;
    padding: 0.35rem 1rem;
    border-top: 1px solid var(--border);
    color: var(--muted);
    font-size: 0.7rem;
    line-height: 1.35;
    text-align: center;
  }

  .site-footer a {
    color: var(--muted);
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .site-footer a:hover {
    color: var(--accent-strong);
  }

  .controls-column {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    min-width: 0;
    min-height: 0;
  }

  .controls-region {
    display: flex;
    flex: 1;
    min-height: 0;
    min-width: 0;
  }

  .controls-region[hidden] {
    display: none;
  }

  .controls-toolbar {
    display: none;
  }

  .controls-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    flex: 0 0 auto;
    padding: 0.55rem 0.9rem;
    border: 1px solid var(--border-strong);
    border-radius: 10px;
    background: var(--panel);
    color: var(--text);
    font-size: 0.82rem;
    font-weight: 650;
    cursor: pointer;
    box-shadow: var(--shadow-sm);
  }

  .controls-toggle:hover {
    border-color: var(--focus-ring);
    color: var(--accent-strong);
  }

  .mobile-download {
    flex: 1 1 auto;
    min-width: 0;
    padding: 0.55rem 0.85rem;
    border: 0;
    border-radius: 10px;
    background: var(--accent);
    color: var(--accent-contrast);
    font-size: 0.82rem;
    font-weight: 650;
    cursor: pointer;
    box-shadow: 0 5px 14px var(--accent-glow);
  }

  .mobile-download:disabled {
    cursor: not-allowed;
    opacity: 0.72;
    box-shadow: none;
  }

  .mobile-notice,
  .mobile-error-note,
  .mobile-download-note {
    margin: 0;
    padding: 0.5rem 0.7rem;
    border: 1px solid var(--accent-border);
    border-radius: 10px;
    background: var(--accent-soft);
    color: var(--accent-strong);
    font-size: 0.74rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .mobile-notice {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 0.4rem;
  }

  .mobile-notice strong {
    font-weight: 700;
  }

  .mobile-error-note {
    border-color: var(--danger-border);
    background: var(--danger-bg);
    color: var(--danger);
  }

  @media (max-width: 960px) {
    .topbar {
      padding: 0.75rem 1rem;
    }

    .workspace {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(160px, 1fr) auto;
      gap: 0.6rem;
      padding: 0.75rem 1rem 1rem;
    }

    .controls-region {
      max-height: min(48dvh, 520px);
      overflow: hidden;
    }

    .controls-toolbar {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .controls-toggle {
      flex: 1 1 auto;
    }
  }

  @media (max-width: 720px) {
    .topbar {
      gap: 0.6rem;
      padding: 0.55rem 0.75rem;
    }

    .brand p {
      display: none;
    }

    .brand h1 {
      font-size: 0.95rem;
    }

    .brand-mark {
      width: 1.75rem;
      height: 1.75rem;
    }

    .render-status {
      min-width: 0;
      max-width: 46%;
      font-size: 0.7rem;
      white-space: normal;
      text-align: right;
      line-height: 1.2;
    }

    .workspace {
      padding: 0.5rem 0.75rem 0.75rem;
    }

    .controls-region {
      max-height: min(52dvh, 460px);
    }
  }
</style>
