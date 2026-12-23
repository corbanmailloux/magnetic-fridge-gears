<script lang="ts">
  import { onMount } from 'svelte';
  import ControlsPanel from './components/ControlsPanel.svelte';
  import Viewport from './components/Viewport.svelte';
  import { OpenScadClient } from './lib/openscad/client';
  import type { ParameterValue } from './lib/openscad/types';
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
    printPlateRenderTarget,
    type RenderTarget,
  } from './lib/render/targets';
  import { searchWithTab, tabFromSearch, type ViewportTab } from './lib/url-state';
  import { renderAssemblyModel } from './lib/viewport/assembly';
  import { renderPrintPlateModel } from './lib/viewport/print-plate';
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

  const initialSearch = typeof window === 'undefined' ? '' : window.location.search;

  let activeTab = $state<ViewportTab>(
    typeof window === 'undefined' ? 'assembly' : tabFromSearch(initialSearch),
  );
  let showHardware = $state(true);
  let parameterValues = $state<ParameterValues>(parseParameterValues(initialSearch));
  let renderErrors = $state<RenderErrorState>(initialRenderErrorState);

  const configurationKey = $derived(
    printPlateRenderTarget(parameterOverrides(parameterValues)).key,
  );

  let assemblyModel = $state.raw<ThreeMfModel | null>(null);
  let assemblyLoading = $state(true);
  let assemblyStatus = $state('Rendering assembly…');

  let printPlateModel = $state.raw<ThreeMfModel | null>(null);
  let printPlateLoading = $state(true);
  let printPlateStatus = $state('Rendering print plate…');

  let downloadNote = $state('');
  let downloading = $state(false);
  let disposed = false;

  const client = new OpenScadClient();

  const assemblyScheduler = new PreviewRenderScheduler<ThreeMfModel>({
    render: (job) =>
      renderAssemblyModel(client, job.overrides.show_hardware === true, job.overrides),
    onLoadingChange: (loading) => {
      if (disposed) {
        return;
      }
      assemblyLoading = loading;
      if (loading) {
        if (
          assemblyStatus === 'Assembly ready' ||
          assemblyStatus === 'Render failed'
        ) {
          assemblyStatus = 'Updating preview…';
        }
      }
    },
    onRenderStart: (info) => {
      if (disposed) {
        return;
      }
      if (info.quality === 'reduced') {
        assemblyStatus = 'Rendering preview…';
      } else {
        assemblyStatus = assemblyModel === null ? 'Rendering assembly…' : 'Rendering full detail…';
      }
    },
    onModel: (model, info) => {
      if (disposed) {
        return;
      }
      assemblyModel = model;
      renderErrors = recordRenderSuccess(renderErrors);
      assemblyStatus = info.quality === 'full' ? 'Assembly ready' : 'Refining full detail…';
    },
    onError: (error) => {
      if (disposed) {
        return;
      }
      renderErrors = recordRenderError(renderErrors, configurationKey, error);
      assemblyStatus = 'Render failed';
    },
  });

  const printPlateScheduler = new PreviewRenderScheduler<ThreeMfModel>({
    render: (job) => renderPrintPlateModel(client, job.overrides),
    onLoadingChange: (loading) => {
      if (disposed) {
        return;
      }
      printPlateLoading = loading;
      if (loading) {
        if (
          printPlateStatus === 'Print plate ready' ||
          printPlateStatus === 'Render failed'
        ) {
          printPlateStatus = 'Updating preview…';
        }
      }
    },
    onRenderStart: (info) => {
      if (disposed) {
        return;
      }
      if (info.quality === 'reduced') {
        printPlateStatus = 'Rendering preview…';
      } else {
        printPlateStatus =
          printPlateModel === null ? 'Rendering print plate…' : 'Rendering full detail…';
      }
    },
    onModel: (model, info) => {
      if (disposed) {
        return;
      }
      printPlateModel = model;
      renderErrors = recordRenderSuccess(renderErrors);
      printPlateStatus = info.quality === 'full' ? 'Print plate ready' : 'Refining full detail…';
    },
    onError: (error) => {
      if (disposed) {
        return;
      }
      renderErrors = recordRenderError(renderErrors, configurationKey, error);
      printPlateStatus = 'Render failed';
    },
  });

  const activeModel = $derived(activeTab === 'assembly' ? assemblyModel : printPlateModel);
  const loading = $derived(activeTab === 'assembly' ? assemblyLoading : printPlateLoading);
  const errorMessage = $derived(renderErrorMessage(renderErrors, configurationKey));
  const downloadBlocked = $derived(isDownloadBlocked(renderErrors));
  const statusMessage = $derived(activeTab === 'assembly' ? assemblyStatus : printPlateStatus);

  function ensureTabLoaded(tab: ViewportTab): void {
    const overrides = parameterOverrides(parameterValues);
    if (tab === 'assembly') {
      assemblyScheduler.request(assemblyRenderTarget(showHardware, overrides), { immediate: true });
    } else {
      printPlateScheduler.request(printPlateRenderTarget(overrides), { immediate: true });
    }
  }

  function scheduleParameterRender(): void {
    const overrides = parameterOverrides(parameterValues);
    if (activeTab === 'assembly') {
      assemblyScheduler.request(assemblyRenderTarget(showHardware, overrides));
    } else {
      printPlateScheduler.request(printPlateRenderTarget(overrides));
    }
  }

  function cancelInactiveTabRender(tab: ViewportTab): void {
    if (tab === 'assembly') {
      assemblyScheduler.cancelPending();
    } else {
      printPlateScheduler.cancelPending();
    }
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
    assemblyScheduler.cancelPending();
    printPlateScheduler.cancelPending();
    const overrides = parameterOverrides(nextValues);
    if (activeTab === 'assembly') {
      assemblyScheduler.request(assemblyRenderTarget(showHardware, overrides), {
        immediate: true,
      });
    } else {
      printPlateScheduler.request(printPlateRenderTarget(overrides), { immediate: true });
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
    if (activeTab !== 'assembly' || next === showHardware) {
      return;
    }
    showHardware = next;
    assemblyScheduler.request(
      assemblyRenderTarget(next, parameterOverrides(parameterValues)),
      { immediate: true },
    );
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
    ensureTabLoaded(activeTab);
    window.addEventListener('popstate', handlePopState);
    return () => {
      disposed = true;
      window.removeEventListener('popstate', handlePopState);
      assemblyScheduler.dispose();
      printPlateScheduler.dispose();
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
      onTabChange={handleTabChange}
    />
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
  </main>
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
    background: rgba(255, 255, 255, 0.78);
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
    border: 1px solid #f0d9c0;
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
    gap: 0.45rem;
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

  @media (max-width: 900px) {
    .topbar {
      padding: 0.75rem 1rem;
    }

    .render-status {
      display: none;
    }

    .workspace {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: minmax(360px, 1fr) auto;
      padding: 0.75rem 1rem 1rem;
    }
  }
</style>
