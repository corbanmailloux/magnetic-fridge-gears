<script lang="ts">
  import { onMount } from 'svelte';
  import ControlsPanel from './components/ControlsPanel.svelte';
  import Viewport from './components/Viewport.svelte';
  import { OpenScadClient } from './lib/openscad/client';
  import { renderAssemblyModel } from './lib/viewport/assembly';
  import type { ThreeMfModel } from './lib/viewport/three-mf';

  const client = new OpenScadClient();
  const modelCache = new Map<string, ThreeMfModel>();

  let showHardware = $state(true);
  let model = $state.raw<ThreeMfModel | null>(null);
  let loading = $state(true);
  let statusMessage = $state('Rendering assembly…');
  let errorMessage = $state('');
  let downloadNote = $state('');

  let disposed = false;
  let requestSequence = 0;

  async function loadAssembly(show: boolean): Promise<void> {
    const cacheKey = show ? 'hardware-on' : 'hardware-off';
    const sequence = ++requestSequence;
    const cached = modelCache.get(cacheKey);
    if (cached) {
      model = cached;
      loading = false;
      errorMessage = '';
      statusMessage = 'Assembly ready';
      return;
    }

    loading = true;
    errorMessage = '';
    statusMessage = 'Rendering assembly…';
    try {
      const parsed = await renderAssemblyModel(client, show);
      modelCache.set(cacheKey, parsed);
      if (disposed || sequence !== requestSequence) {
        return;
      }
      model = parsed;
      statusMessage = 'Assembly ready';
    } catch (error) {
      if (disposed || sequence !== requestSequence) {
        return;
      }
      errorMessage = error instanceof Error ? error.message : String(error);
      statusMessage = 'Render failed';
    } finally {
      if (!disposed && sequence === requestSequence) {
        loading = false;
      }
    }
  }

  function handleHardwareChange(next: boolean): void {
    if (next === showHardware) {
      return;
    }
    showHardware = next;
    void loadAssembly(next);
  }

  function handleDownload(): void {
    downloadNote = 'Placeholder: the print plate 3MF download will be wired in a later step.';
  }

  onMount(() => {
    void loadAssembly(showHardware);
    return () => {
      disposed = true;
      requestSequence += 1;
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
    <Viewport {model} {loading} {statusMessage} {errorMessage} />
    <ControlsPanel
      {showHardware}
      {downloadNote}
      onShowHardwareChange={handleHardwareChange}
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
