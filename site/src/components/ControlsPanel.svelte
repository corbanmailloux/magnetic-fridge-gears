<script lang="ts">
  import type { ViewportTab } from '../lib/url-state';
  import type { ParameterValue } from '../lib/openscad/types';
  import type { ParameterValues } from '../lib/parameters/metadata';
  import AdvancedParameters from './AdvancedParameters.svelte';
  import MainParameters from './MainParameters.svelte';
  import PresetsPanel from './PresetsPanel.svelte';
  import type { Preset } from '../lib/presets/presets';

  interface Props {
    activeTab: ViewportTab;
    showHardware: boolean;
    downloadNote: string;
    downloading: boolean;
    downloadBlocked: boolean;
    designRuleError: string;
    parameterValues: ParameterValues;
    onShowHardwareChange: (value: boolean) => void;
    onParameterChange: (name: string, value: ParameterValue) => void;
    onPresetSelect: (preset: Preset) => void;
    onDownload: () => void;
  }

  let {
    activeTab,
    showHardware,
    downloadNote,
    downloading,
    downloadBlocked,
    designRuleError,
    parameterValues,
    onShowHardwareChange,
    onParameterChange,
    onPresetSelect,
    onDownload,
  }: Props = $props();

  function handleHardwareToggle(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    onShowHardwareChange(input.checked);
  }
</script>

<aside class="controls" aria-label="Controls">
  {#if designRuleError}
    <section
      class="panel error-panel"
      id="design-rule-error"
      role="alert"
      aria-labelledby="design-rule-error-title"
    >
      <div class="panel-heading">
        <h2 id="design-rule-error-title">Design rule not met</h2>
      </div>
      <p class="error-message">{designRuleError}</p>
    </section>
  {/if}

  <section class="panel export-panel">
    <div class="panel-heading">
      <h2>Download</h2>
      <span class="tag">Print plate</span>
    </div>
    <p class="panel-copy">Multi-part 3MF with each printable part in its print orientation.</p>
    <button
      type="button"
      class="download-button{downloading ? ' busy' : ''}"
      onclick={onDownload}
      disabled={downloading || downloadBlocked}
      aria-busy={downloading}
      aria-describedby={designRuleError ? 'design-rule-error' : undefined}
    >
      {downloading ? 'Preparing 3MF…' : 'Download 3MF'}
    </button>
    {#if downloadNote}
      <p class="download-note" role="status">{downloadNote}</p>
    {/if}
  </section>

  <section class="panel">
    <div class="panel-heading">
      <h2>Viewport</h2>
    </div>
    {#if activeTab === 'assembly' || activeTab === 'cross-section' || activeTab === 'exploded'}
      <label class="toggle">
        <input type="checkbox" checked={showHardware} onchange={handleHardwareToggle} />
        <span class="track" aria-hidden="true"></span>
        <span class="toggle-copy">
          <span class="toggle-title">Show hardware</span>
          <span class="toggle-hint">Dummy bearing, magnets, and screw in the assembly, exploded, and cross-section views</span>
        </span>
      </label>
    {:else}
      <p class="panel-copy muted">Hardware visibility applies to the Assembly, Exploded, and Cross-section views.</p>
    {/if}
  </section>

  <PresetsPanel values={parameterValues} onSelect={onPresetSelect} />

  <MainParameters values={parameterValues} onChange={onParameterChange} />

  <AdvancedParameters values={parameterValues} onChange={onParameterChange} />
</aside>

<style>
  .controls {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 0.875rem;
    width: 100%;
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-right: 0.1rem;
  }

  .panel {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--panel);
    box-shadow: var(--shadow-sm);
  }

  .export-panel {
    border-color: var(--accent-panel-border);
    background: linear-gradient(180deg, var(--export-from) 0%, var(--export-to) 70%);
  }

  .panel-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.65rem;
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

  .panel-copy {
    margin: 0;
    color: var(--muted);
    font-size: 0.82rem;
    line-height: 1.45;
  }

  .panel-copy.muted {
    color: var(--panel-muted);
  }

  .download-button {
    width: 100%;
    margin-top: 0.85rem;
    padding: 0.8rem 1rem;
    border: 0;
    border-radius: 11px;
    background: var(--accent);
    color: var(--accent-contrast);
    font-size: 0.95rem;
    font-weight: 650;
    letter-spacing: 0.01em;
    cursor: pointer;
    box-shadow: 0 7px 18px var(--accent-glow);
    transition:
      background 0.16s ease,
      transform 0.1s ease,
      box-shadow 0.16s ease;
  }

  .download-button:hover:not(:disabled) {
    background: var(--accent-hover);
    box-shadow: 0 8px 20px var(--accent-glow-strong);
  }

  .download-button:active:not(:disabled) {
    transform: translateY(1px);
  }

  .download-button:disabled {
    cursor: not-allowed;
    opacity: 0.72;
    box-shadow: none;
  }

  .download-button.busy:disabled {
    cursor: progress;
  }

  .error-panel {
    border-color: var(--danger-border);
    background: var(--danger-bg);
  }

  .error-panel .panel-heading {
    margin-bottom: 0.4rem;
  }

  .error-panel .panel-heading h2 {
    color: var(--danger-heading);
  }

  .error-message {
    margin: 0;
    color: var(--danger);
    font-size: 0.82rem;
    line-height: 1.45;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }

  .download-note {
    margin: 0.65rem 0 0;
    padding: 0.5rem 0.65rem;
    border-radius: 8px;
    background: var(--accent-soft);
    color: var(--accent-strong);
    font-size: 0.76rem;
    line-height: 1.4;
  }

  .toggle {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    cursor: pointer;
    user-select: none;
  }

  .toggle input {
    position: absolute;
    width: 0;
    height: 0;
    opacity: 0;
  }

  .toggle input:focus-visible {
    outline: none;
  }

  .track {
    position: relative;
    flex: 0 0 auto;
    width: 2.5rem;
    height: 1.4rem;
    margin-top: 0.05rem;
    border-radius: 999px;
    background: var(--toggle-off);
    transition: background 0.16s ease;
  }

  .track::after {
    content: '';
    position: absolute;
    top: 0.15rem;
    left: 0.15rem;
    width: 1.1rem;
    height: 1.1rem;
    border-radius: 50%;
    background: var(--toggle-knob);
    box-shadow: var(--toggle-knob-shadow);
    transition: transform 0.16s ease;
  }

  .toggle input:checked + .track {
    background: var(--accent);
  }

  .toggle input:checked + .track::after {
    transform: translateX(1.1rem);
  }

  .toggle input:focus-visible + .track {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }

  .toggle-copy {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .toggle-title {
    color: var(--text);
    font-size: 0.9rem;
    font-weight: 600;
    line-height: 1.25;
  }

  .toggle-hint {
    color: var(--muted);
    font-size: 0.78rem;
    line-height: 1.35;
  }
</style>
