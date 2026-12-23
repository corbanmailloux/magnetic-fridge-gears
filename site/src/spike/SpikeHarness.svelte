<script lang="ts">
  import { onDestroy } from 'svelte';
  import { OpenScadClient } from '../lib/openscad/client';
  import { inspectRaw3mf, type Raw3mfInfo } from '../lib/openscad/inspect3mf';
  import type { InitResult, ParameterOverrides, RenderRequest, RenderResult } from '../lib/openscad/types';
  import {
    renderPrintPlate3mf,
    type PrintPlateExportResult,
  } from '../lib/print-plate-3mf';

  interface WasmManifest {
    openscadVersion: string;
    openscadCommit: string;
    openscadWasmCommit: string;
    files: Record<string, { bytes: number; sha256: string }>;
  }

  interface Outcome {
    key: string;
    label: string;
    format: 'stl' | '3mf';
    bytes: number;
    elapsedMs: number;
    threeMf?: Raw3mfInfo;
    logs: string[];
  }

  interface SpikeCase {
    key: string;
    label: string;
    request: RenderRequest;
  }

  const REDUCED_CURVE_SEGMENTS = 32;

  const cases: SpikeCase[] = [
    {
      key: 'assembly-full',
      label: 'Default assembly · full detail (curve_segments=128)',
      request: { part: 'assembly', format: 'stl' },
    },
    {
      key: 'assembly-reduced',
      label: `Default assembly · reduced detail (curve_segments=${REDUCED_CURVE_SEGMENTS})`,
      request: { part: 'assembly', format: 'stl', overrides: { curve_segments: REDUCED_CURVE_SEGMENTS } },
    },
    {
      key: 'print-plate-full',
      label: 'Default print plate · full detail (curve_segments=128)',
      request: { part: 'print_plate', format: 'stl' },
    },
    {
      key: 'print-plate-reduced',
      label: `Default print plate · reduced detail (curve_segments=${REDUCED_CURVE_SEGMENTS})`,
      request: { part: 'print_plate', format: 'stl', overrides: { curve_segments: REDUCED_CURVE_SEGMENTS } },
    },
    {
      key: 'print-plate-3mf',
      label: 'Print plate · raw lazy-union 3MF (full detail)',
      request: { part: 'print_plate', format: '3mf', lazyUnion: true },
    },
  ];

  const DEMO_PRINT_PLATE_OVERRIDES: ParameterOverrides = {
    gear_pattern: 'rosette',
    crank_enabled: true,
    pattern_body_preview_color: '#2e7d32',
    pattern_color_1_preview_color: '#ffd600',
    pattern_color_2_preview_color: '#1565c0',
  };

  const DEMO_FILENAME = 'magnetic_gear_print_plate_15t_rosette_crank.3mf';

  const client = new OpenScadClient();

  let status = $state('Idle');
  let errorMessage = $state('');
  let initResult = $state<InitResult | null>(null);
  let manifest = $state<WasmManifest | null>(null);
  let outcomes = $state<Outcome[]>([]);
  let maxFrameGapMs = $state<number | null>(null);
  let running = $state(false);
  let lastResults = $state<Record<string, Uint8Array>>({});
  let demoResult = $state<PrintPlateExportResult | null>(null);
  let demoStatus = $state('');
  let caseOutcomes = $derived(
    cases.map((item) => ({
      item,
      outcome: outcomes.find((candidate) => candidate.key === item.key),
    })),
  );

  onDestroy(() => client.dispose());

  async function loadManifest() {
    try {
      const response = await fetch('/wasm/manifest.json');
      if (response.ok) {
        manifest = (await response.json()) as WasmManifest;
      }
    } catch {
      manifest = null;
    }
  }

  function toOutcome(item: SpikeCase, result: RenderResult): Outcome {
    return {
      key: item.key,
      label: item.label,
      format: result.format,
      bytes: result.bytes.byteLength,
      elapsedMs: result.elapsedMs,
      logs: result.logs,
      ...(item.request.format === '3mf' ? { threeMf: inspectRaw3mf(result.bytes) } : {}),
    };
  }

  async function loadWasm() {
    running = true;
    errorMessage = '';
    status = 'Loading WASM binary and querying build info…';
    try {
      initResult = await client.init();
      status = `Loaded OpenSCAD ${initResult.version}`;
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
      status = 'Load failed';
    } finally {
      running = false;
    }
  }

  async function runSingle(event: Event, key: string) {
    const item = cases.find((candidate) => candidate.key === key);
    if (!item) {
      return;
    }
    const button = event.currentTarget as HTMLButtonElement;
    button.disabled = true;
    try {
      const result = await client.renderPart(item.request);
      const outcome = toOutcome(item, result);
      lastResults = { ...lastResults, [key]: result.bytes };
      outcomes = [...outcomes.filter((existing) => existing.key !== key), outcome];
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
    } finally {
      button.disabled = false;
    }
  }

  function formatBytes(bytes: number): string {
    return bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KiB` : `${bytes} B`;
  }

  function formatMs(ms: number): string {
    return `${ms.toFixed(0)} ms`;
  }

  async function runSpike() {
    running = true;
    errorMessage = '';
    outcomes = [];
    lastResults = {};
    maxFrameGapMs = null;
    let frameMonitoring = true;
    let lastFrame = performance.now();
    let maxGap = 0;
    const tick = (now: number) => {
      maxGap = Math.max(maxGap, now - lastFrame);
      lastFrame = now;
      if (frameMonitoring) {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
    try {
      if (!initResult) {
        status = 'Loading WASM binary and querying build info…';
        initResult = await client.init();
      }
      const collected: Outcome[] = [];
      for (const item of cases) {
        status = `Rendering ${item.label}…`;
        const result = await client.renderPart(item.request);
        lastResults = { ...lastResults, [item.key]: result.bytes };
        collected.push(toOutcome(item, result));
        outcomes = [...collected];
      }
      status = 'Spike complete';
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
      status = 'Spike failed';
    } finally {
      frameMonitoring = false;
      maxFrameGapMs = maxGap;
      running = false;
    }
  }

  function downloadBytes(bytes: Uint8Array, filename: string, type: string) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  }

  function downloadKey(key: string) {
    const bytes = lastResults[key];
    const item = cases.find((candidate) => candidate.key === key);
    if (!bytes || !item) {
      return;
    }
    const format = item.request.format;
    const type = format === '3mf' ? 'model/3mf' : 'model/stl';
    downloadBytes(bytes, `spike_${item.key}.${format}`, type);
  }

  async function renderPrintPlateDemo() {
    running = true;
    errorMessage = '';
    demoStatus = 'Rendering and transforming demo print plate 3MF…';
    try {
      const result = await renderPrintPlate3mf(client, DEMO_PRINT_PLATE_OVERRIDES);
      demoResult = result;
      demoStatus = `Rendered raw export in ${formatMs(result.renderMs)}`;
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : String(error);
      demoStatus = 'Demo render failed';
    } finally {
      running = false;
    }
  }

  function downloadPrintPlateDemo() {
    if (!demoResult) {
      return;
    }
    downloadBytes(demoResult.bytes, DEMO_FILENAME, 'model/3mf');
  }
</script>

<main>
  <p><a href="/">← Back</a></p>
  <h1>OpenSCAD WASM render spike</h1>
  <p>
    Runs the generator in a Web Worker against the vendored OpenSCAD binary. This page is a
    development harness, not the app UI.
  </p>

  <section>
    <h2>Binary</h2>
    <div class="actions">
      <button onclick={loadWasm} disabled={running}>Load WASM</button>
      <button onclick={runSpike} disabled={running}>Run full spike</button>
      <button onclick={loadManifest} disabled={running}>Load manifest</button>
    </div>
    <p><strong>Status:</strong> {status}</p>
    {#if errorMessage}
      <pre class="error">{errorMessage}</pre>
    {/if}
    {#if initResult}
      <p><strong>Version:</strong> {initResult.version}</p>
      <p><strong>Initial load time:</strong> {formatMs(initResult.loadMs)}</p>
      <details>
        <summary>OpenSCAD --info</summary>
        <pre>{initResult.buildInfo.join('\n')}</pre>
      </details>
    {/if}
    {#if manifest}
      <p>
        <strong>Vendored build:</strong>
        OpenSCAD {manifest.openscadVersion} ({manifest.openscadCommit.slice(0, 8)}),
        openscad-wasm {manifest.openscadWasmCommit.slice(0, 8)}
      </p>
      <ul>
        {#each Object.entries(manifest.files) as [name, info]}
          <li>
            <code>{name}</code>: {formatBytes(info.bytes)} · sha256
            <code>{info.sha256}</code>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section>
    <h2>Renders</h2>
    {#if maxFrameGapMs !== null}
      <p><strong>Main-thread max frame gap during spike:</strong> {formatMs(maxFrameGapMs)}</p>
    {/if}
    <table>
      <thead>
        <tr>
          <th>Case</th>
          <th>Format</th>
          <th>Bytes</th>
          <th>Render time</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        {#each caseOutcomes as { item, outcome } (item.key)}
          <tr>
            <td>{item.label}</td>
            <td>{item.request.format}</td>
            <td>{outcome ? formatBytes(outcome.bytes) : '—'}</td>
            <td>{outcome ? formatMs(outcome.elapsedMs) : '—'}</td>
            <td class="actions">
              <button onclick={(event) => runSingle(event, item.key)} disabled={running}>Run</button>
              {#if lastResults[item.key]}
                <button onclick={() => downloadKey(item.key)}>Download</button>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>

  <section>
    <h2>Print plate 3MF demo</h2>
    <p>
      Renders the print plate with collision-proof sentinel colors, then rewrites it into named objects
      in print plate order with active preview base materials (rosette pattern, crank, custom colors).
    </p>
    <div class="actions">
      <button onclick={renderPrintPlateDemo} disabled={running}>Render demo print plate 3MF</button>
      {#if demoResult}
        <button onclick={downloadPrintPlateDemo}>Download demo print plate 3MF</button>
      {/if}
    </div>
    {#if demoStatus}
      <p><strong>Demo status:</strong> {demoStatus}</p>
    {/if}
    {#if demoResult}
      <p>
        Raw: {formatBytes(demoResult.rawBytes.byteLength)} · Print plate 3MF:
        {formatBytes(demoResult.bytes.byteLength)} · Render time: {formatMs(demoResult.renderMs)}
      </p>
      <table>
        <thead>
          <tr>
            <th>Order</th>
            <th>3MF id</th>
            <th>Name</th>
            <th>Role</th>
            <th>Color</th>
          </tr>
        </thead>
        <tbody>
          {#each demoResult.parts as part, index}
            <tr>
              <td>{index + 1}</td>
              <td>{part.id}</td>
              <td>{part.name}</td>
              <td>{part.role}</td>
              <td>
                <span class="swatch" style={`background: ${part.color}`}></span>
                <code>{part.color}</code>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </section>

  {#if outcomes.length > 0}
    <section>
      <h2>Results</h2>
      {#each outcomes as outcome}
        <article class="result">
          <h3>{outcome.label}</h3>
          <p>
            {outcome.format.toUpperCase()} · {formatBytes(outcome.bytes)} · rendered in
            {formatMs(outcome.elapsedMs)}
          </p>
          {#if outcome.threeMf}
            <p>
              Top-level objects: <strong>{outcome.threeMf.objects.length}</strong> ·
              build items: <strong>{outcome.threeMf.buildItems.length}</strong>
            </p>
            <ul>
              {#each outcome.threeMf.objects as object}
                <li>object {object.id}: {object.name}</li>
              {/each}
            </ul>
          {/if}
          {#if lastResults[outcome.key]}
            <button onclick={() => downloadKey(outcome.key)}>Download {outcome.format}</button>
          {/if}
          <details>
            <summary>Logs ({outcome.logs.length} lines)</summary>
            <pre>{outcome.logs.slice(-20).join('\n')}</pre>
          </details>
        </article>
      {/each}
    </section>
  {/if}
</main>

<style>
  main {
    max-width: 1100px;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 0.75rem;
    font-size: 0.95rem;
  }
  th,
  td {
    border-bottom: 1px solid #d9e2ec;
    padding: 0.5rem;
    text-align: left;
    vertical-align: top;
  }
  button {
    padding: 0.35rem 0.7rem;
    border: 1px solid #9fb3c8;
    border-radius: 4px;
    background: #ffffff;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.55;
    cursor: default;
  }
  pre {
    background: #eef2f7;
    padding: 0.75rem;
    overflow-x: auto;
    border-radius: 4px;
  }
  pre.error {
    background: #fdecec;
    color: #9b1c1c;
  }
  .swatch {
    display: inline-block;
    width: 0.85rem;
    height: 0.85rem;
    border: 1px solid #9fb3c8;
    border-radius: 2px;
    margin-right: 0.35rem;
    vertical-align: -0.1rem;
  }
  .result {
    border: 1px solid #d9e2ec;
    border-radius: 6px;
    padding: 0.75rem 1rem;
    margin: 0.75rem 0;
    background: #ffffff;
  }
  .result h3 {
    margin-top: 0;
    font-size: 1rem;
  }
</style>
