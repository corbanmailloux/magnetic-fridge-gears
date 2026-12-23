<script lang="ts">
  import { onMount } from 'svelte';
  import { ViewportScene } from '../lib/viewport/viewport-scene';
  import type { ThreeMfModel } from '../lib/viewport/three-mf';

  interface Props {
    model: ThreeMfModel | null;
    loading: boolean;
    statusMessage: string;
    errorMessage: string;
  }

  let { model, loading, statusMessage, errorMessage }: Props = $props();

  let host: HTMLDivElement;
  let scene = $state.raw<ViewportScene | null>(null);

  onMount(() => {
    const instance = new ViewportScene(host);
    scene = instance;
    return () => {
      scene = null;
      instance.dispose();
    };
  });

  $effect(() => {
    const current = scene;
    if (current && model) {
      current.setModel(model);
    }
  });

  function handleResetView(): void {
    scene?.resetView();
  }
</script>

<section class="viewport" aria-label="Assembly viewport" aria-busy={loading}>
  <div class="canvas-host" bind:this={host}></div>

  <div class="viewport-badge">Assembly</div>

  {#if loading && model}
    <div class="status-pill" role="status">{statusMessage}</div>
  {/if}

  {#if errorMessage && model}
    <div class="status-pill error" role="alert">{errorMessage}</div>
  {/if}

  <div class="viewport-hint" aria-hidden="true">Drag to orbit · Scroll to zoom</div>

  <button type="button" class="reset-button" onclick={handleResetView} disabled={!model}>
    Reset view
  </button>

  {#if !model && loading}
    <div class="overlay">
      <div class="overlay-card" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <span>{statusMessage}</span>
      </div>
    </div>
  {/if}

  {#if !model && errorMessage}
    <div class="overlay">
      <div class="overlay-card error-card" role="alert">
        <strong>Could not render the assembly</strong>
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

  .viewport-badge {
    position: absolute;
    top: 0.9rem;
    left: 0.9rem;
    z-index: 2;
    padding: 0.35rem 0.7rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.88);
    color: var(--text);
    font-size: 0.76rem;
    font-weight: 650;
    letter-spacing: 0.01em;
    box-shadow: var(--shadow-sm);
    backdrop-filter: blur(6px);
    pointer-events: none;
  }

  .viewport-hint {
    position: absolute;
    bottom: 0.95rem;
    left: 0.9rem;
    z-index: 2;
    padding: 0.3rem 0.6rem;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.72);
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
    background: rgba(255, 255, 255, 0.94);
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
    background: #ffffff;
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
    background: rgba(255, 255, 255, 0.94);
    color: var(--muted);
    font-size: 0.78rem;
    text-align: center;
    overflow-wrap: anywhere;
    box-shadow: var(--shadow-sm);
  }

  .status-pill.error {
    border-color: #f0c2bd;
    background: #fff5f4;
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
    background: rgba(245, 246, 248, 0.74);
    backdrop-filter: blur(2px);
  }

  .overlay-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.65rem;
    max-width: 22rem;
    padding: 1.15rem 1.35rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: #ffffff;
    color: var(--muted);
    font-size: 0.85rem;
    text-align: center;
    overflow-wrap: anywhere;
    box-shadow: var(--shadow-md);
  }

  .overlay-card strong {
    color: var(--text);
  }

  .error-card {
    border-color: #f0c2bd;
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

  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 1.8s;
    }
  }
</style>
