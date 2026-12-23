<script lang="ts">
  import type { ParameterValue } from '../lib/openscad/types';
  import {
    MAIN_CONTROL_GROUPS,
    formatOptionLabel,
    isMainControlVisible,
    type MainControl,
  } from '../lib/parameters/controls';
  import type { ParameterValues } from '../lib/parameters/metadata';
  import { parametersPaneState } from '../lib/parameters/pane';

  interface Props {
    values: ParameterValues;
    onChange: (name: string, value: ParameterValue) => void;
  }

  let { values, onChange }: Props = $props();

  let collapsed = $state(false);

  const contentId = 'parameters-content';
  const paneState = $derived(parametersPaneState(collapsed));

  function toggleCollapsed(): void {
    collapsed = !collapsed;
  }

  function fieldId(control: MainControl): string {
    return `param-${control.name}`;
  }

  function numberValue(name: string): number {
    const value = values[name];
    return typeof value === 'number' ? value : Number(value);
  }

  function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }

  function sliderValue(control: MainControl): number {
    return clamp(numberValue(control.name), control.min ?? 0, control.max ?? 100);
  }

  function handleToggle(name: string, event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    onChange(name, input.checked);
  }

  function handleSelect(name: string, event: Event): void {
    const select = event.currentTarget as HTMLSelectElement;
    onChange(name, select.value);
  }

  function handleNumberInput(name: string, event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const raw = input.value.trim();
    if (raw === '') {
      return;
    }
    const next = Number(raw);
    if (!Number.isFinite(next)) {
      return;
    }
    onChange(name, next);
  }

  function handleColorInput(name: string, event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    onChange(name, input.value.toLowerCase());
  }

  function colorValue(name: string): string {
    const value = values[name];
    return typeof value === 'string' ? value.toLowerCase() : '#000000';
  }
</script>

<section
  class="panel parameter-panel{paneState.collapsed ? ' collapsed' : ''}"
  aria-labelledby="parameters-heading"
>
  <div class="panel-heading">
    <h2 id="parameters-heading">Parameters</h2>
    <div class="panel-actions">
      <button
        type="button"
        class="panel-toggle"
        aria-expanded={paneState.ariaExpanded}
        aria-controls={contentId}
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

  <div class="panel-content" id={contentId} hidden={paneState.contentHidden}>
    {#each MAIN_CONTROL_GROUPS as group (group.id)}
      <div class="param-group" role="group" aria-labelledby={`param-group-${group.id}`}>
        <h3 id={`param-group-${group.id}`}>{group.title}</h3>

        {#each group.controls as control (control.name)}
          {#if isMainControlVisible(control, values)}
            {#if control.control === 'toggle'}
              <label class="toggle field-block">
                <input
                  id={fieldId(control)}
                  type="checkbox"
                  checked={values[control.name] === true}
                  onchange={(event) => handleToggle(control.name, event)}
                  aria-describedby={`${fieldId(control)}-desc`}
                />
                <span class="track" aria-hidden="true"></span>
                <span class="toggle-copy">
                  <span class="toggle-title">{control.label}</span>
                  <span class="toggle-hint" id={`${fieldId(control)}-desc`}>{control.description}</span>
                </span>
              </label>
            {:else if control.control === 'segmented'}
              <fieldset class="field-block fieldset-reset">
                <legend class="field-label" id={`${fieldId(control)}-legend`}>{control.label}</legend>
                <p class="field-desc" id={`${fieldId(control)}-desc`}>{control.description}</p>
                <div
                  class="segmented"
                  role="radiogroup"
                  aria-labelledby={`${fieldId(control)}-legend`}
                  aria-describedby={`${fieldId(control)}-desc`}
                >
                  {#each control.options ?? [] as option (option)}
                    <label class="segment{values[control.name] === option ? ' active' : ''}">
                      <input
                        type="radio"
                        name={fieldId(control)}
                        value={option}
                        checked={values[control.name] === option}
                        onchange={() => onChange(control.name, option)}
                      />
                      <span>{formatOptionLabel(option)}</span>
                    </label>
                  {/each}
                </div>
              </fieldset>
            {:else if control.control === 'select'}
              <div class="field-block">
                <label class="field-label" for={fieldId(control)}>{control.label}</label>
                <p class="field-desc" id={`${fieldId(control)}-desc`}>{control.description}</p>
                <select
                  id={fieldId(control)}
                  class="select-control"
                  value={String(values[control.name] ?? '')}
                  onchange={(event) => handleSelect(control.name, event)}
                  aria-describedby={`${fieldId(control)}-desc`}
                >
                  {#each control.options ?? [] as option (option)}
                    <option value={option}>{formatOptionLabel(option)}</option>
                  {/each}
                </select>
              </div>
            {:else if control.control === 'slider'}
              <div class="field-block">
                <label class="field-label" for={`${fieldId(control)}-number`}>{control.label}</label>
                <p class="field-desc" id={`${fieldId(control)}-desc`}>{control.description}</p>
                <div class="slider-row">
                  <input
                    id={`${fieldId(control)}-slider`}
                    type="range"
                    class="slider"
                    min={control.min}
                    max={control.max}
                    step={control.step}
                    value={sliderValue(control)}
                    aria-label={`${control.label} slider`}
                    aria-describedby={`${fieldId(control)}-desc`}
                    oninput={(event) => handleNumberInput(control.name, event)}
                  />
                  <div class="number-wrap">
                    <input
                      id={`${fieldId(control)}-number`}
                      type="number"
                      class="number-input"
                      step={control.step}
                      value={numberValue(control.name)}
                      inputmode="decimal"
                      aria-describedby={`${fieldId(control)}-desc`}
                      oninput={(event) => handleNumberInput(control.name, event)}
                    />
                    {#if control.unit}
                      <span class="unit">{control.unit}</span>
                    {/if}
                  </div>
                </div>
              </div>
            {:else if control.control === 'color'}
              <div class="field-block">
                <label class="field-label" for={fieldId(control)}>{control.label}</label>
                <p class="field-desc" id={`${fieldId(control)}-desc`}>{control.description}</p>
                <div class="color-row">
                  <input
                    id={fieldId(control)}
                    type="color"
                    class="color-input"
                    value={colorValue(control.name)}
                    aria-describedby={`${fieldId(control)}-desc`}
                    oninput={(event) => handleColorInput(control.name, event)}
                  />
                  <span class="color-hex" aria-hidden="true">{colorValue(control.name)}</span>
                </div>
              </div>
            {/if}
          {/if}
        {/each}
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
    margin-bottom: 0.5rem;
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

  .panel-content[hidden] {
    display: none;
  }

  .param-group {
    padding: 0.85rem 0;
    border-top: 1px solid var(--border);
  }

  .panel-content > .param-group:first-child {
    border-top: 0;
    padding-top: 0.35rem;
  }

  .param-group:last-of-type {
    padding-bottom: 0.1rem;
  }

  .param-group h3 {
    margin: 0 0 0.65rem;
    color: var(--text);
    font-size: 0.82rem;
    font-weight: 680;
    letter-spacing: -0.005em;
  }

  .field-block {
    display: block;
    margin: 0;
  }

  .field-block + .field-block {
    margin-top: 0.85rem;
  }

  .fieldset-reset {
    min-width: 0;
    padding: 0;
    border: 0;
  }

  .field-label {
    display: block;
    padding: 0;
    color: var(--text);
    font-size: 0.82rem;
    font-weight: 620;
    line-height: 1.25;
  }

  .field-desc {
    margin: 0.15rem 0 0.45rem;
    color: var(--muted);
    font-size: 0.74rem;
    line-height: 1.35;
  }

  .slider-row {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .slider {
    flex: 1 1 auto;
    min-width: 0;
    height: 1.15rem;
    margin: 0;
    accent-color: var(--accent);
    cursor: pointer;
  }

  .number-wrap {
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    width: 5.8rem;
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    background: var(--field-bg);
    transition:
      border-color 0.14s ease,
      box-shadow 0.14s ease;
  }

  .number-wrap:focus-within {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px var(--focus-soft);
  }

  .number-input {
    width: 100%;
    min-width: 0;
    padding: 0.38rem 0.2rem 0.38rem 0.5rem;
    border: 0;
    background: transparent;
    color: var(--text);
    font-size: 0.82rem;
    font-variant-numeric: tabular-nums;
    text-align: right;
    outline: none;
  }

  .unit {
    flex: 0 0 auto;
    padding: 0 0.45rem 0 0.2rem;
    color: var(--muted);
    font-size: 0.7rem;
    font-weight: 600;
  }

  .select-control {
    width: 100%;
    padding: 0.46rem 0.6rem;
    border: 1px solid var(--border-strong);
    border-radius: 8px;
    background: var(--field-bg);
    color: var(--text);
    font: inherit;
    font-size: 0.82rem;
    cursor: pointer;
  }

  .select-control:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }

  .segmented {
    display: flex;
    gap: 0.15rem;
    padding: 0.18rem;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--control-bg);
  }

  .segment {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    cursor: pointer;
  }

  .segment input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }

  .segment span {
    display: block;
    padding: 0.34rem 0.4rem;
    border-radius: 6px;
    color: var(--muted);
    font-size: 0.76rem;
    font-weight: 600;
    text-align: center;
    transition:
      background 0.14s ease,
      color 0.14s ease,
      box-shadow 0.14s ease;
  }

  .segment:hover span {
    color: var(--text);
  }

  .segment.active span {
    background: var(--control-active-bg);
    color: var(--accent-strong);
    box-shadow: var(--control-shadow);
  }

  .segment input:focus-visible + span {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }

  .color-row {
    display: flex;
    align-items: center;
    gap: 0.55rem;
  }

  .color-input {
    width: 2.6rem;
    height: 1.9rem;
    padding: 0;
    border: 1px solid var(--border-strong);
    border-radius: 7px;
    background: var(--field-bg);
    cursor: pointer;
  }

  .color-input::-webkit-color-swatch-wrapper {
    padding: 2px;
  }

  .color-input::-webkit-color-swatch {
    border: 0;
    border-radius: 5px;
  }

  .color-hex {
    color: var(--muted);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.74rem;
    text-transform: uppercase;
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
    font-size: 0.84rem;
    font-weight: 620;
    line-height: 1.25;
  }

  .toggle-hint {
    color: var(--muted);
    font-size: 0.74rem;
    line-height: 1.35;
  }
</style>
