<script lang="ts">
  import { onMount } from 'svelte';
  import { VIEWPORT_TABS, type ViewportTab } from '../lib/url-state';
  import { ViewportScene, type ViewportPartHighlight } from '../lib/viewport/viewport-scene';
  import type { ThreeMfModel } from '../lib/viewport/three-mf';

  interface Props {
    activeTab: ViewportTab;
    model: ThreeMfModel | null;
    loading: boolean;
    statusMessage: string;
    errorMessage: string;
    rendererReady: boolean;
    onTabChange: (tab: ViewportTab) => void;
  }

  let {
    activeTab,
    model,
    loading,
    statusMessage,
    errorMessage,
    rendererReady,
    onTabChange,
  }: Props = $props();

  const tabLabels: Record<ViewportTab, string> = {
    assembly: 'Assembly',
    'cross-section': 'Cross-section',
    exploded: 'Exploded',
    'print-plate': 'Print plate',
  };

  const tabViewportLabels: Record<ViewportTab, string> = {
    assembly: 'Assembly viewport',
    'cross-section': 'Cross-section viewport',
    exploded: 'Exploded viewport',
    'print-plate': 'Print plate viewport',
  };

  const tabErrorTitles: Record<ViewportTab, string> = {
    assembly: 'Could not render the assembly',
    'cross-section': 'Could not render the cross-section',
    exploded: 'Could not render the exploded view',
    'print-plate': 'Could not render the print plate',
  };

  let host: HTMLDivElement;
  let tablist: HTMLDivElement;
  let scene = $state.raw<ViewportScene | null>(null);
  let highlightedPart = $state<ViewportPartHighlight | null>(null);
  let lastTab: ViewportTab | null = null;

  onMount(() => {
    const instance = new ViewportScene(host, {
      initialTab: activeTab,
      onPartHighlightChange: (part) => {
        highlightedPart = part;
      },
    });
    scene = instance;
    return () => {
      scene = null;
      highlightedPart = null;
      instance.dispose();
    };
  });

  $effect(() => {
    const current = scene;
    const tab = activeTab;
    const currentModel = model;
    if (!current) {
      return;
    }
    const tabChanged = lastTab !== tab;
    if (tabChanged) {
      current.setTab(tab);
      lastTab = tab;
      highlightedPart = null;
    }
    if (currentModel) {
      current.setModel(currentModel, { frame: tabChanged });
    }
  });

  function handleResetView(): void {
    scene?.resetView();
  }

  function handleTabKeydown(event: KeyboardEvent): void {
    const index = VIEWPORT_TABS.indexOf(activeTab);
    let nextIndex = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % VIEWPORT_TABS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + VIEWPORT_TABS.length) % VIEWPORT_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = VIEWPORT_TABS.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const next = VIEWPORT_TABS[nextIndex];
    onTabChange(next);
    const buttons = tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[nextIndex]?.focus();
  }

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && activeTab === 'print-plate') {
      scene?.clearSelection();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<section
  class="viewport"
  aria-label={tabViewportLabels[activeTab]}
  aria-busy={loading}
>
  <div
    class="canvas-host"
    id="viewport-canvas"
    role="tabpanel"
    aria-labelledby={`view-tab-${activeTab}`}
    bind:this={host}
  ></div>

  <div
    class="view-tabs"
    role="tablist"
    aria-label="Viewport view"
    tabindex="-1"
    bind:this={tablist}
    onkeydown={handleTabKeydown}
  >
    {#each VIEWPORT_TABS as tab}
      <button
        type="button"
        role="tab"
        id={`view-tab-${tab}`}
        class="view-tab{activeTab === tab ? ' active' : ''}"
        aria-selected={activeTab === tab}
        aria-controls="viewport-canvas"
        tabindex={activeTab === tab ? 0 : -1}
        onclick={() => onTabChange(tab)}
      >
        {tabLabels[tab]}
      </button>
    {/each}
  </div>

  {#if activeTab === 'print-plate' && highlightedPart}
    <div class="part-label" role="status" aria-live="polite">
      <span class="part-label-kicker">Print plate object</span>
      <strong>{highlightedPart.name}</strong>
    </div>
  {/if}

  {#if loading && model}
    <div class="status-pill" role="status">{statusMessage}</div>
  {/if}

  {#if errorMessage && model}
    <div class="status-pill error" role="alert">{errorMessage}</div>
  {/if}

  <div class="viewport-hint" aria-hidden="true">
    {#if activeTab === 'print-plate'}
      Hover or click a part · Drag to orbit · Scroll to zoom
    {:else if activeTab === 'cross-section'}
      Mid-plane cut · Drag to orbit · Scroll to zoom
    {:else if activeTab === 'exploded'}
      Exploded stack · Drag to orbit · Scroll to zoom
    {:else}
      Drag to orbit · Scroll to zoom
    {/if}
  </div>

  <button type="button" class="reset-button" onclick={handleResetView} disabled={!model}>
    Reset view
  </button>

  {#if !model && loading}
    <div class="overlay">
      <div class="overlay-card" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <span class="overlay-title">{statusMessage}</span>
        {#if !rendererReady}
          <span class="overlay-detail">Preparing the OpenSCAD WebAssembly renderer…</span>
        {/if}
      </div>
    </div>
  {/if}

  {#if !model && errorMessage}
    <div class="overlay">
      <div class="overlay-card error-card" role="alert">
        <strong>{tabErrorTitles[activeTab]}</strong>
        <span>{errorMessage}</span>
      </div>
    </div>
  {/if}
</section>

<style>
  .viewport {
    position: relative;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--viewport-bg);
    box-shadow: var(--shadow-sm);
  }

  .canvas-host {
    position: absolute;
    inset: 0;
  }

  .view-tabs {
    position: absolute;
    top: 0.9rem;
    left: 0.9rem;
    z-index: 5;
    display: inline-flex;
    gap: 0.15rem;
    padding: 0.2rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--glass-bg);
    box-shadow: var(--shadow-sm);
    backdrop-filter: blur(6px);
  }

  .view-tab {
    padding: 0.38rem 0.82rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--muted);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      background 0.16s ease,
      color 0.16s ease,
      box-shadow 0.16s ease;
  }

  .view-tab:hover:not(.active) {
    background: var(--hover-bg);
    color: var(--text);
  }

  .view-tab.active {
    background: var(--accent);
    color: var(--accent-contrast);
    box-shadow: 0 2px 6px var(--accent-glow-strong);
  }

  .view-tab:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }

  .part-label {
    position: absolute;
    bottom: 3.5rem;
    left: 50%;
    z-index: 2;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.08rem;
    max-width: min(26rem, calc(100% - 2rem));
    padding: 0.45rem 0.9rem;
    border: 1px solid var(--accent-border);
    border-radius: 12px;
    background: var(--glass-strong);
    box-shadow: var(--shadow-md);
    text-align: center;
    pointer-events: none;
  }

  .part-label-kicker {
    color: var(--muted);
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }

  .part-label strong {
    color: var(--text);
    font-size: 0.86rem;
    font-weight: 650;
    overflow-wrap: anywhere;
  }

  .viewport-hint {
    position: absolute;
    bottom: 0.95rem;
    left: 0.9rem;
    z-index: 2;
    padding: 0.3rem 0.6rem;
    border-radius: 999px;
    background: var(--hint-bg);
    color: var(--muted);
    font-size: 0.74rem;
    pointer-events: none;
  }

  .reset-button {
    position: absolute;
    right: 0.9rem;
    bottom: 0.9rem;
    z-index: 2;
    padding: 0.5rem 0.85rem;
    border: 1px solid var(--border-strong);
    border-radius: 9px;
    background: var(--glass-strong);
    color: var(--text);
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    box-shadow: var(--shadow-sm);
    transition:
      background 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease;
  }

  .reset-button:hover:not(:disabled) {
    border-color: var(--accent);
    color: var(--accent-strong);
    background: var(--panel);
  }

  .reset-button:disabled {
    opacity: 0.5;
    cursor: default;
  }

  .status-pill {
    position: absolute;
    top: 0.9rem;
    left: 50%;
    z-index: 3;
    transform: translateX(-50%);
    max-width: min(32rem, calc(100% - 2rem));
    padding: 0.4rem 0.75rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--glass-strong);
    color: var(--muted);
    font-size: 0.78rem;
    text-align: center;
    overflow-wrap: anywhere;
    box-shadow: var(--shadow-sm);
  }

  .status-pill.error {
    border-color: var(--danger-border);
    background: var(--danger-bg);
    color: var(--danger);
  }

  .overlay {
    position: absolute;
    inset: 0;
    z-index: 4;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
    background: var(--overlay-bg);
    backdrop-filter: blur(2px);
  }

  .overlay-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.55rem;
    min-width: min(19rem, 100%);
    min-height: 7.5rem;
    max-width: 22rem;
    padding: 1.15rem 1.35rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--panel);
    color: var(--muted);
    font-size: 0.85rem;
    text-align: center;
    overflow-wrap: anywhere;
    box-shadow: var(--shadow-md);
  }

  .overlay-title {
    color: var(--text);
    font-weight: 600;
  }

  .overlay-detail {
    font-size: 0.76rem;
    line-height: 1.35;
  }

  .overlay-card strong {
    color: var(--text);
  }

  .error-card {
    border-color: var(--danger-border);
    color: var(--danger);
  }

  .spinner {
    width: 1.4rem;
    height: 1.4rem;
    border: 2px solid var(--border-strong);
    border-top-color: var(--accent);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @media (max-width: 560px) {
    .viewport-hint {
      display: none;
    }

    .view-tabs {
      top: 0.65rem;
      left: 0.65rem;
      max-width: calc(100% - 1.3rem);
      overflow-x: auto;
      scrollbar-width: none;
    }

    .view-tabs::-webkit-scrollbar {
      display: none;
    }

    .view-tab {
      flex: 0 0 auto;
      padding: 0.32rem 0.58rem;
      font-size: 0.7rem;
    }

    .status-pill {
      top: 3.35rem;
      max-width: calc(100% - 1.3rem);
    }

    .part-label {
      bottom: 3.3rem;
    }

    .reset-button {
      right: 0.65rem;
      bottom: 0.65rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 1.8s;
    }
  }
</style>
