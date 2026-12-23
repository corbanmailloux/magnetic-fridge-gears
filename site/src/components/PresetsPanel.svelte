<script lang="ts">
  import type { ParameterValues } from '../lib/parameters/metadata';
  import {
    PRESETS,
    PRESET_GROUPS,
    findActivePreset,
    type Preset,
  } from '../lib/presets/presets';
  import { presetsPaneState } from '../lib/presets/pane';

  interface Props {
    values: ParameterValues;
    onSelect: (preset: Preset) => void;
  }

  let { values, onSelect }: Props = $props();

  let collapsed = $state(false);

  const galleryId = 'presets-gallery';
  const activePresetName = $derived(findActivePreset(PRESETS, values)?.name ?? null);
  const paneState = $derived(presetsPaneState(collapsed));

  function toggleCollapsed(): void {
    collapsed = !collapsed;
  }
</script>

<section
  class="panel presets-panel{paneState.collapsed ? ' collapsed' : ''}"
  aria-labelledby="presets-heading"
>
  <div class="panel-heading">
    <h2 id="presets-heading">Presets</h2>
    <div class="panel-actions">
      <span class="tag">Curated</span>
      <button
        type="button"
        class="panel-toggle"
        aria-expanded={paneState.ariaExpanded}
        aria-controls={galleryId}
        aria-label={paneState.toggleLabel}
        title={paneState.toggleLabel}
        onclick={toggleCollapsed}
      >
        <svg
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          {#if paneState.chevron === 'down'}
            <path d="M3.5 6.25 8 10.75l4.5-4.5" />
          {:else}
            <path d="M3.5 9.75 8 5.25l4.5 4.5" />
          {/if}
        </svg>
      </button>
    </div>
  </div>

  <div class="preset-gallery" id={galleryId} hidden={paneState.galleryHidden}>
    {#each PRESET_GROUPS as group (group.id)}
      <div
        class="preset-group"
        role="group"
        aria-labelledby={`preset-group-${group.id}`}
      >
        <h3 id={`preset-group-${group.id}`}>{group.title}</h3>
        <div class="preset-grid">
          {#each group.presets as preset (preset.name)}
            <button
              type="button"
              class="preset-card{activePresetName === preset.name ? ' active' : ''}"
              aria-pressed={activePresetName === preset.name}
              aria-label={`Apply preset: ${preset.name}`}
              onclick={() => onSelect(preset)}
            >
              <span class="preset-thumb">
                <img
                  src={preset.thumbnailUrl}
                  alt=""
                  width="480"
                  height="360"
                  decoding="async"
                />
              </span>
              <span class="preset-name">{preset.name}</span>
            </button>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</section>

<style>
  .panel {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--panel);
    box-shadow: var(--shadow-sm);
  }

  .panel-heading {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.65rem;
    cursor: pointer;
  }

  .panel.collapsed .panel-heading {
    margin-bottom: 0;
  }

  .panel-actions {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }

  .panel-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 8px;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
    transition:
      background 0.14s ease,
      border-color 0.14s ease,
      color 0.14s ease;
  }

  /* Stretch the chevron button's hit area over the entire header row. */
  .panel-toggle::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 8px;
  }

  .panel-heading:hover .panel-toggle {
    border-color: var(--border-strong);
    background: var(--hover-bg);
    color: var(--text);
  }

  .panel-heading:hover h2 {
    color: var(--text);
  }

  .panel-toggle:focus-visible {
    outline: none;
  }

  .panel-toggle:focus-visible::after {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }

  .panel-heading h2 {
    margin: 0;
    color: var(--muted);
    font-size: 0.76rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }

  .tag {
    padding: 0.2rem 0.5rem;
    border: 1px solid var(--accent-border);
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent-strong);
    font-size: 0.68rem;
    font-weight: 650;
  }

  .preset-gallery[hidden] {
    display: none;
  }

  .preset-group + .preset-group {
    margin-top: 0.85rem;
  }

  .preset-group h3 {
    margin: 0 0 0.45rem;
    color: var(--text);
    font-size: 0.8rem;
    font-weight: 680;
    letter-spacing: -0.005em;
  }

  .preset-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .preset-card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 0;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: var(--field-bg);
    overflow: hidden;
    text-align: left;
    cursor: pointer;
    transition:
      border-color 0.14s ease,
      box-shadow 0.14s ease,
      transform 0.1s ease,
      background 0.14s ease;
  }

  .preset-card:hover {
    border-color: var(--border-strong);
    box-shadow: var(--shadow-sm);
    transform: translateY(-1px);
  }

  .preset-card:active {
    transform: translateY(0);
  }

  .preset-card.active {
    border-color: var(--accent);
    background: var(--accent-soft);
    box-shadow: 0 0 0 2px var(--accent-glow);
  }

  .preset-card:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }

  .preset-thumb {
    display: block;
    aspect-ratio: 4 / 3;
    border-bottom: 1px solid var(--border);
    background: var(--thumb-bg);
  }

  .preset-card.active .preset-thumb {
    border-bottom-color: var(--accent-border);
    background: var(--active-thumb-bg);
  }

  .preset-thumb img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .preset-name {
    display: flex;
    align-items: center;
    min-height: 2.35rem;
    padding: 0.4rem 0.55rem;
    color: var(--text);
    font-size: 0.75rem;
    font-weight: 620;
    line-height: 1.2;
  }

  .preset-card.active .preset-name {
    color: var(--accent-strong);
  }
</style>
