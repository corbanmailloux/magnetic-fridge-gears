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
  import { searchWithTab, tabFromSearch, type ViewportTab } from './lib/url-state';
  import { renderAssemblyModel } from './lib/viewport/assembly';
  import { renderPrintPlateModel } from './lib/viewport/print-plate';
  import type { ThreeMfModel } from './lib/viewport/three-mf';

  const RENDER_DEBOUNCE_MS = 250;
  const client = new OpenScadClient();
  const assemblyCache = new Map<string, ThreeMfModel>();
  const assemblyInFlight = new Set<string>();
  const printPlateCache = new Map<string, ThreeMfModel>();
  const printPlateInFlight = new Set<string>();

  const initialSearch = typeof window === 'undefined' ? '' : window.location.search;

  let activeTab = $state<ViewportTab>(
    typeof window === 'undefined' ? 'assembly' : tabFromSearch(initialSearch),
  );
  let showHardware = $state(true);
  let parameterValues = $state<ParameterValues>(parseParameterValues(initialSearch));

  let assemblyModel = $state.raw<ThreeMfModel | null>(null);
  let assemblyLoading = $state(true);
  let assemblyError = $state('');
  let assemblyStatus = $state('Rendering assembly…');
  let assemblyDesiredKey = '';

  let printPlateModel = $state.raw<ThreeMfModel | null>(null);
  let printPlateLoading = $state(true);
  let printPlateError = $state('');
  let printPlateStatus = $state('Rendering print plate…');
  let printPlateDesiredKey = '';

  let downloadNote = $state('');

  let disposed = false;
  let renderTimer: ReturnType<typeof setTimeout> | undefined;

  const activeModel = $derived(activeTab === 'assembly' ? assemblyModel : printPlateModel);
  const loading = $derived(activeTab === 'assembly' ? assemblyLoading : printPlateLoading);
  const errorMessage = $derived(activeTab === 'assembly' ? assemblyError : printPlateError);
  const statusMessage = $derived(activeTab === 'assembly' ? assemblyStatus : printPlateStatus);

  function stableKey(values: Record<string, ParameterValue>): string {
    return JSON.stringify(
      Object.fromEntries(
        Object.entries(values).sort(([left], [right]) => left.localeCompare(right)),
      ),
    );
  }

  function assemblyCacheKey(show: boolean, overrides: ParameterOverrides): string {
    return stableKey({ ...overrides, show_hardware: show });
  }

  function printPlateCacheKey(overrides: ParameterOverrides): string {
    return stableKey(overrides);
  }

  function cancelPendingRender(): void {
    if (renderTimer !== undefined) {
      clearTimeout(renderTimer);
      renderTimer = undefined;
    }
  }

  async function loadAssembly(show: boolean, overrides: ParameterOverrides): Promise<void> {
    const cacheKey = assemblyCacheKey(show, overrides);
    assemblyDesiredKey = cacheKey;
    const cached = assemblyCache.get(cacheKey);
    if (cached) {
      assemblyModel = cached;
      assemblyLoading = false;
      assemblyError = '';
      assemblyStatus = 'Assembly ready';
      return;
    }

    assemblyLoading = true;
    assemblyError = '';
    assemblyStatus = 'Rendering assembly…';
    if (assemblyInFlight.has(cacheKey)) {
      return;
    }
    assemblyInFlight.add(cacheKey);
    try {
      const parsed = await renderAssemblyModel(client, show, overrides);
      assemblyCache.set(cacheKey, parsed);
      if (!disposed && assemblyDesiredKey === cacheKey) {
        assemblyModel = parsed;
        assemblyError = '';
        assemblyStatus = 'Assembly ready';
        assemblyLoading = false;
      }
    } catch (error) {
      if (!disposed && assemblyDesiredKey === cacheKey) {
        assemblyError = error instanceof Error ? error.message : String(error);
        assemblyStatus = 'Render failed';
        assemblyLoading = false;
      }
    } finally {
      assemblyInFlight.delete(cacheKey);
    }
  }

  async function loadPrintPlate(overrides: ParameterOverrides): Promise<void> {
    const cacheKey = printPlateCacheKey(overrides);
    printPlateDesiredKey = cacheKey;
    const cached = printPlateCache.get(cacheKey);
    if (cached) {
      printPlateModel = cached;
      printPlateLoading = false;
      printPlateError = '';
      printPlateStatus = 'Print plate ready';
      return;
    }

    printPlateLoading = true;
    printPlateError = '';
    printPlateStatus = 'Rendering print plate…';
    if (printPlateInFlight.has(cacheKey)) {
      return;
    }
    printPlateInFlight.add(cacheKey);
    try {
      const parsed = await renderPrintPlateModel(client, overrides);
      printPlateCache.set(cacheKey, parsed);
      if (!disposed && printPlateDesiredKey === cacheKey) {
        printPlateModel = parsed;
        printPlateError = '';
        printPlateStatus = 'Print plate ready';
        printPlateLoading = false;
      }
    } catch (error) {
      if (!disposed && printPlateDesiredKey === cacheKey) {
        printPlateError = error instanceof Error ? error.message : String(error);
        printPlateStatus = 'Render failed';
        printPlateLoading = false;
      }
    } finally {
      printPlateInFlight.delete(cacheKey);
    }
  }

  function ensureTabLoaded(tab: ViewportTab): void {
    const overrides = parameterOverrides(parameterValues);
    if (tab === 'assembly') {
      void loadAssembly(showHardware, overrides);
    } else {
      void loadPrintPlate(overrides);
    }
  }

  function scheduleParameterRender(): void {
    cancelPendingRender();
    const overrides = parameterOverrides(parameterValues);
    const tab = activeTab;
    if (tab === 'assembly') {
      assemblyDesiredKey = assemblyCacheKey(showHardware, overrides);
    } else {
      printPlateDesiredKey = printPlateCacheKey(overrides);
    }
    renderTimer = setTimeout(() => {
      renderTimer = undefined;
      if (disposed) {
        return;
      }
      if (tab === 'assembly') {
        void loadAssembly(showHardware, overrides);
      } else {
        void loadPrintPlate(overrides);
      }
    }, RENDER_DEBOUNCE_MS);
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
    cancelPendingRender();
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

  function handlePopState(): void {
    const tab = tabFromSearch(window.location.search);
    const nextValues = parseParameterValues(window.location.search);
    const valuesChanged = !sameParameterValues(parameterValues, nextValues);
    parameterValues = nextValues;
    if (tab !== activeTab) {
      cancelPendingRender();
      activeTab = tab;
      ensureTabLoaded(tab);
    } else if (valuesChanged) {
      cancelPendingRender();
      ensureTabLoaded(tab);
    }
  }

  function handleHardwareChange(next: boolean): void {
    if (activeTab !== 'assembly' || next === showHardware) {
      return;
    }
    cancelPendingRender();
    showHardware = next;
    void loadAssembly(next, parameterOverrides(parameterValues));
  }

  function handleDownload(): void {
    downloadNote = 'Placeholder: the print plate 3MF download will be wired in a later step.';
  }

  onMount(() => {
    ensureTabLoaded(activeTab);
    window.addEventListener('popstate', handlePopState);
    return () => {
      disposed = true;
      cancelPendingRender();
      window.removeEventListener('popstate', handlePopState);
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
      {parameterValues}
      onShowHardwareChange={handleHardwareChange}
      onParameterChange={handleParameterChange}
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
