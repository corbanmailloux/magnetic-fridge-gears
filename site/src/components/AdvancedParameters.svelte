<script lang="ts">
  import type { ParameterValue } from '../lib/openscad/types';
  import {
    ADVANCED_CONTROL_GROUPS,
    type AdvancedControl,
  } from '../lib/parameters/advanced';
  import { formatOptionLabel } from '../lib/parameters/controls';
  import type { ParameterValues } from '../lib/parameters/metadata';

  interface Props {
    values: ParameterValues;
    onChange: (name: string, value: ParameterValue) => void;
  }

  let { values, onChange }: Props = $props();

  function fieldId(control: AdvancedControl): string {
    return `advanced-${control.name}`;
  }

  function numberValue(name: string): number {
    const value = values[name];
    return typeof value === 'number' ? value : Number(value);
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

  function handleSelect(name: string, event: Event): void {
    const select = event.currentTarget as HTMLSelectElement;
    onChange(name, select.value);
  }

  function handleToggle(name: string, event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    onChange(name, input.checked);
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

<section class="panel advanced-panel" aria-labelledby="advanced-heading">
  <div class="panel-heading">
    <h2 id="advanced-heading">Advanced</h2>
  </div>

  {#each ADVANCED_CONTROL_GROUPS as group (group.id)}
    <details class="advanced-group" data-group={group.id}>
      <summary>
        <span class="summary-title">{group.title}</span>
        <span class="summary-count" aria-label={`${group.controls.length} parameters`}>
          {group.controls.length}
        </span>
      </summary>

      <div class="group-fields">
        {#each group.controls as control (control.name)}
          <div class="field-block">
            {#if control.control === 'toggle'}
              <label
                class="field-row toggle-row"
                for={fieldId(control)}
                title={control.description}
              >
                <span class="field-label">{control.label}</span>
                <span class="toggle-control">
                  <input
                    id={fieldId(control)}
                    type="checkbox"
                    checked={values[control.name] === true}
                    aria-describedby={`${fieldId(control)}-desc`}
                    onchange={(event) => handleToggle(control.name, event)}
                  />
                  <span class="track" aria-hidden="true"></span>
                </span>
              </label>
            {:else if control.control === 'select'}
              <div class="field-row" title={control.description}>
                <label class="field-label" for={fieldId(control)}>{control.label}</label>
                <select
                  id={fieldId(control)}
                  class="select-control"
                  value={String(values[control.name] ?? '')}
                  aria-describedby={`${fieldId(control)}-desc`}
                  onchange={(event) => handleSelect(control.name, event)}
                >
                  {#each control.options ?? [] as option (option)}
                    <option value={option}>{formatOptionLabel(option)}</option>
                  {/each}
                </select>
              </div>
            {:else if control.control === 'color'}
              <div class="field-row" title={control.description}>
                <label class="field-label" for={fieldId(control)}>{control.label}</label>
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
            {:else}
              <div class="field-row" title={control.description}>
                <label class="field-label" for={fieldId(control)}>{control.label}</label>
                <div class="number-wrap">
                  <input
                    id={fieldId(control)}
                    type="number"
                    class="number-input"
                    step={control.step ?? 'any'}
                    min={control.min}
                    max={control.max}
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
            {/if}
            {#if control.showDescription}
              <p class="field-desc" id={`${fieldId(control)}-desc`}>{control.description}</p>
            {:else}
              <span class="sr-only" id={`${fieldId(control)}-desc`}>{control.description}</span>
            {/if}
          </div>
        {/each}
      </div>
    </details>
  {/each}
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
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.15rem;
  }

  .panel-heading h2 {
    margin: 0;
    color: var(--muted);
    font-size: 0.76rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }

  .advanced-group {
    border-top: 1px solid var(--border);
  }

  .advanced-group:first-of-type {
    border-top: 0;
  }

  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.62rem 0;
    list-style: none;
    cursor: pointer;
    user-select: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
    border-radius: 6px;
  }

  .summary-title {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    color: var(--text);
    font-size: 0.82rem;
    font-weight: 650;
    letter-spacing: -0.005em;
    line-height: 1.25;
  }

  .summary-title::before {
    content: '';
    width: 0.4rem;
    height: 0.4rem;
    border-right: 1.6px solid var(--muted);
    border-bottom: 1.6px solid var(--muted);
    transform: rotate(-45deg);
    transition: transform 0.14s ease;
  }

  .advanced-group[open] .summary-title::before {
    transform: rotate(45deg);
  }

  summary:hover .summary-title {
    color: var(--accent-strong);
  }

  summary:hover .summary-title::before {
    border-color: var(--accent-strong);
  }

  .summary-count {
    flex: 0 0 auto;
    min-width: 1.35rem;
    padding: 0.08rem 0.4rem;
    border-radius: 999px;
    background: var(--control-bg);
    color: var(--muted);
    font-size: 0.68rem;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .group-fields {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.1rem 0 0.8rem;
  }

  .field-block {
    display: block;
  }

  .field-desc {
    margin: 0.2rem 0 0;
    color: var(--muted);
    font-size: 0.7rem;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .field-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    min-height: 1.9rem;
    margin: 0;
  }

  .field-label {
    flex: 1 1 auto;
    min-width: 0;
    color: var(--text);
    font-size: 0.78rem;
    font-weight: 560;
    line-height: 1.25;
  }

  .color-row {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 0.5rem;
  }

  .color-input {
    width: 2.4rem;
    height: 1.75rem;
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
    font-size: 0.68rem;
    text-transform: uppercase;
  }

  .number-wrap {
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    width: 6.8rem;
    border: 1px solid var(--border-strong);
    border-radius: 7px;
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
    padding: 0.3rem 0.15rem 0.3rem 0.45rem;
    border: 0;
    background: transparent;
    color: var(--text);
    font-size: 0.78rem;
    font-variant-numeric: tabular-nums;
    text-align: right;
    outline: none;
  }

  .unit {
    flex: 0 0 auto;
    padding: 0 0.4rem 0 0.15rem;
    color: var(--muted);
    font-size: 0.66rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .select-control {
    flex: 0 1 8rem;
    min-width: 0;
    padding: 0.32rem 0.45rem;
    border: 1px solid var(--border-strong);
    border-radius: 7px;
    background: var(--field-bg);
    color: var(--text);
    font: inherit;
    font-size: 0.78rem;
    cursor: pointer;
  }

  .select-control:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 1px;
  }

  .toggle-row {
    cursor: pointer;
    user-select: none;
  }

  .toggle-control {
    position: relative;
    display: inline-flex;
    flex: 0 0 auto;
  }

  .toggle-control input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .toggle-control input:focus-visible {
    outline: none;
  }

  .track {
    position: relative;
    flex: 0 0 auto;
    width: 2.15rem;
    height: 1.25rem;
    border-radius: 999px;
    background: var(--toggle-off);
    transition: background 0.16s ease;
  }

  .track::after {
    content: '';
    position: absolute;
    top: 0.15rem;
    left: 0.15rem;
    width: 0.95rem;
    height: 0.95rem;
    border-radius: 50%;
    background: var(--toggle-knob);
    box-shadow: var(--toggle-knob-shadow);
    transition: transform 0.16s ease;
  }

  .toggle-control input:checked + .track {
    background: var(--accent);
  }

  .toggle-control input:checked + .track::after {
    transform: translateX(0.9rem);
  }

  .toggle-control input:focus-visible + .track {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>
